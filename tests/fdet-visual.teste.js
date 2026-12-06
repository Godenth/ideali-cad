// Parte D: conferencia visual da tela nova de detalhe do mes (Financeiro do laboratorio).
// Roda contra o servidor local: python -m http.server 8765 na raiz do repo.
// node tests/fdet-visual.teste.js
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const URL='http://localhost:8765/odonto/app/';
const saida=path.join(__dirname,'saida');
if(!fs.existsSync(saida))fs.mkdirSync(saida,{recursive:true});
let falhas=0;const R=[];const errs=[];
const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};

function injeta(admin){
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
  RL.perfil={nome:'Lab Teste',prof:'Prot\u00e9tico'};
  RL.admin=admin;
  document.body.classList.add('rl-in');

  S.role='prot';
  S.cad=Object.assign(S.cad||{},{nome:'Lab Teste',ok:true});
  S.negOn=false;S.redeOn=false;

  EMP.row={id:'emp1',dados:{}};
  EMP.cli=[{id:'cV',nome:'Dr. Velcis Ribeiro',reg:7,whatsapp:'11999998888',ativo:true}];

  pedAtivo=function(){return true;};

  PED.carregado=true;PED.erro='';PED.cad=[];
  PED.L=[
    {id:'p1',numero:1,cliente_id:'cV',paciente:'Ana Paula',status:'entregue',trabalho:'Coroa em zirc\u00f4nia',criado_em:'2026-11-03T10:00:00-03:00',valor:300},
    {id:'p2',numero:2,cliente_id:'cV',paciente:'Bruno Costa',status:'entregue',trabalho:'Faceta em dissilicato',criado_em:'2026-11-12T10:00:00-03:00',valor:400},
    {id:'p3',numero:3,cliente_id:'cV',paciente:'Carla Dias',status:'entregue',trabalho:'PPR',criado_em:'2026-11-20T10:00:00-03:00',valor:250}
  ];

  FIN.M=[
    {id:'m1',cliente_id:'cV',ano:2026,mes:10,valor_mes:2000,valor_componente:0},
    {id:'m2',cliente_id:'cV',ano:2026,mes:11,valor_mes:2345,valor_componente:0,valor_desconto:0,extrato_path:'u-lab/extratos/2026-11.pdf',extrato_recebido:true,enviado:false,abater_credito:false},
    {id:'m3',cliente_id:'cV',ano:2026,mes:12,valor_mes:1800,valor_componente:0}
  ];
  FIN.P=[
    {id:'p1',mes_id:'m1',valor:2600,data:'2026-11-02',comprovante_path:'comprovantes/out.pdf'},
    {id:'p2',mes_id:'m2',valor:1000,data:'2026-11-06',obs:'Pix',comprovante_path:'comprovantes/1000.pdf',conferencia:'ok'},
    {id:'p3',mes_id:'m2',valor:575,data:'2026-11-21'},
    {id:'p4',mes_id:'m2',valor:200,data:'2026-11-10',anulado_em:'2026-11-12T10:00:00Z',anulado_motivo:'Duplicado'}
  ];
  FIN.C=[];
  FIN.cfg={comissao_pct:10,chave_pix:'34 832 219 0001 79'};
  FIN.ano=2026;FIN.mes=11;FIN.carregado=true;FIN.erro='';FIN.ed='m2';FIN.cob=null;FIN.nfOpen=false;FIN.busy=false;

  S.tab.prot='financeiro';
  render();
}

function injetaCenario(o){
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
  RL.perfil={nome:'Lab Teste',prof:'Prot\u00e9tico'};
  RL.admin=true;
  document.body.classList.add('rl-in');

  S.role='prot';
  S.cad=Object.assign(S.cad||{},{nome:'Lab Teste',ok:true});
  S.negOn=false;S.redeOn=false;

  EMP.row={id:'emp1',dados:{}};
  EMP.cli=o.cli;

  pedAtivo=function(){return true;};

  PED.carregado=true;PED.erro='';PED.cad=[];PED.L=[];

  FIN.M=o.meses;
  FIN.P=o.pags;
  FIN.C=[];
  FIN.cfg={comissao_pct:10,chave_pix:'34 832 219 0001 79'};
  FIN.ano=o.ano||2026;FIN.mes=o.mes||11;FIN.carregado=true;FIN.erro='';FIN.ed=o.ed;FIN.cob=null;FIN.nfOpen=false;FIN.busy=false;

  S.tab.prot='financeiro';
  render();
}

async function abre(page,theme,admin){
  await page.goto(URL);
  await page.waitForTimeout(1500);
  await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),theme);
  await page.evaluate(injeta,admin);
  await page.waitForTimeout(500);
}

