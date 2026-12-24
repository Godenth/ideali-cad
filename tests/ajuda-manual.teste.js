// "?" do topo (e ☰ > Ajuda no celular): dica da tela + botão que abre o Manual do sistema.
// python3 -m http.server 8765 na raiz; node tests/ajuda-manual.teste.js
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});
let falhas=0;const errs=[];const ok=(c,t)=>{console.log((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
function injeta(a){var ch=function(){var o={};['select','eq','in','is','order','limit','range','update','delete','upsert','neq','gte','lte','or','match','insert','not','ilike','filter','contains'].forEach(function(k){o[k]=function(){return o;};});o.single=o.maybeSingle=function(){return Promise.resolve({data:null,error:null});};o.then=function(f,r){return Promise.resolve({data:[],error:null}).then(f,r);};return o;};
  window.SB={from:ch,rpc:ch,storage:{from:function(){return {createSignedUrls:function(){return Promise.resolve({data:[]});},createSignedUrl:function(){return Promise.resolve({data:{}});}};}},channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};},removeChannel:function(){},auth:{getSession:function(){return Promise.resolve({data:{}});},onAuthStateChange:function(){},signOut:function(){return Promise.resolve();}}};
  document.documentElement.setAttribute('data-theme',a.tema);RL.user={id:'u1',email:'a@b.c'};RL.admin=a.master;RL.perfil={nome:'Teste',prof:a.role};document.body.classList.add('rl-in');document.body.classList.toggle('rl-master',a.master);
  S.role=a.role;S.cad=Object.assign(S.cad||{},{nome:'Teste Silva',prof:a.role,ok:true});S.redeOn=false;S.negOn=false;S.cfgOn=false;S.tab[a.role]='inicio';if(a.emp){S.neg={tipo:'lab',nome:'Lab Teste',uf:'MG',cid:'Belo Horizonte',papel:'faz',eq:[],vagas:[],servs:[],cli:[]};EMP.row={id:'e1',codigo:42,nome:'Lab Teste',dados:{}};EMP.cli=[];EMP.carregado=true;PED.L=[];PED.carregado=true;FIN.ano=2026;FIN.mes=12;FIN.M=[];FIN.P=[];FIN.C=[];FIN.cfg={};FIN.carregado=true;}render();}
(async()=>{const b=await chromium.launch();
for(const w of [1366,375])for(const a of [{role:'prot',emp:true,master:true,tema:'dark'},{role:'prot',emp:true,master:false,tema:'light'},{role:'prot',master:false,tema:'dark'},{role:'dent',master:false,tema:'dark'},{role:'asb',master:false,tema:'light'},{role:'stu',master:false,tema:'light'},{role:'corp',master:false,tema:'dark'},{role:'ind',master:false,tema:'light'}]){
  const n=w+' '+a.role+(a.emp?' lab':'')+(a.master?' master':'')+' '+a.tema,p=await (await b.newContext({viewport:{width:w,height:800}})).newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  p.setDefaultTimeout(4000);await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(900);await p.evaluate(injeta,a);await p.waitForTimeout(400);
  const abre=async()=>{if(await p.$eval('.appbar [data-act="abAjuda"]',x=>!!x.offsetWidth))await p.click('.appbar [data-act="abAjuda"]');else{await p.click('.ab-burg');await p.click('#cmenu [data-act="abAjuda"]');}await p.waitForTimeout(350);};
  const tem=async()=>!!(await p.$('#aj-pop'));
  try{await abre();ok(await tem(),n+': abre');await p.waitForTimeout(3000);ok(await tem(),n+': não some sozinha');
    ok(await p.$eval('#aj-pop',x=>{var r=x.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.bottom-30);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&x.contains(e);}),n+': cabe na tela e fica por cima');
    await p.screenshot({path:path.join(saida,'ajuda-'+n.replace(/ /g,'-')+'.png')});
    await p.keyboard.press('Escape');ok(!(await tem()),n+': Esc fecha');
    await abre();await p.mouse.click(5,790);ok(!(await tem()),n+': clicar fora fecha');
    if(w>760){await abre();await abre();ok(!(await tem()),n+': "?" de novo fecha');}
    await abre();await p.click('[data-aj="man"]');await p.waitForTimeout(200);
    ok(!(await tem())&&!!(await p.$('#man article')),n+': o botão abre o manual e fecha a janelinha');
    if(a.emp){await p.click('#man [data-v="pednovo"]');await p.waitForTimeout(80);ok(/Digitar pedido/.test(await p.$eval('#man-tx',x=>x.innerText)),n+': trocar de capítulo');}
    await p.waitForTimeout(250);
    await p.screenshot({path:path.join(saida,'manual-'+n.replace(/ /g,'-')+'.png')});
    const falta=await p.evaluate(()=>[].map.call(document.querySelectorAll('.dabas button[data-act]'),b=>b.dataset.v).filter(v=>['inove','marketing'].indexOf(v)<0&&!manCaps().some(c=>c.tab===v)));ok(!falta.length,n+': toda aba tem capítulo'+(falta.length?' → falta '+falta:''));
    const caps=await p.evaluate(()=>manCaps().map(c=>({id:c.id,tx:[c.t,c.r,c.d||''].concat(c.p).join(' ')})));
    ok(new Set(caps.map(c=>c.id)).size===caps.length,n+': capítulos sem repetir');
    ok(a.master||!/inove|comiss|\bi9\b|inadimpl/i.test(caps.map(c=>c.tx).join(' ')),n+': nada da Inove no manual');
    ok(await p.evaluate(()=>{var x=document.querySelector('.man');return document.documentElement.scrollWidth<=innerWidth&&x.scrollWidth<=x.clientWidth+1;}),n+': manual não estoura a largura');
    await p.fill('#man-q','lembrete');ok(/Tarefas e lembretes/.test(await p.$eval('#man-b',x=>x.innerText)),n+': pesquisa acha lembrete');
    await p.fill('#man-q','xyzxyz');ok(/Não achei/.test(await p.$eval('#man-b',x=>x.innerText)),n+': pesquisa sem resultado avisa');
    const img=await p.evaluate(async()=>{const L=manCaps().map(c=>manImgK(c)).filter(Boolean),r=await Promise.all(L.map(k=>fetch('manual/'+k+'.webp').then(x=>x.ok?'':k)));return {n:L.length,sem:manCaps().filter(c=>!manImgK(c)).map(c=>c.id).join(),falta:r.filter(Boolean)};});
    ok(!img.falta.length&&img.sem==='tut',n+': '+img.n+' capítulos com imagem'+(img.falta.length?' → falta '+img.falta:''));
    await p.fill('#man-q','');await p.waitForFunction(()=>{var i=document.querySelector('.man-img img');return i&&i.complete&&i.naturalWidth>0;});await p.click('.man-img');ok(!!(await p.$('#man-zoom')),n+': tocar na imagem amplia');
    await p.keyboard.press('Escape');ok(!(await p.$('#man-zoom'))&&!!(await p.$('#man')),n+': Esc fecha só a imagem');
    await p.keyboard.press('Escape');ok(!(await p.$('#man')),n+': Esc fecha o manual');
    for(const c of caps.filter(c=>c.id!=='pedro')){await p.evaluate(id=>{S.cfgOn=false;S.redeOn=false;manAbre(id);},c.id);await p.click('.man-ir');await p.waitForTimeout(60);
      if(await p.$('#man'))ok(false,n+': Abrir esta tela em '+c.id);
      const ond=await p.evaluate(()=>S.redeOn?'rede':S.cfgOn?'cfg/'+S.cfgAba:S.tab[S.role]);const esp=await p.evaluate(id=>{var x=manCaps().filter(c=>c.id===id)[0];return x.go?'cfg/'+x.go:x.tab;},c.id);
      if(['rede','empresa'].indexOf(esp)<0)ok(ond===esp,n+': '+c.id+' abre '+esp+(ond===esp?'':' (foi para '+ond+')'));}
  }catch(e){ok(false,n+': '+e.message.slice(0,250));}
  await p.context().close();}
ok(!errs.length,'sem erro de JavaScript '+errs.join(' | '));await b.close();console.log(falhas+' falhas');process.exit(falhas?1:0);})();
