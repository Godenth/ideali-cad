// Robôs da Rede (Ideali Odonto). SÓ banco de teste: o navegador não tem saída para a internet.
//   node rede.js testes    → zera o banco dos testes e roda o roteiro completo (PASSOU/FALHOU)
//   node rede.js dia       → um dia de uso dos 20 robôs, no banco que guarda a história deles
//   node rede.js dia 7     → 7 dias seguidos, para adiantar
const fs=require('fs'),path=require('path');const {abre}=require('./banco'),{cria}=require('./servidor'),N=require('./navegador'),{L,cnpj,FRASES}=require('./contas');const A=N.A;
const modo=require.main===module?process.argv[2]||'dia':'dia',REPO=path.join(__dirname,'../..'),DIR=path.join(__dirname,'dados',modo==='testes'?'testes':'dia');
const C=k=>L.find(x=>x.k===k),emps=L.filter(x=>x.papel==='empresa'),pros=L.filter(x=>x.papel==='prof');
let s,nav,reg=[],erros=[],pasta;const conta={};
const espera=ms=>new Promise(z=>setTimeout(z,ms));
const limpo=e=>String(e&&e.message||e).replace(/\x1b\[\d+m/g,'').split('\n').slice(0,3).join(' ').slice(0,300);
function anota(quem,oque,ok,det){reg.push({quem,oque,ok,det:det||''});if(ok)conta[oque]=(conta[oque]||0)+1;if(!ok||modo==='testes')console.log((ok?'PASSOU  ':'FALHOU  ')+quem+' · '+oque+(det?' · '+det:''));}
// fala direto com o servidor, como a conta (para conferir as regras sem a tela)
async function api(c){const h={authorization:'',accept:'application/json'},U='https://teste.supabase.co';const r=JSON.parse((await s.pede('POST',U+'/auth/v1/token?grant_type=password',JSON.stringify({email:c.email,password:c.senha}),h)).body);h.authorization='Bearer '+r.access_token;
  const f=async(m,u,b)=>{const x=await s.pede(m,U+u,b?JSON.stringify(b):null,h);return {ok:x.status<300,d:x.body?JSON.parse(x.body):null};};return {id:r.user.id,rpc:(n,a)=>f('POST','/rest/v1/rpc/'+n,a||{}),get:u=>f('GET','/rest/v1/'+u),patch:(u,b)=>f('PATCH','/rest/v1/'+u,b),post:(u,b)=>f('POST','/rest/v1/'+u,b)};}
async function como(c,f,cel){const p=await nav.abre(cel);try{await N.entra(p,c);return await f(p);}finally{p.erros.forEach(e=>erros.push(c.k+': '+e));await p.context().close();}}
async function passo(p,c,oque,f){try{const d=await f();anota(c.k,oque,true,typeof d==='string'?d:'');return true;}catch(e){let tela='';if(p&&!p.isClosed()){tela='falha-'+reg.length+'.png';await p.screenshot({path:path.join(pasta,tela)}).catch(()=>{});}anota(c.k,oque,false,limpo(e)+(tela?' ['+tela+']':''));return false;}}
const exige=(x,t)=>{if(!x)throw new Error(t);};
async function prepara(){
  for(const c of L){const p=await nav.abre();await passo(p,c,'criar conta',async()=>{await N.cadastra(p,c,s.CODIGO);const r=(await s.sql('select aberto from odo_perfis p join auth.users u on u.id=p.user_id where u.email=$1',[c.email]))[0];exige(r,'perfil não gravou');exige(r.aberto===false,'conta nova nasceu visível');});p.erros.forEach(e=>erros.push(c.k+' (cadastro): '+e));await p.context().close();}
  await s.sql("insert into public.admins(user_id) select id from auth.users where email=$1",[C('M1').email]);
  for(const c of emps)await como(c,async p=>{await passo(p,c,'criar empresa',async()=>{await A.criaEmpresa(p,c);exige((await s.sql('select 1 from odo_empresas where nome=$1',[c.emp])).length===1,'empresa não gravou');});
    await passo(p,c,'preencher endereço, telefone e e-mail',async()=>{await A.pagina(p,c);const x=(await s.sql("select dados->'contato' c, perfil->>'whats' w from odo_empresas where nome=$1",[c.emp]))[0];exige(x.c.end===c.end&&x.c.email===c.email&&x.w===c.whats,'não gravou');});
    if(c.selo)await passo(p,c,'pedir selo',()=>A.pedeSelo(p,c,cnpj(c.i)));});
  await s.sql("insert into public.odo_membros(user_id,dono_id,ativo) select f.id,d.id,true from auth.users f, auth.users d where f.email=$1 and d.email=$2",[C('F1').email,C('E1').email]);
  for(const c of pros)await como(c,async p=>{await passo(p,c,'completar o currículo',()=>A.perfil(p,{aberto:c.k!=='P10',resumo:c.resumo,softs:c.softs.map(x=>[x,'a']),exp:c.anos?[{cargo:c.cargo,empresa:c.antes,tipo:'CLT',anos:c.anos}]:[]}));});}
async function selos(){const M=C('M1');await como(M,async p=>{for(const c of emps.filter(x=>x.selo))await passo(p,M,'aprovar selo',async()=>{await A.decide(p,c.emp,'aprovar');return c.emp;});});}
const vagasDe=async c=>(await s.sql("select dados->'vagas' v from odo_empresas where user_id=(select id from auth.users where email=$1)",[c.email]))[0].v||[];
// conferências que valem para qualquer dia
async function confere(){const Z={k:'Conferência'};let ruins=[],func,vaz=[];
  for(const c of L){const a=await api(c),r=(await a.rpc('odo_rede_meus_contatos')).d;if(c.papel==='func')func=r.length;r.forEach(x=>{if(x.status!=='aceito'&&x.contato)ruins.push(c.k);if(x.status==='aceito'&&!(x.contato&&x.contato.nome&&x.contato.whats))vaz.push(c.k);});
    if(c.papel==='func'||c.papel==='prof'){const t=JSON.stringify(r.filter(x=>x.conf&&x.status!=='aceito'));if(emps.some(e=>t.includes(e.emp)))ruins.push(c.k+' viu empresa confidencial');}}
  await passo(null,Z,'nome e WhatsApp só depois do aceite',()=>exige(!ruins.length,ruins.join(', ')));
  await passo(null,Z,'contato aceito traz nome e WhatsApp',()=>exige(!vaz.length,vaz.join(', ')));
  await passo(null,Z,'funcionário não vê os interessados',()=>exige(func===0,'viu '+func));
  await passo(null,Z,'ninguém passou de 20 pedidos no dia',async()=>exige(!(await s.sql("select de_user from odo_rede_contatos where criado_em>now()-interval '1 day' group by 1 having count(*)>20")).length,'passou'));
  await passo(null,Z,'só a master abre a fila de selos',async()=>{for(const k of ['E1','P1','F1'])exige(!(await (await api(C(k))).rpc('odo_verif_fila')).ok,k+' abriu');exige((await (await api(C('M1'))).rpc('odo_verif_fila')).ok,'a master não abriu');});
  await passo(null,Z,'nenhum erro de JavaScript nas telas',()=>exige(!erros.length,[...new Set(erros)].slice(0,5).join(' | ')));}

async function testes(){const E1=C('E1'),E3=C('E3'),E4=C('E4'),E5=C('E5'),E6=C('E6'),P1=C('P1'),P2=C('P2'),P4=C('P4'),P7=C('P7'),M=C('M1');const foto=(p,n)=>p.screenshot({path:path.join(pasta,n+'.png')});
  await como(M,async p=>{await passo(p,M,'pedir informação para o selo',()=>A.decide(p,E4.emp,'falta','Mande o CNPJ certo'));await passo(p,M,'recusar selo',()=>A.decide(p,C('E7').emp,'recusar','Dados não conferem'));await foto(p,'conferir-empresas');});
  for(const c of [E4,C('E7')])await como(c,async p=>{await passo(p,c,'ver a resposta e reenviar o selo',async()=>{const st=await p.evaluate(()=>VF.M&&VF.M.status);exige(st===(c===E4?'falta':'recusada'),'situação: '+st);await A.pedeSelo(p,c,cnpj(c.i));});});
  await selos();
  let normal,conf;
  await como(E1,async p=>{await passo(p,E1,'publicar vaga normal',async()=>{normal=await A.publica(p,FRASES.clinica[0]);exige((await vagasDe(E1)).some(v=>v.id===normal.id),'não gravou');return normal.cargo;});
    await passo(p,E1,'gravar vaga confidencial',async()=>{conf=await p.evaluate(()=>{const v=negVagaAdd({cargo:'TSB',area:'ASB / TSB',det:'CLT · Seg a sex',conf:true});return {id:v.id};});await N.gravou(p);exige((await vagasDe(E1)).length===2,'não gravou');});await A.minhasVagas(p);await foto(p,'minha-empresa-vagas');});
  await como(E3,async p=>{await passo(p,E3,'publicar vaga sem selo',async()=>(await A.publica(p,FRASES.clinica[1])).cargo);});
  let V;
  await como(P1,async p=>{V=await p.evaluate(()=>todasVagas().map(x=>x.v));const vc=V.find(v=>v.conf),vs=V.find(v=>v.emp===E3.emp),vn=V.find(v=>v.emp===E1.emp&&!v.conf);
    await passo(p,P1,'ver as 3 vagas na lista',()=>exige(V.length===3,'viu '+V.length));
    await passo(p,P1,'vaga confidencial sem o nome da empresa',()=>exige(vc&&!JSON.stringify(vc).includes(E1.emp)&&!/E\d{5}/.test(JSON.stringify(vc)),JSON.stringify(vc)));
    await passo(p,P1,'página da empresa não mostra a confidencial',async()=>{const d=(await (await api(P1)).rpc('odo_empresa_perfil',{p_id:vn.empId})).d;exige(d.vagas.length===1,'mostrou '+d.vagas.length);});
    await passo(p,P1,'aviso na vaga de empresa sem selo',async()=>{await N.secao(p,'vagas');await p.evaluate(id=>ACT.rvSel(id),vs.id);exige(/ainda não foi verificada/.test(await p.innerText('.rv-d')),'sem aviso');await p.evaluate(id=>ACT.rvSel(id),vn.id);exige(!/ainda não foi verificada/.test(await p.innerText('.rv-d')),'aviso apareceu em empresa com selo');});
    await foto(p,'vagas-computador');
    await passo(p,P1,'enviar interesse',()=>A.interesse(p,vn.id));await passo(p,P1,'enviar interesse na confidencial',()=>A.interesse(p,vc.id));
    await passo(p,P1,'não repetir o mesmo interesse',async()=>{const r=await (await api(P1)).rpc('odo_rede_pede',{p_tipo:'vaga',p_alvo:vn.id});exige(!r.ok&&/JA_ENVIADO/.test(r.d.message),JSON.stringify(r.d));});
    await passo(p,P1,'cancelar um pedido e enviar de novo',async()=>{await A.interesse(p,vs.id);const a=await api(P1),x=(await a.rpc('odo_rede_meus_contatos')).d.find(z=>z.alvo===vs.id);await A.cancela(p,x.id);exige(!(await a.rpc('odo_rede_meus_contatos')).d.some(z=>z.id===x.id),'não cancelou');await A.interesse(p,vs.id);});});
  await como(P7,async p=>{await passo(p,P7,'enviar interesse',()=>A.interesse(p,V.find(v=>v.emp===E1.emp&&!v.conf).id));await passo(p,P7,'pedir contato com empresa',async()=>{const id=await p.evaluate(n=>REDE_EMP.labs.find(e=>e.nome===n).id,E4.emp);await A.contato(p,id);});});
  await como(E1,async p=>{const r=(await (await api(E1)).rpc('odo_rede_meus_contatos')).d;await passo(p,E1,'aviso de novidade no Início',async()=>{const n=await p.evaluate(()=>rcNovos());exige(n===3,'novidades: '+n);});
    await N.secao(p,'contatos');await foto(p,'contatos-antes-do-aceite');
    const sil=r.filter(x=>x.ficha&&x.ficha.cargo==='Cadista'),asb=r.find(x=>x.ficha&&x.ficha.cargo==='ASB');
    await passo(p,E1,'currículo chega sem nome nem telefone',()=>exige(!pros.some(x=>[x.nome,x.whats,x.email].some(y=>JSON.stringify(r).includes(y))),'vazou'));
    for(const x of sil)await passo(p,E1,'aceitar interesse',()=>A.responde(p,x.id,true));await passo(p,E1,'recusar interesse',()=>A.responde(p,asb.id,false));
    await N.secao(p,'contatos');await passo(p,E1,'WhatsApp aparece depois do aceite',async()=>exige(await p.locator('a[href*="wa.me/55'+P1.whats+'"]').count()===2,'botão não apareceu'));await foto(p,'contatos-depois-do-aceite');
    await passo(p,E1,'chamar profissional (com selo)',async()=>{const id=await p.evaluate(()=>REDE_PROFS.find(x=>x.cargo==='Ceramista').id);await A.contato(p,id);});
    await passo(p,E1,'editar vaga',async()=>{await A.edita(p,normal.id,'Texto mudado pelo robô');exige((await vagasDe(E1)).find(v=>v.id===normal.id).det.includes('Texto mudado pelo robô'),'não gravou');});});
  await como(P1,async p=>{await passo(p,P1,'confidencial revela a empresa após o aceite',async()=>{const x=(await (await api(P1)).rpc('odo_rede_meus_contatos')).d.find(z=>z.conf);exige(x.status==='aceito'&&x.empresa&&x.empresa.nome===E1.emp,JSON.stringify(x));});
    await passo(p,P1,'ver a edição da vaga',async()=>exige((await p.evaluate(()=>todasVagas().map(x=>x.v.det).join())).includes('Texto mudado pelo robô'),'não apareceu'));});
  await como(P2,async p=>{await passo(p,P2,'aceitar convite da empresa',async()=>{const x=(await (await api(P2)).rpc('odo_rede_meus_contatos')).d[0];exige(x.empresa.nome===E1.emp,'empresa errada');await A.responde(p,x.id,true);});});
  await como(E3,async p=>{await passo(p,E3,'sem selo não chama profissional (tela)',async()=>{const id=await p.evaluate(()=>REDE_PROFS[0].id);await p.evaluate(id=>ACT.redeCont(id),id);exige(/Falta o selo/.test(await p.innerText('#rc-raiz')),'a tela deixou');const r=await (await api(E3)).rpc('odo_rede_pede',{p_tipo:'prof',p_alvo:id});exige(!r.ok&&/SEM_SELO/.test(r.d.message),'o banco deixou');});});
  await como(E1,async p=>{await passo(p,E1,'tirar vaga do ar',async()=>{await A.tira(p,normal.id);exige(!(await vagasDe(E1)).some(v=>v.id===normal.id),'continua no banco');});});
  await passo(null,P4,'vaga tirada some para os outros',async()=>{const v=(await (await api(P4)).rpc('odo_rede_vagas')).d;exige(v.length===2,'restaram '+v.length);});
  await passo(null,P4,'limite de 20 pedidos por dia',async()=>{await s.sql("update odo_empresas set dados=jsonb_set(dados,'{vagas}',(select jsonb_agg(jsonb_build_object('id','lim_'||g,'cargo','Ceramista','area','Protético','det','CLT')) from generate_series(1,21) g)) where nome=$1",[E5.emp]);
    const a=await api(P4),vs=(await a.rpc('odo_rede_vagas')).d.filter(v=>v.empresa===E5.emp);let n=0,ult;for(const v of vs){ult=await a.rpc('odo_rede_pede',{p_tipo:'vaga',p_alvo:v.id});if(ult.ok)n++;}await s.sql("update odo_empresas set dados=jsonb_set(dados,'{vagas}','[]') where nome=$1",[E5.emp]);exige(n===20&&/LIMITE/.test(ult.d.message),'aceitou '+n);});
  await passo(null,E6,'mudar o nome tira o selo',async()=>{const a=await api(E6);exige((await a.rpc('odo_verif_minha')).d.status==='aprovada','não tinha selo');await a.patch('odo_empresas?user_id=eq.'+a.id,{nome:E6.emp+' Nova'});const st=(await a.rpc('odo_verif_minha')).d.status;await a.patch('odo_empresas?user_id=eq.'+a.id,{nome:E6.emp});exige(st==='nome','situação: '+st);});
  await passo(null,P1,'segurança: tabelas fechadas e contas alheias',async()=>{const a=await api(P1),e=await api(E1);exige(!(await a.get('odo_rede_contatos?select=*')).ok,'leu contatos');exige(!(await a.get('odo_empresas_verif?select=*')).ok,'leu dados do selo');exige((await a.get('odo_perfis?select=*')).d.length===1,'leu perfil alheio');exige((await a.get('odo_empresas?select=*')).d.length===0,'leu empresa alheia');
    await a.patch('odo_empresas?user_id=eq.'+e.id,{nome:'INVADIDA'});exige((await vagasDe(E1)).length===1,'mudou empresa alheia');exige(!(await a.rpc('odo_verif_decide',{p_empresa:e.id,p_acao:'aprovar',p_motivo:'x',p_versao:'x'})).ok,'aprovou selo');
    const rc=(await e.rpc('odo_rede_meus_contatos')).d.find(x=>x.tipo==='prof'),z=await a.rpc('odo_rede_responde',{p_id:rc.id,p_ok:true});exige(z.d===false,'respondeu contato alheio');});
  await passo(null,C('P10'),'perfil invisível não aparece na Rede',async()=>{const r=(await (await api(E1)).rpc('odo_rede_profs',{f_uf:null,f_cidade:null})).d;exige(!r.some(x=>x.cargo==='Estágio em clínica'),'apareceu');});
  for(const c of [E1,E4,P1,P4,P7,C('P9'),C('F1')])await como(c,async p=>{await passo(p,c,'nada da Inove na tela',async()=>{for(const h of ['inicio','rede/vagas','rede/contatos','rede/perfil','config/conta','config/empresa']){await p.evaluate(h=>{S.cfgOn=S.redeOn=false;if(h==='inicio')S.tab[S.role]='inicio';else navAplica(h);render();},h);await p.waitForTimeout(120);const t=await p.innerText('body');exige(!/\binove\b/i.test(t),'Inove em '+h);exige(!/Conferir empresas/.test(t),'fila de selo em '+h);}});});
  await como(P1,async p=>{await passo(p,P1,'celular: vagas e contatos cabem na tela',async()=>{for(const x of ['vagas','contatos']){await p.evaluate(x=>{S.redeOn=true;ACT.redeSec(x);},x);await N.calmo(p);await foto(p,x+'-celular');const d=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);exige(d<=1,x+' estoura '+d+'px');}});},true);
  await confere();}

