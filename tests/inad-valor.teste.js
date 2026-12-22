// Inadimplência (Financeiro > Inadimplência e Inove > Inadimplentes) com banco de mentira.
// Uso: node tests/inad-valor.teste.js  (precisa de python -m http.server <PORT> na raiz)
// Variáveis: PORT (padrão 8765)
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const fs = require('fs');
const path = require('path');

const URL = 'http://127.0.0.1:' + (process.env.PORT || '8765') + '/odonto/app/';
const saida = path.join(__dirname, 'saida');
fs.mkdirSync(saida, { recursive: true });
let falhas = 0; const R = []; const errs = [];
const ok = (c, t) => { R.push((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++; };

function db(uid) {
  return {
    perfis: [{ user_id: uid, nome: 'Master Teste', telefone: '11999990000' }],
    odo_perfis: [{ user_id: uid, nome: 'Lab Master', prof: 'Protético', cargo: 'Gerente', whats: '11999990000', uf: 'SP', cidade: 'São Paulo' }],
    odo_empresas: [{ id: 'e1', user_id: uid, tipo: 'lab', nome: 'Lab Master', uf: 'SP', cidade: 'São Paulo', papel: 'gestao', rt: '', dados: {}, criado_em: '2026-01-01T00:00:00Z' }],
    odo_clientes: [
      { id: 'cA', user_id: uid, nome: 'Cliente A', reg: 1, ativo: true, whatsapp: '11911110001', telefone: '11911110001' },
      { id: 'cB', user_id: uid, nome: 'Cliente B', reg: 2, ativo: true, whatsapp: '11911110002', telefone: '11911110002' },
      { id: 'cC', user_id: uid, nome: 'Cliente C', reg: 3, ativo: true, whatsapp: '11911110003', telefone: '11911110003' }
    ],
    odo_precos: [],
    odo_parceiros: [],
    odo_fin_meses: [
      { id: 'mA1', user_id: uid, cliente_id: 'cA', cliente_reg: 1, ano: 2026, mes: 10, valor_mes: 1000, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2026-10-01T10:00:00Z' },
      { id: 'mB1', user_id: uid, cliente_id: 'cB', cliente_reg: 2, ano: 2026, mes: 10, valor_mes: 500, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2026-10-01T10:00:00Z' }
    ],
    odo_fin_pagamentos: [
      { id: 'pA1', user_id: uid, mes_id: 'mA1', valor: 400, data: '2026-10-10', obs: 'Pix', anulado_em: null, criado_em: '2026-10-10T10:00:00Z' }
    ],
    odo_fin_config: [{ user_id: uid, chave_pix: '', email_resumo: uid + '@ideali.com', comissao_pct: 10, msg_cobranca: '', inad_pct_pagar: 60, inad_max_parcelas: 5 }],
    odo_fin_comissoes: [],
    odo_fin_inad_dividas: [
      { id: 'd1', user_id: uid, mes_id: 'mA1', cliente_id: 'cA', ano: 2026, mes: 10, valor_divida: 999, status: 'aberta', criado_em: '2026-10-15T10:00:00Z' },
      { id: 'd2', user_id: uid, mes_id: 'mB1', cliente_id: 'cB', ano: 2026, mes: 10, valor_divida: 300, status: 'acordo', acordo_id: 'a0', criado_em: '2026-10-15T10:00:00Z' },
      { id: 'd3', user_id: uid, mes_id: null, cliente_id: 'cC', ano: 2026, mes: 10, valor_divida: 250, status: 'aberta', criado_em: '2026-10-15T10:00:00Z' }
    ],
    odo_fin_inad_acordos: [
      { id: 'a0', user_id: uid, valor_dividas: 500, pct_pagar: 60, valor_acordo: 300, n_parcelas: 1, criado_em: '2026-10-16T10:00:00Z' }
    ],
    odo_fin_inad_parcelas: [
      { id: 'par0', user_id: uid, acordo_id: 'a0', divida_id: null, tipo: 'parcela', numero: 1, vencimento: '2026-11-10', valor: 300, pago_em: null, criado_em: '2026-10-16T10:00:00Z' }
    ]
  };
}

async function abre(p, uid, admin) {
  await preparar(p, { usuario: { id: uid, email: uid + '@ideali.com' }, db: db(uid), rpc: { sou_admin: !!admin } });
  await p.route(/supabase-js|fonts\.googleapis|fonts\.gstatic|open-meteo|ipapi|ipwho|nominatim|youtube|ytimg/, r => {
    const u = r.request().url();
    if (/supabase-js/.test(u)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' });
    if (/fonts\.googleapis/.test(u)) return r.fulfill({ status: 200, contentType: 'text/css', body: '' });
    if (/fonts\.gstatic|youtube|ytimg/.test(u)) return r.fulfill({ status: 200, contentType: 'font/woff2', body: Buffer.alloc(0) });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await p.goto(URL);
  await p.waitForFunction(() => window.RL && RL.user && RL.perfil && window.EMP && EMP.carregado && window.FIN && FIN.carregado && window.S && S.neg && typeof INAD !== 'undefined', null, { timeout: 20000 });
  await p.waitForTimeout(500);
  await p.evaluate(() => { try { if (typeof rlFecha === 'function') rlFecha(); } catch (e) { } });
}

const vaiFinInad = p => p.evaluate(() => {
  S.tab.prot = 'financeiro'; FIN.aba = 'inad'; FIN.ed = null; render();
});
const vaiInoInad = p => p.evaluate(() => { S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render(); });
const esperaInad = p => p.waitForFunction(() => INAD.ok && !INAD.load, null, { timeout: 10000 });

const linhas = p => p.evaluate(() => {
  var card = [].slice.call(document.querySelectorAll('.card')).filter(function (c) {
    var h = c.querySelector('h3');
    return h && h.textContent.trim() === 'Dívidas';
  })[0];
  if (!card) return [];
  return [].slice.call(card.querySelectorAll('input[type="checkbox"]')).map(function (cb) {
    var row = cb.parentElement;
    var pill = row.querySelector('.pill');
    return {
      checked: cb.checked,
      disabled: cb.disabled,
      pill: pill ? pill.textContent.trim() : '',
      pillOk: pill ? pill.classList.contains('ok') : false,
      rec: !!row.querySelector('[data-act="inadRecAbre"], [data-act="inadRecupera"]'),
      text: (row.innerText || '').replace(/\s+/g, ' ').trim()
    };
  });
});
const acha = (L, nome) => L.filter(r => r.text.indexOf(nome) >= 0)[0] || null;

const pagaMes = async (p, mesId, valor) => {
  await p.evaluate(id => { S.tab.prot = 'financeiro'; FIN.ed = id; FIN.aba = 'mes'; render(); }, mesId);
  await p.waitForTimeout(150);
  const antes = await p.evaluate(() => FIN.P.length);
  await p.evaluate(() => { ACT.finPagAbre(); });
  await p.waitForSelector('#fp-valor', { timeout: 5000 });
  await p.evaluate(v => {
    document.getElementById('fp-valor').value = String(v);
    ACT.finPagNovo();
  }, valor);
  await p.waitForFunction(n => FIN.P.length > n, antes, { timeout: 6000 });
  await p.waitForTimeout(300);
  await p.evaluate(() => { FIN.ed = null; FIN.pagOpen = false; });
};

(async () => {
  const b = await chromium.launch();

  /* ===== master ===== */
  const c1 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p1 = await c1.newPage();
  p1.on('pageerror', e => errs.push('master pageerror: ' + e.message));
  p1.on('console', m => { if (m.type() === 'error') errs.push('master console: ' + m.text()); });
  try {
    await abre(p1, 'u1', true);
    ok(await p1.evaluate(() => RL.admin === true), 'master: RL.admin verdadeiro');

    /* 1) abas visíveis para master */
    const abasFin = await p1.evaluate(() => {
      S.tab.prot = 'financeiro'; FIN.aba = 'mes'; render();
      return [].slice.call(document.querySelectorAll('.finabas button')).map(function (b) { return { v: b.dataset.v, t: b.textContent.trim() }; });
    });
    ok(abasFin.some(a => a.v === 'inad' && a.t === 'Inadimplência'), 'master: Financeiro tem aba Inadimplência');
    const tabInove = await p1.evaluate(() => !!document.querySelector('[data-act="dTab"][data-v="inove"]'));
    ok(tabInove, 'master: existe aba Inove no menu do protético');
    const subIno = await p1.evaluate(() => {
      S.tab.prot = 'inove'; INO.sub = 'conf'; INO.hist = null; render();
      var b = document.querySelector('[data-act="inoSub"][data-v="inad"]');
      return b ? b.textContent.trim() : null;
    });
    ok(subIno === 'Inadimplentes', 'master: Inove tem aba Inadimplentes');

    /* 2) dívida aberta com mês = Restante da Conferência; print master */
    await vaiFinInad(p1);
    await esperaInad(p1);
    await p1.waitForTimeout(300);
    await p1.screenshot({ path: path.join(saida, 'inad-valor-aba.png') });
    const L0 = await linhas(p1);
    const rA0 = acha(L0, 'Cliente A');
    ok(!!rA0 && /Aberta/.test(rA0.pill) && /R\$ 600,00/.test(rA0.text) && !/R\$ 999,00/.test(rA0.text), 'dívida aberta com mês: valor = Restante da Conferência (R$ 600,00, não o gravado 999) [' + (rA0 ? rA0.text : 'sem linha') + ']');
    const rC0 = L0.filter(r => /R\$ 250,00/.test(r.text))[0] || null;
    ok(!!rC0 && /Aberta/.test(rC0.pill) && !/R\$ 999,00/.test(rC0.text), 'dívida sem mes_id usa valor gravado (R$ 250,00) [' + (rC0 ? rC0.text : 'sem linha') + ']');
    const valInad = await p1.evaluate(() => ({ d1: inadValor(INAD.D.filter(d => d.id === 'd1')[0]), d3: inadValor(INAD.D.filter(d => d.id === 'd3')[0]) }));
    ok(valInad.d1 === 600 && valInad.d3 === 250, 'inadValor: d1=600 e d3=250');

    /* 3) pagamento parcial baixa o valor sem F5 */
    await pagaMes(p1, 'mA1', 100);
    await vaiFinInad(p1);
    await p1.waitForTimeout(250);
    const L1 = await linhas(p1);
    const rA1 = acha(L1, 'Cliente A');
    ok(!!rA1 && /R\$ 500,00/.test(rA1.text) && /Aberta/.test(rA1.pill), 'pagamento parcial baixa a dívida sem F5 (R$ 600 -> R$ 500) [' + (rA1 ? rA1.text : 'sem linha') + ']');

    /* 4) quitar: vira Paga (verde), sai do total, checkbox disabled, não apaga do banco */
    const totAntes = await p1.evaluate(() => { S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render(); var k = [].slice.call(document.querySelectorAll('.ino-kpi')).filter(function (x) { return /Total em dívida/i.test(x.innerText); })[0]; return k ? k.querySelector('b').textContent.trim() : null; });
    ok(/1\.050,00/.test(totAntes || ''), 'Inove > Inadimplentes: Total em dívida inicial R$ 1.050,00 (' + totAntes + ')');
    await pagaMes(p1, 'mA1', 500);
    await vaiFinInad(p1);
    await p1.waitForTimeout(250);
    const L2 = await linhas(p1);
    const rA2 = acha(L2, 'Cliente A');
    ok(!!rA2 && rA2.pill === 'Paga' && rA2.pillOk && rA2.disabled, 'quitar: vira Paga (verde) e checkbox disabled [' + (rA2 ? rA2.text : 'sem linha') + ']');
    ok(!!rA2 && !rA2.rec && rA2.text.indexOf('Cliente me pagou') < 0, 'quitar: dívida Paga não mostra Cliente me pagou [' + (rA2 ? rA2.text : 'sem linha') + ']');
    const totDepois = await p1.evaluate(() => { S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render(); var k = [].slice.call(document.querySelectorAll('.ino-kpi')).filter(function (x) { return /Total em dívida/i.test(x.innerText); })[0]; return k ? k.querySelector('b').textContent.trim() : null; });
    ok(/550,00/.test(totDepois || ''), 'quitar: sai do total em dívida (R$ 550,00) (' + totDepois + ')');
    const banco1 = await p1.evaluate(() => ({ temD1: __BANCO.odo_fin_inad_dividas.some(x => x.id === 'd1'), del: __GRAVOU.filter(x => x.t === 'odo_fin_inad_dividas' && x.op === 'delete').length }));
    ok(banco1.temD1 && banco1.del === 0, 'quitar: não apaga do banco (dívida d1 continua, 0 delete)');

    /* 5) anular pagamento: volta Aberta com valor recalculado */
    const id500 = await p1.evaluate(() => { var p = __BANCO.odo_fin_pagamentos.filter(x => x.mes_id === 'mA1' && +x.valor === 500 && !x.anulado_em)[0]; return p ? p.id : null; });
    ok(!!id500, 'anular: pagamento de R$ 500 encontrado no banco');
    await p1.evaluate(id => { window.prompt = function () { return 'teste'; }; ACT.finPagAnula(id); }, id500);
    await p1.waitForFunction(id => { var p = FIN.P.filter(x => x.id === id && x.anulado_em)[0]; return !!p; }, id500, { timeout: 6000 });
    await p1.waitForTimeout(250);
    await vaiFinInad(p1);
    await p1.waitForTimeout(250);
    const L3 = await linhas(p1);
    const rA3 = acha(L3, 'Cliente A');
    ok(!!rA3 && rA3.pill === 'Aberta' && !rA3.disabled && /R\$ 500,00/.test(rA3.text), 'anular pagamento: volta Aberta com valor recalculado (R$ 500,00) [' + (rA3 ? rA3.text : 'sem linha') + ']');

    /* 6) dívida em acordo não muda com pagamento novo */
    await pagaMes(p1, 'mB1', 100);
    await vaiFinInad(p1);
    await p1.waitForTimeout(250);
    const L4 = await linhas(p1);
    const rB4 = acha(L4, 'Cliente B');
    ok(!!rB4 && rB4.pill === 'Em acordo' && /R\$ 300,00/.test(rB4.text) && !/R\$ 400,00/.test(rB4.text), 'dívida em acordo não muda com pagamento novo (continua R$ 300,00) [' + (rB4 ? rB4.text : 'sem linha') + ']');

    /* 7) criar acordo grava valor_divida atual (snapshot 60%) */
    await p1.evaluate(() => { INAD.sel = { d1: true }; INAD.pF = true; INAD.nParc = 1; INAD.venc1 = '2026-11-10'; render(); });
    await p1.waitForTimeout(150);
    await p1.evaluate(() => { ACT.inadParcelar(); });
    await p1.waitForFunction(() => !INAD.busy && INAD.A.length > 1, null, { timeout: 8000 });
    await p1.waitForTimeout(300);
    const ac = await p1.evaluate(() => {
      var a = INAD.A.filter(x => x.id !== 'a0')[0] || null;
      var d = __BANCO.odo_fin_inad_dividas.filter(x => x.id === 'd1')[0];
      return { a: a, d: d ? { status: d.status, valor_divida: d.valor_divida, acordo_id: d.acordo_id } : null };
    });
    ok(!!ac.a && +ac.a.valor_dividas === 500 && +ac.a.valor_acordo === 300 && +ac.a.pct_pagar === 60 && +ac.a.n_parcelas === 1, 'criar acordo: grava valor_dividas 500 e valor_acordo 300 (60%)');
    ok(!!ac.d && ac.d.status === 'acordo' && +ac.d.valor_divida === 500 && !!ac.d.acordo_id, 'criar acordo: dívida vira acordo com snapshot valor_divida=500');

    /* 8) abrir Inadimplentes antes do financeiro carregar: Carregando, sem erro */
    const antesFin = await p1.evaluate(() => {
      FIN.carregado = false; INAD.ok = false; INAD.load = false;
      S.tab.prot = 'financeiro'; FIN.aba = 'inad'; FIN.ed = null; render();
      var a = document.body.innerText;
      S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render();
      var b = document.body.innerText;
      return { fin: /Carregando/.test(a), ino: /Carregando/.test(b) };
    });
    ok(antesFin.fin && antesFin.ino, 'antes do financeiro carregar: Financeiro e Inove mostram Carregando');
    await p1.evaluate(() => { FIN.carregado = true; });

    /* 9) dívida em acordo mostra Cliente me pagou; recuperação vira recuperada e cria parcela 40% */
    await vaiFinInad(p1);
    await esperaInad(p1);
    await p1.waitForTimeout(300);
    const L5 = await linhas(p1);
    const rB5 = acha(L5, 'Cliente B');
    ok(!!rB5 && rB5.pill === 'Em acordo' && rB5.rec && rB5.text.indexOf('Cliente me pagou') >= 0, 'acordo: dívida em acordo mostra o botão Cliente me pagou [' + (rB5 ? rB5.text : 'sem linha') + ']');
    await p1.evaluate(() => {
      window.confirm = function () { return true; };
      var b = document.querySelector('[data-act="inadRecAbre"][data-v="d2"]');
      if (b) b.click();
    });
    await p1.waitForSelector('#inad-rec-val', { timeout: 5000 });
    await p1.evaluate(() => {
      document.getElementById('inad-rec-val').value = '200';
      var b = document.querySelector('[data-act="inadRecupera"][data-v="d2"]');
      if (b) b.click();
    });
    await p1.waitForFunction(() => { var d = INAD.D.filter(x => x.id === 'd2')[0]; return d && d.status === 'recuperada'; }, null, { timeout: 8000 });
    await p1.waitForTimeout(300);
    const recD2 = await p1.evaluate(() => {
      var d = __BANCO.odo_fin_inad_dividas.filter(x => x.id === 'd2')[0];
      var par = __BANCO.odo_fin_inad_parcelas.filter(x => x.tipo === 'recuperacao' && x.divida_id === 'd2')[0] || null;
      return { status: d ? d.status : null, recVal: d ? +d.recuperado_valor : null, parVal: par ? +par.valor : null };
    });
    ok(recD2.status === 'recuperada' && recD2.recVal === 200, 'recuperação: dívida em acordo vira recuperada com valor pago 200');
    ok(recD2.parVal === 80, 'recuperação: cria parcela de recuperação com 40% do valor pago (R$ 80,00)');
  } catch (e) { R.push('FALHOU master: ' + e.message); falhas++; }
  await c1.close();

  /* ===== usuário comum ===== */
  const c2 = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p2 = await c2.newPage();
  p2.on('pageerror', e => errs.push('comum pageerror: ' + e.message));
  p2.on('console', m => { if (m.type() === 'error') errs.push('comum console: ' + m.text()); });
  try {
    await abre(p2, 'u2', false);
    ok(await p2.evaluate(() => RL.admin === false), 'comum: RL.admin falso');
    const r2 = await p2.evaluate(() => {
      S.tab.prot = 'financeiro'; FIN.aba = 'mes'; render();
      var abas = [].slice.call(document.querySelectorAll('.finabas button')).map(function (b) { return b.dataset.v; });
      var tabInove = !!document.querySelector('[data-act="dTab"][data-v="inove"]');
      FIN.aba = 'inad'; FIN.ed = null; render();
      var txtFin = document.body.innerText;
      var inadFin = !!document.querySelector('[data-act="inadMover"]') || !!document.querySelector('[data-act="inadParcelarAbre"]');
      S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render();
      var subIno = !!document.querySelector('[data-act="inoSub"][data-v="inad"]');
      var txtIno = document.body.innerText;
      return { abas: abas, tabInove: tabInove, inadFin: inadFin, temInadimplencia: /Inadimplência/.test(txtFin), subIno: subIno, temInadimplentes: /Inadimplentes/.test(txtIno) };
    });
    ok(!r2.abas.some(v => v === 'inad') && !r2.inadFin && !r2.temInadimplencia, 'comum: Financeiro não mostra aba/conteúdo Inadimplência');
    ok(!r2.tabInove, 'comum: não tem aba Inove');
    ok(!r2.subIno && !r2.temInadimplentes, 'comum: Inove > Inadimplentes não aparece');
    const comumRec = await p2.evaluate(() => {
      S.tab.prot = 'financeiro'; FIN.aba = 'inad'; FIN.ed = null; render();
      var a = document.querySelectorAll('[data-act="inadRecAbre"],[data-act="inadRecupera"],[data-act="inadMover"]').length;
      var txt = document.body.innerText;
      S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render();
      var b = document.querySelectorAll('[data-act="inadRecAbre"],[data-act="inadRecupera"],[data-act="inadMover"]').length;
      txt += document.body.innerText;
      return { a: a, b: b, txt: txt };
    });
    ok(comumRec.a === 0 && comumRec.b === 0 && !/Cliente me pagou|Inadimplência|Inadimplentes/.test(comumRec.txt), 'comum: não vê botões nem Cliente me pagou da inadimplência');
  } catch (e) { R.push('FALHOU comum: ' + e.message); falhas++; }
  await c2.close();

  ok(errs.length === 0, 'zero pageerror/console.error' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNG master em tests/saida/inad-valor-aba.png');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
