// Inadimplência (Inove > Inadimplentes) com banco de mentira.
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
    odo_empresas: [{ id: 'e1', user_id: uid, tipo: 'lab', nome: 'Lab Master', uf: 'SP', cidade: 'São Paulo', papel: 'gestao', rt: '', dados: {}, criado_em: '2024-01-01T00:00:00Z' }],
    odo_clientes: [
      { id: 'cA', user_id: uid, nome: 'Cliente A', reg: 1, ativo: true, whatsapp: '11911110001', telefone: '11911110001' },
      { id: 'cB', user_id: uid, nome: 'Cliente B', reg: 2, ativo: true, whatsapp: '11911110002', telefone: '11911110002' },
      { id: 'cC', user_id: uid, nome: 'Cliente C', reg: 3, ativo: true, whatsapp: '11911110003', telefone: '11911110003' }
    ],
    odo_precos: [],
    odo_parceiros: [],
    odo_fin_meses: [
      { id: 'mA1', user_id: uid, cliente_id: 'cA', cliente_reg: 1, ano: 2024, mes: 10, valor_mes: 1000, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' },
      { id: 'mB1', user_id: uid, cliente_id: 'cB', cliente_reg: 2, ano: 2024, mes: 10, valor_mes: 500, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' }
    ],
    odo_fin_pagamentos: [
      { id: 'pA0', user_id: uid, mes_id: 'mA1', valor: 400, data: '2024-10-10', obs: 'Pix', anulado_em: null, criado_em: '2024-10-10T10:00:00Z' },
      { id: 'pAold', user_id: uid, mes_id: 'mA1', valor: 100, data: '2024-09-01', obs: 'Pix antigo', anulado_em: null, criado_em: '2024-10-20T12:00:00Z', comprovante_path: 'comprovantes/pAold.png' },
      { id: 'pB0', user_id: uid, mes_id: 'mB1', valor: 50, data: '2024-10-15', obs: 'Pix', anulado_em: null, criado_em: '2024-10-15T12:00:00Z', comprovante_path: 'comprovantes/pB0.pdf' }
    ],
    odo_fin_config: [{ user_id: uid, chave_pix: '', email_resumo: uid + '@ideali.com', comissao_pct: 10, msg_cobranca: '', inad_pct_pagar: 60, inad_max_parcelas: 5 }],
    odo_fin_comissoes: [],
    odo_fin_inad_dividas: [
      { id: 'd1', user_id: uid, mes_id: 'mA1', cliente_id: 'cA', ano: 2024, mes: 10, valor_divida: 999, status: 'aberta', criado_em: '2024-10-15T10:00:00Z' },
      { id: 'd2', user_id: uid, mes_id: 'mB1', cliente_id: 'cB', ano: 2024, mes: 10, valor_divida: 300, status: 'acordo', acordo_id: 'a0', criado_em: '2024-10-15T10:00:00Z' },
      { id: 'd3', user_id: uid, mes_id: null, cliente_id: 'cC', ano: 2024, mes: 10, valor_divida: 250, status: 'aberta', criado_em: '2024-10-15T10:00:00Z' }
    ],
    odo_fin_inad_acordos: [
      { id: 'a0', user_id: uid, valor_dividas: 500, pct_pagar: 60, valor_acordo: 300, n_parcelas: 1, criado_em: '2024-10-16T10:00:00Z' }
    ],
    odo_fin_inad_parcelas: [
      { id: 'par0', user_id: uid, acordo_id: 'a0', divida_id: null, tipo: 'parcela', numero: 1, vencimento: '2024-11-10', valor: 300, pago_em: null, criado_em: '2024-10-16T10:00:00Z' }
    ]
  };
}

