// Manual do sistema no Ideali CAD: "?" do topo, menu do celular, capítulos, imagens, pesquisa. Dados inventados.
// python3 -m http.server 8765 na raiz; node tests/manual-cad.teste.js
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');const {abre,limpa}=require('./prints/dados-cad');
const saida=path.join(__dirname,'saida');fs.mkdirSync(saida,{recursive:true});let falhas=0,tot=0;const errs=[];const ok=(c,t)=>{tot++;if(!c){falhas++;console.log('FALHOU '+t);}else console.log('ok   '+t);};
(async()=>{const b=await chromium.launch();
for(const w of [1366,375])for(const o of [{tema:'light'},{tema:'dark'},{tema:'light',master:true}]){const n=w+' '+o.tema+(o.master?' master':'');const p=await (await b.newContext({viewport:{width:w,height:800},reducedMotion:'reduce'})).newPage();p.setDefaultTimeout(5000);
  p.on('pageerror',e=>{if(!/THREE/.test(e.message))errs.push(n+': '+e.message);});
  try{await abre(p,o);await p.evaluate(()=>{ui.tab='clientes';render();});await p.waitForTimeout(2500);await limpa(p);await p.addStyleTag({content:'.tut-q{animation:none!important}'});
    const temQ=await p.$eval('.tut-q',x=>!!x.offsetWidth);
    if(temQ){await p.click('.tut-q');ok(!!(await p.$('#aj-pop')),n+': "?" abre a dica');await p.waitForTimeout(250);
      ok(await p.$eval('#aj-pop',x=>{const r=x.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;}),n+': dica cabe na tela');await p.screenshot({path:path.join(saida,'cad-dica-'+n.replace(/ /g,'-')+'.png')});
      await p.keyboard.press('Escape');ok(!(await p.$('#aj-pop')),n+': Esc fecha a dica');
      await p.click('.tut-q');await p.mouse.click(4,790);ok(!(await p.$('#aj-pop')),n+': clicar fora fecha');await limpa(p);
      await p.click('.tut-q');await p.click('[data-man=abre]');ok(await p.$eval('#man [aria-current]',x=>x.dataset.v)==='clientes',n+': o manual abre no capítulo da tela');await p.keyboard.press('Escape');}
    await p.evaluate(()=>openSheet(fMenuCel));await p.click('#sheet [data-man=menu]');ok(!!(await p.$('#man article')),n+': menu do celular abre o manual');
    await p.click('#man [data-v=pednovo]');await p.waitForFunction(()=>{const i=document.querySelector('.man-img img');return i&&i.complete&&i.naturalWidth>0;});await p.waitForTimeout(300);await p.screenshot({path:path.join(saida,'cad-manual-'+n.replace(/ /g,'-')+'.png')});
    ok(await p.evaluate(()=>{const x=document.querySelector('.man');return document.documentElement.scrollWidth<=innerWidth+1&&x.scrollWidth<=x.clientWidth+1;}),n+': não estoura a largura');
    await p.click('.man-img');ok(!!(await p.$('#man-zoom')),n+': imagem amplia');await p.keyboard.press('Escape');ok(!(await p.$('#man-zoom'))&&!!(await p.$('#man')),n+': Esc fecha só a imagem');
    const R=await p.evaluate(async()=>({falta:(await Promise.all(MAN_CAPS.filter(c=>c.img!==0).map(c=>fetch('manual/'+c.id+'.webp').then(r=>r.ok?'':c.id)))).filter(Boolean),ids:new Set(MAN_CAPS.map(c=>c.id)).size===MAN_CAPS.length,sem:MENU.slice(0,2).reduce((a,g)=>a.concat(g[1]),[]).map(x=>x[0]).filter(t=>t!=='marketing'&&!MAN_CAPS.some(c=>manTab(c)===t)),tx:JSON.stringify(MAN_CAPS)}));
    ok(!R.falta.length&&R.ids,n+': toda imagem existe '+R.falta);ok(!R.sem.length,n+': toda tela tem capítulo '+R.sem);ok(!/inove|comiss|valuation|\bi9\b/i.test(R.tx),n+': nada da Inove nem do Admin');
    await p.fill('#man-q','pix');ok(/Cobrar quem/.test(await p.$eval('#man-b',x=>x.innerText)),n+': pesquisa');await p.fill('#man-q','xyzxyz');ok(/Não achei/.test(await p.$eval('#man-b',x=>x.innerText)),n+': pesquisa vazia avisa');await p.keyboard.press('Escape');ok(!(await p.$('#man')),n+': Esc fecha o manual');
    for(const c of await p.evaluate(()=>MAN_CAPS.map(c=>({id:c.id,t:manTab(c),a:c.a||'',f:manFechada(c)})))){await limpa(p);await p.evaluate(id=>manAbre(id),c.id);const bt=await p.$('.man-ir');if(!c.t||c.f){ok(!bt,n+': '+c.id+' sem botão');continue;}
      await bt.click();await p.waitForTimeout(80);const r=await p.evaluate(()=>({t:ui.tab,s:!!(document.querySelector('#sheet')||{}).innerHTML}));ok(r.t===c.t&&(!c.a||r.s),n+': '+c.id+' abre a tela'+(r.t===c.t?'':' (foi para '+r.t+')'));}
  }catch(e){ok(false,n+': '+e.message.slice(0,900));}await p.context().close();}
ok(!errs.length,'sem erro de JavaScript '+[...new Set(errs)].join(' | ').slice(0,400));await b.close();console.log(falhas?falhas+' FALHA(S)':'TUDO PASSOU ('+tot+')');process.exit(falhas?1:0);})();
