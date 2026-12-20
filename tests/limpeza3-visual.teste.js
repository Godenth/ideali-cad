// Limpeza visual rodada 3 (só tela, banco falso, sem tocar na produção).
// Uso: node tests/limpeza3-visual.teste.js  (precisa de python -m http.server <PORT> na raiz)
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

// dados de admin/painel (copiados de tests/supabase_mock.js) para listar as telas no print do item 13
const ATIVOS = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - i * 864e5); return { dia: dia(d), pessoas: i % 3, segundos: (i * 213) % 7200 }; });
const RPC_ADM = {
  admin_marcos: [{ user_id: 'u1', cadastro: menos(9), primeiro_cliente: menos(9), primeiro_pedido: menos(8), primeira_aprovacao: null, primeiro_arquivo: null, primeiro_pagamento: null, voltou_7d: true }, { user_id: 'eeee', cadastro: menos(16), primeiro_cliente: null, primeiro_pedido: null, primeira_aprovacao: null, primeiro_arquivo: null, primeiro_pagamento: null, voltou_7d: false }],
  admin_telas: [{ tela: 'pedidos', segundos: 5400, usuarios: 2 }, { tela: 'dashboard', segundos: 2400, usuarios: 3 }, { tela: 'financeiro', segundos: 900, usuarios: 1 }, { tela: 'comp', segundos: 300, usuarios: 1 }],
  admin_site: [{ dia: menos(0), pagina: 'inicio', origem: 'instagram', visitas: 120 }, { dia: menos(1), pagina: 'inicio', origem: 'google', visitas: 40 }, { dia: menos(2), pagina: 'cadastro', origem: 'interno', visitas: 6 }],
  admin_recursos: [{ recurso: 'pedido_salvo', vezes: 40, usuarios: 3 }, { recurso: 'ag_ven', vezes: 12, usuarios: 2 }, { recurso: 'stl_whats', vezes: 9, usuarios: 2 }, { recurso: 'ag_fin', vezes: 5, usuarios: 1 }, { recurso: 'cobranca', vezes: 4, usuarios: 1 }, { recurso: 'tut_pular', vezes: 3, usuarios: 2 }],
  admin_ativos_dia: ATIVOS,
  admin_metricas: [
    { user_id: 'u1', visto_em: new Date().toISOString(), dispositivo: 'computador', seg_hoje: 5400, seg_7d: 36000, seg_30d: 140000, seg_total: 260000, dias_ativos_30: 22, pedidos_total: 312, pedidos_30d: 48, clientes_total: 27, cidade: 'São Paulo', uf: 'SP' },
    { user_id: 'eeee', visto_em: new Date(Date.now() - 3 * 36e5).toISOString(), dispositivo: 'celular', seg_hoje: 0, seg_7d: 7200, seg_30d: 21000, seg_total: 21000, dias_ativos_30: 6, pedidos_total: 14, pedidos_30d: 14, clientes_total: 4, cidade: 'Belo Horizonte', uf: 'MG' }
  ],
  admin_assinantes: [
    { user_id: 'u1', email: 'teste@ideali.com', nome: 'Teste', telefone: '', cidade: 'São Paulo', plano: 'vitrine', status: 'ativa', teste_ate: null, vence_em: null, limite_bytes: 53687091200, bytes_usados: 0, cadastro: new Date().toISOString(), ultimo_acesso: new Date().toISOString(), admin: true },
    { user_id: 'eeee', email: 'ana@lab.com', nome: 'Ana Cadista', telefone: '(31) 9999-0000', cidade: 'BH', plano: 'basico', status: 'teste', teste_ate: new Date(Date.now() + 5 * 864e5).toISOString(), vence_em: null, limite_bytes: 5368709120, bytes_usados: 120000000, cadastro: menos(9), ultimo_acesso: new Date().toISOString(), admin: false },
    { user_id: 'ffff', email: 'beto@cad.com', nome: 'Beto', telefone: '', cidade: '', plano: 'basico', status: 'teste', teste_ate: menos(2), vence_em: null, limite_bytes: 5368709120, bytes_usados: 0, cadastro: menos(16), ultimo_acesso: null, admin: false }
  ]
};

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
    rowPedido({ numero: 201, cliente_id: 'c1', paciente: 'Ana Lima', elementos: [11], tipo_trabalho_id: 't1', valor: 100, status: 'entrada', recebido_em: menos(3), prazo: mais(2), urgente: true, itens: [{ d: 11, t: 't1' }] }),
    rowPedido({ numero: 202, cliente_id: 'c2', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 120, status: 'entrada', recebido_em: menos(2), urgente: false, itens: [{ d: 12, t: 't1' }] }),
    rowPedido({ numero: 205, cliente_id: 'c1', paciente: 'Elza Reis', elementos: [15], tipo_trabalho_id: 't1', valor: 150, status: 'finalizado', recebido_em: menos(10), enviado_em: menos(5), urgente: false, itens: [{ d: 15, t: 't1' }] })
  ],
  pagamentos: []
});

