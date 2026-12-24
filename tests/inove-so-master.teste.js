// REGRA DO DONO: Inove e comissão são do negócio particular dele. Só a conta master (RL.admin) vê; usuário comum, nunca.
// Uso: python3 -m http.server 8765 (na raiz) e depois: node tests/inove-so-master.teste.js. Nomes e valores fictícios.
const {chromium}=require('playwright');
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'empresa-pagina.teste.js'),'utf8');
const base=src.slice(src.indexOf('function injeta(dados)'),src.indexOf('function injetaMembro')).trim();
let falhas=0,n=0;const ok=(c,t)=>{n++;if(!c)falhas++;console.log((c?'ok   ':'FALHOU ')+t);};
function dados(adm){
  RL.admin=adm;var h=new Date(),iso=h.toISOString(),a=h.getFullYear(),m=h.getMonth()+1,pm=m===1?12:m-1,pa=m===1?a-1:a;
  EMP.cli=[{id:'c1',nome:'Clínica Fictícia',ativo:true,whatsapp:'11999990000'}];
  var ped=(id,st,x)=>Object.assign({id:id,numero:id.slice(1),cliente_id:'c1',paciente:'Pessoa Teste',tipo:'cad',trabalho:'Coroa',dentes:['11'],qtd:1,valor:100,status:st,criado_em:iso,prazo:iso.slice(0,10),desenho_feito:true,sem_comissao:true,urgente:false},x||{});
  PED.L=[ped('p1','desenho'),ped('p2','producao',{enviado_inove:true}),ped('p3','desenho',{desenho_feito:false}),ped('p4','finalizado')];PED.carregado=true;PED.erro='';
  FIN.M=[{id:'m1',cliente_id:'c1',ano:a,mes:m,valor_mes:1000,extrato_path:'x/e.pdf'},{id:'m2',cliente_id:'c1',ano:pa,mes:pm,valor_mes:500}];
  FIN.P=[{id:'g1',mes_id:'m1',valor:300,data:iso.slice(0,10),comprovante_path:'x/a.pdf',criado_em:iso}];FIN.C=[];FIN.cfg={comissao_pct:10,chave_pix:'',msg_cobranca:''};FIN.carregado=true;FIN.erro='';FIN.ano=a;FIN.mes=m;
  LEIT.ok=true;LEIT.L=[];S.redeOn=false;S.cfgOn=false;render();}
