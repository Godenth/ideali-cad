// Painel do cliente (rodada 4, só tela, banco falso, sem tocar na produção).
// Uso: node tests/painel-cliente.teste.js  (precisa de python -m http.server <PORT> na raiz)
// Variáveis: STAGE=antes|depois, PORT (padrão 8765), CHECK=1 força as conferências (padrão: só em depois)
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
const menos = n => { const d = new Date(hoje); d.setDate(d.getDate() - n); return dia(d); };
const mais = n => { const d = new Date(hoje); d.setDate(d.getDate() + n); return dia(d); };

const db = () => {
  const p203 = rowPedido({ numero: 203, cliente_id: 'c1', paciente: 'Elza Reis', elementos: [15], tipo_trabalho_id: 't1', valor: 200, status: 'finalizado', recebido_em: menos(5), enviado_em: menos(3), pago_em: menos(2), urgente: false, itens: [{ d: 15, t: 't1' }] });
  return {
    perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok' } }],
    assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
    clientes: [
      { id: 'c1', nome: 'Dra. Marina Alves', telefone: '11988887777', tipo: 'dentista', uf: 'SP', deleted_at: null },
      { id: 'c2', nome: 'Lab Prótese Sul', telefone: '11966665555', tipo: 'laboratorio', deleted_at: null }
    ],
    tipos_trabalho: [
      { id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 100, ativo: true, deleted_at: null },
      { id: 't2', nome: 'Faceta', forma: 'elemento', valor_padrao: 150, ativo: true, deleted_at: null }
    ],
    precos_cliente: [{ id: 'pc1', cliente_id: 'c1', tipo_trabalho_id: 't1', valor: 110, deleted_at: null }],
    pedidos: [
      rowPedido({ numero: 201, cliente_id: 'c1', paciente: 'Ana Lima', elementos: [11], tipo_trabalho_id: 't1', valor: 100, status: 'entrada', recebido_em: dia(hoje), prazo: mais(2), urgente: true, itens: [{ d: 11, t: 't1' }] }),
      rowPedido({ numero: 202, cliente_id: 'c1', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 120, status: 'finalizado', recebido_em: menos(5), enviado_em: menos(2), urgente: false, itens: [{ d: 12, t: 't1' }] }),
      p203
    ],
    pagamentos: [{ id: 'g1', cliente_id: 'c1', valor: 200, data: menos(2), forma: 'pix', observacoes: '', pedidos: [p203.id], comprovante: null, deleted_at: null }]
  };
};

async function abre(p, admin) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: db(), rpc: admin ? { sou_admin: true } : {} });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'clientes'; ui.sub = 'c1'; render(); agendaSync = function () {}; save = function () {}; try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(2200);
}

