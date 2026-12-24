const {chromium,devices}=require('playwright');const fs=require('fs');
fs.mkdirSync('tests/saida',{recursive:true});
const URL='http://localhost:8765/odonto/app/';
const K={U:'10000000-0000-0000-0000-000000000004',me:'auxiliar@exemplo.com',cli:'30000000-0000-0000-0000-00000000000c',lab:'20000000-0000-0000-0000-000000000001'};
function montarMock(k){var U=k.U,ME=k.me,CLI=k.cli,LAB=k.lab,ISO=new Date().toISOString();
 var vinc={id:'vinc-aceito',status:'pendente',papel:'dono',cliente_id:CLI,lab_id:LAB,lab:'Ideali Lab',lab_nome:'Ideali Lab',empresa:'Clínica Exemplo C',email_convite:ME,criado_em:ISO};
 var peds=[],PAC=['Paciente Exemplo 52','João Pires','Ana Lima','Carlos Prado'],TR=['Coroa zircônia','Protocolo zircônia','Coroa E-max','Faceta'],ET=['Desenho CAD','Em produção','Pronto','Entregue'];
 for(var i=0;i<79;i++){peds.push({id:'ped'+i,lab_id:LAB,lab_nome:'Ideali Lab',numero:i+1,paciente:PAC[i%4],trabalho:TR[i%4],material:i%2?'Zircônia':'E-max',dentes:[16],cor:'A2',urgente:i%17===0,etapa:ET[i%4],falta_info:null,parado:false,aberto:false,prazo_min:3,prazo_max:6,faixa:null,criado_em:new Date(Date.now()-(79-i)*864e5).toISOString(),entregue_em:null,finalizado_em:null,atualizado_em:ISO,valor:350,qtd:1,status:'aceito',enviado_inove:false});}
 peds[78]._uni=true;peds[78].prazo_min='';peds[78].prazo_max='invalid';peds[78].faixa=[3,6];
 var tabelas={odo_perfis:[{user_id:U,nome:'Auxiliar Exemplo',prof:'Corporativo',cargo:'Auxiliar administrativo',whats:'11999990000',cidade:'',uf:'',ok:true,criado_em:ISO}],perfis:[{user_id:U,nome:'Auxiliar Exemplo',telefone:'11999990000'}]};
 window.__rpcChamadas=[];
 function Q(t){this.t=t;this.f=[];this.op=null;this._um=false;}
 ['select','eq','in','order','limit','range','neq','gte','lte','is','or','match','contains','not','ilike','filter'].forEach(function(m){Q.prototype[m]=function(){if(m==='select'&&!this.op)this.op='select';return this;};});
 Q.prototype.maybeSingle=function(){this._um=true;return this;};Q.prototype.single=Q.prototype.maybeSingle;
 Q.prototype.insert=function(r){this.op='insert';this.row=r;return this;};
 Q.prototype.update=function(r){this.op='update';this.row=r;return this;};
 Q.prototype.upsert=function(r){this.op='upsert';this.row=r;return this;};
 Q.prototype.delete=function(){this.op='delete';return this;};
 Q.prototype.then=function(ok,ko){var me=this;return Promise.resolve().then(function(){
   var rows=tabelas[me.t]||[];
   if(me.op==='insert'){var nr=Object.assign({id:'n'+Math.random().toString(36).slice(2)},me.row);rows.push(nr);return{data:me._um?nr:[nr],error:null};}
   if(me.op==='upsert'||me.op==='update'||me.op==='delete')return{data:me._um?null:[],error:null};
   var sel=rows.filter(function(r){return me.f.every(function(f){return r[f[0]]===f[1];});});
   return{data:me._um?(sel[0]||null):JSON.parse(JSON.stringify(sel)),error:null};
 }).then(ok,ko);};
 var sess={user:{id:U,email:ME}},cbs=[];
 var client={
  from:function(t){return new Q(t);},
  rpc:function(n,a){window.__rpcChamadas.push({nome:n,params:a});
   if(n==='sou_admin')return Promise.resolve({data:false,error:null});
   if(n==='odo_conta_reivindica_convites')return Promise.resolve({data:true,error:null});
   if(n==='odo_atribui_minhas')return Promise.resolve({data:[vinc],error:null});
   if(n==='odo_atribui_responde'){vinc.status=(a&&a.p_ok)?'aceito':'recusado';vinc.respondido_em=ISO;return Promise.resolve({data:true,error:null});}
   if(n==='odo_atribui_do_lab')return Promise.resolve({data:[],error:null});
   if(n==='odo_clinica_pedidos')return Promise.resolve({data:{envios:[],pedidos:peds,meses:[],dono:true},error:null});
   if(n==='odo_lab_atribui_conta')return Promise.resolve({data:true,error:null});
   if(n==='odo_rede_empresas')return Promise.resolve({data:[],error:null});
   return Promise.resolve({data:null,error:null});},
  auth:{
   onAuthStateChange:function(cb){cbs.push(cb);setTimeout(function(){cb('INITIAL_SESSION',sess);},0);return{data:{subscription:{unsubscribe:function(){}}}};},
   getSession:function(){return Promise.resolve({data:{session:sess}});},
   signInWithPassword:function(c){if(c&&c.password==='senha-certa'){cbs.forEach(function(cb){try{cb('SIGNED_IN',sess);}catch(e){}});return Promise.resolve({data:{session:sess,user:{id:U,email:ME}},error:null});}return Promise.resolve({data:{},error:{message:'senha incorreta'}});},
   reauthenticate:function(){return Promise.resolve({data:{},error:null});},
   updateUser:function(o){if(o&&o.nonce==='123456')return Promise.resolve({data:{},error:null});return Promise.resolve({data:{},error:{message:'nonce invalid'}});},
   getUser:function(){return Promise.resolve({data:{user:{id:U,email:ME}}});},
   signUp:function(){return Promise.resolve({data:{session:null,user:{id:U}},error:null});},
   signOut:function(){return Promise.resolve({error:null});},
   resetPasswordForEmail:function(){return Promise.resolve({data:{},error:null});},
   mfa:{listFactors:function(){return Promise.resolve({data:{all:[],totp:[]},error:null});},getAuthenticatorAssuranceLevel:function(){return Promise.resolve({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null});}}
  },
  storage:{from:function(){return{upload:function(){return Promise.resolve({data:{path:'x'},error:null});},createSignedUrl:function(){return Promise.resolve({data:{signedUrl:''},error:null});},createSignedUrls:function(ps){return Promise.resolve({data:(ps||[]).map(function(p){return{path:p,signedUrl:''};}),error:null});},remove:function(){return Promise.resolve({data:[],error:null});}};}},
  functions:{invoke:function(n){if(n==='clima')return Promise.resolve({data:{temp:25,simbolo:'clear_day',min:20,max:29,atualizado:ISO,fonte:'MET Norway'},error:null});return Promise.resolve({data:null,error:null});}},
  channel:function(){return{on:function(){return this;},subscribe:function(){return this;}};},
  removeChannel:function(){}
 };
 window.supabase={createClient:function(){return client;}};
}
(async()=>{const b=await chromium.launch();
 function falha(m){console.log('FALHOU: '+m);try{b.close();}catch(e){}process.exit(1);}
 try{
  const CEL=Object.assign({},devices['Pixel 7'],{viewport:{width:390,height:844}});
  async function entrar(p,nm){
   await p.goto(URL);await p.waitForTimeout(1000);
   await p.waitForFunction("window.RL&&RL.user&&RL.perfil&&RL.perfil.prof==='Corporativo'&&RL.perfil.cargo==='Auxiliar administrativo'&&RL.user.email==='auxiliar@exemplo.com'&&window.ATRIB_M&&ATRIB_M.convites.length===1&&ATRIB_M.convites[0].status==='pendente'&&document.getElementById('atribui-minhas')",null,{timeout:12000}).catch(function(){falha(nm+': convite pendente da Clínica Exemplo C não apareceu no banner');});
   var pre=await p.evaluate(()=>({role:S.role,btn:!!document.querySelector('#atribui-minhas [data-act=atribuiMResponde][data-ok="1"]'),btxt:(document.getElementById('atribui-minhas')||{}).textContent||'',nRes:window.__rpcChamadas.filter(function(x){return x.nome==='odo_atribui_responde';}).length}));
   if(pre.role!=='corp')falha(nm+': antes do aceite o painel deveria ser o corporativo (veio '+pre.role+')');
   if(!pre.btn)falha(nm+': botão Aceitar não apareceu no banner');
   if(pre.btxt.indexOf('Clínica Exemplo C')<0||pre.btxt.indexOf('Dono')<0)falha(nm+': banner sem a empresa/papel certos: "'+pre.btxt+'"');
   if(pre.nRes)falha(nm+': odo_atribui_responde chamado antes do clique no Aceitar');
   await p.click('#atribui-minhas [data-act=atribuiMResponde][data-ok="1"]');
   await p.waitForFunction("window.S&&S.role==='dent'&&window.ATRIB_M&&ATRIB_M.convites[0].status==='aceito'&&window.PDG&&PDG.L.length===79",null,{timeout:12000}).catch(function(){falha(nm+': o aceite não levou ao painel da clínica com os 79 pedidos');});
   await p.waitForTimeout(1200);
  }
  async function posAceite(p,nm,comHero){
   var st=await p.evaluate(()=>({status:ATRIB_M.convites[0].status,role:S.role,prof:RL.perfil.prof,cargo:RL.perfil.cargo,emp:(atribuiAtiva()||{}).empresa,nPed:PDG.L.length,banner:!!document.getElementById('atribui-minhas'),hero:(document.querySelector('.ini-topo h2')||{}).textContent||'',papel:(document.querySelector('.appbar .ab-papel')||{}).textContent||'',abas:[].map.call(document.querySelectorAll('.dabas button'),function(x){return x.getAttribute('data-v');})}));
   if(st.status!=='aceito')falha(nm+': vínculo não ficou aceito');
   if(st.banner)falha(nm+': o banner ainda aparece depois do aceite');
   if(st.role!=='dent')falha(nm+': S.role="'+st.role+'" (esperado dent)');
   if(st.prof!=='Corporativo')falha(nm+': RL.perfil.prof="'+st.prof+'" (esperado Corporativo)');
   if(st.cargo!=='Auxiliar administrativo')falha(nm+': RL.perfil.cargo="'+st.cargo+'" (esperado Auxiliar administrativo)');
   if(st.emp!=='Clínica Exemplo C')falha(nm+': atribuiAtiva().empresa="'+st.emp+'" (esperado Clínica Exemplo C)');
   if(st.nPed!==79)falha(nm+': PDG.L.length='+st.nPed+' (esperado 79)');
   if(comHero&&(!/^(Bom dia|Boa tarde|Boa noite), /.test(st.hero)||/Responsável/.test(st.hero)||st.papel!=='Clínica Exemplo C'))falha(nm+': saudação simples e empresa ao lado do logo (veio "'+st.hero+'" / "'+st.papel+'")');
   if(st.abas.indexOf('pedidos')<0)falha(nm+': a aba de Pedidos da clínica não apareceu no painel');
   if(st.abas.indexOf('contas')>=0||st.abas.indexOf('relatorios')>=0)falha(nm+': o painel ainda mostra as abas do administrativo (contas/relatórios)');
   return st;
  }
  async function semLixo(p,nm){var t=await p.evaluate(()=>document.body.innerText||'');var m=t.match(/NaN|aNh|aNmin|aN\/aN/);if(m)falha(nm+': apareceu "'+m[0]+'" no texto visível');}
  async function checaSeloPc(p,nm){var s=await p.evaluate(()=>(document.querySelector('.ab-papel')||{}).textContent||'');
   if(s.indexOf('Clínica Exemplo C')<0)falha(nm+': selo do topo sem "Clínica Exemplo C" (veio "'+s+'")');
   if(s.indexOf('Dentista')>=0)falha(nm+': selo do topo mostrou "Dentista"');}
  async function checaSeloCel(p,nm){await p.evaluate(()=>{S.cm=true;cmDesenha();});
   var s=await p.evaluate(()=>(document.querySelector('#cmenu .cm-eu')||{}).textContent||'');
   if(s.indexOf('Clínica Exemplo C')<0)falha(nm+': menu do celular sem "Clínica Exemplo C" (veio "'+s+'")');
   if(s.indexOf('Dentista')>=0)falha(nm+': menu do celular mostrou "Dentista"');
   await p.evaluate(()=>{S.cm=false;cmDesenha();});}
  async function abaPedidos(p,nm){
   await p.waitForFunction("document.querySelector('.lsub')&&document.querySelector('#plx-corpo')&&document.querySelector('#plx-corpo').innerHTML.length>200",null,{timeout:8000}).catch(function(){falha(nm+': a aba de Pedidos da clínica não carregou');});
   var fin=await p.evaluate(()=>({lsub:[].map.call(document.querySelectorAll('.lsub button'),function(x){return x.getAttribute('data-v');}),txt:(document.querySelector('.lsub [data-v=fin]')||{}).textContent||''}));
   if(fin.lsub.indexOf('fin')<0||fin.txt.indexOf('Financeiro')<0)falha(nm+': a aba Financeiro não apareceu dentro de Pedidos');
  }
  /* ----- PC (1366x850) ----- */
  var c=await b.newContext({viewport:{width:1366,height:850}});
  await c.route(/supabase-js|fonts\.googleapis|fonts\.gstatic|open-meteo|ipapi|ipwho/,r=>r.abort());await c.addInitScript(montarMock,K);
  var p=await c.newPage();var errs=[];p.on('pageerror',e=>errs.push(e.message));
  await entrar(p,'pc');
  await posAceite(p,'pc',true);
  await semLixo(p,'pc');
  await checaSeloPc(p,'pc');
  if(errs.length)falha('pc erros JS ao aceitar o convite: '+errs.join(' ; '));
  await p.click('.dabas [data-act=dTab][data-v=pedidos]');
  await abaPedidos(p,'pc');
  await semLixo(p,'pc pedidos');
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(400);
  await p.screenshot({path:'tests/saida/atribui-upgrade-corp-pedidos-pc.png'});
  await p.click('.lsub [data-v=fin]');await p.waitForTimeout(900);
  var finOn=await p.evaluate(()=>({sel:(document.querySelector('.lsub [data-v=fin]')||{}).getAttribute?document.querySelector('.lsub [data-v=fin]').getAttribute('aria-selected'):'',corpo:(document.querySelector('.dcont')||{}).textContent||''}));
  if(finOn.sel!=='true')falha('pc: o Financeiro não ficou selecionado');
  if(!finOn.corpo||finOn.corpo.length<80)falha('pc: a tela do Financeiro veio vazia');
  await semLixo(p,'pc financeiro');
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(400);
  await p.screenshot({path:'tests/saida/atribui-upgrade-corp-financeiro-pc.png'});
  if(errs.length)falha('pc erros JS nas abas: '+errs.join(' ; '));
  const nRpc=()=>p.evaluate(()=>window.__rpcChamadas.filter(function(x){return x.nome==='odo_lab_atribui_conta';}).length);
  const errTxt=()=>p.evaluate(()=>{var e=document.querySelector('#atribui-ov .err');return e?e.textContent:'';});
  await p.evaluate(()=>{EMP.cli=[{id:'30000000-0000-0000-0000-00000000000c',nome:'Clínica Exemplo C',ativo:true}];ACT.atribuiAbre('30000000-0000-0000-0000-00000000000c');});
  await p.waitForTimeout(500);
  if(!(await p.$('#atribui-ov')))falha('pc: modal de atribuir conta não abriu');
  await p.fill('#atrib-email','  AUXILIAR@Exemplo.com  ');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(300);
  let e1=await errTxt();if(e1.indexOf('próprio')<0)falha('pc: bloqueio do e-mail próprio não apareceu: "'+e1+'"');
  if(await nRpc())falha('pc: odo_lab_atribui_conta chamado com o e-mail próprio (b)');
  await p.fill('#atrib-email','teste@gmail.com');await p.fill('#atrib-senha','');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(300);
  e1=await errTxt();if(e1.indexOf('senha')<0)falha('pc: sem senha não bloqueou: "'+e1+'"');
  if(await nRpc())falha('pc: odo_lab_atribui_conta chamado sem senha (c)');
  await p.fill('#atrib-senha','senha-errada');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(400);
  e1=await errTxt();if(e1.indexOf('senha')<0)falha('pc: senha errada não bloqueou: "'+e1+'"');
  if(await nRpc())falha('pc: odo_lab_atribui_conta chamado com senha errada (c)');
  await p.fill('#atrib-senha','senha-certa');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(600);
  if((await p.evaluate(()=>ATRIB.etapa))!=='codigo')falha('pc: senha certa não levou à etapa do código');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(300);
  e1=await errTxt();if(e1.indexOf('6 dígitos')<0)falha('pc: sem código não bloqueou: "'+e1+'"');
  if(await nRpc())falha('pc: odo_lab_atribui_conta chamado sem o código (c)');
  await p.fill('#atrib-codigo','999999');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(400);
  e1=await errTxt();if(e1.indexOf('não conferiu')<0)falha('pc: código errado não bloqueou: "'+e1+'"');
  if(await nRpc())falha('pc: odo_lab_atribui_conta chamado com código errado (c)');
  await p.fill('#atrib-email','  Teste@Gmail.Com  ');await p.fill('#atrib-codigo','123456');
  await p.click('[data-act=atribuiEnvia]');await p.waitForTimeout(600);
  const cham=await p.evaluate(()=>window.__rpcChamadas.filter(function(x){return x.nome==='odo_lab_atribui_conta';}));
  if(!cham.length)falha('pc: fluxo completo não chamou odo_lab_atribui_conta (d)');
  const pe=cham[0].params&&cham[0].params.p_email;
  if(pe!=='teste@gmail.com')falha('pc: p_email chegou como "'+pe+'" (d)');
  if(!cham[0].params||cham[0].params.p_cliente!==K.cli||cham[0].params.p_papel!=='dono')falha('pc: p_cliente/p_papel errados no RPC');
  if(errs.length)falha('pc erros JS no modal: '+errs.join(' ; '));
  await p.keyboard.press('Escape');await p.waitForTimeout(200);
  await c.close();
  /* ----- Celular (390x844) ----- */
  c=await b.newContext(CEL);
  await c.route(/supabase-js|fonts\.googleapis|fonts\.gstatic|open-meteo|ipapi|ipwho/,r=>r.abort());await c.addInitScript(montarMock,K);
  p=await c.newPage();errs=[];p.on('pageerror',e=>errs.push(e.message));
  await entrar(p,'cel');
  await posAceite(p,'cel',false);
  await semLixo(p,'cel');
  await checaSeloCel(p,'cel');
  if(errs.length)falha('cel erros JS ao aceitar o convite: '+errs.join(' ; '));
  await p.evaluate(()=>{S.labSub='ped';ACT.dTab('pedidos');});
  await abaPedidos(p,'cel');
  await semLixo(p,'cel pedidos');
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(400);
  await p.screenshot({path:'tests/saida/atribui-upgrade-corp-pedidos-cel.png'});
  await p.evaluate(()=>ACT.labSub('fin'));await p.waitForTimeout(900);
  var finOn2=await p.evaluate(()=>({sel:(document.querySelector('.lsub [data-v=fin]')||{}).getAttribute?document.querySelector('.lsub [data-v=fin]').getAttribute('aria-selected'):'',corpo:(document.querySelector('.dcont')||{}).textContent||''}));
  if(finOn2.sel!=='true')falha('cel: o Financeiro não ficou selecionado');
  if(!finOn2.corpo||finOn2.corpo.length<80)falha('cel: a tela do Financeiro veio vazia');
  await semLixo(p,'cel financeiro');
  await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(400);
  await p.screenshot({path:'tests/saida/atribui-upgrade-corp-financeiro-cel.png'});
  if(errs.length)falha('cel erros JS nas abas: '+errs.join(' ; '));
  await c.close();
  console.log('OK atribui-upgrade');await b.close();
 }catch(e){falha((e&&e.message)||String(e));}
})();
