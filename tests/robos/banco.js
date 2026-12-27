// Banco de TESTE (Postgres embutido, PGlite). Nunca fala com o banco real: não existe endereço de internet aqui.
const fs=require('fs'),path=require('path');const {PGlite}=require('@electric-sql/pglite'),{pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');
const STUB=`
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create schema storage; create schema extensions; create schema cron; create schema net; create schema vault;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique, senha text, raw_user_meta_data jsonb default '{}', raw_app_meta_data jsonb default '{}', is_anonymous boolean default false, email_confirmed_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now(), last_sign_in_at timestamptz, instance_id uuid, aud text, role text, encrypted_password text, confirmation_token text, recovery_token text, email_change_token_new text, email_change text);
create table auth.identities(id uuid primary key default gen_random_uuid(), provider_id text not null, user_id uuid not null references auth.users(id) on delete cascade, identity_data jsonb not null, provider text not null, last_sign_in_at timestamptz, created_at timestamptz, updated_at timestamptz);
create extension pgcrypto with schema extensions;
create table auth.mfa_factors(id uuid primary key default gen_random_uuid(), user_id uuid, status text);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
create function auth.uid() returns uuid language sql stable as $$ select nullif(auth.jwt()->>'sub','')::uuid $$;
create function auth.role() returns text language sql stable as $$ select auth.jwt()->>'role' $$;
create function auth.email() returns text language sql stable as $$ select auth.jwt()->>'email' $$;
create table storage.buckets(id text primary key, name text, public boolean default false, file_size_limit bigint, allowed_mime_types text[], owner uuid, created_at timestamptz default now(), updated_at timestamptz default now());
create table storage.objects(id uuid primary key default gen_random_uuid(), bucket_id text, name text, owner uuid, owner_id text, metadata jsonb, path_tokens text[], created_at timestamptz default now(), updated_at timestamptz default now());
alter table storage.objects enable row level security;
create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n,'/'))[1:array_length(string_to_array(n,'/'),1)-1] $$;
create function storage.filename(n text) returns text language sql immutable as $$ select reverse(split_part(reverse(n),'/',1)) $$;
create function storage.extension(n text) returns text language sql immutable as $$ select reverse(split_part(reverse(n),'.',1)) $$;
create table cron.job(jobid bigserial, jobname text, schedule text, command text, active boolean default true, database text, username text);
create function cron.schedule(a text,b text,c text) returns bigint language sql as $$ insert into cron.job(jobname,schedule,command) values(a,b,c) returning jobid $$;
create function cron.unschedule(a text) returns boolean language sql as $$ delete from cron.job where jobname=a; select true $$;
create function cron.unschedule(a bigint) returns boolean language sql as $$ delete from cron.job where jobid=a; select true $$;
create function net.http_post(url text, body jsonb default '{}', params jsonb default '{}', headers jsonb default '{}', timeout_milliseconds int default 5000) returns bigint language sql as $$ select 0::bigint $$;
create table vault.secrets(id uuid default gen_random_uuid(), name text, secret text); create view vault.decrypted_secrets as select id,name,secret as decrypted_secret from vault.secrets;
create function vault.create_secret(a text,b text default null,c text default null) returns uuid language sql as $$ insert into vault.secrets(name,secret) values(b,a) returning id $$;
create publication supabase_realtime;
create schema realtime; create table realtime.messages(id bigserial primary key, topic text, extension text, payload jsonb, event text, private boolean, inserted_at timestamptz default now()); alter table realtime.messages enable row level security; create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic',true) $$; grant usage on schema realtime to anon, authenticated, service_role; grant select, insert on realtime.messages to authenticated; grant usage on sequence realtime.messages_id_seq to authenticated;
grant usage on schema auth, public, storage, extensions to anon, authenticated, service_role; grant all on storage.objects, storage.buckets to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role; alter default privileges in schema public grant all on sequences to anon, authenticated, service_role; alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`;
async function abre(dir,repo,log=()=>{}){
  const novo=!fs.existsSync(path.join(dir,'PG_VERSION'));if(novo)fs.mkdirSync(dir,{recursive:true});
  const db=new PGlite(dir,{extensions:{pgcrypto}});await db.waitReady;const avisos=[];
  // guarda quais migrations já rodaram: banco antigo recebe só as novas
  const LISTA=path.join(dir,'..','migrations.json'),M=path.join(repo,'supabase/migrations'),ja=novo?[]:JSON.parse(fs.readFileSync(LISTA,'utf8')),faltam=fs.readdirSync(M).filter(x=>x.endsWith('.sql')&&!ja.includes(x)).sort();
  if(novo)await db.exec(STUB);
  if(faltam.length){
    for(const f of faltam){
      const s=fs.readFileSync(path.join(M,f),'utf8').replace(/create extension[^;]*;/gi,'');
      try{await db.exec(s);}catch(e){avisos.push(f+': '+e.message);try{await db.exec('rollback');}catch(_){}}
      await db.exec('reset role; reset search_path');}
    fs.writeFileSync(LISTA,JSON.stringify(ja.concat(faltam)));log((novo?'banco criado':'migrations novas: '+faltam.join(', '))+'; com aviso: '+avisos.length+(novo?'':' '+avisos.join(' | ')));fs.writeFileSync(path.join(dir,'..','migrations-avisos.txt'),avisos.join('\n'));}
  return {db,novo,avisos};}
module.exports={abre};
