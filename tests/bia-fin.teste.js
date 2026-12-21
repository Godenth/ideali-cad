// Janela da Bia em "Quem esta devendo" + data de criacao no cartao da Producao.
// Uso: node tests/bia-fin.teste.js — os prints ficam em tests/saida/
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORTA = 8829;
const RAIZ = path.join(__dirname, '..');
const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.json': 'application/json'
};

function servidor(){
  return new Promise(res => {
    const s = http.createServer((req, resp) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const arq = path.join(RAIZ, p);
      fs.readFile(arq, (erro, dados) => {
        if (erro){ resp.writeHead(404); resp.end('nao encontrado'); return; }
        resp.writeHead(200, { 'Content-Type': MIME[path.extname(arq).toLowerCase()] || 'application/octet-stream' });
        resp.end(dados);
      });
    });
    s.listen(PORTA, () => res(s));
  });
}

function rowPedido(o){
  return Object.assign({
    numero: 1, cliente_id: null, paciente: '', elementos: [], tipo_trabalho_id: null,
    valor: 0, status: 'entrada', recebido_em: null, prazo: null, urgente: false,
    cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0
  }, o);
}

function semente(){
  const A = new Date().getFullYear(), MES = new Date().getMonth() + 1;
  const d = new Date(); const iso = x => { const q = new Date(x); return q.toISOString().slice(0, 10); };
  const menos = n => iso(d.getTime() - n * 864e5);
  const hj = iso(d.getTime());
  return {
    usuario: { id: 'u1', email: 'comum@x.c' },
    db: {
      perfis: [{ user_id: 'u1', nome: 'Cadista Teste', telefone: '31999999999', tipo_chave_pix: 'telefone', chave_pix: '3199999-9999', nome_recebedor: 'Cadista Teste', deleted_at: null }],
      assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
      clientes: [
        { id: 'c1', user_id: 'u1', nome: 'Dr. Fernando Dias', telefone: '', tipo: 'dentista', deleted_at: null },
        { id: 'c2', user_id: 'u1', nome: 'Lab. Azenha', telefone: '31988887777', tipo: 'laboratorio', deleted_at: null },
        { id: 'c3', user_id: 'u1', nome: 'Dra. Paula Reis', telefone: '31977776666', tipo: 'dentista', deleted_at: null }
      ],
      dentistas: [], tipos_trabalho: [
        { id: 't1', user_id: 'u1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 30, ativo: true, deleted_at: null }
      ],
      precos_cliente: [], faixas_desconto: [],
      pagamentos: [
        { id: 'pg1', user_id: 'u1', cliente_id: 'c2', valor: 20, data: menos(60), forma: 'pix', deleted_at: null }
      ],
      pedidos: [
        rowPedido({ numero: 10, user_id: 'u1', cliente_id: 'c1', paciente: 'A.S.', elementos: [11], tipo_trabalho_id: 't1', valor: 90, status: 'finalizado', recebido_em: menos(40), enviado_em: menos(40), prazo: menos(38) }),
        rowPedido({ numero: 11, user_id: 'u1', cliente_id: 'c2', paciente: 'B.T.', elementos: [12], tipo_trabalho_id: 't1', valor: 60, status: 'finalizado', recebido_em: menos(22), enviado_em: menos(22), prazo: menos(20) }),
        rowPedido({ numero: 12, user_id: 'u1', cliente_id: 'c3', paciente: 'C.U.', elementos: [13], tipo_trabalho_id: 't1', valor: 30, status: 'finalizado', recebido_em: menos(10), enviado_em: menos(10), prazo: menos(8) }),
        rowPedido({ numero: 13, user_id: 'u1', cliente_id: 'c3', paciente: 'D.V.', elementos: [14], tipo_trabalho_id: 't1', valor: 30, status: 'finalizado', recebido_em: menos(5), enviado_em: menos(5), prazo: menos(3) }),
        rowPedido({ numero: 14, user_id: 'u1', cliente_id: 'c3', paciente: 'E.W.', elementos: [15], tipo_trabalho_id: 't1', valor: 30, status: 'finalizado', recebido_em: hj, prazo: menos(-2) }),
        rowPedido({ numero: 20, user_id: 'u1', cliente_id: 'c1', paciente: 'F.X.', elementos: [16], tipo_trabalho_id: 't1', valor: 15, status: 'entrada', recebido_em: hj, prazo: menos(-2) }),
        rowPedido({ numero: 21, user_id: 'u1', cliente_id: 'c2', paciente: 'G.Y.', elementos: [17], tipo_trabalho_id: 't1', valor: 15, status: 'entrada', recebido_em: menos(90), prazo: menos(-5) })
      ],
      arquivos: []
    }
  };
}

let falhas = [];
function checa(nome, cond){ console.log((cond ? 'ok  ' : 'FALHOU  ') + nome); if (!cond) falhas.push(nome); }

async function abre(p, rota, fix){
  const alvoTab = rota.replace('#/', '');
  await preparar(p, fix);
  await p.goto('http://localhost:' + PORTA + '/app/' + rota, { waitUntil: 'networkidle' });
  await p.waitForFunction('window.S && S.sessao && window.ui && ui.dadosOk', null, { timeout: 15000 });
  // primeira entrada do usuario mostra a apresentacao da equipe e os recados do dia: pula para ver a tela
  await p.evaluate(alvo => {
    try { localStorage.setItem('idealicad_sec_dia', today()); } catch (e) {}
    ui.equipe = null; ui.passeio = null; if (S.prefs) S.prefs.secAuto = false; ui.sheet = null; try { closeSheet(); } catch (e) {}
    if (alvo && alvo !== 'financeiro' && alvo !== 'pedidos') { ui.tab = alvo; ui.sub = null; }
    render();
  }, alvoTab);
  await p.waitForTimeout(900);
  await p.evaluate(() => { try { if (ui.sheet) { ui.sheet = null; closeSheet(); } } catch (e) {} const f = document.getElementById('festa'); if (f) f.remove(); ui.tut = null; const t0 = document.getElementById('tut'); if (t0) t0.remove(); });
  await p.waitForTimeout(400);
}

(async () => {
  const srv = await servidor();
  const b = await chromium.launch();

  // ---------- A) Producao (kanban): "criado dd/mm" ----------
  for (const cel of [false, true]) {
    const c = await b.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1366, height: 850 }, hasTouch: cel, isMobile: cel });
    const p = await c.newPage();
  await abre(p, '#/pedidos', semente());
    const k = await p.evaluate(() => {
      const cards = [].slice.call(document.querySelectorAll('.kcard'));
      return { n: cards.length, semCriado: cards.filter(x => !/criado \d\d\/\d\d/.test(x.textContent)).length,
        antigo: cards.filter(x => /criado \d\d\/\d\d\/\d\d\d\d/.test(x.textContent)).length, textos: cards.map(x => x.textContent.slice(0, 120)) };
    });
    checa((cel ? 'cel' : 'pc') + ': kanban tem cartoes', k.n > 0);
    checa((cel ? 'cel' : 'pc') + ': todo cartao mostra "criado dd/mm"', k.n > 0 && k.semCriado === 0);
    const finHoje = await p.evaluate(() => { S.pedidos.forEach(x => { x.recebido = '2025-09-28'; }); render(); return 1; });
    const antigo = await p.evaluate(() => [].slice.call(document.querySelectorAll('.kcard')).filter(x => /criado \d\d\/\d\d\/\d\d\d\d/.test(x.textContent)).length);
    checa((cel ? 'cel' : 'pc') + ': ano aparece quando diferente do atual', antigo > 0);
    // cartao sem prazo: so "criado dd/mm", sem " · " sobrando
    const semPrazo = await p.evaluate(() => {
      const px = S.pedidos.filter(x => x.clienteId === 'c1' && x.paciente === 'F.X.')[0];
      px.prazo = null; render();
      const card = [].slice.call(document.querySelectorAll('.kcard')).filter(x => x.textContent.indexOf('F.X.') >= 0)[0];
      const txt = card ? card.textContent : '';
      return { tem: /criado \d\d\/\d\d/.test(txt), sobra: txt.indexOf('·') >= 0 || /prazo/.test(txt) };
    });
    checa((cel ? 'cel' : 'pc') + ': cartao sem prazo mostra so "criado dd/mm" (sem " · " sobrando)', semPrazo.tem && !semPrazo.sobra);
    await p.evaluate(() => { const px = S.pedidos.filter(x => x.clienteId === 'c1' && x.paciente === 'F.X.')[0]; px.prazo = '2026-12-22'; render(); });
    await p.evaluate(() => { S.pedidos.forEach(x => { x.recebido = new Date().toISOString().slice(0, 10); }); render(); const e = document.getElementById('toast'); if (e) e.hidden = true; });
    await p.waitForTimeout(3200);
    await p.evaluate(() => { const e = document.getElementById('toast'); if (e) e.hidden = true; const f = document.getElementById('festa'); if (f) f.remove(); });
    await p.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-kanban-cel.png' : 'bia-kanban-pc.png'), fullPage: cel });
    await c.close();
  }

  // ---------- B) Financeiro: janela da Bia (usuario comum) ----------
  for (const cel of [false, true]) {
    const c = await b.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1366, height: 850 }, hasTouch: cel, isMobile: cel });
    const p = await c.newPage();
    await abre(p, '#/financeiro', semente());
    await p.waitForSelector('#bia-fin', { timeout: 8000 });
    // digitação termina sozinha
    await p.waitForFunction(() => {
      const e = document.getElementById('bia-fin-txt'); if (!e) return false;
      return e.textContent === e.getAttribute('data-tx');
    }, null, { timeout: 10000 });
    const r = await p.evaluate(() => {
      const fin = document.getElementById('bia-fin');
      const tx = document.getElementById('bia-fin-txt').textContent;
      const blocks = [].slice.call(fin.querySelectorAll('.li'));
      const tags = [].slice.call(fin.querySelectorAll('.tag')).map(x => x.textContent.trim());
      const semTel = /Cadastre o WhatsApp do cliente/.test(fin.textContent) && !![].slice.call(fin.querySelectorAll('button')).filter(x => x.disabled && /WhatsApp/.test(x.textContent)).length;
      const ouvir = !![].slice.call(fin.querySelectorAll('button')).filter(x => /Ouvir/.test(x.textContent)).length;
      const temPix = /Chave: 3199999-9999/.test(fin.textContent);
      const pos = getComputedStyle(fin).position;
      const nomeCadista = /Cadista Teste/.test(fin.textContent);
      return { tx, blocks: blocks.length, tags, semTel, ouvir, temPix, pos, nomeCadista,
        ordem: blocks.map(x => (x.querySelector('b') || {}).textContent || ''),
        pagamento: [].slice.call(fin.querySelectorAll('button')).filter(x => /Registrar pagamento/.test(x.textContent)).length,
        extrato: [].slice.call(fin.querySelectorAll('button')).filter(x => /Extrato/.test(x.textContent)).length,
        copiar: [].slice.call(fin.querySelectorAll('button')).filter(x => /Copiar mensagem/.test(x.textContent)).length };
    });
    if(!cel)console.log('DEBUG tx='+r.tx+' | ordem='+JSON.stringify(r.ordem)+' | tags='+JSON.stringify(r.tags));
    const tagnums = r.tags.map(x => parseInt(x, 10)).filter(x => !isNaN(x));
    checa((cel ? 'cel' : 'pc') + ': resumo fala total e o mais atrasado', /a receber de 3 clientes/.test(r.tx) && /O mais atrasado é Dr\. Fernando Dias/.test(r.tx) && new RegExp('R\\$\\s?90,00 há ' + tagnums[0] + ' dia').test(r.tx));
    checa((cel ? 'cel' : 'pc') + ': 3 blocos (um por cliente)', r.blocks === 3);
    checa((cel ? 'cel' : 'pc') + ': ordem do mais atrasado para o mais recente', r.ordem[0].indexOf('Fernando') >= 0 && r.ordem[1].indexOf('Azenha') >= 0 && r.ordem[2].indexOf('Paula') >= 0);
    checa((cel ? 'cel' : 'pc') + ': etiquetas de idade (3 idades, do maior para o menor)', tagnums.length === 3 && tagnums[0] > tagnums[1] && tagnums[1] > tagnums[2]);
    checa((cel ? 'cel' : 'pc') + ': cliente sem telefone mostra dica e botao cinza', r.semTel);
    checa((cel ? 'cel' : 'pc') + ': botao Ouvir', r.ouvir);
    checa((cel ? 'cel' : 'pc') + ': chave Pix do usuario na mensagem (sem chave fixa no codigo)', r.temPix);
    checa((cel ? 'cel' : 'pc') + ': nome do cadista vem do perfil', r.nomeCadista);
    checa((cel ? 'cel' : 'pc') + ': botoes Copiar / WhatsApp / Registrar pagamento / Extrato por cliente', r.copiar === 3 && r.pagamento === 3 && r.extrato === 3);
    checa((cel ? 'cel' : 'pc') + ': janela nao flutuante (nao cobre os botoes)', r.pos === 'static');
    // print com a mensagem sugerida (antes de trocar)
    await p.evaluate(() => { const e = document.getElementById('toast'); if (e) e.hidden = true; });
    await p.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-fin-cel.png' : 'bia-fin-pc.png'), fullPage: true });
    // mensagem sugerida pela idade: Fernando (40d) = Firme, Azenha (22d) = 2o aviso, Paula (10d) = Gentil
    const sug = await p.evaluate(() => ({ a: ui.biaMsg['c1'], b: ui.biaMsg['c2'], c: ui.biaMsg['c3'] }));
    checa((cel ? 'cel' : 'pc') + ': mensagem sugerida pela idade da divida', sug.a === 'firme' && sug.b === 'aviso' && sug.c === 'gentil');
    // troca de mensagem
    await p.evaluate(() => { ui.biaMsg['c3'] = 'aviso'; render(); });
    const trocou = await p.evaluate(() => ui.biaMsg['c3'] === 'aviso' && /Segundo aviso/.test(document.getElementById('bia-fin').textContent));
    checa((cel ? 'cel' : 'pc') + ': pode escolher outra mensagem', trocou);
    if (cel) {
      const vis = await p.evaluate(() => {
        const btns = [].slice.call(document.querySelectorAll('#bia-fin button')).filter(x => /Registrar pagamento/.test(x.textContent));
        btns[0].scrollIntoView({ block: 'center' });
        const b1 = btns[0].getBoundingClientRect();
        const doc = document.querySelector('.sheet, nav.bottom-nav, nav');
        const navb = doc ? doc.getBoundingClientRect() : null;
        return { dentro: b1.top >= 0 && b1.bottom <= window.innerHeight, nav: navb ? (b1.bottom <= navb.top || b1.top >= navb.bottom) : true };
      });
      checa('cel: botao do pagamento visivel e sem cobrir a navegacao', vis.dentro && vis.nav);
    }
    // registrar pagamento "ao vivo": Paula paga tudo -> sai da lista sem recarregar
    const vivo = await p.evaluate(async () => {
      const ids = S.pedidos.filter(x => x.clienteId === 'c3' && x.status === 'finalizado').map(x => x.id);
      const pg = { id: 'pg2', user_id: 'u1', cliente_id: 'c3', valor: 90, data: new Date().toISOString().slice(0, 10), forma: 'pix', deleted_at: null, pedidos: ids };
      S.pagamentos.push(pg);
      S.pedidos.filter(x => x.clienteId === 'c3' && x.status === 'finalizado').forEach(x => { x.pago = pg.data; x.pagamentoId = pg.id; });
      await save();
      render();
      const fin = document.getElementById('bia-fin');
      const tx = fin ? document.getElementById('bia-fin-txt').textContent : '';
      const nomes = fin ? [].slice.call(fin.querySelectorAll('.li b')).map(x => x.textContent).join('|') : '';
      return { some: !!fin, tx, nomes };
    });
    await p.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
    // festejos de pagamento e folhas abertas atrapalham o clique: limpa antes
    await p.evaluate(() => { try { ui.sheet = null; closeSheet(); } catch (e) {} const f = document.getElementById('festa'); if (f) f.remove(); });
    await p.waitForTimeout(1200);
    await p.evaluate(() => { const f = document.getElementById('festa'); if (f) f.remove(); });
    const vivo2 = await p.evaluate(() => ({ tx: document.getElementById('bia-fin-txt').textContent, nomes: [].slice.call(document.querySelectorAll('#bia-fin .li b')).map(x => x.textContent).join('|') }));
    checa((cel ? 'cel' : 'pc') + ': janela atualiza ao vivo depois do pagamento', vivo2.tx.indexOf('a receber de 2 clientes') >= 0 && vivo2.nomes.indexOf('Paula') < 0);
    await p.evaluate(() => { const e = document.getElementById('toast'); if (e) e.hidden = true; });
    await p.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-fin-pag-cel.png' : 'bia-fin-pag-pc.png'), fullPage: true });
    // fechar: some e nao volta no mesmo dia
    await p.click('#bia-fin [data-a="biaFinFechar"]');
    const fechou = await p.evaluate(() => {
      const d = new Date(); const local = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      return !document.getElementById('bia-fin') && localStorage.getItem('ideali_biafin') === local;
    });
    checa((cel ? 'cel' : 'pc') + ': Fechar guarda no localStorage do dia', fechou);
    // fechada: botao pequeno "Abrir a Bia" no lugar, embaixo do Total a receber
    const botao = await p.evaluate(() => {
      const b = document.querySelector('[data-a="biaFinAbrir"]');
      if (!b) return { tem: false };
      const cards = [].slice.call(document.querySelectorAll('section.card'));
      const dc = cards.filter(x => /Total a receber/.test(x.textContent))[0];
      const dep = (a, c) => !!(a && c && a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
      return { tem: true, txt: b.textContent.trim(), depois: dc ? dep(dc, b) : false, visivel: b.getBoundingClientRect().height > 0 };
    });
    checa((cel ? 'cel' : 'pc') + ': fechada, botao pequeno aparece', botao.tem && botao.visivel);
    checa((cel ? 'cel' : 'pc') + ': botao diz "Abrir a Bia"', botao.tem && botao.txt.indexOf('Abrir a Bia') >= 0);
    checa((cel ? 'cel' : 'pc') + ': botao embaixo do Total a receber', botao.tem && botao.depois);
    // clicar reabre a janela e limpa a chave
    await p.click('[data-a="biaFinAbrir"]');
    const reabriu = await p.evaluate(() => !!document.getElementById('bia-fin') && (function(){ try { return localStorage.getItem('ideali_biafin') === null; } catch (e) { return false; } })());
    checa((cel ? 'cel' : 'pc') + ': clique reabre a janela e limpa ideali_biafin', reabriu);
    await p.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
    checa((cel ? 'cel' : 'pc') + ': reaberta, resumo digita de novo', (await p.evaluate(() => document.getElementById('bia-fin-txt').textContent)).indexOf('a receber de ' + (cel ? '2' : '2') + ' clientes') >= 0 || (await p.evaluate(() => document.getElementById('bia-fin-txt').textContent)).indexOf('a receber de') >= 0);
    // fecha de novo para os testes de reload do mesmo dia (tira o banner de atualizacao do meio)
    await p.evaluate(() => { const u = document.getElementById('upd'); if (u) u.remove(); });
    await p.click('#bia-fin [data-a="biaFinFechar"]');
    await p.waitForTimeout(250);
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForFunction('window.S && S.sessao && window.ui && ui.dadosOk', null, { timeout: 15000 });
    await p.evaluate(() => { ui.equipe = null; ui.passeio = null; render(); });
    await p.waitForTimeout(600);
    const naoVolta = await p.evaluate(() => !document.getElementById('bia-fin') && !!document.querySelector('[data-a="biaFinAbrir"]'));
    checa((cel ? 'cel' : 'pc') + ': nao reabre no mesmo dia (e mostra o botao)', naoVolta);
    await p.evaluate(() => { try { localStorage.removeItem('ideali_biafin'); } catch (e) {} });
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForFunction('window.S && S.sessao && window.ui && ui.dadosOk', null, { timeout: 15000 });
    await p.evaluate(() => { ui.equipe = null; ui.passeio = null; render(); });
    await p.waitForSelector('#bia-fin', { timeout: 8000 });
    checa((cel ? 'cel' : 'pc') + ': limpo o dia, reabre no outro dia', true);
    const semInove = await p.evaluate(() => document.body.innerText.indexOf('Inove') < 0);
    checa((cel ? 'cel' : 'pc') + ': nada da Inove para o usuario comum', semInove);
    await c.close();
  }

  // ---------- C) conta master: mesma janela ----------
  const fixMaster = semente();
  fixMaster.rpc = { sou_admin: 'function(){return true;}' };
  const cm = await b.newContext({ viewport: { width: 1366, height: 850 } });
  const pm = await cm.newPage();
  await abre(pm, '#/financeiro', fixMaster);
  const masterTem = await pm.waitForSelector('#bia-fin', { timeout: 8000 }).then(() => true).catch(() => false);
  checa('master: janela da Bia igual', masterTem);
  if (masterTem) {
    await pm.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
    const m = await pm.evaluate(() => document.getElementById('bia-fin-txt').textContent);
    checa('master: mesmo resumo', /a receber de 3 clientes/.test(m));
    await pm.screenshot({ path: path.join(__dirname, 'saida', 'bia-fin-master.png') });
  }
  await cm.close();

  // ---------- D) tela #/devendo: janela tambem aparece, embaixo do Total a receber ----------
  for (const cel of [false, true]) {
    const cd = await b.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1366, height: 850 }, hasTouch: cel, isMobile: cel });
    const pd = await cd.newPage();
    await abre(pd, '#/devendo', semente());
    const tem = await pd.waitForSelector('#bia-fin', { timeout: 8000 }).then(() => true).catch(() => false);
    checa((cel ? 'cel' : 'pc') + ' devendo: janela da Bia aparece', tem);
    if (tem) {
      await pd.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
      const dev = await pd.evaluate(() => {
        const fin = document.getElementById('bia-fin');
        const cards = [].slice.call(document.querySelectorAll('section.card'));
        const devCard = cards.filter(x => /Total a receber/.test(x.textContent))[0];
        const dep = (a, b) => !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        const mr = fin.getBoundingClientRect();
        return { depois: devCard ? dep(devCard, fin) : false, tx: document.getElementById('bia-fin-txt').textContent,
          visivel: mr.top >= 0 && mr.height > 0 };
      });
      checa((cel ? 'cel' : 'pc') + ' devendo: embaixo do Total a receber', dev.depois);
      checa((cel ? 'cel' : 'pc') + ' devendo: resumo digitando', /a receber de 3 clientes/.test(dev.tx));
      checa((cel ? 'cel' : 'pc') + ' devendo: janela visivel', dev.visivel);
      await pd.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-devendo-cel.png' : 'bia-devendo-pc.png'), fullPage: true });
      // ciclo fechado -> botao -> reabrir tambem vale na #/devendo
      await pd.click('#bia-fin [data-a="biaFinFechar"]');
      const ciclo = await pd.evaluate(() => {
        const b = document.querySelector('[data-a="biaFinAbrir"]');
        if (!b) return { btn: false };
        const cards = [].slice.call(document.querySelectorAll('section.card'));
        const dc = cards.filter(x => /Total a receber/.test(x.textContent))[0];
        const dep = (a, c) => !!(a && c && a.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { btn: true, depois: dc ? dep(dc, b) : false };
      });
      checa((cel ? 'cel' : 'pc') + ' devendo: fechada, botao aparece', !!ciclo.btn);
      checa((cel ? 'cel' : 'pc') + ' devendo: botao embaixo do Total a receber', !!ciclo.depois);
      await pd.click('[data-a="biaFinAbrir"]');
      const volta = await pd.evaluate(() => !!document.getElementById('bia-fin') && (function(){ try { return localStorage.getItem('ideali_biafin') === null; } catch (e) { return false; } })());
      checa((cel ? 'cel' : 'pc') + ' devendo: botao reabre a janela e limpa a chave', volta);
    }
    await cd.close();
  }

  await b.close();
  srv.close();
  console.log('\n' + (falhas.length ? 'FALHOU ' + falhas.length + ' de ' : 'Tudo ok: ') + (falhas.length ? ': ' + falhas.join(' | ') : ''));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error('ERRO: ' + (e && e.message)); process.exit(1); });
