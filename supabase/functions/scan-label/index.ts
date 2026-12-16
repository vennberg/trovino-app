// Trovino — leitura de rótulo.
// POST { action: "scan", image: "<base64 jpeg>", mime?: "image/jpeg" }  → lê o rótulo, acha ou cria o vinho no catálogo
// POST { action: "batch", image: "<base64 jpeg>" }                        → várias garrafas numa foto: lista de vinhos com quantidade (para a adega)
// POST { action: "rate", scan_id, rating, note? }                        → grava a nota daquela leitura
// A chave do modelo de visão fica só aqui no servidor (segredo ANTHROPIC_API_KEY).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const MODEL = Deno.env.get("SCAN_MODEL") ?? "claude-haiku-4-5";
const MAX_IMAGE_B64 = 2_800_000; // ~2 MB de imagem
// lote: rótulos pequenos numa foto grande pedem um modelo de visão mais forte (uma chamada só por foto)
const BATCH_MODEL = Deno.env.get("SCAN_BATCH_MODEL") ?? "claude-sonnet-5-5";

const BATCH_PROMPT = `Você conta e identifica garrafas de vinho numa foto para cadastrar numa adega. Responda APENAS com um objeto JSON, sem texto em volta.
{
  "photo_quality": "boa" | "regular" | "ruim",
  "quality_tip": "se a qualidade não for boa, 1 frase curta em português dizendo o que melhorar (ex.: chegue mais perto, rótulos virados para a câmera, mais luz); senão null",
  "unidentified": número de garrafas de vinho visíveis cujo rótulo não deu para identificar,
  "wines": [
    {
      "count": quantas garrafas DESTE vinho (mesmo produtor, mesmo nome e mesma safra) aparecem na foto,
      "producer": "vinícola/produtor como está no rótulo, ou null",
      "name": "nome do vinho/linha (sem repetir o produtor, sem a safra)",
      "vintage": 2021 ou null,
      "wine_type": "tinto" | "branco" | "rosé" | "espumante" | "fortificado" | "sobremesa" | null,
      "grapes": ["uvas em português do Brasil"],
      "country": "país em português, ou null",
      "region": "região, ou null",
      "appellation": "denominação/indicação, ou null",
      "alcohol": 13.5 ou null,
      "description": "2 frases em português do Brasil, para leigos, sobre o estilo deste vinho. Não invente prêmios, notas nem preços.",
      "pairings": ["até 3 harmonizações curtas"],
      "style": "tinto_leve" | "tinto_encorpado" | "branco" | "rose" | "espumante" | "fortificado",
      "drink_from": anos depois da safra em que começa a ficar bom (inteiro, 0 se já sai pronto),
      "drink_to": anos depois da safra até quando ainda está bom (inteiro),
      "confidence": número de 0 a 1 sobre a identificação deste vinho E da contagem
    }
  ]
}
Regras:
- Considere só garrafas de vinho (inclusive espumante). Ignore destilados, garrafas de fundo desfocadas, prateleiras de bar e reflexos.
- Agrupe garrafas iguais numa entrada só e some em count. Garrafas iguais com safras diferentes são entradas separadas.
- Uma garrafa com o rótulo parcialmente escondido só entra num grupo se a cápsula, o formato e o rótulo visível forem claramente os mesmos; nesse caso baixe a confidence.
- producer, name, vintage, appellation e alcohol: só o que está legível; se não der para ler, use null. Se nem o nome der para ler, não crie a entrada: conte em unidentified.
- grapes, country, region e wine_type podem ser inferidos quando o rótulo deixa claro.
- drink_from/drink_to: seja conservador; a maioria dos vinhos é para beber em 1 a 3 anos depois da safra.
- photo_quality "ruim" quando rótulos estão pequenos demais, borrados, escuros ou virados; "regular" quando parte das garrafas ficou difícil de ler.`;

