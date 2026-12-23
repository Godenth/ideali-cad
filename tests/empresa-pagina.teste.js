// Configurações · Minha empresa vira a página da empresa na Rede (Odonto).
// Roda contra o servidor local: python -m http.server 8765 na raiz do repo.
// node tests/empresa-pagina.teste.js
const {chromium}=require('playwright');
const path=require('path'),fs=require('fs');
const URL='http://localhost:8765/odonto/app/';
const saida=path.join(__dirname,'saida');
if(!fs.existsSync(saida))fs.mkdirSync(saida,{recursive:true});
let falhas=0;const R=[];const errs=[];
const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};

function injeta(dados){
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

  RL.user={id:'u-lab',email:'lab@teste.com'};
  RL.perfil={nome:'Lab Teste',prof:'Protético'};
  RL.admin=false;
  document.body.classList.add('rl-in');

  S.role='prot';
  S.cad=Object.assign(S.cad||{},{nome:'Lab Teste',ok:true});
  S.negOn=false;S.redeOn=false;

  EMP.row=Object.assign({id:'emp1',codigo:42,nome:'Lab Teste',cidade:'Belo Horizonte',uf:'MG',dados:{}},dados||{});
  EMP.cli=[];

  S.neg={tipo:'lab',nome:'Lab Teste',uf:'MG',cid:'Belo Horizonte',papel:'faz',cargo:'',rt:'Otávio Souza',dono:'Lab Teste',servs:[],eq:[],vagas:[{id:'nv_1',cargo:'Ceramista',area:'Protético',det:'CLT · seg a sex',conf:false,quando:'2026-12-01'},{id:'nv_2',cargo:'Recepção',area:'Corporativo',det:'CLT',conf:true,quando:'2026-12-05'}],criado:'2026-11-01',aba:'inicio'};
  try{localStorage.setItem('io_neg_v1',JSON.stringify(S.neg));}catch(e){}
  S.cfgOn=true;S.cfgAba='empresa';
  render();
}

function injetaMembro(){MEM.dono='u-dono';MEM.empresa='Lab Teste';MEM.cargo='Protético';render();}
function injetaPerfil(){
  EMP.row.perfil={sobre:'Fazemos zircônia fresada e protocolos digitais com entrega rápida.',esp:['Zircônia fresada','Coroa sobre implante'],softs:['Exocad'],maqs:['Fresadora 5 eixos'],entrega:['Motoboy','Retirada no laboratório'],prazos:[{t:'Coroa em zircônia',d:5}],horario:'seg a sex, 8h às 18h',whats:'31999998888',whats_ab:false,insta:'@labteste',insta_ab:true,logo:null,capa:null,fotos:[{cat:'Protocolos',f:['f/1.jpg','f/2.jpg']},{cat:'Coroas',f:[]}]};
  render();
}
async function abre(page,w,h){
  await page.setViewportSize({width:w,height:h});
  await page.goto(URL);
  await page.waitForTimeout(1200);
  await page.evaluate(()=>document.documentElement.setAttribute('data-theme','light'));
  await page.evaluate(injeta);
  await page.waitForTimeout(400);
}

