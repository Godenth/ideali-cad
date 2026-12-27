// Imita o Supabase (login + banco) em cima do banco de TESTE. Não abre porta nem acessa a internet:
// o navegador dos robôs entrega cada pedido direto para esta função.
const crypto=require('crypto');
const B=x=>Buffer.from(x).toString('base64url'),lit=v=>v===null||v===undefined?'null':"'"+String(v).replace(/'/g,"''")+"'",id=n=>{if(!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(n))throw Object.assign(new Error('nome inválido: '+n),{code:'ROBO'});return '"'+n+'"';};
const CODIGO='123456';
function cria(db){
  const segredo=crypto.randomBytes(16).toString('hex'),naoFeito=new Set(),trocas=new Map();let fnCache={};
  const assina=u=>{const h=B('{"alg":"HS256","typ":"JWT"}'),p=B(JSON.stringify({sub:u.id,email:u.email||'',role:'authenticated',aal:'aal1',is_anonymous:u.is_anonymous,exp:Math.floor(Date.now()/1e3)+86400}));return h+'.'+p+'.'+crypto.createHmac('sha256',segredo).update(h+'.'+p).digest('base64url');};
  const le=t=>{const a=String(t||'').replace(/^Bearer /i,'').split('.');if(a.length!==3||crypto.createHmac('sha256',segredo).update(a[0]+'.'+a[1]).digest('base64url')!==a[2])return null;return JSON.parse(Buffer.from(a[1],'base64url'));};
  const pub=u=>({id:u.id,aud:'authenticated',role:'authenticated',email:u.email||'',email_confirmed_at:u.email_confirmed_at,is_anonymous:u.is_anonymous,app_metadata:{provider:'email'},user_metadata:u.raw_user_meta_data||{},identities:[],created_at:u.created_at,updated_at:u.updated_at});
  const sessao=u=>({access_token:assina(u),token_type:'bearer',expires_in:86400,expires_at:Math.floor(Date.now()/1e3)+86400,refresh_token:u.id,user:pub(u)});
  const user=async(c,v)=>(await db.query('select * from auth.users where '+c+'=$1',[v])).rows[0];
  const R=(s,b,h)=>({status:s,headers:Object.assign({'content-type':'application/json','access-control-allow-origin':'*','access-control-expose-headers':'content-range'},h||{}),body:b===undefined?'':JSON.stringify(b)});
  const hash=s=>crypto.createHash('sha256').update('robo'+s).digest('hex');
  async function login(m,cam,q,b,jwt){
    if(cam==='/token'){const u=q.get('grant_type')==='refresh_token'?await user('id',b.refresh_token):await user('email',String(b.email||'').toLowerCase());
      if(!u||(b.password!==undefined&&u.senha!==hash(b.password)&&!(u.encrypted_password&&(await db.query('select extensions.crypt($1,$2)=$2 ok',[b.password,u.encrypted_password])).rows[0].ok)))return R(400,{code:'invalid_credentials',error_code:'invalid_credentials',msg:'Invalid login credentials'});return R(200,sessao(u));}
    if(cam==='/signup'){if(b.email)return R(400,{error_code:'robo',msg:'cadastro direto não usado pelo app'});
      const u=(await db.query("insert into auth.users(is_anonymous,raw_user_meta_data) values(true,$1) returning *",[b.data||{}])).rows[0];return R(200,sessao(u));}
    if(cam==='/logout')return R(204);
    if(cam==='/verify'){const uid=[...trocas].find(x=>x[1]===b.email);if(!uid||b.token!==CODIGO)return R(403,{error_code:'otp_expired',msg:'Token has expired or is invalid'});trocas.delete(uid[0]);
      const u=(await db.query('update auth.users set email=$2,is_anonymous=false,email_confirmed_at=now() where id=$1 returning *',[uid[0],b.email])).rows[0];return R(200,sessao(u));}
    if(cam==='/user'){if(!jwt)return R(401,{msg:'sem sessão'});let u=await user('id',jwt.sub);if(!u)return R(403,{msg:'User not found'});
      if(m==='PUT'){if(b.email){if(await user('email',b.email))return R(422,{error_code:'email_exists',msg:'A user with this email address has already been registered'});trocas.set(u.id,b.email);}
        if(b.password)await db.query('update auth.users set senha=$2 where id=$1',[u.id,hash(b.password)]);
        if(b.data)await db.query('update auth.users set raw_user_meta_data=jsonb_strip_nulls(raw_user_meta_data||$2::jsonb) where id=$1',[u.id,JSON.stringify(b.data)]);u=await user('id',u.id);}
      return R(200,pub(u));}
    naoFeito.add('auth'+cam);return R(404,{msg:'não imitado'});}
  const OP={eq:'=',neq:'<>',gt:'>',gte:'>=',lt:'<',lte:'<=',like:'like',ilike:'ilike'};
  function cond(c,v){let n='';if(v.startsWith('not.')){n='not ';v=v.slice(4);}const i=v.indexOf('.'),o=v.slice(0,i),x=v.slice(i+1);
    const col=c.includes('->')?c.replace(/^(\w+)(->>?)(\w+)$/,(_,a,s,k)=>'t.'+id(a)+s+lit(k)):'t.'+id(c);
    if(OP[o])return n+'('+col+(/like/.test(o)?'::text':'')+' '+OP[o]+' '+lit(/like/.test(o)?x.replace(/\*/g,'%'):x)+')';
    if(o==='is'&&/^(null|true|false)$/.test(x))return n+'('+col+' is '+x+')';
    if(o==='in')return n+'('+col+' in ('+(x.slice(1,-1).match(/"(?:[^"\\]|\\.)*"|[^,]+/g)||[]).map(y=>lit(y.replace(/^"|"$/g,''))).join(',')+(x==='()'?'null':'')+'))';
    if(o==='cs')return n+'('+col+' @> '+lit(x)+')';
    throw Object.assign(new Error('filtro não imitado: '+o),{code:'ROBO'});}
  function filtros(q){const L=[];for(const [k,v] of q){if(/^(select|order|limit|offset|on_conflict|columns)$/.test(k))continue;
      if(k==='or')L.push('('+v.slice(1,-1).split(/,(?![^()]*\))/).map(p=>{const i=p.indexOf('.');return cond(p.slice(0,i),p.slice(i+1));}).join(' or ')+')');else L.push(cond(k,v));}return L.length?' where '+L.join(' and '):'';}
  function campos(s){if(!s||s==='*')return 'to_jsonb(t)';const L=s.split(',').map(x=>x.trim());if(/[()]/.test(s))throw Object.assign(new Error('consulta encadeada não imitada: '+s.slice(0,60)),{code:'ROBO'});
    if(L.includes('*'))return 'to_jsonb(t)';return 'jsonb_build_object('+L.map(x=>{const [a,b]=x.split(':');return lit(a)+',t.'+id((b||a).split('::')[0]);}).join(',')+')';}
  async function dados(m,cam,q,b,h){const x=async s=>(await db.query(s)).rows;
    if(cam.startsWith('/rpc/')){const f=cam.slice(5);id(f);if(!fnCache[f])fnCache[f]=(await x("select p.proretset s, p.prorettype::regtype::text r, coalesce(p.proargnames,'{}') n, array(select format_type(o,null) from unnest(p.proargtypes) o) t from pg_proc p where p.pronamespace='public'::regnamespace and p.proname="+lit(f)));
      const ks=Object.keys(b||{}),F=fnCache[f].find(z=>ks.every(k=>z.n.includes(k)));if(!F)return R(404,{code:'PGRST202',message:'Could not find the function public.'+f});
      const a=ks.map(k=>{const v=b[k],t=F.t[F.n.indexOf(k)]||'text';return id(k)+':='+(v===null?'null':/json/.test(t)?lit(JSON.stringify(v)):Array.isArray(v)?'array['+v.map(lit).join(',')+']':lit(v))+'::'+t;}).join(',');
      if(F.r==='void'){await x('select public.'+id(f)+'('+a+')');return R(204);}
      const r=F.s?await x('select to_jsonb(t) j from public.'+id(f)+'('+a+') t'):await x('select to_jsonb(public.'+id(f)+'('+a+')) j');return R(200,F.s?r.map(z=>z.j):r[0].j);}
    const T='public.'+id(cam.slice(1)),um=/pgrst\.object/.test(h.accept||''),pf=h.prefer||'',cp=campos(q.get('select')),W=filtros(q);let r,extra={};
    if(m==='GET'||m==='HEAD'){const o=q.get('order'),O=o?' order by '+o.split(',').map(z=>{const p=z.split('.');return 't.'+id(p[0])+(p.includes('desc')?' desc':'')+(p.includes('nullslast')?' nulls last':p.includes('nullsfirst')?' nulls first':'');}).join(','):'';
      if(/count=/.test(pf)){const n=(await x('select count(*)::int n from '+T+' t'+W))[0].n;extra['content-range']='0-'+Math.max(0,n-1)+'/'+n;}
      r=m==='HEAD'?[]:await x('select '+cp+' j from '+T+' t'+W+O+(q.get('limit')?' limit '+(+q.get('limit')):'')+(q.get('offset')?' offset '+(+q.get('offset')):''));}
    else{const volta=/return=representation/.test(pf),ret=volta?' returning '+cp+' j':'';
      if(m==='DELETE')r=await x('delete from '+T+' t'+W+ret);
      else if(m==='PATCH')r=Object.keys(b).length?await x('update '+T+' t set '+Object.keys(b).map(k=>id(k)+'=r.'+id(k)).join(',')+' from jsonb_populate_record(null::'+T+','+lit(JSON.stringify(b))+'::jsonb) r'+W+ret):[];
      else{const L=Array.isArray(b)?b:[b],K=[...new Set(L.flatMap(Object.keys))].map(id),oc=q.get('on_conflict'),mg=/merge-duplicates/.test(pf),ig=/ignore-duplicates/.test(pf);
        const pk=oc?oc.split(',').map(id):(mg||ig)?(await x("select a.attname n from pg_index i join pg_attribute a on a.attrelid=i.indrelid and a.attnum=any(i.indkey) where i.indisprimary and i.indrelid="+lit(T)+"::regclass")).map(z=>id(z.n)):[];
        r=!L.length?[]:await x('insert into '+T+' as t ('+K.join(',')+') select '+K.join(',')+' from jsonb_populate_recordset(null::'+T+','+lit(JSON.stringify(L))+'::jsonb)'+(ig?' on conflict do nothing':mg?' on conflict ('+pk.join(',')+') do update set '+K.map(k=>k+'=excluded.'+k).join(','):'')+ret);}
      if(!volta)return R(m==='POST'?201:204);}
    r=r.map(z=>z.j);if(um)return r.length===1?R(200,r[0],extra):R(406,{code:'PGRST116',message:'JSON object requested, multiple (or no) rows returned',details:'Results contain '+r.length+' rows'});
    return R(200,r,extra);}
  let fila=Promise.resolve();
  async function faz(m,url,corpo,h){const u=new URL(url),cam=u.pathname;let b={};try{b=corpo?JSON.parse(corpo):{};}catch(e){}
    if(m==='OPTIONS')return R(204,undefined,{'access-control-allow-headers':'*','access-control-allow-methods':'*'});
    const jwt=le(h.authorization);
    if(cam.startsWith('/auth/v1'))return login(m,cam.slice(8),u.searchParams,b,jwt);
    if(!cam.startsWith('/rest/v1')){naoFeito.add(cam.split('/').slice(1,4).join('/'));return R(404,{message:'não imitado no teste'});}
    try{await db.exec('begin');await db.exec('set local role '+(jwt?'authenticated':'anon')+'; select set_config(\'request.jwt.claims\','+lit(jwt?JSON.stringify(jwt):'')+',true), set_config(\'request.jwt.claim.sub\','+lit(jwt?jwt.sub:'')+',true)');
      const r=await dados(m,cam.slice(8),u.searchParams,b,h);await db.exec('commit');return r;}
    catch(e){try{await db.exec('rollback');}catch(_){}if(e.code==='ROBO')naoFeito.add(cam.slice(9)+': '+e.message);return R(e.code==='42501'?403:400,{code:e.code||'XX000',message:e.message,details:null,hint:null});}}
  // arquivos: quem decide é a regra (policy) de storage.objects, com o login de quem pede
  const guarda=new Map();const comLogin=async(jwt,f)=>{await db.exec('begin');try{await db.exec('set local role '+(jwt?'authenticated':'anon')+'; select set_config(\'request.jwt.claims\','+lit(jwt?JSON.stringify(jwt):'')+',true)');const x=await f();await db.exec('commit');return x;}catch(e){await db.exec('rollback').catch(()=>{});throw e;}};
  async function arquivo(m,url,buf,h){const u=new URL(url),jwt=le(h.authorization),p=decodeURIComponent(u.pathname).replace(/^\/storage\/v1\/object\//,'');if(m==='OPTIONS')return R(204,undefined,{'access-control-allow-headers':'*','access-control-allow-methods':'*'});
    try{if(p.startsWith('sign/')&&m==='GET'){const x=guarda.get(p.slice(5));return x&&u.searchParams.get('token')===x.t?{status:200,headers:{'content-type':x.c,'access-control-allow-origin':'*'},body:x.b}:R(400,{message:'InvalidJWT'});}
      if(p.startsWith('sign/')){const bk=p.slice(5).split('/')[0],b=JSON.parse(buf.toString()),L=b.paths||[p.slice(6+bk.length)];const V=await comLogin(jwt,async()=>(await db.query('select name from storage.objects where bucket_id=$1 and name=any($2)',[bk,L])).rows.map(x=>x.name));
        const z=L.map(n=>{const x=guarda.get(bk+'/'+n);if(!V.includes(n)||!x)return {path:n,error:'Either the object does not exist or you do not have access to it',signedURL:null};x.t=x.t||crypto.randomBytes(8).toString('hex');return {path:n,error:null,signedURL:'/object/sign/'+bk+'/'+n+'?token='+x.t};});return b.paths?R(200,z):z[0].error?R(400,{message:z[0].error}):R(200,z[0]);}
      const i=p.indexOf('/'),bk=p.slice(0,i),n=p.slice(i+1);if(m==='POST'||m==='PUT'){await comLogin(jwt,()=>db.query('insert into storage.objects(bucket_id,name) values($1,$2)',[bk,n]));guarda.set(p,{b:buf&&buf.length?buf:Buffer.from('x'),c:/\.jpg$/.test(n)?'image/jpeg':'application/octet-stream'});return R(200,{Id:'x',Key:p});}
      if(m==='DELETE'){const L=JSON.parse(buf.toString()).prefixes;const z=await comLogin(jwt,async()=>(await db.query('delete from storage.objects where bucket_id=$1 and name=any($2) returning name',[p,L])).rows);return R(200,z);}
      return R(404,{message:'não imitado'});}catch(e){return R(400,{statusCode:'403',error:'Unauthorized',message:e.message});}}
  // canal ao vivo: só ouve e fala quem a regra de realtime.messages deixa
  const canal=async(token,topico)=>{const jwt=le(token);try{return await comLogin(jwt,async()=>{await db.query("select set_config('realtime.topic',$1,true)",[topico]);await db.query("insert into realtime.messages(topic,extension,private) values($1,'broadcast',true)",[topico]);return (await db.query("select 1 from realtime.messages where topic=$1 and extension='broadcast' limit 1",[topico])).rows.length>0;});}catch(e){return false;}};
  const naFila=f=>(...a)=>{const p=fila.then(()=>f(...a));fila=p.catch(()=>{});return p;};
  const pede=(m,url,corpo,h)=>{const p=fila.then(()=>faz(m,url,corpo,h));fila=p.catch(()=>{});return p;};
  // acesso de "dono do banco", só para preparar e conferir
  const sql=(s,a)=>{const p=fila.then(()=>db.query(s,a)).then(r=>r.rows);fila=p.catch(()=>{});return p;};
  return {pede,sql,arquivo:naFila(arquivo),canal:naFila(canal),naoFeito,CODIGO};}
module.exports={cria};
