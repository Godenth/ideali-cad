// Refaz os prints do Manual do sistema (Ideali Odonto) em odonto/app/manual/*.webp
// Uso: python3 -m http.server 8765 (na raiz) e depois: node tests/prints/manual-odonto.js [capítulo]
// SÓ dados inventados e SEMPRE usuário comum: o repositório é público e nada da Inove entra no manual.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const {execFileSync}=require('child_process');
const raiz=path.join(__dirname,'..','..'),dest=path.join(raiz,'odonto/app/manual'),so=process.argv[2];
const src=fs.readFileSync(path.join(__dirname,'..','empresa-pagina.teste.js'),'utf8');
const base=src.slice(src.indexOf('function injeta(dados)'),src.indexOf('function injetaMembro')).trim();
const L=760,A=430;
function dados(r){
  document.documentElement.setAttribute('data-theme','light');RL.admin=false;RL.user={id:'u-ex',email:'exemplo@exemplo.com'};RL.perfil={nome:'Alex Exemplo',prof:r.role};S.cfgOn=false;S.redeOn=false;S.negOn=false;S.role=r.role;
  S.cad=Object.assign(S.cad||{},{nome:'Alex Exemplo',prof:r.role,ok:true});
  var h=new Date(),dd=function(n){var x=new Date(h);x.setDate(x.getDate()+n);return x.toISOString();},iso=h.toISOString(),a=h.getFullYear(),m=h.getMonth()+1;
  if(!r.lab)S.neg=null;
  else{S.neg.nome='Laboratório Modelo';S.neg.rt='Alex Exemplo';S.neg.dono='Alex Exemplo';EMP.row.nome='Laboratório Modelo';
    EMP.cli=[['c1','Clínica Modelo'],['c2','Dra. Exemplo Souza'],['c3','Consultório Teste']].map(function(c,i){return {id:c[0],nome:c[1],ativo:true,whatsapp:'(11) 90000-000'+i,cidade:'Cidade Exemplo',uf:'SP',regra:i?'':'Não cimentar componente'};});EMP.carregado=true;
    var ped=function(n,c,p,t,d,st,x){return Object.assign({id:'p'+n,numero:n,cliente_id:c,paciente:p,tipo:'cad',trabalho:t,dentes:d,cor:'A2',qtd:d.length,valor:180*d.length,status:st,criado_em:dd(-3),prazo:dd(2).slice(0,10),desenho_feito:false,urgente:false},x||{});};
    PED.L=[ped(101,'c1','Maria Exemplo','Coroa',['11'],'desenho'),ped(102,'c2','João Teste','Coroa sobre implante',['36'],'desenho',{desenho_feito:true}),ped(103,'c3','Ana Modelo','Faceta',['21','22'],'producao',{enviado_inove:true}),ped(104,'c1','Carlos Exemplo','Coroa',['46'],'finalizado',{desenho_feito:true})];PED.carregado=true;PED.erro='';PED.ed=null;PED.vista='';
    FIN.M=[{id:'m1',cliente_id:'c1',ano:a,mes:m,valor_mes:1200},{id:'m2',cliente_id:'c2',ano:a,mes:m,valor_mes:640},{id:'m3',cliente_id:'c3',ano:a,mes:m,valor_mes:480}];
    FIN.P=[{id:'g1',mes_id:'m1',valor:500,data:iso.slice(0,10),criado_em:iso},{id:'g2',mes_id:'m3',valor:480,data:iso.slice(0,10),criado_em:iso}];FIN.C=[];FIN.cfg={};FIN.carregado=true;FIN.erro='';FIN.ano=a;FIN.mes=m;FIN.ed=null;try{LEIT.ok=true;LEIT.L=[];}catch(e){}}
  if(r.role==='dent')S.dent=dSeed('Exemplo');if(r.role==='asb')S.asb=aSeed('Exemplo');if(r.setor){S.corp=cSeed('Alex Exemplo',r.setor);}
  if(r.role==='dent'){LABV.L=[{id:'v1',user_id:'u-ex',lab_user_id:'lab1',lab_nome:'Laboratório Modelo',lab_local:'Cidade Exemplo / SP',status:'aceito',criado_em:iso}];LABV.carregado=true;LABV.abre=false;}
  if(r.lab){var ant=new Date(a,m-2,1);FIN.M.push({id:'m4',cliente_id:'c2',ano:ant.getFullYear(),mes:ant.getMonth()+1,valor_mes:360},{id:'m5',cliente_id:'c1',ano:ant.getFullYear(),mes:ant.getMonth(),valor_mes:250});S.neg.servs=[['Coroa · zircônia','180','5'],['Faceta · dissilicato','220','6'],['Placa de bruxismo','150','4']];S.neg.vagas=[];}
  [S.prot,S.dent,S.asb,S.stu,S.corp,S.ind].forEach(function(D){if(D)D.exemplo=false;});S.negF=null;
  S.tab[S.role]='inicio';render();}
