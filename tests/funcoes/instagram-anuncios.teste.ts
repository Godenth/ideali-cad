// Rodar: deno run -A --import-map tests/funcoes/mapa.json tests/funcoes/instagram-anuncios.teste.ts
import { G } from './falso.ts'
const E = { SUPABASE_URL: 'https://x', SUPABASE_ANON_KEY: 'anon', SUPABASE_SERVICE_ROLE_KEY: 'chave-servico', IG_ACCESS_TOKEN: 'SEGREDO-IG', IG_USER_ID: '99', IG_OWNER_ID: 'dono', CRON_SECRET: 'cs', METRICAS_CRON_SECRET: 'ms', META_ADS_TOKEN: 'SEGREDO-ADS', META_AD_ACCOUNT_ID: 'act_123' }
for (const [k, v] of Object.entries(E)) Deno.env.set(k, v)
let falhas = 0, n = 0
const ok = (c: boolean, t: string) => { n++; console.log((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++ }
const logs: string[] = []; const log0 = console.log
const j = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s })
globalThis.fetch = ((u: any, o: any) => { u = String(u); G.chamouMeta.push(u); return Promise.resolve(G.meta(u, o)) }) as any
G.usuarios = { 'tk-master': { id: 'dono', admin: true }, 'tk-comum': { id: 'outro', admin: false } }
const carrega = async (f: string) => { await import(`../../supabase/functions/${f}/index.ts`); return G.handler }
const chama = async (h: any, hd: Record<string, string> = {}, b: unknown = {}) => {
  G.chamouMeta.length = 0; logs.length = 0
  console.log = (...a) => { logs.push(a.join(' ')) }
  const r: Response = await h(new Request('https://x/f', { method: 'POST', headers: { 'content-type': 'application/json', ...hd }, body: JSON.stringify(b) }))
  console.log = log0
  const t = await r.text(); let d: any = null; try { d = JSON.parse(t) } catch { /* texto */ }
  return { s: r.status, d, t }
}
const M = { Authorization: 'Bearer tk-master' }, C = { Authorization: 'Bearer tk-comum' }, A = { Authorization: 'Bearer anon' }, S = { Authorization: 'Bearer chave-servico' }

