// Início da clínica/dentista no computador: céu solto, menu numa barra, hora e clima discretos (só tela, dados fictícios).
// Uso: node tests/inicio-clinica.teste.js  (precisa de python -m http.server 8765 na raiz)
const {chromium,devices}=require('playwright');const fs=require('fs'),path=require('path');
const SAIDA=path.join(__dirname,'saida');fs.mkdirSync(SAIDA,{recursive:true});
const R=[];let falhas=0;const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
const SEED=o=>{var ch=function(){var q={};['select','eq','in','order','limit','update','delete','upsert','neq','gte','lte','is','or','match','insert'].forEach(function(k){q[k]=function(){return q;};});q.single=q.maybeSingle=function(){return Promise.resolve({data:null});};q.then=function(f,r){return Promise.resolve({data:[]}).then(f,r);};return q;};
 window.SB={from:ch,rpc:ch,storage:{from:ch},channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};}};
 RL.user={id:'u1'};RL.admin=!!o.admin;RL.perfil={nome:'Marina Teste',prof:o.role==='prot'?'Protético':'Dentista'};S.role=o.role||'dent';S.cad=Object.assign(S.cad||{},{nome:'Marina',prof:RL.perfil.prof,ok:true});S.redeOn=false;document.body.classList.add('rl-in');
 climaCarrega=function(){};CLIMA={st:'ok',cidade:'x',nome:'Rio de Janeiro',uf:'RJ',temp:32.4,code:o.code||0,dia:o.dia!==false,min:29,max:37};
 if(o.empresa)atribuiAtiva=function(){return {empresa:o.empresa,papel:'dono'};};
 labVMeus=function(){return [{id:'v1',status:'aceito',lab_id:'l1',lab_nome:'Lab Exemplo'}];};
 var L=[],u=contaId(),d=function(n){var x=new Date();x.setDate(x.getDate()-n);return x.toISOString();};
 if(!o.vazio)[['paciente : Paciente Exemplo Um de Nome Muito Comprido da Silva Souza','aceito','Enviado para fresagem',60],['Paciente Exemplo Dois','aceito','Pronto',3],['Paciente Exemplo Três','enviado',null,0],['Paciente Exemplo Quatro','aceito','Aguardando informação',2]].forEach(function(x,i){L.push({id:'e'+i,user_id:u,status:x[1],etapa:x[2],paciente:x[0],itens:[{trabalho:'Zircônia',dentes:[11]}],cor:'A2',lab_id:'l1',enviado_em:d(x[3]),criado_em:d(x[3]),etapa_em:x[2]?d(1):null,arquivos:[]});});
 PDG.L=L;PDG.carregado=true;DFL.d={pedidos:[],meses:[]};S.tab[S.role]='inicio';render();};
