// Trovino — leitura de rótulo.
// POST { action: "scan", image: "<base64 jpeg>", mime?: "image/jpeg" }  → lê o rótulo, acha ou cria o vinho no catálogo
// POST { action: "batch", image: "<base64 jpeg>" }                        → várias garrafas numa foto: lista de vinhos com quantidade (para a adega)
// POST { action: "rate", scan_id, rating, note? }                        → grava a nota daquela leitura
// POST { action: "rate_wine", wine_id, rating }                         → nota num vinho aberto sem leitura (precisa de conta)
// POST { action: "fix", scan_id, producer, name }                       → "não é este vinho": aponta a leitura para o vinho certo
// A chave do modelo de visão fica só aqui no servidor (segredo ANTHROPIC_API_KEY).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { bareName, keyOf, norm, sameWine, stems, typeClash } from "./match.ts";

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

// os aromas que o app sabe desenhar (public/img/aromas)
const AROMAS = ("apple bell_pepper black_cherry black_pepper blackberry caramel cassis cherry chocolate cinnamon citrus coconut coffee dried_fig eucalyptus fennel " +
  "grass green_apple green_pepper honey jasmine leather mint orange_blossom papaya passion_fruit peach plum quince raspberry red_berries rose smoke sour_cherry " +
  "strawberry tobacco tropical_fruit vanilla violet white_fruit").split(" ");
