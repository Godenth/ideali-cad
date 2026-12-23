// Frase "Consta também em aberto" nas 3 mensagens da Cobrança da Bia (mês anterior).
// O servidor local (porta 8768) é iniciado pelo próprio teste.
// node tests/cobranca-mes-anterior.teste.js
const {chromium}=require('playwright');
const http=require('http');const path=require('path'),fs=require('fs');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const APP='http://localhost:8768/odonto/app/';
const saida=process.env.COB_SAIDA||path.join(__dirname,'saida');
if(!fs.existsSync(saida))fs.mkdirSync(saida,{recursive:true});
let falhas=0;const R=[];const errs=[];
const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
const FRASE_EXEMPLO='Consta também em aberto R$ 3.100,00 referente a outubro/2026. Caso já tenha efetuado esse pagamento, por favor nos envie o comprovante para darmos baixa. Obrigado!';

function injeta(o){
  window.SB=(function(){
    function ch(){
      var o={};
      ['select','eq','in','is','order','limit','range','update','delete','upsert','neq','gte','lte','or','match','insert','not','ilike','filter','contains'].forEach(function(k){o[k]=function(){return o;};});
      o.single=function(){return Promise.resolve({data:null,error:null});};
      o.maybeSingle=function(){return Promise.resolve({data:null,error:null});};
      o.then=function(f,r){return Promise.resolve({data:[],error:null}).then(f,r);};
      return o;
    }
    return {
      from:function(){return ch();},
      rpc:function(){return ch();},
      storage:{from:function(){return {createSignedUrl:function(){return Promise.resolve({data:{signedUrl:''},error:null});},upload:function(){return Promise.resolve({data:null,error:null});}};}},
      auth:{getSession:function(){return Promise.resolve({data:{session:null}});},onAuthStateChange:function(){return {data:{subscription:{unsubscribe:function(){}}}};},signOut:function(){return Promise.resolve({error:null});}},
      channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};},
      removeChannel:function(){}
    };
  })();
  RL.user={id:'u-lab',email:'lab@teste.com'};
  RL.perfil={nome:'Lab Teste',prof:'Prostético'};
  RL.admin=false;
  document.body.classList.add('rl-in');
  S.role='prot';
  S.cad=Object.assign(S.cad||{},{nome:'Lab Teste',ok:true});
  S.negOn=false;S.redeOn=false;
  EMP.row={id:'emp1',dados:{}};
  EMP.cli=o.cli;
  pedAtivo=function(){return true;};
  PED.carregado=true;PED.erro='';PED.cad=[];PED.L=[];
  FIN.M=o.meses;FIN.P=o.pags;FIN.C=[];
  FIN.cfg={comissao_pct:10,chave_pix:'34 832 219 0001 79'};
  FIN.ano=o.ano||2026;FIN.mes=o.mes||11;FIN.carregado=true;FIN.erro='';FIN.ed=o.ed;FIN.cob=null;FIN.nfOpen=false;FIN.busy=false;
  S.tab.prot='financeiro';
  render();
}
async function abre(page,o){
  await page.goto(APP);await page.waitForTimeout(1500);
  await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),'light');
  await page.evaluate(injeta,o);await page.waitForTimeout(500);
  // os botões das cobranças ficam dentro de "Outras formas de cobrar" (details); abre para ficarem visíveis
  await page.evaluate(()=>{var d=document.querySelector('.fdet-msgs');if(d)d.open=true;});
  await page.waitForTimeout(150);
}
async function texto(page,tipo){
  // cada cobMonta re-renderiza a tela e o details fecha de novo: reabre antes de cada clique
  await page.evaluate(()=>{var d=document.querySelector('.fdet-msgs');if(d)d.open=true;});
  await page.click('[data-act=cobMonta][data-v='+tipo+']');await page.waitForTimeout(250);
  return page.evaluate(()=>{var t=document.getElementById('fc-txt');return t?t.value:null;});
}
async function foto(page,nome){
  await page.waitForTimeout(600);
  await page.screenshot({path:path.join(saida,nome)});
}
(async()=>{
  const srv=await new Promise(res=>{const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';fs.readFile(path.join(__dirname,'..',u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(u).toLowerCase()]||'application/octet-stream'});r.end(d);});});s.listen(8768,()=>res(s));});
  process.on('unhandledRejection',e=>{console.error('ERRO: '+((e&&e.stack)||e.message||e));try{srv.close();}catch(_){}process.exit(1);});
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1366,height:950}});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errs.push(e.message));

  // Dr. Exemplo: outubro/2026 em aberto R$ 3.100,00; novembro parcial.
  await abre(page,{
    cli:[{id:'cP',nome:'Dr. Exemplo',reg:20,whatsapp:'11999990000',ativo:true}],
    meses:[
      {id:'mO',cliente_id:'cP',ano:2026,mes:10,valor_mes:3100,valor_componente:0},
      {id:'mN',cliente_id:'cP',ano:2026,mes:11,valor_mes:2000,valor_componente:0}
    ],
    pags:[{id:'pp1',mes_id:'mN',valor:400,data:'2026-11-10'}],
    ed:'mN'
  });
  const nomes={m1:'Extrato e vencimento',m2:'Lembrete',bia:'Atraso (Bia)'};
  const textos={};
  for(const tipo of ['m1','m2','bia']){
    const t=await texto(page,tipo);textos[tipo]=t||'';
    ok(!!t,'mensagem '+nomes[tipo]+' abre a prévia');
    ok((t||'').indexOf(FRASE_EXEMPLO)>=0,'['+nomes[tipo]+'] tem a frase com R$ 3.100,00 referente a outubro/2026');
    ok((t||'').trim().slice(-FRASE_EXEMPLO.length)===FRASE_EXEMPLO,'['+nomes[tipo]+'] frase é o último parágrafo');
    await foto(page,'cob-cliente-'+tipo+'.png');
  }

  // WhatsApp: volta para m1, captura o link gerado e confere o texto codificado (sem �).
  textos.m1=await texto(page,'m1');
  await page.evaluate(function(){cobMarcaEnviado=function(){};window.__wa=null;window.open=function(u){window.__wa=u;return {focus:function(){}};};});
  await page.evaluate(()=>{var b=document.querySelector('[data-act=cobEnvia]');if(b)b.click();});await page.waitForTimeout(400);
  const wa=await page.evaluate(()=>window.__wa||'');
  ok(/^https:\/\/api\.whatsapp\.com\/send\?phone=\d+&text=/.test(wa),'botão Enviar no WhatsApp gera link api.whatsapp.com com ?phone= e &text=');
  let dec='';
  try{dec=new URL(wa).searchParams.get('text')||'';}catch(e){}
  ok(dec===textos.m1,'link leva o texto inteiro igual ao da prévia');
  ok(dec.indexOf('\ufffd')<0,'texto do link não tem caractere quebrado (�)');
  ok(dec.indexOf('☀️')>=0&&dec.indexOf('🧾')>=0&&dec.indexOf('✨')>=0,'emojis chegam no link (☀️ 🧾 ✨)');
  ok(/%0A/.test(wa)&&/%20/.test(wa),'link usa encodeURIComponent (espaços e quebras codificados)');

  // Cliente com o mês anterior quitado: nenhuma das 3 mensagens tem a frase.
  await abre(page,{
    cli:[{id:'cM',nome:'Dra. Marina Alves',reg:21,whatsapp:'11999997777',ativo:true}],
    meses:[
      {id:'mQ1',cliente_id:'cM',ano:2026,mes:10,valor_mes:1500,quitado:true,valor_componente:0},
      {id:'mQ2',cliente_id:'cM',ano:2026,mes:11,valor_mes:900,valor_componente:0}
    ],
    pags:[],
    ed:'mQ2'
  });
  for(const tipo of ['m1','m2','bia']){
    const t=await texto(page,tipo);
    ok((t||'').indexOf('Consta também em aberto')<0,'['+nomes[tipo]+'] mês anterior quitado: sem a frase');
    ok((t||'').indexOf('referente a outubro/2026')<0,'['+nomes[tipo]+'] mês anterior quitado: sem "referente a outubro/2026"');
  }
  await foto(page,'cob-marina-quitado.png');

  ok(errs.length===0,'nenhum pageerror'+(errs.length?' → '+errs.join(' ; '):''));
  console.log(R.join('\n'));
  console.log('\n'+(R.length-falhas)+' passaram, '+falhas+' falharam · PNGs em '+saida);
  try{srv.close();}catch(e){}
  await b.close();
  process.exit(falhas?1:0);
})();
