(function(){
  var TOOTH="M24 15.5c-2.4-1.9-4.9-2.9-7.3-2.5-3.4.6-5 3.6-4.6 7.4.3 3 1.5 5.1 2.3 8 .8 3.1 1 7.4 2.6 7.9 1.8.6 2.4-2.5 3.4-5.9.6-2 1.4-3 3.6-3s3 1 3.6 3c1 3.4 1.6 6.5 3.4 5.9 1.6-.5 1.8-4.8 2.6-7.9.8-2.9 2-5 2.3-8 .4-3.8-1.2-6.8-4.6-7.4-2.4-.4-4.9.6-7.3 2.5z";
  var SHINE="M19.5 18.5c1.2-.6 2.6-.5 3.8.3";
  var CFG={
    cad:{grad:["#f472b6","#a855f7","#6d28d9"],accent:"#9d4edd",shine:"#c4b5fd",tagBg:"#7c3aed",tag:"CAD",id:"cad"},
    odonto:{grad:["#67e8f9","#0ea5e9","#075985"],accent:"#00a3e0",shine:"#bae6fd",tagBg:"#0284c7",tag:"ODONTO",id:"odonto"}
  };
  function iconSVG(kind,size,animate){
    var c=CFG[kind]||CFG.cad; var uid=c.id+"_"+Math.random().toString(36).slice(2,7);
    var gid="g_"+uid, cid="c_"+uid;
    var sh=animate?'<g class="il-shine"><rect class="il-shine-rect" x="-10" y="0" width="14" height="48" fill="#fff" opacity="0.25" clip-path="url(#'+cid+')"/></g>':'';
    var cls=animate?'il-icon il-tooth-hover':'il-icon';
    return '<svg class="'+cls+'" width="'+size+'" height="'+size+'" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">'
      +'<defs><linearGradient id="'+gid+'" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="'+c.grad[0]+'"/><stop offset="50%" stop-color="'+c.grad[1]+'"/><stop offset="100%" stop-color="'+c.grad[2]+'"/></linearGradient>'
      +'<clipPath id="'+cid+'"><rect width="48" height="48" rx="12"/></clipPath></defs>'
      +'<g class="il-icon-wrap"><g clip-path="url(#'+cid+')"><rect width="48" height="48" rx="12" fill="url(#'+gid+')"/>'
      +'<g class="il-tooth"><path d="'+TOOTH+'" fill="#fff"/></g>'
      +'<path d="'+SHINE+'" fill="none" stroke="'+c.shine+'" stroke-width="1.4" stroke-linecap="round"/>'
      +sh+'</g></g></svg>';
  }
  function wordmarkHTML(kind,animate){
    var c=CFG[kind]||CFG.cad;
    var i1cls=animate?'il-i il-i1':'il-i';
    var i2cls=animate?'il-i il-i2':'il-i';
    var rest;
    if(animate){
      rest='<span class="il-rest"><span>d</span><span>e</span><span>a</span><span>l</span></span><span class="'+i2cls+'">i</span>';
    }else{
      rest='<span>d</span><span>e</span><span>a</span><span>l</span><span class="'+i2cls+'">i</span>';
    }
    return '<span class="il-wordmark"><span class="il-word"><span class="'+i1cls+'">i</span>'+rest+'</span><span class="il-tag">'+c.tag+'</span></span>';
  }
  function renderLogo(el){
    var kind=(el.getAttribute('data-ideali')||'cad').toLowerCase();
    var size=parseInt(el.getAttribute('data-size')||'44',10);
    var animate=el.getAttribute('data-animate')==='1';
    var dark=el.getAttribute('data-theme')==='dark';
    var c=CFG[kind]||CFG.cad;
    var reduce=window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var doAnim=animate && !reduce;
    el.classList.add('ideali-logo');
    if(doAnim) el.classList.add('il-animate');
    if(dark) el.classList.add('il-dark');
    if(size<=34) el.classList.add('il-sm');
    el.style.setProperty('--il-accent', c.accent);
    el.style.setProperty('--il-tag-bg', c.tagBg);
    el.innerHTML = iconSVG(kind,size,doAnim) + wordmarkHTML(kind,doAnim);
  }
  function init(){
    var nodes=document.querySelectorAll('[data-ideali]');
    for(var i=0;i<nodes.length;i++) renderLogo(nodes[i]);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', init); else init();
  window.IdealiLogo={render:renderLogo, init:init, CFG:CFG};
})();
