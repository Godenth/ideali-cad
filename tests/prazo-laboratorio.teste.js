// Prazo do laboratório (130): "Vai dar" / "Vai atrasar", laboratório e clínica. Tudo simulado: nada sai para a internet.
// python3 -m http.server 8765 (na raiz) e depois: node tests/prazo-laboratorio.teste.js
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});let falhas=0,n=0;const errs=[],fora=[];
const ok=(c,t)=>{n++;console.log((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
const src=fs.readFileSync(path.join(__dirname,'empresa-pagina.teste.js'),'utf8');
const injeta=eval('('+src.slice(src.indexOf('function injeta(dados)'),src.indexOf('function injetaMembro'))+')');
// dentro da página: datas relativas a hoje, usando o calendário do próprio sistema
function prepara(o){
  window.util=function(k){var d=new Date();d.setHours(12,0,0,0);var s=k<0?-1:1;for(var i=0;i<Math.abs(k);){d.setDate(d.getDate()+s);if(pzUtil(d))i++;}return pzK(d);};
  window.iniPara=function(alvo){var d=new Date(alvo+'T09:00:00');for(;;){if(pzUtil(d)&&pzK(pzDia(d,7))===alvo)return d.toISOString();d.setDate(d.getDate()-1);}};
  window.RPC=[];window.MODO=o.modo;RL.admin=!!o.adm;localStorage.clear();PZR.mem={};PZR.ok=null;PZR.lidoEm=0;
  var am=util(1);window.LISTA=(o.lista||[]);
  EMP.cli=[{id:'c1',nome:'Clínica Exemplo',ativo:true},{id:'c2',nome:'Clínica Modelo',ativo:true}];
  var P=function(id,num,pac,max,x){return Object.assign({id:id,numero:num,cliente_id:'c1',paciente:pac,tipo:'analogico',trabalho:'Coroa de zircônia',dentes:[46],qtd:1,status:'producao',criado_em:iniPara(max),prazo_inicio:null,arquivado:false,apagado:false},x||{});};
  PED.L=[P('p1',1042,'Paciente A.',am),P('p2',1043,'Paciente <b>C</b>',am),P('p3',1031,'Paciente G.',util(-2)),P('p4',1047,'Paciente B.',util(5)),P('p5',1050,'Paciente P.',am,{status:'finalizado'}),P('p6',1051,'Paciente Q.',am,{aguardando_pendencia:true})];PED.carregado=true;PED.erro='';
  var item=function(id){var p=PED.L.filter(function(x){return x.id===id;})[0];return {id:id,numero:p.numero,paciente:p.paciente,trabalho:p.trabalho,dentes:p.dentes,cliente:'Clínica Exemplo',prazo_max:am};};
  window.BANCO=LISTA.map(item);
  SB.rpc=function(nm,a){RPC.push([nm,a]);
    if(MODO==='sem130'&&/odo_prazo/.test(nm))return Promise.resolve({data:null,error:{code:'PGRST202',message:'Could not find the function public.'+nm+' in the schema cache'}});
    if(nm==='odo_prazos_perto')return Promise.resolve({data:JSON.parse(JSON.stringify(BANCO)),error:null});
    if(nm==='odo_prazo_responde'){if(MODO==='erro')return Promise.resolve({data:null,error:{message:'data_invalida'}});if(MODO==='queda')return Promise.reject(new Error('Failed to fetch'));BANCO=BANCO.filter(function(x){return x.id!==a.p_id;});return Promise.resolve({data:{id:a.p_id,prazo_resp:a.p_resp,prazo_resp_data:a.p_data,prazo_max:pzrMax(PED.L.filter(function(x){return x.id===a.p_id;})[0])},error:null});}
    return Promise.resolve({data:[],error:null});};
  S.redeOn=false;S.cfgOn=false;S.tab.prot='producao';if(o.tema)document.documentElement.setAttribute('data-theme',o.tema);render();}
function clinica(o){
  prepara(o);S.role='dent';S.neg=null;S.negOn=false;RL.perfil=Object.assign({},RL.perfil,{prof:'Dentista'});S.cad=Object.assign(S.cad||{},{prof:'Dentista',ok:true});
  labVMeus=function(){return [{id:'v1',status:'aceito',lab_id:'L1',lab_nome:'Laboratório Exemplo'}];};
  var am=util(1),b=function(id,pac,x){return Object.assign({id:id,numero:1,lab_id:'L1',lab_nome:'Laboratório Exemplo',paciente:pac,trabalho:'Coroa de zircônia',material:'',dentes:[46],status:'producao',etapa:'Em produção',aberto:true,parado:false,criado_em:iniPara(am),atualizado_em:new Date().toISOString(),prazo_min:util(-1),prazo_max:am,faixa:[5,7],prazo_logo:true},x||{});};
  var ag=new Date().toISOString(),T={esp:b('q1','Paciente E.'),dar:b('q2','Paciente C.',{prazo_resp:'vai_dar',prazo_resp_data:null,prazo_resp_em:ag}),atr:b('q3','Paciente A.',{prazo_resp:'vai_atrasar',prazo_resp_data:util(4),prazo_resp_em:ag}),longe:b('q4','Paciente D.',{prazo_max:util(5),prazo_logo:false}),venc:b('q5','Paciente V.',{prazo_max:util(-2),prazo_logo:false})};
  window.CLI=(o.cli||[]).map(function(k){return T[k];});
  window.ENV=o.envio?[{id:'e1',user_id:RL.user.id,lab_id:'L1',lab_nome:'Laboratório Exemplo',paciente:'Paciente Envio',itens:[{trabalho:'Coroa',dentes:[11]},{trabalho:'Faceta',dentes:[21]}],arquivos:[],status:'aceito',etapa:'Em produção',aberto:true,parado:false,criado_em:iniPara(am),enviado_em:iniPara(am),prazo_min:util(-1),prazo_max:am,faixa:[5,7],partes:[b('w1','Paciente Envio',{prazo_resp:'vai_dar',prazo_resp_em:ag}),b('w2','Paciente Envio',{prazo_resp:'vai_atrasar',prazo_resp_data:util(3),prazo_resp_em:ag})]}]:[];
  var rp=SB.rpc;SB.rpc=function(nm,a){if(nm==='odo_clinica_pedidos')return Promise.resolve({data:{dono:true,envios:JSON.parse(JSON.stringify(ENV)),pedidos:JSON.parse(JSON.stringify(CLI)),meses:[]},error:null});return rp.apply(this,arguments);};
  S.tab.dent='pedidos';S.labSub='ped';render();return Promise.resolve(pdgCarrega()).then(function(){render();});}
(async()=>{const b=await chromium.launch();
const abre=async(op,fn,o)=>{const c=await b.newContext(op);const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>/^(http:\/\/localhost:8765|data:|blob:)/.test(r.request().url())?r.continue():(fora.push(r.request().url()),r.abort()));
  await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(1200);await p.evaluate(injeta);await p.evaluate('window.prepara='+prepara);await p.waitForTimeout(600);await p.evaluate(fn,o);await p.waitForTimeout(500);return p;};
const PC={viewport:{width:1366,height:900},colorScheme:'light'},CEL={viewport:{width:390,height:844},hasTouch:true,isMobile:true,colorScheme:'light'};
const jan=p=>p.$eval('#pzr-ov',x=>x.innerText.replace(/\s+/g,' ')).catch(()=>'');const foto=(p,k)=>p.screenshot({path:path.join(saida,'prazo-'+k+'.png')});
const cart=(p,id)=>p.$eval('[data-act=pedAbre][data-v='+id+']',x=>x.innerText.replace(/\s+/g,' ')).catch(()=>'');const cabe=p=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&(!document.getElementById('pzr-ov')||[].every.call(document.querySelectorAll('#pzr-ov *'),e=>{const r=e.getBoundingClientRect();return r.right<=innerWidth+1&&r.left>=-1;})));
const vai=async(p,s)=>{await p.click(s);await p.waitForTimeout(250);};
let p=await abre(PC,prepara,{lista:['p1'],tema:'light'}),x;
// 1 pedido
await p.evaluate(()=>{const i=document.createElement('input');i.id='digita';document.body.appendChild(i);i.focus();return pzrCarrega();});await p.waitForTimeout(200);ok(!(await jan(p)),'não abre por cima de quem está digitando');
await p.evaluate(()=>{document.getElementById('digita').remove();CH.on=true;pzrTenta();});ok(!(await jan(p)),'não abre por cima da conversa');
await p.evaluate(()=>{CH.on=false;pzrTenta();});await p.waitForTimeout(500);x=await jan(p);ok(/Paciente A\./.test(x)&&/às 18h/.test(x)&&/Vai dar tempo\?/.test(x)&&/#1042/.test(x)&&/Clínica Exemplo/.test(x),'laboratório: um pedido vencendo abre a pergunta');await foto(p,'lab-um');
await vai(p,'#pzr-ov [data-pzr=fecha]');ok(!(await jan(p))&&/Vai dar tempo\?/.test(await cart(p,'p1')),'Responder depois fecha e deixa os botões no cartão');
await p.evaluate(()=>{pzrCarrega();pzrTenta();});await p.waitForTimeout(200);ok(!(await jan(p)),'não abre de novo para o mesmo prazo');
x=await cart(p,'p3');ok(/Informar nova data/.test(x)&&/Atrasado/.test(x),'já vencido: etiqueta e botão, sem janela');ok(!/Vai dar|nova data/i.test(await cart(p,'p4'))&&!/Vai dar|nova data/i.test(await cart(p,'p5'))&&!/Vai dar tempo|Informar/i.test(await cart(p,'p6')),'longe, pronto ou com pendência: cartão sem pergunta');
await vai(p,'[data-act=pedAbre][data-v=p1] [data-pzr=atr]');x=await jan(p);ok(/Para quando fica/.test(x)&&!(await p.$('#pv-raiz')),'Vai atrasar no cartão pede a data e não abre a ficha');await foto(p,'lab-data');
const D=await p.$$eval('#pzr-ov [data-pzr=dia]',B=>B.map(b=>b.dataset.v));ok(D.length===4&&await p.evaluate(L=>L.every(d=>d>util(1)&&pzUtil(new Date(d+'T12:00:00'))),D),'sugere 4 dias úteis depois do prazo');
await vai(p,'#pzr-ov [data-pzr=dia]:nth-child(3)');ok(await p.$eval('#pzr-dt',i=>i.value)===D[2],'tocar no dia preenche a data');
await p.evaluate(()=>{MODO='erro';});await vai(p,'#pzr-ov [data-pzr=manda]');ok(/Escolha um dia depois do prazo/.test(await jan(p)),'data recusada pelo banco: explica e continua na tela');
await p.evaluate(()=>{MODO='queda';});await vai(p,'#pzr-ov [data-pzr=manda]');ok(/Confira a internet/.test(await jan(p)),'sem internet: avisa e não perde a tela');
await p.evaluate(()=>{MODO='';});await vai(p,'#pzr-ov [data-pzr=manda]');x=await cart(p,'p1');const br=D[2].slice(8)+'/'+D[2].slice(5,7);ok(!(await jan(p))&&x.includes('vai atrasar, nova data '+br)&&/Prazo combinado/.test(x),'grava e o cartão mostra a nova data e o prazo combinado');
ok(await p.evaluate(d=>{const r=RPC.filter(c=>c[0]==='odo_prazo_responde').pop()[1];return r.p_id==='p1'&&r.p_resp==='vai_atrasar'&&r.p_data===d;},D[2]),'manda ao banco o pedido, a resposta e a data certos');ok(await p.evaluate(()=>PED.L[0].prazo===undefined&&PED.L[0].prazo_inicio===null),'o prazo original não muda');
await vai(p,'[data-act=pedAbre][data-v=p3] [data-pzr=atr]');await vai(p,'#pzr-ov [data-pzr=manda]');ok(/nova data/.test(await cart(p,'p3')),'pedido vencido também recebe a nova data');
await p.click('[data-act=pedAbre][data-v=p4]');await p.waitForTimeout(200);ok(!!(await p.$('#pv-raiz')),'clicar no cartão continua abrindo a ficha');
await p.evaluate(()=>{BANCO=[{id:'p2',numero:1043,paciente:'Paciente <b>C</b>',trabalho:'Coroa',dentes:[36],prazo_max:util(1)}];return pzrCarrega();});await p.waitForTimeout(200);ok(!(await jan(p)),'não abre por cima da ficha do pedido');await p.context().close();
// vários
p=await abre(PC,prepara,{lista:['p1','p2'],tema:'dark'});await p.evaluate(()=>pzrCarrega());await p.waitForTimeout(500);x=await jan(p);ok(/2 pedidos/.test(x)&&/Paciente <b>C<\/b>/.test(x)&&(await p.$$('#pzr-ov')).length===1,'vários no mesmo dia: uma janela só, sem aceitar HTML');
await vai(p,'#pzr-ov [data-pzr=dar][data-v=p1]');ok(await p.$eval('#pzr-ov .pill',e=>e.innerText)==='Vai dar','responde um e continua na lista');await foto(p,'lab-varios-escuro');
await vai(p,'#pzr-ov [data-pzr=atr][data-v=p2]');await vai(p,'#pzr-ov [data-pzr=volta]');ok(/2 pedidos/.test(await jan(p)),'Voltar retorna para a lista');await vai(p,'#pzr-ov [data-pzr=dar][data-v=p2]');ok(!(await jan(p))&&/vai dar/.test(await cart(p,'p2')),'respondeu todos: fecha sozinho');
await foto(p,'lab-cartoes-escuro');ok(!/inove|comiss/i.test(await p.$eval('[data-act=pedAbre][data-v=p1]',e=>e.innerText)),'usuário comum: nada da Inove');await p.context().close();
// teclado, celular, sem a 130, master, sem clinica
p=await abre(CEL,prepara,{lista:['p1','p2'],tema:'light'});await p.evaluate(()=>pzrCarrega());await p.waitForTimeout(500);ok(await cabe(p),'celular: lista cabe na tela');await foto(p,'cel-lab-varios');await vai(p,'#pzr-ov [data-pzr=atr]');ok(await cabe(p),'celular: escolha da data cabe na tela');await foto(p,'cel-lab-data');
await p.keyboard.press('Escape');await p.waitForTimeout(150);ok(!(await jan(p)),'Esc fecha');await p.context().close();
p=await abre(PC,prepara,{modo:'sem130',lista:['p1']});await p.evaluate(()=>pzrCarrega());await p.waitForTimeout(300);ok(!(await jan(p))&&!/Vai dar tempo|Informar nova data/.test(await p.$eval('body',e=>e.innerText))&&/Paciente A\./.test(await cart(p,'p1')),'banco sem a 130: tudo como hoje, sem erro');
await p.evaluate(()=>{RPC=[];pzrCarrega();pzrCarrega();});ok(await p.evaluate(()=>!RPC.length),'banco sem a 130: não fica insistindo');await p.context().close();
p=await abre(PC,prepara,{lista:['p1'],adm:true});await p.evaluate(()=>pzrCarrega());await p.waitForTimeout(400);x=await jan(p);ok(/Vai dar tempo/.test(x)&&!/inove/i.test(x),'conta master: mesma janela, sem nada da Inove nela');await p.context().close();
// clínica
p=await abre(PC,clinica,{cli:['esp','dar','longe','venc'],tema:'light'});await p.evaluate(()=>pzrTenta());await p.waitForTimeout(500);x=await jan(p);ok(/Paciente E\./.test(x)&&/Já perguntei ao laboratório/.test(x)&&!/Vai atrasar/.test(x),'clínica: avisa o que vence logo e está sem resposta');await foto(p,'cli-vence');
ok(await p.$eval('#pzr-ov .btn.pri',b=>{const s=getComputedStyle(b);return s.backgroundColor==='rgb(14, 124, 123)'&&s.color==='rgb(255, 255, 255)';}),'botão principal legível na clínica');
console.log('ET',await p.evaluate(()=>{const d=document.createElement('div');d.id='et-ov';d.innerHTML='<div class="et-box"><button class="btn pri">x</button></div>';document.body.appendChild(d);const s=getComputedStyle(d.querySelector('.btn'));const r=s.backgroundColor+' '+s.backgroundImage+' '+s.color;d.remove();return r;}));
await vai(p,'#pzr-ov [data-pzr=ver]');ok(!(await jan(p))&&/Paciente E\./.test(await p.$eval('#kc-ov',e=>e.innerText))&&/Esperando a resposta do laboratório/.test(await p.$eval('#kc-ov',e=>e.innerText)),'Ver o pedido abre o pedido certo');
await p.evaluate(()=>{kcFecha();PLX.vis='quadro';render();});await p.waitForTimeout(300);x=await p.$eval('body',e=>e.innerText.replace(/\s+/g,' '));ok(/Laboratório: vai dar/.test(x)&&(x.match(/Laboratório: vai/g)||[]).length===1,'"Vai dar" aparece no cartão, sem janela');ok(!(await p.$('.kc [data-pzr=dar],.kc [data-pzr=atr]')),'clínica não tem botão de responder');
await p.evaluate(()=>{CLI[0]=Object.assign({},CLI[0],{prazo_resp:'vai_atrasar',prazo_resp_data:util(4),prazo_resp_em:new Date().toISOString()});return pdgCarrega();});await p.evaluate(()=>pzrTenta());await p.waitForTimeout(500);x=await jan(p);ok(/vai atrasar\. Nova data/.test(x)&&/Laboratório Exemplo/.test(x)&&/O prazo combinado era/.test(x),'laboratório respondeu que atrasa: abre a janela com a nova data');await foto(p,'cli-atrasa');
await vai(p,'#pzr-ov [data-pzr=conv]');ok(await p.evaluate(()=>CH.on&&CH.k.pedido==='q1'),'Conversar abre a conversa daquele pedido');await p.evaluate(()=>{chFecha();PLX.vis='quadro';render();pzrTenta();});await p.waitForTimeout(300);ok(!(await jan(p)),'não repete a janela');await foto(p,'cli-cartoes');await p.context().close();
p=await abre(CEL,clinica,{cli:['atr','dar','esp'],envio:true,tema:'light'});await p.evaluate(()=>pzrTenta());await p.waitForTimeout(500);x=await jan(p);ok(/2 pedidos vão atrasar/.test(x)&&/Paciente Envio/.test(x),'envio com 2 itens: vale o que atrasa, e vários atrasos vão numa janela só');ok(await cabe(p),'celular da clínica: cabe na tela');await foto(p,'cel-cli-varios');await p.context().close();
p=await abre(PC,clinica,{cli:['venc','longe']});await p.evaluate(()=>pzrTenta());ok(!(await jan(p)),'clínica: vencido sem resposta e longe não abrem janela');await p.context().close();
ok(!errs.length,'nenhum erro de JavaScript'+(errs.length?' → '+errs.slice(0,4).join(' | '):''));console.log(fora.length+' chamadas para fora bloqueadas');console.log(falhas?falhas+' FALHAS de '+n:'TUDO PASSOU ('+n+')');await b.close();process.exit(falhas?1:0);})();
