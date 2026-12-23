// Limpeza visual do kanban de Pedidos (só tela, banco falso, sem tocar na produção).
// Antes/depois: rode uma vez com o app original e outra com o alterado.
// O servidor local (porta 8772) é iniciado pelo próprio teste.
// Variáveis: STAGE=antes|depois (nome do PNG), CHECK=1 roda as conferências (padrão: só em depois)
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const URL = 'http://127.0.0.1:8772/app/';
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

const db = () => ({
  perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok' } }],
  assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
  clientes: [{ id: 'c1', nome: 'Dra. Zaia .', telefone: '', tipo: 'dentista', deleted_at: null }],
  tipos_trabalho: [{ id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 100, ativo: true, deleted_at: null }],
  precos_cliente: [],
  pedidos: [
    rowPedido({ numero: 201, cliente_id: 'c1', paciente: 'Ana Lima', elementos: [11], tipo_trabalho_id: 't1', valor: 100, status: 'entrada', recebido_em: menos(3), prazo: mais(2), urgente: true, itens: [{ d: 11, t: 't1' }] }),
    rowPedido({ numero: 202, cliente_id: 'c1', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 120, status: 'entrada', recebido_em: menos(2), prazo: null, urgente: false, itens: [{ d: 12, t: 't1' }] }),
    rowPedido({ numero: 203, cliente_id: 'c1', paciente: 'Carla Dias', elementos: [13], tipo_trabalho_id: 't1', valor: 130, status: 'aprovacao', recebido_em: menos(4), aprovacao_desde: dia(hoje), urgente: false, itens: [{ d: 13, t: 't1' }] }),
    rowPedido({ numero: 204, cliente_id: 'c1', paciente: 'Diego Souza', elementos: [14], tipo_trabalho_id: 't1', valor: 140, status: 'aprovacao', recebido_em: menos(5), aprovacao_desde: menos(2), urgente: false, itens: [{ d: 14, t: 't1' }] }),
    rowPedido({ numero: 205, cliente_id: 'c1', paciente: 'Elza Reis', elementos: [15], tipo_trabalho_id: 't1', valor: 150, status: 'finalizado', recebido_em: menos(10), enviado_em: '2026-12-04', urgente: true, itens: [{ d: 15, t: 't1' }] })
  ]
});

async function abre(p, admin) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: db(), rpc: admin ? { sou_admin: true } : {} });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'pedidos'; render(); agendaSync = function () {}; save = function () {}; });
  await p.waitForTimeout(2500);
}

async function confere(p, rotulo) {
  const v = await p.evaluate(() => {
    function card(num) { var ks = document.querySelectorAll('.kcard'); for (var i = 0; i < ks.length; i++) { if (ks[i].querySelector('.mono.small.muted') && ks[i].querySelector('.mono.small.muted').textContent.indexOf('#' + num) === 0) return ks[i]; } return null; }
    var c205 = card(205), c202 = card(202), c201 = card(201), c203 = card(203), c204 = card(204);
    var maisTop = document.querySelector('.top-menu [data-a="tmMais"] .badge');
    var maisBai = document.querySelector('.bnav [data-a="tab"][data-v="mais"] .badge');
    return {
      valChip: !!document.querySelector('[data-a="valuation"]'),
      valDisp: (function () { var e = document.querySelector('[data-a="valuation"]'); if (!e) return null; return getComputedStyle(e).display; })(),
      inove: (document.body.innerText || '').indexOf('Inove') >= 0,
      ddStep: document.querySelectorAll('[data-a="ddStep"]').length,
      maisBadgeTxt: maisTop ? maisTop.textContent.trim() : null,
      maisBaiTxt: maisBai ? maisBai.textContent.trim() : null,
      urg201: c201 ? !!c201.querySelector('.tag.u') : null,
      urg205: c205 ? !!c205.querySelector('.tag.u') : null,
      cls205: c205 ? c205.className : '',
      prazo202: c202 ? (c202.textContent.indexOf('prazo') >= 0) : null,
      prazo201: c201 ? (c201.textContent.indexOf('prazo') >= 0) : null,
      agr0: c203 ? (c203.textContent.indexOf('Aguardando há 0') >= 0) : null,
      agr2: c204 ? (c204.textContent.indexOf('Aguardando há 2 dia(s)') >= 0) : null,
      finTxt: c205 ? c205.textContent.replace(/\s+/g, ' ') : '',
      desfaz: c205 ? !!c205.querySelector('[data-a="desfazEnvio"]') : null,
      arquiva: c205 ? !!c205.querySelector('[data-a="st"][data-st="arquivado"]') : null,
      salvoNoLoad: (document.getElementById('syncSt') || {}).textContent
    };
  });
  if (!CHECK) return v;
  if (rotulo.indexOf('master') >= 0) {
    // na rodada 2 o Valuation saiu do topo: vira item do menu do avatar (só PC)
    ok(v.valChip === false, rotulo + ': sem Valuation no topo (agora é item do menu)');
  }
  else ok(!v.valChip, rotulo + ': usuário comum sem Valuation');
  if (rotulo.indexOf('comum') >= 0) ok(!v.inove, rotulo + ': nada da Inove na tela');
  ok(v.ddStep === 0, rotulo + ': sem setas ‹ › nos filtros (achou ' + v.ddStep + ')');
  ok(v.urg201 === true, rotulo + ': pedido aberto urgente mostra o selo');
  ok(v.urg205 === false, rotulo + ': finalizado urgente NÃO mostra o selo');
  ok(v.cls205 && v.cls205.indexOf(' u ') < 0 && !/ u$/.test(v.cls205) && v.cls205.indexOf('kcard u') < 0, rotulo + ': cartão finalizado sem a classe de urgente');
  ok(v.prazo202 === false, rotulo + ': cartão sem prazo não mostra a linha "prazo —"');
  ok(v.prazo201 === true, rotulo + ': cartão com prazo mostra "prazo dd/mm"');
  ok(v.agr0 === false, rotulo + ': "Aguardando há 0 dia(s)" escondido');
  ok(v.agr2 === true, rotulo + ': "Aguardando há 2 dia(s)" aparece');
  ok(/✓ Enviado 04\/12 · arquiva 01\/01/.test(v.finTxt), rotulo + ': linha compacta no finalizado (mostrou "' + (v.finTxt.match(/✓ Enviado[^·]*· arquiva [0-9/]+/) || [''])[0] + '")');
  ok(v.desfaz && v.arquiva, rotulo + ': botões Desfazer e Arquivar agora continuam');
  ok(v.salvoNoLoad === '', rotulo + ': sem "Salvo" fixo no carregamento (mostrou "' + v.salvoNoLoad + '")');
  return v;
}

