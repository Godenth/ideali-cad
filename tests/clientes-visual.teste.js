// Tela #/clientes do Ideali CAD: teste visual com banco de mentira (sem tocar na produção).
// Uso: node tests/clientes-visual.teste.js  — os prints ficam em tests/saida/
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORTA = 8823;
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
  const A = new Date().getFullYear();
  const MES = m => A + '-' + ('0' + m).slice(-2);
  const dia = (m, d) => MES(m) + '-' + ('0' + d).slice(-2);
  // 17 clientes: 11 laboratórios + 6 dentistas; 11 têm "Ana" no nome (paginação continua com a busca)
  var clis = [
    ['Lab. Ana Prótese', 'laboratorio', dia(11, 3)],
    ['Lab. Ana Materiais', 'laboratorio', dia(10, 5)],
    ['Lab. Ana Fresagem', 'laboratorio', dia(10, 12)],
    ['Lab. Ana Zircônia', 'laboratorio', dia(11, 19)],
    ['Lab. Ana Metal', 'laboratorio', dia(10, 20)],
    ['Lab. Ana Impressão', 'laboratorio', dia(12, 1)],
    ['Lab. Ana Digital', 'laboratorio', dia(11, 25)],
    ['Lab. Vitale', 'laboratorio', dia(10, 28)],
    ['Lab. Pérola', 'laboratorio', dia(3, 10)],
    ['Lab. Cristal', 'laboratorio', dia(12, 8)],
    ['Lab. Ultra Mold', 'laboratorio', dia(11, 11)],
    ['Dra. Ana Exemplo Souza', 'dentista', dia(12, 15)],
    ['Clínica Ana Exemplo', 'dentista', dia(12, 2)],
    ['Dra. Ana Lima', 'dentista', dia(11, 5)],
    ['Clínica Ana Clara', 'dentista', dia(12, 18)],
    ['Dr. Renato Alves', 'dentista', dia(2, 6)],
    ['Clínica Bem Estar', 'dentista', dia(1, 20)]
  ].map(function(c, i){
    return { id: 'c' + (i + 1), nome: c[0], tipo: c[1], criado_em: c[2],
      telefone: '(31) 9000' + ('0' + (i + 1)).slice(-2) + '-' + (1000 + i * 7),
      cidade: '', uf: '', email: '', observacoes: '', titulo: '', sobrenome: '', empresa: '', documento: '', deleted_at: null };
  });
  var tipos = [
    { id: 't1', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 90, ativo: true, deleted_at: null },
    { id: 't2', nome: 'Protocolo (superior ou inferior)', forma: 'trabalho', valor_padrao: 480, ativo: true, deleted_at: null }
  ];
  var pedidos = [
    rowPedido({ numero: 1, user_id: 'u1', cliente_id: 'c2', paciente: 'José Alves', elementos: [16], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(10, 6) }),
    rowPedido({ numero: 2, user_id: 'u1', cliente_id: 'c8', paciente: 'Marta Reis', elementos: [11], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(10, 14) }),
    rowPedido({ numero: 3, user_id: 'u1', cliente_id: 'c12', paciente: 'Carlos Nunes', elementos: [46], tipo_trabalho_id: 't1', valor: 180, recebido_em: dia(10, 27) }),
    rowPedido({ numero: 4, user_id: 'u1', cliente_id: 'c1', paciente: 'Rita Lobo', elementos: [], tipo_trabalho_id: 't2', valor: 480, recebido_em: dia(11, 3) }),
    rowPedido({ numero: 5, user_id: 'u1', cliente_id: 'c3', paciente: 'Pablo Melo', elementos: [21], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(11, 12) }),
    rowPedido({ numero: 6, user_id: 'u1', cliente_id: 'c13', paciente: 'Sara Dias', elementos: [36], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(11, 20) }),
    rowPedido({ numero: 7, user_id: 'u1', cliente_id: 'c1', paciente: 'José Alves', elementos: [26], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(11, 28) }),
    rowPedido({ numero: 8, user_id: 'u1', cliente_id: 'c10', paciente: 'Léo Braga', elementos: [], tipo_trabalho_id: 't2', valor: 480, recebido_em: dia(12, 2) }),
    rowPedido({ numero: 9, user_id: 'u1', cliente_id: 'c12', paciente: 'Carlos Nunes', elementos: [13], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(12, 5) }),
    rowPedido({ numero: 10, user_id: 'u1', cliente_id: 'c8', paciente: 'Marta Reis', elementos: [12], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(12, 10) }),
    rowPedido({ numero: 11, user_id: 'u1', cliente_id: 'c3', paciente: 'Pablo Melo', elementos: [22], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(12, 14) }),
    rowPedido({ numero: 12, user_id: 'u1', cliente_id: 'c17', paciente: 'Ivo Costa', elementos: [33], tipo_trabalho_id: 't1', valor: 90, recebido_em: dia(12, 18) })
  ];
  return {
    usuario: { id: 'u1', email: 'teste@ideali.com' },
    db: {
      perfis: [{ user_id: 'u1', nome: 'Teste', telefone: '(31) 90000-0000', preferencias: { passeio: 'off', tutSim: true, equipe: 'ok', boas: 'ok', secAuto: false, dicas: { u1107: 'ok' } } }],
      assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
      clientes: clis, tipos_trabalho: tipos, pedidos: pedidos
    }
  };
}

