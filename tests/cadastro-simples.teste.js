// Cadastro do Ideali CAD (app/index.html): teste com banco de mentira, sem tocar na produção.
// Uso: NODE_PATH=C:\Users\CLIENTE\Downloads\ideali-cad\node_modules node tests/cadastro-simples.teste.js
// Os prints ficam em tests/saida/ com o prefixo cad-.
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORTA = 8824;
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

function dbNovo(extra){
  return Object.assign({
    perfis: [], assinaturas: [], clientes: [], tipos_trabalho: [], pedidos: []
  }, extra || {});
}

/* O Supabase de mentira não emula o trigger do signup (001_base.sql), que copia
   nome/telefone de raw_user_meta_data para perfis e loga a pessoa. Este patch
   replica isso: signUp/signInWithPassword criam a sessão, gravam a linha em
   perfis (só no signUp) e avisam o app pelo onAuthStateChange. */
function patchAuth(){
  var orig = window.supabase.createClient;
  window.supabase.createClient = function(){
    var cli = orig.apply(this, arguments);
    var ouv = [];
    var oasc = cli.auth.onAuthStateChange.bind(cli.auth);
    cli.auth.onAuthStateChange = function(cb){ ouv.push(cb); return oasc(cb); };
    var CHAVE = 'falso_sessao';
    var sess = null;
    try{
      var sv = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (sv && sv.user) sess = { user: sv.user, access_token: 'falso', expires_at: 9999999999 };
    }catch(x){}
    function entra(u){
      sess = { user: u, access_token: 'falso', expires_at: 9999999999 };
      try{ localStorage.setItem(CHAVE, JSON.stringify({ user: u })); }catch(x){}
      ouv.forEach(function(cb){ try{ cb('SIGNED_IN', sess); }catch(x){} });
    }
    if (sess) setTimeout(function(){ ouv.forEach(function(cb){ try{ cb('SIGNED_IN', sess); }catch(x){} }); }, 30);
    cli.auth.signUp = function(o){
      o = o || {};
      var data = (o.options && o.options.data) || {};
      window.__SIGNUP = { email: o.email, data: data };
      window.__BANCO.perfis = [{ user_id: window.__NOVO_ID || 'u1', nome: data.nome || '', telefone: data.telefone || '', preferencias: null }];
      var u = { id: window.__NOVO_ID || 'u1', email: o.email };
      return new Promise(function(res){ setTimeout(function(){ entra(u); res({ data: { user: u, session: sess }, error: null }); }, 5); });
    };
    cli.auth.signInWithPassword = function(o){
      o = o || {};
      var u = { id: window.__LOGIN_ID || 'u1', email: o.email || '' };
      return new Promise(function(res){ setTimeout(function(){ entra(u); res({ data: { session: sess, user: u }, error: null }); }, 5); });
    };
    cli.auth.getSession = function(){ return Promise.resolve({ data: { session: sess }, error: null }); };
    return cli;
  };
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
  async function abrir(pg, fix, hash){
    await preparar(pg, fix);
    await pg.addInitScript(patchAuth);
    await pg.goto(URL + (hash || ''), { waitUntil: 'domcontentloaded' });
  }
  const temTexto = t => new Function('return function(){return document.getElementById("app").textContent.indexOf(' + JSON.stringify(t) + ')>=0;}')();
  async function fecharTut(pg){
    await pg.evaluate(() => { if (typeof tutFecha === 'function' && document.getElementById('tut')) tutFecha(true); });
  }

  try {
    /* ===== Caso 1: tela Criar conta no celular ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c1');
      await abrir(pg, { db: dbNovo() }, '#/criar');
      await pg.waitForFunction(temTexto('Criar conta'), null, { timeout: 15000 });
      await pg.waitForTimeout(400);
      const c1 = await pg.evaluate(() => {
        var f = document.querySelector('form[data-form="login"]');
        var h1 = document.querySelector('#app h1');
        var logo = document.querySelector('.login form .row .ideali-logo');
        var r1 = h1 ? h1.getBoundingClientRect() : null;
        var r2 = logo ? logo.getBoundingClientRect() : null;
        var labs = [].slice.call(f.querySelectorAll('label > span')).map(function(s){ return s.textContent; });
        return {
          h1: h1 ? h1.textContent : '',
          campos: labs,
          nomeCompleto: labs.filter(function(t){ return t.indexOf('Nome completo') >= 0; }).length,
          semSobrenome: !f.querySelector('input[name="sobrenome"]'),
          wa: labs.filter(function(t){ return t.indexOf('WhatsApp (opcional)') >= 0; }).length,
          waInput: !!f.querySelector('input[name="tel"]'),
          waMinlen: (f.querySelector('input[name="tel"]') || {}).getAttribute ? f.querySelector('input[name="tel"]').hasAttribute('required') : null,
          senhaMin: (f.querySelector('input[name="senha"]') || { getAttribute: function(){ return null; } }).getAttribute('minlength'),
          termos: !!f.querySelector('#lg-termos[required]'),
          semCartao: document.getElementById('app').textContent.indexOf('Sem cartão de crédito') >= 0,
          sw: document.documentElement.scrollWidth,
          h1box: r1 ? { l: Math.round(r1.left), t: Math.round(r1.top), r: Math.round(r1.right), b: Math.round(r1.bottom) } : null,
          logoAcima: !!(r1 && r2 && r2.bottom <= r1.top + 1)
        };
      });
      marca('1-criar-campos', c1.h1 === 'Criar conta' && c1.nomeCompleto === 1 && c1.semSobrenome && c1.wa === 1 && c1.waInput && !c1.waMinlen && c1.senhaMin === '8' && c1.termos && c1.semCartao,
        'h1="' + c1.h1 + '" nomeCompleto=' + c1.nomeCompleto + ' semSobrenome=' + c1.semSobrenome + ' wa=' + c1.wa + ' obrig=' + c1.waMinlen + ' senhaMin=' + c1.senhaMin + ' termos=' + c1.termos + ' semCartao=' + c1.semCartao);
      marca('1-criar-largura', c1.sw <= 390 && c1.h1box && c1.h1box.l >= 0 && c1.h1box.r <= 390 && c1.h1box.t >= 0 && c1.h1box.b <= 844 && c1.logoAcima,
        'scrollWidth=' + c1.sw + ' h1box=' + JSON.stringify(c1.h1box) + ' logoAcima=' + c1.logoAcima);
      await pg.screenshot({ path: saida('cad-1-cel-criar.png'), fullPage: true });
      await ctx.close();
    }

    /* ===== Caso 2: cadastro sem WhatsApp → aviso aparece, fecha, e o sistema segue ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c2');
      await abrir(pg, { db: dbNovo() }, '#/criar');
      await pg.waitForFunction(temTexto('Criar conta'), null, { timeout: 15000 });
      await pg.fill('#lg-nome', 'Dra. Paula Andrade');
      await pg.fill('#lg-email', 'paula@teste.com');
      await pg.fill('#lg-senha', 'senha12345');
      await pg.check('#lg-termos');
      await pg.click('form[data-form="login"] button[type="submit"]');
      await pg.waitForFunction(temTexto('Falta só o seu WhatsApp'), null, { timeout: 15000 });
      const c2 = await pg.evaluate(() => ({
        signupNome: window.__SIGNUP && window.__SIGNUP.data.nome,
        perfisNome: window.__BANCO.perfis.length && window.__BANCO.perfis[0].nome,
        perfisTel: window.__BANCO.perfis.length && (window.__BANCO.perfis[0].telefone || ''),
        perfilNome: window.S && S.perfil && S.perfil.nome
      }));
      marca('2-perfis-nome', c2.signupNome === 'Dra. Paula Andrade' && c2.perfisNome === 'Dra. Paula Andrade' && c2.perfilNome === 'Dra. Paula Andrade',
        'signup="' + c2.signupNome + '" perfis="' + c2.perfisNome + '" perfil="' + c2.perfilNome + '"');
      marca('2-telefone-vazio', c2.perfisTel === '', 'telefone perfis="' + c2.perfisTel + '"');
      await pg.screenshot({ path: saida('cad-2-cel-aviso-wa.png'), fullPage: true });
      await pg.click('[data-a="waDepois"]');
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      const fechado = await pg.evaluate(() => ({ folha: document.getElementById('app').textContent.indexOf('Falta só o seu WhatsApp') >= 0 }));
      marca('2-fechou', !fechado.folha, 'folha someu=' + !fechado.folha);
      const pn = await pg.evaluate(() => ({
        pn: (typeof primeiroNome === 'function') ? primeiroNome() : null,
        h1: (document.querySelector('#app h1') || { textContent: '' }).textContent.trim(),
        txt: document.getElementById('app').textContent
      }));
      marca('2-primeiro-nome-paula', pn.pn === 'Paula' && !/,\s*Dra\.?[\s!]/.test(pn.txt) && !/,\s*Dra\.?$/.test(pn.h1),
        'primeiroNome="' + pn.pn + '" h1="' + pn.h1 + '"');
      await pg.screenshot({ path: saida('cad-3-cel-fechado.png') });
      await pg.click('[data-a="boasIr"][data-v="pular"]');
      await pg.waitForSelector('[data-a="eqIr"][data-v="fim"]', { timeout: 10000 });
      await pg.click('[data-a="eqIr"][data-v="fim"]');
      await pg.waitForTimeout(800);
      const navega = await pg.evaluate(() => ({
        folha: document.getElementById('app').textContent.indexOf('Falta só o seu WhatsApp') >= 0,
        inicio: document.getElementById('app').textContent.indexOf('Resumo de') >= 0,
        nome: S.perfil.nome
      }));
      marca('2-navega-normal', !navega.folha && navega.inicio, 'folha=' + navega.folha + ' inicio=' + navega.inicio + ' nome="' + navega.nome + '"');
      await fecharTut(pg);
      await pg.click('.menu-btn[data-a="drawer"]');
      await pg.waitForTimeout(400);
      const menu = await pg.evaluate(() => { var e = document.querySelector('.side .me .nm'); return e ? e.textContent : ''; });
      marca('2-nome-no-menu', menu === 'Dra. Paula Andrade', 'menu="' + menu + '"');
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(temTexto('Falta só o seu WhatsApp'), null, { timeout: 15000 });
      marca('2-aviso-volta', true, 'aviso reaparece em acesso novo (sem WhatsApp no perfil)');
      await pg.click('[data-a="waDepois"]');
      await pg.waitForTimeout(400);
      await ctx.close();
    }

    /* ===== Caso 3: cadastro com WhatsApp → aviso não aparece ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c3');
      await abrir(pg, { db: dbNovo() }, '#/criar');
      await pg.waitForFunction(temTexto('Criar conta'), null, { timeout: 15000 });
      await pg.fill('#lg-nome', 'Dra. Paula Andrade');
      await pg.fill('#lg-email', 'paula2@teste.com');
      await pg.fill('#lg-senha', 'senha12345');
      await pg.fill('#lg-tel', '(11) 99999-9999');
      await pg.check('#lg-termos');
      await pg.click('form[data-form="login"] button[type="submit"]');
      await pg.waitForFunction(temTexto('Seja bem-vindo'), null, { timeout: 15000 });
      const c3 = await pg.evaluate(() => ({
        folha: document.getElementById('app').textContent.indexOf('Falta só o seu WhatsApp') >= 0,
        tel: window.__BANCO.perfis.length ? (window.__BANCO.perfis[0].telefone || '') : null,
        nome: S.perfil.nome
      }));
      marca('3-sem-aviso', !c3.folha && c3.nome === 'Dra. Paula Andrade', 'folha=' + c3.folha + ' nome="' + c3.nome + '"');
      marca('3-telefone-salvo', c3.tel && c3.tel.replace(/\D/g, '').length >= 10, 'telefone="' + c3.tel + '"');
      await pg.screenshot({ path: saida('cad-4-cel-com-wa.png') });
      await ctx.close();
    }

    /* ===== Caso 4: hash #criar resiste a recarregar e voltar; sem hash → Entrar ===== */
    {
      const { ctx, pg } = await novoCtx();
      escuta(pg, 'c4');
      await abrir(pg, { db: dbNovo() }, '#/criar');
      await pg.waitForFunction(temTexto('Criar conta'), null, { timeout: 15000 });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(temTexto('Criar conta'), null, { timeout: 15000 });
      const r1 = await pg.evaluate(() => ({ criar: ui.loginCriar === true, h1: document.querySelector('#app h1').textContent, hash: location.hash }));
      marca('4-recarrega', r1.criar && r1.h1 === 'Criar conta' && r1.hash.indexOf('criar') >= 0, 'criar=' + r1.criar + ' h1="' + r1.h1 + '" hash="' + r1.hash + '"');
      await pg.goto(URL, { waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(temTexto('Entrar'), null, { timeout: 15000 });
      const r2 = await pg.evaluate(() => ({ criar: !!ui.loginCriar, h1: document.querySelector('#app h1').textContent }));
      marca('4-sem-hash-entrar', !r2.criar && r2.h1 === 'Entrar', 'criar=' + r2.criar + ' h1="' + r2.h1 + '"');
      await pg.goBack();
      await pg.waitForFunction(temTexto('Criar conta'), null, { timeout: 15000 });
      const r3 = await pg.evaluate(() => ({ criar: ui.loginCriar === true, h1: document.querySelector('#app h1').textContent, hash: location.hash }));
      marca('4-voltar', r3.criar && r3.h1 === 'Criar conta' && r3.hash.indexOf('criar') >= 0, 'criar=' + r3.criar + ' h1="' + r3.h1 + '" hash="' + r3.hash + '"');
      await pg.screenshot({ path: saida('cad-5-cel-recarregado.png'), fullPage: true });
      await ctx.close();
    }

    /* ===== Caso 5: usuário antigo entra por senha e o nome aparece certo ===== */
    {
      const ctx = await navegador.newContext({ viewport: { width: 1366, height: 900 } });
      const pg = await ctx.newPage();
      escuta(pg, 'c5');
      await abrir(pg, { db: dbNovo({ perfis: [{ user_id: 'u1', nome: 'Dr. Renato Alves', telefone: '(31) 90000-0000', preferencias: { boas: 'ok', equipe: 'ok', passeio: 'off', tutSim: true } }], assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }] }) });
      await pg.addInitScript(function(){ window.__LOGIN_ID = 'u1'; });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForFunction(temTexto('Entrar'), null, { timeout: 15000 });
      await pg.fill('#lg-email', 'renato@teste.com');
      await pg.fill('#lg-senha', '123456');
      await pg.click('form[data-form="login"] button[type="submit"]');
      await pg.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
      await pg.waitForTimeout(600);
      const c5 = await pg.evaluate(() => ({ nome: S.perfil.nome, folha: document.getElementById('app').textContent.indexOf('Falta só o seu WhatsApp') >= 0 }));
      marca('5-login-antigo', c5.nome === 'Dr. Renato Alves' && !c5.folha, 'nome="' + c5.nome + '" folha=' + c5.folha);
      await fecharTut(pg);
      await pg.click('[data-a="ddOpen"][data-k="conta"]');
      await pg.waitForTimeout(400);
      const menu = await pg.evaluate(() => { var e = document.querySelector('.conta-h b'); return e ? e.textContent : ''; });
      marca('5-nome-visivel', menu.indexOf('Renato Alves') >= 0, 'menu="' + menu + '"');
      await pg.screenshot({ path: saida('cad-6-pc-antigo.png') });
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
