// Marketing no CAD (só master) e a trava do Marketing no Odonto. node tests/marketing-cad.teste.js
const { chromium } = require('playwright'); const { preparar } = require('./banco-de-mentira'); const fs = require('fs'), path = require('path');
const URL = 'http://127.0.0.1:' + (process.env.PORT || '8765'), saida = path.join(__dirname, 'saida'); fs.mkdirSync(saida, { recursive: true });
let n = 0, falhas = 0; const ok = (c, t) => { n++; console.log((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++; };
const p2 = x => String(x).padStart(2, '0'), dia = k => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() - k); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); };
const ts = k => { const d = new Date(); d.setDate(d.getDate() - k); return d.toISOString(); };
function banco(o = {}) {
  const conta = [], posts = [], ads = [];
  if (!o.parado) for (let k = 0; k < 62; k++) conta.push({ cliente_id: 'u1', data: dia(k), seguidores: 500 - k * 2 + (k === 3 ? -9 : 0), alcance: 100, visitas_perfil: 5, interacoes: 10, curtidas: 6, comentarios: 1, compartilhamentos: 2, salvamentos: 1, coletado_em: ts(k) });
  else for (let k = 0; k < 60; k++) conta.push({ cliente_id: 'u1', data: dia(k), seguidores: k === 32 ? 451 : null, alcance: k >= 32 ? 0 : null, interacoes: k >= 32 ? 0 : null, coletado_em: ts(k) });
  conta.push({ cliente_id: 'OUTRO', data: dia(1), alcance: 999999, interacoes: 1, coletado_em: ts(1) });
  for (let k = 0; k < 6; k++) posts.push({ cliente_id: 'u1', ig_media_id: 'm' + k, tipo: k % 2 ? 'reel' : 'feed', legenda: k === 2 ? '<img src=x onerror=alert(1)> legenda' : 'Post de exemplo número ' + (k + 1), permalink: 'https://instagram.com/p/' + k, publicado_em: ts(o.parado ? 300 + k : 2 + k * 3), alcance: 200, interacoes: 10 + k * 4, curtidas: 8 + k, comentarios: k, salvamentos: null });
  if (o.ads) for (let k = 0; k < 62; k++) { ads.push({ cliente_id: 'u1', conta_id: '1', campanha_id: '111', campanha_nome: 'Coroas para dentistas', data: dia(k), moeda: 'BRL', gasto: 10, cliques_link: 5, coletado_em: ts(0) }); if (k < 10) ads.push({ cliente_id: 'u1', conta_id: '1', campanha_id: '222', campanha_nome: 'Protocolo', data: dia(k), moeda: 'BRL', gasto: 7.5, cliques_link: 2, coletado_em: ts(0) }); }
  const L = (id, camp, st, k) => ({ id, nome: 'Contato ' + id, tel: '1190000' + id, st, criado: dia(k), pag: 1, camp, campEm: dia(k) });
  return { perfis: [{ user_id: 'u1', nome: 'Danilo Cad Cam Planejamento Digital', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok', modo: o.modo || 'claro', leads: o.ads ? [L('1001', '111', 'seq', 2), L('1002', '111', 'cli', 3), L('1003', '222', 'resp', 4), L('1004', undefined, 'seq', 5), L('1005', '111', 'seq', 50)] : [] } }],
    assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }], clientes: [{ id: 'c1', nome: 'Dra. Marina', tipo: 'dentista', deleted_at: null }], pedidos: [], pagamentos: [], tipos_trabalho: [], precos_cliente: [], arquivos: [],
    captura_leads: o.fila || [], captura_paginas: [{ user_id: 'u1', slug: 'danilo', ativo: true }], conta_metricas_diarias: conta, post_metricas: posts, meta_ads_diario: ads };
}
const errs = [];
async function abre(b, { admin = true, db, rota = '#/mais', w = 1440, h = 1000, tema } = {}) {
  const c = await b.newContext({ viewport: { width: w, height: h }, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'], timezoneId: 'America/Sao_Paulo', colorScheme: tema || 'light' }), p = await c.newPage();
  p.on('pageerror', e => { if (!/THREE/.test(e.message)) errs.push(e.message); });
  await preparar(p, { usuario: { id: 'u1', email: 't@t.com' }, db, rpc: admin ? { sou_admin: true } : {} }); await p.goto(URL + '/app/' + rota);
  await p.waitForFunction(() => window.S && S.sessao && ui.dadosOk && !S.carregando, null, { timeout: 15000 }); await p.waitForTimeout(900);
  await p.addStyleTag({ content: '#upd,#passeio,#tut,#festa,.tut-bg,.toast{display:none!important}' }); await p.evaluate(() => { try { if (ui.sheet) closeSheet(); } catch (e) { } }); return p;
}
const foto = (p, f, full) => p.screenshot({ path: path.join(saida, 'mk-' + f + '.png'), fullPage: !!full });
const vai = async (p, s) => { await p.evaluate(s => { ui.tab = 'marketing'; ui.sub = s; render(); }, s); await p.waitForTimeout(500); };
const tx = (p, s) => p.evaluate(s => (document.querySelector(s) || {}).innerText || '', s);
const kpi = (p, l) => p.evaluate(l => { const k = [...document.querySelectorAll('.mk-k')].find(x => x.querySelector('span').textContent === l); return k ? k.querySelector('b').textContent.replace(/\u00a0/g, ' ') : null; }, l);
(async () => {
  const b = await chromium.launch(); let p;
  // usuário comum
  p = await abre(b, { admin: false, db: banco({ ads: true }), rota: '#/marketing/anuncios' });
  ok(await p.evaluate(() => ui.tab === 'dashboard' && !document.querySelector('.mk')), 'comum: link direto cai no Início');
  await p.evaluate(() => { ui.tab = 'mais'; ui.sub = null; render(); }); ok(!/Marketing/.test(await tx(p, '.mh-grid') + await tx(p, '.mh-fora')) && !(await p.$('[data-v="marketing"]')), 'comum: Marketing não aparece em nenhum menu');
  ok(!(await p.evaluate(() => /undefined/.test(document.querySelector('.mh-grid').innerHTML))), 'comum: nenhum ícone "undefined"');
  ok(!(await p.evaluate(() => __CHAMADAS.some(x => /instagram|ads/.test(x)))), 'comum: nenhuma função de marketing é chamada'); await foto(p, 'comum-mais'); await p.context().close();
  // menu master
  p = await abre(b, { db: banco({ ads: true }) }); ok(await p.evaluate(() => MENU.every(g => g[1].every(x => !!ICON[x[0]]))), 'todo item do menu tem ícone');
  await foto(p, 'menu'); await p.click('.mh-c[data-v="marketing"]'); await p.waitForSelector('.ch'); await p.click('.ch [data-a="sub"][data-v="semana"]'); await p.waitForTimeout(300); await p.click('.mk [data-a="sub"][data-v="desempenho"]'); await p.waitForTimeout(500);
  // desempenho
  ok(await kpi(p, 'Alcance') === '3.000' && await kpi(p, 'Curtidas') === '180', 'desempenho: somas de 30 dias certas e só da própria conta');
  ok(await kpi(p, 'Engajamento') === '10,0%' && await kpi(p, 'Seguidores') === '500' && await kpi(p, 'Seguidores ganhos') === '+60', 'desempenho: engajamento, seguidores e ganhos certos');
  ok(!(await p.evaluate(() => document.querySelector('.mk img[src="x"]'))), 'legenda com código não vira código'); ok(await p.evaluate(() => [...document.querySelectorAll('.mk-po')].every(x => x.closest('tr').cells[4].textContent === '—')), 'sem dado vira —');
  await foto(p, 'desempenho', true); await p.click('[data-a="mkPer"][data-v="7"]'); ok(await kpi(p, 'Alcance') === '700', 'desempenho: 7 dias');
  await p.hover('.mk-c:nth-child(3)'); ok(/\d\d\/\d\d: /.test(await tx(p, '.mk-tip')), 'gráfico mostra o número ao passar o mouse');
  await p.click('[data-a="mkPer"][data-v="mes"]'); ok(await kpi(p, 'Alcance') === new Intl.NumberFormat('pt-BR').format(new Date().getDate() * 100), 'desempenho: este mês'); await p.click('[data-a="mkPer"][data-v="30"]');
  // anúncios
  await p.click('.mk [data-a="sub"][data-v="anuncios"]'); await p.waitForTimeout(500);
  ok(await kpi(p, 'Investido') === 'R$ 375,00' && await kpi(p, 'Cliques no link') === '170', 'anúncios: gasto 375 e 170 cliques'); ok(await kpi(p, 'Custo por clique') === 'R$ 2,21', 'anúncios: custo por clique');
  ok(await kpi(p, 'Contatos') === '3' && await kpi(p, 'Custo por contato') === 'R$ 125,00' && await kpi(p, 'Viraram cliente') === '1', 'anúncios: contatos do período, custo e clientes');
  const tab = (await p.evaluate(() => [...document.querySelectorAll('.mk-tb tbody tr')].map(r => [...r.cells].map(c => c.textContent.replace(/\u00a0/g, ' ')).join('|')))).filter(x => /Coroas|Protocolo|Sem camp/.test(x));
  ok(tab[0] === 'Coroas para dentistas|R$ 300,00|150|2|1|R$ 150,00|R$ 300,00' && tab[1] === 'Protocolo|R$ 75,00|20|1|0|R$ 75,00|—' && /^Sem campanha identificada\|—\|—\|1/.test(tab[2]), 'anúncios: tabela por campanha e divisão por zero vira —');
  await foto(p, 'anuncios', true); await p.click('[data-a="mkCopLink"]'); ok(await p.evaluate(() => navigator.clipboard.readText()) === 'https://idealisystems.com/c/?u=danilo&utm_source=instagram&utm_campaign={{campaign.id}}', 'anúncios: link copiado certo');
  const er = await p.evaluate(async () => { const o = sb.functions.invoke; sb.functions.invoke = () => Promise.resolve({ data: null, error: { context: { json: () => Promise.resolve({ codigo: 190 }) } } }); mkAtualiza('ads'); await new Promise(r => setTimeout(r, 400)); sb.functions.invoke = o; return document.querySelector('.mk').innerText; });
  ok(/venceu ou foi cancelada/.test(er) && /375,00/.test(er), 'anúncios: chave vencida avisa e mantém os números');
  ok(await p.evaluate(() => /bloqueou o acesso/.test(mkErro('ig', { codigo: 200, detalhe: 'API access blocked.' }).d) && /não tem permissão/.test(mkErro('ig', { codigo: 200, detalhe: 'Requires permission' }).d)), 'bloqueio da Meta não é confundido com falta de permissão');
  // posts
  await p.click('.mk [data-a="sub"][data-v="posts"]'); await p.waitForTimeout(3200); await foto(p, 'posts', true);
  ok(await p.evaluate(() => document.querySelectorAll('.mk-id button').length === 10 && document.querySelectorAll('canvas[data-mkcv]').length === 5), 'posts: 10 ideias e 5 imagens no carrossel');
  const F = await p.evaluate(async () => { const out = []; for (const x of MK_POSTS) for (const f of ['car', 'uni']) { mkEst().id = x.id; mkEst().fmt = f; for (const a of await mkArquivos()) { const i = await createImageBitmap(a); out.push([i.width, i.height, a.size]); } } return out; });
  ok(F.length === 60 && F.every(x => x[0] === 1080 && x[1] === 1350 && x[2] > 10000), 'posts: as 60 artes saem em 1080x1350');
  await p.evaluate(() => { mkEst().id = 'scan'; mkEst().fmt = 'car'; render(); });
  await p.fill('.mk-leg', 'Minha legenda'); await p.click('[data-a="mkCor"][data-v="cla"]'); ok(await p.inputValue('.mk-leg') === 'Minha legenda', 'posts: legenda mudada não se perde'); await p.waitForTimeout(2800); await foto(p, 'posts-claro');
  const bx = []; p.on('download', d => bx.push(d.suggestedFilename())); await p.click('[data-a="mkBaixa"]'); await p.waitForTimeout(5500); ok(bx.length === 5, 'posts: baixa as 5 imagens');
  await p.click('[data-a="mkFmt"][data-v="reel"]'); ok(/Abertura/.test(await tx(p, '.mk-rt')), 'posts: roteiro de reels'); await foto(p, 'reels'); await p.context().close();
  // coleta parada e anúncios sem ligar
  p = await abre(b, { db: banco({ parado: true }) }); await vai(p, 'desempenho'); ok(await kpi(p, 'Alcance') === '—' && /parou de mandar números/.test(await tx(p, '.mk')), 'coleta parada: aviso e —, nunca 0'); await foto(p, 'parado');
  await vai(p, 'anuncios'); ok(/Como ligar o Meta Ads/.test(await tx(p, '.mk')), 'anúncios sem conta: passo a passo'); await foto(p, 'ligar'); await p.context().close();
  // contato novo chega com a campanha
  p = await abre(b, { db: banco({ ads: true, fila: [{ id: 'q1', user_id: 'u1', nome: 'Novo Contato', tipo: 'dentista', telefone: '11955554444', origem: 'insta', campanha: '222', criado_em: ts(0) }] }) });
  await p.evaluate(() => capSync()); await p.waitForTimeout(300); ok(await p.evaluate(() => S.prefs.leads.some(l => l.tel === '11955554444' && l.camp === '222')), 'contato novo guarda a campanha'); await vai(p, 'anuncios'); ok(await kpi(p, 'Contatos') === '4', 'contato novo entra na conta'); await p.context().close();
  // celular e escuro
  p = await abre(b, { db: banco({ ads: true }), w: 390, h: 844, tema: 'dark' }); await p.evaluate(() => { document.documentElement.setAttribute('data-theme', 'dark'); });
  for (const s of ['desempenho', 'anuncios', 'posts']) { await vai(p, s); if (s === 'posts') await p.waitForTimeout(2800); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'celular ' + s + ': sem rolagem para o lado'); await foto(p, 'cel-' + s); } await p.context().close();
  // Odonto
  for (const adm of [false, true]) {
    p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); await preparar(p, { usuario: { id: 'u1', email: 't@t.com' }, db: {}, rpc: { sou_admin: adm } }); await p.goto(URL + '/odonto/app/'); await p.waitForTimeout(1500);
    const r = await p.evaluate(adm => { RL.admin = adm; S.role = 'prot'; return { pode: mktPode(), menu: PMENU.some(x => x[0] === 'marketing') }; }, adm);
    const h = await p.evaluate(() => { try { S.tab = S.tab || {}; S.tab.prot = 'marketing'; return rProt(); } catch (e) { return 'ERRO ' + e.message; } });
    ok(r.pode === adm && h.length > 200 && /mkt-tabs/.test(h) === adm && /data-v="marketing"/.test(h) === adm, 'Odonto ' + (adm ? 'master vê' : 'comum não vê') + ' o Marketing' + (h.startsWith('ERRO') ? ' → ' + h : '')); await p.context().close();
  }
  ok(!errs.length, 'nenhum erro de JavaScript' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 4).join(' | ') : '')); await b.close(); console.log(`\n${n - falhas} passaram, ${falhas} falharam`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