function texto(){var o=[document.body.innerText];document.querySelectorAll('[title],[placeholder],[aria-label],[alt]').forEach(e=>['title','placeholder','aria-label','alt'].forEach(k=>o.push(e.getAttribute(k)||'')));return o.join('\n');}
const RX=/inove|\bi9\b|sem comiss|gerar comiss|comissão|prova de leitura|\bMari\b/i;
const acha=t=>{t=t.replace(/Fixo \+ comissão/g,'');const m=RX.exec(t);return m?t.slice(Math.max(0,m.index-50),m.index+40).replace(/\n/g,' '):'';};
(async()=>{const b=await chromium.launch();
  for(const adm of [false,true]){
    const p=await (await b.newContext({viewport:{width:1366,height:900}})).newPage();const er=[];p.on('pageerror',e=>er.push(e.message));p.on('dialog',d=>d.dismiss());
    await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(1200);await p.evaluate('('+base+')()');await p.evaluate(dados,adm);await p.waitForTimeout(500);
    const visto={};const ve=async(nome,fn,arg)=>{try{await p.evaluate(fn,arg);}catch(e){er.push(nome+': '+e.message);}await p.waitForTimeout(120);visto[nome]=acha(await p.evaluate(texto));};
    for(const t of ['inicio','producao','clientes','equipe','vagas','agentes','inove'])await ve(t,t=>{FIN.ed=null;S.tab.prot=t;render();},t);
    await ve('pedidos em lista',()=>{S.tab.prot='producao';PED.vista='lista';render();});await p.evaluate(()=>{PED.vista='';});
    for(const f of ['mes','pend','hist','leit','cfg','inad'])await ve('financeiro '+f,f=>{S.tab.prot='financeiro';FIN.ed=null;FIN.aba=f;render();},f);
    await ve('mês do cliente',()=>{FIN.aba='mes';FIN.ed='m1';render();});
    await ve('editar pedido',()=>{FIN.ed=null;S.tab.prot='producao';PED.ed=Object.assign({},PED.L[0]);render();});
    await ve('e-mail do pedido',()=>{PED.ed=null;render();exoMailAbre(PED.L[0]);document.body.appendChild(Object.assign(document.createElement('pre'),{id:'tmp',textContent:document.getElementById('exm-co').value+document.getElementById('exm-as').value}));});
    const mail=await p.evaluate(()=>{const t=document.getElementById('tmp').textContent;document.getElementById('tmp').remove();document.getElementById('exo-mail').remove();return t;});
    const os=await p.evaluate(()=>{const o=[],f=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t){o.push(t);return f.apply(this,arguments);};osPdfCanvas(PED.L[0]);CanvasRenderingContext2D.prototype.fillText=f;return o.join('\n');});visto['ordem de serviço']=acha(os);
    for(const c of ['conta','empresa','tabela','armaz','espelho'])await ve('config '+c,c=>{S.cfgOn=true;S.cfgAba=c;render();},c);
    await ve('menu da conta',()=>{S.cfgMenu=true;render();document.body.insertAdjacentHTML('beforeend','<div id="tmp">'+cfgMenuHtml(PN())+'</div>');});await p.evaluate(()=>{document.getElementById('tmp').remove();S.cfgMenu=false;S.cfgOn=false;render();});
    await ve('avisos',()=>{inoAvisaComp(FIN.M[0],10,'2024-01-01','x','zz');inoAvTick();pedMuda=function(){};ACT.pedDesFeito('p3');});
    const extra=await p.evaluate(()=>({pix:comproRows().length,av:!!document.getElementById('ino-aviso'),lembrete:!!document.querySelector('.elb-ban')||!!elbBanner(),pedido:pedNx(PED.L[0])[1]}));
    if(!adm){Object.keys(visto).forEach(k=>ok(!visto[k],'comum · '+k+(visto[k]?' → '+visto[k]:'')));
      ok(extra.pix===0,'comum: nenhum Pix do dono nos recebimentos');ok(!extra.av&&!extra.lembrete,'comum: sem aviso da Inove e sem "já chegaram os extratos?"');ok(/Enviar para fresagem/.test(extra.pedido),'comum: o botão vira "Enviar para fresagem"');
      ok(!/Ideali Lab/i.test(mail+os)&&/Lab Teste/i.test(mail)&&/LAB TESTE/.test(os),'comum: e-mail e ordem de serviço saem com o nome do laboratório dele');
      await p.evaluate(()=>{FIN.aba='cfg';FIN.ed=null;S.tab.prot='financeiro';render();});const cf=await p.evaluate(()=>{let g=null;const f=SB.from;SB.from=t=>{const o=f(t);o.upsert=x=>{g=x;return o;};return o;};ACT.finCfgSalva();SB.from=f;return g&&!('comissao_pct' in g)&&!('resumo_ativo' in g)&&'chave_pix' in g&&!/resumo di/i.test(document.getElementById('main').innerText);});ok(cf,'comum: ajustes salvam sem mexer na comissão, e sem o resumo diário que não funciona');
    }else{ok(['producao','inove','financeiro mes','financeiro hist','financeiro leit','financeiro cfg','editar pedido','e-mail do pedido','ordem de serviço'].every(k=>visto[k]),'master: continua vendo tudo da Inove e da comissão');
      ok(extra.pix===4&&/Enviar para Inove/.test(extra.pedido)&&extra.lembrete,'master: Pix, botão e lembrete iguais a antes');ok(/Mari/.test(mail)&&/Ideali Lab/.test(mail),'master: e-mail igual a antes');}
    ok(!er.length,(adm?'master':'comum')+': sem erro na tela'+(er.length?' → '+er.join(' | '):''));await p.close();}
  await b.close();console.log(falhas?falhas+' FALHA(S) de '+n:'TUDO PASSOU ('+n+' conferências)');process.exit(falhas?1:0);})();
