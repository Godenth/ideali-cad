// Conta de exemplo do Ideali CAD para os prints e o teste do manual. SÓ dados inventados; usuário comum.
const {preparar}=require('../banco-de-mentira');
const d=n=>{const x=new Date();x.setDate(x.getDate()+n);return x.toISOString().slice(0,10);};
function banco(){const P=[],ped=(n,c,p,e,s,r,x)=>P.push(Object.assign({id:'p'+n,user_id:'u1',numero:n,cliente_id:c,paciente:p,elementos:e,tipo_trabalho_id:'t1',valor:45*e.length,status:s,recebido_em:d(-r),prazo:d(4-r),urgente:false,cancelado_em:null,deleted_at:null,itens:e.map(k=>({d:k,t:'t1'})),extras:[],ajustes:0,criado_em:d(-r)+'T10:00:00Z'},x||{}));
  ped(140,'c1','Maria Exemplo',[11],'entrada',0);ped(139,'c2','João Teste',[21,22],'entrada',1);ped(138,'c3','Ana Modelo',[36],'pendente',2);ped(137,'c1','Carlos Exemplo',[46],'aprovacao',2);ped(136,'c2','Paula Teste',[14],'finalizado',3,{enviado_em:d(-1)});
  for(let i=0;i<34;i++)ped(135-i,['c1','c2','c3','c4'][i%4],'Paciente '+(i+1),i%3?[11]:[11,21],i<6?'finalizado':'arquivado',5+i*4,{enviado_em:d(-3-i*4),finalizado_em:d(-3-i*4)});
  P[9].deleted_at=d(-1)+'T10:00:00Z';
  const c=(id,nome,tipo)=>({id,user_id:'u1',nome,telefone:'1190000000'+id[1],tipo,deleted_at:null});
  return {perfis:[{user_id:'u1',nome:'Alex Exemplo',telefone:'11900000000',tipo_chave_pix:'email',chave_pix:'exemplo@exemplo.com',nome_recebedor:'Alex Exemplo',preferencias:{equipe:'ok',boas:'ok',onb:'ok',tutOff:true},deleted_at:null}],assinaturas:[{user_id:'u1',plano:'basico',status:'teste'}],
    clientes:[c('c1','Clínica Modelo','dentista'),c('c2','Dra. Exemplo Souza','dentista'),c('c3','Laboratório Teste','laboratorio'),c('c4','Dr. Modelo Lima','dentista')],
    tipos_trabalho:[{id:'t1',user_id:'u1',nome:'Coroa unitária',forma:'elemento',valor_padrao:45,ativo:true,deleted_at:null},{id:'t2',user_id:'u1',nome:'Placa de bruxismo',forma:'unidade',valor_padrao:60,ativo:true,deleted_at:null}],precos_cliente:[],faixas_desconto:[],dentistas:[],
    pagamentos:[{id:'g1',user_id:'u1',cliente_id:'c1',valor:180,data:d(-2),forma:'pix',deleted_at:null,pedidos:[]}],pedidos:P};}
async function abre(p,o){o=o||{};await preparar(p,{usuario:{id:'u1',email:'exemplo@exemplo.com'},db:banco(),rpc:o.master?{sou_admin:true}:{}});await p.goto('http://localhost:'+(process.env.PORT||8765)+'/app/');
  await p.waitForFunction(()=>window.S&&S.sessao&&window.ui&&ui.dadosOk,null,{timeout:15000});await p.waitForTimeout(500);
  await p.evaluate(t=>{document.documentElement.setAttribute('data-theme',t);S.prefs.tutOff=true;ui.tour=null;agendaSync=function(){};save=function(){};tutChecar=function(){};},o.tema||'light');await limpa(p);}
const limpa=p=>p.evaluate(()=>{try{if(ui.sheet)closeSheet();}catch(e){}try{if(ui.tut)tutFecha();}catch(e){}['tut','upd','man','aj-pop'].forEach(i=>{var e=document.getElementById(i);if(e)e.remove();});var s=document.getElementById('sheet');if(s)s.innerHTML='';ui.ddOpen=null;});
module.exports={abre,limpa,banco};
