// Gestão do CAD: robôs de teste separados das pessoas. node tests/admin-robos.teste.js (precisa de http.server na raiz)
const { chromium } = require('playwright'); const { preparar } = require('./banco-de-mentira'); const path = require('path'), fs = require('fs');
const saida = path.join(__dirname, 'saida'); fs.mkdirSync(saida, { recursive: true });
let falhas = 0; const ok = (c, t) => { console.log((c ? 'ok   ' : 'FALHOU ') + t); if (!c) falhas++; };
const ag = h => new Date(Date.now() - h * 36e5).toISOString();
const conta = (id, nome, email, h, o) => Object.assign({ user_id: id, email, nome, telefone: '', cidade: '', plano: 'basico', status: 'teste', teste_ate: ag(-200), vence_em: null, limite_bytes: 1, bytes_usados: 0, cadastro: ag(h), ultimo_acesso: ag(h / 9), admin: false }, o);
const R = Array.from({ length: 1000 }, (_, i) => conta('r' + String(i).padStart(4, '0'), 'Robô Fulano ' + i, i % 2 ? 'fulano' + i + '@example.com' : 'fulano' + i + '@clinicax.example.com', 6));
const H = [conta('u1', 'Dono Mestre', 't@t.com', 1800, { admin: true, plano: 'vitrine', status: 'ativa', ultimo_acesso: ag(0) }), ...Array.from({ length: 34 }, (_, i) => conta('h' + i, 'Pessoa ' + i, i === 3 ? 'maria@example.com.br' : i === 4 ? 'jose@myexample.com' : i === 5 ? null : 'pessoa' + i + '@gmail.com', 300 + i * 20))];
(async () => {
  const b = await chromium.launch(), errs = [];
  const abre = async (admin, w = 1440, tema = 'escuro') => {
    const c = await b.newContext({ viewport: { width: w, height: 1000 } }), p = await c.newPage(); p.on('pageerror', e => { if (!/THREE/.test(e.message)) errs.push(e.message); });
    await preparar(p, { usuario: { id: 'u1', email: 't@t.com' }, db: { perfis: [{ user_id: 'u1', nome: 'Dono', telefone: '11999990000', preferencias: { equipe: 'ok', boas: 'ok', onb: 'ok', modo: tema } }], assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }] }, rpc: admin ? { sou_admin: true, admin_metricas: [], admin_marcos: [] } : {} });
    await p.goto('http://127.0.0.1:' + (process.env.PORT || 8765) + '/app/'); await p.waitForFunction(() => window.S && S.sessao && ui.dadosOk, null, { timeout: 15000 }); await p.waitForTimeout(900);
    await p.addStyleTag({ content: '#upd,#passeio,#tut,#festa,.tut-bg,.toast{display:none!important}' });
    await p.evaluate(T => { // imita o limite de 1.000 linhas do Supabase, do mais novo para o mais antigo
      const o = sb.rpc.bind(sb); sb.rpc = (n, a) => { if (n !== 'admin_assinantes') return o(n, a); let de = 0, ate = 999, L = T.slice(); const q = { order: k => { L.sort((x, y) => x[k] < y[k] ? -1 : 1); return q; }, range: (x, y) => { de = x; ate = y; return q; }, then: (f, g) => Promise.resolve({ data: L.slice(de, Math.min(ate + 1, de + 1000)), error: null }).then(f, g) }; return q; };
      try { if (ui.sheet) closeSheet(); } catch (e) { } ui.mfa = { fat: { id: 'x' }, aal: 'aal2' }; ui.tab = 'admin'; render(); }, R.concat(H)); await p.waitForTimeout(700); return p; };
  let p = await abre(true); const chip = t => p.evaluate(t => { const x = [...document.querySelectorAll('.chips-f button')].find(x => x.textContent.startsWith(t)); return x ? x.querySelector('b').textContent : null; }, t), nomes = () => p.evaluate(() => [...document.querySelectorAll('table.adm tbody tr td:first-child b')].map(x => x.textContent));
  ok(await chip('Todos') === '35' && await chip('Robôs de teste') === '1000', 'Todos = 35 pessoas, Robôs = 1000 (nenhum perdido no limite de 1.000)');
  let n = await nomes(); ok(n.length === 35 && !n.some(x => /Robô/.test(x)) && n.some(x => /Dono Mestre/.test(x)), 'lista abre só com pessoas, inclusive o mestre');
  ok(n.includes('Pessoa 3') && n.includes('Pessoa 4') && n.includes('Pessoa 5'), 'e-mails parecidos ou vazios continuam como pessoas');
  ok(await p.evaluate(() => /Cadastros\s*35/i.test(document.querySelector('.adm-kpis').innerText.replace(/\n/g, ' '))), 'números do topo sem robôs');
  ok(!(await p.evaluate(() => /Robô Fulano/.test(document.body.innerText))), 'nenhum robô nas boas-vindas da Ana'); ok(await p.evaluate(() => contasPlat().length === 34 && pnUsers().length === 34), 'Leads e Painel do dono sem robôs');
  const foto = async f => { await p.evaluate(() => [...document.querySelectorAll('h2')].find(x => /^(Cadistas|Robôs de teste)$/.test(x.textContent)).scrollIntoView()); await p.evaluate(() => scrollBy(0, -90)); await p.waitForTimeout(300); await p.screenshot({ path: path.join(saida, 'admrob-' + f + '.png') }); };
  await foto('pessoas'); await p.click('.chips-f [data-v="robos"]'); n = await nomes(); ok(n.length === 50 && n.every(x => /Robô/.test(x)), 'aba Robôs: só robôs, 50 por vez'); await foto('robos');
  await p.click('[data-a="admMais"]'); ok((await nomes()).length === 100, 'Mostrar mais funciona'); await p.fill('#adm-busca', 'Fulano 777'); ok((await nomes()).join() === 'Robô Fulano 777', 'busca dentro dos robôs');
  await p.click('table.adm [data-a="admAbrir"]'); await p.waitForTimeout(300); ok(await p.evaluate(() => /Fulano 777/.test((document.querySelector('.sheet') || document.body).innerText)) && !(await p.evaluate(() => /Não encontrado/.test(document.body.innerText))), 'Gerenciar abre o robô'); await p.evaluate(() => closeSheet());
  await p.fill('#adm-busca', ''); await p.click('.chips-f [data-v="todos"]'); ok((await nomes()).length === 35, 'volta para as pessoas'); await p.context().close();
  p = await abre(true, 390, 'claro'); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'celular sem rolagem lateral'); await foto('cel'); await p.context().close();
  p = await abre(false); ok(!(await p.evaluate(() => /Robôs de teste|Cadistas/.test(document.body.innerText))), 'usuário comum não vê nada disso');
  ok(!errs.length, 'sem erros no console ' + errs.join(' | ')); await b.close(); console.log(falhas ? falhas + ' falha(s)' : 'tudo certo'); process.exit(falhas ? 1 : 0);
})();
