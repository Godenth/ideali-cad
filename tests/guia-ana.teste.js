// "Me explica agora": a Ana percorre cada capítulo do manual sozinha, nos dois sistemas, SEM gravar nada. Dados inventados.
// python3 -m http.server 8765 na raiz; node tests/guia-ana.teste.js [odonto|cad]
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const {base,dados}=require('./prints/manual-odonto');const CAD=require('./prints/dados-cad');
const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});const so=process.argv[2]||'';let falhas=0,tot=0;const ok=(c,t)=>{tot++;if(!c){falhas++;console.log('FALHOU '+t);}else if(process.env.V)console.log('ok   '+t);};
async function anda(p,abre){await p.evaluate(abre[0],abre[1]);await p.waitForFunction(()=>window.Guia&&Guia.ligado(),null,{timeout:4000});let n=0;
  while(n++<150){const f=await p.evaluate(()=>{const g=Guia.ligado();return !g?'sumiu':g.acabou?'fim':'';});if(f)break;await p.locator('#gui [data-gu=segue]').click({timeout:1500}).catch(()=>{});await p.waitForTimeout(130);}
  return p.evaluate(()=>{const g=Guia.ligado();return g&&{fim:!!g.acabou,log:g.log,pas:g.o.passos.map(x=>x[0])};});}
(async()=>{const b=await chromium.launch();
if(so!=='cad')for(const [w,r] of [[1366,{role:'prot',lab:1}],[375,{role:'prot',lab:1}],[1366,{role:'prot'}],[1366,{role:'dent'}],[375,{role:'dent'}],[1366,{role:'asb'}],[1366,{role:'stu'}],[1366,{role:'corp',setor:'atend'}],[1366,{role:'ind'}]]){
  const n='odonto '+w+' '+r.role+(r.lab?' lab':''),er=[],p=await (await b.newContext({viewport:{width:w,height:800},reducedMotion:'reduce'})).newPage();p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>{er.push('caixa: '+d.message());d.dismiss();});
  await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(900);await p.evaluate('('+base+')()');await p.evaluate(dados,r);
  await p.evaluate(()=>{window.__grava=[];const f0=SB.from;SB.from=t=>{const o=f0(t);['insert','update','upsert','delete'].forEach(k=>{const g=o[k];o[k]=function(){__grava.push(t+'.'+k);return g.apply(this,arguments);};});return o;};window.__abriu=[];window.open=u=>{__abriu.push(u);return null;};});
  for(const c of await p.evaluate(()=>manCaps().map(c=>c.id))){if(c==='tut')continue;const g=await anda(p,[id=>manGuia(id),c]).catch(e=>null);ok(g&&g.fim,n+': '+c+' vai até o fim');if(!g)continue;
    const sem=g.pas.map((x,i)=>x&&x!=='-'&&!g.log[i]?x:'').filter(Boolean);ok(!sem.length,n+': '+c+' acha tudo'+(sem.length?' → não achou '+sem.join(' ; '):''));if(process.env.V)console.log('     '+c+': '+g.log.map(x=>x||'—').join(' > '));
    await p.keyboard.press('Escape');ok(await p.evaluate(()=>!document.getElementById('gui')&&!PED.ed&&!EMP.ed&&!document.getElementById('pe-escolha')&&!PD.pop&&!S.negOn&&!GUIA_PED&&!PC.on&&!CH.on&&!document.querySelector('#kc-ov,#ch-ov,#pc-ov')),n+': '+c+' deixa a tela limpa');}
  const g=await p.evaluate(()=>({g:__grava,a:__abriu}));ok(!g.g.length&&!g.a.length,n+': não gravou nem enviou nada '+[...new Set(g.g.concat(g.a))].join(','));ok(!er.length,n+': sem erro '+[...new Set(er)].join(' | ').slice(0,300));await p.context().close();}
if(so!=='odonto')for(const w of [1366,375]){const n='cad '+w,er=[],p=await (await b.newContext({viewport:{width:w,height:800},reducedMotion:'reduce'})).newPage();p.on('pageerror',e=>{if(!/THREE/.test(e.message))er.push(e.message);});p.on('dialog',d=>{er.push('caixa: '+d.message());d.dismiss();});
  await CAD.abre(p);await p.waitForTimeout(2000);await CAD.limpa(p);const g0=await p.evaluate(()=>{window.__abriu=[];window.open=u=>{__abriu.push(u);return null;};return __GRAVOU.length;});
  for(const c of await p.evaluate(()=>MAN_CAPS.filter(c=>!manFechada(c)&&c.id!=='tut').map(c=>c.id))){const g=await anda(p,[id=>manGuia(id),c]).catch(e=>null);ok(g&&g.fim,n+': '+c+' vai até o fim');if(!g)continue;
    const sem=g.pas.map((x,i)=>x&&x!=='-'&&!g.log[i]?x:'').filter(Boolean);ok(!sem.length,n+': '+c+' acha tudo'+(sem.length?' → não achou '+sem.join(' ; '):''));if(process.env.V)console.log('     '+c+': '+g.log.map(x=>x||'—').join(' > '));
    await p.keyboard.press('Escape');ok(await p.evaluate(()=>!document.getElementById('gui')&&!ui.sheet&&!PD.pop),n+': '+c+' deixa a tela limpa');}
  const g=await p.evaluate(()=>({g:__GRAVOU.map(x=>JSON.stringify(x).slice(0,90)),a:__abriu}));ok(g.g.length===g0&&!g.a.length,n+': não gravou nem enviou nada '+g.g.slice(g0).concat(g.a).slice(0,4).join(' ; '));ok(!er.length,n+': sem erro '+[...new Set(er)].join(' | ').slice(0,300));await p.context().close();}
await b.close();console.log(falhas?falhas+' FALHA(S) de '+tot:'TUDO PASSOU ('+tot+')');process.exit(falhas?1:0);})();