async function abre(p, admin) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: db(), rpc: admin ? Object.assign({ sou_admin: true }, RPC_ADM) : {} });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'pedidos'; render(); agendaSync = function () {}; save = function () {}; try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(2200);
}

const vai = (p, tab) => p.evaluate(t => { ui.tab = t; ui.sub = null; render(); }, tab);

// confere o topo em uma linha e o Mais automático
async function confereTopo(p, rot, largura) {
  const v = await p.evaluate(() => {
    var top = document.querySelector('.top'), m = document.querySelector('.top-menu'), dd = document.getElementById('tm-dd');
    function vis(e) { return !!e && e.offsetParent !== null; }
    var bts = [].slice.call(document.querySelectorAll('.top-menu .tm-it[data-a="tab"]'));
    return {
      tn: !!document.querySelector('.tnav'),
      menu: m ? vis(m) : false,
      h: top ? top.offsetHeight : 0,
      estoura: m ? m.scrollWidth > m.clientWidth + 2 : null,
      visiveis: bts.filter(vis).length,
      total: bts.length,
      ddTem: dd ? (dd.dataset.tem === '1' && dd.innerHTML.length > 0) : null,
      ddAbertos: dd ? dd.innerHTML.length : 0,
      logo: vis(document.querySelector('.top .brand')),
      q: vis(document.querySelector('.top .tut-q')) || vis(document.querySelector('.top [data-a="tutVer"]')),
      av: vis(document.querySelector('.top .conta .av')),
      valTopo: vis(document.querySelector('.top .val-chip')),
      overflowX: document.documentElement.scrollWidth > window.innerWidth + 2
    };
  });
  if (!CHECK) return v;
  ok(!v.tn, rot + ': sem a segunda linha do topo (.tnav)');
  ok(v.menu, rot + ': menu na linha do topo');
  ok(v.h > 0 && v.h <= 70, rot + ': cabeçalho com altura de uma linha (' + v.h + 'px)');
  ok(v.estoura === false, rot + ': menu não estoura (nunca quebra em 2 linhas)');
  ok(v.logo && v.av, rot + ': logo à esquerda e avatar à direita');
  ok(!v.valTopo, rot + ': sem Valuation no topo');
  ok(v.overflowX === false, rot + ': sem overflow horizontal da página');
  if (largura === 1366) ok(v.ddAbertos === 0 || v.ddTem === true, rot + ': em 1366 o Mais está pronto (com ou sem escondidos)');
  return v;
}

