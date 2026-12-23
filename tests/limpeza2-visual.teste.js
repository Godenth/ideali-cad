// Limpeza visual rodada 2 (sÃ³ tela, banco falso, sem tocar na produÃ§Ã£o).
// Uso: node tests/limpeza2-visual.teste.js  (precisa de python -m http.server <PORT> na raiz)
// VariÃ¡veis: STAGE=antes|depois, PORT (padrÃ£o 8765), CHECK=1 forÃ§a as conferÃªncias (padrÃ£o: sÃ³ em depois)
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const fs = require('fs');
const path = require('path');

const URL = 'http://127.0.0.1:' + (process.env.PORT || '8765') + '/app/';
const STAGE = process.env.STAGE || 'depois';
const CHECK = process.env.CHECK ? process.env.CHECK === '1' : STAGE === 'depois';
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
const hojeLocal = () => dia(new Date());
const menos = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return dia(d); };
const mais = n => { const d = new Date(hoje); d.setDate(d.getDate() + n); return dia(d); };

const db = () => ({
  perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok' } }],
  assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
  clientes: [{ id: 'c1', nome: 'Dra. Zaia', telefone: '', tipo: 'dentista', deleted_at: null }],
  tipos_trabalho: [
    { id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 100, ativo: true, deleted_at: null },
    { id: 't2', nome: 'Coroa sobre implante', forma: 'elemento', valor_padrao: 150, ativo: true, deleted_at: null }
  ],
  precos_cliente: [],
  pedidos: [
    rowPedido({ numero: 201, cliente_id: 'c1', paciente: 'Ana Lima', elementos: [11], tipo_trabalho_id: 't1', valor: 100, status: 'entrada', recebido_em: menos(3), prazo: mais(2), urgente: true, itens: [{ d: 11, t: 't1' }] }),
    rowPedido({ numero: 202, cliente_id: 'c1', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 120, status: 'aprovacao', recebido_em: menos(5), aprovacao_desde: menos(2), urgente: false, itens: [{ d: 12, t: 't1' }] })
  ]
});

async function abre(p, admin) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: db(), rpc: admin ? { sou_admin: true } : {} });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'pedidos'; render(); agendaSync = function () {}; save = function () {}; try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(2500);
}

const TEXTO_PRINT = 'Boa tarde! Segue caso da paciente Paciente Exemplo 52, coroa sobre implante no 36, Neodent cone morse, cor A2, pra sexta.';

