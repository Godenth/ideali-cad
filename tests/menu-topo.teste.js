// Menu do topo: hover/teclado, grupo Mais (ferramentas + bloqueadas), celular, comum × master,
// conta bloqueada, devendo e ? (só tela, banco falso).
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

// libOk parcial: sem pedidos nem clientes → libEstado não marca "all" → Leads/Metas/Análises/Ranking/Rede bloqueadas
const dbVazio = () => ({
  perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok', lib: {} } }],
  assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
  clientes: [], tipos_trabalho: [{ id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 100, ativo: true, deleted_at: null }],
  precos_cliente: [], pedidos: [], pagamentos: []
});

// conta bloqueada: canWrite() só deixa escrever quando status !== 'vencida'
const dbVencida = () => { const d = db(); d.assinaturas = [{ user_id: 'u1', plano: 'basico', status: 'vencida' }]; return d; };

async function abre(p, admin, banco) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: banco || db(), rpc: admin ? { sou_admin: true } : {} });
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
  if (!b) throw new Error('sem boundingBox ' + sel);
  await p.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await p.mouse.down(); await p.mouse.up();
}

// grupos do menu do topo: [{l: nome do grupo, txt: texto do submenu}]
const grupos = p => p.evaluate(() => [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).map(function (g) {
  return { l: (g.querySelector('button') || {}).textContent || '', txt: (g.querySelector('.dd-menu') || {}).textContent || '' };
}));

// acha o seletor do grupo pelo nome (nth-child muda com admin)
const selGrp = p => p.evaluate(n => {
  var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf(n) === 0; })[0];
  if (!g) return null;
  var pai = g.parentNode, i = [].indexOf.call(pai.children, g);
  return '.top-menu .tm-grp:nth-child(' + (i + 1) + ')';
}, 'Mais');

// estrutura dos grupos (1920/1366)
async function checaEstrutura(p, rot) {
  const G = await grupos(p);
  const g = n => { const x = G.filter(y => y.l.indexOf(n) === 0)[0]; return x ? x.txt : ''; };
  ok(G.length === 5, rot + ': menu do topo com 5 grupos (' + G.map(x => x.l.trim()).join(' | ') + ')');
  ok(/Resumo \(hoje\)/.test(g('Início')), rot + ': Início tem Resumo (hoje)');
  ok(!/Equipe de IA/.test(g('Início')), rot + ': Início sem Equipe de IA');
  ok(/Kanban/.test(g('Produção')) && /Caixa de entrada/.test(g('Produção')), rot + ': Produção mantém Kanban e Caixa de entrada');
  ok(!/Visualizador 3D/.test(g('Produção')) && !/Componentes/.test(g('Produção')), rot + ': Produção sem Visualizador 3D e sem Componentes');
  ok(/Todos/.test(g('Clientes')) && /Tabelas de preço/.test(g('Clientes')), rot + ': Clientes mantém Todos e Tabelas de preço');
  ok(!/Mensagens prontas/.test(g('Clientes')), rot + ': Clientes sem Mensagens prontas');
  ok(/Visão geral/.test(g('Financeiro')) && /Quem está devendo/.test(g('Financeiro')), rot + ': Financeiro mantém Visão geral e Quem está devendo');
  ok(/Visualizador 3D/.test(g('Mais')) && /Componentes/.test(g('Mais')) && /Equipe de IA/.test(g('Mais')) && /Mensagens prontas/.test(g('Mais')) && /Tutoriais/.test(g('Mais')), rot + ': Mais tem Visualizador 3D, Componentes, Equipe de IA, Mensagens prontas e Tutoriais');
}

// grupo Produção do menu do topo
const grpProd = '.top-menu .tm-grp:nth-child(2)';