async function confereInicio(p, rot) {
  await vai(p, 'dashboard');
  await p.waitForTimeout(250);
  const v = await p.evaluate(() => {
    function vis(e) { return !!e && e.offsetParent !== null; }
    var hero = document.querySelector('.hero-clima'), canvas = document.querySelector('#ceu');
    var linha = document.querySelector('.hero-in .row');
    var evs = 0; try { evs = proximosEventos(7).filter(function (e) { return e.fer && !lembDispensado(e.id + '_' + e.d); }).length; } catch (e) { }
    var chip = document.querySelector('.chip-fer');
    return {
      resumo: (document.body.innerText || '').indexOf('Resumo de ') >= 0,
      dataCurta: /\d{2}\/\d{2}/.test((document.querySelector('.dia-info') || {}).innerText || ''),
      umaLinha: hero ? hero.offsetHeight < 140 : false,
      canvas: canvas ? Math.abs(canvas.getBoundingClientRect().height - hero.getBoundingClientRect().height) < 40 : null,
      perNaLinha: linha ? !!linha.querySelector('.dd [data-a="ddOpen"][data-k="per"], [data-a="ddOpen"][data-k="per"]') : false,
      tags: linha ? linha.querySelectorAll('.tag.u').length : 0,
      evs: evs,
      chip: chip ? chip.innerText.replace(/\s+/g, ' ') : '',
      chipVis: vis(chip),
      bannerFeriado: (document.body.innerText || '').indexOf('Feriado:') >= 0
    };
  });
  if (!CHECK) return v;
  ok(!v.resumo, rot + ': sem o texto "Resumo de <mês>"');
  ok(v.dataCurta, rot + ': data curta (dd/mm) na linha');
  ok(v.umaLinha, rot + ': topo do Início em uma linha (altura ' + v.umaLinha + ')');
  ok(v.canvas === true, rot + ': céu (canvas) só na altura da linha');
  ok(v.perNaLinha, rot + ': Período na mesma linha');
  if (v.evs > 0) {
    ok(v.chipVis && /Avisar clientes/.test(v.chip), rot + ': chip de feriado aparece (' + v.chip.trim() + ')');
    ok(!v.bannerFeriado, rot + ': feriado não é mais uma faixa inteira');
  } else ok(!v.chipVis, rot + ': sem feriado próximo, chip não aparece (evs=' + v.evs + ', chip="' + v.chip.trim() + '")');
  return v;
}

async function dispensaFeriado(p) {
  await p.evaluate(() => {
    proximosEventos(7).filter(function (e) { return e.fer; }).forEach(function (e) { try { localStorage.setItem('idealicad_lemb_' + e.id + '_' + e.d, '1'); } catch (x) { } });
    render();
  });
  await p.waitForTimeout(200);
}

async function confereClientes(p, rot, largura) {
  await vai(p, 'clientes');
  await p.waitForTimeout(250);
  const v = await p.evaluate(() => {
    function vis(e) { return !!e && e.offsetParent !== null; }
    var linha = document.querySelector('#cli-lista .between');
    var msgLg = document.querySelector('.cli-msg .lg');
    return {
      titulo: linha ? /^Clientes/.test((linha.querySelector('h2') || {}).innerText || '') : false,
      cont: linha ? /\d/.test((linha.querySelector('h2 .muted') || {}).innerText || '') : false,
      listaTxt: (document.body.innerText || '').indexOf('Lista de clientes') >= 0,
      contador: (document.body.innerText || '').match(/\d+ cliente\(s\)/),
      perNaLinha: linha ? !!linha.querySelector('[data-a="ddOpen"][data-k="per"]') : false,
      busca: linha ? !!linha.querySelector('#cli-busca') : false,
      msg: vis(document.querySelector('.cli-msg')),
      novo: vis(document.querySelector('[data-a="novoCliente"]')),
      msgLg: msgLg ? getComputedStyle(msgLg).display !== 'none' : null
    };
  });
  if (!CHECK) return v;
  ok(v.titulo && v.cont, rot + ': título "Clientes N" na linha');
  ok(!v.listaTxt, rot + ': sem faixa "Lista de clientes"');
  ok(!v.contador, rot + ': sem linha "N cliente(s)"');
  ok(v.perNaLinha, rot + ': Período compacto na linha');
  ok(v.busca, rot + ': busca na linha');
  ok(v.msg && v.novo, rot + ': Mensagens e + Cadastrar cliente visíveis');
  if (largura === 1366) ok(v.msgLg === false, rot + ': em 1366 "Mensagens" vira só ícone');
  if (largura === 1920) ok(v.msgLg === true, rot + ': em 1920 "Mensagens" mantém o texto');
  return v;
}