// capítulo → [o que fazer na tela, [seletor, texto] a marcar...]
const P={
  'lab-inicio':[null,['.dkpi','desenhos CAD']],'lab-pednovo':[()=>ACT.pedEscolha(),['#pe-escolha button','Preencher pedido'],['#pe-escolha button','Digitar pedido']],
  'lab-producao':[null,['.pcol button','Desenho feito']],'lab-pedconv':[null,['.ch-bt','']],'lab-clientes':['W',['[data-act=cliNovo]','']],
  'lab-financeiro':['W',['#main button','Lançar cliente']],'lab-finpag':[()=>{FIN.aba='mes';FIN.ed='m1';render();},['#main button','Registrar pagamento']],'lab-fincob':[()=>{FIN.aba='pend';FIN.ed=null;render();},['.bia button','Cobrar']],
  'lab-empresa':[null,['button','Editar página']],'lab-equipe':['W',['[data-eq=func]','']],'lab-vagas':['W',['[data-act=vagaNova]','']],
  'prot-inicio':[null,['.dkpi','a fazer']],'prot-clientes':[null,['#main button','Criar minha empresa']],'prot-financeiro':[null,['#main button','Criar minha empresa']],'prot-empresa':[()=>{const b=[...document.querySelectorAll('button')].filter(e=>e.innerText.trim()==='Fechar'&&e.offsetWidth)[0];if(b)b.click();},['.dabas button','Minha empresa']],
  'dent-empresa':[()=>{const b=[...document.querySelectorAll('button')].filter(e=>e.innerText.trim()==='Fechar'&&e.offsetWidth)[0];if(b)b.click();},['[data-inimais]','']],'dent-inicio':[null,['#main .dkpi','no laboratório']],
  'dent-labconv':[()=>{LABV.L=[];S.labSub='labs';LABV.abre=true;render();const b=[...document.querySelectorAll('#main button')].filter(e=>e.innerText.trim()==='Laboratórios')[0];if(b)b.click();},['[data-act=labConvAbre]','']],
  'dent-labped':['W',['#main button','Novo pedido']],'dent-labfin':['W',['.fic-h','Parcial']],'dent-labpag':['W',['.pgc-chip','']],'dent-labst':['W',['#main [data-kc]','']],'dent-labmsg':[null,['.kc .ch-bt','']],'dent-pedidos':[null,['#main button','Em andamento'],['#main button','Entregues']],'dent-agenda':[null,['#main button','Agendar']],
  'asb-inicio':[null,['.dkpi','']],'asb-agenda':[null,['#main button','Agendar']],'asb-estoque':['W',['#main button','Material']],'asb-lab':['W',['#main button','Novo pedido']],
  'stu-inicio':[null,['.dkpi','']],'stu-estudos':['W',['#main button','Adicionar']],'ind-inicio':[null,['.dkpi','']],'corp-inicio':[null,['.dkpi','']],'corp-agenda':[null,['#main button','Agendar']],'corp-estoque':['W',['#main button','Material']],'corp-equipe':['W',['#main button','Convidar']],
  'geral-tabela':['W',['.neg-preco','']],'geral-pedro':[()=>{PD.pop=true;pdPinta();},['.pd-ok','']],'geral-conta':[()=>{S.cfgOn=false;S.cfgMenu=true;render();},['.cfg-m button','Minha conta']],
  'geral-rede':[()=>{PVAGAS.unshift({id:'zz1',real:1,cargo:'Ceramista',emp:'Laboratório Modelo',lugar:'Campinas / SP',det:'CLT · Presencial · Seg a sex'});render();},['button','Tenho interesse']]};
