// Laboratório: a Ana lê o extrato do mês, dá baixa nos pedidos que estão nele (data do extrato = dia em que
// ficou pronto), cadastra o que não existe e monta o mapa de prazos. Também: pedidos confirmados pelo cliente.
// Tudo com banco de mentira (nada sai daqui).
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');let falhas=0;const R=[];const ok=(c,t)=>{R.push((c?'ok   ':'FALHOU ')+t);if(!c)falhas++;};
const MIME={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.mp4':'video/mp4','.webm':'video/webm','.woff2':'font/woff2','.webmanifest':'application/manifest+json'};
// texto como o leitor de PDF do sistema monta (mesmo formato do extrato real da Inove; nomes de teste)
const EXTRATO=`Inove 3D Laboratório Extrato Individual
01/07/2026 a 31/07/2026
Cliente: Clínica A [0001] CPF/CNPJ: 00.000.000/0001-00
Data Ficha Histórico Valor Saldo
Saldo Anterior: 0,00
02/07/2026 010001-1 Paciente: SILVIA -250,00 -250,00
1 Coroa Maquiada (ZRO) -250,00
03/07/2026 010002-1 Paciente: PACIENTE EXEMPLO 29 -300,00 -550,00
1 Coroa Maquiada (ZRO) -250,00
1 link Base de Titânio Neodent -50,00
08/07/2026 010003-1 Paciente: DORA -200,00 -750,00
1 Coroa -200,00
10/07/2026 010004-1 Paciente: CARLOS LIMA -500,00 -1.250,00
2 Coroa Maquiada (ZRO) -500,00
15/07/2026 010005-1 Paciente: JOAO NOVO -600,00 -1.850,00
2 Coroa Maquiada (ZRO) -600,00
16/07/2026 010006-1 Paciente: GIL OLIVEIRA -100,00 -1.950,00
1 Provisório -100,00
24/07/2026 Pagamento Efetuado! 500,00 -1.450,00
Pix 24/07/2026 PAGAMENTO EM 07/07 500,00
Saldo Anterior: 0,00
Total de Pagamentos (C): 500,00
Total de Débitos (D): -1.950,00
1/1
24/07/2026 10:46:04`;
(async()=>{let APP='http://localhost:8766/odonto/app/',srv=null;for(var _pt=8766;!srv;_pt++){srv=await new Promise(function(res){var s=http.createServer(function(q,r){var u=decodeURIComponent(q.url.split('?')[0]);if(u.endsWith('/'))u+='index.html';fs.readFile(path.join(__dirname,'..',u),function(e,d){if(e){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':MIME[path.extname(u).toLowerCase()]||'application/octet-stream'});r.end(d);});});s.on('error',function(){res(null);});s.listen(_pt,function(){res(s);});});if(srv)APP='http://localhost:'+_pt+'/odonto/app/';}
process.on('unhandledRejection',e=>{console.error('ERRO: '+((e&&e.stack)||e));try{console.log('--- checks ate aqui ---');console.log(R.join('\n'));}catch(_){}try{srv.close();}catch(_){}process.exit(1);});
const loteBan=()=>p.evaluate(()=>{var bs=[].slice.call(document.querySelectorAll('.pfx-ban')).filter(function(x){return x.querySelector('[data-act=pfxDesfaz]');}),b=bs[0];return {n:!!b,c:bs.length,t:b?(b.innerText||'').replace(/\s+/g,' '):''};});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1366,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto(APP);await p.waitForTimeout(1300);
 // 1. leitura das linhas: extrato real (de um cliente real, julho) e o de teste
 const real=process.argv[2]&&fs.existsSync(process.argv[2])?fs.readFileSync(process.argv[2],'utf8'):null;
 if(real){const L=await p.evaluate(t=>exbLinhasTx(t),real);
   ok(L.length===2&&L[0].paciente==='SILVIA'&&L[0].data==='2026-07-02'&&L[0].valor===260&&L[1].paciente.length>=3&&L[1].itens.length===2&&L[1].itens[1].valor===55,'extrato real: lê as 2 linhas de serviço (data, paciente, itens, valor) e ignora os 3 pagamentos');}
 const LT=await p.evaluate(t=>exbLinhasTx(t),EXTRATO);
 ok(LT.length===6&&LT[4].itens[0].qtd===2&&LT.every(l=>l.paciente),'extrato de teste: 6 serviços, quantidade dos itens, pagamento fora');
 await p.evaluate((LT)=>{window.UPD=[];window.INS=[];
  var ch=function(t){var o={_t:t};['select','eq','order','limit','delete','upsert','neq','gte','lte','is','or','match','range','not'].forEach(function(k){o[k]=function(){return o;};});
    o.update=function(pt){o._p=pt;return o;};o.insert=function(rows){o._ins=rows;INS.push.apply(INS,rows);return o;};
    o.in=function(c,ids){if(o._p)UPD.push({t:t,p:o._p,ids:ids});return o;};o.single=function(){return Promise.resolve({data:t==='odo_empresas'?Object.assign({},EMP.row,{dados:o._p&&o._p.dados}):null});};o.maybeSingle=o.single;
    o.then=function(f,r){var d=o._ins?o._ins.map(function(x,i){return Object.assign({id:'novo'+i},x);}):[];if(o._p&&t==='odo_pedidos'&&!UPD.some(function(u){return u.p===o._p;}))UPD.push({t:t,p:o._p,ids:null});return Promise.resolve({data:d}).then(f,r);};return o;};
  window.SB={from:function(t){return ch(t);},rpc:function(){return ch('rpc');},storage:{from:function(){return {createSignedUrl:function(){return Promise.resolve({data:null,error:{message:'teste'}});}};}},channel:function(){return {on:function(){return this;},subscribe:function(){return this;}};}};
  RL.user={id:'u-lab'};RL.perfil={nome:'Lab',prof:'Protético'};RL.admin=true;S.role='prot';S.cad=Object.assign(S.cad||{},{nome:'Lab',ok:true});document.body.classList.add('rl-in');pedAtivo=function(){return true;};
  EMP.row={id:'emp1',dados:{}};EMP.cli=[{id:'cA',nome:'Clínica A',reg:1},{id:'cB',nome:'Clínica B',reg:2}];
  var P=function(id,n,cli,pac,st,criado,x){return Object.assign({id:id,numero:n,cliente_id:cli,paciente:pac,trabalho:'Coroa zircônia',status:st,arquivado:false,apagado:false,criado_em:criado,tipo:'cad'},x||{});};
  PED.L=[P('p1',1,'cA','Silvia Souza','producao','2026-06-29T10:00:00-03:00'),
         P('p2',2,'cA','Paciente Exemplo 29','finalizado','2026-06-22T10:00:00-03:00'),
         P('p3',3,'cA','Carlos Lima','producao','2026-07-01T15:00:00-03:00',{envio_id:'e1'}),P('p4',4,'cA','Carlos Lima','desenho','2026-07-01T15:00:00-03:00',{envio_id:'e1',trabalho:'Coroa e.max'}),
         P('p5',5,'cA','Dora','entregue','2026-07-01T09:00:00-03:00',{arquivado:true}),
         P('p6',6,'cA','Eva Aberta','producao','2026-07-20T10:00:00-03:00'),
         P('p7',7,'cB','Silvia','producao','2026-06-29T10:00:00-03:00'),
         P('p9',9,'cA','Gil Santos','producao','2026-07-10T10:00:00-03:00'),
         P('p10',10,'cA','Hugo Agosto','producao','2026-08-03T10:00:00-03:00'),
         P('p11',11,'cB','Hugo Recebido','entregue','2026-11-01T12:00:00Z',{arquivado:true,recebido_em:new Date(Date.now()-3600e3).toISOString(),recebido_antes:'finalizado'})];
  PED.cad=[];PED.carregado=true;PED.erro='';
  FIN.M=[{id:'m1',cliente_id:'cA',ano:2026,mes:7,valor_mes:1950,valor_componente:0,extrato_path:null},{id:'m2',cliente_id:'cB',ano:2026,mes:7,valor_mes:500,valor_componente:0,extrato_path:null}];
  FIN.P=[];FIN.C=[];FIN.cfg={comissao_pct:10};FIN.ano=2026;FIN.mes=7;FIN.carregado=true;FIN.erro='';
  EXB.cache['cA|2026-7']=LT;S.tab.prot='financeiro';render();},LT);
 await p.waitForTimeout(300);
 ok(!(await p.$('#exb-ov')),'sem extrato anexado, nada é oferecido');
 // sem lote: o topo de Pedidos fica limpo (nada de banner)
 await p.evaluate(()=>{S.tab.prot='producao';render();});await p.waitForTimeout(200);
 ok(!(await loteBan()).n,'sem lote: topo de Pedidos sem banner (exatamente como estava)');
 await p.evaluate(()=>{S.tab.prot='financeiro';render();});
 // 2. anexa o extrato de julho da Clínica A
 await p.evaluate(()=>{finAtual(Object.assign({},FIN.M[0],{extrato_path:'u-lab/extratos/2026-07/x.pdf'}));render();});await p.waitForTimeout(1500);
 ok(!!(await p.$('#exb-ov')),'anexou o extrato → abre a conferência sozinha');
 const sec=await p.$$eval('#exb-ov .exb-sec',x=>x.map(s=>({t:s.querySelector('h4').innerText,n:[...s.querySelectorAll('.pfx-i')].map(i=>i.innerText.replace(/\s+/g,' ')),c:[...s.querySelectorAll('input')].map(i=>i.checked)})));
 const [sb,sn,sf]=sec;
 ok(sec.length===3,'3 grupos: abertos no extrato, não cadastrados, abertos fora do extrato');
 ok(sb.n.length===4&&/Silvia Souza/.test(sb.n[0])&&/Paciente Exemplo 29/.test(sb.n[1])&&/Carlos Lima/.test(sb.n[2])&&/Gil Santos/.test(sb.n[3]),'acha cada paciente nos pedidos da Clínica A (SILVIA → Silvia Souza; CARLOS LIMA → envio com 2 itens)');
 ok(/#3 \+1/.test(sb.n[2]),'os 2 itens do mesmo envio da clínica entram juntos');
 ok(/4 dias úteis/.test(sb.n[0])&&/Antes do prazo/.test(sb.n[0]),'Silvia: entrou 29/06 10h, pronto 02/07 → 4 dias úteis → antes do prazo');
 ok(/10 dias úteis/.test(sb.n[1])&&/Atrasado 3 dias/.test(sb.n[1]),'Paciente Exemplo 29: entrou 22/06, pronto 03/07 → 10 dias úteis → atrasado 3');
 ok(/7 dias úteis/.test(sb.n[2])&&/No prazo/.test(sb.n[2]),'Carlos: entrou 01/07 às 15h (conta a partir de 02/07), pronto 10/07 → 7 dias úteis → no prazo');
 ok(/nome parecido/.test(sb.n[3])&&sb.c.join()==='true,true,true,false','nome só parecido (GIL OLIVEIRA × Gil Santos) vem desmarcado, com aviso');
 ok(sn.n.length===1&&/JOAO NOVO/.test(sn.n[0])&&/R\$\s?600,00/.test(sn.n[0])&&sn.c[0],'paciente que não está no sistema: a Ana oferece cadastrar com o preço do extrato');
 ok(sf.n.length===1&&/Eva Aberta/.test(sf.n[0])&&!sf.c[0],'aberto que não está no extrato vem desmarcado (Hugo, de agosto, nem aparece)');
 ok(!sec.some(s=>s.n.some(t=>/#7/.test(t))),'pedido da Clínica B com o mesmo nome (Silvia) não entra');
 ok(/1 linha já tinha baixa/.test(await p.$eval('#exb-ov',x=>x.innerText)),'Dora já tinha baixa: só guarda a data de pronto');
 const bt=await p.$eval('#exb-ov [data-exb=vai]',x=>x.innerText);ok(bt==='Confirmar 4 baixas e 1 cadastro','botão: '+bt);
 await p.screenshot({path:'tests/saida/lab-baixa-extrato.png'});
 await p.click('#exb-ov [data-exb=vai]');await p.waitForTimeout(700);
 const u=await p.evaluate(()=>UPD.filter(x=>x.t==='odo_pedidos').map(x=>({ids:x.ids.join(','),p:x.p})));
 const de=id=>u.filter(x=>x.ids.split(',').includes(id)).map(x=>x.p);
 ok(de('p1').length===1&&de('p1')[0].status==='entregue'&&de('p1')[0].arquivado&&de('p1')[0].finalizado_em==='2026-07-02T12:00:00-03:00','Silvia: baixa com a data de pronto do extrato (02/07)');
 ok(de('p3').length===1&&de('p4').length===1&&de('p3')[0].finalizado_em.startsWith('2026-07-10'),'Carlos (2 itens): baixa com 10/07');
 ok(de('p5').length===1&&de('p5')[0].finalizado_em.startsWith('2026-07-08')&&!('status' in de('p5')[0]),'Dora: só ganhou a data de pronto (08/07)');
 ok(!de('p6').length&&!de('p9').length&&!de('p7').length&&!de('p10').length,'desmarcados, outra clínica e agosto: não mexe');
 const ins=await p.evaluate(()=>INS);
 ok(ins.length===1&&ins[0].paciente==='JOAO NOVO'&&ins[0].valor===600&&ins[0].qtd===2&&ins[0].cliente_id==='cA'&&ins[0].origem==='extrato'&&ins[0].status==='entregue'&&ins[0].arquivado&&/ficha 010005-1/.test(ins[0].obs)&&ins[0].numero===12,'JOAO NOVO cadastrado: Clínica A, 2 coroas, R$ 600, nº 12, entregue, marcado como vindo do extrato');
 ok((await p.evaluate(()=>{var l=(EMP.row.dados||{}).lotes||[];return l.length===1&&l[0].criados.length===1&&Object.keys(l[0].antes).some(k=>k.split('|').length===4);})),'fica registrado para desfazer (inclusive data de pronto e o cadastro)');
 // banner do lote no topo de Pedidos: o lote veio do extrato da Inove, então só admin vê
 await p.evaluate(()=>{S.tab.prot='producao';render();});await p.waitForTimeout(200);
 const bEx=await loteBan();
  ok(bEx.n&&bEx.c===1&&/pelo extrato de /.test(bEx.t),'admin: banner do último lote (do extrato) aparece UMA vez só no topo de Pedidos, com o botão Desfazer → '+bEx.t);
 await p.evaluate(()=>{RL.admin=false;render();});await p.waitForTimeout(200);
 ok(!(await loteBan()).n,'usuário comum: lote vindo do extrato da Inove NÃO mostra o banner');
 await p.evaluate(()=>{RL.admin=true;render();});
 // 3. ler o mesmo extrato de novo não duplica
 await p.evaluate(()=>{EXB.visto=null;});const R2=await p.evaluate(()=>{var R=exbCasa(FIN.M[0],EXB.cache['cA|2026-7']);return {b:R.baixa.length,n:R.novo.length,ja:R.ja.length};});
 ok(R2.n===0&&R2.ja===5&&R2.b===1,'ler o mesmo extrato de novo: ninguém é cadastrado duas vezes (só sobra o nome parecido)');
  // 4. mapa de prazos (hoje abre por Configurações → Operação → "Mapa de prazos", que faz PZM.on=true e vai para Produção)
  await p.evaluate(()=>{S.tab.prot='producao';PZM.on=true;PZM.envCarregado=false;PZM.per='tudo';render();});await p.waitForTimeout(300);
 const k=await p.$$eval('.pzm-k .pdb-kc b',x=>x.map(y=>y.innerText));
 ok(k[0]==='1'&&k[1]==='3'&&k[2]==='1','mapa: 1 antes (Silvia), 3 no prazo (Carlos ×2, Dora), 1 atrasado (Paciente Exemplo 29) → '+k.join(' / '));
 const tx=await p.$eval('.dmain, main, body',x=>x.innerText);
 ok(!/JOAO NOVO/.test(tx),'cadastrado pelo extrato não entra no mapa (não se sabe o dia em que entrou)');
 ok(/Paciente Exemplo 29[\s\S]*3 dias/.test(tx),'lista de atrasados mostra a Beatriz com 3 dias');
 await p.screenshot({path:'tests/saida/lab-mapa-prazos.png',fullPage:true});
 await p.click('[data-pzm=sai]');await p.waitForTimeout(200);
 // 5. desfazer
 p.once('dialog',d=>d.accept());await p.click('[data-act=pfxDesfaz]');await p.waitForTimeout(600);
 ok((await p.evaluate(()=>{var g=function(i){return PED.L.filter(function(x){return x.id===i;})[0];};return g('p1').status==='producao'&&!g('p1').arquivado&&!g('p1').finalizado_em&&g('p2').status==='finalizado'&&!g('p5').finalizado_em&&!PED.L.some(function(x){return x.paciente==='JOAO NOVO';});})),'desfazer volta tudo como era e apaga o cadastrado pela Ana');
 ok(!(await loteBan()).n,'desfeito o lote do extrato: banner some');
 // 5b. Fechar antigos: o lote desse fluxo aparece para admin E para comum, e o Desfazer volta tudo
 await p.evaluate(()=>ACT.pfxAbre());await p.waitForTimeout(300);
 await p.evaluate(()=>{var s=document.getElementById('pfx-st');s.value='finalizado';s.dispatchEvent(new Event('change'));var a=document.getElementById('pfx-ate');if(a){PFX.ate=a.value;}});
 await p.waitForTimeout(300);
 const vai=await p.evaluate(()=>{var b=document.querySelector('[data-act=pfxVai]');return b&&!b.disabled;});
 ok(vai,'Fechar antigos: há pedidos "Pronto" para fechar');
 p.once('dialog',d=>d.accept());await p.evaluate(()=>{var b=document.querySelector('[data-act=pfxVai]');b.click();});await p.waitForTimeout(700);
 const bFx=await loteBan();
  ok(bFx.n&&bFx.c===1&&/arquivados|marcados como entregues|cancelados/.test(bFx.t),'admin: banner do lote de Fechar antigos aparece UMA vez só → '+bFx.t);
 await p.evaluate(()=>{RL.admin=false;render();});await p.waitForTimeout(200);
 ok(!!(await p.$('.pfx-ban')),'usuário comum: lote de Fechar antigos continua com banner (não é do extrato)');
 await p.evaluate(()=>{RL.admin=true;});
 p.once('dialog',d=>d.accept());await p.evaluate(()=>{var b=document.querySelector('[data-act=pfxDesfaz]');b.click();});await p.waitForTimeout(600);
 const voltou=await p.evaluate(()=>{var g=function(i){return PED.L.filter(function(x){return x.id===i;})[0];};var f=PED.L.filter(function(x){return x.status==='finalizado';}).length;var els=[].slice.call(document.querySelectorAll('.pfx-ban'));return !els.some(function(x){return x.querySelector('[data-act=pfxDesfaz]');})&&f>=1;});
 ok(voltou,'Fechar antigos → Desfazer: banner some e os pedidos voltam como estavam');
 // 6. extrato que não dá para ler: cai na lista simples dos abertos
 await p.evaluate(()=>{S.tab.prot='financeiro';render();finAtual(Object.assign({},FIN.M[1],{extrato_path:'u-lab/extratos/2026-07/y.pdf'}));render();});await p.waitForTimeout(1800);
 ok(/Não consegui ler as linhas/.test(await p.$eval('#exb-ov',x=>x.innerText).catch(()=>''))&&(await p.$$eval('#exb-ov .pfx-i b',x=>x.map(y=>y.textContent).join('|')))==='Silvia','extrato sem leitura (Clínica B): mostra só os abertos da Clínica B');
 await p.click('#exb-ov [data-exb=fecha]');await p.waitForTimeout(400);
 // 6b. (removido) a fila "conferir todos os extratos" saiu da tela de Pedidos em 3da4e25 junto com o
 // banner exbTodosBanner — hoje o botão [data-exb=todos] é inalcançável em todas as telas; aguardando decisão
 // 7. pedidos confirmados pelo cliente
 await p.evaluate(()=>{S.tab.prot='producao';render();});await p.waitForTimeout(300);
 let bn=await p.$eval('.rcb-ban',x=>x.innerText).catch(()=>'');
 ok(/1 pedido/.test(bn)&&/recebido pelo cliente/.test(bn),'tela de Pedidos avisa que 1 pedido foi confirmado pelo cliente');
 await p.click('[data-act=rcbAbre]');await p.waitForTimeout(200);ok(/Hugo Recebido/.test(await p.$eval('.rcb-ban',x=>x.innerText)),'mostra qual pedido');
 p.once('dialog',d=>d.accept());await p.click('[data-act=rcbVolta]');await p.waitForTimeout(400);
 ok((await p.evaluate(()=>{var x=PED.L.filter(y=>y.id==='p11')[0];return x.status==='finalizado'&&!x.arquivado&&!x.recebido_em;})),'"voltar ao quadro" devolve o pedido como estava antes (Pronto)');
  // 8. baixa automatica ao anexar o extrato (exbAutoBaixa) - as regras do dono
  var mk=function(id,n,pac,st,cri,x){return Object.assign({id:id,numero:n,cliente_id:'cA',paciente:pac,trabalho:'Coroa de zirconia',status:st,arquivado:false,apagado:false,criado_em:cri,tipo:'cad'},x||{});};
  var LIN=function(d,f,pac,val,itens){return {data:d,ficha:f,paciente:pac,hist:'Paciente: '+pac,valor:val,itens:itens||[{qtd:1,desc:'Coroa',valor:val}]};};
  const auto=async(setup)=>await p.evaluate((setup)=>{
    PED.L=setup.peds;PED.carregado=true;PED.erro='';PED.ed=null;PED.vcad=null;
    FIN.M=[{id:'m9',cliente_id:'cA',ano:2026,mes:9,valor_mes:0,valor_componente:0,extrato_path:null}];
    FIN.carregado=true;FIN.erro='';
    EMP.row={id:'emp1',dados:setup.dados||{}};EMP.cli=[{id:'cA',nome:'Clinica A',reg:1}];
    S.tab.prot='producao';PZM.on=false;PFX.on=false;window.UPD=[];
    return exbAutoBaixa({cliente_id:'cA',ano:2026,mes:9},setup.linhas).then(function(n){return {n:n,upd:UPD.filter(function(x){return x.t==='odo_pedidos'}),usadas:((EMP.row.dados||{}).exbUsadas||{})['cA|2026-09']||[]};});
  },setup);
  /* uma linha do extrato finaliza no maximo 1 pedido: 2 itens do mesmo envio ficam para conferir */
  let r=await auto({peds:[mk('pa',1,'Carlos Lima','producao','2026-09-01T10:00:00-03:00',{envio_id:'e1'}),mk('pb',2,'Carlos Lima','producao','2026-09-01T10:00:00-03:00',{envio_id:'e1',trabalho:'Coroa e.max'})],
    linhas:[LIN('2026-09-10','0110-1','Carlos Lima',500,[{qtd:2,desc:'Coroa',valor:500}])]});
  ok(r.n===0&&r.upd.length===0,'auto: 1 linha que casa com 2 pedidos -> ninguem e baixado (vao para conferir)');
  /* mesmo paciente com 2 abertos: so baixa quando a ficha (ou o valor) aponta um unico */
  r=await auto({peds:[mk('pc',3,'Paciente Exemplo 9','producao','2026-09-02T10:00:00-03:00',{obs:'Cadastrado pela Ana pelo extrato de setembro/2026 · ficha 0111-1'}),mk('pd',4,'Paciente Exemplo 9','producao','2026-09-12T10:00:00-03:00')],
    linhas:[LIN('2026-09-20','0111-1','Paciente Exemplo 9',260)]});
  ok(r.n===1&&r.upd.length===1&&r.upd[0].ids.join(',')==='pc'&&r.upd[0].p.status==='entregue'&&r.upd[0].p.finalizado_em==='2026-09-20T12:00:00-03:00','auto: 2 abertos do mesmo paciente, a ficha aponta um -> baixa so ele, com a data do extrato');
  r=await auto({peds:[mk('pe',5,'Bia Rocha','producao','2026-09-03T10:00:00-03:00',{valor:260}),mk('pf',6,'Bia Rocha','producao','2026-09-08T10:00:00-03:00',{valor:300})],
    linhas:[LIN('2026-09-15','0112-1','Bia Rocha',260)]});
  ok(r.n===1&&r.upd[0].ids.join(',')==='pe','auto: 2 abertos do mesmo paciente, o valor do extrato aponta um -> baixa so ele');
  r=await auto({peds:[mk('pg',7,'Ciro Nunes','producao','2026-09-03T10:00:00-03:00',{valor:260}),mk('ph',8,'Ciro Nunes','producao','2026-09-08T10:00:00-03:00',{valor:260})],
    linhas:[LIN('2026-09-15','0113-1','Ciro Nunes',260)]});
  ok(r.n===0&&r.upd.length===0,'auto: 2 abertos do mesmo paciente e nada aponta um -> ninguem e baixado');
  /* pedido marcado como repeticao nunca entra na baixa automatica */
  r=await auto({peds:[mk('pi',9,'Duda Mel','producao','2026-09-03T10:00:00-03:00',{obs:'Repeticao do #123'}),mk('pj',10,'Eva Luz','producao','2026-09-03T10:00:00-03:00')],
    linhas:[LIN('2026-09-15','0114-1','Duda Mel',260),LIN('2026-09-15','0115-1','Eva Luz',260)]});
  ok(r.n===1&&r.upd[0].ids.join(',')==='pj','auto: pedido marcado como repeticao fica aberto; o outro paciente e baixado');
  /* reanexar o PDF: a mesma linha do extrato nao e usada de novo */
  r=await auto({peds:[mk('pk',11,'Fabi Sou','producao','2026-09-03T10:00:00-03:00')],
    linhas:[LIN('2026-09-15','0116-1','Fabi Sou',260)],dados:{exbUsadas:{'cA|2026-09':['0116-1']}}});
  ok(r.n===0&&r.upd.length===0,'auto: linha ja usada (PDF reanexado) -> nao baixa de novo');
  /* pedido criado DEPOIS da data do extrato nunca e baixado por ela */
  r=await auto({peds:[mk('pl',12,'Guga Reis','producao','2026-09-18T10:00:00-03:00')],
    linhas:[LIN('2026-09-15','0117-1','Guga Reis',260)]});
  ok(r.n===0&&r.upd.length===0,'auto: pedido criado depois da data do extrato fica para conferir');
 // celular
  await p.setViewportSize({width:390,height:844});
  // ao encolher, o app às vezes recarrega a página (quadro 3D só no desktop); se rolar, reaplica o estado
  for(let i=0;i<3;i++){ try{ await p.waitForLoadState('load',{timeout:2500}); }catch(e){} await p.waitForTimeout(500);
    try{ await p.evaluate(()=>{RL.user={id:'u-lab'};RL.perfil={nome:'Lab',prof:'Protético'};RL.admin=true;S.role='prot';document.body.classList.add('rl-in');pedAtivo=function(){return true;};S.tab.prot='producao';PZM.on=true;render();}); break; }catch(e){ if(i===2)throw e; } }
  await p.waitForTimeout(300);
  ok((await p.evaluate(()=>document.documentElement.scrollWidth<=391)),'mapa no celular sem rolagem para o lado');
 await p.screenshot({path:'tests/saida/lab-mapa-prazos-cel.png',fullPage:true});
 ok(errs.length===0,'nenhum erro de JavaScript'+(errs.length?' → '+errs.join(' ; '):''));
  console.log(R.join('\n'));console.log(falhas?('\n'+falhas+' FALHA(S)'):'\nTUDO PASSOU ('+R.length+' conferências)');try{srv.close();}catch(e){}await b.close();process.exit(falhas?1:0);})();
