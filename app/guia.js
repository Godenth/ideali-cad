/* Guia da Ana ("Me explica agora" do Manual): ela abre a tela, leva o cursor até cada botão e explica.
   Usado pelo Ideali CAD e pelo Ideali Odonto. Só DEMONSTRA: nunca salva, envia, cobra nem apaga.
   Guia.toca({titulo, ana, passos:[[alvo, fala, ação]], abre(), fim(), manual()})
     alvo: "seletor" ou "seletor|texto"; "-" = só fala; vazio = acha sozinha, na tela, o botão citado na fala.
     ação: função = prepara a tela antes de mostrar (ex.: pedido de exemplo) · "" mostra · "c" clica (só para abrir algo) · "t:texto" escreve um exemplo e apaga no fim. */
(function(){
var G=null,CSS='body.gui-on #upd,body.gui-on #toast,body.gui-on .audpop,body.gui-on #audpop{display:none!important}'+
'#gui{position:fixed;inset:0;z-index:100000;cursor:default}'+
'#gui .gu-m{position:fixed;border:4px solid #F97316;border-radius:12px;box-shadow:0 0 0 9999px rgba(8,10,24,.42),0 0 0 3px rgba(255,255,255,.85);pointer-events:none;transition:left .55s ease,top .55s ease,width .55s ease,height .55s ease,opacity .25s}'+
'#gui .gu-c{position:fixed;left:0;top:0;width:34px;height:34px;pointer-events:none;transition:transform .75s cubic-bezier(.4,.1,.2,1);filter:drop-shadow(0 3px 5px rgba(0,0,0,.45))}#gui .gu-c.toca svg{animation:guT .35s ease}'+
'#gui .gu-c i{position:absolute;left:-14px;top:-14px;width:36px;height:36px;border-radius:50%;border:3px solid #F97316;opacity:0}#gui .gu-c.toca i{animation:guO .5s ease}'+
'@keyframes guT{50%{transform:scale(.78)}}@keyframes guO{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.5)}}'+
'#gui .gu-b{position:fixed;left:50%;transform:translateX(-50%);width:min(560px,calc(100vw - 24px));box-sizing:border-box;background:var(--surface,#fff);color:var(--ink,#1b1830);border:1px solid var(--line,#ddd);border-radius:18px;box-shadow:0 24px 60px -12px rgba(0,0,0,.6);padding:14px 16px;display:grid;grid-template-columns:56px minmax(0,1fr);gap:4px 14px}'+
'#gui .gu-b.em{bottom:calc(16px + env(safe-area-inset-bottom,0px))}#gui .gu-b.ci{top:12px}#gui .gu-b img{width:56px;height:56px;border-radius:50%;object-fit:cover;object-position:top;grid-row:1/3;background:var(--soft,#eee)}'+
'#gui .gu-t{font-size:.8rem;color:var(--muted,#666);display:flex;justify-content:space-between;gap:10px}#gui .gu-f{margin:0;font-size:1.02rem;line-height:1.45;min-height:2.9em}'+
'#gui .gu-r{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:6px}#gui .gu-r button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid var(--line,#ddd);background:none;color:inherit;font:inherit;font-weight:700;cursor:pointer}'+
'#gui .gu-r button.p{background:#0F766E;border-color:#0F766E;color:#fff}#gui .gu-r button:focus-visible{outline:3px solid #14B8A6;outline-offset:2px}#gui .gu-p{height:4px;grid-column:1/-1;border-radius:9px;background:var(--soft,#eee);overflow:hidden}#gui .gu-p i{display:block;height:100%;background:#0F766E;transition:width .4s}'+
'@media (max-width:560px){#gui .gu-b{grid-template-columns:44px minmax(0,1fr);padding:12px}#gui .gu-b img{width:44px;height:44px}#gui .gu-r button{flex:1;padding:0 8px}}'+
'@media (prefers-reduced-motion:reduce){#gui *{transition:none!important;animation:none!important}}';
/* nada que grave, envie ou apague pode ser clicado pela Ana, mesmo que alguém escreva "c" no passo por engano */
var PROIBE=/^(salvar|criar pedido|criar meu link|registrar|enviar|mandar|cobrar|gerar|convidar|publicar vaga$|aprovad|arquivar|excluir|apagar|tirar|restaurar|resolvido|desfazer|sair|pronto|entregue|desenho feito|em maquiagem|confirmar|ler texto|anotar|lancar pagamento)/;
var LIVRE=/^(registrar pagamento|convidar laboratorio)$/;
function nz(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9/ ]+/g,' ').replace(/\s+/g,' ').trim();}
function txt(e){return e.innerText||e.value||e.getAttribute('aria-label')||'';}
function visivel(e){if(e.closest('#gui'))return false;var r=e.getBoundingClientRect();if(r.width<6||r.height<6)return false;var s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none'&&+s.opacity>.05;}
function acha(alvo,fala){var L,i;if(alvo==='-')return null;
  if(alvo){var p=alvo.split('|');L=document.querySelectorAll(p[0]);for(i=0;i<L.length;i++)if(visivel(L[i])&&(!p[1]||nz(txt(L[i])).indexOf(nz(p[1]))>=0))return L[i];return null;}
  var f=' '+fala.replace(/[^\p{L}\p{N}/ ]+/gu,' ').replace(/\s+/g,' ')+' ',m=null,t=0;L=document.querySelectorAll('button,a,summary,label,h2,h3,select,[role=tab]');
  for(i=0;i<L.length;i++){var n=txt(L[i]).trim().split('\n')[0].replace(/[^\p{L}\p{N}/ ]+/gu,' ').replace(/\s+/g,' ').trim().replace(/ \d+$/,'');if(n.length<5||n.length>40||f.indexOf(' '+n+' ')<0||!visivel(L[i]))continue;var v=n.length+(/^H/.test(L[i].tagName)?0:3);if(v>t){t=v;m=L[i];}}
  return m;}
function $(s){return document.querySelector('#gui '+s);}
function espera(ms,fn){clearTimeout(G.tm);var g=G;G.falta=ms;G.prox=fn;G.ini=Date.now();if(G.pausa)return;G.tm=setTimeout(function(){if(G===g){G.prox=null;fn();}},ms);}
function mede(e){var r=e.getBoundingClientRect(),m=$('.gu-m'),c=$('.gu-c'),b=$('.gu-b'),h=innerHeight;
  var l=Math.max(4,r.left-7),t=Math.max(4,r.top-7),w=Math.min(innerWidth-4,r.right+7)-l,a=Math.min(h-4,r.bottom+7)-t;
  m.style.opacity=1;m.style.left=l+'px';m.style.top=t+'px';m.style.width=w+'px';m.style.height=Math.max(20,a)+'px';
  c.style.transform='translate('+Math.min(innerWidth-30,l+w*.6)+'px,'+Math.min(h-34,t+Math.min(a*.6,60))+'px)';c.style.opacity=1;
  var baixo=r.top+Math.min(r.height,80)/2>h*.55;b.classList.toggle('ci',baixo);b.classList.toggle('em',!baixo);}
/* a tela rolou ou se mexeu: o destaque acompanha */
setInterval(function(){if(!G||G.acabou||!G.ult||!document.contains(G.ult)||$('.gu-m').style.opacity!=='1')return;var r=G.ult.getBoundingClientRect(),k=[r.left,r.top,r.width,r.height].map(Math.round).join();if(k!==G.pos){var c=$('.gu-c').style.opacity;G.pos=k;mede(G.ult);$('.gu-c').style.opacity=c;}},200);
function semAlvo(){$('.gu-m').style.opacity=0;$('.gu-c').style.opacity=0;}
function digita(e,s,fim,alvo){if(G.dig.every(function(d){return d[0]!==e;}))G.dig.push([e,e.value]);var i=0,g=G,p=Object.getPrototypeOf(e),d=Object.getOwnPropertyDescriptor(p,'value');
  (function vai(){if(G!==g)return;if(G.pausa){setTimeout(vai,200);return;}if(!document.contains(e)){/* a tela redesenhou o campo */var n=acha(alvo,'');if(n&&/^(INPUT|TEXTAREA)$/.test(n.tagName)){e=n;G.dig.push([e,'']);G.ult=e;mede(e);}}i++;if(i>s.length*4){fim();return;}d.set.call(e,s.slice(0,i));e.dispatchEvent(new Event('input',{bubbles:true}));if(i<s.length)setTimeout(vai,45);else if(!alvo||document.contains(e)&&e.value===s)fim();else setTimeout(vai,45);})();}
function limpaDig(){(G.dig||[]).forEach(function(d){if(!document.contains(d[0]))return;Object.getOwnPropertyDescriptor(Object.getPrototypeOf(d[0]),'value').set.call(d[0],d[1]);d[0].dispatchEvent(new Event('input',{bubbles:true}));});G.dig=[];}
function fala(t){$('.gu-f').textContent=t;$('.gu-n').textContent=(G.i+1)+' de '+G.o.passos.length;$('.gu-p i').style.width=Math.round((G.i+1)/G.o.passos.length*100)+'%';}
function passo(i){if(!G)return;var P=G.o.passos;if(i>=P.length){fim();return;}G.i=i;var p=P[i],g=G,t0=Date.now(),ler=Math.max(2800,p[1].length*62);fala(p[1]);if(typeof p[2]==='function'){try{p[2]();}catch(x){}}
  (function tenta(){if(G!==g||G.i!==i)return;var e=acha(p[0],p[1]);
    if(!e&&p[0]&&Date.now()-t0<2500){setTimeout(tenta,150);return;}
    G.log[i]=e?txt(e).trim().split('\n')[0].slice(0,30)||e.id||e.tagName:'';
    if(!e){if(!G.ult||!document.contains(G.ult)||!visivel(G.ult)){var h2=document.querySelectorAll('main h1,main h2,.main h2,#main h2'),k=0;G.ult=null;for(;k<h2.length;k++)if(visivel(h2[k])){G.ult=h2[k];break;}}if(G.ult){mede(G.ult);$('.gu-c').style.opacity=0;}else semAlvo();espera(ler,function(){passo(i+1);});return;}
    e.scrollIntoView({block:'center',inline:'nearest'});setTimeout(function(){if(G!==g||G.i!==i)return;if(!document.contains(e))e=acha(p[0],p[1])||e;mede(e);G.ult=e;var a=typeof p[2]==='string'?p[2]:'';
      if(a==='c'){var n=nz(txt(e));if(PROIBE.test(n)&&!LIVRE.test(n)&&!(e.matches&&e.matches('#pc-ov .pc-in [type=submit]'))){/* a setinha do chat só responde na tela, não envia o pedido */espera(ler,function(){passo(i+1);});return;}
        espera(Math.min(ler,3400),function(){if(!document.contains(e))e=acha(p[0],p[1]);var c=$('.gu-c');c.classList.remove('toca');void c.offsetWidth;c.classList.add('toca');setTimeout(function(){if(G!==g||G.i!==i)return;if(e)e.click();semAlvo();espera(550,function(){passo(i+1);});},330);});}
      else if(a.indexOf('t:')===0&&/^(INPUT|TEXTAREA)$/.test(e.tagName))espera(900,function(){digita(e,a.slice(2),function(){if(G===g&&G.i===i)espera(1500,function(){passo(i+1);});},p[0]);});
      else espera(ler,function(){passo(i+1);});},G.calmo?60:320);})();}
function botoes(L){$('.gu-r').innerHTML=L.map(function(b){return '<button type="button" data-gu="'+b[0]+'"'+(b[2]?' class="p"':'')+'>'+b[1]+'</button>';}).join('');}
function arruma(){limpaDig();try{if(G.o.fim)G.o.fim();}catch(e){}}
function fim(){clearTimeout(G.tm);G.prox=null;G.acabou=true;arruma();semAlvo();var b=$('.gu-b');b.classList.add('em');b.classList.remove('ci');$('.gu-f').textContent='Pronto, é assim! Eu só mostrei: não salvei nem enviei nada. Agora é com você.';$('.gu-n').textContent='Fim';
  botoes([['repete','↻ Repetir'],['manual','📖 Voltar ao manual'],['sai','Fechar',1]]);$('[data-gu=sai]').focus({preventScroll:true});}
function para(){if(!G)return;var a=G.acabou;clearTimeout(G.tm);if(!a)arruma();document.body.classList.remove('gui-on');var d=document.getElementById('gui');if(d)d.remove();G=null;}
function comeca(){G.i=0;G.log=[];G.dig=[];G.pausa=false;G.acabou=false;botoes([['sai','✕ Parar'],['pausa','❚❚ Pausar'],['segue','Próximo ›',1]]);semAlvo();var g=G;$('.gu-f').textContent='Vou te mostrar. Pode só olhar.';$('.gu-n').textContent='';
  try{G.o.abre();}catch(e){}espera(1100,function(){if(G===g)passo(0);});}
function toca(o){para();if(!document.getElementById('gui-css')){var s=document.createElement('style');s.id='gui-css';s.textContent=CSS;document.head.appendChild(s);}
  G={o:o,dig:[],calmo:matchMedia('(prefers-reduced-motion:reduce)').matches};var d=document.createElement('div');d.id='gui';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','A Ana explica: '+o.titulo);
  d.innerHTML='<div class="gu-m" style="opacity:0"></div><div class="gu-c" style="opacity:0"><i></i><svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 2l15 11.5-6.6.9 3.8 7.2-3 1.5-3.7-7.3L4 20.5z" fill="#fff" stroke="#1b1830" stroke-width="1.6" stroke-linejoin="round"/></svg></div>'+
    '<div class="gu-b em"><img alt="" src="'+o.ana+'"><div class="gu-t"><b>Ana explica: <span class="gu-tt"></span></b><span class="gu-n"></span></div><p class="gu-f" aria-live="polite"></p><div class="gu-p"><i style="width:0"></i></div><div class="gu-r"></div></div>';
  document.body.appendChild(d);document.body.classList.add('gui-on');$('.gu-tt').textContent=o.titulo;comeca();$('[data-gu=segue]').focus({preventScroll:true});}
['pointerdown','mousedown'].forEach(function(t){window.addEventListener(t,function(e){if(G&&e.isTrusted)e.stopPropagation();},true);});
window.addEventListener('click',function(e){if(!G||!e.isTrusted)return;var b=e.target.closest&&e.target.closest('[data-gu]');if(!b){if(e.target.closest&&e.target.closest('#gui'))e.stopPropagation();return;}e.stopPropagation();var a=b.getAttribute('data-gu'),o=G.o;
  if(a==='sai')para();else if(a==='repete')comeca();else if(a==='manual'){para();o.manual();}
  else if(a==='segue'){if(G.pausa){G.pausa=false;botoes([['sai','✕ Parar'],['pausa','❚❚ Pausar'],['segue','Próximo ›',1]]);}clearTimeout(G.tm);if(G.prox){var f=G.prox;G.prox=null;f();}}
  else if(a==='pausa'){G.pausa=!G.pausa;b.innerHTML=G.pausa?'▶ Continuar':'❚❚ Pausar';if(G.pausa){clearTimeout(G.tm);G.falta=Math.max(300,G.falta-(Date.now()-G.ini));}else if(G.prox)espera(G.falta,G.prox);}},true);
window.addEventListener('keydown',function(e){if(!G||!e.isTrusted)return;e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();para();return;}
  if(e.key==='Tab'){e.preventDefault();var B=[].slice.call(document.querySelectorAll('#gui [data-gu]')),i=B.indexOf(document.activeElement);if(B.length)B[(i+(e.shiftKey?-1:1)+B.length)%B.length].focus();}},true);
window.Guia={toca:toca,para:para,acha:acha,ligado:function(){return G;}};
})();