(async () => {
  fs.mkdirSync(path.join(__dirname, 'saida'), { recursive: true });
  const srv = await servidor();
  const navegador = await chromium.launch();
  const resultados = {};
  const saida = n => path.join(__dirname, 'saida', n);
  const fix = semente();
  let falhou = false;

  async function tela(p, cel){
    await preparar(p, fix);
    await p.goto('http://localhost:' + PORTA + '/app/#/clientes', { waitUntil: 'networkidle' });
    await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
    await p.waitForTimeout(400);
  }
  function marca(c, ok, detalhe){
    resultados[c] = { ok: !!ok, detalhe: detalhe || '' };
    if (!ok) falhou = true;
    console.log(ok ? 'ok   ' : 'FALHOU', c, detalhe ? '— ' + detalhe : '');
  }

  try {
    /* ===== Desktop 1366px ===== */
    const ctx = await navegador.newContext({ viewport: { width: 1366, height: 900 } });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(String(e)));
    await tela(p);

    // caso 1: ordem topo (Período -> lista -> painel) e sem card de mensagens
    const c1 = await p.evaluate(() => {
      const dds = [].slice.call(document.querySelectorAll('#cli-lista .dd-btn'));
      const ddPer = document.querySelector('#cli-lista .dd-btn[data-k="per"]');
      const li = document.getElementById('cli-lista'), dh = document.querySelector('.dash');
      const cab = document.querySelector('#cli-lista .between');
      const cards = document.querySelector('#cli-lista .card');
      const dep = (a, b) => !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      return {
        tem: dds.length === 3 && !!ddPer && !!li && !!dh, ordem: dep(cab, cards) && dep(cards, dh),
        ks: dds.map(x => x.getAttribute('data-k')).join(','), rotulo: ddPer ? ddPer.textContent : '',
        cta: !!document.querySelector('.msg-cta'),
        textoCta: document.getElementById('app').textContent.indexOf('Mensagens prontas para o WhatsApp')
      };
    });
    marca('1-topo-ordem', c1.tem && c1.ordem && c1.ks === 'cliTipo,cliOrd,per' && c1.rotulo.indexOf('Período') >= 0, 'ordem filtros→lista→painel, dropdowns ' + c1.ks);
    marca('1-sem-msg-cta', !c1.cta && c1.textoCta < 0, 'sem .msg-cta "Mensagens prontas para o WhatsApp"');
    await p.screenshot({ path: saida('cli-1-pc-topo-desktop.png') });

    // caso 2: página 1 com 17 clientes (contador agora é o número no título "Clientes 17")
    const c2 = await p.evaluate(() => {
      const lis = document.querySelectorAll('.card .list .li');
      const h2 = (document.querySelector('#cli-lista h2') || {}).textContent || '';
      const nums = [].slice.call(document.querySelectorAll('.pag .btn')).filter(b => /^\d+$/.test(b.textContent.trim()));
      const pri = document.querySelector('.pag .btn.pri'), prev = document.querySelector('.pag .btn[data-v="prev"]');
      return { n: lis.length, contador: h2.trim(), nums: nums.map(b => b.textContent.trim()),
        pri: pri ? pri.textContent.trim() : '', prevOff: prev ? prev.disabled : null };
    });
    marca('2-pagina1', c2.n === 10 && c2.contador === 'Clientes 17' && c2.nums.join(',') === '1,2' && c2.pri === '1' && c2.prevOff === true,
      'n=' + c2.n + ' contador="' + c2.contador + '" páginas=' + c2.nums.join(',') + ' pri=' + c2.pri + ' prevOff=' + c2.prevOff);
    await p.screenshot({ path: saida('cli-2-pc-pagina1-desktop.png') });

    // caso 3: página 2
    await p.click('.pag .btn[data-v="2"]');
    await p.waitForTimeout(350);
    const c3 = await p.evaluate(() => {
      const lis = document.querySelectorAll('.card .list .li');
      const pri = document.querySelector('.pag .btn.pri'), next = document.querySelector('.pag .btn[data-v="next"]');
      return { n: lis.length, pri: pri ? pri.textContent.trim() : '', nextOff: next ? next.disabled : null };
    });
    marca('3-pagina2', c3.n === 7 && c3.pri === '2' && c3.nextOff === true, 'n=' + c3.n + ' pri=' + c3.pri + ' nextOff=' + c3.nextOff);
    await p.screenshot({ path: saida('cli-3-pc-pagina2-desktop.png') });

    // caso 4: filtro Tipo = Clínicas / consultórios
    await p.click('[data-a="ddOpen"][data-k="cliTipo"]');
    await p.waitForSelector('[data-a="ddPick"][data-k="cliTipo"][data-v="dentista"]', { timeout: 3000 });
    await p.click('[data-a="ddPick"][data-k="cliTipo"][data-v="dentista"]');
    await p.waitForTimeout(350);
    const c4 = await p.evaluate(() => {
      const h2 = (document.querySelector('#cli-lista h2') || {}).textContent || '';
      return { pag: !!document.querySelector('.pag'), contador: h2.trim() };
    });
    marca('4-filtro-tipo', !c4.pag && c4.contador === 'Clientes 6', 'contador="' + c4.contador + '" pag=' + c4.pag);
    await p.screenshot({ path: saida('cli-4-pc-filtro-tipo-desktop.png') });

    // caso 5: busca "Ana" volta para a página 1
    await p.click('[data-a="ddOpen"][data-k="cliTipo"]');
    await p.waitForSelector('[data-a="ddPick"][data-k="cliTipo"][data-v="todos"]', { timeout: 3000 });
    await p.click('[data-a="ddPick"][data-k="cliTipo"][data-v="todos"]');
    await p.waitForTimeout(300);
    await p.click('.pag .btn[data-v="2"]');
    await p.waitForTimeout(300);
    await p.fill('#cli-busca', 'Ana');
    await p.waitForTimeout(400);
    const c5 = await p.evaluate(() => {
      const pri = document.querySelector('.pag .btn.pri'), prev = document.querySelector('.pag .btn[data-v="prev"]');
      const nomes = [].slice.call(document.querySelectorAll('.card .list .li .t b')).map(b => b.textContent);
      return { pri: pri ? pri.textContent.trim() : '', prevOff: prev ? prev.disabled : null, nomes: nomes };
    });
    marca('5-busca-ana', c5.pri === '1' && c5.prevOff === true && c5.nomes.length === 10 && c5.nomes.every(n => /ana/i.test(n)),
      'pri=' + c5.pri + ' prevOff=' + c5.prevOff + ' nomes=' + c5.nomes.length + ' todos com Ana=' + c5.nomes.every(n => /ana/i.test(n)));
    await p.screenshot({ path: saida('cli-5-pc-busca-ana-desktop.png') });

    // caso 6: Período -> novembro
    await p.fill('#cli-busca', '');
    await p.waitForTimeout(300);
    const ANO = new Date().getFullYear();
    await p.click('[data-a="ddOpen"][data-k="per"]');
    await p.waitForSelector('[data-a="ddPick"][data-k="per"][data-v="' + ANO + '-11"]', { timeout: 3000 });
    await p.click('[data-a="ddPick"][data-k="per"][data-v="' + ANO + '-11"]');
    await p.waitForTimeout(400);
    const c6 = await p.evaluate(() => {
      const pri = document.querySelector('.pag .btn.pri'), prev = document.querySelector('.pag .btn[data-v="prev"]');
      const dh = document.querySelector('.dash'), ddBtn = document.querySelector('#cli-lista .dd-btn[data-k="per"]');
      return { pri: pri ? pri.textContent.trim() : '', prevOff: prev ? prev.disabled : null,
        perLabel: ddBtn ? ddBtn.textContent : '', painel: dh ? dh.textContent : '', painelNov: dh ? dh.textContent.indexOf('em nov') >= 0 : false };
    });
    marca('6-periodo-novembro', c6.pri === '1' && c6.prevOff === true && c6.painelNov && c6.perLabel.indexOf('Novembro de ' + ANO) >= 0,
      'pri=' + c6.pri + ' prevOff=' + c6.prevOff + ' per="' + c6.perLabel.replace(/\s+/g, ' ').trim() + '" painel em novembro=' + c6.painelNov);
    await p.screenshot({ path: saida('cli-6-pc-periodo-desktop.png') });
    await p.evaluate(() => { var d = document.querySelector('.dash'); if (d) d.scrollIntoView({ block: 'start' }); });
    await p.waitForTimeout(400);
    await p.screenshot({ path: saida('cli-6b-pc-painel-desktop.png') });
    await ctx.close();

    /* ===== Celular 390x844 ===== */
    const ctxM = await navegador.newContext({ viewport: { width: 390, height: 844 } });
    const pm = await ctxM.newPage();
    const errsM = [];
    pm.on('pageerror', e => errsM.push(String(e)));
    await tela(pm);

    // caso 7: ordem no celular (filtros→lista→painel), paginação e botões sem estourar a largura
    const c7 = await pm.evaluate(() => {
      const cab = document.querySelector('#cli-lista .between'), cards = document.querySelector('#cli-lista .card');
      const li = document.getElementById('cli-lista'), dh = document.querySelector('.dash');
      const dep = (a, b) => !!(a && b && a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      const fora = [].slice.call(document.querySelectorAll('.pag .btn')).filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > 390; }).length;
      const msg = document.querySelector('#cli-lista [data-a="msgAbrir"]');
      const mr = msg ? msg.getBoundingClientRect() : null;
      const msgOk = !!mr && mr.left >= 0 && mr.right <= 390 && (() => { try { const el = document.elementFromPoint(Math.round(mr.left + mr.width / 2), Math.round(mr.top + mr.height / 2)); return !!el && (el === msg || msg.contains(el)); } catch (e) { return false; } })();
      return { ordem: dep(cab, cards) && dep(cards, dh), fora: fora, sw: document.documentElement.scrollWidth, pag: document.querySelectorAll('.pag .btn').length, msgOk: msgOk };
    });
    marca('7-cel-topo', c7.ordem && c7.fora === 0 && c7.sw <= 390 && c7.msgOk,
      'ordem=' + c7.ordem + ' botões fora da tela=' + c7.fora + ' scrollWidth=' + c7.sw + ' (pag=' + c7.pag + ') mensagens visível e clicável=' + c7.msgOk);
    await pm.screenshot({ path: saida('cli-7-cel-topo.png') });

    // caso 8: 💬 Mensagens abre e fecha
    await pm.click('#cli-lista [data-a="msgAbrir"]');
    await pm.waitForFunction(() => document.getElementById('app').textContent.indexOf('Mensagens prontas') >= 0, null, { timeout: 5000 });
    const c8a = await pm.evaluate(() => {
      const hs = [].slice.call(document.querySelectorAll('#app h1')).map(h => h.textContent);
      return { tem: hs.some(t => /Mensagens prontas/.test(t)), hs: hs.join(' | ') };
    });
    await pm.screenshot({ path: saida('cli-8-cel-mensagens.png') });
    await pm.click('[data-a="msgFechar"]');
    await pm.waitForTimeout(350);
    const c8b = await pm.evaluate(() => ({ lista: !!document.getElementById('cli-lista') }));
    marca('8-cel-mensagens', c8a.tem && c8b.lista, 'título mensagens=' + c8a.tem + ' lista volta=' + c8b.lista);
    await ctxM.close();

    if (errs.length){ falhou = true; marca('js-erros-desktop', false, errs.slice(0, 3).join(' | ')); }
    if (errsM.length){ falhou = true; marca('js-erros-cel', false, errsM.slice(0, 3).join(' | ')); }
  } catch (e) {
    falhou = true;
    console.log('FALHOU: exceção — ' + e.message);
  }

  await navegador.close();
  srv.close();
  console.log(falhou ? 'TESTE FALHOU' : 'TESTE PASSOU');
  process.exit(falhou ? 1 : 0);
})();
