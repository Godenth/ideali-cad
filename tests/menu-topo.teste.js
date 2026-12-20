// Menu do topo: hover/teclado, celular, comum × master, devendo e ? (só tela, banco falso).
// Uso: node tests/menu-topo.teste.js  (precisa de python -m http.server 8765 na raiz)
// Variáveis: PORT (padrão 8765)
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const fs = require('fs');
const path = require('path');

const URL = 'http://127.0.0.1:' + (process.env.PORT || '8765') + '/app/';
const saida = path.join(__dirname, 'saida');
fs.mkdirSync(saida, { recursive: true });
let falhas = 0; const R = []; const errs = [];
const ok = (c, t) => { R.push((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++; };

function rowPedido(o) {
  return Object.assign({
    numero: 1, cliente_id: null, paciente: '', elementos: [], tipo_trabalho_id: null,
    valor: 0, status: 'entrada', recebido_em: null, prazo: null, urgente: false,
    cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0
  }, o);
}

const hoje = new Date();
const dia = d => d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
const menos = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return dia(d); };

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
    rowPedido({ numero: 201, cliente_id: 'c1', paciente: 'Ana Lima', elementos: [11], tipo_trabalho_id: 't1', valor: 100, status: 'entrada', recebido_em: menos(3), itens: [{ d: 11, t: 't1' }] }),
    rowPedido({ numero: 202, cliente_id: 'c2', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 120, status: 'finalizado', recebido_em: menos(10), enviado_em: menos(5), itens: [{ d: 12, t: 't1' }] })
  ],
  pagamentos: []
});

async function abre(p, admin) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: db(), rpc: admin ? { sou_admin: true } : {} });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'pedidos'; render(); agendaSync = function () {}; save = function () {}; try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(2200);
}

const vai = (p, tab) => p.evaluate(t => { ui.tab = t; ui.sub = null; render(); }, tab);

// tira as faixas/folhas que ficam por cima (novidades #upd, folha #sheet) antes de clicar
async function limpa(p) {
  await p.evaluate(() => {
    if (!document.getElementById('st-teste')) { var st = document.createElement('style'); st.id = 'st-teste'; st.textContent = '.tut-q{animation:none!important}'; document.head.appendChild(st); }
    try { if (ui.sheet) closeSheet(); } catch (e) { }
    try { if (ui.tut) tutFecha(); } catch (e) { }
    var t = document.getElementById('tut'); if (t && t.parentNode) t.parentNode.removeChild(t);
    try { if (ui.upd) ui.upd = null; } catch (e) { }
    var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u);
    var s = document.getElementById('sheet'); if (s && s.querySelector('.sheet-bg')) s.innerHTML = '';
  });
  await p.waitForTimeout(120);
}

// clique de verdade (mouse) no centro do elemento, sem as checagens de overlay
async function cliqueBox(p, sel) {
  var el = await p.$(sel);
  if (!el) throw new Error('não achei ' + sel);
  var b = await el.boundingBox();
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down(); await p.mouse.up();
}

// grupo Produção do menu do topo
const grpProd = '.top-menu .tm-grp:nth-child(2)';