const PROMPT = `Você é um leitor de rótulos de vinho. Olhe a foto e responda APENAS com um objeto JSON, sem texto em volta.
Se a foto não mostrar um rótulo de vinho legível, responda {"is_wine": false, "reason": "<motivo curto em português>"}.
Caso contrário:
{
  "is_wine": true,
  "producer": "vinícola/produtor como está no rótulo, ou null",
  "name": "nome do vinho/linha como está no rótulo (sem repetir o produtor, sem a safra)",
  "vintage": 2021 ou null,
  "wine_type": "tinto" | "branco" | "rosé" | "espumante" | "fortificado" | "sobremesa" | null,
  "grapes": ["uvas em português do Brasil, ex.: Malbec, Cabernet Sauvignon"],
  "country": "país em português, ou null",
  "region": "região (ex.: Mendoza, Vale dos Vinhedos), ou null",
  "appellation": "denominação/indicação (ex.: Luján de Cuyo DOC), ou null",
  "alcohol": 13.5 ou null,
  "description": "2 frases em português do Brasil, para leigos, sobre o estilo deste vinho. Não invente prêmios, notas nem preços.",
  "pairings": ["até 3 harmonizações curtas em português"],
  "confidence": número de 0 a 1 sobre a leitura do produtor e do nome,
  "style": "tinto_leve" | "tinto_encorpado" | "branco" | "rose" | "espumante" | "fortificado",
  "drink_from": anos depois da safra em que o vinho começa a ficar bom de beber (número inteiro, 0 se já sai pronto),
  "drink_to": anos depois da safra até quando ele ainda está bom (número inteiro),
  "winery_fact": "1 curiosidade verdadeira e curta (até 30 palavras) sobre este produtor, em português do Brasil, ou null",
  "winery_fact_confidence": número de 0 a 1 sobre a certeza de que a curiosidade é verdadeira e é deste produtor
}
Regras: use só o que está legível no rótulo para producer, name, vintage, appellation e alcohol; nesses campos, se não der para ler, use null.
Para grapes, country, region e wine_type você pode inferir quando o rótulo deixa claro (ex.: a denominação define a uva).
Para drink_from e drink_to, estime pelo estilo, uva, região e linha do vinho. Seja conservador: a maioria dos vinhos, sobretudo os de entrada e do dia a dia, é para beber em 1 a 3 anos depois da safra; só linhas reserva e ícones de regiões de guarda passam de 8 anos.
winery_fact: só escreva se você conhece de verdade este produtor (história, fundação, família, vinhedo, algo marcante). Na dúvida, use null e confiança 0. Nunca invente prêmios, notas, datas ou números.`;

const STYLES = ["tinto_leve", "tinto_encorpado", "branco", "rose", "espumante", "fortificado"];
// anos depois da safra: inteiro entre 0 e 40, ou null
const yrs = (v: unknown) => { const n = Math.round(Number(v)); return v != null && Number.isFinite(n) && n >= 0 && n <= 40 ? n : null; };
const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const keyOf = (producer: string | null, name: string) => `${norm(producer)}|${norm(name)}`;
// semelhança simples por conjunto de palavras (0..1)
const sim = (a: string, b: string) => {
  const A = new Set(norm(a).split(" ").filter(Boolean)), B = new Set(norm(b).split(" ").filter(Boolean));
  if (!A.size || !B.size) return 0;
  let hit = 0;
  A.forEach((w) => { if (B.has(w)) hit++; });
  return hit / Math.max(A.size, B.size);
};
const publicWine = (w: Record<string, unknown>) => ({
  id: w.id, producer: w.producer, name: w.name, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region,
  appellation: w.appellation, alcohol: w.alcohol, description: w.description, pairings: w.pairings, status: w.status,
  scans_count: w.scans_count, rating_count: w.rating_count,
  style: w.style, drink_from: w.drink_from, drink_to: w.drink_to,
  // a curiosidade da vinícola só vai ao app com confiança alta (o app ainda não mostra: fatia 3)
  winery_fact: Number(w.winery_fact_confidence) >= 0.8 ? w.winery_fact : null,
  rating_avg: Number(w.rating_count) > 0 ? Math.round((Number(w.rating_sum) / Number(w.rating_count)) * 10) / 10 : null,
});

// campos do catálogo a partir do que o modelo leu (um vinho)
// deno-lint-ignore no-explicit-any
function fieldsOf(x: Record<string, any>) {
  const producer: string | null = x.producer ? String(x.producer).slice(0, 120) : null;
  const name = String(x.name).slice(0, 160);
  const arr = (v: unknown, n: number) => (Array.isArray(v) ? v.map((s) => String(s).slice(0, 60)).filter(Boolean).slice(0, n) : []);
  const fields = {
    producer, name,
    wine_type: x.wine_type ? String(x.wine_type).slice(0, 20) : null,
    grapes: arr(x.grapes, 6), country: x.country ? String(x.country).slice(0, 60) : null,
    region: x.region ? String(x.region).slice(0, 80) : null, appellation: x.appellation ? String(x.appellation).slice(0, 120) : null,
    alcohol: Number.isFinite(Number(x.alcohol)) && x.alcohol != null ? Number(x.alcohol) : null,
    description: x.description ? String(x.description).slice(0, 600) : null, pairings: arr(x.pairings, 3),
    style: STYLES.includes(String(x.style)) ? String(x.style) : null,
    drink_from: yrs(x.drink_from), drink_to: yrs(x.drink_to),
    winery_fact: x.winery_fact && Number(x.winery_fact_confidence) > 0 ? String(x.winery_fact).slice(0, 300) : null,
    winery_fact_confidence: x.winery_fact ? Math.max(0, Math.min(1, Number(x.winery_fact_confidence) || 0)) : null,
  };
  if (fields.drink_from != null && fields.drink_to != null && fields.drink_to < fields.drink_from) fields.drink_to = fields.drink_from;
  return fields;
}
const vintageOf = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) > 1900 && Number(v) < 2100 ? Number(v) : null);

