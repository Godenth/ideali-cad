// Robôs no Ideali DE VERDADE, visíveis só para a master (atualização 114). Um de cada vez, com calma, enquanto a janela estiver aberta.
const fs=require('fs'),path=require('path');const N=require('./navegador'),{L,FRASES}=require('./contas');const A=N.A;
const espera=ms=>new Promise(z=>setTimeout(z,ms)),um=a=>a[Math.floor(Math.random()*a.length)],mist=a=>a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const QUER={clinica:['Dentista','ASB / TSB','Corporativo'],lab:['Protético'],dental:['Corporativo','ASB / TSB'],escola:['Corporativo','Estudante']},NOMES=L.map(c=>c.emp).filter(Boolean);
const contatos=p=>p.evaluate(async()=>{const r=await SB.rpc('odo_rede_meus_contatos');if(r.error)throw new Error(r.error.message);return r.data||[];});
async function turno(nav,c,senha,diz){const p=await nav.abre(),fiz=async(t,f)=>{await f();diz((c.emp||c.nome)+' '+t);};try{
    await N.entra(p,Object.assign({},c,{senha}));
    // trava: sem a 114 no banco, ou com conta que não é robô, não faz nada
    if(!await p.evaluate(async()=>{const r=await SB.rpc('odo_sou_robo');return !r.error&&r.data===true;}))throw Object.assign(new Error('O banco não reconhece '+c.k+' como robô. Rode a 114 e o robos-no-ideali.sql.'),{fatal:true});
    const C=await contatos(p);let cabe=18-C.filter(x=>x.lado==='enviado'&&Date.now()-new Date(x.criado_em)<864e5).length;
    for(const x of C.filter(x=>x.lado==='recebido'&&x.status==='enviado').slice(0,3)){const sim=Math.random()<.7;await fiz(sim?'aceitou um contato':'recusou um contato',()=>A.responde(p,x.id,sim));}
    if(c.papel==='empresa'){const V=await p.evaluate(()=>S.neg.vagas.map(v=>({id:v.id,cargo:v.cargo})));
      if(V.length>2&&Math.random()<.6)await fiz('tirou do ar a vaga de '+V[V.length-1].cargo,()=>A.tira(p,V[V.length-1].id));
      if(V.length<2||(V.length<4&&Math.random()<.35)){let v;await A.publica(p,um(FRASES[c.tipo])).then(x=>v=x);diz(c.emp+' publicou uma vaga de '+v.cargo);}
      else if(Math.random()<.2)await fiz('mudou uma vaga',()=>A.edita(p,V[0].id,'Entrevistas às '+um(['segundas','terças','quartas'])+', às '+(8+Math.floor(Math.random()*9))+'h'));
      if(cabe>0&&Math.random()<.4&&await p.evaluate(()=>!!VF.M&&VF.M.status==='aprovada')){const P=await p.evaluate(a=>REDE_PROFS.filter(x=>!x.pre&&a.includes(x.prof)&&!(S.rede.cont||{})[x.id]).map(x=>x.id),QUER[c.tipo]);if(P.length)await fiz('chamou um profissional',()=>A.contato(p,um(P)));}}
    else if(c.papel==='prof'){const V=mist(await p.evaluate(a=>todasVagas().filter(x=>x.a===a&&!(S.rede.vint||{})[x.v.id]).map(x=>({id:x.v.id,cargo:x.v.cargo,emp:x.v.emp})),c.prof==='Estudante'?'Estágio':c.prof)).sort((a,b)=>NOMES.includes(a.emp)-NOMES.includes(b.emp)); // a vaga do dono vem primeiro
      for(const v of V.slice(0,Math.max(0,Math.min(cabe,1+Math.floor(Math.random()*2)))))await fiz('se interessou pela vaga de '+v.cargo+' da empresa '+v.emp,()=>A.interesse(p,v.id));
      if(cabe>3&&Math.random()<.15){const E=await p.evaluate(()=>[].concat(REDE_EMP.labs,REDE_EMP.clinicas,REDE_EMP.comercio).filter(e=>!e.pre&&/^E\d/.test(e.id)&&!(S.rede.cont||{})[e.id]).map(e=>e.id));if(E.length)await fiz('pediu contato com uma empresa',()=>A.contato(p,um(E)));}}
    return p.erros;}finally{await p.context().close();}}
module.exports={turno};
if(require.main===module)(async()=>{const P=path.join(__dirname,'dados','senhas-real.json');if(!fs.existsSync(P)){console.log('Falta preparar. Rode antes o 5-preparar-robos-no-ideali.bat.');process.exit(2);}
  const S=JSON.parse(fs.readFileSync(P,'utf8')),X=L.filter(c=>c.papel!=='master'&&c.papel!=='func'),nav=await N.navegador(null),pausa=Math.max(60,+process.env.PAUSA||120),D=path.join(__dirname,'relatorios');fs.mkdirSync(D,{recursive:true});
  const diz=t=>{const l=new Date().toLocaleString('pt-BR')+'  '+t;console.log(l);fs.appendFileSync(path.join(D,'ideali-de-verdade.txt'),l+'\n');};console.log('Robôs trabalhando no Ideali. Só a conta master vê. Para parar, feche esta janela.\n');let seg=0;
  // começa com as empresas, para já ter vaga; depois sorteia sem parar
  for(let i=0,fila=mist(X.filter(c=>c.papel==='empresa')).concat(mist(X.filter(c=>c.papel==='prof')));;i++){const c=i<fila.length?fila[i]:um(X);
    try{const e=await turno(nav,c,S[c.k].senha,diz);seg=0;e.forEach(x=>diz('ERRO NA TELA de '+c.k+': '+x));}catch(e){diz('FALHOU '+c.k+': '+String(e.message).split('\n')[0]);if(e.fatal||++seg>=5){diz('PAROU'+(e.fatal?'':': 5 falhas seguidas. Confira a internet.'));await nav.fecha();process.exit(1);}}
    await espera((i<fila.length?15:pausa)*1000);}})();