const DOUBT = 0.65; // abaixo disso o app pergunta "é este vinho?"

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
  "taste": {
    "body": 1 a 5 (1 bem leve, 5 bem encorpado),
    "tannin": 1 a 5 (1 quase nada, 5 seca muito a boca; branco e espumante: 1),
    "acidity": 1 a 5 (1 bem suave, 5 bem fresco),
    "aromas": ["3 a 5 aromas típicos, só desta lista: AROMA_LIST"],
    "serve": "temperatura de serviço no formato 8 a 10 °C",
    "grapes_guess": ["só se grapes ficar vazio: até 3 uvas prováveis para este vinho; senão lista vazia"]
  },
  "winery_fact": "1 curiosidade verdadeira e curta (até 30 palavras) sobre este produtor, em português do Brasil, ou null",
  "winery_fact_confidence": número de 0 a 1 sobre a certeza de que a curiosidade é verdadeira e é deste produtor
}
Regras: use só o que está legível no rótulo para producer, name, vintage, appellation e alcohol; nesses campos, se não der para ler, use null.
Para grapes, country, region e wine_type você pode inferir quando o rótulo deixa claro (ex.: a denominação define a uva).
Só preencha grapes com uvas escritas no rótulo ou definidas pela denominação; se for palpite, deixe grapes vazio e use taste.grapes_guess. A cor da uva precisa bater com o vinho.
A marca em maior destaque no rótulo (ex.: Rio Sol) sempre entra: em name, ou em producer quando for o próprio produtor. Empresa em letra miúda (engarrafador, importador) não é producer se houver uma marca em destaque.
region é onde o vinho é feito, não a sede do produtor: se a denominação do rótulo e o produtor apontarem para lugares diferentes, vale a denominação.
Para drink_from e drink_to, estime pelo estilo, uva, região e linha do vinho. Seja conservador: a maioria dos vinhos, sobretudo os de entrada e do dia a dia, é para beber em 1 a 3 anos depois da safra; só linhas reserva e ícones de regiões de guarda passam de 8 anos.
winery_fact: só escreva se você conhece de verdade este produtor (história, fundação, família, vinhedo, algo marcante). Na dúvida, use null e confiança 0. Nunca invente prêmios, notas, datas ou números.
taste: é uma estimativa para este vinho específico, pelo estilo, uva, região e linha. Se não souber estimar, use o típico do estilo.
confidence: seja honesto. Rótulo cortado, borrado, manuscrito ou com letra difícil fica abaixo de 0.65.`.replace("AROMA_LIST", AROMAS.join(", "));

const STYLES = ["tinto_leve", "tinto_encorpado", "branco", "rose", "espumante", "fortificado"];
// anos depois da safra: inteiro entre 0 e 40, ou null
const yrs = (v: unknown) => { const n = Math.round(Number(v)); return v != null && Number.isFinite(n) && n >= 0 && n <= 40 ? n : null; };
const publicWine = (w: Record<string, unknown>) => ({
  id: w.id, producer: w.producer, name: w.name, wine_type: w.wine_type, grapes: w.grapes, country: w.country, region: w.region,
  appellation: w.appellation, alcohol: w.alcohol, description: w.description, pairings: w.pairings, status: w.status,
  scans_count: w.scans_count, rating_count: w.rating_count,
  style: w.style, taste: w.taste ?? null, drink_from: w.drink_from, drink_to: w.drink_to,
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
// sabor estimado: só números de 1 a 5 e aromas que o app conhece; null se o modelo não trouxe o essencial
// deno-lint-ignore no-explicit-any
function tasteOf(t: any) {
  const n = (v: unknown) => { const x = Number(v); return v != null && Number.isFinite(x) && x >= 1 && x <= 5 ? Math.round(x * 2) / 2 : null; };
  const body = n(t?.body), acidity = n(t?.acidity);
  if (body == null || acidity == null) return null;
  const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);
  const serve = String(t.serve ?? "").match(/^(\d{1,2}) a (\d{1,2}) ?°? ?C$/i);
  return {
    body, acidity, tannin: n(t.tannin), aromas: [...new Set(list(t.aromas).filter((a) => AROMAS.includes(a)).map((a) => `aroma_${a}`))].slice(0, 5),
    serve: serve ? `${serve[1]} a ${serve[2]} °C` : null, grapes_guess: list(t.grapes_guess).map((g) => g.slice(0, 40)).filter(Boolean).slice(0, 3),
  };
}
const vintageOf = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) > 1900 && Number(v) < 2100 ? Number(v) : null);

// segue o ponteiro das fichas unidas (label_wines.merged_into)
// deno-lint-ignore no-explicit-any
async function main(admin: any, w: Record<string, any> | null) {
  for (let i = 0; w?.merged_into && i < 3; i++) {
    const { data } = await admin.from("label_wines").select("*").eq("id", w.merged_into).maybeSingle();
    if (!data) break;
    w = data;
  }
  return w;
}

// 1) mesma chave; 2) o mesmo vinho escrito de outro jeito (match.ts); 3) cria como pendente. Completa campos vazios do catálogo.
// fuzzy = achou pelo passo 2, com alguma diferença: o app confirma com a pessoa.
// deno-lint-ignore no-explicit-any
async function findOrCreate(admin: any, fields: ReturnType<typeof fieldsOf>): Promise<{ wine: Record<string, any> | null; isNew: boolean; fuzzy?: boolean; error?: string }> {
  const { producer, name } = fields;
  let key = keyOf(producer, name);
  let wine: Record<string, any> | null = null, isNew = false, fuzzy = false;
  const exact = await admin.from("label_wines").select("*").eq("norm_key", key).maybeSingle();
  wine = await main(admin, exact.data);
  // mesmo nome em outra cor (ex.: Pêra-Manca tinto e branco) é outro vinho: ganha chave própria
  if (wine && typeClash(wine.wine_type, fields.wine_type)) {
    key = `${key}|${norm(fields.wine_type)}`;
    wine = await main(admin, (await admin.from("label_wines").select("*").eq("norm_key", key).maybeSingle()).data);
  }
  const parts = stems(fields);
  if (!wine && parts.length) {
    const { data: cands } = await admin.from("label_wines").select("*").or(parts.map((p) => `norm_key.ilike.%${p}%`).join(",")).limit(400);
    // deno-lint-ignore no-explicit-any
    const best = (cands ?? []).map((c: any) => ({ c, s: sameWine(c, fields) })).filter((x: any) => x.s > 0).sort((a: any, b: any) => b.s - a.s)[0];
    if (best) {
      // a ficha pode ter sido unida a outra: a cor tem de bater também com a ficha final
      const to = await main(admin, best.c);
      if (to && !typeClash(to.wine_type, fields.wine_type)) { wine = to; fuzzy = best.s < 0.999; }
    }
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
  return { wine, isNew, fuzzy };
}
// grava o sabor estimado à parte: se a coluna ainda não existir (ficha-v16.sql), a leitura segue normal
// deno-lint-ignore no-explicit-any
async function keepTaste(admin: any, wine: Record<string, any>, taste: ReturnType<typeof tasteOf>) {
  if (!taste || wine.taste) return;
  wine.taste = taste;
  const { error } = await admin.from("label_wines").update({ taste }).eq("id", wine.id);
  if (error) console.error("taste", error.message);
}
// nota de uma leitura: atualiza a leitura e a média do vinho
// deno-lint-ignore no-explicit-any
async function applyRating(admin: any, scan: Record<string, any>, rating: number, note: string | null) {
  await admin.from("label_scans").update({ rating, note }).eq("id", scan.id);
  const { data: w } = await admin.from("label_wines").select("*").eq("id", scan.wine_id).single();
  const sum = Number(w.rating_sum) - Number(scan.rating ?? 0) + rating;
  const count = Number(w.rating_count) + (scan.rating == null ? 1 : 0);
  const { data: w2 } = await admin.from("label_wines").update({ rating_sum: sum, rating_count: count, updated_at: new Date().toISOString() }).eq("id", w.id).select("*").single();
  return publicWine(w2);
}
const UUID = /^[0-9a-f-]{36}$/i;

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
    return json({ ok: true, wine: await applyRating(admin, scan, rating, note) });
  }

  // ---------- nota num vinho aberto sem leitura ----------
  if (body.action === "rate_wine") {
    const rating = Number(body.rating), id = String(body.wine_id ?? "");
    if (!userId) return json({ error: "Entre com uma conta para dar nota." }, 401);
    if (!UUID.test(id) || !(rating >= 0.5 && rating <= 5)) return json({ error: "Nota inválida." }, 400);
    const wine = await main(admin, (await admin.from("label_wines").select("*").eq("id", id).maybeSingle()).data);
    if (!wine) return json({ error: "Vinho não encontrado." }, 404);
    // uma nota por pessoa e vinho: reaproveita a última leitura dela
    const { data: last } = await admin.from("label_scans").select("id, wine_id, rating, note").eq("user_id", userId).eq("wine_id", wine.id).order("created_at", { ascending: false }).limit(1);
    let scan = last?.[0];
    if (!scan) {
      const ins = await admin.from("label_scans").insert({ wine_id: wine.id, user_id: userId, extracted: { manual: true } }).select("id, wine_id, rating, note").single();
      if (ins.error) { console.error("rate_wine", ins.error.message); return json({ error: "Não consegui guardar a nota." }, 500); }
      scan = ins.data;
    }
    return json({ ok: true, scan_id: scan.id, wine: await applyRating(admin, scan, rating, scan.note ?? null) });
  }

  // ---------- "não é este vinho" ----------
  if (body.action === "fix") {
    const scanId = String(body.scan_id ?? ""), name = String(body.name ?? "").trim(), producer = String(body.producer ?? "").trim();
    if (!UUID.test(scanId) || norm(name).length < 2) return json({ error: "Escreva o nome do vinho." }, 400);
    const { data: scan } = await admin.from("label_scans").select("*").eq("id", scanId).maybeSingle();
    if (!scan) return json({ error: "Leitura não encontrada." }, 404);
    if (scan.user_id && scan.user_id !== userId) return json({ error: "Esta leitura é de outra conta." }, 403);
    const x = scan.extracted ?? {};
    // o resto do rótulo (tipo, uva, região) veio da foto e continua valendo; a curiosidade é de outro produtor e sai
    const fields = fieldsOf({ ...x, producer: producer || null, name, winery_fact: null });
    const { wine, isNew, error } = await findOrCreate(admin, fields);
    if (error || !wine) return json({ error: error ?? "Não consegui corrigir." }, 500);
    await keepTaste(admin, wine, tasteOf(x.taste));
    const { data: old } = await admin.from("label_wines").select("*").eq("id", scan.wine_id).maybeSingle();
    if (old && old.id !== wine.id) {
      const r = scan.rating == null ? 0 : Number(scan.rating), n = scan.rating == null ? 0 : 1;
      await admin.from("label_scans").update({ wine_id: wine.id }).eq("id", scan.id);
      // a foto desta leitura e a nota mudam de ficha junto
      const mine = scan.photo_path && old.photo_path === scan.photo_path;
      await admin.from("label_wines").update({
        scans_count: Math.max(0, Number(old.scans_count) - 1), rating_sum: Math.max(0, Number(old.rating_sum) - r), rating_count: Math.max(0, Number(old.rating_count) - n),
        ...(mine ? { photo_path: null } : {}),
      }).eq("id", old.id);
      const up = await admin.from("label_wines").update({
        rating_sum: Number(wine.rating_sum) + r, rating_count: Number(wine.rating_count) + n, ...(scan.photo_path && !wine.photo_path ? { photo_path: scan.photo_path } : {}),
      }).eq("id", wine.id).select("*").single();
      return json({ ok: true, is_new: isNew, wine: publicWine(up.data ?? wine) });
    }
    // já era este vinho: desfaz a contagem que o findOrCreate somou
    if (old) await admin.from("label_wines").update({ scans_count: Number(old.scans_count) - 1 }).eq("id", old.id);
    return json({ ok: true, is_new: false, wine: publicWine(wine) });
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
      model, max_tokens: batch ? 4000 : 1500,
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
  const { wine, isNew, fuzzy, error } = await findOrCreate(admin, fields);
  if (error) return json({ error }, 500);
  await keepTaste(admin, wine!, tasteOf(x.taste));
  const vintage = vintageOf(x.vintage);
  const scan = await admin.from("label_scans").insert({ wine_id: wine!.id, user_id: userId, vintage, confidence: Number(x.confidence) || null, extracted: x }).select("id").single();
  return json({ found: true, is_new: isNew, scan_id: scan.data?.id ?? null, vintage, confidence: Number(x.confidence) || null,
    // na dúvida o app pergunta "é este vinho?" e mostra o que foi lido
    doubt: !!fuzzy || (isNew && bareName(fields)) || (Number(x.confidence) || 0) < DOUBT, read: { producer: fields.producer, name: fields.name }, wine: publicWine(wine!) });
});
