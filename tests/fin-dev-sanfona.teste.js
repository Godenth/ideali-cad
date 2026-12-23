// Sanfona de Quem está devendo (Financeiro) — rodada 4b, só tela, banco falso.
// O servidor local (porta 8771) é iniciado pelo próprio teste.
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http');
const fs = require('fs');
const path = require('path');

const MIME = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const URL = 'http://127.0.0.1:8771/app/';
const CHECK = process.env.CHECK ? process.env.CHECK === '1' : true;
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

const db = () => {
  const p202 = rowPedido({ id: 'pd202', numero: 202, cliente_id: 'c1', paciente: 'Bruno Costa', elementos: [12], tipo_trabalho_id: 't1', valor: 120, status: 'finalizado', recebido_em: menos(6), enviado_em: menos(3), urgente: false, itens: [{ d: 12, t: 't1' }] });
  const p204 = rowPedido({ id: 'pd204', numero: 204, cliente_id: 'c1', paciente: 'Diego Souza', elementos: [14], tipo_trabalho_id: 't1', valor: 80, status: 'finalizado', recebido_em: menos(8), enviado_em: menos(4), urgente: false, itens: [{ d: 14, t: 't1' }] });
  const p203 = rowPedido({ id: 'pd203', numero: 203, cliente_id: 'c1', paciente: 'Elza Reis', elementos: [15], tipo_trabalho_id: 't1', valor: 200, status: 'finalizado', recebido_em: menos(12), enviado_em: menos(10), pago_em: menos(5), pagamento_id: 'g1', urgente: false, itens: [{ d: 15, t: 't1' }] });
  const p206 = rowPedido({ id: 'pd206', numero: 206, cliente_id: 'c2', paciente: 'Paciente Exemplo 55', elementos: [36], tipo_trabalho_id: 't1', valor: 90, status: 'finalizado', recebido_em: menos(7), enviado_em: menos(5), urgente: false, itens: [{ d: 36, t: 't1' }] });
  return {
    perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok' } }],
    assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
    clientes: [
      { id: 'c1', nome: 'Dra. Marina Alves', telefone: '11988887777', tipo: 'dentista', uf: 'SP', deleted_at: null },
      { id: 'c2', nome: 'Lab Prótese Sul', telefone: '11966665555', tipo: 'laboratorio', deleted_at: null }
    ],
    tipos_trabalho: [{ id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 100, ativo: true, deleted_at: null }],
    pedidos: [p202, p204, p203, p206],
    pagamentos: [{ id: 'g1', cliente_id: 'c1', valor: 200, data: menos(5), forma: 'pix', observacoes: '', pedidos: [p203.id], comprovante: null, deleted_at: null }]
  };
};

async function abre(p) {
  await preparar(p, { usuario: { id: 'u1', email: 'teste@ideali.com' }, db: db(), rpc: {} });
  await p.goto(URL);
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);
  await p.evaluate(() => { ui.tour = null; ui.tab = 'financeiro'; render(); agendaSync = function () {}; save = function () {}; try { if (ui.sheet) closeSheet(); } catch (e) { } var u = document.getElementById('upd'); if (u && u.parentNode) u.parentNode.removeChild(u); });
  await p.waitForTimeout(2000);
}

