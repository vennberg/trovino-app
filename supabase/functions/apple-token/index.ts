// Trovino — guarda o token da Apple de quem entrou (ou vinculou) com "Entrar com a Apple" no iPhone,
// para a função delete-account conseguir revogá-lo depois. POST { code } com o token da pessoa logada.
// Deploy com verificação de JWT LIGADA:  supabase functions deploy apple-token
// Precisa da tabela public.apple_tokens (supabase/apple-tokens.sql) e dos segredos APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY (conteúdo do .p8) e APPLE_CLIENT_ID (com.vennberg.trovino).
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

// ---------- Apple (mesmo trecho nas funções apple-token e delete-account; cada uma é um arquivo só, para colar no painel) ----------

const env = (k: string) => Deno.env.get(k) ?? "";
const appleReady = () => !!(env("APPLE_TEAM_ID") && env("APPLE_KEY_ID") && env("APPLE_PRIVATE_KEY") && env("APPLE_CLIENT_ID"));

const b64url = (data: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof data === "string" ? new TextEncoder().encode(data) : new Uint8Array(data);
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

/** client_secret da Apple: JWT ES256 assinado com a chave .p8 (vale 5 minutos aqui). */
async function clientSecret(): Promise<string> {
  const pem = env("APPLE_PRIVATE_KEY").replace(/\\n/g, "\n");
  const der = Uint8Array.from(atob(pem.replace(/-----[^-]+-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const now = Math.floor(Date.now() / 1000);
  const head = b64url(JSON.stringify({ alg: "ES256", kid: env("APPLE_KEY_ID") }));
  const body = b64url(JSON.stringify({ iss: env("APPLE_TEAM_ID"), iat: now, exp: now + 300, aud: "https://appleid.apple.com", sub: env("APPLE_CLIENT_ID") }));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`${head}.${body}`));
  return `${head}.${body}.${b64url(sig)}`;
}

/** Troca o authorizationCode (vale 5 min) pelo refresh_token, que é o que se revoga depois. */
async function appleRefreshToken(code: string): Promise<string | null> {
  const r = await fetch("https://appleid.apple.com/auth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env("APPLE_CLIENT_ID"), client_secret: await clientSecret(), code, grant_type: "authorization_code" }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) console.warn("apple token", r.status, j?.error);
  return j?.refresh_token ?? null;
}

/** Revoga o acesso do app à conta Apple da pessoa. */
async function appleRevoke(refreshToken: string): Promise<boolean> {
  const r = await fetch("https://appleid.apple.com/auth/revoke", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env("APPLE_CLIENT_ID"), client_secret: await clientSecret(), token: refreshToken, token_type_hint: "refresh_token" }),
  });
  if (!r.ok) console.warn("apple revoke", r.status, await r.text().catch(() => ""));
  return r.ok;
}
// ---------- fim do trecho Apple ----------

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  if (!appleReady()) return json({ ok: false, skipped: "sem segredos APPLE_*" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who, error } = await admin.auth.getUser(token);
  if (error || !who?.user) return json({ error: "Sessão expirada." }, 401);

  const { code } = await req.json().catch(() => ({}));
  if (typeof code !== "string" || code.length < 10) return json({ error: "Código ausente." }, 400);

  const refresh = await appleRefreshToken(code);
  if (!refresh) return json({ ok: false });
  const { error: upErr } = await admin.from("apple_tokens").upsert({ user_id: who.user.id, refresh_token: refresh, updated_at: new Date().toISOString() });
  if (upErr) { console.error("apple-token", upErr.message); return json({ ok: false }, 500); }
  return json({ ok: true });
});