// 1) mesma chave; 2) mesmo produtor com nome parecido; 3) cria como pendente. Completa campos vazios do catálogo.
// deno-lint-ignore no-explicit-any
async function findOrCreate(admin: any, fields: ReturnType<typeof fieldsOf>): Promise<{ wine: Record<string, any> | null; isNew: boolean; error?: string }> {
  const { producer, name } = fields;
  const key = keyOf(producer, name);
  let wine: Record<string, any> | null = null, isNew = false;
  const exact = await admin.from("label_wines").select("*").eq("norm_key", key).maybeSingle();
  wine = exact.data;
  if (!wine && producer) {
    const { data: cands } = await admin.from("label_wines").select("*").ilike("producer", producer).limit(60);
    const best = (cands ?? []).map((c) => ({ c, s: sim(c.name, name) })).sort((a, b) => b.s - a.s)[0];
    if (best && best.s >= 0.75) wine = best.c;
  }
  if (!wine) {
    const ins = await admin.from("label_wines").insert({ norm_key: key, ...fields, scans_count: 1 }).select("*").single();
    if (ins.error) {
      const again = await admin.from("label_wines").select("*").eq("norm_key", key).maybeSingle();
      wine = again.data;
      if (!wine) { console.error("insert wine", ins.error.message); return { wine: null, isNew, error: "Não consegui salvar este vinho." }; }
    } else { wine = ins.data; isNew = true; }
  }
  if (!isNew) {
    // completa campos vazios do catálogo com o que este rótulo trouxe
    const patch: Record<string, unknown> = { scans_count: Number(wine!.scans_count) + 1, updated_at: new Date().toISOString() };
    for (const k of ["wine_type", "country", "region", "appellation", "alcohol", "description", "style", "drink_from", "drink_to", "winery_fact", "winery_fact_confidence"] as const) if (wine![k] == null && fields[k] != null) patch[k] = fields[k];
    if (!wine!.grapes?.length && fields.grapes.length) patch.grapes = fields.grapes;
    if (!wine!.pairings?.length && fields.pairings.length) patch.pairings = fields.pairings;
    const up = await admin.from("label_wines").update(patch).eq("id", wine!.id).select("*").single();
    if (up.data) wine = up.data;
  }
  return { wine, isNew };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  // usuário logado (opcional: convidados também podem escanear)
  let userId: string | null = null;
  const bearer = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (bearer) {
    try { const { data } = await admin.auth.getUser(bearer); userId = data.user?.id ?? null; } catch { /* convidado */ }
  }

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Corpo inválido." }, 400); }

  // ---------- nota ----------
  if (body.action === "rate") {
    const rating = Number(body.rating);
    const scanId = String(body.scan_id ?? "");
    if (!/^[0-9a-f-]{36}$/i.test(scanId) || !(rating >= 0.5 && rating <= 5)) return json({ error: "Nota inválida." }, 400);
    const { data: scan } = await admin.from("label_scans").select("id, wine_id, rating, user_id").eq("id", scanId).maybeSingle();
    if (!scan) return json({ error: "Leitura não encontrada." }, 404);
    if (scan.user_id && scan.user_id !== userId) return json({ error: "Esta leitura é de outra conta." }, 403);
    const note = typeof body.note === "string" ? body.note.slice(0, 500) : null;
    await admin.from("label_scans").update({ rating, note }).eq("id", scanId);
    const { data: w } = await admin.from("label_wines").select("*").eq("id", scan.wine_id).single();
    const sum = Number(w.rating_sum) - Number(scan.rating ?? 0) + rating;
    const count = Number(w.rating_count) + (scan.rating == null ? 1 : 0);
    const { data: w2 } = await admin.from("label_wines").update({ rating_sum: sum, rating_count: count, updated_at: new Date().toISOString() }).eq("id", w.id).select("*").single();
    return json({ ok: true, wine: publicWine(w2) });
  }

  // ---------- leitura (um rótulo) ou lote (várias garrafas numa foto) ----------
  if (body.action !== "scan" && body.action !== "batch") return json({ error: "Ação desconhecida." }, 400);
  const batch = body.action === "batch";
  const image = typeof body.image === "string" ? body.image.replace(/^data:[^,]+,/, "") : "";
  const mime = typeof body.mime === "string" && /^image\/(jpeg|png|webp)$/.test(body.mime) ? body.mime : "image/jpeg";
  if (!image) return json({ error: "Envie a foto do rótulo." }, 400);
  if (image.length > MAX_IMAGE_B64) return json({ error: "Foto grande demais." }, 413);
  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) return json({ error: "Leitor de rótulos ainda não configurado (falta a chave do modelo de visão)." }, 503);

  const ask = (model: string) => fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model, max_tokens: batch ? 4000 : 900,
      messages: [{ role: "user", content: [
        { type: "image", source: { type: "base64", media_type: mime, data: image } },
        { type: "text", text: batch ? BATCH_PROMPT : PROMPT },
      ] }],
    }),
  });
  let ai: Response;
  try {
    ai = await ask(batch ? BATCH_MODEL : MODEL);
    // lote: se o modelo do lote não existir nesta conta, cai para o modelo da leitura de um rótulo
    if (batch && ai.status === 404 && BATCH_MODEL !== MODEL) { console.error("batch model not found", BATCH_MODEL); ai = await ask(MODEL); }
  } catch { return json({ error: "Não consegui falar com o leitor de rótulos. Tente de novo." }, 502); }
  if (!ai.ok) {
    const detail = (await ai.text()).slice(0, 400);
    console.error("vision error", ai.status, detail);
    if (ai.status === 401) return json({ error: "A chave do modelo de visão foi recusada. Confira o segredo ANTHROPIC_API_KEY." }, 502);
    if (ai.status === 404) return json({ error: `Modelo de visão não encontrado. Confira o segredo ${batch ? "SCAN_BATCH_MODEL" : "SCAN_MODEL"}.` }, 502);
    return json({ error: "O leitor de rótulos falhou. Tente de novo em instantes." }, 502);
  }
  const out = await ai.json();
  const text: string = out?.content?.find((c: { type: string }) => c.type === "text")?.text ?? "";
  // deno-lint-ignore no-explicit-any
  let x: Record<string, any>;
  try { x = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)); } catch { return json({ error: batch ? "Não consegui ler as garrafas desta foto. Tente outra, mais de perto e com mais luz." : "Não consegui ler este rótulo. Tente outra foto, mais de perto." }, 422); }

  if (batch) {
    const quality = ["boa", "regular", "ruim"].includes(String(x.photo_quality)) ? String(x.photo_quality) : "regular";
    const tip = x.quality_tip ? String(x.quality_tip).slice(0, 200) : null;
    const unidentified = Math.max(0, Math.min(99, Math.round(Number(x.unidentified) || 0)));
    // deno-lint-ignore no-explicit-any
    const raw = (Array.isArray(x.wines) ? x.wines : []).filter((w: any) => w && w.name).slice(0, 24);
    const items = [];
    for (const w of raw) {
      const fields = fieldsOf(w);
      const { wine, isNew } = await findOrCreate(admin, fields);
      if (!wine) continue;
      const vintage = vintageOf(w.vintage);
      const count = Math.max(1, Math.min(48, Math.round(Number(w.count) || 1)));
      const confidence = Math.max(0, Math.min(1, Number(w.confidence) || 0));
      const scan = await admin.from("label_scans").insert({ wine_id: wine.id, user_id: userId, vintage, confidence, extracted: { ...w, batch: true } }).select("id").single();
      items.push({ count, vintage, confidence, is_new: isNew, scan_id: scan.data?.id ?? null, wine: publicWine(wine) });
    }
    return json({ found: items.length > 0, quality, tip, unidentified, items });
  }

  if (!x.is_wine || !x.name) return json({ found: false, reason: x.reason || "Não parece um rótulo de vinho legível." });
  const fields = fieldsOf(x);
  const { wine, isNew, error } = await findOrCreate(admin, fields);
  if (error) return json({ error }, 500);
  const vintage = vintageOf(x.vintage);
  const scan = await admin.from("label_scans").insert({ wine_id: wine!.id, user_id: userId, vintage, confidence: Number(x.confidence) || null, extracted: x }).select("id").single();
  return json({ found: true, is_new: isNew, scan_id: scan.data?.id ?? null, vintage, confidence: Number(x.confidence) || null, wine: publicWine(wine!) });
});