(async()=>{const b=await chromium.launch();
 const abre=async(opt,o)=>{const c=await b.newContext(opt);const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.goto('http://localhost:'+(process.env.PORT||8765)+'/odonto/app/');await p.waitForTimeout(900);await p.evaluate(SEED,o);await p.waitForTimeout(900);return p;};
 const larg=p=>p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);
 for(const [nm,w,h,cs,o] of [['escuro-1920',1920,950,'dark',{}],['claro-1366',1366,768,'light',{}],['chuva-1366',1366,768,'dark',{code:61}],['nublado-claro',1366,768,'light',{code:3}],['noite-claro',1920,950,'light',{dia:false}],['tela-1024',1024,768,'dark',{}]]){
  const p=await abre({viewport:{width:w,height:h},colorScheme:cs},Object.assign({empresa:'Clínica Exemplo'},o));
  const x=await p.evaluate(()=>({t:document.querySelector('.ini-topo').innerText,m:document.querySelector('#main').innerText,h:document.querySelectorAll('.dhero').length,b:document.querySelectorAll('.ini-topo .btn').length,k:[].map.call(document.querySelectorAll('.ini-k .dkpi'),e=>e.innerText.replace(/\s+/g,' ').trim())}));
  ok(/(Bom dia|Boa tarde|Boa noite), Marina!/.test(x.t)&&/\d\d:\d\d/.test(x.t)&&/32° · Rio de Janeiro/.test(x.t)&&!/mín|máx|Responsável/.test(x.t),nm+': saudação, hora e clima discreto');
  ok(!x.h&&!x.b,nm+': sem a caixa azul e sem botões no céu');
  ok(/^4 no lab/.test(x.k[0])&&/^1 pronto/.test(x.k[1])&&x.k.length===4,nm+': números '+x.k.join(' | '));
  ok(/1 atrasado/.test(x.m)&&/1 espera você/.test(x.m),nm+': avisa atraso e pendência');
  ok(!/paciente\s*:/i.test(x.m),nm+': nome sem "paciente:"');
  ok(!/Agenda de hoje|Tarefas do Pedro\n/.test(x.m)&&/Novidades do laboratório/.test(x.m),nm+': quadros vazios somem');
  ok(!/inove/i.test(await p.evaluate(()=>document.body.innerText)),nm+': nada da Inove');
  ok(await larg(p)<=1&&!p.errs.length,nm+': sem estouro de largura nem erro '+p.errs.join(';'));
  await p.evaluate(()=>{[].forEach.call(document.querySelectorAll('.toast'),t=>t.remove());});await p.screenshot({path:path.join(SAIDA,'inicio-'+nm+'.png')});await p.context().close();}
 let p=await abre({viewport:{width:1366,height:768}},{});
 await p.click('[data-inimais]');ok(await p.isVisible('.ini-pop [data-v=empresa]')&&await p.isVisible('.ini-pop [data-v=tut]'),'Mais abre com Minha empresa e Tutoriais');
 await p.keyboard.press('Escape');ok(!(await p.isVisible('.ini-pop')),'Esc fecha o Mais');
 await p.click('[data-inimais]');await p.click('.ini-pop [data-v=tut]');await p.waitForTimeout(300);ok(await p.evaluate(()=>S.tab.dent)==='tut'&&!(await p.$('.ini-eq')),'Tutoriais abre pelo Mais; Equipe só no Início');
 for(const t of ['agenda','pedidos','agentes']){await p.click('.ini-bar .dabas>[data-v='+t+']');await p.waitForTimeout(250);ok(await p.evaluate(()=>S.tab.dent)===t&&!(await p.$('.ini-ceu')),'menu abre '+t);}
 ok(!!(await p.$('.ini-bar')),'barra continua nas outras telas');
 await p.click('.ini-bar .dabas>[data-v=inicio]');await p.click('.ini-av:not(.esp)');await p.waitForTimeout(250);ok(await p.evaluate(()=>S.tab.dent+PLX.st)==='pedidosatr','aviso de atraso abre os atrasados');
 await p.click('.ini-bar .dabas>[data-v=inicio]');await p.click('[data-ini=pto]');await p.waitForTimeout(250);ok(await p.evaluate(()=>PLX.st)==='pto'&&/Exemplo Dois/.test(await p.innerText('#main'))&&!/Exemplo Três/.test(await p.innerText('#main')),'Prontos abre só os prontos');
 await p.click('.ini-bar .dabas>[data-v=inicio]');await p.click('.ini-eq');await p.waitForTimeout(250);ok(await p.evaluate(()=>S.tab.dent)==='agentes','Equipe abre Agentes de IA');
 await p.click('.ini-bar .dabas>[data-v=inicio]');await p.click('.ab-novo');await p.waitForTimeout(300);ok(!!(await p.$('.dm-ov #dm-data')),'+ Agendar do topo abre o agendamento');
 await p.fill('#dm-tit','X.Y.');await p.waitForTimeout(5500);ok(await p.inputValue('#dm-tit')==='X.Y.','a hora não apaga o que está sendo digitado');ok(!p.errs.length,'cliques sem erro '+p.errs.join(';'));await p.context().close();
 p=await abre({viewport:{width:1366,height:768}},{vazio:true});ok(/Nenhum trabalho em andamento/.test(await p.innerText('#main')),'sem pedidos: quadro com aviso');await p.click('.ini-link');await p.waitForTimeout(400);ok(!p.errs.length&&await p.evaluate(()=>!!document.querySelector('.dm-ov,#pdg-ov,[role=dialog]')||S.tab.dent==='pedidos'),'Enviar trabalho abre o pedido');await p.context().close();
 p=await abre({viewport:{width:1366,height:768},reducedMotion:'reduce'},{code:61});ok(await p.evaluate(()=>document.querySelector('.ini-ceu').getAnimations({subtree:true}).length)===0,'reduzir movimento: céu parado');await p.context().close();
 p=await abre(Object.assign({},devices['Pixel 7']),{});ok(!!(await p.$('.dhero.cel-hero'))&&!(await p.$('.ini-ceu'))&&!(await p.$('.ini-bar')),'celular igual a antes');await p.click('.ab-burg');ok(await p.evaluate(()=>['inicio','agenda','pedidos','empresa','agentes','tut','rede'].every(v=>document.querySelector('#cmenu [data-v='+v+']'))),'menu do celular completo');await p.context().close();
 for(const admin of [false,true]){p=await abre({viewport:{width:1366,height:768}},{role:'prot',admin});ok(!(await p.$('.ini-bar'))&&!(await p.$('.ini-ceu'))&&!(await p.$('.ini-eq'))&&!!(await p.$('.dp2>.dabas')),'protético '+(admin?'master':'comum')+' sem mudança');await p.context().close();}
 console.log(R.join('\n'));console.log(falhas?falhas+' FALHA(S)':'TUDO OK');await b.close();process.exit(falhas?1:0);})();
