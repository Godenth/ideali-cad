// Minha empresa · convites de dentistas: resumo que abre (Odonto). Servidor: python -m http.server 8765 na raiz.
// node tests/convites-dentistas.teste.js
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});let falhas=0;const errs=[];
const ok=(c,t)=>{console.log((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
const src=fs.readFileSync(path.join(__dirname,'empresa-pagina.teste.js'),'utf8');
const injeta=eval('('+src.slice(src.indexOf('function injeta(dados)'),src.indexOf('function injetaMembro'))+')');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:900}});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(1200);await p.evaluate(injeta);
await p.evaluate(()=>{window.CH=[];var rp=SB.rpc;SB.rpc=function(n,a){CH.push([n,a]);if(n==='odo_lab_responde'){LABV.L.filter(v=>v.id===a.p_id)[0].status=a.p_ok?'aceito':'recusado';return Promise.resolve({data:true,error:null});}if(n==='odo_lab_vincula_cliente')return Promise.resolve({data:true,error:null});return rp.apply(this,arguments);};
 labVCarrega=function(){render();return Promise.resolve();};
 EMP.cli=[{id:'c1',nome:'Clínica Sol'},{id:'c2',nome:'Dr. Paulo <b>'},{id:'c3',nome:'Ana Lima'}];
 var V=(id,st,n,c,d)=>({id,user_id:'x'+id,lab_id:'u-lab',status:st,quem_nome:n,cliente_id:c,criado_em:d+'T12:00:00Z'});
 LABV.L=[V('v1','pendente',null,null,'2026-11-28'),V('v2','aceito',null,'c1','2026-11-28'),V('v3','aceito',null,'c2','2026-11-13'),V('v4','aceito','Clínica Teste',null,'2026-11-07')];document.documentElement.setAttribute('data-theme','dark');render();});
await p.waitForTimeout(3500);const t=()=>p.$eval('.cvd',x=>x.innerText),foto=n=>p.screenshot({path:path.join(saida,'convites-'+n+'.png')});
let x=await t();ok(/3 clínicas conectadas/.test(x)&&/1 convite novo e 1 esperando você escolher o cliente/.test(x)&&!(await p.$('.cvd-g')),'começa fechado, com o resumo certo');await foto('fechado');
await p.click('#cvd-ab');x=await t();ok(/Clínica Sol/.test(x)&&/Dr\. Paulo <b>/.test(x)&&/Clínica Teste/.test(x),'mostra o nome do cliente ligado, sem aceitar HTML');ok(await p.$eval('.dcont',e=>+getComputedStyle(e).opacity===1),'abrir não pisca a tela');ok(!(await p.$('.cvd select')),'nenhuma caixa de escolha aberta à toa');await foto('aberto');
ok(!/inove|comiss/i.test(x),'nada da Inove');
await p.click('[data-act="cvTroca"][data-v="v4"]');ok((await p.$$('.cvd select')).length===1&&await p.evaluate(()=>document.activeElement.getAttribute('data-plabv')==='v4'),'Escolher abre só a caixa daquela clínica');await foto('escolher');
await p.selectOption('[data-plabv="v4"]','c3');await p.waitForTimeout(150);x=await t();ok(/Ana Lima/.test(x)&&!/Ainda não vê/.test(x)&&!(await p.$('.cvd select')),'escolher salva e fecha a caixa');ok(await p.evaluate(()=>CH.some(c=>c[0]==='odo_lab_vincula_cliente'&&c[1].p_vinculo==='v4'&&c[1].p_cliente==='c3')),'grava no vínculo certo');
await p.click('[data-act="cvTroca"][data-v="v2"]');ok((await p.$eval('[data-plabv="v2"]',s=>s.value))==='c1','Trocar vem com o cliente atual');await p.click('[data-act="cvTroca"][data-v="v2"]');ok(!(await p.$('.cvd select'))&&/Clínica Sol/.test(await t()),'Cancelar não muda nada');
await p.click('[data-act="labResp"][data-v="v1|1"]');await p.waitForTimeout(150);ok(!!(await p.$('[data-plabv="v1"]'))&&/4 clínicas/.test(await t()),'aceitar já pede qual é o cliente');await p.selectOption('[data-plabv="v1"]','c2');await p.waitForTimeout(150);
ok(/Tudo certo/.test(await t()),'sem pendência: Tudo certo');await p.click('#cvd-ab');ok(!(await p.$('.cvd-g')),'Fechar recolhe');
await p.evaluate(()=>{LABV.L[0].status='pendente';LABV.L[0].cliente_id=null;LABV.L[3].cliente_id=null;LABV.ver=true;render();});
await p.click('[data-act="labResp"][data-v="v1|0"]');await p.waitForTimeout(150);ok(/Convite recusado/.test(await t()),'recusado aparece como recusado');
await p.evaluate(()=>{LABV.L[0].status='pendente';document.documentElement.setAttribute('data-theme','light');render();});await p.waitForTimeout(200);await p.waitForTimeout(900);await foto('claro');
await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));await p.setViewportSize({width:360,height:900});await p.waitForTimeout(300);await p.evaluate(()=>{render();document.querySelector('.cvd').scrollIntoView();});ok(await p.evaluate(()=>{var c=document.querySelector('.cvd');return c.getBoundingClientRect().right<=innerWidth&&[].every.call(c.querySelectorAll('*'),e=>e.getBoundingClientRect().right<=innerWidth+1);}),'celular: nada passa da tela');await p.waitForTimeout(600);await foto('cel');
await p.evaluate(()=>{LABV.L=[];render();});ok(!(await p.$('.cvd')),'sem convite, o quadro não aparece');
ok(!errs.length,'nenhum erro de JavaScript'+(errs.length?' → '+errs.join(' | '):''));console.log(falhas?falhas+' FALHAS':'TUDO PASSOU');await b.close();process.exit(falhas?1:0);})();