const pub = await carrega('instagram-publicar'), teste = await carrega('instagram-teste'), fila = await carrega('instagram-fila')
const met = await carrega('instagram-metricas'), ads = await carrega('meta-ads-metricas')
for (const [nome, h] of [['publicar', pub], ['teste', teste], ['metricas', met], ['anúncios', ads]] as const) {
  G.db = { posts_agendados: [{ id: 'p1', cliente_id: 'dono', status: 'aprovado' }], conta_metricas_diarias: [], post_metricas: [], meta_ads_diario: [] }
  G.meta = () => j({ id: '1' })
  for (const [q, hd, st] of [['sem login', {}, 401], ['chave pública', A, 401], ['usuário comum', C, 403]] as const) {
    const r = await chama(h, hd as any, { post_id: 'p1' })
    ok(r.s === st && G.chamouMeta.length === 0 && G.db.posts_agendados[0].status === 'aprovado', `${nome}: ${q} recebe ${st} e a Meta não é chamada`)
  }
}
// publicar
const metaPub = (u: string) => u.includes('publishing_limit') ? j({ data: [{ quota_usage: 0, config: { quota_total: 100 } }] }) : u.includes('media_publish') ? j({ id: 'pub1' }) : u.includes('status_code') ? j({ status_code: 'FINISHED' }) : j({ id: 'cont1' })
const post = (id: string, dono: string) => ({ id, cliente_id: dono, status: 'aprovado', tipo: 'story', midia_url: 'https://x/a.png', agendado_para: '2026-01-01T00:00:00Z' })
G.meta = metaPub
G.db = { posts_agendados: [post('a', 'dono'), post('b', 'outro')] }
let r = await chama(pub, M, { post_id: 'a' }); ok(r.s === 200 && G.db.posts_agendados[0].status === 'publicado', 'publicar: master publica o próprio post')
r = await chama(pub, M, { post_id: 'b' }); ok(r.s === 403 && G.chamouMeta.length === 0, 'publicar: post de outra conta é recusado')
r = await chama(pub, S, { post_id: 'b' }); ok(r.s === 403 && G.db.posts_agendados[1].status === 'aprovado', 'publicar: a fila também não publica post de outra conta')
G.db = { posts_agendados: [post('a', 'dono'), post('b', 'outro')] }
G.meta = async (u: string, o: any) => { if (!u.includes('/functions/v1/instagram-publicar')) return metaPub(u); return await pub(new Request(u, { method: 'POST', headers: o.headers, body: o.body })) }
r = await chama(fila, { 'x-cron-secret': 'cs' }); ok(r.d?.publicados === 1 && G.db.posts_agendados[0].status === 'publicado' && G.db.posts_agendados[1].status === 'aprovado', 'fila: publica só o post do dono')
r = await chama(fila, { 'x-cron-secret': 'errado' }); ok(r.s === 401, 'fila: secret errado é recusado')
Deno.env.delete('IG_OWNER_ID'); G.db = { posts_agendados: [post('a', 'dono')] }
r = await chama(fila, { 'x-cron-secret': 'cs' }); ok(r.s === 500 && G.db.posts_agendados[0].status === 'aprovado', 'fila: sem IG_OWNER_ID não publica nada'); Deno.env.set('IG_OWNER_ID', 'dono')
// músicas do Instagram
const mus = await carrega('instagram-musicas')
for (const [q, hd, st] of [['sem login', {}, 401], ['chave pública', A, 401], ['usuário comum', C, 403]] as const) { r = await chama(mus, hd as any, {}); ok(r.s === st && !G.chamouMeta.length, `músicas: ${q} recebe ${st} e a Meta não é chamada`) }
G.meta = () => j({ audio: [{ audio_id: '587', title: 'Sol', display_artist: 'Ana', duration_in_ms: 61000, audio_type: 'music', download_url: 'https://cdn/x.mp3' }, { audio_id: '588', title: 'Som', audio_type: 'original_sound' }, { audio_id: 589, title: 'Mar', audio_type: 'music', download_url: 'javascript:1', on_platform_audio_preview_link: null }] })
r = await chama(mus, M, { q: 'upbeat & sol' }); ok(r.s === 200 && r.d.musicas.length === 2 && r.d.musicas[0].d === 61 && r.d.musicas[1].id === '589' && r.d.musicas[1].u === '', 'músicas: devolve só música, sem som original nem link estranho')
ok(G.chamouMeta[0].includes('ig_audio?audio_type=music&user_id=99') && G.chamouMeta[0].includes('search_query=upbeat+%26+sol') && !r.t.includes('SEGREDO'), 'músicas: busca certa e a chave não volta')
r = await chama(mus, M, {}); ok(!G.chamouMeta[0].includes('search_query'), 'músicas: sem busca pede as em alta')
G.meta = () => j({ audio: [{ audio_id: '1', title: 'A', audio_type: 'music', on_platform_audio_preview_link: 'https://www.instagram.com/x', cover_artwork_thumbnail_uri: 'https://cdn/c.jpg', is_ads_eligible: true }] }); r = await chama(mus, M, {}); ok(r.d.musicas[0].u === '' && r.d.musicas[0].pg === 'https://www.instagram.com/x' && r.d.musicas[0].c === 'https://cdn/c.jpg' && r.d.musicas[0].ads === true, 'músicas: página do Instagram não vira áudio; capa e selo de anúncio vêm')
G.meta = (u: string) => u.includes('/700?') ? j({ audio_id: '700', title: 'Fav', download_url: 'https://cdn/f.mp3' }) : j({ error: { message: 'sumiu' } }, 400); r = await chama(mus, M, { ids: ['700', '701', '../me', '700'] }); ok(r.d.musicas.length === 1 && r.d.musicas[0].u === 'https://cdn/f.mp3' && G.chamouMeta.length === 2 && !r.t.includes('SEGREDO'), 'músicas: favoritas buscam só números válidos')
G.meta = () => j({ error: { code: 10, message: 'sem permissão SEGREDO-IG' } }, 400); r = await chama(mus, M, {}); ok(r.s === 502 && r.d.codigo === 10 && !(r.t + logs.join()).includes('SEGREDO'), 'músicas: recusa da Meta vira erro claro, sem a chave')
{ const reel = (ig: unknown, tipo = 'reel') => ({ ...post('a', 'dono'), tipo, midia_url: 'https://x/a.mp4', slides: [{ ig }] }); let corpo = ''
  const mm = (u: string, o: any) => { if (u.endsWith('/99/media')) corpo = o.body; return metaPub(u) }
  const vai = async (p: any, m: any = mm) => { corpo = ''; G.db = { posts_agendados: [p] }; G.meta = m; await chama(pub, M, { post_id: 'a' }); return new URLSearchParams(corpo).get('audio_configuration') }
  ok(await vai(reel({ id: '587', v: 25 })) === '{"audio_id":"587","audio_volume":25,"video_volume":100}' && G.db.posts_agendados[0].status === 'publicado', 'publicar: reel leva a música escolhida')
  ok(await vai(reel(undefined)) === null && G.db.posts_agendados[0].status === 'publicado', 'publicar: reel sem música sai como antes')
  ok(await vai(reel({ id: '587' }, 'story')) === null && await vai(reel({ id: '1"}' })) === null, 'publicar: story ou número estranho não levam música')
  await vai(reel({ id: '587' }), (u: string, o: any) => u.endsWith('/99/media') ? j({ error: { message: 'audio unavailable' } }, 400) : mm(u, o)); ok(G.db.posts_agendados[0].status === 'erro' && /^Música do Instagram: audio/.test(G.db.posts_agendados[0].erro), 'publicar: música recusada vira erro claro e nada sai') }