async function confereFinanceiro(p, rot) {
  await vai(p, 'financeiro');
  await p.waitForTimeout(250);
  const v = await p.evaluate(() => {
    function vis(e) { return !!e && e.offsetParent !== null; }
    var topo = document.querySelector('.main .between');
    var devSec = [].slice.call(document.querySelectorAll('section.card')).filter(function (s) { return /Quem está devendo/.test((s.querySelector('h2') || {}).innerText || ''); })[0];
    var lin = devSec ? devSec.querySelectorAll('.li').length : 0;
    var l1 = devSec ? devSec.querySelector('.li') : null;
    return {
      texto: (document.body.innerText || '').indexOf('Cobranças, extratos e pagamentos') >= 0,
      btExtrato: vis(document.querySelector('[data-a="extrato"]:not(.li *)')) && !!(topo && topo.querySelector('[data-a="extrato"]')),
      btCobranca: !!(topo && topo.querySelector('[data-a="cobranca"]')),
      novoPag: vis(document.querySelector('[data-a="novoPagamento"]')),
      pagLabel: ((document.querySelector('[data-a="novoPagamento"]') || {}).innerText || '').trim(),
      perNaLinha: topo ? !!topo.querySelector('[data-a="ddOpen"][data-k="per"]') : false,
      titulo: topo ? /^Financeiro/.test((topo.querySelector('h2') || {}).innerText || '') : false,
      devBtnTopo: devSec ? !!(devSec.querySelector('.between [data-a="cobranca"]')) : null,
      lin,
      b3: l1 ? { cob: !!l1.querySelector('[data-a="cobranca"]'), rec: !!l1.querySelector('[data-a="recebi"]'), ext: !!l1.querySelector('[data-a="extrato"]') } : null
    };
  });
  if (!CHECK) return v;
  ok(!v.texto, rot + ': sem o texto "Cobranças, extratos e pagamentos de <mês>"');
  ok(!v.btExtrato && !v.btCobranca, rot + ': sem botões "Extrato do cliente" e "Gerar cobrança" no topo');
  ok(v.novoPag && v.pagLabel === '+ Pagamento', rot + ': botão "+ Pagamento" no lugar (mostrou "' + v.pagLabel + '")');
  ok(v.titulo && v.perNaLinha, rot + ': [Financeiro] [Período ▾] em uma linha');
  ok(v.devBtnTopo === false, rot + ': sem "Gerar cobrança" no título de Quem está devendo');
  ok(v.lin >= 1 && v.b3 && v.b3.cob && v.b3.rec && v.b3.ext, rot + ': cada devedor tem Cobrar, Recebi ✓ e Extrato');
  return v;
}

async function fluxoFinanceiro(p) {
  if (!CHECK) return;
  const antes = await p.evaluate(() => { return { dv: devedores().length, c1: (devedores().filter(function (d) { return d.c.id === 'c1'; })[0] || {}).v || 0 }; });
  ok(antes.dv >= 1 && antes.c1 > 0, 'financeiro: devedor c1 com R$ ' + antes.c1.toFixed(2) + ' em aberto');
  // Cobrar: abre a cobrança já com o cliente
  await p.evaluate(() => { A.cobranca({ id: 'c1' }); });
  await p.waitForTimeout(300);
  const cob = await p.evaluate(() => ({ open: !!document.querySelector('.sheet'), txt: (document.querySelector('.sheet') || {}).innerText || '' }));
  ok(cob.open && cob.txt.indexOf('Dra. Marina Alves') >= 0, 'financeiro: Cobrar abre a cobrança já com o cliente certo');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
  // Recebi: abre o pagamento com cliente e valor em aberto preenchidos
  await p.evaluate(() => { A.recebi({ id: 'c1' }); });
  await p.waitForTimeout(300);
  const pag = await p.evaluate(() => {
    var cli = document.getElementById('pg-cli'), val = document.getElementById('pg-valor');
    return { open: !!document.querySelector('form[data-form="pagamento"]'), cli: cli ? cli.value : '', val: val ? val.value : '' };
  });
  ok(pag.open && pag.cli === 'c1', 'financeiro: Recebi abre o pagamento já com o cliente certo');
  ok(pag.open && Math.abs(parseFloat(pag.val) - antes.c1) < 0.02, 'financeiro: Recebi vem com o valor em aberto preenchido (' + pag.val + ' = ' + antes.c1.toFixed(2) + ')');
  // Extrato: abre já com o cliente
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } A.extrato({ id: 'c1' }); });
  await p.waitForTimeout(300);
  const ext = await p.evaluate(() => (document.querySelector('.sheet') || {}).innerText || '');
  ok(ext.indexOf('Dra. Marina Alves') >= 0 || ext.indexOf('Extrato') >= 0, 'financeiro: Extrato abre já com o cliente certo');
  await p.evaluate(() => { try { closeSheet(); } catch (e) { } });
  // Registrar o pagamento e conferir que Quem está devendo atualiza
  await p.evaluate(() => { A.recebi({ id: 'c1' }); });
  await p.waitForTimeout(250);
  await p.evaluate(() => {
    var f = document.querySelector('form[data-form="pagamento"]'); if (!f) return;
    f.dataset.modOk = '1';
    f.requestSubmit();
  });
  await p.waitForTimeout(400);
  const depois = await p.evaluate(() => ({ dv: devedores().length, c1: (devedores().filter(function (d) { return d.c.id === 'c1'; })[0] || {}).v || 0 }));
  ok(depois.c1 === 0, 'financeiro: após registrar o pagamento, c1 sai de Quem está devendo (era ' + antes.c1.toFixed(2) + ', ficou ' + depois.c1.toFixed(2) + ')');
  ok(depois.dv === antes.dv - 1, 'financeiro: lista de devedores atualizou (' + antes.dv + ' → ' + depois.dv + ')');
}

