// 123: conta do questionário, resposta escrita e faxina dos robôs, num banco local. node tests/perguntas.teste.sql.js
const path=require('path'),fs=require('fs'),os=require('os');const B=require('./robos/banco.js');let f=0;const ok=(c,t)=>{console.log((c?'ok   ':'FALHOU ')+t);if(!c)f++;};
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'perg-')),R=await B.abre(path.join(dir,'pg'),path.join(__dirname,'..'));const db=R.db,um=async(s,a)=>(await db.query(s,a)).rows[0];
 ok(!R.avisos.some(x=>/^123/.test(x)),'migration 123 roda → '+R.avisos.filter(x=>/^1[12]/.test(x)).join(' | '));
 const s=fs.readFileSync(path.join(__dirname,'../supabase/migrations/123_odonto_perguntas_conta.sql'),'utf8');let e='';try{await db.exec(s);}catch(x){e=x.message;}ok(!e,'pode rodar de novo '+e);
 const barra=async t=>(await um('select public.odo_resp_contato($1) x',[t])).x;
 for(const t of ['Atendo pelo WhatsApp e pelo Instagram da clínica','Fiz a minha instalação em 2 dias','Uso o WhatsApp Business. Comecei em 2019','minha faceta'])ok(!(await barra(t)),'aceita: '+t);
 for(const t of ['meu insta é joao','meu WhatsApp','(11) 90000-1111','119 0000-1111','a@b','wa.me/55','www.x.com','91234 5678'])ok(await barra(t),'barra: '+t);
 const q=[{t:'m',p:'Lista solta',o:['A','B','C','D'],c:[0,1],w:2},{t:'m',p:'Errada tira ponto',o:['A','B','C','D'],c:[0,1],w:2,tp:true},{t:'u',p:'Uma',o:['A','B'],c:[1],w:3,tp:true},{t:'x',p:'Escreva'}];
 const l=(await um('select public.odo_quest_limpa($1) x',[JSON.stringify(q)])).x;ok(l.length===4&&!('tp' in l[0])&&l[1].tp===true&&!('tp' in l[2]),'guarda a chave só na de marcar várias');
 ok(!/tp|"c"/.test(JSON.stringify((await um('select public.odo_quest_publica($1) x',[JSON.stringify(l)])).x)),'candidato não recebe a resposta certa nem a chave');
 // candidatura de verdade
 const U=[];for(let i=0;i<8;i++){const u=(await um("insert into auth.users(email) values($1) returning id",['u'+i+'@example.com'])).id;U.push(u);await db.query("insert into odo_perfis(user_id,nome,whats,prof,cargo,idade,sexo,formacao,situacao,uf,cidade,aberto) values($1,'Pessoa','11900001111','Protético','Cadista',30,'Feminino','Técnico','Concluído','SP','Santos',true) on conflict (user_id) do nothing",[u]);}
 const emp=(await um("insert into odo_empresas(user_id,tipo,nome,uf,cidade,papel,dados) values($1,'lab','Lab Teste','SP','Santos','faz',$2) returning id",[U[0],JSON.stringify({vagas:[{id:'v1',cargo:'Cadista',area:'Protético',det:'CLT',quando:'2026-12-27',q:q}]})])).id;
 const vg=(await um("select 'VG'||md5($1||':v1') x",[emp])).x;
 const cand=async(i,resp)=>{await db.query("select set_config('request.jwt.claims',$1,false)",[JSON.stringify({sub:U[i],role:'authenticated'})]);const v=(await um('select public.odo_rede_questoes($1) x',[vg])).x;let er='';try{await db.query('select public.odo_rede_candidata($1,$2,$3)',[vg,v.v,JSON.stringify(resp)]);}catch(x){er=x.message;}const k=await um('select quest from odo_rede_contatos where de_user=$1',[U[i]]);return {er,q:k&&k.quest};};
 let a=await cand(1,[[0,1],[0,1],[1],'Respondo no WhatsApp']);ok(!a.er&&a.q.pct===100,'tudo certo = 100% e aceita a palavra WhatsApp → '+(a.er||a.q.pct));
 a=await cand(2,[[0,1,2,3],[0,1,2,3],[1],'ok']);ok(a.q&&+a.q.q[0].s===1&&+a.q.q[1].s===0,'marcar tudo: lista solta vale, com a chave zera');
 a=await cand(3,[[0],[0,1,2],[0],'ok']);ok(a.q&&+a.q.q[0].s===.5&&+a.q.q[1].s===.5&&+a.q.q[2].s===0,'uma errada tira a parte dela');
 a=await cand(4,[[],[],[1],'meu insta é fulano']);ok(/REDE_CONTATO/.test(a.er),'contato continua barrado');
 ok((await um("select prosrc like '%3 days%' and prosrc not like '%15 days%' x from pg_proc where proname='odo_robos_anda'")).x,'robôs: histórico de 3 dias');
 ok(!(await um("select has_function_privilege('authenticated','public.odo_resp_contato(text)','execute') x")).x,'função nova fechada para as contas');
 await db.close();fs.rmSync(dir,{recursive:true,force:true});console.log(f?f+' FALHA(S)':'tudo certo');process.exit(f?1:0);})();
