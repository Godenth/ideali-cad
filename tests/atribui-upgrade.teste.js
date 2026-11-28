const {chromium,devices}=require('playwright');const fs=require('fs');
fs.mkdirSync('tests/saida',{recursive:true});
const URL='http://localhost:8765/odonto/app/';
const K={U:'01a6822f-cc19-4bfd-b004-f89dad43c9e8',me:'nascimentogilmara15@gmail.com',cli:'d0e04e35-4aab-4618-babc-b5504f4d28d0',lab:'0e669d45-90e2-4397-9c1e-95433ae3b5aa'};
function montarMock(k){var U=k.U,ME=k.me,CLI=k.cli,LAB=k.lab,ISO=new Date().toISOString();
 var vinc={id:'vinc-aceito',status:'aceito',papel:'dono',cliente_id:CLI,lab_id:LAB,lab:'Ideali Lab',lab_nome:'Ideali Lab',empresa:'Oral 360 Copa',email_convite:ME,criado_em:ISO};
 var peds=[],PAC=['Maria Souza','João Pires','Ana Lima','Carlos Prado'],TR=['Coroa zircônia','Protocolo zircônia','Coroa E-max','Faceta'],ET=['Desenho CAD','Em produção','Pronto','Entregue'];
 for(var i=0;i<79;i++){peds.push({id:'ped'+i,lab_id:LAB,lab_nome:'Ideali Lab',numero:i+1,paciente:PAC[i%4],trabalho:TR[i%4],material:i%2?'Zircônia':'E-max',dentes:[16],cor:'A2',urgente:i%17===0,etapa:ET[i%4],falta_info:null,parado:false,aberto:false,prazo_min:3,prazo_max:6,faixa:null,criado_em:new Date(Date.now()-(79-i)*864e5).toISOString(),entregue_em:null,finalizado_em:null,atualizado_em:ISO,valor:350,qtd:1,status:'aceito',enviado_inove:false});}
 var tabelas={odo_perfis:[{user_id:U,nome:'Gilmara Nascimento',prof:'Corporativo',whats:'11999990000',cidade:'',uf:'',ok:true,criado_em:ISO}],perfis:[{user_id:U,nome:'Gilmara Nascimento',telefone:'11999990000'}]};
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
   if(n==='odo_atribui_do_lab')return Promise.resolve({data:[],error:null});
   if(n==='odo_clinica_pedidos')return Promise.resolve({data:{envios:[],pedidos:peds,meses:[],dono:false},error:null});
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
  const cenas=[['pc',{viewport:{width:1366,height:850}},'tests/saida/atribui-upgrade-pc.png'],['cel',CEL,'tests/saida/atribui-upgrade-cel.png']];
  for(const [nm,opt,foto] of cenas){
   const c=await b.newContext(opt);await c.route(/supabase-js|fonts\.googleapis|fonts\.gstatic|open-meteo|ipapi|ipwho/,r=>r.abort());await c.addInitScript(montarMock,K);
   const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
   await p.goto(URL);await p.waitForTimeout(1000);
   try{await p.waitForFunction("window.S&&window.S.role==='dent'&&window.ATRIB_M&&ATRIB_M.convites.length===1&&ATRIB_M.convites[0].status==='aceito'&&window.PDG&&PDG.L.length===79",null,{timeout:10000});}catch(e){falha(nm+': modo dentista / vínculo aceito / 79 pedidos não carregaram (a)');}
   await p.waitForTimeout(1200);
   const st=await p.evaluate(()=>({role:S.role,vinc:!!atribuiAtiva(),emp:atribuiAtiva()&&atribuiAtiva().empresa,hero:((document.querySelector('.dhero-t')||{}).textContent||''),celhero:!!document.querySelector('.dhero')}));
   if(st.role!=='dent')falha(nm+': S.role="'+st.role+'" (esperado dent)');
   if(!st.vinc)falha(nm+': atribuiAtiva não achou o vínculo aceito');
   if(st.emp!=='Oral 360 Copa')falha(nm+': vínculo sem a empresa certa');
   if(nm==='pc'&&(st.hero.indexOf('Oral 360 Copa')<0||st.hero.indexOf('Responsável · Dono')<0))falha('pc: hero do dentista sem o vínculo aplicado');
   if(nm==='cel'&&!st.celhero)falha('cel: hero do dentista não apareceu');
   if(errs.length)falha(nm+' erros JS ao carregar: '+errs.join(' ; '));
   await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(300);
   await p.screenshot({path:foto});
   if(nm==='pc'){
    const nRpc=()=>p.evaluate(()=>window.__rpcChamadas.filter(function(x){return x.nome==='odo_lab_atribui_conta';}).length);
    const errTxt=()=>p.evaluate(()=>{var e=document.querySelector('#atribui-ov .err');return e?e.textContent:'';});
    await p.evaluate(()=>{EMP.cli=[{id:'d0e04e35-4aab-4618-babc-b5504f4d28d0',nome:'Oral 360 Copa',ativo:true}];ACT.atribuiAbre('d0e04e35-4aab-4618-babc-b5504f4d28d0');});
    await p.waitForTimeout(500);
    if(!(await p.$('#atribui-ov')))falha('pc: modal de atribuir conta não abriu');
    await p.fill('#atrib-email','  NASCIMENTOGILMARA15@Gmail.com  ');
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
   }
   await c.close();
  }
  console.log('OK atribui-upgrade');await b.close();
 }catch(e){falha((e&&e.message)||String(e));}
})();