async function confere(p, rot, largura) {
  const v = await p.evaluate(() => {
    function vis(e) { return !!e && e.offsetParent !== null; }
    var kpis = [].slice.call(document.querySelectorAll('.dash .kpi')).map(function (k) { return ((k.querySelector('.lbl') || {}).innerText || '').trim().toUpperCase() + '=' + ((k.querySelector('.v') || {}).innerText || '').trim() + ' | foot: ' + ((k.querySelector('.foot') || {}).innerText || '').trim(); });
    var abas = [].slice.call(document.querySelectorAll('.cli-abas button')).map(function (b) { return (b.innerText || '').trim().toLowerCase(); });
    var meta = document.querySelector('.main .between .row .row .muted.small');
    var cabTxt = meta ? meta.innerText : '';
    var body = document.body.innerText || '';
    return {
      nome: vis(document.querySelector('.main h1')) && (document.querySelector('.main h1') || {}).innerText === 'Dra. Marina Alves',
      meta: /cl\u00ednica/i.test(cabTxt) && /SP/.test(cabTxt) && /\(11\) 98888-7777/.test(cabTxt),
      wa: vis(document.querySelector('[data-a="cliWa"]')),
      cobrar: vis(document.querySelector('[data-a="pix"]')),
      extrato: vis(document.querySelector('[data-a="extrato"]')),
      mais: vis(document.querySelector('[data-a="ddOpen"][data-k="climenu"]')),
      kpis,
      abas,
      temPer: !!document.querySelector('[data-a="ddOpen"][data-k="per"]'),
      filtros: [].slice.call(document.querySelectorAll('[data-a="cliPedF"]')).map(function (b) { return b.innerText.trim(); }),
      inove: body.indexOf('Inove') >= 0,
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 2
    };
  });
  if (!CHECK) return v;
  ok(v.nome, rot + ': nome do cliente no cabeçalho');
  ok(v.meta, rot + ': tipo · UF · telefone no cabeçalho');
  ok(v.wa, rot + ': botão WhatsApp no cabeçalho');
  ok(v.cobrar && v.extrato, rot + ': Cobrar por Pix e Extrato no cabeçalho');
  ok(v.mais, rot + ': botão ⋯ no cabeçalho');
  var kmap = {}; v.kpis.forEach(function (x) { var i = x.indexOf('='); var lbl = x.slice(0, i).split('|')[0].trim(); kmap[lbl] = x.slice(i + 1).split('| foot: ')[0].trim().replace(/\u00a0/g, ' '); kmap[lbl + '.foot'] = (x.split('foot: ')[1] || '').trim(); });
  if (largura === 1920) ok(v.kpis.length === 4, rot + ': 4 cartões no topo (achou ' + v.kpis.length + ': ' + v.kpis.join(' | ') + ')');
  ok(/R\$ 120,00/.test(kmap['A RECEBER'] || ''), rot + ': cartão A receber = 120 (mostrou "' + kmap['A RECEBER'] + '")');
  ok(/R\$ 420,00/.test(kmap['ESTE MÊS'] || ''), rot + ': cartão Este mês = 420 (mostrou "' + kmap['ESTE MÊS'] + '")');
  ok(/R\$ 200,00/.test(kmap['PAGO NO ANO'] || ''), rot + ': cartão Pago no ano = 200 (mostrou "' + kmap['PAGO NO ANO'] + '")');
  ok(/^3$/.test(kmap['PEDIDOS NO MÊS'] || ''), rot + ': cartão Pedidos no mês = 3 (mostrou "' + kmap['PEDIDOS NO MÊS'] + '")');
  ok(/último pedido/.test(kmap['PEDIDOS NO MÊS.foot'] || ''), rot + ': cartão Pedidos mostra o último pedido (foot "' + kmap['PEDIDOS NO MÊS.foot'] + '")');
  ok(JSON.stringify(v.abas) === JSON.stringify(['pedidos', 'pagamentos', 'tabela de preços', 'link']), rot + ': 4 abas (Pedidos/Pagamentos/Tabela/Link)');
  ok(JSON.stringify(v.filtros) === JSON.stringify(['Todos', 'Em aberto', 'Pagos']), rot + ': filtro rápido Todos/Em aberto/Pagos');
  ok(v.temPer, rot + ': Período na linha dos filtros');
  ok(!v.inove, rot + ': nada da Inove');
  ok(v.overflowX === false, rot + ': sem overflow horizontal');
  return v;
}

async function fluxos(p, rot) {
  if (!CHECK) return;
  // menu ⋯ com Editar / Juntar duplicado / Excluir (vermelho)
  await p.evaluate(() => { A.ddOpen({ k: 'climenu' }); });
  await p.waitForTimeout(150);
  const menu = await p.evaluate(() => {
    var m = document.querySelector('[data-a="ddOpen"][data-k="climenu"]').parentNode.querySelector('.dd-menu');
    var ex = m.querySelector('[data-a="delCliente"]');
    return { txt: m.innerText.replace(/\s+/g, ' '), vermelho: ex ? getComputedStyle(ex).color : '' };
  });
  ok(/Editar/.test(menu.txt) && /Juntar duplicado/.test(menu.txt) && /Excluir/.test(menu.txt), rot + ': menu ⋯ tem Editar, Juntar duplicado e Excluir');
  ok(menu.vermelho.indexOf('220') >= 0 || /rgb\(2\d\d, /.test(menu.vermelho), rot + ': Excluir em vermelho (cor ' + menu.vermelho + ')');
  await p.evaluate(() => { ui.ddOpen = null; render(); });

  // clicar num pedido abre o pedido
  const abriu = await p.evaluate(() => { var b = [].slice.call(document.querySelectorAll('[data-a="verPedido"]')).filter(function (x) { return x.offsetParent !== null; })[0]; if (!b) return false; b.click(); return !!document.querySelector('.sheet'); });
  ok(abriu, rot + ': clicar no pedido abre o pedido');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } render(); });

  // filtros: Em aberto (não pagos) = 2; Pagos = 1
  await p.evaluate(() => { A.cliPedF({ v: 'aberto' }); });
  await p.waitForTimeout(150);
  const nAb = await p.evaluate(() => document.querySelectorAll('.card .list [data-a="verPedido"]').length);
  ok(nAb === 2, rot + ': filtro "Em aberto" mostra 2 não pagos (mostrou ' + nAb + ')');
  await p.evaluate(() => { A.cliPedF({ v: 'pago' }); });
  await p.waitForTimeout(150);
  const nPg = await p.evaluate(() => document.querySelectorAll('.card .list [data-a="verPedido"]').length);
  ok(nPg === 1, rot + ': filtro "Pagos" mostra 1 pago (mostrou ' + nPg + ')');
  await p.evaluate(() => { A.cliPedF({ v: 'todos' }); render(); });
  await p.waitForTimeout(150);
}

