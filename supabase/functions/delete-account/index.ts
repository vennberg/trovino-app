// Trovino — apagar a conta de dentro do app (exigência da App Store, Guideline 5.1.1(v), e direito do titular na LGPD).
// POST {} com o token da pessoa logada (o app manda sozinho). Apaga TUDO ligado à conta e, por fim, o usuário.
// Deploy com verificação de JWT LIGADA:  supabase functions deploy delete-account
// Usa só os segredos padrão do Supabase (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY); não precisa cadastrar nada.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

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

    // 2) dados ligados à conta
    await soft("denúncias", () => admin.from("wine_comment_reports").delete().eq("reporter", uid));
    await soft("bloqueios", () => admin.from("user_blocks").delete().or(`blocker.eq.${uid},blocked.eq.${uid}`));
    await soft("comentários", () => admin.from("wine_comments").delete().eq("user_id", uid));
    await soft("leituras de rótulo", () => admin.from("label_scans").delete().eq("user_id", uid));
    await soft("administração", () => admin.from("app_admins").delete().eq("user_id", uid));
    await soft("progresso", () => admin.from("player_state").delete().eq("user_id", uid));

    // 3) a conta em si
    const { error: delErr } = await admin.auth.admin.deleteUser(uid);
    if (delErr) throw new Error(`conta: ${delErr.message}`);
    steps.push("conta");

    return json({ ok: true, deleted: steps });
  } catch (e) {
    console.error("delete-account", uid, e);
    return json({ error: "Não consegui apagar tudo agora. Tente de novo em alguns minutos; se continuar, fale com a gente pelo e-mail do app." }, 500);
  }
});
