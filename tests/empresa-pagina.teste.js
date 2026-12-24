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
  ok(/A vaga aparece na Rede para todo mundo/.test(await txt()),'subtítulo novo das vagas');
  ok(!/A vaga aparece na Rede Ideali/.test(await txt()),'subtítulo antigo sumiu');
  ok(/Publicar vaga/.test(await page.$eval('[data-act="vagaNova"]',x=>x.innerText)),'botão Publicar vaga');
  ok(!/Publicar na Rede/.test(await txt()),'botão "Publicar na Rede" sumiu');
  ok((await page.$$eval('.neg-li .small.muted',x=>x.join('|'))).indexOf('0 interessados')<0,'lista sem "0 interessados"');
  ok(/Ver como os outros veem/.test(await page.$eval('.card .row [data-act="redeVer"]',x=>x.innerText)),'botão Ver como os outros veem em Minhas vagas');
  ok(/Esta vaga está aparecendo com o nome da sua empresa/.test(await txt()),'aviso da vaga confidencial publicada');
  ok((await page.$$eval('[data-act="negVagaTira"]',x=>x.length))===2,'Tirar do ar em cada vaga');

  // página especial de vaga, dentro da Rede
  await page.click('[data-act="vagaNova"]');await page.waitForSelector('#vn-f',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(1500);
  const tela=async t=>{await page.waitForFunction(t=>S.vn.t===t,t,{timeout:4000});await page.waitForTimeout(250);},cont=()=>page.click('.vn-pub');
  ok(!(await page.$('.va.espera'))&&(await page.$eval('#va-q',x=>x.textContent))==='Quem você está procurando?','a Ana começa a falar quando a cortina abre');
  ok(await page.$eval('#va',x=>{var r=x.getBoundingClientRect();return r.top===0&&r.left===0&&r.width===innerWidth&&r.height===innerHeight;}),'ocupa a tela cheia');
  ok(!/inove|comiss[aã]o da|inadimpl/i.test(await page.$eval('#va',x=>x.innerText)),'nada da Inove na tela da vaga');
  ok(await page.evaluate(()=>S.redeOn&&!S.cfgOn&&S.rede.sec==='publicar'),'+ Publicar vaga sai das Configurações e entra na Rede');
  ok(!(await page.$('.rct')),'transição termina e some');
  await page.screenshot({path:path.join(saida,'vaga-nova-pc.png')});
  await cont();await tela('cargo');await cont();ok(/Escolha ou escreva o cargo/.test(await page.$eval('#vn-erro',x=>x.innerText))&&(await page.evaluate(()=>S.vn.t))==='cargo'&&(await page.evaluate(()=>S.neg.vagas.length))===2,'sem cargo: avisa e não passa');
  await page.click('[data-vnp="ct"],[data-vnp="esp"]');ok((await page.evaluate(()=>S.vn.t))==='cargo','sem cargo: a trilha também não pula');
  const area=async a=>{if((await page.evaluate(()=>S.vn.t))!=='area'){await page.click('.va-pe [data-vnp="area"]');await tela('area');}await page.click('[data-vn="area"][data-v="'+a+'"]');await tela('cargo');};
  for(const [ar,pr] of [['Dentista','Dentista'],['Protético','Protético'],['ASB / TSB','ASB / TSB'],['Indústria e comércio','Indústria e comércio'],['Estágio','Estudante'],['Corporativo','Corporativo']]){
    await area(ar);
    const [vg,pf]=await page.evaluate(pr=>[[].map.call(document.querySelectorAll('#vn-sug [data-vn]'),b=>b.getAttribute('data-v')),cargosDe({prof:pr}).filter(x=>!/^Dono de |^Não estou/.test(x))],pr);
    ok(vg.length>0&&JSON.stringify(vg)===JSON.stringify(pf),ar+': mesmos cargos do cadastro do perfil ('+vg.length+')');}
  await page.click('[data-vn="cargo"][data-v="Gerente de clínica"]');ok((await page.$eval('#vn-cargo',x=>x.value))==='Gerente de clínica','sugestão preenche o cargo');await tela('ct');ok(true,'escolher o cargo já passa para a próxima pergunta');
  await page.click('.va-pe [data-vnp="cargo"]');await tela('cargo');await area('Dentista');ok((await page.$eval('#vn-cargo',x=>x.value))===''&&(await page.evaluate(()=>S.vn.cargo))==='','trocar de área limpa o cargo que não é dela');
  await area('Protético');
  await page.fill('#vn-cargo','Cadista <b>');ok(/Cadista <b>/.test(await page.$eval('#vn-prev',x=>x.innerText)),'cartão não aceita HTML');
  await page.evaluate(()=>render());ok((await page.$eval('#vn-cargo',x=>x.value+(document.activeElement===x)))==='Cadista <b>true','redesenho no meio não perde o texto nem o cursor');
  await page.click('[data-vn="cargo"][data-v="Cadista"]');await tela('ct');await page.click('[data-vn="ct"][data-v="PJ"]');await page.click('[data-vn="qtd"][data-v="2 vagas"]');
  const prev=()=>page.$eval('#vn-prev',x=>x.innerText);
  await cont();await tela('esp');
  ok(await page.evaluate(()=>S.vn.t==='esp')&&(await page.evaluate(()=>S.neg.vagas.length))===2,'Continuar vai para O profissional sem publicar');
  const ig=await page.evaluate(()=>{var d=document.createElement('div'),q=k=>{var V=S.vn,t=V.t;V.t=k;d.innerHTML=vaCorpo();V.t=t;return [].map.call(d.querySelectorAll('[data-vn="'+k+'"]'),b=>b.getAttribute('data-v'));};return [JSON.stringify([].concat.apply([],vaGrupos('esp').map(g=>g[1])))===JSON.stringify(areasDe({prof:'Protético'})),ENT.exp.every(x=>q('exp').includes(x[1])),q('esc').every(x=>ESCOLAS.includes(x))];});
  ok(ig.every(Boolean),'especialidades, experiência e formação = listas do perfil '+ig.join());
  ok((await page.$$eval('#va-abas .ets button',x=>x.map(y=>y.innerText.trim()).join('|')))==='CAD/CAM|Cerâmica e maquiagem|Gesso|Metal|Prótese analógica|Carga imediata','prótese separada por setor, em abas');
  await page.click('[data-vn="niv"][data-v="Técnico (TPD)"]');await page.click('[data-vnm="esp"][data-v="Modelagem 3D"]');await page.click('[data-vnn][data-x="Modelagem 3D"][data-n="m"]');await page.click('[data-vnn][data-x="Modelagem 3D"][data-n="a"]');
  ok(/Modelagem 3D \(avançado\)/.test(await prev()),'nível aparece no cartão');const abaDe=async(k,v)=>{const i=await page.evaluate(([k,v])=>vaGrupos(k).findIndex(g=>g[1].includes(v)),[k,v]);await page.click('[data-vab="'+k+'"][data-i="'+i+'"]');};await abaDe('esp','Protocolo');await page.click('[data-vnm="esp"][data-v="Protocolo"]');await abaDe('esp','Fresadora');await page.click('[data-vnm="esp"][data-v="Fresadora"]');await page.click('[data-vnm="esp"][data-v="Fresadora"]');
  await page.waitForTimeout(400);await page.screenshot({path:path.join(saida,'vaga-passo2-pc.png')});await cont();await tela('exp');await page.click('[data-vn="exp"][data-v="De 3 a 7 anos"]');await tela('esc');ok(!(await page.isVisible('#vn-sitb')),'concluído ou cursando só aparece depois da formação');await page.click('[data-vn="esc"][data-v="Técnico"]');await page.click('[data-vn="sit"][data-v="Cursando"]');
  ok(/Formação: Técnico \(cursando\)/.test(await prev()),'cursando aparece no cartão');await page.click('[data-vn="esc"][data-v="Técnico"]');ok(!(await page.isVisible('#vn-sitb'))&&(await page.evaluate(()=>S.vn.sit))==='','desmarcar a formação limpa a situação');ok((await page.evaluate(()=>S.vn.esc))==='','clicar de novo desmarca o opcional');
  await page.click('[data-vn="esc"][data-v="Técnico"]');await page.click('[data-vn="sit"][data-v="Concluído"]');await page.click('[data-vnm="cro"]');
  await cont();await tela('con');
  const con=await page.evaluate(()=>{var T=[].concat.apply([],Object.keys(AREAS).map(k=>AREAS[k])),ar=['Dentista','Protético','ASB / TSB','Corporativo','Indústria e comércio','Estágio'],f=[];
    VN_CON.forEach(g=>g[1].forEach(x=>{if(T.indexOf(x)<0)f.push(x);}));
    ar.forEach(a=>{var tudo=vagaEsp(a).concat.apply(vagaEsp(a),vagaCon(a).map(g=>g[1]));['Cirurgia','Radiologia','Agendamento','Apresentar orçamento','Negociar e fechar'].forEach(x=>{if(tudo.filter(y=>y===x).length!==1)f.push(a+'/'+x);});});return f;});
  ok(!con.length,'conhecimentos valem para todas as áreas, sem repetir, com os nomes do perfil'+(con.length?' → '+con.join():''));
  await abaDe('con','Exocad');const nEq=await page.$$eval('[data-vnm="eq"]',x=>x.length);await abaDe('con','Radiologia');ok(nEq===10&&/raio-X/.test(await page.$eval('#vn-corpo',x=>x.innerText)),'softwares e raio-X aparecem');
  await abaDe('con','Atendimento no WhatsApp');await page.click('[data-vnm="con"][data-v="Atendimento no WhatsApp"]');await abaDe('con','Radiologia');await page.click('[data-vnm="con"][data-v="Radiologia"]');await page.click('[data-vnn="con"][data-x="Radiologia"][data-n="m"]');await abaDe('con','Exocad');await page.click('[data-vnm="eq"][data-v="Exocad"]');await page.click('[data-vnn="eq"][data-x="Exocad"][data-n="a"]');
  await page.waitForTimeout(400);await page.screenshot({path:path.join(saida,'vaga-passo-con-pc.png')});
  await cont();await tela('loc');
  await page.click('[data-vn="onde"][data-v="outra"]');await page.selectOption('#vn-uf','SP');await page.click('.vn-pub');await page.waitForTimeout(200);
  ok(/estado e a cidade/.test(await page.$eval('#vn-ecid',x=>x.innerText))&&(await page.evaluate(()=>S.vn.t))==='loc','outra cidade sem preencher: avisa e não passa');
  await page.fill('#vn-cid','Campinas');ok((await page.$eval('#vn-ecid',x=>x.textContent))==='','aviso da cidade some quando preenche certo');ok(/Local: Campinas \/ SP/.test(await prev()),'cartão mostra a outra cidade');
  await page.click('[data-vn="loc"][data-v="Home office"]');ok(!(await page.isVisible('#vn-uf'))&&!/Campinas/.test(await prev()),'home office não pede cidade');await page.click('[data-vn="loc"][data-v="Presencial"]');
  await cont();await tela('hora');ok((await page.$eval('.vn-pub',x=>x.innerText))==='Pular','pergunta opcional pode pular');await page.click('[data-vn="dias"][data-v="Seg a sex"]');await page.click('[data-vnm="tur"][data-v="Manhã"]');await page.click('[data-vnm="tur"][data-v="Tarde"]');
  await page.waitForTimeout(300);await page.screenshot({path:path.join(saida,'vaga-passo4-pc.png')});ok((await page.$eval('.vn-pub',x=>x.innerText))==='Continuar','depois de responder vira Continuar');await cont();await tela('extra');
  await page.click('[data-vn="via"][data-v="Viagens às vezes"]');await page.click('[data-vn="ini"][data-v="Imediato"]');await page.click('[data-vnm="ter"][data-v="CNH"]');await cont();await tela('pag');
  ok(!(await page.isVisible('#vn-val')),'valor escondido em A combinar');const pago=await page.evaluate(()=>{var b={de:'',ate:'',pct:'',val:''},f=o=>vnPago(Object.assign({},b,o));return [f({pg:'A combinar',de:'9'}),f({pg:'Fixo'}),f({pg:'Fixo',de:'2500',ate:'3.500'}),f({pg:'Fixo',de:'3500',ate:'2500'}),f({pg:'Fixo',de:'2.500,50'}),f({pg:'Fixo',ate:'3000'}),f({pg:'Fixo + comissão',de:'2000',ate:'2000',pct:'5%'}),f({pg:'Comissão',pct:'30 a 40'}),f({pg:'Diária',de:'200'}),f({pg:'Por produção',val:'R$ 30 por elemento'}),f({pg:'Escrever do meu jeito',val:'2 salários · bônus'}),f({pg:'Escrever do meu jeito'})].join('|').replace(/\u00a0/g,' ');});
  ok(pago==='Salário a combinar|Salário fixo|Salário: R$ 2.500 a R$ 3.500|Salário: R$ 2.500 a R$ 3.500|Salário: a partir de R$ 2.500,50|Salário: até R$ 3.000|Salário: R$ 2.000 + comissão de 5%|Comissão de 30 a 40%|Diária: a partir de R$ 200|Por produção: R$ 30 por elemento|Salário: 2 salários bônus|Salário a combinar','salário: todas as formas → '+pago);
  await page.click('[data-vn="pg"][data-v="Escrever do meu jeito"]');ok(await page.isVisible('#vn-val'),'campo para escrever do seu jeito');
  await page.click('[data-vn="pg"][data-v="Diária"]');await page.$eval('[data-vnr="de"]',x=>{x.value=250;x.dispatchEvent(new Event('input',{bubbles:true}));});ok(/R\$\s250 a R\$\s300/.test(await page.$eval('#va-fx',x=>x.textContent))&&(await page.$eval('#vn-de',x=>x.value))==='250'&&/Diária: R\$\s250 a R\$\s300/.test(await prev()),'barra do valor preenche o campo e o cartão');
  await page.click('[data-vn="pg"][data-v="Fixo + comissão"]');await page.fill('#vn-de','2500');await page.fill('#vn-ate','3500');await page.fill('#vn-pct','5');
  await page.waitForTimeout(300);await page.screenshot({path:path.join(saida,'vaga-passo3-pc.png')});await cont();await tela('ben');
  await page.click('[data-vn="alo"][data-v="Sim"]');await page.click('[data-vn="car"][data-v="Não"]');await page.click('[data-vnm="ben"][data-v="Cursos pagos"]');await cont();await tela('txt');await page.fill('#vn-txt','Projetos de protocolo.\nEquipe pequena.');
  await page.click('.va-tr [data-vnp="esp"]');await tela('esp');await abaDe('esp','Protocolo');ok((await page.$eval('[data-vnm="esp"][data-v="Protocolo"]',x=>x.getAttribute('aria-pressed')))==='true','voltar guarda as escolhas');
  await page.click('[data-vnp="rev"]');await tela('rev');ok(/Equipe pequena/.test(await page.$eval('.va-rev',x=>x.innerText)),'a revisão mostra a vaga inteira');
  const esp='PJ · 2 vagas · Presencial · Local: Campinas / SP · Seg a sex · Manhã e Tarde · Salário: R$ 2.500 a R$ 3.500 + comissão de 5% · Oferece alojamento · Sem plano de carreira · Início: imediato · Viagens às vezes · Experiência desejada: de 3 a 7 anos · Formação: Técnico (concluído) · Técnico (TPD) · CRO de TPD ativo · CNH · Modelagem 3D (avançado) · Protocolo · Diferencial: Atendimento no WhatsApp, Radiologia / raio-X (médio), Exocad (avançado) · Benefícios: Cursos pagos\nProjetos de protocolo. Equipe pequena.';
  await page.screenshot({path:path.join(saida,'vaga-revisao-pc.png')});await cont();
  await page.waitForTimeout(400);ok(!!(await page.$('.vaf canvas'))&&/Parabéns!\s+Você publicou uma vaga\s+Cadista/.test(await page.$eval('.vaf',x=>x.innerText)),'publicar escurece a tela e mostra os parabéns com fogos');
  for(const n of [1,2,3]){await page.waitForTimeout(900);await page.screenshot({path:path.join(saida,'vaga-festa-'+n+'.png')});}
  await page.waitForFunction(()=>!document.querySelector('.vaf'),null,{timeout:9000});ok(await page.evaluate(()=>S.neg.vagas.length)===3,'a festa some sozinha');
  await page.evaluate(()=>vaFesta());await page.keyboard.press('Escape');await page.waitForTimeout(700);ok(!(await page.$('.vaf'))&&!!(await page.$('.va-fim')),'Esc pula a festa');
  await page.evaluate(()=>vaFesta());await page.mouse.click(300,300);await page.waitForTimeout(700);ok(!(await page.$('.vaf')),'um toque pula a festa');
  await page.setViewportSize({width:360,height:740});await page.evaluate(()=>vaFesta());await page.waitForTimeout(2300);await page.screenshot({path:path.join(saida,'vaga-festa-cel.png')});ok(await page.$eval('.vaf-t',x=>{var q=x.getBoundingClientRect();return q.left>=0&&q.right<=innerWidth;}),'celular: parabéns cabe na tela');await page.evaluate(()=>vaFestaFim(true));await page.setViewportSize({width:1366,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>vaFesta());ok(!(await page.$('.vaf')),'quem pede menos movimento não vê a festa');await page.emulateMedia({reducedMotion:'no-preference'});await page.waitForTimeout(900);
  await page.waitForTimeout(700);ok((await page.$eval('#va-q',x=>x.innerText))==='Parabéns, você publicou uma vaga!','publicar mostra os parabéns');
  ok((await page.$$eval('.va-fim button',x=>x.map(b=>b.innerText).join('|')))==='Ver vaga|Publicar nova vaga','só dois botões depois de publicar');
  const nv=await page.evaluate(()=>S.neg.vagas[0]);ok(nv.cargo==='Cadista'&&nv.area==='Protético'&&nv.det===esp&&nv.lugar==='Campinas / SP'&&(await page.evaluate(()=>S.neg.vagas.length))===3,'vaga gravada com todos os detalhes, uma vez só'+(nv.det===esp?'':' → '+nv.det));
  await page.evaluate(v=>{EPF.ver={id:'x',t:'vagas',d:{id:'E1',nome:'Lab Teste',tipo:'lab',vagas:[v,{cargo:'Antiga',area:'Protético',det:'CLT · seg a sex'}]}};epvPinta();},nv);await page.waitForTimeout(300);
  ok((await page.$$eval('.epv .vg-card',x=>x.length))===2&&(await page.$$eval('.epv .vg-card:first-child .vg-ch span',x=>x.length))===20&&/Equipe pequena/.test(await page.$eval('.epv .vg-t',x=>x.innerText)),'página da empresa mostra a vaga completa, e a vaga antiga também');
  await page.screenshot({path:path.join(saida,'vaga-publica-pc.png')});await page.click('.epv-x');
  await page.screenshot({path:path.join(saida,'vaga-publicada-pc.png')});
  // ver e editar a vaga recém-publicada
  {const idv=nv.id,ig=()=>page.evaluate(id=>S.neg.vagas.filter(v=>v.id===id)[0],idv);
  await page.setViewportSize({width:360,height:740});await page.waitForTimeout(300);await page.screenshot({path:path.join(saida,'vaga-publicada-cel.png')});
  ok(await page.$$eval('.va-fim button',x=>x[0].getBoundingClientRect().bottom<=x[1].getBoundingClientRect().top&&x.every(b=>b.scrollWidth<=b.clientWidth&&b.getBoundingClientRect().right<=innerWidth&&b.getBoundingClientRect().bottom<=innerHeight)),'celular: os 2 botões um embaixo do outro');
  await page.click('[data-act="vagaVer"]');await page.waitForTimeout(400);await page.screenshot({path:path.join(saida,'vaga-perg-cel.png')});ok(await page.$eval('.vgv-q',x=>x.getBoundingClientRect().bottom<innerHeight),'celular: a pergunta aparece sem rolar');await page.click('.vgv-x');ok(!!(await page.$('.va-fim')),'fechar a vaga volta para os parabéns');
  await page.setViewportSize({width:1366,height:900});await page.click('[data-act="vagaVer"]');await page.waitForTimeout(400);
  ok(/Cadista/.test(await page.$eval('#vgv-t',x=>x.innerText))&&/Quer editar algo\?/.test(await page.$eval('.vgv',x=>x.innerText)),'Ver vaga abre a vaga certa e pergunta se quer editar');await page.screenshot({path:path.join(saida,'vaga-perg-pc.png')});
  await page.click('[data-vgf="nao"]');ok(!(await page.$('.vgv-q'))&&(await page.$eval('.vgv [data-vgf="edita"]',x=>x.innerText))==='Editar vaga','Não: some a pergunta e fica o botão Editar vaga');await page.waitForTimeout(350);await page.screenshot({path:path.join(saida,'vaga-editar-botao-pc.png')});
  await page.click('[data-vgf="edita"]');await tela('rev');ok((await page.evaluate(()=>vnDet(S.vn)))===nv.det&&(await page.evaluate(()=>S.vn.cargo+S.vn.cid+S.vn.uf))==='CadistaCampinasSP','a edição abre com tudo preenchido');
  ok((await page.$eval('.vn-pub',x=>x.innerText))==='Salvar alterações'&&!(await page.isVisible('#va-frase')),'o botão é Salvar alterações');await page.waitForTimeout(700);await page.screenshot({path:path.join(saida,'vaga-edicao-pc.png')});
  await page.click('#vn-corpo [data-vnp="pag"]');await tela('pag');ok((await page.$eval('#vn-de',x=>x.value))==='2.500','salário veio no campo');await page.fill('#vn-ate','4000');ok((await ig()).det===nv.det,'antes de salvar nada muda');
  await page.click('.va-ja');await tela('rev');await cont();await page.waitForTimeout(400);
  const d=await ig();ok(/R\$ 2\.500 a R\$ 4\.000/.test(d.det)&&d.quando===nv.quando&&(await page.evaluate(()=>S.neg.vagas.length))===3,'salvar muda a mesma vaga, sem criar outra');
  ok(/4\.000/.test(await page.$eval('.vgv',x=>x.innerText))&&!(await page.$('.vgv-q')),'volta para a vaga atualizada, sem perguntar de novo');ok(!(await page.$('.vaf')),'salvar edição não repete a festa');await page.screenshot({path:path.join(saida,'vaga-atualizada-pc.png')});await page.click('.vgv-x');
  const rt=await page.evaluate(()=>{var g=S.vn,f=[],b={de:'',ate:'',pct:'',val:''};
    [{pg:'A combinar'},{pg:'Fixo'},{pg:'Fixo',de:'2500',ate:'3500'},{pg:'Fixo',de:'2.500,50'},{pg:'Fixo',ate:'3000'},{pg:'Fixo',de:'2000',ate:'2000'},{pg:'Fixo + comissão'},{pg:'Fixo + comissão',de:'2000',pct:'5'},{pg:'Comissão'},{pg:'Comissão',pct:'30 a 40'},{pg:'Diária'},{pg:'Diária',de:'200',ate:'300'},{pg:'Por produção'},{pg:'Por produção',val:'R$ 30 por elemento'},{pg:'Escrever do meu jeito',val:'2 salários + bônus'}].forEach(function(o){vnZera();Object.assign(S.vn,b,o,{cargo:'Teste'});var d=vnDet(S.vn);vnLe({id:'nv_x',cargo:'Teste',area:'Protético',det:d});if(vnDet(S.vn)!==d||S.vn.pg!==o.pg)f.push(d+' → '+vnDet(S.vn));});
    negAreas(S.neg).forEach(function(a){vagaCargos(a).slice(0,40).forEach(function(c){vnZera();var V=S.vn;V.area=a;V.cargo=c;vagaGrupos(a,c).forEach(g=>g[1].forEach(x=>{if(V.esp.indexOf(x)<0)V.esp.push(x);}));vagaCon(a).forEach(g=>g[1].forEach(x=>{if(V.con.indexOf(x)<0&&V.esp.indexOf(x)<0)V.con.push(x);}));eqSem(vagaEsp(a)).forEach(x=>{if(V.con.indexOf(x)<0&&V.esp.indexOf(x)<0)V.eq.push(x);});V.esp.concat(V.con,V.eq).forEach((x,i)=>{V.nv[x]=['b','m','a',''][i%4];});V.tur=VN_TUR.slice();V.ter=VN_TER.slice();V.ben=VN_BEN.slice();V.dias='A combinar';V.ini='A combinar';V.via=VN_VIA[0];V.exp=VN_EXP[1];V.esc=VN_ESC[0];V.sit='Cursando';if(VN_CRO[a])V.cro=[VN_CRO[a]];V.txt='Um texto.';
      var d=vnDet(V);vnLe({id:'nv_x',cargo:c,area:a,det:d});if(vnDet(S.vn)!==d||S.vn.txt!=='Um texto.')f.push(a+'/'+c+': '+S.vn.txt);});});
    vnLe({id:'nv_x',cargo:'Antiga',area:'Protético',det:'CLT · seg a sex · traga portfólio'});if(S.vn.dias!=='Seg a sex'||S.vn.txt!=='traga portfólio')f.push('antiga');S.vn=g;return f;});
  ok(!rt.length,'editar não perde nada, em todos os cargos e formas de salário'+(rt.length?' → '+rt.slice(0,4).join(' || '):''));
  const mb=await page.evaluate(id=>{MEM.dono='x';vgvAbre(id,true);var t=document.querySelector('.vgv').innerText;vgvFecha();var g=S.vn;ACT.vagaEdita(id);var ig=S.vn===g;MEM.dono=null;return [/editar/i.test(t),ig];},idv);ok(!mb[0]&&mb[1],'quem não é dono da empresa não edita');}
  await page.click('[data-act="vagaOutra"]');ok((await page.evaluate(()=>S.vn.t==='area'&&!S.vn.esp.length&&!S.vn.cargo)),'Publicar outra começa em branco');
  // vaga aberta em tamanho grande e menu com Minha empresa
  {const pv=await nova(1366,900);await pv.goto(URL);await pv.waitForTimeout(1200);await pv.evaluate(injeta);await pv.waitForTimeout(300);
  await pv.evaluate(()=>{S.redeOn=false;S.cfgOn=false;render();});const mn=await pv.$$eval('.dabas [data-act="dTab"]',x=>x.map(y=>y.getAttribute('data-v')));ok(mn.filter(x=>x==='empresa').length===1&&!mn.includes('inove'),'menu tem Minha empresa e nada da Inove → '+mn.join());
  await pv.click('[data-inimais]');await pv.click('.dabas [data-v="empresa"]');await pv.waitForSelector('.cfe');ok(true,'Minha empresa abre a página da empresa');
  for(const adm of [false,true]){const e=await pv.evaluate(adm=>{RL.admin=adm;S.cfgOn=true;S.redeOn=false;S.cfgAba='espelho';render();var t=document.getElementById('main').innerText+cfgMenuHtml(PN()),a=S.cfgAba;RL.admin=false;return [/espelho/i.test(t),!adm&&/inove/i.test(t),a];},adm);ok(!e[0]&&!e[1]&&e[2]==='conta','Conta espelho não existe mais ('+(adm?'master':'usuário comum')+')');}
  await pv.evaluate(()=>{negVagaAdd({cargo:'Cadista <i>',area:'Protético',det:'CLT · Presencial · Seg a sex · Salário a combinar · Exocad · Aceita <b>\nEquipe pequena',lugar:'Campinas / SP'});['1','2'].forEach(n=>PVAGAS.push({id:'zz'+n,real:1,cargo:'Ceramista '+n,emp:'Laboratório Teste '+n,lugar:'Campinas / SP',det:'CLT',conf:n==='2'}));S.cfgOn=false;S.redeOn=true;S.rede.sec='vagas';render();});
  const id=await pv.evaluate(()=>S.neg.vagas[0].id);ok(/Sua vaga/.test(await pv.$eval('.rv-v[data-v="'+id+'"]',x=>x.innerText)),'a própria vaga não pede interesse');
  await pv.click('.rv-v[data-v="'+id+'"]');ok(/Equipe pequena/.test(await pv.$eval('.rv-d',x=>x.innerText)),'a vaga abre ao lado da lista');await pv.evaluate(i=>vgvAbre(i),id);const vt=await pv.$eval('.vgv',x=>x.innerText);ok(/Cadista <i>/.test(vt)&&/Exocad/.test(vt)&&/Equipe pequena/.test(vt)&&/Aceita <b>/.test(vt)&&!/Tenho interesse/.test(vt),'clicar na vaga abre com todos os detalhes');
  await pv.waitForTimeout(350);await pv.screenshot({path:path.join(saida,'vaga-aberta-pc.png')});await pv.keyboard.press('Escape');ok(!(await pv.$('.vgv'))&&!(await pv.evaluate(()=>document.body.classList.contains('pe-trava'))),'Esc fecha e devolve a rolagem');
  const ou='zz2';await pv.evaluate(()=>{window._rpc0=SB.rpc;SB.rpc=function(n){return n==='odo_rede_pede'?Promise.resolve({data:'x',error:null}):n==='odo_rede_meus_contatos'?Promise.resolve({data:['zz1','zz2'].filter(i=>(S.rede.vint||{})[i]).map(i=>({id:i,lado:'enviado',tipo:'vaga',status:'enviado',alvo:i})),error:null}):n==='odo_rede_vagas'?Promise.resolve({data:null,error:{message:'x'}}):_rpc0.apply(SB,arguments);};});await pv.click('.rv-v[data-v="zz2"]');await pv.click('.rv-d [data-act="redeVaga"]');await pv.click('[data-rc=sim]');await pv.waitForTimeout(200);ok(!(await pv.$('.vgv')),'Tenho interesse na lista não abre a janela');
  const o2='zz1';await pv.evaluate(i=>vgvAbre(i),o2);await pv.click('.vgv [data-vgf="int"]');await pv.click('[data-rc=sim]');await pv.waitForTimeout(200);ok(/Interesse enviado/.test(await pv.$eval('.vgv footer',x=>x.innerText)),'Tenho interesse funciona na vaga aberta');await pv.click('.vgv-x');
  const cf=await pv.evaluate(()=>{var x=todasVagas().filter(x=>x.v.conf)[0].v;vgvAbre(x.id);return [document.querySelector('.vgv').innerText.includes(x.emp),/confidencial/.test(document.querySelector('.vgv').innerText)];});ok(!cf[0]&&cf[1],'vaga confidencial não mostra o nome da empresa');await pv.click('.vgv-x');
  await pv.click('.rv-v[data-v="'+id+'"]');await pv.click('.rv-d [data-vgf="minhas"]');await pv.waitForSelector('.cfe');ok(await pv.evaluate(()=>S.cfeT==='vagas'),'vai para Minhas vagas');
  await pv.setViewportSize({width:360,height:740});await pv.evaluate(id=>{S.cfgOn=false;S.redeOn=true;render();vgvAbre(id);},id);await pv.waitForTimeout(400);await pv.screenshot({path:path.join(saida,'vaga-aberta-cel.png')});ok(await pv.evaluate(()=>{var x=document.querySelector('.vgv'),q=x.getBoundingClientRect();return q.right<=innerWidth&&q.bottom<=innerHeight+1&&x.scrollWidth<=x.clientWidth;}),'vaga aberta cabe no celular');await pv.close();}
  // listas de escolha legíveis nos dois temas
  for(const tm of ['dark','light']){const c=await page.evaluate(tm=>{var R=document.documentElement,a=R.getAttribute('data-theme');R.setAttribute('data-theme',tm);
    var L=c=>{var m=c.match(/[\d.]+/g).map(Number),g=m.slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return [.2126*g[0]+.7152*g[1]+.0722*g[2],m.length>3?m[3]:1];},d=document.createElement('div');
    d.innerHTML=['','rloc','fg-loc','pch-in','tv-f','redeamb rsx'].map(k=>'<div class="'+k+'"><select'+(k?'':' class="tv-nsel"')+'><option>SP</option></select></div>').join('');document.body.appendChild(d);
    var min=99;d.querySelectorAll('option').forEach(o=>{var s=getComputedStyle(o),b=L(s.backgroundColor),t=L(s.color);min=Math.min(min,b[1]<1?0:(Math.max(t[0],b[0])+.05)/(Math.min(t[0],b[0])+.05));});d.remove();if(a)R.setAttribute('data-theme',a);else R.removeAttribute('data-theme');return min;},tm);
    ok(c>=4.5,'listas legíveis no tema '+(tm==='dark'?'escuro':'claro')+' (contraste '+c.toFixed(1)+')');}
  // contar em uma frase
  const fr=await page.evaluate(()=>{var f=t=>{var P=vaFrase(t);if(!P)return 'nada';vnZera();P.forEach(x=>x(S.vn));return S.vn.area+'|'+S.vn.cargo+'|'+vnDet(S.vn).replace(/\u00a0/g,' ');};return [
    f('Preciso de 2 ceramistas com maquiagem avançado e facetas, CLT, presencial em Contagem, segunda a sexta de manhã, salário de 3 mil a 4,5 mil, com alojamento e vale transporte'),
    f('recepcionista, seg a sáb, R$ 1.800, sem experiência, começo imediato'),f('dentista ortodontista PJ comissão de 40%'),f('procuro uma cadista home office, Exocad, a combinar, sem alojamento, 5 anos de experiência'),f('bom dia, tudo bem?')];});
  ok(fr[0]==='Protético|Ceramista|CLT · 2 vagas · Presencial · Local: Contagem / MG · Seg a sex · Manhã · Salário: R$ 3.000 a R$ 4.500 · Oferece alojamento · Maquiagem (avançado) · Facetas · Benefícios: Vale-transporte','frase completa → '+fr[0]);
  ok(fr[1]==='Corporativo|Recepcionista|CLT · Presencial · Seg a sáb · Salário: a partir de R$ 1.800 · Início: imediato · Não precisa de experiência','frase curta → '+fr[1]);
  ok(/^Dentista\|Ortodontista\|PJ · Presencial · Comissão de 40%/.test(fr[2]),'frase com comissão → '+fr[2]);
  ok(/^Protético\|Cadista\|CLT · Home office · Salário a combinar · Sem alojamento · Experiência desejada: de 3 a 7 anos/.test(fr[3])&&/Exocad/.test(fr[3]),'frase com home office → '+fr[3]);ok(fr[4]==='nada','frase sem cargo não inventa');
  await page.evaluate(()=>{vnZera();vaPinta();});await page.click('#va-frase');await tela('frase');await page.fill('#vn-fr','oi');await cont();ok(/Não achei o cargo/.test(await page.$eval('#vn-erro',x=>x.innerText)),'frase sem cargo: explica o que falta');
  await page.fill('#vn-fr','ceramista CLT, seg a sex, 3 mil a 4 mil');await cont();await tela('exp');ok((await page.evaluate(()=>S.vn.fila.join()))==='exp','depois da frase só pergunta o que falta');
  await page.click('[data-vn="exp"][data-v="Não precisa"]');await tela('rev');ok(/Ceramista[\s\S]*3\.000 a R\$\s4\.000[\s\S]*Não precisa de experiência/.test(await page.$eval('.va-rev',x=>x.innerText)),'e termina na revisão');
  await page.evaluate(()=>{ACT.vagaVolta();});await page.waitForSelector('.cfe',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});ok(!(await page.evaluate(()=>document.body.classList.contains('va-on'))),'sair devolve a rolagem da página');
  await page.click('[data-act="vagaNova"]');await page.waitForSelector('.va-cont',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(400);await page.click('.va-cont');await tela('rev');ok(await page.evaluate(()=>S.vn.cargo==='Ceramista'),'dá para continuar a vaga que ficou pela metade');
  await page.evaluate(()=>{vnZera();vaPinta();});
  await page.click('[data-act="vagaVolta"]');await page.waitForSelector('.cfe',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(300);
  ok(/Cadista/.test(await painel())&&/Minhas vagas/.test(await painel()),'voltar cai em Minha empresa, etiqueta Vagas');
  await page.click('[data-act="vagaEdita"]');await page.waitForSelector('#vn-f',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(400);ok(await page.evaluate(()=>S.vn.ed===S.neg.vagas[0].id&&S.vn.t==='rev'),'Editar em Minhas vagas abre a mesma edição');
  const antesEd=await page.evaluate(()=>JSON.stringify(S.neg.vagas));await page.evaluate(()=>{S.vn.cargo='Outro cargo';});await page.click('[data-act="vagaVolta"]');await page.waitForSelector('.cfe',{timeout:6000});await page.waitForFunction(()=>!document.querySelector('.rct'),null,{timeout:9000});await page.waitForTimeout(300);ok((await page.evaluate(()=>JSON.stringify(S.neg.vagas)))===antesEd,'sair da edição sem salvar não muda nada');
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

  const arv=await page.evaluate(()=>{var f=[];['Dentista','Protético','ASB / TSB','Corporativo','Indústria e comércio','Estágio'].forEach(a=>{var L=[].concat.apply([],vagaGrupos(a,'').map(g=>g[1])),E=vagaEsp(a);if(JSON.stringify(L.slice().sort())!==JSON.stringify(E.slice().sort()))f.push(a);});return f;});
  ok(!arv.length,'árvore por setor tem tudo, sem repetir, em todas as áreas '+arv.join());
  ok((await page.evaluate(()=>vagaGrupos('Corporativo','Social media')[0][0]))==='Marketing'&&(await page.evaluate(()=>vagaGrupos('Indústria e comércio','Instalador')[0][0]))==='Assistência técnica','setor do cargo escolhido vem primeiro');
  // cadastro do perfil: mesmos cargos e mesmos conhecimentos da vaga
  const page4=await nova(1366,1000);await page4.goto(URL);await page4.waitForTimeout(1200);
  const uni=await page4.evaluate(()=>{var f=[];[['Corporativo',['atend','adm','com','compras','mkt','rh']],['Indústria e comércio',['loja','dist','fab','assist']]].forEach(p=>{var L=[].concat.apply([],p[1].map(k=>CARGOS[k]));if(JSON.stringify(L)!==JSON.stringify(vagaCargos(p[0])))f.push(p[0]);if(new Set(L).size!==L.length)f.push('repetido '+p[0]);});return f;});
  ok(!uni.length,'Corporativo e Indústria: entrevista e vaga com a mesma lista'+uni.join());
  const cad=(prof,setor,cargo)=>page4.evaluate(([prof,setor,cargo])=>{ACT.cadReset();S.role='novo';var c=S.cad;Object.assign(c,{nome:'Pessoa Teste',prof:prof,passo:4,modo:'func',local:'pres',entOk:true,areas:['x']});if(setor){var d=entDe(c,prof);d.setor=setor;d.cargo=cargo;d.exp='0-3';}else entDe(c,prof).exp='0-3';ACT.cadIr(5);},[prof,setor,cargo]);
  await cad('Corporativo','atend','Recepcionista');
  ok(/Recepcionista · da entrevista/.test(await page4.$eval('#main',x=>x.innerText))&&!(await page4.$('.cg-ch'))&&(await page4.evaluate(()=>S.cad.cargo))==='Recepcionista','cargo da entrevista não é perguntado de novo');
  await page4.click('[data-act="cadCgTroca"]');await page4.click('[data-act="cadCargo"][data-v="Social media"]');ok((await page4.evaluate(()=>S.cad.cargo))==='Social media','dá para procurar outro cargo');
  await page4.evaluate(()=>{ACT.cadIr(4);ACT.cadIr(5);});ok((await page4.evaluate(()=>S.cad.cargo))==='Social media','voltar um passo não troca o cargo escolhido');
  await cad('Protético');ok(!!(await page4.$('.cg-ch')),'protético continua escolhendo o cargo no último passo');
  const falta=await page4.evaluate(()=>{var f=[];['Dentista','Protético','ASB / TSB','Corporativo','Indústria e comércio','Estudante'].forEach(p=>{var a=p==='Estudante'?'Estágio':p,v=vagaCon(a).map(g=>g[1]),c=cadConGrupos({prof:p,outras:[]}).filter(g=>g[0]==='con').map(g=>g[2]);if(JSON.stringify(v)!==JSON.stringify(c))f.push(p);});return f;});
  ok(!falta.length,'conhecimentos do perfil = conhecimentos da vaga, em todas as profissões'+falta.join());
  await page4.click('[data-act="cadCon"][data-v="Negociar e fechar"]');await page4.click('[data-act="cadCon"][data-v="Radiologia"]');await page4.click('[data-act="cadCon"][data-v="Cirurgia"]');await page4.click('[data-act="cadCon"][data-v="Cirurgia"]');await page4.click('[data-act="cadCon"][data-v="Excel"]');
  await page4.click('[data-act="cadCargo"][data-v="Ceramista"]');
  ok((await page4.$eval('[data-act="cadCon"][data-v="Radiologia"]',x=>x.getAttribute('aria-pressed')+x.innerText))==='true✓ Radiologia / raio-X','marcação continua depois de escolher o cargo');
  await page4.click('[data-act="cadConNv"][data-x="Radiologia"][data-n="b"]');await page4.waitForTimeout(700);
  await page4.screenshot({path:path.join(saida,'cadastro-conhecimentos-pc.png'),fullPage:true});
  const row=await page4.evaluate(()=>{RL.user=RL.user||{id:'u'};var k=rlCadRow().cadastro;return JSON.stringify([k.con,k.equip,k.conNv]);});ok(row==='[["Negociar e fechar","Radiologia"],["Excel"],{"Radiologia":"b"}]','conhecimentos vão no que é gravado do cadastro → '+row);
  const volta=await page4.evaluate(()=>{rlParaCad({nome:'Antiga Conta',prof:'Protético',cargo:'Ceramista',idade:30,sexo:'Feminino',uf:'SP',cidade:'Campinas',cadastro:{areas:['Fresagem']}});return JSON.stringify([S.cad.con,S.cad.cargo,S.cad.areas]);});ok(volta==='[[],"Ceramista",["Fresagem"]]','conta antiga abre igual');

  // entrevista da prótese: técnico/auxiliar → setores → nível
  await page4.evaluate(()=>{ACT.cadReset();S.role='novo';Object.assign(S.cad,{nome:'Pessoa Teste',prof:'Protético',passo:3,entOk:false});render();});
  const prox=async()=>{await page4.click('[data-act="entProx"]');await page4.waitForTimeout(150);};const erro=()=>page4.evaluate(()=>S.cad.erro);
  await page4.click('[data-act="opt"][data-v="apd"]');await prox();await page4.click('[data-act="opt"][data-v="0-3"]');await prox();
  ok((await page4.$$eval('.ent .opt',x=>x.length))===6,'auxiliar também vê os 6 setores');await prox();ok(/pelo menos um setor/.test(await erro()),'sem setor não avança');
  await page4.click('[data-act="tg"][data-v="cad"]');await page4.click('[data-act="tg"][data-v="ges"]');await prox();
  ok(/Impressora 3D[\s\S]*Modelagem 3D[\s\S]*Fresadora[\s\S]*Scanner/.test(await page4.$eval('.ent-q',x=>x.innerText))&&/Iniciante/.test(await page4.$eval('.ent-q',x=>x.innerText)),'CAD/CAM com nível iniciante, médio e avançado');
  await page4.waitForTimeout(900);await page4.screenshot({path:path.join(saida,'entrevista-cadcam-pc.png')});
  await prox();ok(/nível em pelo menos uma/.test(await erro()),'sem nível não avança');
  await page4.click('[data-act="entNv"][data-k="p-cad|Fresadora"][data-v="m"]');await prox();await page4.click('[data-act="entNv"][data-k="soft|Exocad"][data-v="b"]');await prox();
  await page4.click('[data-act="entNv"][data-k="p-ges|Verter gesso"][data-v="a"]');await prox();
  const fim=await page4.evaluate(()=>JSON.stringify([S.cad.entOk,S.cad.areas,S.cad.digital,S.cad.equip,S.cad.conNv,resumoDe(S.cad,'Protético')]));
  ok(fim==='[true,["Fresadora","Verter gesso"],"mais",["Exocad"],{"Exocad":"b"},["Auxiliar de prótese","De 0 a 3 anos","Fresadora · médio","Exocad · iniciante","Verter gesso · avançado"]]','entrevista guarda setores e níveis → '+fim);
  const velha=await page4.evaluate(()=>entResumo({digital:'nao',ent:{sub:'tpd',exp:'3-7',nv:{'gesso|Verter':'m'}}}).join('|'));ok(/Verter · médio/.test(velha),'conta antiga mantém as respostas dela');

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
  const cabe=()=>page2.evaluate(()=>{var b=document.querySelector('.vn-pub').getBoundingClientRect(),m=document.getElementById('va-meio');return b.bottom<=innerHeight&&b.right<=innerWidth&&m.scrollWidth<=m.clientWidth+1&&m.clientHeight>150;}),nao=[];
  await page2.evaluate(()=>{S.vn.area='Protético';S.vn.cargo='Ceramista';});for(const t of await page2.evaluate(()=>VA_SEQ.concat('frase'))){await page2.evaluate(t=>{vnVai(t);if(t==='pag'){S.vn.pg='Fixo + comissão';vaPinta();}},t);await page2.waitForTimeout(700);if(!(await cabe()))nao.push(t);}
  ok(!nao.length,'celular: em toda pergunta o botão aparece e nada corta na lateral'+(nao.length?' → '+nao.join():''));await page2.evaluate(()=>vnVai('esp'));await page2.waitForTimeout(900);
  ok((await page2.evaluate(()=>document.documentElement.scrollWidth))<=391,'celular: passo 2 sem rolagem para o lado');
  await page2.screenshot({path:path.join(saida,'vaga-nova-cel.png')});

  ok(errs.length===0,'nenhum erro de JavaScript'+(errs.length?' → '+errs.join(' ; '):''));
  console.log(R.join('\n'));console.log(falhas?('\n'+falhas+' FALHA(S)'):'\nTUDO PASSOU ('+R.length+' conferências)');
  await b.close();process.exit(falhas?1:0);
})();