(async () => {
  const b = await chromium.launch();

  /* ===== usuário comum, PC ===== */
  const c1 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p1 = await c1.newPage();
  p1.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p1, false);
    await p1.screenshot({ path: path.join(saida, 'menu-pc-comum-topo.png'), fullPage: false });

    // 1) hover abre (~150ms) e sai fecha (~300ms)
    await limpa(p1);
    var btProd = await p1.$(grpProd + ' > button');
    var bx = await btProd.boundingBox();
    await p1.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2);
    await p1.waitForTimeout(120);
    const cedo = await p1.evaluate(s => !!document.querySelector(s + '.open'), grpProd);
    await p1.waitForTimeout(300);
    const abriu = await p1.evaluate(s => !!document.querySelector(s + '.open'), grpProd);
    ok(abriu, 'hover: submenu da Produção abre (~150ms)' + (abriu ? '' : cedo ? ' (abriu cedo demais)' : ' (não abriu)'));
    const aria = await p1.evaluate(s => (document.querySelector(s + ' > button') || {}).getAttribute('aria-expanded'), grpProd);
    ok(aria === 'true', 'hover: aria-expanded=true no botão do grupo');
    await p1.screenshot({ path: path.join(saida, 'menu-pc-comum-hover.png'), fullPage: false });
    await p1.mouse.move(10, 500);
    await p1.waitForTimeout(180);
    const cedoF = await p1.evaluate(s => !!document.querySelector(s + '.open'), grpProd);
    await p1.waitForTimeout(350);
    const fechou = await p1.evaluate(s => !document.querySelector(s + '.open'), grpProd);
    ok(fechou, 'mouseout: submenu fecha (~300ms)' + (fechou ? '' : cedoF ? ' (fechou cedo demais)' : ''));

    // 2) clicar no nome do grupo vai para a página principal
    await vai(p1, 'dashboard');
    await p1.waitForTimeout(200);
    await limpa(p1);
    await cliqueBox(p1, grpProd + ' > button');
    await p1.waitForTimeout(250);
    const t2 = await p1.evaluate(() => ui.tab);
    ok(t2 === 'pedidos', 'clique no nome do grupo: vai para a página (Produção → ' + t2 + ')');

    // 3) teclado: ↓ abre e foca o 1º item; Esc fecha e devolve foco; Enter no item navega
    await vai(p1, 'dashboard');
    await p1.waitForTimeout(200);
    await p1.evaluate(s => document.querySelector(s + ' > button').focus(), grpProd);
    await p1.keyboard.press('ArrowDown');
    await p1.waitForTimeout(150);
    const kb1 = await p1.evaluate(s => {
      var g = document.querySelector(s);
      var b = g ? g.querySelector('.dd-menu button') : null;
      return { open: g ? g.classList.contains('open') : false, foco: b && document.activeElement === b };
    }, grpProd);
    ok(kb1.open && kb1.foco, 'teclado: ArrowDown abre e foca o 1º item');
    await p1.keyboard.press('Escape');
    await p1.waitForTimeout(150);
    const kb2 = await p1.evaluate(s => {
      var g = document.querySelector(s);
      return { open: g ? g.classList.contains('open') : false, foco: g && document.activeElement === g.querySelector('button') };
    }, grpProd);
    ok(kb2.foco && !kb2.open, 'teclado: Esc fecha e devolve o foco ao botão do grupo');
    // Enter no item "Quem está devendo" navega (foco abre o grupo do Financeiro, ↓ e Tab até o item)
    await p1.evaluate(() => {
      var bt = [].slice.call(document.querySelectorAll('.top-menu .tm-grp .dd-menu button')).filter(function (x) { return /Quem est\u00e1 devendo/.test(x.textContent); })[0];
      if (bt) bt.closest('.tm-grp').querySelector('button').focus();
    });
    await p1.waitForTimeout(250);
    await p1.keyboard.press('ArrowDown');
    await p1.waitForTimeout(120);
    await p1.keyboard.press('Tab');
    await p1.waitForTimeout(80);
    await p1.keyboard.press('Tab');
    await p1.waitForTimeout(150);
    const noDev = await p1.evaluate(() => document.activeElement && /Quem est\u00e1 devendo/.test(document.activeElement.textContent));
    ok(noDev, 'teclado: foco no item "Quem está devendo" antes do Enter');
    await p1.keyboard.press('Enter');
    await p1.waitForTimeout(300);
    const t3 = await p1.evaluate(() => ui.tab);
    ok(t3 === 'devendo', 'teclado: Enter no item navega (Quem está devendo → tab ' + t3 + ')');

    // 7) total do devendo = total do financeiro (mesma função devedores())
    const soma = await p1.evaluate(() => devedores().reduce(function (s, d) { return s + d.v; }, 0));
    ok(soma > 0, 'devendo: há devedores no banco falso (soma R$ ' + soma.toFixed(2) + ')');
    const totDev = await p1.evaluate(() => {
      var b = [].slice.call(document.querySelectorAll('.main .between b')).filter(function (x) { return /Total a receber/.test(x.textContent); })[0];
      if (!b) return '';
      var w = b.closest('.between'), m = w ? w.querySelector('.mono') : null;
      return m ? m.textContent : '';
    });
    await p1.screenshot({ path: path.join(saida, 'menu-pc-comum-devendo.png'), fullPage: false });
    ok(/R\$/.test(totDev), 'devendo: página mostra "Total a receber" (' + totDev + ')');
    const vDev = parseFloat(totDev.replace(/[^\d,]/g, '').replace(',', '.'));
    ok(Math.abs(vDev - soma) < 0.02, 'devendo: total da página (' + totDev + ') = soma de devedores() (R$ ' + soma.toFixed(2) + ')');
    await vai(p1, 'financeiro');
    await p1.waitForTimeout(300);
    const totFin = await p1.evaluate(() => {
      var b = [].slice.call(document.querySelectorAll('.main .between b')).filter(function (x) { return /Total a receber/.test(x.textContent); })[0];
      if (!b) return '';
      var w = b.closest('.between'), m = w ? w.querySelector('.mono') : null;
      return m ? m.textContent : '';
    });
    ok(totFin === totDev, 'devendo = financeiro: mesmo total ("' + totDev + '" × "' + totFin + '")');
    await p1.screenshot({ path: path.join(saida, 'menu-pc-comum-financeiro.png'), fullPage: false });

    // 9) ? do topo abre Tutoriais
    await vai(p1, 'dashboard');
    await p1.waitForTimeout(200);
    await limpa(p1);
    await cliqueBox(p1, '.tut-q');
    await p1.waitForTimeout(250);
    const t4 = await p1.evaluate(() => ui.tab);
    ok(t4 === 'tut', '? do topo abre Tutoriais (tab ' + t4 + ')');

    // 8) avatar: sem Administração; Pedro com 🔔 e sem <img>
    await vai(p1, 'dashboard');
    await p1.waitForTimeout(200);
    await p1.evaluate(() => { try { dicasVistas()[UPD.id] = 1; } catch (e) { } try { if (ui.sheet) closeSheet(); } catch (e) { } A.ddOpen({ k: 'conta' }); });
    await p1.waitForTimeout(200);
    const conta = await p1.evaluate(() => {
      var m = document.querySelector('.dd.conta .dd-menu');
      return { txt: m ? m.textContent : '', temAdmin: m ? /Administra\u00e7\u00e3o/.test(m.textContent) : null };
    });
    ok(!conta.temAdmin, 'avatar comum: menu da conta sem Administração');
    const pd = await p1.evaluate(() => {
      var ic = document.querySelector('.pd-bt .pd-ic');
      return { tem: !!ic, txt: ic ? ic.textContent.trim() : '', img: document.querySelectorAll('.pd-w img').length };
    });
    ok(pd.tem && pd.txt === '\uD83D\uDD14' && pd.img === 0, 'Pedro: botão com 🔔 (.pd-ic) e sem <img>');
  } catch (e) { R.push('FALHOU pc-comum: ' + e.message); falhas++; }
  await c1.close();

  /* ===== celular (comum) ===== */
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p2 = await c2.newPage();
  p2.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p2, false);
    const mv = await p2.evaluate(() => {
      var tm = document.querySelector('.top-menu');
      return { menu: tm ? getComputedStyle(tm).display : null, mais: !!document.querySelector('[data-a="menuCel"]') };
    });
    ok(mv.menu === 'none', 'celular: menu do topo escondido (display:' + mv.menu + ')');
    ok(mv.mais, 'celular: botão Mais (data-a=menuCel) existe');
    await limpa(p2);
    await cliqueBox(p2, '[data-a="menuCel"]');
    await p2.waitForTimeout(300);
    const sh = await p2.evaluate(() => {
      var s = document.querySelector('.sheet');
      return { open: !!s, txt: s ? s.textContent : '', grupos: ['Produ\u00e7\u00e3o', 'Financeiro', 'Clientes'].filter(function (g) { return s && s.textContent.indexOf(g) >= 0; }) };
    });
    await p2.screenshot({ path: path.join(saida, 'menu-cel-folha.png'), fullPage: false });
    ok(sh.open, 'celular: Mais abre a folha (.sheet)');
    ok(sh.grupos.length >= 2, 'celular: folha tem os grupos (' + sh.grupos.join(', ') + ')');
    const btFechar = await p2.$('.sheet [data-a="fechar"]');
    ok(!!btFechar, 'celular: folha tem botão fechar');
    if (btFechar) { await btFechar.click(); await p2.waitForTimeout(300); }
    const fechou = await p2.evaluate(() => !document.querySelector('.sheet'));
    ok(fechou, 'celular: fechar a folha funciona');
  } catch (e) { R.push('FALHOU celular: ' + e.message); falhas++; }
  await c2.close();

  /* ===== conta master, PC ===== */
  const c3 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p3 = await c3.newPage();
  p3.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p3, true);
    // 6) Gestão com os itens certos
    const adm = await p3.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return /Gest\u00e3o/.test((x.querySelector('button') || {}).textContent || ''); })[0];
      if (!g) return { tem: false };
      var b = g.querySelector('button');
      b.focus();
      return { tem: true, open: g.classList.contains('open'), txt: (g.querySelector('.dd-menu') || {}).textContent || '' };
    });
    await p3.waitForTimeout(150);
    const adm2 = await p3.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return /Gest\u00e3o/.test((x.querySelector('button') || {}).textContent || ''); })[0];
      return { open: g ? g.classList.contains('open') : false, txt: g ? (g.querySelector('.dd-menu') || {}).textContent : '' };
    });
    ok(adm.tem, 'master: existe o grupo Gestão no menu do topo');
    ok(adm2.open, 'master: submenu da Gestão abre');
    const itens = ['Vis\u00e3o geral', 'Usu\u00e1rios', 'Uso do sistema', 'Capta\u00e7\u00e3o', 'Testes', 'Admin'];
    const faltam = itens.filter(function (i) { return adm2.txt.indexOf(i) < 0; });
    ok(faltam.length === 0, 'master: Gestão tem ' + itens.join(', ') + (faltam.length ? ' — faltou: ' + faltam.join(', ') : ''));
    await p3.screenshot({ path: path.join(saida, 'menu-pc-master-gestao.png'), fullPage: false });

    // master também: ? abre Tutoriais
    await limpa(p3);
    await cliqueBox(p3, '.tut-q');
    await p3.waitForTimeout(250);
    const t5 = await p3.evaluate(() => ui.tab);
    ok(t5 === 'tut', 'master: ? do topo abre Tutoriais (tab ' + t5 + ')');
  } catch (e) { R.push('FALHOU pc-master: ' + e.message); falhas++; }
  await c3.close();

  /* ===== comum: nada da Inove ===== */
  const c4 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p4 = await c4.newPage();
  try {
    await abre(p4, false);
    await vai(p4, 'financeiro');
    await p4.waitForTimeout(300);
    const inove = await p4.evaluate(() => {
      var t = document.body.innerText || '';
      return { inove: t.indexOf('Inove') >= 0, comiss: /comiss\u00e3o/i.test(t), val: /Valuation/.test(t) };
    });
    ok(!inove.inove && !inove.comiss, 'comum: nada da Inove no corpo (Inove:' + inove.inove + ', comissão:' + inove.comiss + ')');
    const val = await p4.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return /Valuation/.test((x.querySelector('.dd-menu') || {}).textContent || ''); });
      return g.length;
    });
    ok(val === 0, 'comum: sem Valuation no menu do topo');
  } catch (e) { R.push('FALHOU comum-inove: ' + e.message); falhas++; }
  await c4.close();

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/menu-*.png');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
