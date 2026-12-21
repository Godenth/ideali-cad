// Grafico Vendido x Recebido por mes no Financeiro: barras lado a lado, legenda, tooltip
// e agrupamento do vendido pela data de entrada do pedido (recebido_em).
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http'), fs = require('fs'), path = require('path');
const PORTA = 8847;
const s = http.createServer((req, resp) => {
  let u = decodeURIComponent(req.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html';
  fs.readFile(path.join('.', u), (e, d) => { if (e) { resp.writeHead(404); resp.end(); return; } resp.writeHead(200, { 'Content-Type': 'text/html' }); resp.end(d); });
});
s.listen(PORTA, async () => {
  const A = new Date().getFullYear();
  const mes = (mo, dd) => A + '-' + ('0' + mo).slice(-2) + '-' + ('0' + dd).slice(-2);
  const fix = { usuario: { id: 'u1', email: 'x@x.c' }, db: {
    perfis: [{ user_id: 'u1', nome: 'Cadista Teste', telefone: '31999999999', chave_pix: '3199999-9999', nome_recebedor: 'Cadista Teste', deleted_at: null }],
    assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
    clientes: [{ id: 'c1', user_id: 'u1', nome: 'Lab. Azenha', telefone: '31988887777', tipo: 'laboratorio', deleted_at: null }],
    dentistas: [], tipos_trabalho: [{ id: 't1', user_id: 'u1', nome: 'Coroa', forma: 'elemento', valor_padrao: 30, ativo: true, deleted_at: null }],
    precos_cliente: [], faixas_desconto: [],
    pagamentos: [
      { id: 'p1', user_id: 'u1', cliente_id: 'c1', valor: 100, data: mes(11, 10), forma: 'pix', deleted_at: null, pedidos: [] },
      { id: 'p2', user_id: 'u1', cliente_id: 'c1', valor: 40, data: mes(12, 5), forma: 'pix', deleted_at: null, pedidos: [] }
    ],
    // vendido agrupa por recebido_em: 200 em nov (120+80) e 50 em dez, independente de entrega/pagamento
    pedidos: [
      { numero: 1, user_id: 'u1', cliente_id: 'c1', paciente: 'A.B.', elementos: [11], valor: 120, status: 'finalizado', recebido_em: mes(11, 3), enviado_em: mes(11, 8), urgente: false, cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0 },
      { numero: 2, user_id: 'u1', cliente_id: 'c1', paciente: 'C.D.', elementos: [12], valor: 80, status: 'arquivado', recebido_em: mes(11, 20), enviado_em: mes(11, 25), pago: mes(11, 28), pago_em: mes(11, 28), urgente: false, cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0 },
      { numero: 3, user_id: 'u1', cliente_id: 'c1', paciente: 'E.F.', elementos: [13], valor: 50, status: 'entrada', recebido_em: mes(12, 1), urgente: false, cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0 }
    ],
    arquivos: []
  } };
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1366, height: 900 } });
  const p = await c.newPage();
  await preparar(p, fix);
  await p.goto('http://localhost:' + PORTA + '/app/#/financeiro', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction('window.S && S.sessao && window.ui && ui.dadosOk', null, { timeout: 15000 });
  await p.evaluate(() => { try { localStorage.setItem('idealicad_sec_dia', today()); } catch (e) {} ui.equipe = null; ui.passeio = null; if (S.prefs) S.prefs.secAuto = false; ui.sheet = null; try { closeSheet(); } catch (e) {} render(); });
  await p.waitForTimeout(1100);
  await p.evaluate(() => { ui.sheet = null; try { closeSheet(); } catch (e) {} const f = document.getElementById('festa'); if (f) f.remove(); ui.tut = null; const t0 = document.getElementById('tut'); if (t0) t0.remove(); });
  await p.waitForFunction(() => document.body.textContent.indexOf('Vendido x Recebido por mês') >= 0, null, { timeout: 10000 });
  await p.waitForTimeout(300);
  await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const cards = [].slice.call(document.querySelectorAll('.card'));
    const cx = cards.filter(x => x.textContent.indexOf('Vendido x Recebido por mês') >= 0)[0];
    if (!cx) return { tem: false };
    const hits = [].slice.call(cx.querySelectorAll('.hit'));
    const last = hits[hits.length - 1];
    last.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    const tip = document.querySelector('.chart .tip');
    return { tem: true, svg: !!cx.querySelector('svg'),
      nVenda: cx.querySelectorAll('path.venda').length, nPago: cx.querySelectorAll('path.pago').length,
      legenda: /Vendido/.test(cx.textContent) && /Recebido/.test(cx.textContent),
      tip: tip && !tip.hidden ? tip.textContent.trim() : '' };
  });
  let falhas = [];
  const checa = (n, ok) => { console.log((ok ? 'ok   ' : 'FALHOU  ') + n); if (!ok) falhas.push(n); };
  checa('cartão Vendido x Recebido existe com svg', !!r.tem && !!r.svg);
  checa('legenda Vendido/Recebido', !!r.legenda);
  checa('barras do vendido em 2 meses (nov e dez)', r.nVenda === 2);
  checa('barras do recebido em 2 meses (nov e dez)', r.nPago === 2);
  checa('tooltip mostra Vendido e Recebido do mês', /Vendido/.test(r.tip) && /Recebido/.test(r.tip) && /R\$/.test(r.tip));
  const v = await p.evaluate(() => {
    const meses = chartMeses();
    const vd = meses.map(m => soma(alive(S.pedidos).filter(x => monthOf(x.recebido) === m)));
    const rv = meses.map(m => alive(S.pagamentos).filter(g => monthOf(g.data) === m).reduce((s2, g) => s2 + (+g.valor || 0), 0));
    return { meses: meses, vd: vd, rv: rv };
  });
  const iNov = v.meses.indexOf(A + '-11'), iDez = v.meses.indexOf(A + '-12');
  checa('vendido novembro = 200 (agrupa por recebido_em: 120+80)', v.vd[iNov] === 200);
  checa('vendido dezembro = 50', v.vd[iDez] === 50);
  checa('recebido novembro = 100 e dezembro = 40 (pagamentos)', v.rv[iNov] === 100 && v.rv[iDez] === 40);
  await p.screenshot({ path: path.join(__dirname, 'saida', 'graf-vendido-recebido-pc.png') });
  console.log(falhas.length ? 'FALHOU: ' + falhas.join(' | ') : 'Tudo ok');
  await b.close(); s.close(); process.exit(falhas.length ? 1 : 0);
});