(async () => {
  const b = await chromium.launch();

  for (const larg of [1920, 1366]) {
    const ctx = await b.newContext({ viewport: { width: larg, height: 950 } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p, false);
      await p.screenshot({ path: path.join(saida, 'l4-' + STAGE + '-pc' + larg + '.png'), fullPage: true });
      await confere(p, 'pc' + larg, larg);
      if (CHECK) await fluxos(p, 'pc' + larg);
      await ctx.close();
    } catch (e) { R.push('FALHOU pc' + larg + ': ' + e.message); falhas++; await ctx.close().catch(() => { }); }
  }

  // Celular
  const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const p2 = await ctx2.newPage();
  p2.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p2, false);
    await p2.screenshot({ path: path.join(saida, 'l4-' + STAGE + '-cel.png'), fullPage: true });
    const v = await p2.evaluate(() => {
      var hero = document.querySelector('.main .between');
      var abas = document.querySelector('.cli-abas');
      return { heroOk: hero ? hero.offsetHeight < 260 : false, abas: !!abas, ovX: document.documentElement.scrollWidth > window.innerWidth + 2 };
    });
    if (CHECK) {
      ok(v.heroOk, 'cel: cabeçalho e cartões quebram em 2 linhas (altura ok)');
      ok(v.abas, 'cel: abas presentes e roláveis na horizontal');
      ok(v.ovX === false, 'cel: sem overflow horizontal');
    }
    await ctx2.close();
  } catch (e) { R.push('FALHOU cel: ' + e.message); falhas++; await ctx2.close().catch(() => { }); }

  // consistência com o Financeiro (mesma fonte de cálculo)
  if (CHECK) {
    const ctx3 = await b.newContext({ viewport: { width: 1366, height: 900 } });
    const p3 = await ctx3.newPage();
    p3.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p3, false);
      const fin = await p3.evaluate(() => { ui.tab = 'financeiro'; render(); var d = devedores().filter(function (x) { return x.c.id === 'c1'; })[0]; return { dev: d ? d.v : 0, pag: alive(S.pagamentos).filter(function (g) { return g.clienteId === 'c1'; }).reduce(function (s, g) { return s + (+g.valor || 0); }, 0) }; });
      const cli = await p3.evaluate(() => { ui.tab = 'clientes'; ui.sub = 'c1'; render(); var k = [].slice.call(document.querySelectorAll('.dash .kpi')); function g(l) { var e = k.filter(function (x) { return ((x.querySelector('.lbl') || {}).innerText || '').toUpperCase() === l; })[0]; return e ? ((e.querySelector('.v') || {}).innerText || '') : ''; } return { ab: g('A RECEBER'), ano: g('PAGO NO ANO') }; });
      ok(fin.dev === 120 && /R\$ 120,00/.test(cli.ab.replace(/ /g,' ')), 'consistência: A receber do painel = Quem está devendo do Financeiro (120)');
      ok(fin.pag === 200 && /R\$ 200,00/.test(cli.ano.replace(/ /g,' ')), 'consistência: Pago no ano do painel = pagamentos do cliente (200)');
      await ctx3.close();
    } catch (e) { R.push('FALHOU consistência: ' + e.message); falhas++; await ctx3.close().catch(() => { }); }
  }

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log('[' + STAGE + ']');
  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/l4-' + STAGE + '-*.png');
  await b.close();
  process.exit(CHECK && falhas ? 1 : 0);
})();
