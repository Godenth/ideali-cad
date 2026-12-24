// Mika: fotos no Google Drive + piloto automático. Google e Supabase são falsos. node tests/mika-auto.teste.js
const { chromium } = require('playwright'); const { preparar } = require('./banco-de-mentira'); const fs = require('fs'), path = require('path');
const URL_ = 'http://127.0.0.1:' + (process.env.PORT || '8765'), saida = path.join(__dirname, 'saida'); fs.mkdirSync(saida, { recursive: true });
let n = 0, falhas = 0; const ok = (c, t) => { n++; console.log((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++; };
/* ---- Drive falso ---- */
function drive() {
  const D = { f: {}, seq: 1, pedidos: [], erro: null, lento: 0 };
  const novo = o => { const id = 'arq' + D.seq++; return D.f[id] = Object.assign({ id, appProperties: {}, parents: [], trashed: false, createdTime: new Date(Date.now() + D.seq).toISOString() }, o); };
  D.novo = novo;
  D.trata = async r => {
    const q = r.request(), u = new URL(q.url()), m = q.method(), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': 'Location' };
    const j = (b, s = 200, h = {}) => r.fulfill({ status: s, headers: { ...H, 'content-type': 'application/json', ...h }, body: JSON.stringify(b) });
    if (m === 'OPTIONS') return r.fulfill({ status: 204, headers: H }); D.pedidos.push(m + ' ' + u.pathname + ' ' + (u.searchParams.get('q') || ''));
    if (u.pathname.includes('/sessao/')) { const f = D.f[u.pathname.split('/').pop()]; f.dados = q.postDataBuffer(); f.size = String((f.dados || '').length); return j(f); }
    if (q.headers().authorization !== 'Bearer tok-google') return j({ error: { code: 401 } }, 401);
    if (D.erro) { const e = D.erro; return j(e.b, e.s); }
    if (u.pathname.endsWith('/about')) return j({ user: { emailAddress: 'teste@gmail.com' } });
    if (u.pathname.startsWith('/upload/')) { const f = novo(q.postDataJSON()); f.mimeType = q.headers()['x-upload-content-type']; return j({}, 200, { Location: 'https://www.googleapis.com/sessao/' + f.id }); }
    const id = decodeURIComponent((u.pathname.match(/files\/([^/]+)/) || [])[1] || '');
    if (!id && m === 'POST') return j(novo(q.postDataJSON()));
    if (!id) { const s = u.searchParams.get('q'), v = (s.match(/value='([^']+)'/) || [])[1], p = (s.match(/^'([^']+)' in parents/) || [])[1]; return j({ files: Object.values(D.f).filter(f => !f.trashed && (!v || f.appProperties.ideali === v) && (!p || (f.parents.includes(p) && /folder/.test(f.mimeType)))).map(({ dados, ...f }) => f).reverse() }); }
    if (u.searchParams.get('alt') === 'media') return r.fulfill({ status: 200, headers: { ...H, 'content-type': D.f[id].mimeType }, body: D.f[id].dados });
    if (m === 'PATCH') { const b = q.postDataJSON(), f = D.f[id]; if (b.appProperties) f.appProperties = { ...f.appProperties, ...b.appProperties }; if (b.name) f.name = b.name; if (b.trashed) f.trashed = true; const { dados, ...x } = f; return j(x); }
    return j({}, 404);
  }; return D;
}
const errs = [];
async function abre(b, D, { admin = true, posts = [], w = 1440, h = 1000, prefs = {}, tema } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, timezoneId: 'America/Sao_Paulo', colorScheme: tema || 'light', serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => { if (!/THREE/.test(e.message)) errs.push(e.message); }); p.on('dialog', d => d.accept());
  await p.route(/^https:\/\/www\.googleapis\.com\//, D.trata); await p.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: `window.google={accounts:{oauth2:{hasGrantedAllScopes:()=>!window.__semEscopo,initTokenClient:o=>{window.__escopo=o.scope;return {requestAccessToken:()=>setTimeout(()=>window.__fechou?o.error_callback({type:'popup_closed'}):o.callback({access_token:'tok-google',expires_in:3600}),20)}}}}}` }));
  const db = { perfis: [{ user_id: 'u1', nome: 'Danilo Alves', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok', modo: 'claro', ...prefs } }], assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }], clientes: [{ id: 'c1', nome: 'Dra. Marina', tipo: 'dentista', deleted_at: null }], pedidos: [], pagamentos: [], tipos_trabalho: [], precos_cliente: [], arquivos: [], captura_leads: [], captura_paginas: [], post_metricas: [], meta_ads_diario: [], conta_metricas_diarias: [{ cliente_id: 'u1', data: new Date().toLocaleDateString('en-CA'), alcance: 1, seguidores: 9, coletado_em: new Date().toISOString() }], posts_agendados: posts };
  await preparar(p, { usuario: { id: 'u1', email: 't@t.com' }, db, rpc: admin ? { sou_admin: true } : {} }); await p.goto(URL_ + '/app/#/marketing'); await p.waitForFunction(() => window.S && S.sessao && ui.dadosOk && !S.carregando, null, { timeout: 15000 }); await p.waitForTimeout(700);
  await p.addStyleTag({ content: '#upd,#passeio,#tut,#festa,.tut-bg,.toast{display:none!important}' });
  await p.evaluate(() => { try { if (ui.sheet) closeSheet(); } catch (e) { } window.__ARQ = {}; window.__REM = []; window.__TIPO = {}; const o = sb.storage.from; sb.storage.from = b => b !== 'marketing' ? o.call(sb.storage, b) : { upload: (p, f, op) => { if (window.__falhaNo && Object.keys(__ARQ).length >= __falhaNo) return Promise.resolve({ error: { message: 'x' } }); __ARQ[p] = URL.createObjectURL(f); __TIPO[p] = [op.contentType, f.size]; return Promise.resolve({ data: { path: p }, error: null }); }, remove: L => { __REM.push(...L); L.forEach(x => delete __ARQ[x]); return Promise.resolve({ data: [], error: null }); }, getPublicUrl: p => ({ data: { publicUrl: __ARQ[p] || 'about:blank' } }) }; });
  return p;
}
const foto = (p, f, full) => p.screenshot({ path: path.join(saida, 'mika-' + f + '.png'), fullPage: !!full }), tx = p => p.evaluate(() => document.querySelector('.mk').innerText);
const vai = async (p, s) => { await p.evaluate(s => { ui.tab = 'marketing'; ui.sub = s; render(); }, s); await p.waitForTimeout(500); }, bd = p => p.evaluate(() => __BANCO.posts_agendados);
const entra = async p => { await p.click('[data-a="mdEntra"]'); await p.waitForTimeout(600); };
(async () => {
  const b = await chromium.launch(); let D, p;
  /* fotos de teste: desenhos simples, em pé e deitada */
  const pg = await b.newPage(); const F = []; const cor = ['#7a4a8f', '#2c6e7f', '#3c4a78', '#8a5a4a', '#4b6a55', '#5b3fa8'];
  for (let i = 0; i < 6; i++) F.push({ name: 'foto ' + (i + 1) + '.png', mimeType: 'image/png', buffer: Buffer.from(await pg.evaluate(([c, i]) => { const v = document.createElement('canvas'); v.width = i % 2 ? 1500 : 3000; v.height = i % 2 ? 2400 : 2000; const g = v.getContext('2d'), a = g.createLinearGradient(0, 0, v.width, v.height); a.addColorStop(0, c); a.addColorStop(1, '#15131f'); g.fillStyle = a; g.fillRect(0, 0, v.width, v.height); g.fillStyle = '#f2ece0'; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(v.width * (.14 + k * .12), v.height * (.62 - Math.sin(k / 6 * Math.PI) * .22), v.width * .05, v.height * .09, 0, 0, 7); g.fill(); } return v.toDataURL('image/png').split(',')[1]; }, [cor[i], i]), 'base64') }); await pg.close();
  const video = { name: 'bancada.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(4000, 1) };

  D = drive(); p = await abre(b, D, { admin: false }); ok(await p.evaluate(() => ui.tab === 'dashboard' && !document.querySelector('.mk')) && !D.pedidos.length, 'comum: não vê a página nem chama o Google'); await p.context().close();

  D = drive(); p = await abre(b, D); ok(/Abasteça a Mika/.test(await tx(p)), 'abre em Abastecer a Mika'); await foto(p, '1-entrar');
  await p.evaluate(() => { window.__fechou = 1; }); await entra(p); ok(/fechada antes de terminar/.test(await tx(p)), 'fechou a janela do Google: aviso claro'); await p.evaluate(() => { window.__fechou = 0; window.__semEscopo = 1; }); await entra(p); ok(/Faltou marcar/.test(await tx(p)), 'não marcou a permissão: aviso claro'); await p.evaluate(() => { window.__semEscopo = 0; });
  await entra(p); ok(await p.evaluate(() => __escopo) === 'https://www.googleapis.com/auth/drive.file', 'pede só a permissão simples (drive.file)');
  ok(Object.values(D.f).filter(f => f.name === 'Ideali - Mika').length === 1 && /teste@gmail/.test(await tx(p)), 'cria a pasta Ideali - Mika uma vez');
  const f5 = async () => { await p.reload(); await p.waitForFunction(() => window.S && S.sessao && ui.dadosOk && !S.carregando, null, { timeout: 15000 }); await p.waitForTimeout(900); };
  { const D2 = drive(), q = await abre(b, D2), p0 = p; p = q; await entra(p); await f5(); const n0 = Object.values(D2.f).length;
    ok(/Seus temas/.test(await tx(p)) && /teste@gmail/.test(await tx(p)) && n0 === 1, 'F5: o Drive continua ligado e não cria outra pasta');
    ok(await p.evaluate(() => !JSON.stringify(Object.assign({}, localStorage)).includes('tok-google') && !JSON.stringify(__BANCO).includes('tok-google')), 'a chave do Google não vai para o banco nem para o localStorage');
    await p.evaluate(() => { ui.sub = 'calendario'; }); await f5(); ok(await p.evaluate(() => mdLigado()), 'F5 de novo: segue ligado');
    await p.evaluate(() => { const g = JSON.parse(sessionStorage.io_md_drive); g.exp = Date.now(); sessionStorage.io_md_drive = JSON.stringify(g); }); await f5(); ok(await p.evaluate(() => !mdLigado() && !sessionStorage.io_md_drive), 'passou da hora: pede para entrar e apaga a chave');
    await vai(p, 'abastecer'); await entra(p); await p.evaluate(() => { const g = JSON.parse(sessionStorage.io_md_drive); g.uid = 'outro'; sessionStorage.io_md_drive = JSON.stringify(g); }); await f5(); ok(await p.evaluate(() => !mdLigado() && !sessionStorage.io_md_drive), 'outra conta do Ideali não herda a ligação');
    await vai(p, 'abastecer'); await entra(p); await p.evaluate(() => { mdE().tok = 'velho'; }); await p.evaluate(() => mdApi('about').catch(() => 0)); ok(await p.evaluate(() => !sessionStorage.io_md_drive), 'chave recusada pelo Google é apagada');
    await p.context().close(); p = p0; }
  const tema = async (nome, as) => { await p.click('[data-a="mdNovoTema"]'); await p.fill('#md-nome', nome); await p.selectOption('#md-as', as); await p.click('#md-ft [type=submit]'); await p.waitForTimeout(400); };
  await tema('Implantes', 'imp'); ok(Object.values(D.f).some(f => f.name === 'Implantes' && f.appProperties.ideali === 'mika-tema'), 'tema vira pasta no Drive');
  await p.setInputFiles('#md-arq', [...F.slice(0, 4), video, { name: 'contrato.pdf', mimeType: 'application/pdf', buffer: Buffer.from('x') }]); await p.waitForFunction(() => !mdE().env, null, { timeout: 20000 }); await p.waitForTimeout(700);
  const A1 = Object.values(D.f).filter(f => f.appProperties.ideali === 'midia'); ok(A1.length === 5 && /contrato.pdf: não é foto/.test(await tx(p)), 'envia 4 fotos e 1 vídeo; recusa o PDF e diz qual');
  ok(A1.filter(f => f.mimeType === 'image/jpeg').length === 4 && A1.every(f => f.appProperties.ok === '0'), 'fotos viram JPEG e chegam sem conferência');
  const T1 = await p.evaluate(async b64 => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + b64)).blob()); return [i.width, i.height]; }, A1.find(f => f.name === 'foto 2.jpg').dados.toString('base64')); ok(Math.max(...T1) === 1600 && T1[1] > T1[0], 'foto em pé reduzida para 1600 sem deitar');
  await p.click('[data-a="mdErroX"]'); await p.click('.md-cf'); await p.waitForTimeout(300); ok(Object.values(D.f).filter(f => f.appProperties.ok === '1').length === 1, 'confirmar uma foto grava no Drive'); await foto(p, '3-tema', true);
  await p.click('[data-a="mdOkTodas"]'); await p.waitForTimeout(600); ok(Object.values(D.f).filter(f => f.appProperties.ok === '1').length === 5, 'conferir todas');
  await p.click('[data-a="mdTextos"]'); await p.fill('#md-tt', 'Mais um implante planejado'); await p.fill('#md-tl', 'Meu texto <b>de teste</b>'); await p.click('[data-a="mdTxOk"]'); await p.waitForTimeout(300); ok(/1 texto seu/.test(await tx(p)), 'texto próprio do tema');
  await p.click('[data-a="mdVolta"]'); await tema('Bastidores', ''); await p.setInputFiles('#md-arq', F.slice(3)); await p.waitForFunction(() => !mdE().env, null, { timeout: 20000 }); await p.waitForTimeout(300); await p.click('[data-a="mdOkTodas"]'); await p.waitForTimeout(400); await p.click('[data-a="mdVolta"]'); await tema('Placas', 'placa'); await p.click('[data-a="mdVolta"]'); await p.waitForTimeout(700); await foto(p, '2-temas');
  // montar
  await vai(p, 'calendario'); ok(/vazio/.test(await tx(p)), 'calendário vazio avisa'); await p.click('[data-a="mdMontar"]'); ok(/publicados sozinhos/.test(await p.innerText('#sheet')), 'antes de montar, avisa que publica sozinho'); await foto(p, 'montar');
  await p.evaluate(() => { A.mdMontaOk(); mdMonta(); }); await p.waitForTimeout(900); await foto(p, 'montando'); await p.waitForFunction(() => !mdE().monta, null, { timeout: 90000 }); await p.waitForTimeout(700); let P = await bd(p);
  const esp = await p.evaluate(() => { let k = 0; for (let i = 0; i < 30; i++) { const d = new Date(addDays(today(), i) + 'T18:00:00'); if ([1, 3, 5].includes(d.getDay()) && d > Date.now() + 18e5) k++; } return k; });
  ok(P.length === esp && P.every(x => x.status === 'aprovado'), 'monta ' + esp + ' posts, um por dia marcado, sem duplicar com clique duplo');
  ok(P.every(x => { const h = new Date(new Date(x.agendado_para).getTime() - 3 * 36e5); return h.getUTCHours() === 18 && [1, 3, 5].includes(h.getUTCDay()); }), 'segunda, quarta e sexta, às 18h de São Paulo');
  const TP = await p.evaluate(() => __TIPO), IM = Object.entries(TP).filter(x => !/mp4/.test(x[0])); ok(IM.length > 10 && IM.every(x => x[1][0] === 'image/jpeg' && x[1][1] < 8e6) && Object.keys(TP).every(k => k.startsWith('u1/pecas/')), 'imagens em JPEG, na pasta da conta');
  ok(P.filter(x => x.tipo === 'carrossel').every(x => x.slides.length === 5 && x.slides.every(s => s.png_path)) && P.filter(x => x.tipo === 'feed').every(x => x.midia_url), 'carrossel com 5 imagens e post com imagem'); ok(P.filter(x => x.tipo === 'reel').length === 1, 'vídeo entra uma vez só');
  const ks = P.map(x => x.slides[0].k); ok(new Set(ks.slice(0, 11)).size === 11, 'os 11 textos saem antes de repetir'); ok(P.some(x => x.legenda === 'Meu texto <b>de teste</b>'), 'usa o texto próprio'); await foto(p, '4-calendario', true);
  // post
  const abrePost = async t => { const id = (await bd(p)).find(x => x.tipo === t).id; await p.evaluate(i => A.mdPost({ v: i }), id); await p.waitForTimeout(400); return id; }; let id = await abrePost('carrossel'); await foto(p, 'post');
  let an = (await bd(p)).find(x => x.id === id).slides[0]; await p.click('[data-a="mdPFoto"]'); await p.waitForTimeout(1200); let de = (await bd(p)).find(x => x.id === id).slides; ok(de[0].mid !== an.mid && de[0].png_path !== an.png_path && de.length === 5 && await p.evaluate(x => __REM.includes(x), an.png_path), 'trocar foto muda a capa e apaga a antiga');
  await p.fill('#md-pd', await p.evaluate(() => addDays(today(), -1))); await p.click('[data-a="mdPSalva"]'); await p.waitForTimeout(200); ok(new Date((await bd(p)).find(x => x.id === id).agendado_para) > Date.now(), 'não aceita data que já passou'); await p.fill('#md-pd', await p.evaluate(() => addDays(today(), 9))); await p.fill('#md-pt', '09:15'); await p.fill('#md-pl', 'Legenda nova'); await p.click('[data-a="mdPSalva"]'); await p.waitForTimeout(400); let x = (await bd(p)).find(x => x.id === id); ok(x.legenda === 'Legenda nova' && /T12:15/.test(x.agendado_para), 'muda legenda, dia e hora');
  await vai(p, 'calendario'); await p.click('[data-a="mdPausa"]'); await p.waitForTimeout(400); ok((await bd(p)).every(x => x.status === 'aguardando'), 'pausar tudo'); await p.click('[data-a="mdRetoma"]'); await p.waitForTimeout(400); ok((await bd(p)).every(x => x.status === 'aprovado'), 'retomar');
  await p.evaluate(() => { __BANCO.posts_agendados[0].status = 'publicando'; }); id = P[0].id; await p.evaluate(i => { A.mdPApaga({ v: i }); }, id); await p.waitForTimeout(300); ok((await bd(p)).some(x => x.id === id), 'não apaga post que está sendo publicado');
  await p.evaluate(() => { const L = __BANCO.posts_agendados; L[0].status = 'publicado'; L[1].status = 'erro'; L[1].erro = 'API access blocked.'; mdPosts(true); }); await p.waitForTimeout(400); ok(/1 post não saiu/.test(await tx(p)), 'mostra post que não saiu'); await p.evaluate(i => A.mdPost({ v: i }), P[1].id); await p.waitForTimeout(200); ok(/Meta recusou/.test(await p.innerText('#sheet')), 'motivo em português'); await p.evaluate(() => closeSheet());
  // chave vencida
  D.erro = { s: 401, b: { error: { code: 401 } } }; await vai(p, 'abastecer'); await p.click('.md-t:not(.novo)'); await p.evaluate(() => { const f = mdDo(mdE().tema)[0]; A.mdApaga({ v: f.id }); }); await p.waitForTimeout(300); ok(/Ligar de novo/.test(await tx(p)), 'ligação vencida: botão Ligar de novo'); D.erro = null; await p.context().close();

  // falha no meio
  const T2 = drive(); p = await abre(b, T2); await vai(p, 'calendario'); await p.evaluate(() => { window.__falhaNo = 7; A.mdMontar(); A.mdMontaOk(); }); await p.waitForFunction(() => !mdE().monta, null, { timeout: 60000 }); await p.waitForTimeout(500); P = await bd(p);
  ok(P.length === 2 && P.every(x => x.status === 'aprovado' && x.slides.every(s => s.png_path)) && /2 posts ficaram agendados, mas parei/.test(await tx(p)), 'falha no envio: nenhum post pela metade é aprovado');
  ok(await p.evaluate(() => Object.keys(__ARQ).length) === 6, 'falha no envio: apaga os arquivos soltos'); await p.evaluate(() => { window.__falhaNo = 0; A.mdMontar(); A.mdMontaOk(); }); await p.waitForFunction(() => !mdE().monta && mdE().posts, null, { timeout: 90000 }); await p.waitForTimeout(300); P = await bd(p); ok(new Set(P.map(x => x.agendado_para)).size === P.length && P.length === esp, 'montar de novo completa só o que falta (sem Drive, só texto)'); await p.context().close();
  // posts antigos ficam de fora
  const velho = { id: 'v1', cliente_id: 'u1', tipo: 'feed', status: 'aguardando', gerado_por_mika: true, slides: [{ png_path: 'x.png' }], agendado_para: new Date(Date.now() - 5 * 864e5).toISOString() }; p = await abre(b, drive(), { posts: [velho] }); await vai(p, 'calendario'); ok(await p.evaluate(() => mdE().posts.length === 0) && !(await p.$('[data-a="mdRetoma"]')), 'posts antigos do Estúdio não entram nem são retomados'); await p.context().close();
  // Drive não ativado
  D = drive(); D.erro = { s: 403, b: { error: { code: 403, errors: [{ reason: 'accessNotConfigured' }] } } }; p = await abre(b, D); await entra(p); ok(/Falta ativar o Google Drive/.test(await tx(p)), 'Drive não ativado: diz o que falta'); await p.context().close();
  // celular
  D = drive(); const rz = D.novo({ name: 'Ideali - Mika', mimeType: 'application/vnd.google-apps.folder', appProperties: { ideali: 'mika-raiz' } }), tt = D.novo({ name: 'Implantes', mimeType: 'application/vnd.google-apps.folder', parents: [rz.id], appProperties: { ideali: 'mika-tema' } }); F.forEach(f => D.novo({ name: f.name, mimeType: 'image/png', dados: f.buffer, parents: [tt.id], appProperties: { ideali: 'midia', ok: '1', usos: '0' } }));
  p = await abre(b, D, { w: 390, h: 844, tema: 'dark', prefs: { modo: 'escuro' } }); await foto(p, 'cel-1'); await entra(p); ok(Object.values(D.f).filter(f => f.appProperties.ideali === 'mika-raiz').length === 1, 'entrar de novo reaproveita a pasta'); await foto(p, 'cel-2'); await p.click('.md-t:not(.novo)'); await p.waitForTimeout(3500); ok(await p.evaluate(() => [...document.querySelectorAll('.md-i img')].every(i => i.complete && i.naturalWidth > 0)), 'celular: todas as fotos aparecem'); await foto(p, 'cel-3'); const larg = () => p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1); let l = await larg(); await vai(p, 'calendario'); await p.evaluate(() => { A.mdMontar(); A.mdMontaOk(); }); await p.waitForFunction(() => !mdE().monta && mdE().posts, null, { timeout: 90000 }); await p.waitForTimeout(500); await foto(p, 'cel-4'); ok(l && await larg(), 'celular: sem rolagem para o lado'); await p.context().close();
  ok(!errs.length, 'nenhum erro de JavaScript' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 4).join(' | ') : '')); await b.close(); console.log(`\n${n - falhas} passaram, ${falhas} falharam`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