// fecha overlays do ambiente de teste (novidades da versÃ£o, sheet Ã³rfÃ£o)
async function limpa(p) {
  await p.evaluate(() => { try { dicasVistas()[UPD.id] = 1; } catch (e) { } try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(120);
}

async function fluxos(p, rot) {
  if (!CHECK) return;
  // abre o menu do botÃ£o novo
  await p.evaluate(() => { A.ddOpen({ k: 'np' }); });
  await p.waitForTimeout(150);
  const menu = await p.evaluate(() => { var w = document.querySelector('[data-a="ddOpen"][data-k="np"]'); var m = w ? w.parentNode.querySelector('.dd-menu') : null; return m ? m.textContent : ''; });
  ok(/Manual/.test(menu) && /Pelo print/.test(menu), rot + ': menu do + Novo pedido tem Manual e Pelo print');

  // 1) fluxo manual
  await p.evaluate(() => { A.npManual(); });
  await p.waitForTimeout(250);
  const temForm = await p.evaluate(() => !!document.querySelector('form[data-form="pedido"]'));
  ok(temForm, rot + ': Manual abre o formulÃ¡rio de pedido');
  const criou1 = await p.evaluate(() => {
    var f = document.querySelector('form[data-form="pedido"]'); if (!f) return false;
    f.dataset.modOk = '1';
    var cli = document.getElementById('pd-cli'); if (cli) cli.value = 'c1';
    document.getElementById('pd-pac').value = 'Fernanda Rocha';
    document.getElementById('pd-rec').value = (function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })(new Date());
    ui.pdItens = [{ d: 21, t: 't1' }]; ui.pdExtras = [];
    var antes = S.pedidos.length;
    f.requestSubmit();
    return S.pedidos.length === antes + 1;
  });
  ok(criou1, rot + ': pedido manual criado pelo botÃ£o novo');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });

  // 2) fluxo pelo print (texto da conversa)
  await p.evaluate(() => { A.ddOpen({ k: 'np' }); });
  await p.waitForTimeout(150);
  await p.evaluate(() => { A.npPrint(); });
  await p.waitForTimeout(250);
  const sheet = await p.evaluate(() => ({ file: !!document.getElementById('pp-file'), txt: !!document.getElementById('pp-txt') }));
  ok(sheet.file && sheet.txt, rot + ': Pelo print abre a tela do print (colar imagem ou texto)');
  const r2 = await p.evaluate((tx) => {
    var t = document.getElementById('pp-txt'); t.value = tx;
    var antes = S.pedidos.length;
    return { antes: antes, st: (ui.ppImp || {}).st || 'nada' };
  }, TEXTO_PRINT);
  await p.evaluate(() => { A.ppTexto(); });
  await p.waitForTimeout(600);
  // 1 caso → vai direto ao form preenchido pela Ana; vários → lista com "Criar este pedido"
  const st2 = await p.evaluate(() => ({ st: (ui.ppImp || {}).st || 'nada', casos: ((ui.ppImp || {}).M || {}).casos ? ui.ppImp.M.casos.length : 0, form: !!document.querySelector('form[data-form="pedido"]') }));
  ok(st2.form || (st2.st === 'lista' && st2.casos >= 1), rot + ': a Ana leu o texto e montou o pedido (st=' + st2.st + ', casos=' + st2.casos + ', form=' + st2.form + ')');
  if (st2.st === 'lista') {
    await p.evaluate(() => { var b = document.querySelector('[data-a="ppCaso"]'); if (b) b.click(); });
    await p.waitForTimeout(300);
  }
  const criou2 = await p.evaluate(() => {
    var f = document.querySelector('form[data-form="pedido"]'); if (!f) return 'sem form';
    f.dataset.modOk = '1';
    var cli = document.getElementById('pd-cli'); if (cli && !cli.value) cli.value = 'c1';
    var pac = document.getElementById('pd-pac'); if (pac && !pac.value) pac.value = 'Paciente Exemplo 52';
    var rec = document.getElementById('pd-rec'); if (rec && !rec.value) rec.value = (function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); })(new Date());
    if (!ui.pdItens || !ui.pdItens.length) ui.pdItens = [{ d: 36, t: 't2' }];
    ui.pdExtras = ui.pdExtras || [];
    var antes = S.pedidos.length;
    f.requestSubmit();
    return S.pedidos.length === antes + 1;
  });
  ok(criou2 === true, rot + ': pedido criado pelo fluxo do print');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
}