module.exports={base,dados};
if(require.main===module)(async()=>{fs.mkdirSync(dest,{recursive:true});const b=await chromium.launch(),feitos={},ruim=[];
  const PF=[{role:'prot',lab:1},{role:'prot'},{role:'dent'},{role:'asb'},{role:'stu'},{role:'ind'}].concat(['adm','atend','com','compras','mkt','rh'].map(s=>({role:'corp',setor:s})));
  for(const r of PF){const c=await b.newContext({viewport:{width:1180,height:760},deviceScaleFactor:1.5,reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(4000);p.on('dialog',d=>d.dismiss());
    await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(900);await p.evaluate('('+base+')()');
    const ini=async()=>{await p.evaluate(dados,r);await p.waitForTimeout(150);};await ini();
    const caps=await p.evaluate(()=>manCaps().map(c=>({id:c.id,k:manImgK(c)})));
    for(const cp of caps){const k=cp.k;if(!k||feitos[k]||(so&&k.indexOf(so)<0))continue;
      try{await p.evaluate(()=>{document.querySelectorAll('#pe-escolha,#marca').forEach(e=>e.remove());PD.pop=false;pdPinta();S.cfgMenu=false;try{pcFecha();}catch(e){}});await ini();
        await p.evaluate(id=>manIr(id),cp.id);await p.waitForTimeout(250);const d=P[k]||(/^(corp|ind)-/.test(k)?['W',['#main button','Adicionar']]:[]),W=d[0]==='W';if(d[0]&&!W)await p.evaluate(d[0]);await p.evaluate(k=>{guiaLimpa();if(k==='dent-labst'||k==='dent-labmsg')guiaPed('aceito','Enviado para fresagem');if(k==='dent-labfin')guiaFin('fin',true);if(k==='dent-labpag')guiaFin('pag');},k);await p.waitForTimeout(500);
        await p.evaluate(()=>document.querySelectorAll('button').forEach(e=>{if(/Clima indispon/.test(e.innerText))e.style.display='none';}));await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>/Possivelmente um extrato/.test(e.textContent)&&getComputedStyle(e).position==='fixed').forEach(e=>e.style.display='none'));const clip=await p.evaluate(({al,L,A})=>{const vis=e=>{const q=e.getBoundingClientRect();return q.width>8&&q.height>8;};
          document.querySelectorAll('#toast,.toast,[class*=neve],[class*=natal],canvas.fx,#bn3').forEach(e=>e.style.visibility='hidden');
          let E=al.map(x=>[...document.querySelectorAll(x[0])].filter(e=>vis(e)&&(x[0].indexOf('#main')||!e.closest('.appbar,.dabas'))&&(!x[1]||(e.innerText||'').includes(x[1])))[0]).filter(Boolean);const pedido=al.length;
          if(!E.length){const e=[...document.querySelectorAll('#main .btn.pri,#main button:not(.dabas button)')].filter(e=>vis(e)&&!e.closest('.dabas,.appbar'))[0];if(e)E=[e];}
          if(!E.length)return {x:0,y:0,falta:1};
          E[0].scrollIntoView({block:'center'});const R=E.map(e=>e.getBoundingClientRect()),x0=Math.min(...R.map(q=>q.left)),x1=Math.max(...R.map(q=>q.right)),y0=Math.min(...R.map(q=>q.top)),y1=Math.max(...R.map(q=>q.bottom));
          R.forEach(q=>{const m=document.createElement('div');m.id='marca';m.style.cssText='position:fixed;z-index:99999;pointer-events:none;border:4px solid #F97316;border-radius:12px;box-shadow:0 0 0 3px rgba(255,255,255,.85);left:'+(q.left-7)+'px;top:'+(q.top-7)+'px;width:'+(q.width+14)+'px;height:'+(q.height+14)+'px;box-sizing:border-box';document.body.appendChild(m);});
          return {x:L>1000?0:Math.max(0,Math.min(innerWidth-L,(x0+x1)/2-L/2)),y:Math.max(0,Math.min(innerHeight-A,(y0+y1)/2-A/2)),falta:pedido&&E.length<pedido?1:0};},{al:d.slice(1),L:W?1180:L,A:W?668:A});
        if(clip.falta)ruim.push(k);
        const png='/tmp/m-'+k+'.png';await p.screenshot({path:png,clip:{x:clip.x,y:clip.y,width:W?1180:L,height:W?668:A}});feitos[k]=1;
        execFileSync('python3',['-c','import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGB").resize((1140,645),Image.LANCZOS).save(sys.argv[2],"WEBP",quality=78,method=6)',png,path.join(dest,k+'.webp')]);
      }catch(e){ruim.push(k+' ERRO '+e.message.slice(0,120));}}
    await c.close();}
  await b.close();console.log(Object.keys(feitos).length+' prints: '+Object.keys(feitos).join(' '));if(ruim.length)console.log('CONFERIR: '+ruim.join(' | '));})();
