// Onboarding preso no Ideali CAD (app/index.html): conta com sessão ativa, sem nome, sem dados,
// sem prefs.boas — deve dar saída ("Já tenho conta" / "Sair / trocar de conta") e não repetir depois de pular.
// Uso: NODE_PATH=C:\Users\CLIENTE\Downloads\ideali-cad\node_modules node tests/onboarding-login.teste.js
// Prints em tests/saida/ com o prefixo fix-.
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORTA = 8825;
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

function dbPresa(){
  // conta presa: usuário u2 logado, perfil SEM nome, SEM pedidos/clientes, SEM prefs.boas
  // (com WhatsApp preenchido para a folha "Falta só o seu WhatsApp" não tapar a tela)
  return {
    perfis: [{ user_id: 'u2', nome: '', telefone: '(11) 90000-0000', preferencias: null }],
    assinaturas: [{ user_id: 'u2', plano: 'basico', status: 'teste' }]
  };
}
function dbAntigo(){
  return {
    perfis: [
      { user_id: 'u2', nome: '', telefone: '(11) 90000-0000', preferencias: null },
      { user_id: 'u1', nome: 'Dr. Renato Alves', telefone: '(31) 90000-0000', preferencias: { boas: 'ok', equipe: 'ok', passeio: 'off', tutSim: true } }
    ],
    assinaturas: [
      { user_id: 'u2', plano: 'basico', status: 'teste' },
      { user_id: 'u1', plano: 'basico', status: 'ativa' }
    ]
  };
}

/* O banco de mentira loga sempre com o mesmo usuário (FIX.usuario). Para o teste
   "entrei com o usuário antigo", este patch troca o signInWithPassword: quando
   window.__LOGIN_AS está definido, a sessão vira esse usuário e avisa o app. */
function patchLogin(){
  var orig = window.supabase.createClient;
  window.supabase.createClient = function(){
    var cli = orig.apply(this, arguments);
    var ouv = [];
    var oasc = cli.auth.onAuthStateChange.bind(cli.auth);
    cli.auth.onAuthStateChange = function(cb){ ouv.push(cb); return oasc(cb); };
    var sw = cli.auth.signInWithPassword.bind(cli.auth);
    cli.auth.signInWithPassword = function(o){
      var alvo = window.__LOGIN_AS;
      if (alvo){
        var sess = { user: alvo, access_token: 'falso', expires_at: 9999999999 };
        setTimeout(function(){ ouv.forEach(function(cb){ try{ cb('SIGNED_IN', sess); }catch(x){} }); }, 5);
        return Promise.resolve({ data: { session: sess, user: alvo }, error: null });
      }
      return sw(o);
    };
    return cli;
  };
}

/* O banco de mentira recomeça vazio a cada load. Para testar "o onboarding não
   repete depois de recarregar", gravamos o banco no localStorage e restauramos
   no load seguinte (mutando o objeto que o Supabase falso já criou). */
function patchPersiste(){
  var CHAVE = 'fix_db_onb';
  try{
    var salvo = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (salvo && window.__BANCO){
      Object.keys(window.__BANCO).forEach(function(t){ if (!(t in salvo)) delete window.__BANCO[t]; });
      Object.keys(salvo).forEach(function(t){ window.__BANCO[t] = salvo[t]; });
    }
  }catch(x){}
  window.__bancoSalva = function(){ try{ localStorage.setItem(CHAVE, JSON.stringify(window.__BANCO)); }catch(x){} };
}

