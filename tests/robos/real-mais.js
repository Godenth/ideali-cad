// Prepara os 181 robôs a mais: senhas novas só no PC (dados/senhas-real.json) e um SQL para o dono rodar uma vez.
const fs=require('fs'),path=require('path'),crypto=require('crypto');const {PGlite}=require('@electric-sql/pglite'),{pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');const {cnpj}=require('./contas'),{MAIS}=require('./contas-mais');
// códigos da Rede (P0000 e E00000) já usados por contas que existem: o robô novo não pode repetir
const PU=[4733,1166,9017,9285,563,7577,4303,966,3754,2840,1406,8182,4604,2396,9905,5403,85,2397,7574,2648,2866,7539,3955,5828,9191,9595],EU=[43685,25395,75946,96579,84554,68681,92751,73435,54745,3179,5976,64990];
async function gera(){const P=path.join(__dirname,'dados','senhas-real.json');if(!fs.existsSync(P))throw new Error('Falta o dados/senhas-real.json dos 19 primeiros robôs. Não rode em outra pasta.');const S=JSON.parse(fs.readFileSync(P,'utf8'));
  const db=new PGlite({extensions:{pgcrypto}});await db.exec('create extension pgcrypto');const usa=new Set(PU),usaE=new Set(EU),cod=async(id,m)=>(await db.query('select abs(hashtext($1)) % '+m+' n',[id])).rows[0].n,novo=async(u,m)=>{for(;;){const id=crypto.randomUUID(),n=await cod(id,m);if(!u.has(n)){u.add(n);return id;}}};
  for(const c of MAIS)if(S[c.k]){usa.add(await cod(S[c.k].id,1e4));if(S[c.k].emp)usaE.add(await cod(S[c.k].emp,1e5));}
  const R=[];for(const c of MAIS){const a=S[c.k]=S[c.k]||{id:await novo(usa,1e4),emp:c.emp?await novo(usaE,1e5):undefined,senha:crypto.randomBytes(15).toString('base64url')};
    R.push({i:a.id,m:c.email,h:(await db.query("select crypt($1,gen_salt('bf',8)) h",[a.senha])).rows[0].h,n:c.nome,w:c.whats,p:c.prof,g:c.cargo,a:c.idade,x:c.sexo,u:c.uf,c:c.cidade,f:c.escola,s:c.sit,r:c.resumo,o:c.softs.map(x=>[x,'a']),e:c.anos?[{cargo:c.cargo,empresa:c.antes,tipo:'CLT',anos:c.anos}]:[],b:c.papel==='prof'||!!c.tambem,
      E:c.emp?{i:a.emp,n:c.emp,t:c.tipo,d:{tel:c.tel,email:c.email,end:c.end,bairro:c.bairro,cep:c.cep,insta:'@'+c.dom},f:c.selo||null,st:c.st||null,cn:c.selo==='cnpj'?cnpj(c.i):null,cr:c.selo&&/clinica|lab/.test(c.tipo)?String(9000+c.i):null}:null});}
  const s=`-- Mais ${R.length} robôs de teste, visíveis só para a conta master. Rode uma vez. As senhas aqui estão embaralhadas.
begin;
do $robos$
declare c jsonb; e jsonb; u uuid; ho text := 'Seg a sex, 8h às 18h'; n int;
begin
  select count(*) into n from public.odo_robos;
  if n <> 19 then raise exception 'Esperava 19 robôs no banco e achei %. Nada foi mudado.', n; end if;
  for c in select * from jsonb_array_elements($dados$[
${R.map(x=>JSON.stringify(x)).join(',\n')}
]$dados$::jsonb) loop
    u := (c->>'i')::uuid; e := nullif(c->'E','null'::jsonb);
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
      values('00000000-0000-0000-0000-000000000000',u,'authenticated','authenticated',c->>'m',c->>'h',now(),'{"provider":"email","providers":["email"]}',jsonb_build_object('nome',c->>'n','senha_ok',1,'robo',1),now(),now(),'','','','');
    insert into auth.identities(id,user_id,provider_id,provider,identity_data,created_at,updated_at) values(gen_random_uuid(),u,u::text,'email',jsonb_build_object('sub',u,'email',c->>'m','email_verified',true),now(),now());
    insert into public.odo_robos(user_id) values(u);
    insert into public.odo_perfis(user_id,nome,whats,prof,cargo,idade,sexo,uf,cidade,formacao,situacao,resumo,softs,exp,aberto)
      values(u,c->>'n',c->>'w',c->>'p',c->>'g',(c->>'a')::int,c->>'x',c->>'u',c->>'c',c->>'f',c->>'s',c->>'r',c->'o',c->'e',(c->>'b')::boolean);
    if e is not null then
      insert into public.odo_empresas(id,user_id,tipo,nome,uf,cidade,papel,dados,perfil) values((e->>'i')::uuid,u,e->>'t',e->>'n',c->>'u',c->>'c','faz',
        jsonb_build_object('eq','[]'::jsonb,'vagas','[]'::jsonb,'criador',null,'contato',(e->'d')||jsonb_build_object('whats',c->>'w','horario',ho)),
        jsonb_build_object('sobre',(e->>'n')||', em '||(c->>'c')||'. Atendemos com hora marcada e equipe própria.','esp','[]'::jsonb,'softs','[]'::jsonb,'maqs','[]'::jsonb,'prazos','[]'::jsonb,'entrega','[]'::jsonb,'fotos','[]'::jsonb,'horario',ho,'whats',c->>'w','whats_ab',false,'insta',e->'d'->>'insta','insta_ab',false));
      if e->>'f' is not null then insert into public.odo_empresas_verif(empresa_id,forma,cnpj,razao,responsavel,cro,cro_uf,status,nome_ok,pedido_em,decidido_em,visto_em)
        values((e->>'i')::uuid,e->>'f',e->>'cn',case when e->>'f'='cnpj' then (e->>'n')||' LTDA' end,c->>'n',e->>'cr',case when e->>'cr' is not null then c->>'u' end,e->>'st',case when e->>'st'='aprovada' then e->>'n' end,now(),case when e->>'st'='aprovada' then now() end,case when e->>'st'='aprovada' then now() end); end if;
    end if;
  end loop;
end $robos$;
commit;
select count(*)||' robôs prontos' as resultado from public.odo_robos;
`;
  fs.writeFileSync(P,JSON.stringify(S,null,1));const A=path.join(__dirname,'dados','robos-ate-200.sql');fs.writeFileSync(A,s);await db.close();return {A,s,S};}
module.exports={gera};
if(require.main===module)gera().then(r=>console.log('Pronto. Copie tudo deste arquivo e rode no SQL Editor do Supabase:\n'+r.A)).catch(e=>{console.error('PAROU: '+e.message);process.exit(1);});