(async () => {
  const b = await chromium.launch();

  /* ===== usuário comum, PC 1366 (testes antigos) ===== */
  const c1 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p1 = await c1.newPage();
  p1.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p1, false);
    await p1.screenshot({ path: path.join(saida, 'menu-pc-comum-topo.png'), fullPage: false });
    await checaEstrutura(p1, '1366');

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

    // 9) ? do topo abre a dica e o manual
    await vai(p1, 'dashboard');
    await p1.waitForTimeout(200);
    await limpa(p1);
    await cliqueBox(p1, '.tut-q');
    await p1.waitForTimeout(250);
    const t4 = await p1.evaluate(() => !!document.querySelector('#aj-pop [data-man=abre]') && ui.tab !== 'tut');
    ok(t4, '? do topo abre a dica com o botão do manual');
    await p1.evaluate(() => ajFecha());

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

    // comum com tudo liberado (L.all=1): as liberadas NÃO ficam na seção esmaecida do Mais (só a Rede, que é da equipe)
    const gmc = await p1.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Mais') === 0; })[0];
      return g ? (g.querySelector('.dd-menu') || {}).textContent : '';
    });
    ok(!/Leads 🔒/.test(gmc) && !/Metas 🔒/.test(gmc) && !/Análises 🔒/.test(gmc) && !/Ranking 🔒/.test(gmc), 'comum liberada: Leads/Metas/Análises/Ranking fora da seção "Chegando pra você" do Mais');
    const visLib = await p1.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Clientes') === 0; })[0];
      return g ? /Leads/.test((g.querySelector('.dd-menu') || {}).textContent) : false;
    });
    ok(visLib, 'comum liberada: Leads aparece como item normal no grupo Clientes');
  } catch (e) { R.push('FALHOU pc-comum: ' + e.message); falhas++; }
  await c1.close();

  /* ===== usuário comum, PC 1920: grupo Mais (hover/teclado/clique) ===== */
  const c5 = await b.newContext({ viewport: { width: 1920, height: 950 } });
  const p5 = await c5.newPage();
  p5.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p5, false);
    await checaEstrutura(p5, '1920');
    const sMais = await selGrp(p5);
    ok(!!sMais, '1920: achou o grupo Mais no menu do topo');
    if (sMais) {
      // hover abre e sai fecha
      await limpa(p5);
      var btMais = await p5.$(sMais + ' > button');
      var bmx = await btMais.boundingBox();
      await p5.mouse.move(bmx.x + bmx.width / 2, bmx.y + bmx.height / 2);
      await p5.waitForTimeout(400);
      const mAbriu = await p5.evaluate(s => !!document.querySelector(s + '.open'), sMais);
      ok(mAbriu, '1920: hover abre o submenu do Mais');
      await p5.screenshot({ path: path.join(saida, 'menu-mais-pc-1920-aberto.png'), fullPage: false });
      await p5.mouse.move(10, 600);
      await p5.waitForTimeout(500);
      const mFechou = await p5.evaluate(s => !document.querySelector(s + '.open'), sMais);
      ok(mFechou, '1920: mouseout fecha o submenu do Mais');
      // teclado: ↓ abre e foca o 1º item (Visualizador 3D); Esc fecha
      await vai(p5, 'dashboard');
      await p5.waitForTimeout(200);
      await p5.evaluate(s => document.querySelector(s + ' > button').focus(), sMais);
      await p5.keyboard.press('ArrowDown');
      await p5.waitForTimeout(200);
      const mk = await p5.evaluate(s => {
        var g = document.querySelector(s), b = g.querySelector('.dd-menu button');
        return { open: g.classList.contains('open'), foco: document.activeElement === b, l: b.textContent };
      }, sMais);
      ok(mk.open && mk.foco, '1920: teclado abre o Mais e foca o 1º item (' + mk.l.trim() + ')');
      await p5.keyboard.press('Enter');
      await p5.waitForTimeout(300);
      const tv = await p5.evaluate(() => ui.tab);
      ok(tv === 'visu', '1920: Enter no 1º item do Mais navega (Visualizador 3D → tab ' + tv + ')');
      await p5.screenshot({ path: path.join(saida, 'menu-mais-pc-1920-visu.png'), fullPage: false });
      await vai(p5, 'dashboard');
      await p5.waitForTimeout(200);
      await p5.evaluate(s => document.querySelector(s + ' > button').focus(), sMais);
      await p5.keyboard.press('ArrowDown');
      await p5.waitForTimeout(150);
      await p5.keyboard.press('Escape');
      await p5.waitForTimeout(150);
      const mk2 = await p5.evaluate(s => {
        var g = document.querySelector(s);
        return { open: g.classList.contains('open'), foco: document.activeElement === g.querySelector('button') };
      }, sMais);
      ok(!mk2.open && mk2.foco, '1920: Esc fecha o Mais e devolve o foco');
      // clicar no nome Mais abre a página hub
      await limpa(p5);
      await cliqueBox(p5, sMais + ' > button');
      await p5.waitForTimeout(300);
      const tm = await p5.evaluate(() => ui.tab);
      ok(tm === 'mais', '1920: clicar no nome Mais abre a página hub (tab ' + tm + ')');
      await p5.screenshot({ path: path.join(saida, 'menu-mais-pc-1920-hub.png'), fullPage: false });
    }
  } catch (e) { R.push('FALHOU pc-1920-mais: ' + e.message); falhas++; }
  await c5.close();

  /* ===== comum com libOk parcial: seção "Chegando pra você" no Mais ===== */
  const c6 = await b.newContext({ viewport: { width: 1920, height: 950 } });
  const p6 = await c6.newPage();
  p6.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p6, false, dbVazio());
    await vai(p6, 'dashboard');
    await p6.waitForTimeout(200);
    await limpa(p6);
    const sM = await selGrp(p6);
    await p6.evaluate(s => document.querySelector(s + ' > button').focus(), sM);
    await p6.keyboard.press('ArrowDown');
    await p6.waitForTimeout(250);
    const sec = await p6.evaluate(s => {
      var g = document.querySelector(s), t = (g.querySelector('.dd-menu') || {}).textContent || '';
      var bqs = [].slice.call(g.querySelectorAll('.dd-menu button.tm-bq'));
      return { tem: /Chegando pra voc\u00ea/.test(t), n: bqs.length, itens: bqs.map(function (x) { return x.textContent.trim(); }), trav: bqs.every(function (x) { return /🔒/.test(x.textContent); }) };
    }, sM);
    ok(sec.tem, 'lib parcial: submenu Mais mostra "Chegando pra você"');
    ok(sec.n === 5, 'lib parcial: 5 ferramentas bloqueadas no Mais (' + sec.itens.join(', ') + ')');
    ok(sec.trav, 'lib parcial: bloqueadas com 🔒');
    const nomes = sec.itens.join(' | ');
    ok(/Leads/.test(nomes) && /Metas/.test(nomes) && /An\u00e1lises/.test(nomes) && /Ranking/.test(nomes) && /Rede/.test(nomes), 'lib parcial: Leads, Metas, Análises, Ranking e Rede na seção');
    await p6.screenshot({ path: path.join(saida, 'menu-mais-parcial.png'), fullPage: false });
    // clicar numa bloqueada mostra o aviso (libVer)
    await p6.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Mais') === 0; })[0];
      var bt = [].slice.call(g.querySelectorAll('.dd-menu button.tm-bq')).filter(function (x) { return /Leads/.test(x.textContent); })[0];
      bt.click();
    });
    await p6.waitForTimeout(350);
    const tut = await p6.evaluate(() => {
      var el = document.getElementById('tut');
      return { tem: !!el, lib: ui.tut && ui.tut.lib, txt: el ? el.textContent : '' };
    });
    ok(tut.tem && tut.lib === 'leads' && /Leads/.test(tut.txt), 'lib parcial: clicar em Leads bloqueada mostra o aviso (libVer)');
    await p6.screenshot({ path: path.join(saida, 'menu-mais-parcial-aviso.png'), fullPage: false });
    // liberadas não entram na seção nem aparecem nos grupos delas
    const fora = await p6.evaluate(() => {
      var gc = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Clientes') === 0; })[0];
      var gf = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Financeiro') === 0; })[0];
      return { cli: gc ? (gc.querySelector('.dd-menu') || {}).textContent : '', fin: gf ? (gf.querySelector('.dd-menu') || {}).textContent : '' };
    });
    ok(!/Leads/.test(fora.cli) && !/Ranking/.test(fora.cli) && !/Metas/.test(fora.fin) && !/An\u00e1lises/.test(fora.fin), 'lib parcial: liberadas não aparecem como itens normais (só na seção do Mais)');
  } catch (e) { R.push('FALHOU lib-parcial: ' + e.message); falhas++; }
  await c6.close();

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
      return { open: !!s, txt: s ? s.textContent : '', grupos: s ? [].slice.call(s.querySelectorAll('.mc-grp')).map(function (x) { return x.textContent; }) : [] };
    });
    await p2.screenshot({ path: path.join(saida, 'menu-cel-folha.png'), fullPage: false });
    ok(sh.open, 'celular: Mais abre a folha (.sheet)');
    ok(sh.grupos.filter(g => ['Produ\u00e7\u00e3o', 'Financeiro', 'Clientes'].indexOf(g) >= 0).length >= 2, 'celular: folha tem os grupos (' + sh.grupos.join(', ') + ')');
    const btFechar = await p2.$('.sheet [data-a="fechar"]');
    ok(!!btFechar, 'celular: folha tem botão fechar');
    if (btFechar) { await btFechar.click(); await p2.waitForTimeout(300); }
    const fechou = await p2.evaluate(() => !document.querySelector('.sheet'));
    ok(fechou, 'celular: fechar a folha funciona');
    // grupo Mais na folha
    await limpa(p2);
    await cliqueBox(p2, '[data-a="menuCel"]');
    await p2.waitForTimeout(300);
    const sh2 = await p2.evaluate(() => {
      var s = document.querySelector('.sheet'), t = s ? s.textContent : '';
      return { temMais: s ? [].slice.call(s.querySelectorAll('.mc-grp')).some(function (x) { return x.textContent === 'Mais'; }) : false, txt: t };
    });
    await p2.screenshot({ path: path.join(saida, 'menu-cel-folha-mais.png'), fullPage: false });
    ok(sh2.temMais, 'celular: folha tem o grupo Mais');
    ok(/Visualizador 3D/.test(sh2.txt) && /Componentes/.test(sh2.txt) && /Equipe de IA/.test(sh2.txt) && /Mensagens prontas/.test(sh2.txt) && /Tutoriais/.test(sh2.txt), 'celular: Mais com Visualizador 3D, Componentes, Equipe de IA, Mensagens prontas e Tutoriais');
    ok(/Chegando pra voc\u00ea/.test(sh2.txt) && /Rede 🔒/.test(sh2.txt), 'celular: folha mostra as bloqueadas (Chegando pra você + Rede 🔒)');
  } catch (e) { R.push('FALHOU celular: ' + e.message); falhas++; }
  await c2.close();

  /* ===== conta master, PC ===== */
  const c3 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p3 = await c3.newPage();
  p3.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p3, true);
    const Gm = await grupos(p3);
    ok(Gm.length === 6, 'master: 6 grupos no topo (5 + Gestão) (' + Gm.map(x => x.l.trim()).join(' | ') + ')');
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
    // master (tudo liberado): sem seção "Chegando pra você" no Mais
    const gm = await p3.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Mais') === 0; })[0];
      return g ? (g.querySelector('.dd-menu') || {}).textContent : '';
    });
    ok(!/Chegando pra voc\u00ea/.test(gm), 'master liberada: submenu Mais sem seção "Chegando pra você"');

    // master também: ? abre a dica e o manual
    await limpa(p3);
    await cliqueBox(p3, '.tut-q');
    await p3.waitForTimeout(250);
    const t5 = await p3.evaluate(() => !!document.querySelector('#aj-pop [data-man=abre]') && ui.tab !== 'tut');
    ok(t5, 'master: ? do topo abre a dica com o botão do manual');
  } catch (e) { R.push('FALHOU pc-master: ' + e.message); falhas++; }
  await c3.close();

  /* ===== comum: nada da Inove ===== */
  const c4 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p4 = await c4.newPage();
  p4.on('pageerror', e => errs.push(e.message));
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

  /* ===== conta bloqueada (assinatura vencida): menu continua, ferramentas abrem ===== */
  const c7 = await b.newContext({ viewport: { width: 1920, height: 950 } });
  const p7 = await c7.newPage();
  p7.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p7, false, dbVencida());
    const topo = await p7.evaluate(() => {
      var bn = document.querySelector('.bnav [data-a="novoPedido"]');
      return {
        menu: !!document.querySelector('.top-menu .tm-grp'),
        banner: /Conta bloqueada/.test((document.querySelector('.banner') || {}).textContent || ''),
        chip: /Conta bloqueada/.test((document.querySelector('.top') || {}).textContent || ''),
        criaOff: !!bn && bn.disabled
      };
    });
    ok(topo.menu, 'bloqueada: menu do topo continua aparecendo');
    ok(topo.banner, 'bloqueada: banner "Conta bloqueada" presente');
    ok(topo.criaOff, 'bloqueada: botão de criar pedido continua disabled');
    await p7.screenshot({ path: path.join(saida, 'menu-mais-bloqueada-topo.png'), fullPage: false });
    // hover abre o Mais; as ferramentas aparecem e navegam
    await limpa(p7);
    const sM = await selGrp(p7);
    var btM = await p7.$(sM + ' > button');
    var bm = await btM.boundingBox();
    await p7.mouse.move(bm.x + bm.width / 2, bm.y + bm.height / 2);
    await p7.waitForTimeout(400);
    const abriu = await p7.evaluate(s => !!document.querySelector(s + '.open'), sM);
    const txt = await p7.evaluate(s => (document.querySelector(s + ' .dd-menu') || {}).textContent || '', sM);
    ok(abriu, 'bloqueada: hover abre o grupo Mais');
    ok(/Visualizador 3D/.test(txt) && /Equipe de IA/.test(txt), 'bloqueada: Visualizador 3D e Equipe de IA aparecem no Mais');
    await p7.screenshot({ path: path.join(saida, 'menu-mais-bloqueada-mais.png'), fullPage: false });
    await p7.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Mais') === 0; })[0];
      var bt = [].slice.call(g.querySelectorAll('.dd-menu button')).filter(function (x) { return /Visualizador 3D/.test(x.textContent); })[0];
      bt.click();
    });
    await p7.waitForTimeout(350);
    const t1 = await p7.evaluate(() => ui.tab);
    ok(t1 === 'visu', 'bloqueada: Visualizador 3D navega (tab ' + t1 + ')');
    await p7.screenshot({ path: path.join(saida, 'menu-mais-bloqueada-visu.png'), fullPage: false });
    await vai(p7, 'dashboard');
    await p7.waitForTimeout(200);
    await limpa(p7);
    await p7.evaluate(() => {
      var g = [].slice.call(document.querySelectorAll('.top-menu .tm-grp')).filter(function (x) { return ((x.querySelector('button') || {}).textContent || '').indexOf('Mais') === 0; })[0];
      var bt = [].slice.call(g.querySelectorAll('.dd-menu button')).filter(function (x) { return /Equipe de IA/.test(x.textContent); })[0];
      bt.click();
    });
    await p7.waitForTimeout(350);
    const t2b = await p7.evaluate(() => ui.tab);
    ok(t2b === 'secretarios', 'bloqueada: Equipe de IA navega (tab ' + t2b + ')');
    await p7.screenshot({ path: path.join(saida, 'menu-mais-bloqueada-equipe.png'), fullPage: false });
  } catch (e) { R.push('FALHOU conta-bloqueada: ' + e.message); falhas++; }
  await c7.close();

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/menu-*.png');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
