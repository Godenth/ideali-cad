// Janela da Bia (chat estilo Agentes de IA) em "Quem esta devendo"/Financeiro + data de criacao no cartao da Producao.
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
        { id: 'c3', user_id: 'u1', nome: 'Dra. Paula Reis', telefone: '31977776666', tipo: 'dentista', deleted_at: null },
        { id: 'c4', user_id: 'u1', nome: 'Dr. Ricardo .', telefone: '31966665555', tipo: 'dentista', deleted_at: null }
      ],
      dentistas: [], tipos_trabalho: [
        { id: 't1', user_id: 'u1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 30, ativo: true, deleted_at: null }
      ],
      precos_cliente: [], faixas_desconto: [],
      pagamentos: [
        { id: 'pg1', user_id: 'u1', cliente_id: 'c2', valor: 20, data: menos(60), forma: 'pix', deleted_at: null, pedidos: [] }
      ],
      pedidos: [
        rowPedido({ numero: 10, user_id: 'u1', cliente_id: 'c1', paciente: 'A.S.', elementos: [11], tipo_trabalho_id: 't1', valor: 90, status: 'finalizado', recebido_em: menos(40), enviado_em: menos(40), prazo: menos(38) }),
        rowPedido({ numero: 11, user_id: 'u1', cliente_id: 'c2', paciente: 'B.T.', elementos: [12], tipo_trabalho_id: 't1', valor: 60, status: 'finalizado', recebido_em: menos(22), enviado_em: menos(22), prazo: menos(20) }),
        rowPedido({ numero: 12, user_id: 'u1', cliente_id: 'c3', paciente: 'C.U.', elementos: [13], tipo_trabalho_id: 't1', valor: 30, status: 'finalizado', recebido_em: menos(10), enviado_em: menos(10), prazo: menos(8) }),
        rowPedido({ numero: 13, user_id: 'u1', cliente_id: 'c3', paciente: 'D.V.', elementos: [14], tipo_trabalho_id: 't1', valor: 30, status: 'finalizado', recebido_em: menos(5), enviado_em: menos(5), prazo: menos(3) }),
        rowPedido({ numero: 14, user_id: 'u1', cliente_id: 'c3', paciente: 'E.W.', elementos: [15], tipo_trabalho_id: 't1', valor: 30, status: 'finalizado', recebido_em: hj, prazo: menos(-2) }),
        // pedido sem dente (placa): elementos vazios, com itens
        rowPedido({ numero: 40, user_id: 'u1', cliente_id: 'c4', paciente: 'R.T.', elementos: [], tipo_trabalho_id: 't1', valor: 45, status: 'finalizado', recebido_em: menos(50), enviado_em: menos(50), prazo: menos(48), itens: [{ d: 15, t: 't1' }, { d: 16, t: 't1' }] }),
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
  // primeira entrada do usuario: apresentacao da equipe, recados do dia, tutorial — pula tudo
  await p.evaluate(alvo => {
    try { localStorage.setItem('idealicad_sec_dia', today()); } catch (e) {}
    ui.equipe = null; ui.passeio = null; ui.tut = null; if (S.prefs) S.prefs.secAuto = false; ui.sheet = null; try { closeSheet(); } catch (e) {}
    if (alvo && alvo !== 'financeiro' && alvo !== 'pedidos') { ui.tab = alvo; ui.sub = null; }
    render();
  }, alvoTab);
  await p.waitForTimeout(900);
  await p.evaluate(() => { try { if (ui.sheet) { ui.sheet = null; closeSheet(); } } catch (e) {} const f = document.getElementById('festa'); if (f) f.remove(); ui.tut = null; const t0 = document.getElementById('tut'); if (t0) t0.remove(); const u2 = document.getElementById('upd'); if (u2) u2.remove(); });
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
      return { n: cards.length, semCriado: cards.filter(x => !/criado \d\d\/\d\d/.test(x.textContent)).length };
    });
    checa((cel ? 'cel' : 'pc') + ': kanban tem cartoes', k.n > 0);
    checa((cel ? 'cel' : 'pc') + ': todo cartao mostra "criado dd/mm"', k.n > 0 && k.semCriado === 0);
    await p.evaluate(() => { S.pedidos.forEach(x => { x.recebido = '2025-09-28'; }); render(); });
    const antigo = await p.evaluate(() => [].slice.call(document.querySelectorAll('.kcard')).filter(x => /criado \d\d\/\d\d\/\d\d\d\d/.test(x.textContent)).length);
    checa((cel ? 'cel' : 'pc') + ': ano aparece quando diferente do atual', antigo > 0);
    const semPrazo = await p.evaluate(() => {
      const px = S.pedidos.filter(x => x.clienteId === 'c1' && x.paciente === 'F.X.')[0];
      px.prazo = null; render();
      const card = [].slice.call(document.querySelectorAll('.kcard')).filter(x => x.textContent.indexOf('F.X.') >= 0)[0];
      const txt = card ? card.textContent : '';
      return { tem: /criado \d\d\/\d\d/.test(txt), sobra: txt.indexOf('·') >= 0 || /prazo/.test(txt) };
    });
    checa((cel ? 'cel' : 'pc') + ': cartao sem prazo mostra so "criado dd/mm" (sem " · " sobrando)', semPrazo.tem && !semPrazo.sobra);
    await p.evaluate(() => { S.pedidos.forEach(x => { x.recebido = new Date().toISOString().slice(0, 10); }); render(); const e = document.getElementById('toast'); if (e) e.hidden = true; });
    await p.waitForTimeout(3200);
    await p.evaluate(() => { const e = document.getElementById('toast'); if (e) e.hidden = true; const f = document.getElementById('festa'); if (f) f.remove(); });
    await p.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-kanban-cel.png' : 'bia-kanban-pc.png'), fullPage: cel });
    await c.close();
  }

  // ---------- B) Financeiro: chat da Bia (usuario comum) ----------
  for (const cel of [false, true]) {
    const c = await b.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1366, height: 850 }, hasTouch: cel, isMobile: cel });
    const p = await c.newPage();
    await abre(p, '#/financeiro', semente());
    await p.waitForSelector('#bia-fin', { timeout: 8000 });
    await p.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
    const r = await p.evaluate(() => {
      const fin = document.getElementById('bia-fin');
      const tx = document.getElementById('bia-fin-txt').textContent;
      const rows = [].slice.call(fin.querySelectorAll('.bia-lista .ia-li'));
      const nomes = rows.map(x => { const b = x.querySelector('b'); return b ? b.textContent : ''; });
      const nums = rows.map(x => { const m = /(\d+) dia/.exec(x.textContent); return m ? +m[1] : null; });
      const atalhos = [].slice.call(fin.querySelectorAll('.ia-cmd')).map(x => x.textContent.trim());
      const form = !!fin.querySelector('form[data-form="iaPerg"][data-g="fin"]');
      const char = fin.querySelector('img.zchar');
      const pos = getComputedStyle(fin).position;
      return { tx, nomes, nums, atalhos, form, pos,
        charVisivel: char ? getComputedStyle(char).display !== 'none' : false,
        zapbPad: getComputedStyle(fin.querySelector('.zap-b')).paddingRight };
    });
    checa((cel ? 'cel' : 'pc') + ': abre falando (resumo no balao)', /a receber de 4 clientes/.test(r.tx) && /O mais atrasado é Dr\. Ricardo, há \d+ dias\./.test(r.tx));
    checa((cel ? 'cel' : 'pc') + ': lista com uma linha por cliente (4)', r.nomes.length === 4);
    checa((cel ? 'cel' : 'pc') + ': ordem do mais atrasado para o mais recente', r.nomes[0].indexOf('Ricardo') >= 0 && r.nomes[1].indexOf('Fernando') >= 0 && r.nomes[2].indexOf('Azenha') >= 0 && r.nomes[3].indexOf('Paula') >= 0);
    checa((cel ? 'cel' : 'pc') + ': etiqueta de dias em ordem decrescente', r.nums[0] > r.nums[1] && r.nums[1] > r.nums[2] && r.nums[2] > r.nums[3]);
    checa((cel ? 'cel' : 'pc') + ': atalhos (Quem cobrar hoje / Resumo do mes / Registrar pagamento / Ouvir)', /Quem cobrar hoje/.test(r.atalhos.join('|')) && /Resumo do mês/.test(r.atalhos.join('|')) && /Registrar pagamento/.test(r.atalhos.join('|')) && /Ouvir/.test(r.atalhos.join('|')));
    checa((cel ? 'cel' : 'pc') + ': campo de texto igual ao da pagina Agentes (form iaPerg do fin)', r.form);
    checa((cel ? 'cel' : 'pc') + ': janela nao flutuante (nao empurra a pagina: altura propria)', r.pos === 'static');
    if (cel) checa('cel: ilustracao grande escondida (so a foto no cabecalho)', !r.charVisivel && r.zapbPad === '16px');
    else checa('pc: ilustracao grande da Bia aparece', r.charVisivel);
    // cobrar o Ricardo (pedido sem dente): mensagem pronta no tom firme, "2 elementos", nome sem " ."
    await p.evaluate(() => { const bx = [].slice.call(document.querySelectorAll('.bia-lista .ia-li')).filter(x => x.textContent.indexOf('Ricardo') >= 0)[0]; bx.querySelector('[data-a="biaCobrar"]').click(); });
    await p.waitForSelector('.bia-cob .msg-txt', { timeout: 5000 });
    const cob1 = await p.evaluate(() => {
      const mt = document.querySelector('.bia-cob .msg-txt').textContent;
      const chips = [].slice.call(document.querySelectorAll('.bia-cob [data-a="biaMsgSel"]')).map(x => x.textContent.trim());
      const atos = [].slice.call(document.querySelectorAll('.bia-cob .msg-acts .btn')).map(x => x.textContent.trim());
      const waDes = [].slice.call(document.querySelectorAll('.bia-cob .msg-acts .btn')).filter(x => /WhatsApp/.test(x.textContent) && x.disabled).length;
      return { mt: mt, chips: chips, atos: atos, waDes: waDes };
    });
    checa((cel ? 'cel' : 'pc') + ': clicar Cobrar abre a mensagem pronta (tom firme pela idade)', cob1.mt.indexOf('Olá, Dr. Ricardo!') === 0 && /Precisamos regularizar/.test(cob1.mt) && /entregue há \d+ dia/.test(cob1.mt));
    checa((cel ? 'cel' : 'pc') + ': pedido sem dente mostra "2 elementos" (nunca "dentes — —")', cob1.mt.indexOf('2 elementos') >= 0 && cob1.mt.indexOf('dentes —') < 0 && !/dentes\s+elementos/.test(cob1.mt));
    checa((cel ? 'cel' : 'pc') + ': nome sem " ." sobrando', cob1.mt.indexOf(' .') < 0);
    checa((cel ? 'cel' : 'pc') + ': chips de tom Gentil/2º aviso/Firme', cob1.chips.join('|') === 'Gentil|2º aviso|Firme');
    checa((cel ? 'cel' : 'pc') + ': Copiar · WhatsApp · Registrar pagamento · Extrato dentro do balao', cob1.atos.join('|').indexOf('Copiar') >= 0 && cob1.atos.join('|').indexOf('WhatsApp') >= 0 && cob1.atos.join('|').indexOf('Registrar pagamento') >= 0 && cob1.atos.join('|').indexOf('Extrato') >= 0);
    // trocar o tom no mesmo balao
    await p.evaluate(() => document.querySelector('.bia-cob [data-a="biaMsgSel"][data-v="aviso"]').click());
    const cob2 = await p.evaluate(() => document.querySelector('.bia-cob .msg-txt').textContent);
    checa((cel ? 'cel' : 'pc') + ': troca de tom atualiza o mesmo balao (2º aviso)', /Segundo aviso/.test(cob2) && cob2.indexOf('Olá, Dr. Ricardo!') === 0);
    // cliente sem telefone: WhatsApp cinza
    await p.evaluate(() => { const bx = [].slice.call(document.querySelectorAll('.bia-lista .ia-li')).filter(x => x.textContent.indexOf('Fernando') >= 0)[0]; bx.querySelector('[data-a="biaCobrar"]').click(); });
    const cob3 = await p.evaluate(() => { const ds = [].slice.call(document.querySelectorAll('.bia-cob .msg-acts .btn')).filter(x => /WhatsApp/.test(x.textContent)); return { n: ds.length, des: ds.filter(x => x.disabled).length, mt: document.querySelector('.bia-cob .msg-txt').textContent }; });
    checa((cel ? 'cel' : 'pc') + ': cliente sem telefone: WhatsApp cinza (1 por vez)', cob3.n === 1 && cob3.des === 1);
    // atalhos respondem em baloes
    await p.evaluate(() => document.querySelector('[data-a="biaHoje"]').click());
    await p.waitForTimeout(400);
    const hoje = await p.evaluate(() => { const z = [].slice.call(document.querySelectorAll('#zap-b .zb.ia-ag')); return z.map(x => x.textContent).join('|'); });
    checa((cel ? 'cel' : 'pc') + ': "Quem cobrar hoje" responde com os >30 dias', /mais de 30 dias/.test(hoje) && /Ricardo/.test(hoje) && /Fernando/.test(hoje));
    await p.evaluate(() => document.querySelector('[data-a="biaMes"]').click());
    await p.waitForTimeout(400);
    const mes = await p.evaluate(() => { const z = [].slice.call(document.querySelectorAll('#zap-b .zb.ia-ag')); return z.map(x => x.textContent).join('|'); });
    checa((cel ? 'cel' : 'pc') + ': "Resumo do mes" responde com faturado/recebido/em aberto', /Este mês: faturado/.test(mes) && /recebido/.test(mes) && /em aberto/.test(mes));
    // registrar pagamento "ao vivo": Paula paga tudo -> sai da lista sem recarregar
    const vivo = await p.evaluate(async () => {
      const ids = S.pedidos.filter(x => x.clienteId === 'c3' && x.status === 'finalizado').map(x => x.id);
      const pg = { id: 'pg2', user_id: 'u1', cliente_id: 'c3', valor: 90, data: new Date().toISOString().slice(0, 10), forma: 'pix', deleted_at: null, pedidos: ids };
      S.pagamentos.push(pg);
      S.pedidos.filter(x => x.clienteId === 'c3' && x.status === 'finalizado').forEach(x => { x.pago = pg.data; x.pagamentoId = pg.id; });
      await save(); render();
      return 1;
    });
    await p.waitForTimeout(700);
    const vivo2 = await p.evaluate(() => ({ tx: document.getElementById('bia-fin-txt').textContent, nomes: [].slice.call(document.querySelectorAll('.bia-lista .ia-li b')).map(x => x.textContent).join('|') }));
    checa((cel ? 'cel' : 'pc') + ': atualiza ao vivo depois do pagamento (3 clientes, Paula sai)', /a receber de 3 clientes/.test(vivo2.tx) && vivo2.nomes.indexOf('Paula') < 0);
    // Ouvir
    const ouv = await p.evaluate(() => { const bt = [].slice.call(document.querySelectorAll('#bia-fin .ia-cmd')).filter(x => /Ouvir/.test(x.textContent)); return bt.length === 1; });
    checa((cel ? 'cel' : 'pc') + ': botao Ouvir', ouv);
    await p.evaluate(() => { const e = document.getElementById('toast'); if (e) e.hidden = true; });
    await p.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-fin-cel.png' : 'bia-fin-pc.png'), fullPage: true });
    // fechar -> botao "Falar com a Bia" -> reabrir e limpar a chave
    await p.evaluate(() => { const u = document.getElementById('upd'); if (u) u.remove(); });
    await p.evaluate(() => document.querySelector('#bia-fin [data-a="biaFinFechar"]').click());
    const fechou = await p.evaluate(() => {
      const d = new Date(); const local = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      return !document.getElementById('bia-fin') && localStorage.getItem('ideali_biafin') === local && !!document.querySelector('[data-a="biaFinAbrir"]');
    });
    checa((cel ? 'cel' : 'pc') + ': Fechar guarda no localStorage do dia e mostra botao', fechou);
    const rotulo = await p.evaluate(() => (document.querySelector('[data-a="biaFinAbrir"]') || {}).textContent || '');
    checa((cel ? 'cel' : 'pc') + ': botao de reabrir diz "Falar com a Bia"', rotulo.indexOf('Falar com a Bia') >= 0);
    await p.evaluate(() => document.querySelector('[data-a="biaFinAbrir"]').click());
    const reabriu = await p.evaluate(() => !!document.getElementById('bia-fin') && (function(){ try { return localStorage.getItem('ideali_biafin') === null; } catch (e) { return false; } })());
    checa((cel ? 'cel' : 'pc') + ': reabrir limpa ideali_biafin', reabriu);
    await p.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
    // fecha de novo para os testes de reload do mesmo dia
    await p.evaluate(() => { const u = document.getElementById('upd'); if (u) u.remove(); });
    await p.evaluate(() => document.querySelector('#bia-fin [data-a="biaFinFechar"]').click());
    await p.waitForTimeout(250);
    await p.reload({ waitUntil: 'networkidle' });
    await p.waitForFunction('window.S && S.sessao && window.ui && ui.dadosOk', null, { timeout: 15000 });
    await p.evaluate(() => { ui.equipe = null; ui.passeio = null; render(); });
    await p.waitForTimeout(600);
    const naoVolta = await p.evaluate(() => !document.getElementById('bia-fin') && !!document.querySelector('[data-a="biaFinAbrir"]'));
    checa((cel ? 'cel' : 'pc') + ': nao reabre no mesmo dia (botao fica)', naoVolta);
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
    checa('master: mesmo resumo', /a receber de 4 clientes/.test(m));
    await pm.screenshot({ path: path.join(__dirname, 'saida', 'bia-fin-master.png') });
  }
  await cm.close();

  // ---------- D) tela #/devendo: chat tambem aparece, embaixo do Total a receber ----------
  for (const cel of [false, true]) {
    const cd = await b.newContext({ viewport: cel ? { width: 390, height: 844 } : { width: 1366, height: 850 }, hasTouch: cel, isMobile: cel });
    const pd = await cd.newPage();
    await abre(pd, '#/devendo', semente());
    const tem = await pd.waitForSelector('#bia-fin', { timeout: 8000 }).then(() => true).catch(() => false);
    checa((cel ? 'cel' : 'pc') + ' devendo: chat da Bia aparece', tem);
    if (tem) {
      await pd.waitForFunction(() => { const e = document.getElementById('bia-fin-txt'); return e && e.textContent === e.getAttribute('data-tx'); }, null, { timeout: 10000 });
      const dev = await pd.evaluate(() => {
        const fin = document.getElementById('bia-fin');
        const cards = [].slice.call(document.querySelectorAll('section.card'));
        const devCard = cards.filter(x => /Total a receber/.test(x.textContent))[0];
        const dep = (a, b) => !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { depois: devCard ? dep(devCard, fin) : false, tx: document.getElementById('bia-fin-txt').textContent,
          rows: fin.querySelectorAll('.bia-lista .ia-li').length, visivel: fin.getBoundingClientRect().height > 0 };
      });
      checa((cel ? 'cel' : 'pc') + ' devendo: embaixo do Total a receber', dev.depois);
      checa((cel ? 'cel' : 'pc') + ' devendo: resumo e lista (4 clientes)', /a receber de 4 clientes/.test(dev.tx) && dev.rows === 4);
      checa((cel ? 'cel' : 'pc') + ' devendo: janela visivel', dev.visivel);
      await pd.screenshot({ path: path.join(__dirname, 'saida', cel ? 'bia-devendo-cel.png' : 'bia-devendo-pc.png'), fullPage: true });
      // ciclo fechado -> botao -> reabrir tambem vale na #/devendo
      await pd.evaluate(() => { const u = document.getElementById('upd'); if (u) u.remove(); });
      await pd.click('#bia-fin [data-a="biaFinFechar"]');
      const ciclo = await pd.evaluate(() => {
        const bx = document.querySelector('[data-a="biaFinAbrir"]');
        if (!bx) return { btn: false };
        const cards = [].slice.call(document.querySelectorAll('section.card'));
        const dc = cards.filter(x => /Total a receber/.test(x.textContent))[0];
        const dep = (a, c2) => !!(a && c2 && a.compareDocumentPosition(c2) & Node.DOCUMENT_POSITION_FOLLOWING);
        return { btn: true, depois: dc ? dep(dc, bx) : false, txt: bx.textContent };
      });
      checa((cel ? 'cel' : 'pc') + ' devendo: fechada, botao aparece embaixo do Total', !!ciclo.btn && !!ciclo.depois && /Falar com a Bia/.test(ciclo.txt));
      await pd.click('[data-a="biaFinAbrir"]');
      const volta = await pd.evaluate(() => !!document.getElementById('bia-fin') && (function(){ try { return localStorage.getItem('ideali_biafin') === null; } catch (e) { return false; } })());
      checa((cel ? 'cel' : 'pc') + ' devendo: botao reabre o chat e limpa a chave', volta);
    }
    await cd.close();
  }

  await b.close();
  srv.close();
  console.log('\n' + (falhas.length ? 'FALHOU ' + falhas.length + ' de ' : 'Tudo ok: ') + (falhas.length ? ': ' + falhas.join(' | ') : ''));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error('ERRO: ' + (e && e.message)); process.exit(1); });
