// "?" do topo (e ☰ > Ajuda no celular): dica + botão "Ver tutoriais".
// python3 -m http.server 8765 na raiz; node tests/ajuda-tutoriais.teste.js
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});
let falhas=0;const errs=[];const ok=(c,t)=>{console.log((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
function injeta(a){var ch=function(){var o={};['select','eq','in','is','order','limit','range','update','delete','upsert','neq','gte','lte','or','match','insert','not','ilike','filter','contains'].forEach(function(k){o[k]=function(){return o;};});o.single=o.maybeSingle=function(){return Promise.resolve({data:null,error:null});};o.then=function(f,r){return Promise.resolve({data:[],error:null}).then(f,r);};return o;};
  window.SB={from:ch,rpc:ch,storage:{from:function(){return {createSignedUrls:function(){return Promise.resolve({data:[]});},createSignedUrl:function(){return Promise.resolve({data:{}});}};}},channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};},removeChannel:function(){},auth:{getSession:function(){return Promise.resolve({data:{}});},onAuthStateChange:function(){},signOut:function(){return Promise.resolve();}}};
  document.documentElement.setAttribute('data-theme',a.tema);RL.user={id:'u1',email:'a@b.c'};RL.admin=a.master;RL.perfil={nome:'Teste',prof:a.role};document.body.classList.add('rl-in');document.body.classList.toggle('rl-master',a.master);
  S.role=a.role;S.cad=Object.assign(S.cad||{},{nome:'Teste Silva',prof:a.role,ok:true});S.redeOn=false;S.negOn=false;S.cfgOn=false;S.tab[a.role]='inicio';render();}
(async()=>{const b=await chromium.launch();
for(const w of [1366,375])for(const a of [{role:'prot',master:true,tema:'dark'},{role:'prot',master:false,tema:'light'},{role:'dent',master:false,tema:'dark'},{role:'asb',master:false,tema:'light'},{role:'stu',master:false,tema:'light'},{role:'corp',master:false,tema:'dark'},{role:'ind',master:false,tema:'light'}]){
  const n=w+' '+a.role+(a.master?' master':'')+' '+a.tema,p=await (await b.newContext({viewport:{width:w,height:800}})).newPage();p.on('pageerror',e=>errs.push(n+': '+e.message));
  await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(900);await p.evaluate(injeta,a);await p.waitForTimeout(400);
  const abre=async()=>{if(await p.$eval('.appbar [data-act="abAjuda"]',x=>!!x.offsetWidth))await p.click('.appbar [data-act="abAjuda"]');else{await p.click('.ab-burg');await p.click('#cmenu [data-act="abAjuda"]');}await p.waitForTimeout(350);};
  const tem=async()=>!!(await p.$('#aj-pop'));
  try{await abre();ok(await tem(),n+': abre');await p.waitForTimeout(3000);ok(await tem(),n+': não some sozinha');
    ok(await p.$eval('#aj-pop',x=>{var r=x.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.bottom-30);return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&x.contains(e);}),n+': cabe na tela e fica por cima');
    await p.screenshot({path:path.join(saida,'ajuda-'+n.replace(/ /g,'-')+'.png')});
    await p.keyboard.press('Escape');ok(!(await tem()),n+': Esc fecha');
    await abre();await p.mouse.click(5,790);ok(!(await tem()),n+': clicar fora fecha');
    if(w>760){await abre();await abre();ok(!(await tem()),n+': "?" de novo fecha');}
    await p.evaluate(()=>{S.tab[S.role]='inicio';S.cfgOn=true;render();});await abre();await p.click('[data-aj="tut"]');await p.waitForTimeout(300);
    ok(!(await tem())&&!!(await p.$('.tv-w')),n+': Ver tutoriais abre a página e fecha a janelinha');
  }catch(e){ok(false,n+': '+e.message.slice(0,250));}
  await p.context().close();}
ok(!errs.length,'sem erro de JavaScript '+errs.join(' | '));await b.close();console.log(falhas+' falhas');process.exit(falhas?1:0);})();