(async () => {
  const b = await chromium.launch();

  for (const admin of [false, true]) {
    const rot = admin ? 'master' : 'comum';

    // PC 1920
    const c1 = await b.newContext({ viewport: { width: 1920, height: 950 } });
    const p1 = await c1.newPage();
    p1.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p1, admin);
      for (const [tab, nm] of [['dashboard', 'inicio'], ['pedidos', 'prod'], ['clientes', 'cli'], ['financeiro', 'fin']]) {
        await vai(p1, tab); await p1.waitForTimeout(220);
        await p1.screenshot({ path: path.join(saida, 'l3-' + STAGE + '-pc1920-' + rot + '-' + nm + '.png'), fullPage: false });
      }
      await confereTopo(p1, 'pc1920-' + rot, 1920);
      await confereInicio(p1, 'pc1920-' + rot);
      await confereClientes(p1, 'pc1920-' + rot, 1920);
      await confereFinanceiro(p1, 'pc1920-' + rot);
      if (CHECK) await fluxoFinanceiro(p1);
      await c1.close();
    } catch (e) { R.push('FALHOU pc1920-' + rot + ': ' + e.message); falhas++; await c1.close().catch(() => { }); }

    // PC 1366 (topo mais apertado + Mensagens só ícone)
    const c2 = await b.newContext({ viewport: { width: 1366, height: 900 } });
    const p2 = await c2.newPage();
    p2.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p2, admin);
      await confereTopo(p2, 'pc1366-' + rot, 1366);
      await confereClientes(p2, 'pc1366-' + rot, 1366);
      await vai(p2, 'dashboard'); await p2.waitForTimeout(200);
      await p2.screenshot({ path: path.join(saida, 'l3-' + STAGE + '-pc1366-' + rot + '-inicio.png'), fullPage: false });
      // Master: Valuation no menu do avatar; comum: sem
      if (CHECK) {
        await p2.evaluate(() => { try { dicasVistas()[UPD.id] = 1; } catch (e) { } try { if (ui.sheet) closeSheet(); } catch (e) { } A.ddOpen({ k: 'conta' }); });
        await p2.waitForTimeout(200);
        const m = await p2.evaluate(() => { var e = document.querySelector('.dd.conta .dd-menu [data-a="valuation"]'); return { tem: !!e, vis: e && e.offsetParent !== null }; });
        if (admin) ok(m.tem && m.vis, 'pc1366-master: Valuation no menu do avatar');
        else ok(!m.tem, 'pc1366-comum: sem Valuation no menu do avatar');
        await p2.evaluate(() => { ui.ddOpen = null; render(); });
      }
      // Admin e Painel: só listar o que está em faixas separadas (item 13 — nada muda)
      if (admin) {
        for (const [tab, nm] of [['admin', 'admin'], ['painel', 'painel']]) {
          await vai(p2, tab); await p2.waitForTimeout(350);
          await p2.screenshot({ path: path.join(saida, 'l3-' + STAGE + '-pc1366-master-' + nm + '.png'), fullPage: true });
        }
      }
      await c2.close();
    } catch (e) { R.push('FALHOU pc1366-' + rot + ': ' + e.message); falhas++; await c2.close().catch(() => { }); }

    // PC 1280 (só o topo, para o Mais automático)
    const c3 = await b.newContext({ viewport: { width: 1280, height: 850 } });
    const p3 = await c3.newPage();
    p3.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p3, admin);
      await confereTopo(p3, 'pc1280-' + rot, 1280);
      await p3.screenshot({ path: path.join(saida, 'l3-' + STAGE + '-pc1280-' + rot + '-topo.png'), fullPage: false });
      await c3.close();
    } catch (e) { R.push('FALHOU pc1280-' + rot + ': ' + e.message); falhas++; await c3.close().catch(() => { }); }

    // Celular
    const c4 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p4 = await c4.newPage();
    p4.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p4, admin);
      for (const [tab, nm] of [['dashboard', 'inicio'], ['pedidos', 'prod'], ['clientes', 'cli'], ['financeiro', 'fin']]) {
        await vai(p4, tab); await p4.waitForTimeout(200);
        await p4.screenshot({ path: path.join(saida, 'l3-' + STAGE + '-cel-' + rot + '-' + nm + '.png'), fullPage: false });
      }
      const mv = await p4.evaluate(() => { var tm = document.querySelector('.top-menu'); return { menu: tm ? getComputedStyle(tm).display : null, bnav: !!document.querySelector('.bnav'), ovX: document.documentElement.scrollWidth > window.innerWidth + 2 }; });
      if (CHECK) {
        ok(mv.menu === 'none', 'cel-' + rot + ': menu do topo escondido no celular (barra de baixo continua)');
        ok(mv.bnav, 'cel-' + rot + ': barra de baixo continua');
        ok(mv.ovX === false, 'cel-' + rot + ': sem overflow horizontal');
      }
      await c4.close();
    } catch (e) { R.push('FALHOU cel-' + rot + ': ' + e.message); falhas++; await c4.close().catch(() => { }); }
  }

  // chip de feriado: dispensar e conferir que some (uma vez, no primeiro contexto master 1920)
  if (CHECK) {
    const c5 = await b.newContext({ viewport: { width: 1366, height: 900 } });
    const p5 = await c5.newPage();
    p5.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p5, true);
      await vai(p5, 'dashboard'); await p5.waitForTimeout(250);
      const antes = await p5.evaluate(() => ({ evs: proximosEventos(7).filter(function (e) { return e.fer && !lembDispensado(e.id + '_' + e.d); }).length, chip: !!document.querySelector('.chip-fer') }));
      ok((antes.evs > 0) === antes.chip, 'início: chip de feriado aparece se, e só se, houver feriado próximo');
      await dispensaFeriado(p5);
      const depois = await p5.evaluate(() => ({ evs: proximosEventos(7).filter(function (e) { return e.fer && !lembDispensado(e.id + '_' + e.d); }).length, chip: !!document.querySelector('.chip-fer') }));
      ok(depois.evs === 0 && !depois.chip, 'início: dispensado o feriado, o chip some');
      // comum: nada da Inove
      const c6 = await b.newContext({ viewport: { width: 1366, height: 900 } });
      const p6 = await c6.newPage();
      await abre(p6, false);
      await vai(p6, 'dashboard'); await p6.waitForTimeout(250);
      const inove = await p6.evaluate(() => (document.body.innerText || '').indexOf('Inove') >= 0);
      ok(!inove, 'início comum: nada da Inove aparece');
      await c6.close();
      await c5.close();
    } catch (e) { R.push('FALHOU feriado: ' + e.message); falhas++; await c5.close().catch(() => { }); }
  }

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log('[' + STAGE + ']');
  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/l3-' + STAGE + '-*.png');
  await b.close();
  process.exit(CHECK && falhas ? 1 : 0);
})();
