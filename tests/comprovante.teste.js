// Comprovante de pagamento: subir arquivo, ver/trocar/apagar, 📎 nas listas, RLS entre usuários, sem comprovante e celular.
// Uso: node tests/comprovante.teste.js  (precisa de python -m http.server 8796 na raiz)
// Variáveis: PORT (padrão 8796)
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const fs = require('fs');
const path = require('path');

const URL = 'http://127.0.0.1:' + (process.env.PORT || '8796') + '/app/';
const saida = path.join(__dirname, 'saida');
fs.mkdirSync(saida, { recursive: true });
let falhas = 0; const R = []; const errs = [];
const ok = (c, t) => { R.push((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++; };

function rowPedido(o) {
  return Object.assign({
    numero: 1, cliente_id: null, paciente: '', elementos: [], tipo_trabalho_id: null,
    valor: 0, status: 'finalizado', recebido_em: null, enviado_em: null, urgente: false,
    cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0
  }, o);
}

const hoje = new Date();
const dia = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
const menos = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return dia(d); };

// pedidos finalizados em aberto (sem pago_em): dá para registrar pagamento por cima
const db = () => ({
  perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok' } }],
  assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
  clientes: [
    { id: 'c1', nome: 'Dra. Marina Alves', telefone: '11988887777', tipo: 'dentista', deleted_at: null },
    { id: 'c2', nome: 'Lab Prótese Sul', telefone: '11966665555', tipo: 'laboratorio', deleted_at: null }
  ],
  tipos_trabalho: [{ id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 100, ativo: true, deleted_at: null }],
  precos_cliente: [],
  pedidos: [
    rowPedido({ numero: 301, cliente_id: 'c1', paciente: 'Ana Lima', elementos: [11], tipo_trabalho_id: 't1', valor: 100, recebido_em: menos(20), enviado_em: menos(15), itens: [{ d: 11, t: 't1' }] }),
    rowPedido({ numero: 302, cliente_id: 'c1', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 150, recebido_em: menos(18), enviado_em: menos(14), itens: [{ d: 12, t: 't1' }] }),
    rowPedido({ numero: 303, cliente_id: 'c1', paciente: 'Carla Dias', elementos: [13], tipo_trabalho_id: 't1', valor: 110, recebido_em: menos(16), enviado_em: menos(12), itens: [{ d: 13, t: 't1' }] })
  ],
  pagamentos: []
});

async function abre(p, uid) {
  await preparar(p, { usuario: { id: uid || 'u1', email: (uid || 'u1') + '@ideali.com' }, db: db() });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'pedidos'; render(); agendaSync = function () {}; save = function () {}; try { if (ui.sheet) closeSheet(); } catch (e) { } try { if (window.passeioTira) passeioTira(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(2200);
}

const vai = (p, tab) => p.evaluate(t => { try { if (ui.sheet) closeSheet(); } catch (e) { } ui.tab = t; ui.sub = null; render(); }, tab);

async function limpa(p) {
  await p.evaluate(() => {
    try { if (ui.sheet) closeSheet(); } catch (e) { }
    try { if (ui.tut) tutFecha(); } catch (e) { }
    var t = document.getElementById('tut'); if (t && t.parentNode) t.parentNode.removeChild(t);
    try { if (ui.upd) ui.upd = null; } catch (e) { }
    var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u);
    try { if (window.passeioTira) passeioTira(); } catch (e) { }
  });
  await p.waitForTimeout(120);
}

// abre o form de pagamento por cima do devedor (vem com cliente e pedidos preenchidos)
const abreForm = p => p.evaluate(cid => A.recebi({ id: cid }), 'c1');
const submete = p => p.evaluate(() => { var f = document.querySelector('form[data-form="pagamento"]'); f.querySelector('button[type="submit"]').click(); });
const esperaToast = p => p.waitForFunction(() => { var t = document.getElementById('toast'); return t && !t.hidden && t.textContent.trim(); }, null, { timeout: 6000 });
const pgs = p => p.evaluate(() => S.pagamentos.map(function (g) { return { id: g.id, valor: g.valor, data: g.data, forma: g.forma, obs: g.obs, key: g.comprovanteKey, pedidos: (g.pedidos || []).slice() }; }));
const abreDet = (p, id) => p.evaluate(i => A.verPagamento({ id: i }), id);

// troca window.open por um espião que guarda as URLs
const espiaOpen = p => p.evaluate(() => { window.__OPEN = []; window.open = function (u) { window.__OPEN.push(String(u)); return null; }; });
// guarda os caminhos que o app pede para remover no bucket
const espiaRemove = p => p.evaluate(() => {
  window.__REMOVED = [];
  var de = sb.storage.from.bind(sb.storage);
  sb.storage.from = function (b) {
    var o = de(b);
    if (b === 'comprovantes') { var rm = o.remove.bind(o); o.remove = function (ps) { window.__REMOVED.push((ps || []).slice()); return rm(ps); }; }
    return o;
  };
});

const PDF = { name: 'comprovante.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<>/Type/Catalog>>endobj\ntrailer<<>>\n%%EOF\n') };
const PNG = { name: 'comprovante.png', mimeType: 'image/png', buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 0x1f, 0x15, 0xc4, 0x89]) };

