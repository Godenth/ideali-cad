// Ideali Odonto · Entrevista por vídeo: entrega uma credencial temporária do Cloudflare TURN.
// Serve só para quando a internet de alguém bloqueia a ligação direta entre os dois aparelhos.
// Quem decide se a pessoa pode entrar é o banco (odo_entr_abre, com o login dela): só os dois da entrevista e só perto do horário.
// Segredos (ficam no servidor, nunca no site): CF_TURN_ID e CF_TURN_TOKEN. Sem eles, a sala funciona só com ligação direta.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { erro: "Use POST" });
  const id = (await req.json().catch(() => ({})))?.id;
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return json(400, { erro: "Entrevista inválida" });
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    auth: { persistSession: false },
  });
  const { data, error } = await sb.rpc("odo_entr_abre", { p_id: id });
  if (error || !data?.aberta) return json(403, { erro: "Sala fechada" });

  const chave = Deno.env.get("CF_TURN_ID"), token = Deno.env.get("CF_TURN_TOKEN");
  if (!chave || !token) return json(200, { iceServers: [], falta: true });
  try {
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(chave)}/credentials/generate-ice-servers`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: 10800 }),
      signal: AbortSignal.timeout(4000),
    });
    if (!r.ok) { console.error("cloudflare", r.status); return json(200, { iceServers: [] }); }
    const d = await r.json();
    // a porta 53 é bloqueada pelos navegadores e só atrasa a ligação
    const lista = (d.iceServers ?? []).map((s: { urls: string | string[] }) => ({ ...s, urls: [s.urls].flat().filter((u) => !/:53(\?|$)/.test(u)) }));
    return json(200, { iceServers: lista });
  } catch (e) {
    console.error("cloudflare", (e as Error)?.name);
    return json(200, { iceServers: [] });
  }
});
