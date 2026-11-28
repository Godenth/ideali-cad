const {chromium,devices}=require('playwright');
const URL='http://localhost:8765/odonto/app/';
const EM='inovarodontologianiteroi@gmail.com';
function montarMock(k){var U=k.U,ISO=new Date().toISOString();
 var tabelas={odo_perfis:[{user_id:U,nome:'Inovar Odontologia',prof:'Corporativo',ok:true,criado_em:ISO}],perfis:[{user_id:U,nome:'Inovar'}]};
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
 var sess={user:{id:U,email:'',is_anonymous:true,user_metadata:{prov:1}}},cbs=[];
 var client={
  from:function(t){return new Q(t);},
  rpc:function(n,a){window.__rpcChamadas.push({nome:n,params:a});
   if(n==='sou_admin')return Promise.resolve({data:false,error:null});
   if(n==='odo_conta_reivindica_convites')return Promise.resolve({data:true,error:null});
   if(n==='odo_atribui_minhas')return Promise.resolve({data:[],error:null});
   if(n==='odo_rede_empresas')return Promise.resolve({data:[],error:null});
   return Promise.resolve({data:null,error:null});},
  auth:{
   onAuthStateChange:function(cb){cbs.push(cb);setTimeout(function(){cb('INITIAL_SESSION',sess);},0);return{data:{subscription:{unsubscribe:function(){}}}};},
   getSession:function(){return Promise.resolve({data:{session:sess}});},
   updateUser:function(){return Promise.resolve({data:{},error:k.caso});},
   verifyOtp:function(){return Promise.resolve({data:{},error:null});},
   getUser:function(){return Promise.resolve({data:{user:sess.user}});},
   signOut:function(){return Promise.resolve({error:null});},
   reauthenticate:function(){return Promise.resolve({data:{},error:null});},
   resetPasswordForEmail:function(){return Promise.resolve({data:{},error:null});},
   signUp:function(){return Promise.resolve({data:{session:null,user:sess.user},error:null});},
   signInAnonymously:function(){return Promise.resolve({data:{session:sess,user:sess.user},error:null});},
   mfa:{listFactors:function(){return Promise.resolve({data:{all:[],totp:[]},error:null});},getAuthenticatorAssuranceLevel:function(){return Promise.resolve({data:{currentLevel:'aal1',nextLevel:'aal1'},error:null});}}
  },
  storage:{from:function(){return{upload:function(){return Promise.resolve({data:{path:'x'},error:null});},createSignedUrl:function(){return Promise.resolve({data:{signedUrl:''},error:null});},createSignedUrls:function(ps){return Promise.resolve({data:(ps||[]).map(function(p){return{path:p,signedUrl:''};}),error:null});},remove:function(){return Promise.resolve({data:[],error:null});}};}},
  functions:{invoke:function(){return Promise.resolve({data:null,error:null});}},
  channel:function(){return{on:function(){return this;},subscribe:function(){return this;}};},
  removeChannel:function(){}
 };
 window.supabase={createClient:function(){return client;}};
 try{localStorage.setItem('io_prov',JSON.stringify({em:k.em,env:''}));}catch(e){}
}
const CASOS=[
 ['email_exists',{code:'email_exists',message:'A user with this email address has already been registered'},'Este e-mail já está cadastrado'],
 ['rate',{code:'over_email_send_rate_limit',message:'For security purposes, you can only request this after 59 seconds'},'Aguarde 59 segundo(s)'],
 ['validation',{code:'validation_failed',message:'Unable to validate email address: invalid format'},'Digite um e-mail válido'],
 ['desconhecido',{code:'x',message:'Falha interna qualquer'},'Falha interna qualquer']
];
(async()=>{const b=await chromium.launch();
 function falha(m){console.log('FALHOU: '+m);try{b.close();}catch(e){}process.exit(1);}
 try{
  const CEL=Object.assign({},devices['Pixel 7'],{viewport:{width:390,height:844}});
  const cenas=[['pc',{viewport:{width:1366,height:850}},true],['cel',CEL,true]];
  for(const [nm,opt] of cenas){
   for(const [nome,caso,esperado] of CASOS){
    const c=await b.newContext(opt);await c.route(/supabase-js|fonts\.googleapis|fonts\.gstatic|open-meteo|ipapi|ipwho/,r=>r.abort());await c.addInitScript(montarMock,{U:'01a6822f-cc19-4bfd-b004-f89dad43c9e8',em:EM,caso:caso});
    const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
    await p.goto(URL);await p.waitForTimeout(1200);
    const t=await p.evaluate(()=>{var el=document.querySelector('#rl-conf .rc-er');return{txt:el?el.textContent:'',prov:!!document.getElementById('rl-conf'),em:(JSON.parse(localStorage.getItem('io_prov')||'{}').em||'')};});
    if(!t.prov)falha(nm+'/'+nome+': tela "Confirme o seu e-mail" não apareceu');
    if(t.txt.indexOf(esperado)<0)falha(nm+'/'+nome+': esperado "'+esperado+'" na tela, veio "'+t.txt+'"');
    if(t.em!==EM)falha(nm+'/'+nome+': e-mail guardado não ficou normalizado: "'+t.em+'"');
    if(nm==='pc'&&nome==='desconhecido'&&t.txt.indexOf('código: x')<0)falha('pc/desconhecido: erro original sem o código para diagnóstico: "'+t.txt+'"');
    if(nm==='pc'&&nome==='rate'&&t.txt.indexOf('Este e-mail já está cadastrado')>=0)falha('pc/rate: erro de limite foi traduzido como "já cadastrado"');
    if(errs.length)falha(nm+'/'+nome+' erros JS: '+errs.join(' ; '));
    await c.close();
   }
  }
  console.log('OK email-erros');await b.close();
 }catch(e){falha((e&&e.message)||String(e));}
})();
