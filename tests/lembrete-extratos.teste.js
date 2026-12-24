// Lembrete "Já chegaram os extratos do mês passado?": aparece no Financeiro e na Inove a partir do dia 1,
// enquanto faltar extrato de quem comprou no mês passado; some quando todos têm extrato. Banco de mentira.
// O servidor local (porta 8770) é iniciado pelo próprio teste.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');let falhas=0;const R=[];const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
(async()=>{const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
 const srv=await new Promise(res=>{const s=http.createServer((q,r)=>{let u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';fs.readFile(path.join(__dirname,'..',u),(e,d)=>{if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(u).toLowerCase()]||'application/octet-stream'});r.end(d);});});s.listen(8770,()=>res(s));});
 process.on('unhandledRejection',e=>{console.error('ERRO: '+((e&&e.stack)||e));try{srv.close();}catch(_){}process.exit(1);});
 const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.clock.setFixedTime(new Date('2026-12-04T10:00:00-03:00'));
 await p.goto('http://localhost:8770/odonto/app/');await p.waitForTimeout(1300);
 await p.evaluate(()=>{var ch=function(){var o={};['select','eq','order','limit','in','update','insert','delete','upsert','neq','gte','lte','is','or','match','range','not'].forEach(function(k){o[k]=function(){return o;};});o.single=function(){return Promise.resolve({data:null});};o.maybeSingle=o.single;o.then=function(f,r){return Promise.resolve({data:[]}).then(f,r);};return o;};
  window.SB={from:ch,rpc:ch,storage:{from:function(){return {createSignedUrl:function(){return Promise.resolve({data:null,error:{message:'teste'}});}};}},channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};}};
  RL.user={id:'u-lab'};RL.perfil={nome:'Lab',prof:'Protético'};S.role='prot';S.cad=Object.assign(S.cad||{},{nome:'Lab',ok:true});document.body.classList.add('rl-in');pedAtivo=function(){return true;};
  try{localStorage.clear();}catch(e){}
   EMP.row={id:'emp1',dados:{}};EMP.cli=[{id:'cA',nome:'Clínica A',reg:1},{id:'cB',nome:'Clínica B',reg:2},{id:'cC',nome:'Clínica C',reg:3}];
   S.neg={tipo:'lab',nome:'Lab Teste',papel:'faz'};
  var P=function(id,cli,criado,x){return Object.assign({id:id,numero:id,cliente_id:cli,paciente:'P',trabalho:'Coroa',status:'producao',arquivado:false,apagado:false,criado_em:criado,tipo:'cad'},x||{});};
  PED.L=[P(1,'cA','2026-11-03T10:00:00-03:00'),P(2,'cA','2026-11-20T10:00:00-03:00'),P(3,'cB','2026-11-10T10:00:00-03:00'),
         P(4,'cC','2026-11-11T10:00:00-03:00',{status:'cancelado'}),P(5,'cC','2026-10-11T10:00:00-03:00'),P(6,'cC','2026-12-01T10:00:00-03:00')];
  PED.carregado=true;PED.erro='';
  FIN.M=[{id:'m1',cliente_id:'cB',ano:2026,mes:11,valor_mes:300,valor_componente:0,extrato_path:'extratos/2026-11/b.pdf'}];
  FIN.P=[];FIN.C=[];FIN.cfg={comissao_pct:10};FIN.ano=2026;FIN.mes=10;FIN.carregado=true;FIN.erro='';S.tab.prot='financeiro';render();});
 await p.waitForTimeout(400);
 // o aviso é da Inove: usuário comum não vê nem no Financeiro; daqui em diante, conta master
 ok(await p.locator('.elb-ban').count()===0,'usuário comum: Financeiro sem o aviso dos extratos');
 await p.evaluate(()=>{RL.admin=true;render();});await p.waitForTimeout(200);
 let t=await p.locator('.elb-ban').innerText().catch(()=>'');
 ok(/extratos de novembro/i.test(t),'Financeiro: aviso dos extratos de novembro aparece em dezembro');
 ok(/Faltam 1 de 2/.test(t),'conta só quem comprou em novembro (cancelado e outros meses ficam fora): falta 1 de 2');
 ok(/vence em 3 dias \(07\/12/.test(t),'vencimento = 5º dia útil de dezembro (07/12), 3 dias');
 await p.click('[data-elb=ver]');await p.waitForTimeout(200);t=await p.locator('.elb-ban').innerText();
 ok(/Clínica A · 2 pedidos/.test(t)&&!/Clínica B/.test(t),'"Ver quem falta" lista a Clínica A (2 pedidos) e não a B, que já tem extrato');
 ok(await p.locator('#elb-arq[multiple]').count()===1,'botão de anexar aceita vários PDFs');
 await p.screenshot({path:'tests/saida/lembrete-extratos-fin.png'});
 await p.evaluate(()=>{S.tab.prot='inove';RL.admin=true;INO.sub='conf';render();});await p.waitForTimeout(300);
 ok(await p.locator('.elb-ban').count()===1,'Inove: o aviso aparece também');
 await p.screenshot({path:'tests/saida/lembrete-extratos-inove.png'});
 // usuário comum (RL.admin falso): nada da Inove aparece (nem a conferência nem o aviso dela)
 await p.evaluate(()=>{RL.admin=false;render();});await p.waitForTimeout(200);
 ok(await p.locator('.ino-top').count()===0&&await p.locator('.elb-ban').count()===0,'usuário comum: nada da Inove aparece (sem conferência e sem o aviso dela)');
 await p.evaluate(()=>{RL.admin=true;S.tab.prot='financeiro';render();});await p.click('[data-elb=depois]');await p.waitForTimeout(200);
 ok(await p.locator('.elb-ban').count()===0,'"Lembrar amanhã" esconde por hoje');
 await p.evaluate(()=>{localStorage.clear();FIN.M.push({id:'m2',cliente_id:'cA',ano:2026,mes:11,valor_mes:900,extrato_path:'extratos/2026-11/a.pdf'});render();});await p.waitForTimeout(200);
 ok(await p.locator('.elb-ban').count()===0,'com todos os extratos anexados, o aviso some');
 await p.evaluate(()=>{FIN.M.pop();render();});await p.clock.setFixedTime(new Date('2026-12-09T10:00:00-03:00'));await p.evaluate(()=>render());await p.waitForTimeout(200);
 t=await p.locator('.elb-ban.urge').innerText().catch(()=>'');ok(/venceu há 2 dias/.test(t),'depois do vencimento fica vermelho: "venceu há 2 dias"');
 const dv=await p.evaluate(()=>{FIN.M=[{id:'o1',cliente_id:'cA',ano:2026,mes:10,valor_mes:500,extrato_path:'x'}];FIN.P=[];
   var base={ano:2026,mes:11,nome:'Clínica A',saldoAnt:-500,creditos:0,fim:'2026-11-30',saldoAtual:null};
   var a=extAnalisa({cliId:'cA',d:Object.assign({},base,{debitos:900})});           // nada pago: Inove 1400, aqui 500+900
   var b=extAnalisa({cliId:'cA',d:Object.assign({},base,{debitos:900,saldoAnt:-800})}); // Inove diz 300 a mais
   return [a.st,a.baixa,a.inoveAMenos,b.baixa];});
 ok(dv[0]==='novo'&&dv[1]===0&&dv[2]===0,'mês novo (ainda não lançado) não acusa divergência falsa '+JSON.stringify(dv));
 ok(dv[3]===300,'divergência de verdade continua aparecendo (300)');
 ok(!errs.length,'sem erros de JavaScript '+errs.join(' | '));
 console.log(R.join('\n'));try{srv.close();}catch(e){}await b.close();process.exit(falhas?1:0);})();