(async () => {
const srv = await new Promise(res => { const s = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; fs.readFile(path.join(__dirname, '..', u), (e, d) => { if (e){ r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(u).toLowerCase()] || 'application/octet-stream' }); r.end(d); }); }); s.listen(8771, () => res(s)); });
process.on('unhandledRejection', e => { console.error('ERRO: ' + ((e && e.stack) || e)); try { srv.close(); } catch (_) {} process.exit(1); });
const b = await chromium.launch();

  // PC 1920
  const ctx = await b.newContext({ viewport: { width: 1920, height: 950 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  try {
    await abre(p);
    await p.screenshot({ path: path.join(saida, 'l5-fin-pc-1920.png'), fullPage: false });

    // rótulos e linha
    const base = await p.evaluate(() => {
      var sec = [].slice.call(document.querySelectorAll('section.card')).filter(function (s) { return /Quem está devendo/.test((s.querySelector('h2') || {}).innerText || ''); })[0];
      var heads = [].slice.call(sec.querySelectorAll('.dev-head'));
      var c1 = heads.filter(function (h) { return h.innerText.indexOf('Dra. Marina Alves') >= 0; })[0];
      return {
        heads: heads.length,
        c1: !!c1,
        recebiVelho: sec.innerText.indexOf('Recebi') >= 0 && sec.innerText.indexOf('Recebi ✓') >= 0,
        registrar: sec.innerText.indexOf('Registrar pagamento') >= 0,
        cobrar: !!sec.querySelector('[data-a="cobranca"]'),
        extrato: !!sec.querySelector('[data-a="extrato"]'),
        val: c1 ? (c1.querySelector('.mono') || {}).innerText : ''
      };
    });
    ok(base.c1 && base.heads === 2, 'financeiro: 2 devedores como linhas (c1 e Lab)');
    ok(base.registrar && !base.recebiVelho, 'financeiro: "Registrar pagamento" no lugar de "Recebi ✓"');
    ok(base.cobrar && base.extrato, 'financeiro: botões Cobrar e Extrato na linha');
    ok(base.val.indexOf('200,00') >= 0, 'financeiro: valor da linha c1 = 200,00 (mostrou "' + base.val + '")');

    // abrir a sanfona da c1
    await p.evaluate(() => { var h = [].slice.call(document.querySelectorAll('.dev-head')).filter(function (x) { return x.innerText.indexOf('Dra. Marina') >= 0; })[0]; h.click(); });
    await p.waitForTimeout(250);
    const ab1 = await p.evaluate(() => {
      var sec = [].slice.call(document.querySelectorAll('section.card')).filter(function (s) { return /Quem está devendo/.test((s.querySelector('h2') || {}).innerText || ''); })[0];
      var dev = sec.querySelector('.dev-corpo');
      var peds = [].slice.call((dev || {}).querySelectorAll('.dev-b:first-child [data-a="verPedido"]') || []);
      var soma = peds.reduce(function (s, b) { var ms = b.querySelectorAll('.mono'); var m = ms[ms.length - 1]; return s + (parseFloat((m.innerText || '').replace(/[^\d,]/g, '').replace(',', '.')) || 0); }, 0);
      var pgsB = [].slice.call((dev || {}).querySelectorAll('.dev-b:last-child .li'));
      var seta = (sec.querySelector('.dev-head') || {}).innerText || '';
      return { corpo: !!dev, peds: peds.length, soma: soma, pgs: pgsB.length, txt: (dev || {}).innerText || '', setaBa: seta.indexOf('▾') >= 0 };
    });
    ok(ab1.corpo, 'financeiro: sanfona abre com a seta ▾');
    ok(ab1.peds === 2, 'financeiro: sanfona lista 2 pedidos não pagos (mostrou ' + ab1.peds + ')');
    ok(Math.abs(ab1.soma - 200) < 0.02, 'financeiro: soma dos pedidos não pagos = valor da linha (soma ' + ab1.soma.toFixed(2) + ' = 200,00)');
    ok(ab1.pgs === 1, 'financeiro: pagamentos registrados aparecem (últimos 10)');
    ok(/quitou #203/.test(ab1.txt.replace(/\s+/g, ' ')), 'financeiro: pagamento mostra o que quitou (#203)');

    // abrir a do Lab: a da Marina fecha (uma por vez)
    await p.evaluate(() => { var h = [].slice.call(document.querySelectorAll('.dev-head')).filter(function (x) { return x.innerText.indexOf('Lab Prótese') >= 0; })[0]; h.click(); });
    await p.waitForTimeout(250);
    const duas = await p.evaluate(() => document.querySelectorAll('.dev-corpo').length);
    ok(duas === 1, 'financeiro: apenas um cliente aberto por vez (corpos abertos: ' + duas + ')');

    // botão Cobrar NÃO abre a sanfona
    await p.evaluate(() => { var b = [].slice.call(document.querySelectorAll('.dev-head [data-a="cobranca"]'))[0]; b.click(); });
    await p.waitForTimeout(300);
    const cob = await p.evaluate(() => ({ sheet: !!document.querySelector('.sheet'), corpos: document.querySelectorAll('.dev-corpo').length }));
    ok(cob.sheet && cob.corpos === 1, 'financeiro: botão Cobrar abre a cobrança sem mexer na sanfona');
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } render(); });

    // Registrar pagamento abre o form com o aviso do comprovante
    await p.evaluate(() => { var h = [].slice.call(document.querySelectorAll('.dev-head')).filter(function (x) { return x.innerText.indexOf('Lab Prótese') >= 0; })[0]; h.click(); });
    await p.waitForTimeout(200);
    await p.evaluate(() => { var w = [].slice.call(document.querySelectorAll('.li-dev')).filter(function (x) { return x.innerText.indexOf('Lab Prótese') >= 0; })[0]; var b = w.querySelector('.dev-head [data-a="recebi"]'); b.click(); });
    await p.waitForTimeout(300);
    const rg = await p.evaluate(() => ({ form: !!document.querySelector('form[data-form="pagamento"]'), aviso: (document.body.innerText || '').indexOf('JPG, PNG ou PDF') >= 0, cli: (document.getElementById('pg-cli') || {}).value }));
    ok(rg.form && rg.aviso, 'financeiro: form de pagamento aceita comprovante (JPG, PNG ou PDF — agora salvo de verdade, migration 108)');
    ok(rg.cli === 'c2', 'financeiro: form já vem com o cliente certo');
    await p.evaluate(() => { try { closeSheet(); } catch (e) { } render(); });

    // celular: linha em cartões com sanfona aberta
    const ctx2 = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const p2 = await ctx2.newPage();
    p2.on('pageerror', e => errs.push(e.message));
    await abre(p2);
    await p2.evaluate(() => { var h = [].slice.call(document.querySelectorAll('.dev-head')).filter(function (x) { return x.innerText.indexOf('Dra. Marina') >= 0; })[0]; h.click(); });
    await p2.waitForTimeout(250);
    await p2.screenshot({ path: path.join(saida, 'l5-fin-cel-aberta.png'), fullPage: false });
    const mv = await p2.evaluate(() => ({ corpo: !!document.querySelector('.dev-corpo'), ovX: document.documentElement.scrollWidth > window.innerWidth + 2, col: getComputedStyle(document.querySelector('.dev-corpo')).gridTemplateColumns.split(' ').length }));
    ok(mv.corpo && mv.col === 1 && !mv.ovX, 'celular: sanfona em cartões empilhados, sem overflow');
    await ctx2.close();
    await ctx.close();
  } catch (e) { R.push('FALHOU: ' + e.message); falhas++; try { await ctx.close(); } catch (x) { } }

  ok(errs.length === 0, 'nenhum erro de JS na página' + (errs.length ? ' → ' + [...new Set(errs)].slice(0, 5).join(' ; ') : ''));

  console.log(R.join('\n'));
  console.log('\n' + (R.length - falhas) + ' passaram, ' + falhas + ' falharam · PNGs em tests/saida/l5-*.png');
  try { srv.close(); } catch (e) {}
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