function dbVisual(uid) {
  const mkCli = (id, nome, reg) => ({ id: id, user_id: uid, nome: nome, reg: reg, ativo: true, whatsapp: '1191111000' + reg, telefone: '1191111000' + reg });
  return {
    perfis: [{ user_id: uid, nome: 'Master Teste', telefone: '11999990000' }],
    odo_perfis: [{ user_id: uid, nome: 'Lab Master', prof: 'Protético', cargo: 'Gerente', whats: '11999990000', uf: 'SP', cidade: 'São Paulo' }],
    odo_empresas: [{ id: 'e1', user_id: uid, tipo: 'lab', nome: 'Lab Master', uf: 'SP', cidade: 'São Paulo', papel: 'gestao', rt: '', dados: {}, criado_em: '2024-01-01T00:00:00Z' }],
    odo_clientes: [mkCli('v1', 'Cliente V1', 1), mkCli('v2', 'Cliente V2', 2), mkCli('v3', 'Cliente V3', 3), mkCli('v4', 'Cliente V4', 4), mkCli('v5', 'Cliente V5', 5)],
    odo_precos: [],
    odo_parceiros: [],
    odo_fin_meses: [
      { id: 'mv1', user_id: uid, cliente_id: 'v1', cliente_reg: 1, ano: 2024, mes: 10, valor_mes: 900, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' },
      { id: 'mv2', user_id: uid, cliente_id: 'v2', cliente_reg: 2, ano: 2024, mes: 10, valor_mes: 500, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' },
      { id: 'mv3', user_id: uid, cliente_id: 'v3', cliente_reg: 3, ano: 2024, mes: 10, valor_mes: 500, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' },
      { id: 'mv4', user_id: uid, cliente_id: 'v4', cliente_reg: 4, ano: 2024, mes: 10, valor_mes: 400, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' },
      { id: 'mv5', user_id: uid, cliente_id: 'v5', cliente_reg: 5, ano: 2024, mes: 10, valor_mes: 700, valor_desconto: 0, abater_credito: false, quitado: false, criado_em: '2024-10-01T10:00:00Z' }
    ],
    odo_fin_pagamentos: [
      { id: 'pv1', user_id: uid, mes_id: 'mv1', valor: 300, data: '2024-10-20', obs: 'Pix', anulado_em: null, criado_em: '2024-10-20T12:00:00Z' },
      { id: 'pv2', user_id: uid, mes_id: 'mv2', valor: 500, data: '2024-10-21', obs: 'Pix', anulado_em: null, criado_em: '2024-10-21T12:00:00Z' }
    ],
    odo_fin_config: [{ user_id: uid, chave_pix: '', email_resumo: uid + '@ideali.com', comissao_pct: 10, msg_cobranca: '', inad_pct_pagar: 60, inad_max_parcelas: 5 }],
    odo_fin_comissoes: [],
    odo_fin_inad_dividas: [
      { id: 'dv1', user_id: uid, mes_id: 'mv1', cliente_id: 'v1', ano: 2024, mes: 10, valor_divida: 900, status: 'aberta', criado_em: '2024-10-15T10:00:00Z' },
      { id: 'dv2', user_id: uid, mes_id: 'mv2', cliente_id: 'v2', ano: 2024, mes: 10, valor_divida: 500, status: 'aberta', criado_em: '2024-10-15T10:00:00Z' },
      { id: 'dv3', user_id: uid, mes_id: 'mv3', cliente_id: 'v3', ano: 2024, mes: 10, valor_divida: 300, status: 'acordo', acordo_id: 'av', criado_em: '2024-10-15T10:00:00Z' },
      { id: 'dv4', user_id: uid, mes_id: 'mv4', cliente_id: 'v4', ano: 2024, mes: 10, valor_divida: 240, status: 'recuperada', acordo_id: null, recuperado_valor: 240, recuperado_em: '2024-11-05', criado_em: '2024-10-15T10:00:00Z' },
      { id: 'dv5', user_id: uid, mes_id: 'mv5', cliente_id: 'v5', ano: 2024, mes: 10, valor_divida: 700, status: 'aberta', criado_em: '2024-10-15T10:00:00Z' }
    ],
    odo_fin_inad_acordos: [
      { id: 'av', user_id: uid, valor_dividas: 500, pct_pagar: 60, valor_acordo: 300, n_parcelas: 1, criado_em: '2024-10-16T10:00:00Z' }
    ],
    odo_fin_inad_parcelas: [
      { id: 'parv', user_id: uid, acordo_id: 'av', divida_id: null, tipo: 'parcela', numero: 1, vencimento: '2024-11-10', valor: 300, pago_em: null, criado_em: '2024-10-16T10:00:00Z' }
    ]
  };
}

async function abre(p, uid, admin, banco) {
  await preparar(p, { usuario: { id: uid, email: uid + '@ideali.com' }, db: banco || db(uid), rpc: { sou_admin: !!admin } });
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

const estadoIno = p => p.evaluate(() => {
  var cards = {};
  [].slice.call(document.querySelectorAll('.ino-kpi')).forEach(function (k) {
    var s = k.querySelector('small'), b = k.querySelector('b');
    if (s && b) cards[s.textContent.trim()] = b.textContent.trim();
  });
  var tab = document.querySelector('.ino-inad-tab');
  if (!tab) return { rows: [], tot: null, totCells: {}, det: 0, detText: '', detArqs: [], cards: cards };
  var rows = [].slice.call(tab.querySelectorAll('.ino-inad-tr')).filter(function (r) {
    return !r.classList.contains('ino-inad-th') && !r.classList.contains('ino-tot') && !r.classList.contains('ino-inad-det');
  }).map(function (r) {
    var cells = {};
    [].slice.call(r.querySelectorAll('[data-l]')).forEach(function (c) {
      cells[c.dataset.l] = (c.innerText || '').replace(/\s+/g, ' ').trim();
    });
    var pill = r.querySelector('.pill');
    var btn = r.querySelector('[data-act="inadPagVer"]');
    return {
      text: (r.innerText || '').replace(/\s+/g, ' ').trim(),
      cells: cells,
      pill: pill ? pill.textContent.trim() : '',
      pillCls: pill ? pill.className : '',
      pagBtn: !!btn,
      pagId: btn ? btn.dataset.v : null
    };
  });
  var tr = tab.querySelector('.ino-inad-tr.ino-tot');
  var totCells = {};
  if (tr) [].slice.call(tr.querySelectorAll('[data-l]')).forEach(function (c) {
    totCells[c.dataset.l] = (c.innerText || '').replace(/\s+/g, ' ').trim();
  });
  return {
    rows: rows,
    tot: tr ? (tr.innerText || '').replace(/\s+/g, ' ').trim() : null,
    totCells: totCells,
    det: tab.querySelectorAll('.ino-inad-det').length,
    detText: [].slice.call(tab.querySelectorAll('.ino-inad-det')).map(function (x) { return (x.innerText || '').replace(/\s+/g, ' ').trim(); }).join(' | '),
    detArqs: [].slice.call(tab.querySelectorAll('.ino-inad-det [data-act="finArqVer"]')).map(function (x) { return x.dataset.v; }),
    cards: cards
  };
});
const acha = (L, nome) => L.filter(r => r.text.indexOf(nome) >= 0)[0] || null;
const num = s => Number(String(s || '').replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.')) || 0;
const q = (L, nome) => { const r = acha(L, nome); return r ? r.cells : {}; };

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

const invariante = (E) => {
  let okAll = true, msg = [];
  E.rows.forEach(r => {
    const ini = num(r.cells['Dívida inicial']), pag = num(r.cells['Já pagou']), fal = num(r.cells['Falta']);
    if (Math.abs(ini - (pag + fal)) > 0.005) { okAll = false; msg.push(r.text); }
  });
  const ti = num(E.totCells['Dívida inicial']), tp = num(E.totCells['Já pagou']), tf = num(E.totCells['Falta']);
  if (Math.abs(ti - (tp + tf)) > 0.005) { okAll = false; msg.push('total: ' + E.tot); }
  let somaIni = 0, somaPag = 0, somaFal = 0;
  E.rows.forEach(r => { somaIni += num(r.cells['Dívida inicial']); somaPag += num(r.cells['Já pagou']); somaFal += num(r.cells['Falta']); });
  if (Math.abs(ti - somaIni) > 0.005 || Math.abs(tp - somaPag) > 0.005 || Math.abs(tf - somaFal) > 0.005) { okAll = false; msg.push('soma linhas != total'); }
  return { ok: okAll, msg: msg.join(' ; ') };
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

    /* 2) dívida aberta com mês = Restante da Conferência; data de lançamento manda */
    await vaiInoInad(p1);
    await esperaInad(p1);
    await p1.waitForTimeout(300);
    const valInad = await p1.evaluate(() => ({ d1: inadValor(INAD.D.filter(d => d.id === 'd1')[0]), d3: inadValor(INAD.D.filter(d => d.id === 'd3')[0]) }));
    ok(valInad.d1 === 500 && valInad.d3 === 250, 'inadValor: d1=500 (Restante, não o gravado 999) e d3=250');

    const E0 = await estadoIno(p1);
    const rA0 = acha(E0.rows, 'Cliente A');
    const cA0 = q(E0.rows, 'Cliente A');
    ok(!!rA0 && rA0.pill === 'Pagando' && num(cA0['Dívida inicial']) === 600 && num(cA0['Falta']) === 500 && !/999/.test(rA0.text),
      'dívida aberta com mês: inicial 600 e falta 500 (Restante), status Pagando [' + (rA0 ? rA0.text : 'sem linha') + ']');
    ok(!!rA0 && num(cA0['Já pagou']) === 100, 'pagamento lançado ANTES da entrada NÃO conta em Já pagou (só R$ 100,00, não 500) [' + (rA0 ? cA0['Já pagou'] : 'sem linha') + ']');
    ok(!!rA0 && /15\/10\/2024/.test(cA0['Entrou em'] || '') && /outubro\/2024/.test(cA0['Mês'] || ''),
      'Entrou em no horário de Brasília e Mês corretos [' + (rA0 ? cA0['Entrou em'] + ' · ' + cA0['Mês'] : 'sem linha') + ']');
    const rC0 = E0.rows.filter(r => /R\$ 250,00/.test(r.text))[0] || null;
    const cC0 = rC0 ? rC0.cells : {};
    ok(!!rC0 && rC0.pill === 'Aberta' && num(cC0['Dívida inicial']) === 250 && num(cC0['Já pagou']) === 0 && num(cC0['Falta']) === 250 && !/999/.test(rC0.text),
      'dívida sem mes_id usa valor gravado (R$ 250,00) [' + (rC0 ? rC0.text : 'sem linha') + ']');
    const rB0 = acha(E0.rows, 'Cliente B');
    const cB0 = q(E0.rows, 'Cliente B');
    ok(!!rB0 && rB0.pill === 'Em acordo' && num(cB0['Dívida inicial']) === 350 && num(cB0['Já pagou']) === 50 && num(cB0['Falta']) === 300,
      'linha em acordo: inicial 350, já pagou 50 (entre entrada e acordo), falta 300 [' + (rB0 ? rB0.text : 'sem linha') + ']');

    const inv0 = invariante(E0);
    ok(inv0.ok && Math.abs(num(E0.totCells['Dívida inicial']) - 1200) < 0.005 && Math.abs(num(E0.totCells['Já pagou']) - 150) < 0.005 && Math.abs(num(E0.totCells['Falta']) - 1050) < 0.005,
      'Dívida inicial = Já pagou + Falta em TODA linha e no Total (1.200 = 150 + 1.050) [' + inv0.msg + ']');

    ok(/1\.200,00/.test(E0.cards['Dívida inicial'] || '') && /150,00/.test(E0.cards['Já pagaram'] || '') && /1\.050,00/.test(E0.cards['Falta receber'] || ''),
      'cards Clientes: Dívida inicial 1.200, Já pagaram 150, Falta receber 1.050 [' + JSON.stringify(E0.cards) + ']');
    ok(/300,00/.test(E0.cards['Total a pagar (60%)'] || '') && /0,00/.test(E0.cards['Já pago à Inove'] || '') && /300,00/.test(E0.cards['Falta pagar à Inove'] || '') && /0,00/.test(E0.cards['Recuperações pagas'] || ''),
      'cards Acordo com a Inove: total 300, pago 0, falta 300, recuperações 0 [' + JSON.stringify(E0.cards) + ']');

    /* Pix com data antiga, lançado depois da entrada: conta e aparece no histórico com comprovante */
    const verde = await p1.evaluate(() => {
      var btn = document.querySelector('[data-act="inadPagVer"][data-v="d1"]');
      if (!btn) return false;
      var t = document.createElement('span'); t.style.color = 'var(--ok)'; document.body.appendChild(t);
      var o = getComputedStyle(t).color; t.remove();
      return getComputedStyle(btn).color === o;
    });
    ok(verde, 'Já pagou fica em verde (var(--ok)) quando > 0');
    await p1.evaluate(() => { var b = document.querySelector('[data-act="inadPagVer"][data-v="d1"]'); if (b) b.click(); });
    await p1.waitForTimeout(200);
    const E0det = await estadoIno(p1);
    ok(E0det.det === 1 && /01\/09\/2024/.test(E0det.detText) && !/10\/10\/2024/.test(E0det.detText) && E0det.detArqs.indexOf('comprovantes/pAold.png') >= 0,
      'Pix com data antiga (01/09/2024) lançado depois da entrada conta; histórico lista só pagamentos contados, com comprovante [' + E0det.detText + ']');
    await p1.evaluate(() => { var b = document.querySelector('[data-act="inadPagVer"][data-v="d1"]'); if (b) b.click(); });
    await p1.waitForTimeout(150);

    /* 3) pagamento parcial: Pagando, soma certa, atualiza sem F5 */
    await pagaMes(p1, 'mA1', 100);
    await vaiInoInad(p1);
    await p1.waitForTimeout(250);
    const E1 = await estadoIno(p1);
    const rA1 = acha(E1.rows, 'Cliente A');
    const cA1 = q(E1.rows, 'Cliente A');
    ok(!!rA1 && rA1.pill === 'Pagando' && num(cA1['Dívida inicial']) === 600 && num(cA1['Já pagou']) === 200 && num(cA1['Falta']) === 400,
      'parcial: status Pagando, soma certa (600 = 200 + 400), atualiza sem F5 [' + (rA1 ? rA1.text : 'sem linha') + ']');
    ok(/950,00/.test(E1.cards['Falta receber'] || '') && /250,00/.test(E1.cards['Já pagaram'] || '') && Math.abs(num(E1.totCells['Falta']) - 950) < 0.005,
      'parcial: cards e total atualizam (Já pagaram 250, Falta receber 950) [' + JSON.stringify(E1.cards) + ']');
    ok(invariante(E1).ok, 'parcial: Dívida inicial = Já pagou + Falta em toda linha e total');

    /* 4) quitou: vira Paga, continua na lista com histórico clicável, não apaga do banco */
    await pagaMes(p1, 'mA1', 400);
    await vaiInoInad(p1);
    await p1.waitForTimeout(250);
    const E2 = await estadoIno(p1);
    const rA2 = acha(E2.rows, 'Cliente A');
    const cA2 = q(E2.rows, 'Cliente A');
    ok(!!rA2 && rA2.pill === 'Paga' && /ok/.test(rA2.pillCls) && num(cA2['Dívida inicial']) === 600 && num(cA2['Já pagou']) === 600 && num(cA2['Falta']) === 0,
      'quitar: vira Paga (verde), continua na lista (600 = 600 + 0) [' + (rA2 ? rA2.text : 'sem linha') + ']');
    ok(!!rA2 && rA2.pagBtn, 'quitar: Paga mantém histórico clicável');
    ok(/550,00/.test(E2.cards['Falta receber'] || '') && /650,00/.test(E2.cards['Já pagaram'] || ''),
      'quitar: Falta receber cai para 550 e Já pagaram sobe para 650 [' + JSON.stringify(E2.cards) + ']');
    const banco1 = await p1.evaluate(() => ({ temD1: __BANCO.odo_fin_inad_dividas.some(x => x.id === 'd1'), del: __GRAVOU.filter(x => x.t === 'odo_fin_inad_dividas' && x.op === 'delete').length }));
    ok(banco1.temD1 && banco1.del === 0, 'quitar: não apaga do banco (dívida d1 continua, 0 delete)');
    await p1.evaluate(() => { var b = document.querySelector('[data-act="inadPagVer"][data-v="d1"]'); if (b) b.click(); });
    await p1.waitForTimeout(200);
    const E2det = await estadoIno(p1);
    const qtdPags = await p1.evaluate(() => document.querySelectorAll('.ino-inad-det .ino-inad-pgi').length);
    ok(E2det.det === 1 && qtdPags === 3 && /01\/09\/2024/.test(E2det.detText) && !/10\/10\/2024/.test(E2det.detText),
      'Paga: histórico clicável mostra os 3 pagamentos contados (sem o anterior à entrada) [' + E2det.detText + ']');
    await p1.evaluate(() => { var b = document.querySelector('[data-act="inadPagVer"][data-v="d1"]'); if (b) b.click(); });
    await p1.waitForTimeout(150);

    await vaiFinInad(p1);
    await esperaInad(p1);
    await p1.waitForTimeout(250);
    const finPaga = await p1.evaluate(() => {
      var card = [].slice.call(document.querySelectorAll('.card')).filter(function (c) {
        var h = c.querySelector('h3');
        return h && h.textContent.trim().indexOf('Dívidas') === 0;
      })[0];
      if (!card) return { existe: false, rowSemRec: false };
      var row = [].slice.call(card.children).filter(function (el) {
        if (el.tagName !== 'DIV') return false;
        if (el.querySelector('h3')) return false;
        var pill = el.querySelector('.pill');
        return (el.innerText || '').indexOf('Cliente A') >= 0 && pill && pill.textContent.trim() === 'Paga';
      })[0];
      if (!row) return { existe: false, rowSemRec: false };
      var semRec = !row.querySelector('[data-act="inadRecAbre"],[data-act="inadRecupera"]') && (row.innerText || '').indexOf('Cliente me pagou') < 0;
      return { existe: true, rowSemRec: semRec };
    });
    ok(finPaga.existe, 'quitar: linha Paga do Cliente A existe na tela do Financeiro');
    ok(finPaga.existe && finPaga.rowSemRec, 'quitar: dívida Paga não mostra Cliente me pagou');
    await vaiInoInad(p1);
    await p1.waitForTimeout(200);

    /* 5) anular pagamento: sai do Já pagou e volta para Falta */
    const id400 = await p1.evaluate(() => { var p = __BANCO.odo_fin_pagamentos.filter(x => x.mes_id === 'mA1' && +x.valor === 400 && !x.anulado_em && x.id !== 'pA0')[0]; return p ? p.id : null; });
    ok(!!id400, 'anular: pagamento de R$ 400 encontrado no banco');
    await p1.evaluate(id => { window.prompt = function () { return 'teste'; }; ACT.finPagAnula(id); }, id400);
    await p1.waitForFunction(id => { var p = FIN.P.filter(x => x.id === id && x.anulado_em)[0]; return !!p; }, id400, { timeout: 6000 });
    await p1.waitForTimeout(250);
    await vaiInoInad(p1);
    await p1.waitForTimeout(250);
    const E3 = await estadoIno(p1);
    const rA3 = acha(E3.rows, 'Cliente A');
    const cA3 = q(E3.rows, 'Cliente A');
    ok(!!rA3 && rA3.pill === 'Pagando' && num(cA3['Dívida inicial']) === 600 && num(cA3['Já pagou']) === 200 && num(cA3['Falta']) === 400,
      'anular pagamento: sai do Já pagou (600 -> 200) e volta para Falta (0 -> 400) [' + (rA3 ? rA3.text : 'sem linha') + ']');
    ok(invariante(E3).ok, 'anular pagamento: Dívida inicial = Já pagou + Falta em toda linha e total');

    /* 6) dívida em acordo não muda com pagamento novo */
    await pagaMes(p1, 'mB1', 100);
    await vaiInoInad(p1);
    await p1.waitForTimeout(250);
    const E4 = await estadoIno(p1);
    const rB4 = acha(E4.rows, 'Cliente B');
    const cB4 = q(E4.rows, 'Cliente B');
    ok(!!rB4 && rB4.pill === 'Em acordo' && num(cB4['Dívida inicial']) === 350 && num(cB4['Já pagou']) === 50 && num(cB4['Falta']) === 300 && !/150,00/.test(rB4.text),
      'dívida em acordo não muda com pagamento novo (falta continua 300, já pagou 50) [' + (rB4 ? rB4.text : 'sem linha') + ']');

    /* 7) criar acordo grava valor_divida atual (snapshot 60%) */
    await p1.evaluate(() => { INAD.sel = { d1: true }; INAD.pF = true; INAD.nParc = 1; INAD.venc1 = '2024-11-10'; render(); });
    await p1.waitForTimeout(150);
    await p1.evaluate(() => { ACT.inadParcelar(); });
    await p1.waitForFunction(() => !INAD.busy && INAD.A.length > 1, null, { timeout: 8000 });
    await p1.waitForTimeout(300);
    const ac = await p1.evaluate(() => {
      var a = INAD.A.filter(x => x.id !== 'a0')[0] || null;
      var d = __BANCO.odo_fin_inad_dividas.filter(x => x.id === 'd1')[0];
      return { a: a, d: d ? { status: d.status, valor_divida: d.valor_divida, acordo_id: d.acordo_id } : null };
    });
    ok(!!ac.a && +ac.a.valor_dividas === 400 && +ac.a.valor_acordo === 240 && +ac.a.pct_pagar === 60 && +ac.a.n_parcelas === 1, 'criar acordo: grava valor_dividas 400 e valor_acordo 240 (60%)');
    ok(!!ac.d && ac.d.status === 'acordo' && +ac.d.valor_divida === 400 && !!ac.d.acordo_id, 'criar acordo: dívida vira acordo com snapshot valor_divida=400');
    await vaiInoInad(p1);
    await p1.waitForTimeout(200);
    const E5 = await estadoIno(p1);
    const cA5 = q(E5.rows, 'Cliente A');
    ok(num(cA5['Dívida inicial']) === 600 && num(cA5['Já pagou']) === 200 && num(cA5['Falta']) === 400, 'linha de acordo criado: inicial 600, já pagou 200, falta 400');
    ok(invariante(E5).ok, 'linha de acordo criado: Dívida inicial = Já pagou + Falta');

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
    const temRec = await p1.evaluate(() => {
      var row = [].slice.call(document.querySelectorAll('.card')).filter(function (c) { var h = c.querySelector('h3'); return h && h.textContent.trim() === 'Dívidas'; })[0];
      var b = document.querySelector('[data-act="inadRecAbre"][data-v="d2"]');
      return !!b && !!row;
    });
    ok(temRec, 'acordo: dívida em acordo mostra o botão Cliente me pagou');
    await p1.evaluate(() => {
      window.confirm = function () { return true; };
      var b = document.querySelector('[data-act="inadRecAbre"][data-v="d2"]');
      if (b) b.click();
    });
    await p1.waitForSelector('#inad-rec-val', { timeout: 5000 });
    await p1.evaluate(() => {
      document.getElementById('inad-rec-val').value = '300';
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
    ok(recD2.status === 'recuperada' && recD2.recVal === 300, 'recuperação: dívida em acordo vira recuperada com valor pago 300');
    ok(recD2.parVal === 120, 'recuperação: cria parcela de recuperação com 40% do valor pago (R$ 120,00)');

    await vaiInoInad(p1);
    await p1.waitForTimeout(250);
    const E6 = await estadoIno(p1);
    const rB6 = acha(E6.rows, 'Cliente B');
    const cB6 = q(E6.rows, 'Cliente B');
    ok(!!rB6 && rB6.pill === 'Recuperada' && num(cB6['Dívida inicial']) === 350 && num(cB6['Já pagou']) === 350 && num(cB6['Falta']) === 0,
      'linha recuperada: falta 0, já pagou 350 (300 recuperação + 50 antes do acordo, sem contar duas vezes) [' + (rB6 ? rB6.text : 'sem linha') + ']');
    ok(invariante(E6).ok && Math.abs(num(E6.totCells['Dívida inicial']) - 1200) < 0.005 && Math.abs(num(E6.totCells['Já pagou']) - 550) < 0.005 && Math.abs(num(E6.totCells['Falta']) - 650) < 0.005,
      'total final: Dívida inicial 1.200 = Já pagou 550 + Falta 650 (em toda linha e no total) [' + invariante(E6).msg + ']');
    await p1.evaluate(() => { var b = document.querySelector('[data-act="inadPagVer"][data-v="d2"]'); if (b) b.click(); });
    await p1.waitForTimeout(200);
    const E6det = await estadoIno(p1);
    ok(E6det.det === 1 && /Recuperação/.test(E6det.detText) && /15\/10\/2024/.test(E6det.detText) && E6det.detArqs.indexOf('comprovantes/pB0.pdf') >= 0,
      'recuperada: histórico mostra recuperação + Pix de 15/10/2024 com comprovante [' + E6det.detText + ']');
    ok(/540,00/.test(E6.cards['Total a pagar (60%)'] || '') && /0,00/.test(E6.cards['Já pago à Inove'] || '') && /540,00/.test(E6.cards['Falta pagar à Inove'] || '') && /0,00/.test(E6.cards['Recuperações pagas'] || ''),
      'cards Acordo com a Inove seguem cálculo de hoje (total 540 = acordos 300 + 240) [' + JSON.stringify(E6.cards) + ']');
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
      var a = document.querySelectorAll('[data-act="inadRecAbre"],[data-act="inadRecupera"],[data-act="inadMover"],[data-act="inadPagVer"]').length;
      var txt = document.body.innerText;
      S.tab.prot = 'inove'; INO.sub = 'inad'; INO.hist = null; render();
      var b = document.querySelectorAll('[data-act="inadRecAbre"],[data-act="inadRecupera"],[data-act="inadMover"],[data-act="inadPagVer"]').length;
      txt += document.body.innerText;
      return { a: a, b: b, txt: txt };
    });
    ok(comumRec.a === 0 && comumRec.b === 0 && !/Cliente me pagou|Inadimplência|Inadimplentes|Pagando/.test(comumRec.txt), 'comum: não vê botões nem conteúdo da inadimplência');
  } catch (e) { R.push('FALHOU comum: ' + e.message); falhas++; }
  await c2.close();

  /* ===== prints (dados inventados) ===== */
  try {
    const cv = await b.newContext({ viewport: { width: 1366, height: 900 } });
    const pv = await cv.newPage();
    pv.on('pageerror', e => errs.push('visual pageerror: ' + e.message));
    pv.on('console', m => { if (m.type() === 'error') errs.push('visual console: ' + m.text()); });
    await abre(pv, 'uv', true, dbVisual('uv'));
    await vaiInoInad(pv);
    await esperaInad(pv);
    await pv.waitForTimeout(300);
    const Ev = await estadoIno(pv);
    ok(Ev.rows.some(r => r.pill === 'Pagando') && Ev.rows.some(r => r.pill === 'Paga') && Ev.rows.some(r => r.pill === 'Em acordo') && Ev.rows.some(r => r.pill === 'Recuperada'),
      'visual: linhas Pagando, Paga, Em acordo e Recuperada [' + Ev.rows.map(r => r.pill).join(', ') + ']');
    ok(/2\.640,00/.test(Ev.cards['Dívida inicial'] || '') && /1\.040,00/.test(Ev.cards['Já pagaram'] || '') && /1\.600,00/.test(Ev.cards['Falta receber'] || ''),
      'visual: cards Clientes (prt) [' + JSON.stringify(Ev.cards) + ']');
    await pv.screenshot({ path: path.join(saida, 'inad-pagou-pc.png'), fullPage: true });
    await cv.close();

    const cm = await b.newContext({ viewport: { width: 390, height: 844 } });
    const pm = await cm.newPage();
    pm.on('pageerror', e => errs.push('celular pageerror: ' + e.message));
    pm.on('console', m => { if (m.type() === 'error') errs.push('celular console: ' + m.text()); });
    await abre(pm, 'um', true, dbVisual('um'));
    await vaiInoInad(pm);
    await esperaInad(pm);
    await pm.waitForTimeout(300);
    const mob = await pm.evaluate(() => {
      var tab = document.querySelector('.ino-inad-tab');
      if (!tab) return { ok: false, motivo: 'sem tabela' };
      var clips = [];
      [].slice.call(tab.querySelectorAll('.ino-inad-tr')).forEach(function (tr) {
        if (tr.classList.contains('ino-inad-det')) return;
        [].slice.call(tr.children).forEach(function (c) {
          if (c.scrollWidth > c.clientWidth + 1) clips.push((c.innerText || '').slice(0, 30));
        });
      });
      var txt = document.body.innerText;
      return { ok: tab.scrollWidth <= tab.clientWidth + 1 && clips.length === 0, clips: clips, tabW: tab.scrollWidth, cliW: tab.clientWidth, temValores: /R\$ 900,00/.test(txt) && /R\$ 600,00/.test(txt) && /R\$ 500,00/.test(txt) && /R\$ 0,00/.test(txt) };
    });
    ok(mob.ok && mob.temValores, 'celular 390px: tabela não corta valores [' + JSON.stringify(mob) + ']');
    await pm.screenshot({ path: path.join(saida, 'inad-pagou-cel.png'), fullPage: true });
    await cm.close();
  } catch (e) { R.push('FALHOU visual: ' + e.message); falhas++; }

  ok(errs.length === 0, 'zero pageerror/console.error' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/inad-pagou-pc.png e inad-pagou-cel.png');
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
