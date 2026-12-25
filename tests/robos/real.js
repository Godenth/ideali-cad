// Robôs no Ideali DE VERDADE, visíveis só para a master (atualização 114). Um de cada vez, com calma, enquanto a janela estiver aberta.
const fs=require('fs'),path=require('path');const N=require('./navegador'),{L}=require('./contas'),{MAIS,frase}=require('./contas-mais');const A=N.A;
const espera=ms=>new Promise(z=>setTimeout(z,ms)),um=a=>a[Math.floor(Math.random()*a.length)],mist=a=>a.map(x=>[Math.random(),x]).sort((x,y)=>x[0]-y[0]).map(x=>x[1]);
const QUER={clinica:['Dentista','ASB / TSB','Corporativo'],lab:['Protético'],dental:['Indústria e comércio','Corporativo'],escola:['Corporativo','Estudante']},NOMES=L.concat(MAIS).map(c=>c.emp).filter(Boolean);
const contatos=p=>p.evaluate(async()=>{const r=await SB.rpc('odo_rede_meus_contatos');if(r.error)throw new Error(r.error.message);return r.data||[];});
// profissional (ou dono que também trabalha por fora) procurando vaga: primeiro a da master, depois a do mesmo cargo
async function procura(p,c,cabe,fiz){const V=mist(await p.evaluate(a=>todasVagas().filter(x=>x.a===a&&/^VG/.test(x.v.id)&&!(S.rede.vint||{})[x.v.id]).map(x=>({id:x.v.id,cargo:x.v.cargo,emp:x.v.emp})),c.prof==='Estudante'?'Estágio':c.prof)),n=v=>(NOMES.includes(v.emp)?2:0)+(v.cargo===c.cargo?0:1);V.sort((a,b)=>n(a)-n(b));
  for(const v of V.slice(0,Math.max(0,Math.min(cabe,1+Math.floor(Math.random()*2)))))await fiz('se interessou pela vaga de '+v.cargo+' da empresa '+v.emp,()=>A.interesse(p,v.id));}
async function turno(nav,c,senha,diz){const p=await nav.abre(),fiz=async(t,f)=>{await f();diz((c.emp||c.nome)+' '+t);};try{
    await N.entra(p,Object.assign({},c,{senha}));
    // trava: sem a 114 no banco, ou com conta que não é robô, não faz nada
    if(!await p.evaluate(async()=>{const r=await SB.rpc('odo_sou_robo');return !r.error&&r.data===true;}))throw Object.assign(new Error('O banco não reconhece '+c.k+' como robô. Rode a 114 e o robos-no-ideali.sql.'),{fatal:true});
    const C=await contatos(p);let cabe=18-C.filter(x=>x.lado==='enviado'&&Date.now()-new Date(x.criado_em)<864e5).length;
    for(const x of C.filter(x=>x.lado==='recebido'&&x.status==='enviado').slice(0,3)){const sim=Math.random()<.7;await fiz(sim?'aceitou um contato':'recusou um contato',()=>A.responde(p,x.id,sim));}
    if(c.papel==='empresa'){const V=await p.evaluate(()=>S.neg.vagas.map(v=>({id:v.id,cargo:v.cargo})));
      if(V.length>2&&Math.random()<.6)await fiz('tirou do ar a vaga de '+V[V.length-1].cargo,()=>A.tira(p,V[V.length-1].id));
      if(V.length<2||(V.length<4&&Math.random()<.35)){let v;await A.publica(p,frase(c.tipo)).then(x=>v=x);diz(c.emp+' publicou uma vaga de '+v.cargo);}
      else if(Math.random()<.2)await fiz('mudou uma vaga',()=>A.edita(p,V[0].id,'Entrevistas às '+um(['segundas','terças','quartas'])+', às '+(8+Math.floor(Math.random()*9))+'h'));
      if(cabe>0&&Math.random()<.4&&await p.evaluate(()=>!!VF.M&&VF.M.status==='aprovada')){const P=await p.evaluate(a=>REDE_PROFS.filter(x=>!x.pre&&a.includes(x.prof)&&!(S.rede.cont||{})[x.id]).map(x=>x.id),QUER[c.tipo]);if(P.length){await fiz('chamou um profissional',()=>A.contato(p,um(P)));cabe--;}}
      if(c.tambem&&Math.random()<.3)await procura(p,c,cabe,fiz);}
    else if(c.papel==='prof'){await procura(p,c,cabe,fiz);
      if(cabe>3&&Math.random()<.15){const E=await p.evaluate(()=>[].concat(REDE_EMP.labs,REDE_EMP.clinicas,REDE_EMP.comercio).filter(e=>!e.pre&&/^E\d/.test(e.id)&&!(S.rede.cont||{})[e.id]).map(e=>e.id));if(E.length)await fiz('pediu contato com uma empresa',()=>A.contato(p,um(E)));}}
    return p.erros;}finally{await p.context().close();}}
module.exports={turno};
if(require.main===module)(async()=>{const P=path.join(__dirname,'dados','senhas-real.json');if(!fs.existsSync(P)){console.log('Falta preparar. Rode antes o 5-preparar-robos-no-ideali.bat.');process.exit(2);}
  const S=JSON.parse(fs.readFileSync(P,'utf8')),X=L.concat(MAIS).filter(c=>c.papel!=='master'&&c.papel!=='func'&&S[c.k]),nav=await N.navegador(null),lado=Math.min(4,+process.env.LADO||(X.length>30?3:1)),pausa=Math.max(60,+process.env.PAUSA||120),D=path.join(__dirname,'relatorios');fs.mkdirSync(D,{recursive:true});
  const diz=t=>{const l=new Date().toLocaleString('pt-BR')+'  '+t;console.log(l);fs.appendFileSync(path.join(D,'ideali-de-verdade.txt'),l+'\n');};console.log(X.length+' robôs trabalhando no Ideali, '+lado+' por vez. Só a conta master vê. Para parar, feche esta janela.\n');let seg=0,fila=[];
  // cada volta passa por todos, embaralhados: empresas e pessoas misturadas
  const prox=()=>{if(!fila.length)fila=mist(X);return fila.pop();};
  const para=async t=>{diz('PAROU'+t);await nav.fecha().catch(()=>{});process.exit(1);};
  const anda=async i=>{await espera(i*8000);for(;;){const c=prox();try{const e=await turno(nav,c,S[c.k].senha,diz);seg=0;e.forEach(x=>diz('ERRO NA TELA de '+(c.emp||c.nome)+': '+x));}catch(e){diz('FALHOU '+(c.emp||c.nome)+': '+String(e.message).split('\n')[0]);if(e.fatal)return para('');if(++seg>=6)return para(': 6 falhas seguidas. Confira a internet.');}
    await espera(pausa*(.7+Math.random()*.6)*1000);}};
  for(let i=0;i<lado;i++)anda(i);})();