(async () => {
  const srv = await new Promise(res => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(__dirname, '..', u), (e, d) => { if (e){ r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(u).toLowerCase()] || 'application/octet-stream' }); r.end(d); }); }); s.listen(8772, () => res(s)); });
  process.on('unhandledRejection', e => { console.error('ERRO: ' + ((e && e.stack) || e)); try { srv.close(); } catch (_) {} process.exit(1); });
  const b = await chromium.launch();

  for (const admin of [false, true]) {
    const rot = admin ? 'master' : 'comum';

    // PC
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    try {
      await abre(p, admin);
      await p.screenshot({ path: path.join(saida, 'lv-' + STAGE + '-pc-' + rot + '.png'), fullPage: true });
      const v = await confere(p, 'pc-' + rot);
      // Valuation virou item do menu do avatar (rodada 2): master vê, comum não
      if (CHECK) {
        await p.evaluate(() => { try { dicasVistas()[UPD.id] = 1; } catch (e) { } try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); A.ddOpen({ k: 'conta' }); });
        await p.waitForTimeout(200);
        const m = await p.evaluate(() => { var e = document.querySelector('.dd.conta .dd-menu [data-a="valuation"]'); return { tem: !!e, vis: e && e.offsetParent !== null }; });
        if (admin) ok(m.tem && m.vis, 'pc-master: Valuation no menu do avatar (visível)');
        else ok(!m.tem, 'pc-comum: sem Valuation no menu do avatar');
        await p.evaluate(() => { ui.ddOpen = null; render(); });
      }
      // "Salvo" some em 2s (saves reais desligados durante a checagem)
      const s = await p.evaluate(() => { agendaSync = function () {}; save = function () {}; clearTimeout(ui.syncT); marcaSync('salvo'); return (document.getElementById('syncSt') || {}).textContent; });
      await p.waitForTimeout(2300);
      const s2 = await p.evaluate(() => ({ t: (document.getElementById('syncSt') || {}).textContent, sync: ui.sync }));
      if (CHECK) {
        ok(s === 'Salvo', 'pc-' + rot + ': "Salvo" aparece ao salvar');
        ok(s2.t === '' && !s2.sync, 'pc-' + rot + ': "Salvo" some depois de 2s (mostrou "' + s2.t + '")');
      }
      // Bolinha no "Mais" (sem número)
      const mb = await p.evaluate(() => { secNaoLidas = function () { return 53; }; render(); return {
        top: document.querySelector('.top-menu [data-a="tmMais"] .badge'),
        bai: document.querySelector('.bnav [data-a="tab"][data-v="mais"] .badge') }; });
      const mbv = await p.evaluate(() => ({
        top: (document.querySelector('.top-menu [data-a="tmMais"] .badge') || {}).textContent,
        bai: (document.querySelector('.bnav [data-a="tab"][data-v="mais"] .badge') || {}).textContent,
        topEx: !!document.querySelector('.top-menu [data-a="tmMais"] .badge'),
        baiEx: !!document.querySelector('.bnav [data-a="tab"][data-v="mais"] .badge') }));
      if (CHECK) {
        ok(!mbv.topEx || String(mbv.top).trim() !== '', 'pc-' + rot + ': topo "Mais" só tem bolinha quando há não lidas, e com número (mostrou "' + String(mbv.top).trim() + '")');
        ok(!mbv.baiEx || String(mbv.bai).trim() !== '', 'pc-' + rot + ': barra de baixo "Mais" só tem bolinha quando há não lidas, e com número (mostrou "' + String(mbv.bai).trim() + '")');
      }
      await p.screenshot({ path: path.join(saida, 'lv-' + STAGE + '-pc-' + rot + '-maisbolinha.png'), fullPage: false });
      await ctx.close();
    } catch (e) { R.push('FALHOU pc-' + rot + ': ' + e.message); falhas++; await ctx.close().catch(() => {}); }

    // Celular
    const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const c = await ctx2.newPage();
    c.on('pageerror', e => errs.push(e.message));
    try {
      await abre(c, admin);
      await c.screenshot({ path: path.join(saida, 'lv-' + STAGE + '-cel-' + rot + '.png'), fullPage: true });
      await confere(c, 'cel-' + rot);
      await ctx2.close();
    } catch (e) { R.push('FALHOU cel-' + rot + ': ' + e.message); falhas++; await ctx2.close().catch(() => {}); }
  }

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log('[' + STAGE + ']');
  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/lv-' + STAGE + '-*.png');
  try { srv.close(); } catch (e) {}
  await b.close();
  process.exit(CHECK && falhas ? 1 : 0);
})();
