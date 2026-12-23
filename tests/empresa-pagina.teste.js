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

  // etiquetas clicáveis
  const vai=async(t,p)=>{await (p||page).click('.cfe .ets [data-v="'+t+'"]');await (p||page).waitForTimeout(200);};
  const painel=()=>page.$eval('.ets-p',x=>x.innerText);
  ok((await page.$$eval('.cfe .ets button',x=>x.map(b=>b.getAttribute('data-v')).join()))==='sobre,fotos,vagas,contato,equipe,dados','6 etiquetas na ordem certa');
  ok(await page.$eval('.cfe .ets [data-v="sobre"]',x=>x.getAttribute('aria-selected')==='true'),'abre em Sobre');
  for(const [t,re] of [['fotos',/Colocar fotos/],['vagas',/Minhas vagas/],['contato',/Colocar contato/],['equipe',/Equipe/],['dados',/Otávio Souza/],['sobre',/Completar página/]]){
    await vai(t);ok(re.test(await painel())&&(await page.$$eval('.cfe .ets [aria-selected="true"]',x=>x.map(b=>b.getAttribute('data-v')).join()))===t,'clique em '+t+' troca o conteúdo');}
  ok(!/Minhas vagas|Dados da empresa|Contato para as clínicas|Convidar/.test(await page.$eval('.cfe',x=>x.parentElement.innerText)),'só aparece uma parte por vez, sem cartão solto embaixo');
  await vai('contato');ok(/Contato para as clínicas/.test(await painel()),'formulário de contato das clínicas fica em Contato');
  ok(await page.evaluate(()=>getComputedStyle(document.querySelector('.cfe')).animationName==='none'),'trocar de etiqueta não pisca a página');
  await vai('sobre');
  await page.keyboard.press('ArrowRight');await page.waitForTimeout(150);
  ok(await page.$eval('.cfe .ets [data-v="fotos"]',x=>x.getAttribute('aria-selected')==='true'&&document.activeElement===x),'seta do teclado passa para a próxima etiqueta');
  await vai('sobre');

  // perfil preenchido
  await page.evaluate(injetaPerfil);await page.waitForTimeout(400);
  ok(/Fazemos zircônia fresada/.test(await page.$eval('.cfe-s',x=>x.innerText)),'Sobre a empresa mostra o texto do perfil');
  ok((await page.$$eval('.cfe-s .epv-chips span',x=>x.length))>=2,'chips de especialidades no Sobre');
  await vai('fotos');ok((await page.$$eval('.cfe-s .epv-gal img',x=>x.length))===2,'Fotos mostra as 2 fotos');
  await vai('contato');
  ok(/liberado após o contato/.test(await page.$eval('.cfe-s',x=>x.innerText)),'contato fechado mostra cadeado "liberado após o contato"');
  ok(/Instagram\s+@labteste/.test(await page.$eval('.cfe-s',x=>x.innerText)),'contato aberto mostra o Instagram');

  // vagas
  await vai('vagas');
  ok(!(await page.$('#nv-cargo')),'sem formulário solto em Vagas');
  ok(/A vaga aparece na página da sua empresa/.test(await txt()),'subtítulo novo das vagas');
  ok(!/A vaga aparece na Rede Ideali/.test(await txt()),'subtítulo antigo sumiu');
  ok(/Publicar vaga/.test(await page.$eval('[data-act="vagaNova"]',x=>x.innerText)),'botão Publicar vaga');
  ok(!/Publicar na Rede/.test(await txt()),'botão "Publicar na Rede" sumiu');
  ok((await page.$$eval('.neg-li .small.muted',x=>x.join('|'))).indexOf('0 interessados')<0,'lista sem "0 interessados"');
  ok(/Ver como os outros veem/.test(await page.$eval('.card .row [data-act="redeVer"]',x=>x.innerText)),'botão Ver como os outros veem em Minhas vagas');
  ok(/Esta vaga está aparecendo com o nome da sua empresa/.test(await txt()),'aviso da vaga confidencial publicada');
  ok((await page.$$eval('[data-act="negVagaTira"]',x=>x.length))===2,'Tirar do ar em cada vaga');

  // página especial de vaga, dentro da Rede
  await page.click('[data-act="vagaNova"]');await page.waitForSelector('#vn-f',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(1500);
  ok(!(await page.$('.vn.pausa')),'animação da página começa quando a cortina abre');
  ok(await page.evaluate(()=>S.redeOn&&!S.cfgOn&&S.rede.sec==='publicar'),'+ Publicar vaga sai das Configurações e entra na Rede');
  ok(!(await page.$('.rct')),'transição termina e some');
  await page.screenshot({path:path.join(saida,'vaga-nova-pc.png')});
  await page.click('.vn-pub');ok(/Digite o cargo/.test(await page.$eval('#vn-erro',x=>x.innerText))&&!(await page.$('.vn-ok')),'sem cargo: avisa e não publica');
  await page.click('[data-vn="area"][data-v="Corporativo"]');
  for(const [ar,pr] of [['Dentista','Dentista'],['Protético','Protético'],['ASB / TSB','ASB / TSB'],['Indústria e comércio','Indústria e comércio'],['Estágio','Estudante'],['Corporativo','Corporativo']]){
    await page.click('[data-vn="area"][data-v="'+ar+'"]');
    const [vg,pf]=await page.evaluate(pr=>[[].map.call(document.querySelectorAll('#vn-sug [data-vn]'),b=>b.getAttribute('data-v')),cargosDe({prof:pr}).filter(x=>!/^Dono de |^Não estou/.test(x))],pr);
    ok(vg.length>0&&JSON.stringify(vg)===JSON.stringify(pf),ar+': mesmos cargos do cadastro do perfil ('+vg.length+')');}
  await page.click('[data-vn="cargo"][data-v="Gerente de clínica"]');ok((await page.$eval('#vn-cargo',x=>x.value))==='Gerente de clínica','sugestão preenche o cargo');
  await page.click('[data-vn="area"][data-v="Dentista"]');ok((await page.$eval('#vn-cargo',x=>x.value))===''&&(await page.evaluate(()=>S.vn.cargo))==='','trocar de área limpa o cargo que não é dela');
  await page.click('[data-vn="area"][data-v="Corporativo"]');
  await page.fill('#vn-cargo','Cadista <b>');await page.click('[data-vn="ct"][data-v="PJ"]');await page.fill('#vn-det','seg a sex');
  ok(/Cadista <b>[\s\S]*Corporativo[\s\S]*PJ[\s\S]*seg a sex/.test(await page.$eval('#vn-prev',x=>x.innerText)),'cartão acompanha o que a pessoa escolhe, sem aceitar HTML');
  await page.evaluate(()=>render());ok((await page.$eval('#vn-det',x=>x.value+(document.activeElement===x)))==='seg a sextrue','redesenho no meio não perde o texto nem o cursor');
  await page.fill('#vn-cargo','Cadista');await page.keyboard.press('Enter');await page.waitForTimeout(2300);
  ok(/Vaga publicada/.test(await page.$eval('.vn-ok',x=>x.innerText)),'publicar mostra a confirmação');
  const nv=await page.evaluate(()=>S.neg.vagas[0]);ok(nv.cargo==='Cadista'&&nv.area==='Corporativo'&&nv.det==='PJ · seg a sex'&&(await page.evaluate(()=>S.neg.vagas.length))===3,'vaga gravada certa, uma vez só');
  await page.screenshot({path:path.join(saida,'vaga-publicada-pc.png')});
  await page.click('[data-act="vagaOutra"]');ok((await page.$eval('#vn-cargo',x=>x.value))==='','Publicar outra começa em branco');
  await page.click('[data-act="vagaVolta"]');await page.waitForSelector('.cfe',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(300);
  ok(/Cadista/.test(await painel())&&/Minhas vagas/.test(await painel()),'voltar cai em Minha empresa, etiqueta Vagas');
  await page.click('[data-act="negVagaTira"]');await page.waitForTimeout(200);
  ok((await page.$$eval('[data-act="negVagaTira"]',x=>x.length))===2&&/Minhas vagas/.test(await painel()),'tirar do ar: continua em Vagas');
  await vai('sobre');

  // como os outros veem
  const publico=async d=>{await page.evaluate(d=>{EPF.ver={id:'x',d:d};epvPinta();},d);await page.waitForTimeout(200);};
  const PUB={id:'E00042',nome:'Lab Teste',tipo:'lab',cidade:'Belo Horizonte',uf:'MG',sobre:'Texto público.',esp:['Zircônia'],fotos:[{cat:'Protocolos',f:['f/1.jpg','f/2.jpg']}],vagas:[{cargo:'Ceramista',area:'Protético',det:'CLT'}],tem_whats:true,horario:'8h às 18h'};
  await publico(PUB);
  ok((await page.$$eval('.epv .ets button',x=>x.map(b=>b.getAttribute('data-epvt')).join()))==='sobre,fotos,vagas,contato','público: mesmas etiquetas, sem Dados');
  ok(!!(await page.$('.epv [data-act="redeCont"]')),'público: Pedir contato sempre à vista');
  for(const [t,re] of [['vagas',/Ceramista/],['contato',/liberado após o contato[\s\S]*8h às 18h/],['fotos',/Protocolos/],['sobre',/Texto público/]]){
    await page.click('.epv [data-epvt="'+t+'"]');await page.waitForTimeout(150);ok(re.test(await page.$eval('.epv .ets-p',x=>x.innerText)),'público: clique em '+t);}
  await page.screenshot({path:path.join(saida,'empresa-publica-pc.png')});
  await page.click('.epv [data-epvt="fotos"]');await page.click('.epv [data-epa]');await page.waitForTimeout(150);
  ok(!!(await page.$('.epa')),'público: foto abre grande');
  await page.click('[data-epa2="fecha"]');
  await publico({id:'E00043',nome:'Vazia',tipo:'lab'});
  ok((await page.$$eval('.epv .ets button',x=>x.length))===2,'público: etiqueta sem conteúdo não aparece');
  await page.click('.epv-x');await page.waitForTimeout(150);
  ok(!(await page.$('.epv')),'público: fechar funciona');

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

  await vai('vagas');
  ok(!(await page.$('[data-act="vagaNova"]'))&&!(await page.$('[data-act="negVagaTira"]')),'membro: não publica nem tira vaga');
  ok(!/inove/i.test(await page.$eval('.cfe',x=>x.parentElement.innerText)),'nada da Inove para usuário comum');

  // Rede: clicar no cartão da clínica abre o perfil com etiquetas
  const page3=await nova(1366,900);await page3.goto(URL);await page3.waitForTimeout(1200);await page3.evaluate(injeta);
  await page3.evaluate(()=>{var PF={id:'E00077',nome:'Clínica Exemplo',tipo:'clinica',cidade:'Rio de Janeiro',uf:'RJ',sobre:'Clínica de teste.',vagas:[{cargo:'ASB',area:'ASB / TSB',det:'CLT'}]};
    window._pedidos=[];SB.rpc=function(n,a){window._pedidos.push(n+':'+(a&&a.p_id||''));return Promise.resolve({data:n==='odo_empresa_perfil'?PF:[],error:null});};
    REDE_EMP.clinicas=[{id:'E00077',nome:'Clínica Exemplo',cid:'Rio de Janeiro / RJ',loc:'Rio de Janeiro / RJ',tags:['Clínica'],ok:0},{id:'F00001',nome:'Clínica Pré',cid:'Rio de Janeiro / RJ',loc:'Rio de Janeiro / RJ',tags:['Clínica'],ok:0,pre:true}];REDE_REAL.emp=true;S.cfgOn=false;S.redeOn=true;S.rede.sec='clinicas';render();});
  await page3.waitForTimeout(900);
  ok((await page3.$$eval('.rcard',x=>x.length))>=2,'Rede mostra os cartões das clínicas');
  const cx=await (await page3.$('.rc-ab .rc-tags')).boundingBox();await page3.mouse.click(cx.x+cx.width-6,cx.y+cx.height/2);await page3.waitForTimeout(400);
  ok(!!(await page3.$('.epv .ets'))&&/Clínica Exemplo/.test(await page3.$eval('.epv',x=>x.innerText))&&(await page3.evaluate(()=>window._pedidos.includes('odo_empresa_perfil:E00077'))),'clicar no cartão abre o perfil certo, com etiquetas');
  await page3.click('.epv [data-epvt="vagas"]');await page3.waitForTimeout(150);
  ok(/ASB/.test(await page3.$eval('.epv .ets-p',x=>x.innerText)),'perfil aberto pela Rede: etiquetas funcionam');
  await page3.screenshot({path:path.join(saida,'empresa-rede-pc.png')});
  await page3.click('.epv-x');await page3.waitForTimeout(150);
  await page3.click('.rc-ab [data-act="redeSeg"]');await page3.waitForTimeout(200);
  ok(!(await page3.$('.epv')),'botão Seguir não abre o perfil');

  await page.evaluate(()=>{S.cfgOn=false;S.redeOn=true;S.rede.sec='publicar';S.vn=null;render();});
  ok(!(await page.$('#vn-f'))&&/Só o dono/.test(await page.$eval('.vn',x=>x.innerText)),'membro: página de vaga não abre pelo endereço');

  // celular (contexto próprio: resize no app recarrega a página quando <1024px)
  const page2=await nova(390,844);
  await page2.goto(URL);await page2.waitForTimeout(1200);
  await page2.evaluate(()=>document.documentElement.setAttribute('data-theme','light'));
  await page2.evaluate(injeta);await page2.evaluate(injetaPerfil);await page2.waitForTimeout(400);
  const larg=await page2.evaluate(()=>{var o=[];document.querySelectorAll('body *').forEach(function(e){var r=e.getBoundingClientRect();if(r.right>392&&r.width>0)o.push((e.className||e.tagName)+' '+Math.round(r.right));});return document.documentElement.scrollWidth;});
  ok(larg<=391,'celular sem rolagem para o lado');
  try{await page2.screenshot({path:path.join(saida,'empresa-pagina-cel.png'),fullPage:true});}
  catch(e){await page2.waitForTimeout(800);await page2.screenshot({path:path.join(saida,'empresa-pagina-cel.png')});}

  await vai('dados',page2);
  ok(await page2.$eval('.cfe .ets',n=>{var b=n.querySelector('[aria-selected="true"]').getBoundingClientRect();return b.right<=391&&b.left>=0;}),'celular: etiqueta escolhida fica à vista');
  await page2.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await page2.screenshot({path:path.join(saida,'empresa-dados-cel-escuro.png')});

  await page2.evaluate(()=>{S.cfeT='vagas';render();});await page2.click('[data-act="vagaNova"]');await page2.waitForSelector('#vn-f',{timeout:6000});await page2.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page2.waitForTimeout(1500);
  ok((await page2.evaluate(()=>document.documentElement.scrollWidth))<=391,'celular: página de vaga sem rolagem para o lado');
  await page2.screenshot({path:path.join(saida,'vaga-nova-cel.png'),fullPage:true});

  ok(errs.length===0,'nenhum erro de JavaScript'+(errs.length?' → '+errs.join(' ; '):''));
  console.log(R.join('\n'));console.log(falhas?('\n'+falhas+' FALHA(S)'):'\nTUDO PASSOU ('+R.length+' conferências)');
  await b.close();process.exit(falhas?1:0);
})();
