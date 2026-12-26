// Rodar: deno run -A --import-map tests/funcoes/mapa.json tests/funcoes/drive-ligar.teste.ts
import { G } from './falso.ts'
for (const [k, v] of Object.entries({ SUPABASE_URL: 'https://x', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'chave-servico', GOOGLE_CLIENT_SECRET: 'SEGREDO-GOOGLE' })) Deno.env.set(k, v)
let falhas = 0, n = 0; const ok = (c: boolean, t: string) => { n++; console.log((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++ }
const logs: string[] = [], log0 = console.log, tudo: string[] = []; let ped: any[] = [], responde: () => Response
globalThis.fetch = ((u: any, o: any) => { ped.push({ u: String(u), b: Object.fromEntries(o.body) }); return Promise.resolve(responde()) }) as any
const g = (o: unknown, s = 200) => () => new Response(JSON.stringify(o), { status: s })
G.usuarios = { 'tk-master': { id: 'dono', admin: true }, 'tk-m2': { id: 'dono2', admin: true }, 'tk-comum': { id: 'outro', admin: false } }; G.db.drive_chaves = []
await import('../../supabase/functions/drive-ligar/index.ts'); const h = G.handler
const chama = async (b: unknown, tk = 'tk-master') => { ped = []; logs.length = 0; console.log = (...a) => { logs.push(a.join(' ')) }; const r: Response = await h(new Request('https://x/f', { method: 'POST', headers: tk ? { Authorization: 'Bearer ' + tk } : {}, body: JSON.stringify(b) })); console.log = log0; const t = await r.text(); tudo.push(t, ...logs); return { s: r.status, d: JSON.parse(t) } }
const E = 'https://www.googleapis.com/auth/drive.file', bom = { access_token: 'acesso-1', expires_in: 3599, refresh_token: 'RENOVA-SECRETA', scope: E + ' openid' }
responde = g(bom)
for (const [q, tk, s] of [['sem login', '', 401], ['chave pública', 'anon', 401], ['usuário comum', 'tk-comum', 403], ['chamada interna', 'chave-servico', 403]] as const) { const r = await chama({ acao: 'liga', code: 'c' }, tk); ok(r.s === s && !ped.length && !G.db.drive_chaves.length, `${q}: ${s}, não faz nada`) }
let r = await chama({ acao: 'renova' }); ok(r.d.pronto && !r.d.ligado && !ped.length, 'nunca ligou: pronto, mas desligado')
r = await chama({ acao: 'xx' }); ok(r.s === 400, 'pedido inválido')
responde = g({ ...bom, scope: 'openid' }); r = await chama({ acao: 'liga', code: 'c' }); ok(r.d.codigo === 'escopo' && !G.db.drive_chaves.length, 'sem a permissão do Drive não guarda')
responde = g({ error: 'invalid_client' }, 401); r = await chama({ acao: 'liga', code: 'c' }); ok(r.s === 502 && r.d.codigo === 'segredo', 'segredo errado: avisa')
responde = g({ ...bom, refresh_token: undefined }); r = await chama({ acao: 'liga', code: 'c' }); ok(r.d.token === 'acesso-1' && !r.d.ligado, 'Google sem chave permanente: liga só por agora')
responde = g(bom); r = await chama({ acao: 'liga', code: 'COD' }); ok(r.s === 200 && r.d.ligado && r.d.token === 'acesso-1' && ped[0].b.redirect_uri === 'postmessage' && ped[0].b.code === 'COD' && ped[0].u === 'https://oauth2.googleapis.com/token', 'liga e guarda')
const L = G.db.drive_chaves[0]; ok(L.user_id === 'dono' && !JSON.stringify(L).includes('RENOVA'), 'no banco a chave fica cifrada')
responde = g({ access_token: 'acesso-2', expires_in: 3599 }); r = await chama({ acao: 'renova' }); ok(r.d.ligado && r.d.token === 'acesso-2' && ped[0].b.refresh_token === 'RENOVA-SECRETA' && ped[0].b.grant_type === 'refresh_token', 'renova sem janela')
r = await chama({ acao: 'renova' }, 'tk-m2'); ok(!r.d.ligado && !ped.length, 'outra conta não usa a chave')
G.db.drive_chaves.push({ user_id: 'dono2', chave: L.chave }); r = await chama({ acao: 'renova' }, 'tk-m2'); ok(!r.d.ligado && !ped.length && G.db.drive_chaves.length === 1, 'chave copiada para outra conta não abre')
responde = g({ error: 'backend' }, 503); r = await chama({ acao: 'renova' }); ok(r.s === 502 && G.db.drive_chaves.length === 1, 'Google fora do ar: guarda a chave e tenta depois')
responde = g({ error: 'invalid_grant' }, 400); r = await chama({ acao: 'renova' }); ok(!r.d.ligado && r.d.motivo === 'venceu' && !G.db.drive_chaves.length, 'chave cancelada: apaga e pede para ligar')
responde = g(bom); await chama({ acao: 'liga', code: 'c' }); r = await chama({ acao: 'desliga' }); ok(r.s === 200 && !G.db.drive_chaves.length && !ped.length, 'desligar apaga a chave e não mexe no Google')
delete G.db.drive_chaves; r = await chama({ acao: 'renova' }); ok(r.s === 200 && r.d.pronto === false, 'sem a 117: diz que não está pronto')
Deno.env.delete('GOOGLE_CLIENT_SECRET'); r = await chama({ acao: 'renova' }); ok(r.d.pronto === false, 'sem o segredo: diz que não está pronto')
ok(!/RENOVA-SECRETA|SEGREDO-GOOGLE/.test(tudo.join('\n')), 'chave e segredo nunca aparecem na resposta nem no registro')
console.log(`\n${n} testes, ${falhas} falharam`); Deno.exit(falhas ? 1 : 0)