(async () => {
  fs.mkdirSync(path.join(__dirname, 'saida'), { recursive: true });
  const srv = await servidor();
  const navegador = await chromium.launch();
  const saida = n => path.join(__dirname, 'saida', n);
  let falhou = false;
  const erros = {};
  function marca(c, ok, detalhe){
    if (!ok) falhou = true;
    console.log(ok ? 'ok   ' : 'FALHOU', c, detalhe ? '— ' + detalhe : '');
  }
  function escuta(pg, k){
    erros[k] = [];
    pg.on('pageerror', e => erros[k].push(String(e)));
  }
  const URL = 'http://localhost:' + PORTA + '/app/index.html';

  async function novoCtx(opts){
    const ctx = await navegador.newContext(Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, opts || {}));
    const pg = await ctx.newPage();
    return { ctx, pg };
  }
  async function abrir(pg, fix){
    await preparar(pg, fix);
    await pg.addInitScript(patchLogin);
    await pg.goto(URL, { waitUntil: 'domcontentloaded' });
  }
  const temTexto = t => new Function('return function(){return document.getElementById("app").textContent.indexOf(' + JSON.stringify(t) + ')>=0;}')();
  const logadoU1 = () => window.S && S.sessao && S.sessao.id === 'u1' && window.ui && ui.dadosOk;
  async function fecharTut(pg){
    await pg.evaluate(() => { if (typeof tutFecha === 'function' && document.getElementById('tut')) tutFecha(true); });
  }

  try {
    /* ===== Caso 1: conta presa mostra as boas-vindas com as duas saídas e o e-mail da sessão ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c1');
      await abrir(pg, { usuario: { id: 'u2', email: 'presa@teste.com' }, db: dbPresa() });
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      await pg.waitForTimeout(400);
      const c1 = await pg.evaluate(() => {
        function vis(e){ if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < 844; }
        var bl = document.querySelector('[data-a="boasLogin"]'), bs = document.querySelector('[data-a="boasSair"]');
        window.scrollTo(0, document.body.scrollHeight);
        return {
          boas: document.getElementById('app').textContent.indexOf('Seja bem-vindo') >= 0,
          temLogin: !!bl, temSair: !!bs,
          loginTxt: bl ? bl.textContent.trim() : '', sairTxt: bs ? bs.textContent.trim() : '',
          loginVis: vis(bl), sairVis: vis(bs),
          email: document.getElementById('app').textContent.indexOf('presa@teste.com') >= 0,
          nome: S.perfil && S.perfil.nome
        };
      });
      marca('1-onb-saidas', c1.boas && c1.temLogin && c1.temSair && c1.loginTxt === 'Já tenho conta' && c1.sairTxt.indexOf('Sair / trocar de conta') === 0,
        'boas=' + c1.boas + ' login="' + c1.loginTxt + '" sair="' + c1.sairTxt + '"');
      marca('1-onb-visiveis', c1.loginVis && c1.sairVis, 'loginVis=' + c1.loginVis + ' sairVis=' + c1.sairVis);
      marca('1-onb-email', c1.email && c1.nome === '', 'emailVisivel=' + c1.email + ' perfil.nome="' + c1.nome + '"');
      await pg.screenshot({ path: saida('fix-1-cel-onb.png'), fullPage: true });
      await ctx.close();
    }

    /* ===== Caso 2: "Já tenho conta" → login → entra com o usuário antigo ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c2');
      await abrir(pg, { usuario: { id: 'u2', email: 'presa@teste.com' }, db: dbAntigo() });
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      await pg.click('[data-a="boasLogin"]');
      await pg.waitForFunction(temTexto('Entrar'), null, { timeout: 15000 });
      await pg.waitForTimeout(400);
      const c2 = await pg.evaluate(() => {
        var f = document.querySelector('form[data-form="login"]');
        return {
          h1: (document.querySelector('#app h1') || { textContent: '' }).textContent.trim(),
          email: !!f.querySelector('#lg-email'), senha: !!f.querySelector('#lg-senha'),
          banner: (document.querySelector('.banner') || { textContent: '' }).textContent.trim(),
          boas: document.getElementById('app').textContent.indexOf('Seja bem-vindo') >= 0
        };
      });
      marca('2-login-tela', !c2.boas && c2.h1 === 'Entrar' && c2.email && c2.senha && c2.banner.indexOf('Entre com o e-mail e a senha da sua conta') === 0,
        'h1="' + c2.h1 + '" email=' + c2.email + ' senha=' + c2.senha + ' banner="' + c2.banner + '"');
      await pg.screenshot({ path: saida('fix-2-cel-login.png'), fullPage: true });
      await pg.evaluate(() => { window.__LOGIN_AS = { id: 'u1', email: 'renato@teste.com' }; });
      await pg.fill('#lg-email', 'renato@teste.com');
      await pg.fill('#lg-senha', '123456');
      await pg.click('form[data-form="login"] button[type="submit"]');
      await pg.waitForFunction(logadoU1, null, { timeout: 15000 });
      await pg.waitForTimeout(600);
      await fecharTut(pg);
      const c2b = await pg.evaluate(() => ({
        nome: S.perfil.nome, id: S.sessao.id,
        inicio: document.getElementById('app').textContent.indexOf('Resumo de') >= 0,
        boas: document.getElementById('app').textContent.indexOf('Seja bem-vindo') >= 0
      }));
      marca('2-entrou-antigo', c2b.id === 'u1' && c2b.nome === 'Dr. Renato Alves' && c2b.inicio && !c2b.boas,
        'id=' + c2b.id + ' nome="' + c2b.nome + '" inicio=' + c2b.inicio);
      await ctx.close();
    }

    /* ===== Caso 3: "Sair / trocar de conta" → login → entra com o usuário antigo ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c3');
      await abrir(pg, { usuario: { id: 'u2', email: 'presa@teste.com' }, db: dbAntigo() });
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      await pg.click('[data-a="boasSair"]');
      await pg.waitForFunction(temTexto('Entrar'), null, { timeout: 15000 });
      await pg.waitForTimeout(400);
      const c3 = await pg.evaluate(() => ({
        h1: (document.querySelector('#app h1') || { textContent: '' }).textContent.trim(),
        boas: document.getElementById('app').textContent.indexOf('Seja bem-vindo') >= 0,
        sessao: !!(window.S && S.sessao)
      }));
      marca('3-sair-tela', !c3.boas && !c3.sessao && c3.h1 === 'Entrar', 'h1="' + c3.h1 + '" sessao=' + c3.sessao);
      await pg.evaluate(() => { window.__LOGIN_AS = { id: 'u1', email: 'renato@teste.com' }; });
      await pg.fill('#lg-email', 'renato@teste.com');
      await pg.fill('#lg-senha', '123456');
      await pg.click('form[data-form="login"] button[type="submit"]');
      await pg.waitForFunction(logadoU1, null, { timeout: 15000 });
      await pg.waitForTimeout(600);
      await fecharTut(pg);
      const c3b = await pg.evaluate(() => ({ nome: S.perfil.nome, id: S.sessao.id, inicio: document.getElementById('app').textContent.indexOf('Resumo de') >= 0 }));
      marca('3-trocou-antigo', c3b.id === 'u1' && c3b.nome === 'Dr. Renato Alves' && c3b.inicio, 'id=' + c3b.id + ' nome="' + c3b.nome + '"');
      await pg.screenshot({ path: saida('fix-3-cel-trocou.png'), fullPage: true });
      await ctx.close();
    }

    /* ===== Caso 4: "Pular e começar a usar" sem nome entra no sistema e não repete depois ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c4');
      await abrir(pg, { usuario: { id: 'u2', email: 'presa@teste.com' }, db: dbPresa() });
      await pg.addInitScript(patchPersiste);
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      await pg.click('[data-a="boasIr"][data-v="pular"]');
      await pg.waitForTimeout(500);
      const t4 = await pg.evaluate(() => ({ toast: (document.getElementById('toast') || { textContent: '' }).textContent }));
      marca('4-sem-toast-nome', t4.toast.indexOf('Digite seu nome') < 0, 'toast="' + t4.toast + '"');
      await pg.waitForSelector('[data-a="eqIr"][data-v="fim"]', { timeout: 10000 });
      await pg.click('[data-a="eqIr"][data-v="fim"]');
      await pg.waitForTimeout(600);
      const c4 = await pg.evaluate(() => ({ boas: window.S && S.prefs && S.prefs.boas, equipe: window.S && S.prefs && S.prefs.equipe }));
      marca('4-marcou-boas', c4.boas === 'ok', 'prefs.boas=' + c4.boas + ' equipe=' + c4.equipe);
      await pg.waitForTimeout(1200); // deixa o save() subir (350ms de agenda + gravação)
      await pg.evaluate(() => { try{ localStorage.setItem('fix_db_onb', JSON.stringify(window.__BANCO)); }catch(x){} }); // persiste o banco de mentira para o reload
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
      await pg.waitForTimeout(600);
      await fecharTut(pg);
      const c4b = await pg.evaluate(() => ({
        boas: document.getElementById('app').textContent.indexOf('Seja bem-vindo') >= 0,
        saidas: document.querySelector('[data-a="boasLogin"]') !== null,
        prefBoas: window.S && S.prefs && S.prefs.boas,
        inicio: document.getElementById('app').textContent.indexOf('Resumo de') >= 0
      }));
      marca('4-nao-repete', c4b.prefBoas === 'ok' && !c4b.boas && !c4b.saidas && c4b.inicio,
        'boasTela=' + c4b.boas + ' botao=' + c4b.saidas + ' prefBoas=' + c4b.prefBoas + ' inicio=' + c4b.inicio);
      await pg.screenshot({ path: saida('fix-4-cel-pulou.png'), fullPage: true });
      await ctx.close();
    }

    /* ===== Caso 5: conta sem nome — nomeConta/euConta/quemPdf/pixTxt e menu da conta mostram o e-mail ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c5');
      await abrir(pg, { usuario: { id: 'u2', email: 'presa@teste.com' }, db: dbPresa() });
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      await pg.click('[data-a="boasIr"][data-v="pular"]');
      await pg.waitForSelector('[data-a="eqIr"][data-v="fim"]', { timeout: 10000 });
      await pg.click('[data-a="eqIr"][data-v="fim"]');
      await pg.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
      await pg.waitForTimeout(600);
      await fecharTut(pg);
      await pg.evaluate(() => { ui.ddOpen = 'conta'; render(); }); // abre o menu da conta (o botão fica fora da dobra no celular)
      await pg.waitForTimeout(300);
      const c5 = await pg.evaluate(() => {
        S.perfil.chave = 'presatestecom@satsbank'; // chave falsa só para montar o texto/QR do Pix
        var h = document.querySelector('.conta-h');
        return {
          nomeConta: typeof nomeConta === 'function' ? nomeConta() : '(sem fn)',
          euConta: typeof euConta === 'function' ? euConta() : '(sem fn)',
          quemPdf: typeof quemPdf === 'function' ? quemPdf() : '(sem fn)',
          pixTxt: typeof pixTxt === 'function' ? pixTxt() : '(sem fn)',
          brcode: typeof brcode === 'function' ? brcode(10, 't') : '(sem fn)',
          menuTxt: h ? h.textContent : ''
        };
      });
      const EM = 'presa@teste.com';
      marca('5-nomeconta-email', c5.nomeConta === EM && c5.euConta === EM, 'nomeConta="' + c5.nomeConta + '" euConta="' + c5.euConta + '"');
      marca('5-quempdf-email', c5.quemPdf === EM, 'quemPdf="' + c5.quemPdf + '"');
      marca('5-pix-email', c5.pixTxt.indexOf(EM) >= 0 && c5.pixTxt.indexOf('RECEBEDOR') < 0, 'pixTxt="' + c5.pixTxt.replace(/\n/g, ' | ') + '"');
      marca('5-brcode-email', c5.brcode.indexOf('PRESATESTECOM') >= 0 && c5.brcode.indexOf('RECEBEDOR') < 0, 'brcode usa o e-mail normalizado');
      marca('5-menu-email', c5.menuTxt.indexOf(EM) >= 0, 'conta-h="' + c5.menuTxt.trim().replace(/\s+/g, ' ') + '"');
      await pg.screenshot({ path: saida('fix-5-cel-conta-email.png'), fullPage: true });
      await ctx.close();
    }

    for (const k in erros){
      if (erros[k].length){ falhou = true; marca('erros-console-' + k, false, erros[k].slice(0, 3).join(' | ')); }
      else marca('erros-console-' + k, true, '');
    }
  } catch (e) {
    falhou = true;
    console.log('FALHOU: exceção — ' + (e && e.message || e));
  }

  await navegador.close();
  srv.close();
  console.log(falhou ? 'TESTE FALHOU' : 'TESTE PASSOU');
  process.exit(falhou ? 1 : 0);
})();
