// Parte D: conferencia visual da tela nova de detalhe do mes (Financeiro do laboratorio).
// O servidor local (porta 8765) é iniciado pelo próprio teste.
// node tests/fdet-visual.teste.js
const {chromium}=require('playwright');
const http=require('http');const path=require('path'),fs=require('fs');
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
const URL='http://localhost:8767/odonto/app/';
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
  EMP.cli=[{id:'cV',nome:'Dr. Exemplo Quatro',reg:7,whatsapp:'11999998888',ativo:true}];

  pedAtivo=function(){return true;};

  PED.carregado=true;PED.erro='';PED.cad=[];
  PED.L=[
    {id:'p1',numero:1,cliente_id:'cV',paciente:'Paciente Exemplo 57',status:'entregue',trabalho:'Coroa em zirc\u00f4nia',criado_em:'2026-11-03T10:00:00-03:00',valor:300},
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
  const srv=await new Promise(res=>{const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';fs.readFile(path.join(__dirname,'..',u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(u).toLowerCase()]||'application/octet-stream'});r.end(d);});});s.listen(8767,()=>res(s));});
  process.on('unhandledRejection',e=>{console.error('ERRO: '+(e&&e.message||e));try{srv.close();}catch(_){}process.exit(1);});

  const b=await chromium.launch({args:['--disable-gpu','--disable-software-rasterizer']});
  const ctx=await b.newContext({viewport:{width:1366,height:900}});
  const page=await ctx.newPage();
  page.on('pageerror',e=>errs.push(e.message));

  let abriu=true;
  try{await abre(page,'light',true);}catch(e){abriu=false;ok(false,'abrir '+URL+' (servidor ligado?) → '+e.message);}
  if(!abriu){console.log(R.join('\n'));await b.close();process.exit(1);}

  await page.screenshot({path:path.join(saida,'fdet-pc-claro.png'),fullPage:true});

  await page.click('[data-act="finPagAbre"]');
  await page.waitForTimeout(200);
  const v=await page.evaluate(()=>{
    var bs=[].slice.call(document.querySelectorAll('.fdet-bloco')),fb=bs.filter(function(b){return /Falta pagar/.test(b.innerText);})[0];
    var cob=[].slice.call(document.querySelectorAll('[data-act="cobMonta"]')).map(function(b){return b.getAttribute('data-v');});
    var docs=[].slice.call(document.querySelectorAll('.fdet-doc-it')).map(function(d){return d.innerText.replace(/\s+/g,' ');}).join(' | ');
    return {
      resumo:bs.length,
      falta:fb?((fb.querySelector('b')||{}).innerText||''):'',
      bar:(document.querySelector('.fdet-bar i')||{}).style?(document.querySelector('.fdet-bar i').style.width||''):'',
      cob:cob,
      fxArq:!!document.querySelector('#fx-arq'),
      docs:docs,
      verExt:!!document.querySelector('[data-act="finArqVer"]'),
      modal:!!document.querySelector('#fp-obs')&&!!document.querySelector('#fp-arq'),
      modalVal:(document.querySelector('#fp-valor')||{}).value||'',
      credito:(document.body.innerText||'').indexOf('No m\u00eas anterior pagou')>=0&&(document.body.innerText||'').indexOf('R$ 600,00')>=0,
      finkpis:!!document.querySelector('.finkpis')
    };
  });
  ok(v.resumo===3,'3 blocos no resumo (Total do mês, Pago, Falta pagar) (achou '+v.resumo+')');
  ok(v.falta==='R$ 770,00','falta pagar mostra R$ 770,00 (mostrou "'+v.falta+'")');
  ok(v.bar==='67%','barra de progresso em 67% (mostrou "'+v.bar+'")');
  ok(v.cob.indexOf('m1')>=0&&v.cob.indexOf('m2')>=0&&v.cob.indexOf('bia')>=0,'outras formas de cobrar: extrato (m1), lembrete (m2) e atraso (Bia)');
  ok(v.fxArq&&v.verExt&&/Extrato \(PDF\)/.test(v.docs)&&/2026-11\.pdf/.test(v.docs)&&/Comprovantes/.test(v.docs),'documentos: extrato 2026-11.pdf com finArqVer e comprovantes');
  ok(v.modal,'modal Registrar pagamento abre com #fp-obs e #fp-arq');
  ok(v.modalVal==='770,00','modal de pagamento já vem com o valor que falta (770,00) (mostrou "'+v.modalVal+'")');
  ok(v.credito,'aviso de credito com o texto "No m\u00eas anterior pagou" e "R$ 600,00"');
  ok(!v.finkpis,'sem a ancora antiga .finkpis');
  await page.click('[data-act="finPagFecha"]');await page.waitForTimeout(150);
  await page.click('[data-act="finAnulVer"]');await page.waitForTimeout(200);
  const an=await page.evaluate(()=>({anu:!!document.querySelector('.fdet-tl-it.anu'),des:!!document.querySelector('[data-act="pagDesanula"]'),mot:(document.body.innerText||'').indexOf('Duplicado')>=0}));
  ok(an.anu&&an.des&&an.mot,'anulado aparece no histórico (motivo "Duplicado") com botão pagDesanula');

  await page.click('[data-act="finDetMes"][data-v="-1"]');
  await page.waitForTimeout(200);
  const out=await page.evaluate(()=>({nome:(document.querySelector('.fdet-nome')||{}).innerText||'',mes:(document.querySelector('.fdet-mes b')||{}).innerText||''}));
  ok(out.nome==='Dr. Exemplo Quatro'&&out.mes==='Outubro de 2026','seta do mes anterior abre outubro/2026 (nome "'+out.nome+'", mes "'+out.mes+'")');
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
    var fb=[].slice.call(document.querySelectorAll('.fdet-bloco')).filter(function(b){return /Falta pagar/.test(b.innerText);})[0];
    var lk=document.querySelector('.fdet-link');
    return {
      falta:fb?((fb.querySelector('b')||{}).innerText||''):'',
      link:lk?(lk.innerText||''):'',
      temLink:!!lk,
      comp:document.body.innerText.indexOf('Componentes')
    };
  });
  ok(a1.temLink&&/R\$\s*700,00/.test(a1.link)&&/outubro/i.test(a1.link),'link do mês anterior no bloco "Falta pagar": "+ R$ 700,00 de outubro · ver" (mostrou "'+a1.link+'")');
  await cen.click('.fdet-link');
  await cen.waitForTimeout(200);
  const a2=await cen.evaluate(()=>{var fb=[].slice.call(document.querySelectorAll('.fdet-bloco')).filter(function(b){return /Falta pagar/.test(b.innerText);})[0];return {mes:(document.querySelector('.fdet-mes b')||{}).innerText||'',falta:fb?((fb.querySelector('b')||{}).innerText||''):''};});
  ok(a2.mes==='Outubro de 2026','link abre outubro/2026 (mostrou "'+a2.mes+'")');
  ok(a2.falta==='R$ 700,00','em outubro o bloco "Falta pagar" mostra R$ 700,00 (mostrou "'+a2.falta+'")');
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
    temLink:!!document.querySelector('.fdet-link'),
    link:(document.querySelector('.fdet-link')||{}).innerText||'',
    comp:document.body.innerText.indexOf('Componentes')
  }));
  ok(!q1.temLink,'quitado n\u00e3o tem link do mês anterior (mostrou "'+q1.link+'")');
  ok(q1.comp<0,'tela n\u00e3o mostra "Componentes" (quitado)');

  async function abreExemplo(page,admin){
    await page.goto(URL);
    await page.waitForTimeout(1500);
    await page.evaluate(t=>document.documentElement.setAttribute('data-theme',t),'light');
    await page.evaluate(injetaCenario,{
      cli:[{id:'cL',nome:'Dr. Exemplo Cinco',reg:10}],
      meses:[{id:'mL',cliente_id:'cL',ano:2026,mes:5,valor_mes:3200,valor_componente:468.60,valor_desconto:0,extrato_path:'u-lab/extratos/2026-05.pdf',extrato_recebido:true,enviado:false}],
      pags:[{id:'pL',mes_id:'mL',valor:1500,data:'2026-05-12'}],
      ed:'mL',ano:2026,mes:5
    });
    await page.evaluate(function(a){RL.admin=a;render();},admin);
    await page.waitForTimeout(500);
  }

  await abreExemplo(cen,true);
  await cen.screenshot({path:path.join(saida,'fdet-exemplo-master.png'),fullPage:true});
  const lz=await cen.evaluate(()=>{
    var fb=[].slice.call(document.querySelectorAll('.fdet-bloco')).filter(function(b){return /Falta pagar/.test(b.innerText);})[0];
    return {falta:fb?((fb.querySelector('b')||{}).innerText||''):'',aj:!!document.querySelector('[data-act="finAjAbre"]')};
  });
  ok(lz.aj,'botão "Ajustar valores do mês" existe no menu Mais ações');
  await cen.click('.fdet-mais summary');await cen.waitForTimeout(150);
  await cen.click('.fdet-mais [data-act="finAjAbre"]');await cen.waitForTimeout(200);
  const lz2=await cen.evaluate(()=>{
    var inp=document.querySelector('[data-fm="valor_componente"]');
    return {inp:inp?inp.value:null,tit:(document.body.innerText||'').indexOf('Componentes (R$)')>=0};
  });
  ok(lz2.tit&&lz2.inp==='468,60','modal de ajuste mostra "Componentes (R$)" com o input valendo 468,60 (mostrou "'+lz2.inp+'")');
  ok(lz.falta==='R$ 1.700,00','bloco "Falta pagar" continua R$ 1.700,00 sem o componente (mostrou "'+lz.falta+'")');
  await cen.click('[data-act="finAjFecha"]');await cen.waitForTimeout(150);

  await abreExemplo(cen,false);
  await cen.screenshot({path:path.join(saida,'fdet-exemplo-comum.png'),fullPage:true});

  await ctx3.close();

  const ctxLc=await b.newContext({viewport:{width:390,height:844}});
  const celL=await ctxLc.newPage();
  celL.on('pageerror',e=>errs.push(e.message));
  await abreExemplo(celL,true);
  await celL.screenshot({path:path.join(saida,'fdet-exemplo-cel.png'),fullPage:true});
  await ctxLc.close();

  ok(errs.length===0,'nenhum pageerror'+(errs.length?' → '+errs.join(' ; '):''));

  console.log(R.join('\n'));
  console.log('\n'+(R.length-falhas)+' passaram, '+falhas+' falharam · PNGs em tests/saida/');
  try{srv.close();}catch(e){}
  try{srv.close();}catch(e){}
  await b.close();
  process.exit(falhas?1:0);
})();