let pg1 = null; // pagamento com comprovante do teste 1

(async () => {
  const b = await chromium.launch();

  /* ===== 1, 2, 3, 4 e 6: usuário comum, PC ===== */
  const c1 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p1 = await c1.newPage();
  p1.on('pageerror', e => errs.push('pc: ' + e.message));
  try {
    await abre(p1, 'u1');

    /* 1) registrar pagamento com comprovante (PDF) */
    await vai(p1, 'devendo');
    await p1.waitForTimeout(300);
    const temDev = await p1.evaluate(() => !!document.querySelector('[data-a="recebi"]'));
    ok(temDev, 'devendo: há devedor com botão "Registrar pagamento"');
    await limpa(p1);
    await abreForm(p1);
    await p1.waitForSelector('form[data-form="pagamento"]', { timeout: 5000 });
    const marcado = await p1.evaluate(() => {
      var f = document.querySelector('form[data-form="pagamento"]');
      var cbs = [].slice.call(f.querySelectorAll('input[name="pedidos"]'));
      var nums = cbs.map(function (c) { var p = S.pedidos.filter(function (x) { return x.id === c.value; })[0]; return p ? p.num : null; });
      var checados = [].slice.call(f.querySelectorAll('input[name="pedidos"]:checked')).map(function (c) { var p = S.pedidos.filter(function (x) { return x.id === c.value; })[0]; return p ? p.num : null; });
      [].forEach.call(cbs, function (c) { c.checked = false; });
      var so301 = cbs.filter(function (c) { var p = S.pedidos.filter(function (x) { return x.id === c.value; })[0]; return p && p.num === 301; })[0];
      if (so301) so301.checked = true;
      f.querySelector('#pg-valor').value = '100.00';
      return { n: cbs.length, checados: checados, nums: nums, valor: f.querySelector('#pg-valor').value };
    });
    ok(marcado.n === 3 && String(marcado.checados) === '301,302,303', 'fPagamento: pedidos em aberto do devedor já vêm marcados (3 de 3)');
    ok(String(marcado.nums) === '301,302,303', 'fPagamento: os pedidos do devedor são #301, #302 e #303');
    await p1.setInputFiles('#pg-comp', PDF);
    await submete(p1);
    await esperaToast(p1);
    const t1 = await p1.evaluate(() => document.getElementById('toast').textContent);
    await p1.screenshot({ path: path.join(saida, 'comp-registrar.png') });
    ok(/registrado/.test(t1), 'toast de sucesso: "' + t1.trim().slice(0, 60) + '"');
    const L1 = await pgs(p1);
    pg1 = L1[0];
    ok(L1.length === 1 && pg1.valor === 100, 'pagamento criado (R$ ' + (pg1 ? pg1.valor : '?') + ', ' + L1.length + ' pagamento(s))');
    const re1 = /^u1\/pagamentos\/(.+)\.pdf$/.test(pg1 ? pg1.key : '');
    ok(re1 && pg1.key.endsWith(pg1.id + '.pdf'), 'comprovanteKey = <user_id>/pagamentos/<id>.pdf (' + (pg1 ? pg1.key : '—') + ')');
    const up1 = await p1.evaluate(k => __GRAVOU.some(function (x) { return x.t === 'storage:comprovantes' && x.op === 'upload' && x.path === k; }), pg1.key);
    ok(up1, '__GRAVOU: upload do comprovante nesse caminho');

    /* 2) Ver: detalhe, URL assinada, 📎 nas listas */
    await abreDet(p1, pg1.id);
    await p1.waitForTimeout(300);
    const det = await p1.evaluate(() => {
      var s = document.querySelector('.sheet');
      return { txt: s ? s.textContent : '', ver: !!s.querySelector('[data-a="pgCompVer"]'), trocar: !!s.querySelector('.pg-comp-up'), tirar: !!s.querySelector('[data-a="pgCompTira"]') };
    });
    await p1.screenshot({ path: path.join(saida, 'comp-detalhe.png') });
    ok(/Comprovante anexado ✓/.test(det.txt), 'detalhe: "Comprovante anexado ✓"');
    ok(det.ver && det.trocar && det.tirar, 'detalhe: botões Ver comprovante, Trocar e Remover');
    await espiaOpen(p1);
    await p1.evaluate(i => A.pgCompVer({ id: i }), pg1.id);
    await p1.waitForTimeout(400);
    const open = await p1.evaluate(() => window.__OPEN);
    ok(open.length === 1 && open[0].indexOf('https://mock/signed/' + pg1.key) === 0, 'Ver comprovante abre URL assinada (' + (open[0] || '').slice(0, 70) + '…)');
    const selo = await p1.evaluate(() => [].slice.call(document.querySelectorAll('.pg-ler')).map(function (x) { return x.textContent.trim(); }));
    ok(selo.length === 0, 'detalhe: sem selo de linha 📎 (o selo é das listas)');
    await p1.evaluate(() => { if (ui.sheet) closeSheet(); });
    await p1.evaluate(() => { ui.tab = 'clientes'; ui.sub = 'c1'; ui.cliAbaP = 'pag'; render(); });
    await p1.waitForTimeout(300);
    const linhasPainel = await p1.evaluate(() => [].slice.call(document.querySelectorAll('.pg-ler')).map(function (x) { return x.textContent.trim(); }));
    await p1.screenshot({ path: path.join(saida, 'comp-painel-cliente.png') });
    ok(linhasPainel.length === 1 && linhasPainel[0] === '📎 Ver', 'painel do cliente (aba Pagamentos): 📎 Ver na linha');
    await vai(p1, 'extratos');
    await p1.waitForTimeout(300);
    const linhasExt = await p1.evaluate(() => [].slice.call(document.querySelectorAll('.pg-ler')).map(function (x) { return x.textContent.trim(); }));
    await p1.screenshot({ path: path.join(saida, 'comp-extratos.png') });
    ok(linhasExt.length === 1 && linhasExt[0] === '📎 Ver', 'Extratos: 📎 Ver na linha');

    /* 3) Trocar comprovante (PDF → PNG) */
    await espiaRemove(p1);
    await abreDet(p1, pg1.id);
    await p1.waitForTimeout(300);
    await p1.setInputFiles('.pg-comp-up', PNG);
    await p1.waitForFunction(k => S.pagamentos[0].comprovanteKey && /\.png$/.test(S.pagamentos[0].comprovanteKey), pg1.key, { timeout: 6000 });
    await p1.waitForTimeout(500);
    const L3 = await pgs(p1);
    const t3 = await p1.evaluate(() => document.getElementById('toast').textContent);
    await p1.screenshot({ path: path.join(saida, 'comp-trocar.png') });
    ok(L3[0].key === 'u1/pagamentos/' + L3[0].id + '.png', 'trocar: comprovanteKey vira .png (' + (L3[0].key || '—') + ')');
    ok(/atualizado/.test(t3), 'trocar: toast "Comprovante atualizado."');
    const rm3 = await p1.evaluate(() => ({ rem: __REMOVED, op: __GRAVOU.filter(function (x) { return x.op === 'remove'; }).length }));
    ok(rm3.rem.some(function (ps) { return ps.indexOf(pg1.key) >= 0; }), 'trocar: caminho antigo .pdf foi removido no bucket (' + (rm3.rem[0] || []).join(',') + ')');
    ok(rm3.op >= 1, '__GRAVOU: entrada op remove');
    const det3 = await p1.evaluate(() => { var s = document.querySelector('.sheet'); return s ? /Comprovante anexado ✓/.test(s.textContent) : false; });
    ok(det3, 'trocar: detalhe continua com "Comprovante anexado ✓"');

    /* 4) Apagar comprovante */
    await p1.evaluate(i => A.pgCompTira({ id: i }), pg1.id);
    await p1.waitForTimeout(500);
    const L4 = await pgs(p1);
    const t4 = await p1.evaluate(() => ({ toast: document.getElementById('toast').textContent, det: (document.querySelector('.sheet') || {}).textContent || '' }));
    await p1.screenshot({ path: path.join(saida, 'comp-apagar.png') });
    const det4 = await p1.evaluate(() => {
      var s = document.querySelector('.sheet');
      return { det: s ? s.textContent : '', bts: s ? s.querySelectorAll('[data-a="pgCompVer"]').length : -1, ler: document.querySelectorAll('.pg-ler').length };
    });
    ok(L4[0].key === null, 'apagar: comprovanteKey fica null');
    ok(/removido/.test(t4.toast), 'apagar: toast "Comprovante removido."');
    ok(!/Comprovante anexado/.test(det4.det) && det4.bts === 0, 'apagar: bloco e botões do comprovante somem do detalhe');
    const rm4 = await p1.evaluate(() => __REMOVED.some(function (ps) { return ps.some(function (x) { return /\.png$/.test(x); }); }));
    ok(rm4, 'apagar: caminho .png removido no bucket');
    ok(det4.ler === 0, 'apagar: 📎 Ver some do detalhe');
    await p1.evaluate(() => { if (ui.sheet) closeSheet(); });
    await p1.evaluate(() => { ui.tab = 'clientes'; ui.sub = 'c1'; ui.cliAbaP = 'pag'; render(); });
    await p1.waitForTimeout(300);
    const lerP4 = await p1.evaluate(() => document.querySelectorAll('.pg-ler').length);
    await vai(p1, 'extratos');
    await p1.waitForTimeout(300);
    const lerE4 = await p1.evaluate(() => document.querySelectorAll('.pg-ler').length);
    ok(lerP4 === 0 && lerE4 === 0, 'apagar: 📎 Ver some do painel do cliente e do Extratos');

    /* 6) pagamento antigo, sem comprovante */
    await abreForm(p1);
    await p1.waitForSelector('form[data-form="pagamento"]', { timeout: 5000 });
    const semPend = await p1.evaluate(() => {
      var f = document.querySelector('form[data-form="pagamento"]');
      [].forEach.call(f.querySelectorAll('input[name="pedidos"]'), function (c) { c.checked = false; });
      f.querySelector('#pg-valor').value = '40';
      f.querySelector('#pg-obs').value = 'Paga parte antiga';
      return { pedidos: f.querySelectorAll('input[name="pedidos"]').length };
    });
    ok(semPend.pedidos >= 1, 'fPagamento: pedido #303 ainda em aberto no form');
    await submete(p1);
    await esperaToast(p1);
    const t6 = await p1.evaluate(() => document.getElementById('toast').textContent);
    const L6 = await pgs(p1);
    const g6 = L6.filter(function (g) { return g.valor === 40; })[0];
    await p1.screenshot({ path: path.join(saida, 'comp-sem-arquivo.png') });
    ok(!!g6, 'pagamento sem arquivo criado (R$ 40)');
    ok(g6.key === null, 'sem arquivo: comprovanteKey null');
    ok(g6.obs === 'Paga parte antiga' && g6.forma === 'pix' && g6.data === dia(hoje), 'sem arquivo: valor/data/forma/obs intactos (obs "' + g6.obs + '", forma ' + g6.forma + ', data ' + g6.data + ')');
    await abreDet(p1, g6.id);
    await p1.waitForTimeout(300);
    const det6 = await p1.evaluate(() => {
      var s = document.querySelector('.sheet');
      return { txt: s ? s.textContent : '', ler: document.querySelectorAll('.pg-ler').length };
    });
    ok(!/Comprovante anexado/.test(det6.txt) && det6.ler === 0 && /Anexar comprovante/.test(det6.txt), 'sem arquivo: sem "anexado ✓" e sem 📎, mas com botão "Anexar comprovante"');
    ok(/40,00/.test(det6.txt) && /Pix/.test(det6.txt), 'sem arquivo: detalhe mostra valor e forma normalmente ("' + det6.txt.slice(0, 90).replace(/\s+/g, ' ') + '…")');
    await p1.evaluate(() => { if (ui.sheet) closeSheet(); });
  } catch (e) { R.push('FALHOU pc: ' + e.message); falhas++; }
  await c1.close();

  /* ===== 5) usuário B não abre comprovante do usuário A ===== */
  const c5 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p5 = await c5.newPage();
  p5.on('pageerror', e => errs.push('u2: ' + e.message));
  try {
    await preparar(p5, { usuario: { id: 'u2', email: 'u2@ideali.com' }, db: { perfis: [{ user_id: 'u2', nome: 'Outro', preferencias: {} }], assinaturas: [{ user_id: 'u2', plano: 'basico', status: 'teste' }], clientes: [], tipos_trabalho: [], precos_cliente: [], pedidos: [], pagamentos: [] } });
    await p5.goto(URL);
    await p5.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
    await p5.waitForTimeout(1200);
    const r5 = await p5.evaluate(async () => {
      var st = sb.storage.from('comprovantes');
      var up = await st.upload('u1/pagamentos/x.pdf', new Blob(['x']));
      var su = await st.createSignedUrl('u1/pagamentos/x.pdf', 300);
      var ok2 = await st.createSignedUrl('u2/pagamentos/y.pdf', 300);
      return {
        upErr: up.error ? up.error.message : null, upData: up.data,
        suErr: su.error ? su.error.message : null, suUrl: su.data ? su.data.signedUrl : null,
        ok2Url: ok2.data ? ok2.data.signedUrl : null,
        meus: S.pagamentos.length
      };
    });
    await p5.screenshot({ path: path.join(saida, 'comp-outro-usuario.png') });
    ok(/row-level security/i.test(r5.upErr || ''), 'u2 upload em u1/pagamentos/x.pdf: bloqueado por RLS (' + (r5.upErr || '').slice(0, 50) + ')');
    ok(!r5.upData, 'u2 upload: sem data');
    ok(!r5.suUrl && !!r5.suErr, 'u2 createSignedUrl de u1/pagamentos/x.pdf: sem URL assinada');
    ok(r5.ok2Url && r5.ok2Url.indexOf('https://mock/signed/u2/pagamentos/y.pdf') === 0, 'u2 createSignedUrl do próprio caminho: funciona (' + (r5.ok2Url || '').slice(0, 55) + '…)');
    ok(r5.meus === 0, 'u2: o pagamento do u1 não aparece para ele (0 pagamento(s))');
  } catch (e) { R.push('FALHOU u2: ' + e.message); falhas++; }
  await c5.close();

  /* ===== 7) celular (390x844): registrar e abrir detalhe ===== */
  const c7 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p7 = await c7.newPage();
  p7.on('pageerror', e => errs.push('celular: ' + e.message));
  try {
    await abre(p7, 'u1');
    await espiaRemove(p7);
    await vai(p7, 'devendo');
    await p7.waitForTimeout(300);
    await limpa(p7);
    await abreForm(p7);
    await p7.waitForSelector('form[data-form="pagamento"]', { timeout: 5000 });
    await p7.setInputFiles('#pg-comp', PNG);
    await submete(p7);
    await esperaToast(p7);
    const L7 = await pgs(p7);
    const g7 = L7.filter(function (g) { return g.key && /\.png$/.test(g.key); })[0];
    await p7.screenshot({ path: path.join(saida, 'comp-cel-registrar.png') });
    ok(!!g7 && g7.key.indexOf('u1/pagamentos/') === 0, 'celular: pagamento registrado com comprovante (' + (g7 ? g7.key : '—') + ')');
    await abreDet(p7, g7.id);
    await p7.waitForTimeout(300);
    const det7 = await p7.evaluate(() => {
      var s = document.querySelector('.sheet'), bt = s ? s.querySelector('[data-a="pgCompVer"]') : null, bx = bt ? bt.getBoundingClientRect() : null;
      var vp = { w: window.innerWidth, h: window.innerHeight };
      var visivel = !!bx && bx.width > 0 && bx.height > 0 && bx.right > 0 && bx.bottom > 0 && bx.top < vp.h && bx.left < vp.w;
      return { tem: !!s, txt: s ? s.textContent : '', ver: !!bt, visivel: visivel };
    });
    await p7.screenshot({ path: path.join(saida, 'comp-cel-detalhe.png') });
    ok(det7.tem && /Comprovante anexado ✓/.test(det7.txt), 'celular: detalhe abre com o bloco do comprovante');
    ok(det7.ver && det7.visivel, 'celular: botão "Ver comprovante" visível na folha (390x844)');
    await espiaOpen(p7);
    await p7.evaluate(i => A.pgCompVer({ id: i }), g7.id);
    await p7.waitForTimeout(400);
    const open7 = await p7.evaluate(() => window.__OPEN);
    ok(open7.length === 1 && open7[0].indexOf('https://mock/signed/' + g7.key) === 0, 'celular: Ver comprovante abre a URL assinada');
  } catch (e) { R.push('FALHOU celular: ' + e.message); falhas++; }
  await c7.close();

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/comp-*.png');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