async function confere(p, rotulo) {
  const v = await p.evaluate(() => {
    var el = s => document.querySelector(s);
    function vis(e) { return !!e && e.offsetParent !== null; }
    var b = el('#busca');
    return {
      valTopo: vis(el('.top .val-chip')) || !!el('.top .val-chip'),
      valTxt: vis(el('.top [data-a="valuation"]')),
      som: !!el('.top .som-bt'),
      npTopo: !!el('.top [data-a="novoPedido"]'),
      buscaTopo: !!el('#busca-top'),
      busca: b ? vis(b) : false,
      ppAbre: !!el('[data-a="ppAbre"]'),
      relProd: !!el('[data-a="relProd"]'),
      atrasados: (document.body.innerText || '').indexOf('Atrasados ') >= 0,
      aReceber: (document.body.innerText || '').indexOf('A receber') >= 0,
      npBt: !!el('[data-a="ddOpen"][data-k="np"]'),
      npVis: vis(el('[data-a="ddOpen"][data-k="np"]')),
      fab: !!el('.rd-fab'),
      dockFab: ((document.getElementById('rd-dock') || {}).innerHTML || '').indexOf('rd-fab') >= 0,
      inove: (document.body.innerText || '').indexOf('Inove') >= 0,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 2
    };
  });
  if (!CHECK) return v;
  ok(!v.valTopo && !v.valTxt, rotulo + ': sem Valuation no topo');
  ok(!v.som, rotulo + ': sem botÃ£o do fone no topo');
  ok(!v.npTopo, rotulo + ': sem "+ Novo pedido" no topo');
  ok(!v.buscaTopo, rotulo + ': sem barra de busca no topo (Pedidos)');
  ok(v.busca, rotulo + ': busca na linha de filtros da ProduÃ§Ã£o (visÃ­vel)');
  ok(!v.ppAbre, rotulo + ': sem botÃ£o "Pedido pelo print" avulso');
  ok(!v.relProd, rotulo + ': sem botÃ£o "RelatÃ³rio PDF"');
  ok(!v.atrasados, rotulo + ': sem chip "Atrasados N"');
  ok(!v.aReceber, rotulo + ': sem botÃ£o "A receber"');
  ok(v.npBt && v.npVis, rotulo + ': botÃ£o "+ Novo pedido" na linha de filtros');
  ok(!v.fab && !v.dockFab, rotulo + ': sem botÃ£o flutuante do chat');
  if (rotulo.indexOf('comum') >= 0) ok(!v.inove, rotulo + ': nada da Inove na tela');
  return v;
}

(async () => {
  const b = await chromium.launch();

  for (const admin of [false, true]) {
    const rot = admin ? 'master' : 'comum';

    // PC
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p, admin);
      await p.screenshot({ path: path.join(saida, 'l2-' + STAGE + '-pc-' + rot + '.png'), fullPage: true });
      const v = await confere(p, 'pc-' + rot);
      // Valuation no menu do avatar (sÃ³ faz sentido no PC, onde o menu existe)
      if (CHECK) {
        await limpa(p);
        await p.evaluate(() => { A.ddOpen({ k: 'conta' }); });
        await p.waitForTimeout(200);
        const m = await p.evaluate(() => { var e = document.querySelector('.dd.conta .dd-menu [data-a="valuation"]'); return { tem: !!e, vis: e && e.offsetParent !== null }; });
        if (admin) ok(m.tem && m.vis, 'pc-master: Valuation no menu do avatar (visÃ­vel)');
        else ok(!m.tem, 'pc-comum: sem Valuation no menu do avatar');
        await p.screenshot({ path: path.join(saida, 'l2-' + STAGE + '-pc-' + rot + '-menuconta.png'), fullPage: false });
        await p.evaluate(() => { ui.ddOpen = null; render(); });
      }
      await fluxos(p, 'pc-' + rot);
      await ctx.close();
    } catch (e) { R.push('FALHOU pc-' + rot + ': ' + e.message); falhas++; await ctx.close().catch(() => { }); }

    // Celular
    const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const c = await ctx2.newPage();
    c.on('pageerror', e => errs.push(e.message));
    try {
      await abre(c, admin);
      await c.screenshot({ path: path.join(saida, 'l2-' + STAGE + '-cel-' + rot + '.png'), fullPage: true });
      const v = await confere(c, 'cel-' + rot);
      ok(!v.overflowX, 'cel-' + rot + ': sem overflow horizontal no celular');
      await ctx2.close();
    } catch (e) { R.push('FALHOU cel-' + rot + ': ' + e.message); falhas++; await ctx2.close().catch(() => { }); }
  }

  ok(errs.length === 0, 'nenhum erro de JS na pÃ¡gina' + (errs.length ? ' â†’ ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log('[' + STAGE + ']');
  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam Â· PNGs em tests/saida/l2-' + STAGE + '-*.png');
  await b.close();
  process.exit(CHECK && falhas ? 1 : 0);
})();
