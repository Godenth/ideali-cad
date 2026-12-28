// Aviso ao excluir a conta (trava de conta ligada). node tests/excluir-conta.teste.js
const { chromium } = require('playwright'), { preparar } = require('./banco-de-mentira'), path = require('path'), fs = require('fs');
const URL = 'http://127.0.0.1:' + (process.env.PORT || '8765'), saida = path.join(__dirname, 'saida'); fs.mkdirSync(saida, { recursive: true });
let n = 0, f = 0; const ok = (c, t) => { n++; if (!c) f++; console.log((c ? 'ok   ' : 'FALHOU ') + t); };
(async () => {
  const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--no-sandbox'] } : {});
  for (const w of [1300, 390]) for (const [caso, st, corpo] of [['ligada', 409, { codigo: 'conta_ligada', erro: 'Sua conta está ligada a outra empresa ou pessoa no Ideali. Para não apagar os pedidos dela, a exclusão é feita pelo suporte. Nada foi apagado.' }], ['falhou', 502, { erro: 'Não foi possível conferir a sua conta agora.' }], ['livre', 200, { ok: true }]]) {
    const c = await b.newContext({ viewport: { width: w, height: 900 } }), p = await c.newPage(), errs = []; p.on('pageerror', e => { if (!/THREE/.test(e.message)) errs.push(e.message); });
    await preparar(p, { usuario: { id: 'u1', email: 't@t.com' }, db: { perfis: [{ user_id: 'u1', nome: 'Conta Teste', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok' } }], assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }], clientes: [], pedidos: [], pagamentos: [], tipos_trabalho: [], precos_cliente: [], arquivos: [] } });
    await p.goto(URL + '/app/#/config'); await p.waitForFunction(() => window.S && S.sessao && ui.dadosOk && !S.carregando, null, { timeout: 15000 }); await p.waitForTimeout(800);
    await p.addStyleTag({ content: '#upd,#passeio,#tut,#festa,.tut-bg{display:none!important}' });
    // imita o supabase-js: erro do servidor vem em error.context, como Response
    await p.evaluate(([st, corpo]) => { sb.functions.invoke = () => { const r = new Response(JSON.stringify(corpo), { status: st }); return Promise.resolve(st === 200 ? { data: corpo, error: null } : { data: null, error: { message: 'Edge Function returned a non-2xx status code', context: r } }); }; }, [st, corpo]);
    await p.evaluate(() => { try { if (ui.sheet) closeSheet(); } catch (e) { } A.excluirConta({}); }); await p.waitForTimeout(300);
    await p.fill('#cf-dig', 'EXCLUIR'); await p.click('[data-a="confirmar"]'); await p.waitForTimeout(900);
    const t = await p.evaluate(() => document.body.innerText), dentro = await p.evaluate(() => !!S.sessao);
    if (caso === 'ligada') { ok(/Fale com o suporte para excluir/.test(t) && /Nada foi apagado/.test(t) && /Escrever para o suporte/.test(t) && dentro, w + ': conta ligada explica e oferece o suporte'); await p.screenshot({ path: path.join(saida, 'excluir-' + w + '.png') }); }
    if (caso === 'falhou') ok(/Não foi possível conferir a sua conta agora/.test(t) && dentro, w + ': falha avisa e mantém a pessoa dentro');
    if (caso === 'livre') ok(!dentro && /foram excluídos/.test(t), w + ': conta livre é excluída e sai');
    ok(!errs.length, w + ': sem erro na página ' + errs.join()); await c.close();
  }
  await b.close(); console.log(`\n${n} testes, ${f} falharam`); process.exit(f ? 1 : 0);
})();