(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1366,height:900}});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errs.push(e.message));

  let abriu=true;
  try{await abre(page,'light',true);}catch(e){abriu=false;ok(false,'abrir '+URL+' (servidor ligado?) → '+e.message);}
  if(!abriu){console.log(R.join('\n'));await b.close();process.exit(1);}

  await page.screenshot({path:path.join(saida,'fdet-pc-claro.png'),fullPage:true});

  const v=await page.evaluate(()=>{
    var falta=document.querySelector('.fdet-falta-v'),bar=document.querySelector('.fdet-bar i');
    return {
      steps:document.querySelectorAll('.fdet-step').length,
      fpObs:!!document.querySelector('#fp-obs'),
      fpArq:!!document.querySelector('#fp-arq'),
      fxArq:!!document.querySelector('#fx-arq'),
      falta:falta?falta.innerText.trim():'',
      bar:bar?bar.style.width:'',
      bia:!!document.querySelector('.fdet-card.fdet-bia'),
      cobMonta:!!document.querySelector('.fdet-bia [data-act="cobMonta"]'),
      extratoNome:(document.querySelector('.fdet-arq-n')||{}).innerText||'',
      finArqVer:!!document.querySelector('[data-act="finArqVer"]'),
      anulado:!!document.querySelector('.finpag.anulado'),
      desanula:!!document.querySelector('[data-act="pagDesanula"]'),
      credito:(document.body.innerText||'').indexOf('No m\u00eas anterior pagou')>=0&&(document.body.innerText||'').indexOf('R$ 600,00')>=0,
      finkpis:!!document.querySelector('.finkpis')
    };
  });
  ok(v.steps===4,'4 etapas na tela (achou '+v.steps+')');
  ok(v.fpObs&&v.fpArq&&v.fxArq,'campos #fp-obs, #fp-arq e #fx-arq existem');
  ok(v.falta==='R$ 770,00','falta receber mostra R$ 770,00 (mostrou "'+v.falta+'")');
  ok(v.bar==='67%','barra de progresso em 67% (mostrou "'+v.bar+'")');
  ok(v.bia&&v.cobMonta,'card da Bia com o botao [data-act="cobMonta"]');
  ok(/2026-11\.pdf/.test(v.extratoNome)&&v.finArqVer,'extrato mostra o nome do PDF e o botao finArqVer');
  ok(v.anulado&&v.desanula,'pagamento anulado com a classe anulado e botao pagDesanula');
  ok(v.credito,'aviso de credito com o texto "No m\u00eas anterior pagou" e "R$ 600,00"');
  ok(!v.finkpis,'sem a ancora antiga .finkpis');

  await page.click('[data-act="finDetMes"][data-v="-1"]');
  await page.waitForTimeout(200);
  const out=await page.evaluate(()=>({nome:(document.querySelector('.fdet-nome')||{}).innerText||'',mes:(document.querySelector('.fdet-mes b')||{}).innerText||''}));
  ok(out.nome==='Dr. Velcis Ribeiro'&&out.mes==='Outubro de 2026','seta do mes anterior abre outubro/2026 (nome "'+out.nome+'", mes "'+out.mes+'")');
  await page.click('[data-act="finDetMes"][data-v="1"]');
  await page.waitForTimeout(200);

  await abre(page,'dark',true);
  await page.screenshot({path:path.join(saida,'fdet-pc-escuro.png'),fullPage:true});

  await abre(page,'light',false);
  await page.screenshot({path:path.join(saida,'fdet-pc-comum.png'),fullPage:true});
  await ctx.close();

  const ctx2=await b.newContext({viewport:{width:390,height:844}});
  const cel=await ctx2.newPage();
  cel.on('pageerror',e=>errs.push(e.message));
  await abre(cel,'light',true);
  await cel.screenshot({path:path.join(saida,'fdet-cel.png'),fullPage:true});
  await ctx2.close();

  const ctx3=await b.newContext({viewport:{width:1366,height:900}});
  const cen=await ctx3.newPage();
  cen.on('pageerror',e=>errs.push(e.message));

  async function abreCenario(o){
    await cen.goto(URL);
    await cen.waitForTimeout(1500);
    await cen.evaluate(t=>document.documentElement.setAttribute('data-theme',t),'light');
    await cen.evaluate(injetaCenario,o);
    await cen.waitForTimeout(500);
  }

  await abreCenario({
    cli:[{id:'cA2',nome:'Dra. Marina Alves',reg:8,whatsapp:'11999997777',ativo:true}],
    meses:[
      {id:'mA',cliente_id:'cA2',ano:2026,mes:10,valor_mes:1200,valor_componente:0},
      {id:'mB',cliente_id:'cA2',ano:2026,mes:11,valor_mes:900,valor_componente:0}
    ],
    pags:[{id:'pA',mes_id:'mA',valor:500,data:'2026-11-03'}],
    ed:'mB'
  });
  await cen.screenshot({path:path.join(saida,'fdet-pc-anterior.png'),fullPage:true});
  const a1=await cen.evaluate(()=>{
    var q=document.querySelector('.fdet-quebra');
    return {
      txt:q?q.innerText:'',
      link:!!document.querySelector('.fdet-quebra [data-act="finDetMes"][data-v="-1"]'),
      comp:document.body.innerText.indexOf('Componentes')
    };
  });
  ok(a1.txt.indexOf('Em aberto do m\u00eas anterior')>=0,'card mostra "Em aberto do m\u00eas anterior"');
  ok(a1.txt.indexOf('R$ 700,00')>=0,'valor em aberto R$ 700,00 (mostrou "'+a1.txt.replace(/\n/g,' | ')+'")');
  ok(a1.link,'link "ver outubro" existe no card');
  await cen.click('.fdet-quebra [data-act="finDetMes"][data-v="-1"]');
  await cen.waitForTimeout(200);
  const a2=await cen.evaluate(()=>({mes:(document.querySelector('.fdet-mes b')||{}).innerText||'',falta:(document.querySelector('.fdet-falta-v')||{}).innerText||''}));
  ok(a2.mes==='Outubro de 2026','link abre outubro/2026 (mostrou "'+a2.mes+'")');
  ok(a2.falta==='R$ 700,00','em outubro o faltar mostra R$ 700,00 (mostrou "'+a2.falta+'")');
  ok(a1.comp<0,'tela n\u00e3o mostra "Componentes" (anterior)');

  await abreCenario({
    cli:[{id:'cQ',nome:'Dr. Quitado',reg:9,whatsapp:'11999996666',ativo:true}],
    meses:[
      {id:'mQ1',cliente_id:'cQ',ano:2026,mes:10,valor_mes:1000,quitado:true,valor_componente:0},
      {id:'mQ2',cliente_id:'cQ',ano:2026,mes:11,valor_mes:500,valor_componente:0}
    ],
    pags:[],
    ed:'mQ2'
  });
  await cen.screenshot({path:path.join(saida,'fdet-pc-quitado.png'),fullPage:true});
  const q1=await cen.evaluate(()=>({
    txt:(document.querySelector('.fdet-quebra')||{}).innerText||'',
    link:!!document.querySelector('.fdet-quebra [data-act="finDetMes"]'),
    comp:document.body.innerText.indexOf('Componentes')
  }));
  ok(q1.txt.indexOf('Em aberto do m\u00eas anterior')<0,'quitado n\u00e3o mostra "Em aberto do m\u00eas anterior"');
  ok(!q1.link,'quitado n\u00e3o tem link finDetMes no card');
  ok(q1.comp<0,'tela n\u00e3o mostra "Componentes" (quitado)');

  async function abreLuiz(page,admin){
    await page.goto(URL);
    await page.waitForTimeout(1500);
    await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),'light');
    await page.evaluate(injetaCenario,{
      cli:[{id:'cL',nome:'Luiz Tolentino',reg:10}],
      meses:[{id:'mL',cliente_id:'cL',ano:2026,mes:5,valor_mes:3200,valor_componente:468.60,valor_desconto:0,extrato_path:'u-lab/extratos/2026-05.pdf',extrato_recebido:true,enviado:false}],
      pags:[{id:'pL',mes_id:'mL',valor:1500,data:'2026-05-12'}],
      ed:'mL',ano:2026,mes:5
    });
    await page.evaluate(function(a){RL.admin=a;render();},admin);
    await page.waitForTimeout(500);
  }

  await abreLuiz(cen,true);
  await cen.screenshot({path:path.join(saida,'fdet-luiz-master.png'),fullPage:true});
  const lz=await cen.evaluate(()=>{
    var q=document.querySelector('.fdet-quebra'),inp=document.querySelector('[data-fm="valor_componente"]'),falta=document.querySelector('.fdet-falta-v');
    return {txt:q?q.innerText:'',inp:inp?inp.value:null,falta:falta?falta.innerText.trim():''};
  });
  ok(lz.txt.indexOf('Componentes')>=0&&lz.txt.indexOf('R$ 468,60')>=0,'card mostra "Componentes" e "R$ 468,60" (mostrou "'+lz.txt.replace(/\n/g,' | ')+'")');
  ok(lz.inp==='468,60','input [data-fm="valor_componente"] vale 468,60 (mostrou "'+lz.inp+'")');
  ok(lz.falta==='R$ 1.700,00','Falta receber continua R$ 1.700,00 sem o componente (mostrou "'+lz.falta+'")');

  await abreLuiz(cen,false);
  await cen.screenshot({path:path.join(saida,'fdet-luiz-comum.png'),fullPage:true});

  await ctx3.close();

  const ctxLc=await b.newContext({viewport:{width:390,height:844}});
  const celL=await ctxLc.newPage();
  celL.on('pageerror',e=>errs.push(e.message));
  await abreLuiz(celL,true);
  await celL.screenshot({path:path.join(saida,'fdet-luiz-cel.png'),fullPage:true});
  await ctxLc.close();

  ok(errs.length===0,'nenhum pageerror'+(errs.length?' → '+errs.join(' ; '):''));

  console.log(R.join('\n'));
  console.log('\n'+(R.length-falhas)+' passaram, '+falhas+' falharam · PNGs em tests/saida/');
  await b.close();
  process.exit(falhas?1:0);
})();
