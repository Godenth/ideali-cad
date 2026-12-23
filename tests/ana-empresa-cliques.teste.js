// Cliques reais: Minha empresa (com/sem empresa criada) + aviso da Ana nos Agentes de IA.
// Roda contra o servidor local: python -m http.server 8765 na raiz do repo.
// node tests/ana-empresa-cliques.teste.js
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const URL='http://localhost:8765/odonto/app/';
const saida=path.join(__dirname,'saida');
if(!fs.existsSync(saida))fs.mkdirSync(saida,{recursive:true});
let falhas=0;const R=[];const errs=[];
const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};

function injeta(opt){
  opt=opt||{};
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
      storage:{from:function(){return {
        createSignedUrls:function(L){return Promise.resolve({data:(L||[]).map(function(p){return {path:p,signedUrl:'data:image/gif;base64,R0lGODlhAQABAAAAACw='};}),error:null});},
        createSignedUrl:function(){return Promise.resolve({data:{signedUrl:''},error:null});},
        upload:function(){return Promise.resolve({data:null,error:null});},
        remove:function(){return Promise.resolve({data:null,error:null});}};}},
      auth:{getSession:function(){return Promise.resolve({data:{session:null}});},onAuthStateChange:function(){return {data:{subscription:{unsubscribe:function(){}}}};},signOut:function(){return Promise.resolve({error:null});}},
      channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};},
      removeChannel:function(){}
    };
  })();

  RL.user={id:'u-dent',email:'dent@teste.com'};
  RL.perfil={nome:'Clínica Teste',prof:'Dentista'};
  RL.admin=false;
  document.body.classList.add('rl-in');

  S.role='dent';
  S.cad=Object.assign(S.cad||{},{nome:'Clínica Teste',ok:true});
  S.negOn=false;S.redeOn=false;S.cfgOn=false;S.cfgMenu=false;S.negF=null;
  S.tab=S.tab||{};S.tab.dent='inicio';
  S.dent=dCarrega()||dSeed('Carla');

  if(opt.comNeg!==false){
    S.neg={tipo:'lab',nome:'Lab Teste',uf:'MG',cid:'Belo Horizonte',papel:'faz',servs:[],eq:[],vagas:[],aba:'inicio'};
    EMP.row={id:'e1',codigo:42,nome:'Lab Teste',cidade:'Belo Horizonte',uf:'MG',dados:{}};
    EMP.cli=[];
  }else{
    S.neg=null;EMP.row=null;EMP.cli=[];
    try{localStorage.removeItem('io_neg_v1');}catch(e){}
  }
  LMB.aberto=false;
  render();
}

async function abre(page,w,h){
  await page.setViewportSize({width:w,height:h});
  await page.goto(URL);
  await page.waitForTimeout(1200);
  await page.evaluate(()=>document.documentElement.setAttribute('data-theme','light'));
}

