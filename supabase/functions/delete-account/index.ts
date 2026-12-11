// Trovino — apagar a conta de dentro do app (exigência da App Store, Guideline 5.1.1(v), e direito do titular na LGPD).
// POST {} com o token da pessoa logada (o app manda sozinho). Apaga TUDO ligado à conta e, por fim, o usuário.
// Deploy com verificação de JWT LIGADA:  supabase functions deploy delete-account
// Usa os segredos padrão do Supabase (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) e, para quem entrou com a Apple,
// os segredos APPLE_* (APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_PRIVATE_KEY, APPLE_CLIENT_ID): revoga o token da Apple antes de apagar (Guideline 5.1.1(v)).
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

const BUCKET = "wine-photos";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);

  const url = Deno.env.get("SUPABASE_URL")!;
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  // quem está pedindo: o token da própria pessoa (nunca um id vindo do corpo)
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: who, error: whoErr } = await admin.auth.getUser(token);
  if (whoErr || !who?.user) return json({ error: "Sessão expirada. Entre de novo e tente outra vez." }, 401);
  const uid = who.user.id;

  const steps: string[] = [];
  const soft = async (name: string, fn: () => Promise<{ error: { message: string } | null }>) => {
    const { error } = await fn();
    // tabela que ainda não existe neste projeto não impede a exclusão
    if (error && !/does not exist|schema cache|relation/i.test(error.message)) throw new Error(`${name}: ${error.message}`);
    steps.push(name);
  };

  try {
    // 1) fotos enviadas pela pessoa (pasta wine-photos/<uid>/)
    for (let page = 0; page < 50; page++) {
      const { data: files, error } = await admin.storage.from(BUCKET).list(uid, { limit: 100 });
      if (error || !files?.length) break;
      await admin.storage.from(BUCKET).remove(files.map((f) => `${uid}/${f.name}`));
      if (files.length < 100) break;
    }
    steps.push("fotos");
    // o vinho continua no catálogo, mas sem a foto dela
    await soft("catálogo sem a foto", () => admin.from("label_wines").update({ photo_path: null }).like("photo_path", `${uid}/%`));

    // 2) quem entrou com a Apple: revoga o acesso do app à conta Apple
    if (appleReady()) {
      const { data: t } = await admin.from("apple_tokens").select("refresh_token").eq("user_id", uid).maybeSingle();
      if (t?.refresh_token) await appleRevoke(t.refresh_token).catch((e) => console.warn("apple revoke", e));
    }
    await soft("token da Apple", () => admin.from("apple_tokens").delete().eq("user_id", uid));

    // 3) dados ligados à conta
    await soft("denúncias", () => admin.from("wine_comment_reports").delete().eq("reporter", uid));
    await soft("bloqueios", () => admin.from("user_blocks").delete().or(`blocker.eq.${uid},blocked.eq.${uid}`));
    await soft("comentários", () => admin.from("wine_comments").delete().eq("user_id", uid));
    await soft("leituras de rótulo", () => admin.from("label_scans").delete().eq("user_id", uid));
    await soft("administração", () => admin.from("app_admins").delete().eq("user_id", uid));
    await soft("progresso", () => admin.from("player_state").delete().eq("user_id", uid));

    // 4) a conta em si
    const { error: delErr } = await admin.auth.admin.deleteUser(uid);
    if (delErr) throw new Error(`conta: ${delErr.message}`);
    steps.push("conta");

    return json({ ok: true, deleted: steps });
  } catch (e) {
    console.error("delete-account", uid, e);
    return json({ error: "Não consegui apagar tudo agora. Tente de novo em alguns minutos; se continuar, fale com a gente pelo e-mail do app." }, 500);
  }
});