// métricas
const hoje = new Date().toISOString().slice(0, 10)
G.db = { conta_metricas_diarias: [{ cliente_id: 'dono', data: hoje, alcance: 50, seguidores: 451 }], post_metricas: [] }
G.meta = () => j({ error: { code: 190, message: 'token expirado SEGREDO-IG' } }, 400)
r = await chama(met, M); ok(r.s === 502 && r.d.codigo === 190, 'métricas: chave recusada vira erro claro (190)')
ok(G.db.conta_metricas_diarias[0].alcance === 50, 'métricas: erro não apaga número bom')
ok(!(r.t + logs.join()).includes('SEGREDO'), 'métricas: a chave não aparece na resposta nem no registro')
const ontem = new Date(Date.now() - 864e5).toISOString().slice(0, 10)
G.db.conta_metricas_diarias.push({ cliente_id: 'dono', data: ontem, seguidores: 449 })
G.meta = (u: string) => u.includes('/99/insights') ? j({ data: [{ name: 'reach', total_value: { value: 70 } }] }) : u.includes('/99/media') ? j({ data: [{ id: 'm1', media_type: 'VIDEO', media_product_type: 'REELS' }] }) : u.includes('/m1/insights') ? j({ data: [{ name: 'views', values: [{ value: 321 }] }, { name: 'reach', values: [{ value: 200 }] }] }) : u.includes('stories') ? j({ data: [] }) : j({ followers_count: 460, media_count: 22 })
r = await chama(met, M, { backfill: true })
const D = (d: string) => G.db.conta_metricas_diarias.find((x: any) => x.data === d)
ok(D(hoje).seguidores === 460 && D(hoje).alcance === 70, 'métricas: hoje atualizado'); ok(D(ontem).seguidores === 449 && D(ontem).alcance === 70, 'métricas: refazer os dias não apaga os seguidores guardados')
ok(G.db.post_metricas[0].tipo === 'reel' && G.db.post_metricas[0].visualizacoes === 321, 'métricas: reel reconhecido e com visualizações')
r = await chama(met, { 'x-cron-secret': 'ms' }); ok(r.s === 200, 'métricas: o cron continua funcionando')
// anúncios
G.db = { meta_ads_diario: [] }
const linha = (c: string, d: string, g: string) => ({ campaign_id: c, campaign_name: 'Camp ' + c, spend: g, impressions: '100', clicks: '9', inline_link_clicks: '5', account_currency: 'BRL', date_start: d })
G.meta = (u: string) => u.includes('after=X') ? j({ data: [linha('2', '2026-12-20', '3.25')] }) : j({ data: [linha('1', '2026-12-20', '10.50')], paging: { cursors: { after: 'X' }, next: 'https://graph.facebook.com/x' } })
r = await chama(ads, { 'x-cron-secret': 'ms' }); ok(r.s === 200 && r.d.dias === 90 && G.db.meta_ads_diario.length === 2, 'anúncios: 1ª carga lê 90 dias e segue a paginação')
ok(G.chamouMeta.every((u: string) => u.includes('/act_123/insights')) && !logs.join().includes('SEGREDO'), 'anúncios: só leitura, e a chave não vai para o registro')
ok(G.db.meta_ads_diario[0].gasto === 10.5 && G.db.meta_ads_diario[0].cliques_link === 5, 'anúncios: gasto e cliques no link certos')
r = await chama(ads, M); ok(r.d.dias === 7 && G.db.meta_ads_diario.length === 2, 'anúncios: rodar de novo não duplica')
G.meta = (u: string) => u.includes('after=X') ? j({ error: { code: 190, message: 'x SEGREDO-ADS' } }, 400) : j({ data: [linha('9', '2026-12-21', '1')], paging: { cursors: { after: 'X' }, next: 'y' } })
r = await chama(ads, M); ok(r.s === 502 && r.d.codigo === 190 && G.db.meta_ads_diario.length === 2 && !r.t.includes('SEGREDO'), 'anúncios: falha no meio não grava pela metade nem mostra a chave')
Deno.env.delete('META_ADS_TOKEN'); r = await chama(ads, M); ok(r.d.codigo === 'sem_secret', 'anúncios: sem chave avisa que falta ligar')
Deno.env.set('META_ADS_TOKEN', 'z'); G.db = {}; r = await chama(ads, M); ok(r.d.codigo === 'sem_tabela', 'anúncios: sem a 109 avisa')
// captura
const serve0 = (Deno as any).serve; (Deno as any).serve = (h: any) => { G.handler = h }
await import('../../supabase/functions/captura/index.ts'); const cap = G.handler
const envia = (camp: string, tel: string) => chama(cap, {}, { u: 'dono-cad', acao: 'enviar', nome: 'Ana Teste', tel, tipo: 'dentista', aceite: true, campanha: camp })
G.db = { captura_paginas: [{ slug: 'dono-cad', user_id: 'dono', ativo: true }], perfis: [], captura_leads: [] }
r = await envia('120210', '11988887777'); ok(r.s === 200 && G.db.captura_leads[0].campanha === '120210', 'captura: guarda a campanha')
r = await envia('<b>x', '11988887776'); ok(r.s === 200 && !('campanha' in G.db.captura_leads[1]), 'captura: campanha estranha é ignorada, contato entra')
G.semColuna = true; r = await envia('120210', '11988887775'); ok(r.s === 200 && G.db.captura_leads.length === 3, 'captura: sem a 109 o contato NÃO se perde')
log0(`\n${n - falhas} passaram, ${falhas} falharam`); Deno.exit(falhas ? 1 : 0)