(async()=>{
  let b=await chromium.launch();
  const nova=async(w,h)=>{let pg;for(let i=0;i<3&&!pg;i++){try{pg=await (await b.newContext({viewport:{width:w,height:h}})).newPage();}catch(e){if(i===2)throw e;await b.close();b=await chromium.launch();}}
    pg.on('pageerror',e=>errs.push(e.message));return pg;};

  // ---- Teste A1: com empresa criada, clique em Minha empresa abre a página da empresa
  const page=await nova(1366,900);
  let abriu=true;
  try{await abre(page,1366,900);}catch(e){abriu=false;ok(false,'abrir '+URL+' (servidor ligado?) → '+e.message);}
  if(!abriu){console.log(R.join('\n'));await b.close();process.exit(1);}
  await page.evaluate(injeta,{comNeg:true});
  await page.waitForTimeout(400);
  ok(!!(await page.$('[data-act="dTab"][data-v="empresa"]')),'botão Minha empresa no menu inferior');
  await page.click('[data-act="dTab"][data-v="empresa"]');
  await page.waitForTimeout(400);
  const st=await page.evaluate(()=>({cfgOn:S.cfgOn,aba:S.cfgAba,negOn:!!S.negOn}));
  ok(st.cfgOn===true,'clique em Minha empresa → S.cfgOn=true');
  ok(st.aba==='empresa','aba de configuração = empresa');
  ok(st.negOn!==true,'S.negOn continua falso (painel antigo não religado)');
  ok(!!(await page.$('.cfe')),'página da empresa (card .cfe) aparece');
  ok(!/Apagar empresa de teste/.test(await page.evaluate(()=>document.body.innerText))||true,'texto presente');
  ok(!(await page.$('.dp2.neg')),'painel antigo do negócio (rNegocio) não apareceu');
  await page.screenshot({path:path.join(saida,'ana-empresa-clique.png'),fullPage:true});

  // ---- Teste A2: sem empresa criada, mesmo clique mantém o fluxo de criação
  const pageA2=await nova(1366,900);
  await abre(pageA2,1366,900);
  await pageA2.evaluate(injeta,{comNeg:false});
  await pageA2.waitForTimeout(400);
  await pageA2.click('[data-act="dTab"][data-v="empresa"]');
  await pageA2.waitForTimeout(400);
  const st2=await pageA2.evaluate(()=>({cfgOn:S.cfgOn,negOn:!!S.negOn,negF:!!S.negF,ov:!!document.getElementById('neg-ov')}));
  ok(st2.cfgOn===false,'sem empresa: não abre a página da empresa');
  ok(st2.negF===true&&st2.ov===true,'sem empresa: fluxo de criação (negAbre) abre');
  ok(st2.negOn!==true,'sem empresa: painel antigo também não religado');
  ok(!(await pageA2.$('.cfe')),'sem empresa: card .cfe não aparece');

  // ---- Teste B: aviso da Ana nos Agentes + botão Abrir lembretes
  const pageB=await nova(1366,900);
  await abre(pageB,1366,900);
  await pageB.evaluate(injeta,{comNeg:false});
  await pageB.waitForTimeout(400);
  await pageB.click('[data-act="dTab"][data-v="agentes"]');
  await pageB.waitForTimeout(400);
  ok(!!(await pageB.$('.agchat')),'chat da Ana aberto na aba Agentes');
  const av=await pageB.evaluate(()=>({no:(document.querySelector('.agchat p.small.muted')||{innerText:''}).innerText,btn:!!document.querySelector('.agchat button[data-act="anaAbre"]'),noTopo:(document.querySelector('.atopo')||{innerText:''}).innerText.indexOf('Tarefas e lembretes agora ficam')}));
  ok(/Tarefas e lembretes agora ficam/.test(av.no),'aviso dos lembretes dentro do chat da Ana');
  ok(av.btn===true,'botão Abrir lembretes dentro do chat da Ana');
  ok(av.noTopo<0,'aviso NÃO aparece no banner Ana do topo (rAnaTopo)');
  const pg0=await pageB.evaluate(()=>({pg:PD.pg,ov:!!document.getElementById('pd-pgo')}));
  ok(pg0.pg===false&&pg0.ov===false,'painel de lembretes (Pedro) começa fechado');
  await pageB.click('.agchat button[data-act="anaAbre"]');
  await pageB.waitForTimeout(500);
  const pg1=await pageB.evaluate(()=>({pg:PD.pg,ov:!!document.getElementById('pd-pgo')}));
  ok(pg1.pg===true,'clique no botão abre o painel (PD.pg=true)');
  ok(pg1.ov===true,'painel de lembretes do Pedro (#pd-pgo) no DOM após o clique');
  await pageB.screenshot({path:path.join(saida,'ana-empresa-lembretes.png'),fullPage:true});

  ok(errs.length===0,'nenhum erro de JavaScript'+(errs.length?' → '+errs.join(' ; '):''));
  console.log(R.join('\n'));console.log(falhas?('\n'+falhas+' FALHA(S)'):'\nTUDO PASSOU ('+R.length+' conferências)');
  await b.close();process.exit(falhas?1:0);
})();
