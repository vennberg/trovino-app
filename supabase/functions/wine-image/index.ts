// Trovino — foto de produto do vinho, buscada na internet.
// POST { wine_id }  → { url } (ou { url: null } se não achou uma boa).
// 1) se o vinho já tem foto de produto, devolve; 2) busca imagens no Google (Serper);
// 3) um modelo de visão escolhe a que mostra ESTA garrafa, inteira, em fundo branco/transparente;
// 4) copia a imagem para o Storage (bucket wine-photos/products) e guarda no catálogo.
// Segredos: SERPER_API_KEY (serper.dev) e ANTHROPIC_API_KEY (o mesmo do scan-label).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MODEL = Deno.env.get("IMAGE_MODEL") ?? Deno.env.get("SCAN_MODEL") ?? "claude-haiku-4-5";
const RETRY_DAYS = 30; // não achou? só tenta de novo depois disso (cada busca custa)
const BUCKET = "wine-photos";

type Cand = { url: string; bytes: Uint8Array; mime: string; title: string };
const host = (u?: string) => { try { return new URL(u ?? "").hostname; } catch { return ""; } };
type Hit = { imageUrl: string; imageWidth?: number; imageHeight?: number; title?: string; link?: string; source?: string };

const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
// palavras que não distinguem um vinho de outro do mesmo produtor
const GENERIC = new Set(("vinho vino wine tinto branco rose rosado espumante brut nature extra seco suave reserva gran grande " +
  "red white blend de do da del la le el the and e y safra garrafa ml 750 doc docg igp aoc").split(" "));

async function fetchImage(url: string, title = ""): Promise<Cand | null> {
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch(url, { signal: ctl.signal, headers: { "User-Agent": "Mozilla/5.0 (TrovinoBot)" } });
    clearTimeout(t);
    if (!r.ok) return null;
    const mime = (r.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!/^image\/(jpeg|png|webp)$/.test(mime)) return null;
    const bytes = new Uint8Array(await r.arrayBuffer());
    if (bytes.length < 8_000 || bytes.length > 2_000_000) return null;
    return { url, bytes, mime, title };
  } catch { return null; }
}
const b64 = (u: Uint8Array) => { let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); };

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Corpo inválido." }, 400); }
  const wineId = String(body.wine_id ?? "");
  if (!wineId || wineId.length > 64) return json({ error: "Vinho inválido." }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const pub = (path: string | null) => (path ? admin.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null);
  const { data: w } = await admin.from("label_wines").select("id, producer, name, wine_type, product_photo_path, image_checked_at").eq("id", wineId).maybeSingle();
  if (!w) return json({ error: "Vinho não encontrado." }, 404);
  if (w.product_photo_path) return json({ url: pub(w.product_photo_path) });
  if (w.image_checked_at && Date.now() - Date.parse(w.image_checked_at) < RETRY_DAYS * 864e5) return json({ url: null });

  const serper = Deno.env.get("SERPER_API_KEY"), anthropic = Deno.env.get("ANTHROPIC_API_KEY");
  if (!serper || !anthropic) return json({ url: null, reason: "Busca de fotos ainda não configurada." });
  // marca a tentativa já, para duas aberturas ao mesmo tempo não pagarem duas buscas
  await admin.from("label_wines").update({ image_checked_at: new Date().toISOString() }).eq("id", w.id);

  const label = [w.producer, w.name].filter(Boolean).join(" ");
  const sr = await fetch("https://google.serper.dev/images", {
    method: "POST",
    headers: { "X-API-KEY": serper, "Content-Type": "application/json" },
    body: JSON.stringify({ q: `${label} vinho garrafa`, gl: "br", hl: "pt-br", num: 20 }),
  }).catch(() => null);
  if (!sr?.ok) return json({ url: null, reason: "Busca indisponível." });
  const found = ((await sr.json())?.images ?? []) as Hit[];
  // palavras que distinguem ESTE vinho (ex.: "anchova" em Bico d'Ânchova); título, link ou arquivo precisam ter todas
  const prodWords = new Set(norm(w.producer).split(" "));
  const key = norm(w.name).split(" ").filter((t) => t.length > 2 && !GENERIC.has(t) && !prodWords.has(t));
  const dec = (u: string) => { try { return decodeURIComponent(u); } catch { return u; } };
  const hay = (i: Hit) => norm(`${i.title ?? ""} ${i.link ?? ""} ${dec(i.imageUrl).replace(/[_\-/.]/g, " ")}`);
  const matches = (i: Hit) => key.every((t) => hay(i).includes(t));
  // garrafa em pé, alta o bastante (≥ 500 px), com o nome do vinho; as maiores primeiro
  const ok = found
    // imagem da Amazon não pode ser guardada (regra do Programa de Associados)
    .filter((i) => !/amazon/i.test(`${host(i.imageUrl)} ${host(i.link)}`))
    .filter((i) => /^https:\/\//.test(i.imageUrl) && matches(i) && (!i.imageWidth || !i.imageHeight || (i.imageHeight >= 1.2 * i.imageWidth && i.imageHeight >= 500)))
    .sort((a, b) => (b.imageHeight ?? 0) - (a.imageHeight ?? 0))
    .slice(0, 10);
  const cands = (await Promise.all(ok.map((i) => fetchImage(i.imageUrl, i.title ?? "")))).filter((c): c is Cand => !!c).slice(0, 6);
  if (!cands.length) return json({ url: null });

  const content: unknown[] = [];
  cands.forEach((c, i) => { content.push({ type: "text", text: `Imagem ${i + 1} (página: "${c.title.slice(0, 120)}"; arquivo: ${c.url.split("?")[0].split("/").pop()?.slice(0, 80)}):` }, { type: "image", source: { type: "base64", media_type: c.mime, data: b64(c.bytes) } }); });
  content.push({ type: "text", text: `Vinho procurado: "${label}"${w.wine_type ? ` (${w.wine_type})` : ""}.
Escolha a imagem que é uma FOTO DE PRODUTO desta garrafa: a garrafa inteira, em pé, sozinha, sobre fundo branco liso ou transparente, sem pessoas, mãos, taças, caixas ou outras garrafas, e com o rótulo deste produtor E deste vinho exato (a safra pode ser diferente).
Atenção: outro vinho do mesmo produtor (outra linha, outra cor, outro nome) NÃO serve. Na dúvida, responda null.
Responda APENAS com JSON: {"pick": <número da imagem> ou null se nenhuma servir}.` });
  const ai = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": anthropic, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 50, messages: [{ role: "user", content }] }),
  }).catch(() => null);
  if (!ai?.ok) { console.error("vision", ai?.status, ai && (await ai.text()).slice(0, 300)); return json({ url: null }); }
  const text: string = (await ai.json())?.content?.find((c: { type: string }) => c.type === "text")?.text ?? "";
  let pick: number | null = null;
  try { pick = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)).pick; } catch { /* sem escolha */ }
  const chosen = Number.isInteger(pick) ? cands[Number(pick) - 1] : null;
  if (!chosen) return json({ url: null });

  const ext = chosen.mime === "image/png" ? "png" : chosen.mime === "image/webp" ? "webp" : "jpg";
  const path = `products/${w.id}.${ext}`;
  const up = await admin.storage.from(BUCKET).upload(path, chosen.bytes, { contentType: chosen.mime, upsert: true });
  if (up.error) { console.error("upload", up.error.message); return json({ url: null }); }
  await admin.from("label_wines").update({ product_photo_path: path }).eq("id", w.id);
  return json({ url: pub(path), source: chosen.url });
});
