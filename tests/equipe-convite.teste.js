// Aba Equipe do laboratório: convite de verdade (com link), igual a Minha empresa > Equipe. Dados inventados, banco falso.
// python3 -m http.server 8765 na raiz; node tests/equipe-convite.teste.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});
const src=fs.readFileSync(path.join(__dirname,'empresa-pagina.teste.js'),'utf8'),base=src.slice(src.indexOf('function injeta(dados)'),src.indexOf('function injetaMembro')).trim();
let falhas=0;const ok=(c,t)=>{console.log((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
(async()=>{const b=await chromium.launch();for(const [w,tema] of [[1366,'light'],[1366,'dark'],[375,'light'],[375,'dark']]){const n=w+' '+tema,er=[],p=await (await b.newContext({viewport:{width:w,height:800}})).newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.dismiss());
  await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(1000);await p.evaluate('('+base+')()');
  await p.evaluate(t=>{document.documentElement.setAttribute('data-theme',t);window.__ins=[];window.__falha=false;const f0=SB.from;SB.from=function(tb){const o=f0(tb);if(tb==='odo_convites_emp')o.insert=function(r){return {select:()=>({single:()=>{if(window.__falha)return Promise.resolve({data:null,error:{message:'rede'}});window.__ins.push(r);return Promise.resolve({data:Object.assign({id:'c'+__ins.length,token:'tok'+__ins.length,ativo:true,aceito_em:null,criado_em:new Date().toISOString(),expira_em:new Date(Date.now()+7*864e5).toISOString()},r),error:null});}})};};return o;};
    S.neg.eq=[{n:'Bruna Exemplo',f:'Ceramista',st:'convite enviado'}];S.cfgOn=false;S.tab.prot='equipe';render();},tema);await p.waitForTimeout(400);
  const T=()=>p.$eval('#main',x=>x.innerText);
  ok(/Falta mandar o convite/.test(await T())&&!/convite enviado/i.test(await T()),n+': quem só estava anotado aparece sem dizer "enviado"');
  await p.screenshot({path:path.join(saida,'equipe-antes-'+n.replace(' ','-')+'.png')});
  await p.evaluate(()=>{__falha=true;});await p.click('[data-eq=antigo]');await p.waitForTimeout(250);ok(await p.evaluate(()=>S.neg.eq.length)===1,n+': se der erro, a pessoa continua na lista');await p.evaluate(()=>{__falha=false;});
  await p.click('[data-eq=antigo]');await p.waitForTimeout(250);ok(await p.evaluate(()=>S.neg.eq.length===0&&__ins.length===1&&__ins[0].nome==='Bruna Exemplo'&&__ins[0].dono_id==='u-lab'),n+': gerar convite grava no banco e tira da lista');
  await p.fill('#eq-n','Caio Teste');await p.click('[data-eq=func]');await p.waitForTimeout(250);ok(await p.evaluate(()=>__ins.length)===2,n+': Convidar grava o convite');
  const wa=await p.$$eval('#main .eq-li a',x=>x.map(a=>decodeURIComponent(a.href)));ok(wa.length===2&&wa.every(h=>/equipe=tok\d/.test(h)),n+': WhatsApp leva o link do convite');
  ok(!(await p.$('[data-act=negEq]')),n+': o botão de exemplo sumiu');ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),n+': cabe na tela');
  await p.waitForTimeout(300);await p.screenshot({path:path.join(saida,'equipe-'+n.replace(' ','-')+'.png')});
  await p.evaluate(()=>{MEM.dono='x';MEM.empresa='Lab Teste';S.neg.eq=[{n:'A B',f:'x'}];render();});ok(/Quem convida e tira pessoas é o dono/.test(await T())&&!(await p.$('[data-eq=func],[data-eq=antigo]')),n+': funcionário não convida');
  ok(!er.length,n+': sem erro '+er.join(' | ').slice(0,200));await p.context().close();}
await b.close();console.log(falhas?falhas+' FALHA(S)':'TUDO PASSOU');process.exit(falhas?1:0);})();
