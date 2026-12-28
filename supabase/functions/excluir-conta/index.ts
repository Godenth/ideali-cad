// Ideali CAD · Exclui a conta do usuário logado e todos os dados dele (LGPD).
// Roda no servidor: a chave service_role nunca vai para o navegador.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { AwsClient } from "npm:aws4fetch@1.0.20";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { erro: "Método não permitido" });

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // Quem está pedindo? Confere o login com o próprio token do usuário.
  const auth = req.headers.get("Authorization") ?? "";
  const userClient = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: { user }, error } = await userClient.auth.getUser();
  if (error || !user) return json(401, { erro: "Não autenticado" });

  const body = await req.json().catch(() => ({}));
  if (body?.confirmacao !== "EXCLUIR") return json(400, { erro: "Confirmação ausente" });

  const admin = createClient(url, service);

  // Trava provisória: se outra empresa ou pessoa usa os mesmos pedidos, a exclusão apagaria os dados dela também
  // (on delete cascade). Nesse caso nada é apagado e o suporte resolve. Se a consulta falhar, também não apaga.
  const { data: emps, error: ee } = await admin.from("odo_empresas").select("id").eq("user_id", user.id);
  const labs = (emps ?? []).map((e: { id: string }) => e.id);
  // deno-lint-ignore no-explicit-any
  const conta = (t: string) => admin.from(t).select("*", { count: "exact", head: true }) as any;
  const L = await Promise.all([
    conta("odo_lab_vinculos").eq("user_id", user.id).eq("status", "aceito"),
    conta("odo_ped_env").eq("user_id", user.id).in("status", ["enviado", "aceito"]),
    conta("odo_ped_msgs").eq("autor", user.id),
    conta("odo_membros").eq("dono_id", user.id).eq("ativo", true),
    conta("odo_parceiros").eq("dono_id", user.id).eq("ativo", true).not("parceiro_id", "is", null),
    conta("odo_parceiros").eq("parceiro_id", user.id).eq("ativo", true),
    ...(labs.length ? [
      conta("odo_lab_vinculos").in("lab_id", labs).eq("status", "aceito"),
      conta("odo_ped_env").in("lab_id", labs).in("status", ["enviado", "aceito"]),
    ] : []),
  ]);
  if (ee || L.some((r) => r.error)) return json(502, { erro: "Não foi possível conferir a sua conta agora. Nada foi apagado. Tente de novo mais tarde." });
  if (L.some((r) => (r.count ?? 0) > 0)) return json(409, { codigo: "conta_ligada", erro: "Sua conta está ligada a outra empresa ou pessoa no Ideali. Para não apagar os pedidos dela, a exclusão é feita pelo suporte. Nada foi apagado." });

  // Apaga os arquivos do usuário no Cloudflare R2 antes de apagar a conta (LGPD).
  const acc = Deno.env.get("R2_ACCOUNT_ID"), kid = Deno.env.get("R2_ACCESS_KEY_ID");
  const sec = Deno.env.get("R2_SECRET_ACCESS_KEY"), bucket = Deno.env.get("R2_BUCKET");
  const { data: arqs } = await admin.from("arquivos").select("storage_key").eq("user_id", user.id).not("storage_key", "is", null);
  if (arqs && arqs.length) {
    if (!acc || !kid || !sec || !bucket) return json(503, { erro: "Não foi possível apagar seus arquivos agora. Tente de novo mais tarde." });
    const r2 = new AwsClient({ accessKeyId: kid, secretAccessKey: sec, service: "s3", region: "auto" });
    for (const a of arqs) {
      const key = String(a.storage_key);
      if (!key.startsWith(user.id + "/")) continue; // só a pasta do próprio usuário
      const u = `https://${acc}.r2.cloudflarestorage.com/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;
      const r = await r2.fetch(u, { method: "DELETE" });
      if (!r.ok && r.status !== 404) return json(502, { erro: "Não foi possível apagar seus arquivos agora. Tente de novo mais tarde." });
    }
  }

  // Apaga as fotos do portfólio da Rede (bucket privado "portfolio", pasta do usuário).
  const { data: fotos } = await admin.storage.from("portfolio").list(user.id, { limit: 100 });
  if (fotos && fotos.length) {
    const { error: e3 } = await admin.storage.from("portfolio").remove(fotos.map((f) => `${user.id}/${f.name}`));
    if (e3) return json(502, { erro: "Não foi possível apagar suas fotos agora. Tente de novo mais tarde." });
  }

  // Apaga os arquivos que são só da pessoa: tudo dentro da pasta dela, inclusive subpastas.
  // Ficam de fora, de propósito, as pastas que outra empresa também pode usar: odonto-casos, odonto-fin, odonto-ped, odonto-chat e odonto-teste.
  for (const nome of ["marketing", "comprovantes", "pedido-img", "odonto-fotos", "odonto-portfolio", "odonto-empresa"]) {
    const balde = admin.storage.from(nome), pastas = [user.id], arquivos: string[] = [];
    const falhou = () => json(502, { erro: "Não foi possível apagar seus arquivos agora. Tente de novo mais tarde." });
    while (pastas.length) {
      const p = pastas.pop()!;
      for (let de = 0; ; de += 100) {
        const { data: L, error: e4 } = await balde.list(p, { limit: 100, offset: de });
        if (e4) return falhou();
        for (const x of L ?? []) (x.id ? arquivos : pastas).push(`${p}/${x.name}`); // sem id = subpasta
        if ((L ?? []).length < 100) break;
      }
    }
    for (let i = 0; i < arquivos.length; i += 100) {
      const { error: e5 } = await balde.remove(arquivos.slice(i, i + 100));
      if (e5) return falhou();
    }
  }

  const { error: e2 } = await admin.auth.admin.deleteUser(user.id);
  if (e2) return json(500, { erro: "Não foi possível excluir a conta" });

  // Todas as tabelas têm "on delete cascade" a partir do usuário: os dados somem junto.
  return json(200, { ok: true });
});