(async()=>{
  let b=await chromium.launch();
  const nova=async(w,h)=>{let pg;for(let i=0;i<3&&!pg;i++){try{pg=await (await b.newContext({viewport:{width:w,height:h}})).newPage();}catch(e){if(i===2)throw e;await b.close();b=await chromium.launch();}}
    pg.on('pageerror',e=>errs.push(e.message));return pg;};
  const page=await nova(1366,900);
  let abriu=true;
  try{await abre(page,1366,900);}catch(e){abriu=false;ok(false,'abrir '+URL+' (servidor ligado?) → '+e.message);}
  if(!abriu){console.log(R.join('\n'));await b.close();process.exit(1);}

  const txt=()=>page.evaluate(()=>document.body.innerText);
  ok(!!(await page.$('.cfe')),'topo com capa/logo (card .cfe) aparece');
  ok(/Lab Teste/.test((await page.$eval('.cfe-id h2',x=>x.innerText))),'nome da empresa no topo');
  ok(/Laboratório de prótese · Belo Horizonte \/ MG/.test((await page.$eval('.cfe-id',x=>x.innerText)).replace(/\s+/g,' ')),'tipo e cidade/UF no topo');
  ok(!!(await page.$('[data-act="epfAbre"]')),'botão Editar página presente');
  ok((await page.$$eval('[data-act="epfAbre"]',x=>x.length))>=2,'botão Pôr logo presente (sem logo)');
  ok(!!(await page.$('[data-act="redeVer"][data-v="rneg"]')),'botão Ver como os outros veem');
  ok(!/Apagar empresa de teste/.test(await txt()),'botão Apagar empresa de teste sumiu');
  ok(!/Apagar negócio de teste/.test(await txt()),'botão Apagar negócio de teste não aparece aqui');
  await page.screenshot({path:path.join(saida,'empresa-pagina-pc.png'),fullPage:true});

  // perfil preenchido
  await page.evaluate(injetaPerfil);await page.waitForTimeout(400);
  ok(/Fazemos zircônia fresada/.test(await page.$eval('.cfe-s',x=>x.innerText)),'Sobre a empresa mostra o texto do perfil');
  ok((await page.$$eval('.cfe-s .epv-chips span',x=>x.length))>=2,'chips de especialidades no Sobre');
  ok((await page.$$eval('.cfe-s .epv-albs .epv-alb',x=>x.length))>=1,'mini-galeria de fotos no Sobre');
  ok(/liberado após o contato/.test(await page.$eval('.cfe-s',x=>x.innerText)),'contato fechado mostra cadeado "liberado após o contato"');
  ok(/Instagram @labteste/.test(await page.$eval('.cfe-s',x=>x.innerText)),'contato aberto mostra o Instagram');

  // vagas
  ok(/A vaga aparece na página da sua empresa/.test(await txt()),'subtítulo novo das vagas');
  ok(!/A vaga aparece na Rede Ideali/.test(await txt()),'subtítulo antigo sumiu');
  ok(!!(await page.$('[data-act="negVaga"]'))&&/Publicar vaga/.test(await page.$eval('[data-act="negVaga"]',x=>x.innerText)),'botão Publicar vaga');
  ok(!/Publicar na Rede/.test(await txt()),'botão "Publicar na Rede" sumiu');
  const conf=await page.$eval('.neg-conf',x=>getComputedStyle(x).display);
  ok(conf==='none','bloco Vaga confidencial escondido (código preservado)');
  ok((await page.$$eval('.neg-li .small.muted',x=>x.join('|'))).indexOf('0 interessados')<0,'lista sem "0 interessados"');
  ok(/Ver como os outros veem/.test(await page.$eval('.card .row [data-act="redeVer"]',x=>x.innerText)),'botão Ver como os outros veem em Minhas vagas');
  ok(/Esta vaga está aparecendo com o nome da sua empresa/.test(await txt()),'aviso da vaga confidencial publicada');
  ok((await page.$$eval('[data-act="negVagaTira"]',x=>x.length))===2,'Tirar do ar em cada vaga');

  // editor (lab)
  await page.click('.cfe button[data-act="epfAbre"]:has-text("Editar página")');await page.waitForSelector('.epf');await page.waitForTimeout(400);
  const ov=await page.$eval('.epf',x=>x.innerText);
  ok(/o laboratório faz de melhor/.test(await page.$eval('#epf-sobre',x=>x.placeholder)),'placeholder do Sobre fala de laboratório');
  ok(/@sualaboratorio/.test(await page.$eval('#epf-ig',x=>x.placeholder)),'placeholder do Instagram @sualaboratorio');
  ok(/Especialidades/.test(ov)&&/Máquinas/.test(ov),'lab: Especialidades e Máquinas aparecem');
  ok(/Retirada no laboratório/.test(ov),'lab: Entrega mantém Retirada no laboratório');
  ok(/Você publica e tira vagas em Minha empresa/.test(ov.replace(/\s+/g,' ')),'texto das vagas aponta para Minha empresa');
  ok(!/Equipe → Vagas/.test(ov),'texto antigo Equipe → Vagas sumiu');
  await page.screenshot({path:path.join(saida,'empresa-editor-lab-pc.png')});
  await page.click('.epf [data-epf="fecha"]');await page.waitForTimeout(300);

  // editor (clínica)
  await page.evaluate(()=>{S.neg.tipo='clinica';EPF.p=null;EPF.on=false;render();});await page.waitForTimeout(300);
  await page.click('.cfe button[data-act="epfAbre"]:has-text("Editar página")');await page.waitForSelector('.epf');await page.waitForTimeout(400);
  const ovc=await page.$eval('.epf',x=>x.innerText);
  ok(/a sua clínica faz de melhor/.test(await page.$eval('#epf-sobre',x=>x.placeholder)),'clínica: placeholder do Sobre');
  ok(/@suaclinica/.test(await page.$eval('#epf-ig',x=>x.placeholder)),'clínica: placeholder do Instagram');
  ok(!/Especialidades/.test(ovc),'clínica: Especialidades escondida');
  ok(!/Máquinas/.test(ovc),'clínica: Máquinas escondida');
  ok(/Softwares/.test(ovc),'clínica: Softwares mantido');
  ok(/Retirada no local/.test(ovc)&&!/Retirada no laboratório/.test(ovc),'clínica: Retirada no local');
  await page.screenshot({path:path.join(saida,'empresa-editor-clinica-pc.png')});
  // salvar → página de trás atualiza
  await page.$eval('#epf-sobre',x=>{x.value='Sobre novo pela clínica.';});
  await page.click('.epf [data-epf="salva"]');await page.waitForTimeout(600);
  ok(/Sobre novo pela clínica\./.test(await page.$eval('.cfe-s',x=>x.innerText)),'epfSalva: página de trás redesenha com o perfil novo');
  await page.click('.epf [data-epf="fecha"]');await page.waitForTimeout(300);

  // membro da equipe: só visualiza
  await page.evaluate(injetaMembro);await page.waitForTimeout(300);
  ok(!(await page.$('.cfe [data-act="epfAbre"]')),'membro: Editar página/Pôr logo escondidos');
  ok(!!(await page.$('[data-act="redeVer"][data-v="rneg"]')),'membro: Ver como os outros veem continua');

  // celular (contexto próprio: resize no app recarrega a página quando <1024px)
  const page2=await nova(390,844);
  await page2.goto(URL);await page2.waitForTimeout(1200);
  await page2.evaluate(()=>document.documentElement.setAttribute('data-theme','light'));
  await page2.evaluate(injeta);await page2.evaluate(injetaPerfil);await page2.waitForTimeout(400);
  const larg=await page2.evaluate(()=>{var o=[];document.querySelectorAll('body *').forEach(function(e){var r=e.getBoundingClientRect();if(r.right>392&&r.width>0)o.push((e.className||e.tagName)+' '+Math.round(r.right));});return document.documentElement.scrollWidth;});
  ok(larg<=391,'celular sem rolagem para o lado');
  try{await page2.screenshot({path:path.join(saida,'empresa-pagina-cel.png'),fullPage:true});}
  catch(e){await page2.waitForTimeout(800);await page2.screenshot({path:path.join(saida,'empresa-pagina-cel.png')});}

  ok(errs.length===0,'nenhum erro de JavaScript'+(errs.length?' → '+errs.join(' ; '):''));
  console.log(R.join('\n'));console.log(falhas?('\n'+falhas+' FALHA(S)'):'\nTUDO PASSOU ('+R.length+' conferências)');
  await b.close();process.exit(falhas?1:0);
})();