// um dia de uso, com sorteio
function sorteio(n){let x=n>>>0;return ()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^x>>>15,1|x);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
// quantos pedidos ainda cabem hoje (o Ideali deixa 20 por dia)
const cabem=async c=>19-(await s.sql("select count(*)::int n from odo_rede_contatos where de_user=(select id from auth.users where email=$1) and criado_em>now()-interval '1 day'",[c.email]))[0].n;
const QUER={clinica:['Dentista','ASB / TSB','Corporativo'],lab:['Protético'],dental:['Corporativo','ASB / TSB'],escola:['Corporativo','Estudante']}; // quem cada empresa procura
function turnos(r){const um=a=>a[Math.floor(r()*a.length)],mist=a=>a.map(x=>[r(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
  const responde=async(p,c)=>{for(const x of (await (await api(c)).rpc('odo_rede_meus_contatos')).d.filter(x=>x.lado==='recebido'&&x.status==='enviado').slice(0,5)){const sim=r()<.7;await passo(p,c,sim?'aceitar contato':'recusar contato',()=>A.responde(p,x.id,sim));}};
  const empresa=c=>como(c,async p=>{let v=await vagasDe(c);
    if(v.length&&(v.length>3||r()<.5))await passo(p,c,'tirar vaga do ar',async()=>{const x=v[v.length-1];await A.tira(p,x.id);exige(!(await vagasDe(c)).some(y=>y.id===x.id),'continua no banco');});
    await passo(p,c,'publicar vaga',async()=>{const x=await A.publica(p,um(FRASES[c.tipo]));exige((await vagasDe(c)).some(y=>y.id===x.id),'não gravou');return x.cargo;});
    if(r()<.4)await passo(p,c,'editar vaga',async()=>{const x=(await vagasDe(c))[0],t='Entrevistas às '+um(['segundas','terças','quartas','quintas'])+', às '+(8+Math.floor(r()*9))+'h';await A.edita(p,x.id,t);exige((await vagasDe(c)).find(y=>y.id===x.id).det.includes(t),'não gravou');});
    if(c.selo&&r()<.6&&await cabem(c)>0){const id=await p.evaluate(a=>REDE_PROFS.filter(x=>a.includes(x.prof)&&!(S.rede.cont||{})[x.id]).map(x=>x.id),QUER[c.tipo]);if(id.length)await passo(p,c,'chamar profissional',()=>A.contato(p,um(id)));}});
  const prof=c=>como(c,async p=>{const V=await p.evaluate(a=>todasVagas().filter(x=>x.a===a).map(x=>x.v.id).filter(i=>!(S.rede.vint||{})[i]),c.prof==='Estudante'?'Estágio':c.prof); // só vagas da área dele
    
    for(const v of mist(V).slice(0,Math.max(0,Math.min(await cabem(c),1+Math.floor(r()*3)))))await passo(p,c,'enviar interesse na vaga',()=>A.interesse(p,v));
    if(r()<.3&&await cabem(c)>0){const E=await p.evaluate(()=>[].concat(REDE_EMP.labs,REDE_EMP.clinicas,REDE_EMP.comercio).map(e=>e.id).filter(i=>/^E\d/.test(i)&&!(S.rede.cont||{})[i]));if(E.length)await passo(p,c,'pedir contato com empresa',()=>A.contato(p,um(E)));}
    if(r()<.2){const x=(await (await api(c)).rpc('odo_rede_meus_contatos')).d.find(x=>x.lado==='enviado'&&x.status==='enviado');if(x)await passo(p,c,'cancelar pedido',()=>A.cancela(p,x.id));}
    if(r()<.3)await passo(p,c,'mudar o perfil',async()=>{const t=c.resumo+' Disponível a partir do dia '+(1+Math.floor(r()*28))+'.';await A.perfil(p,{resumo:t});exige((await s.sql('select 1 from odo_perfis where resumo=$1',[t])).length,'não gravou');});
    await responde(p,c);});
  return {mist,um,empresa,prof,responde:c=>como(c,p=>responde(p,c))};}
async function dia(semente){const t=turnos(sorteio(semente));for(const c of t.mist(emps))await t.empresa(c);for(const c of t.mist(pros))await t.prof(c);
  for(const c of t.mist(emps))await t.responde(c);
  for(const c of [C('F1'),C('M1')])await como(c,async p=>{await passo(p,c,'entrar e olhar a Rede',async()=>{for(const x of ['vagas','profs','clinicas','contatos'])await N.secao(p,x);});});
  await confere();}
// ao vivo (ver.js): um robô de cada vez, sem parar, enquanto a tela estiver aberta
async function movimento(o){s=o.s;nav=o.nav;pasta=path.join(__dirname,'relatorios','ao-vivo');fs.mkdirSync(pasta,{recursive:true});
  if(!fs.existsSync(path.join(DIR,'pronto'))){o.diz('Criando as 20 contas. Só na primeira vez, uns 3 minutos...');await prepara();await selos();fs.writeFileSync(path.join(DIR,'pronto'),'');}
  o.pronto();const t=turnos(Math.random);let ult='';while(!o.fim()){if(o.pausa()){await espera(1000);continue;}reg=[];erros=[];const c=t.um(emps.concat(pros).filter(x=>x.k!==ult));ult=c.k;o.agora(c);
    try{await (c.papel==='empresa'?(Math.random()<.5?t.empresa(c):t.responde(c)):t.prof(c));}catch(e){if(!o.fim())console.log('Tropeçou em '+c.k+': '+limpo(e));}
    o.agora(null);for(let i=0;i<o.folga&&!o.fim();i++)await espera(1000);}}

const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function relatorio(t,seg){const f=reg.filter(x=>!x.ok),fotos=fs.readdirSync(pasta).filter(x=>x.endsWith('.png'));const l=x=>'<tr class="'+(x.ok?'':'f')+'"><td>'+(x.ok?'PASSOU':'FALHOU')+'</td><td>'+esc(x.quem)+'</td><td>'+esc(x.oque)+'</td><td>'+esc(x.det)+'</td></tr>';
  fs.writeFileSync(path.join(pasta,'relatorio.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>'+t+'</title><style>body{font:16px system-ui;max-width:1000px;margin:24px auto;padding:0 16px;color:#172033}table{border-collapse:collapse;width:100%}td,th{padding:6px 8px;border-bottom:1px solid #dde3ee;text-align:left;vertical-align:top}.f{background:#fdecec}img{max-width:100%;border:1px solid #ccd}</style><h1>'+t+'</h1><p><b>'+(reg.length-f.length)+' passaram, '+f.length+' falharam</b>, em '+seg+' segundos. Banco de teste, dados inventados.</p>'+
    (f.length?'<h2>Falhas</h2><table>'+f.map(l).join('')+'</table>':'')+'<h2>O que os robôs fizeram</h2><table>'+Object.entries(conta).map(([k,v])=>'<tr><td>'+esc(k)+'</td><td>'+v+'</td></tr>').join('')+'</table><h2>Lista completa</h2><table>'+reg.map(l).join('')+'</table>'+
    (s.naoFeito.size?'<h2>Partes do servidor não imitadas</h2><p>'+[...s.naoFeito].map(esc).join('<br>')+'</p>':'')+fotos.map(x=>'<h3>'+x+'</h3><img loading="lazy" src="'+x+'">').join(''));return f.length;}
module.exports={movimento,DIR};
if(require.main===module)(async()=>{if(!['testes','dia'].includes(modo)){console.log('Use: node rede.js testes  |  node rede.js dia [quantos]');process.exit(2);}
  if(modo==='testes'||!fs.existsSync(path.join(DIR,'pronto'))||!fs.existsSync(path.join(DIR,'migrations.json')))fs.rmSync(DIR,{recursive:true,force:true});
  const trava=path.join(__dirname,'dados','.rodando');fs.mkdirSync(path.dirname(trava),{recursive:true});if(fs.existsSync(trava)&&Date.now()-fs.statSync(trava).mtimeMs<18e4){console.log('Os robôs já estão rodando. Se travou, rode: node limpar.js trava');process.exit(3);}fs.writeFileSync(trava,'');setInterval(()=>{try{fs.writeFileSync(trava,'');}catch(_){}},6e4).unref();
  let cod=1,b;try{b=await abre(path.join(DIR,'banco'),REPO,console.log);s=cria(b.db);nav=await N.navegador(s);const q=modo==='testes'?1:Math.min(60,Math.max(1,+process.argv[3]||1));let falhas=0;
    const pronto=path.join(DIR,'pronto');
    for(let i=0;i<q;i++){reg=[];erros=[];Object.keys(conta).forEach(k=>delete conta[k]);const t0=Date.now(),nd=new Date(t0-3*36e5).toISOString().slice(0,16).replace('T','-').replace(':','h');pasta=path.join(__dirname,'relatorios',modo+'-'+nd+(q>1?'-'+(i+1):''));fs.mkdirSync(pasta,{recursive:true});
      if(modo==='testes'){await prepara();await testes();}else{if(!fs.existsSync(pronto)){await prepara();await selos();fs.writeFileSync(pronto,'');}else if(i)await s.sql("update odo_rede_contatos set criado_em=criado_em-interval '1 day'");await dia(t0);}
      const seg=Math.round((Date.now()-t0)/1e3),f=relatorio(modo==='testes'?'Testes da Rede':'Dia dos robôs na Rede',seg);falhas+=f;
      const lin=nd+';'+modo+';'+(reg.length-f)+';'+f+';'+seg+'\n',H=path.join(__dirname,'relatorios','historico.csv');if(!fs.existsSync(H))fs.writeFileSync(H,'quando;modo;passaram;falharam;segundos\n');fs.appendFileSync(H,lin);
      console.log('\n'+(reg.length-f)+' passaram, '+f+' falharam, '+seg+' s → '+path.relative(process.cwd(),path.join(pasta,'relatorio.html')));if(s.naoFeito.size)console.log('não imitado: '+[...s.naoFeito].join(' | '));}
    cod=falhas?1:0;}catch(e){console.error('PAROU: '+(e.stack||e));try{const H=path.join(__dirname,'relatorios');fs.mkdirSync(H,{recursive:true});fs.appendFileSync(path.join(H,'historico.csv'),new Date(Date.now()-3*36e5).toISOString().slice(0,16).replace('T','-').replace(':','h')+';'+modo+';PAROU;;\n');}catch(_){}}finally{if(nav)await nav.fecha().catch(()=>{});if(b)await b.db.close().catch(()=>{});fs.rmSync(trava,{force:true});process.exit(cod);}})();
