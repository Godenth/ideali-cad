// Botão da conta master que guarda na pasta privada os comprovantes que estavam no site. Banco e arquivos de mentira.
// Uso: python3 -m http.server 8765 (na raiz) e depois: node tests/pix-guarda.teste.js
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const e=fs.readFileSync(path.join(__dirname,'empresa-pagina.teste.js'),'utf8'),t=fs.readFileSync(path.join(__dirname,'inove-so-master.teste.js'),'utf8');
const base=e.slice(e.indexOf('function injeta(dados)'),e.indexOf('function injetaMembro')).trim(),dados=t.slice(t.indexOf('function dados('),t.indexOf('function texto()')).trim();
let falhas=0,n=0;const ok=(c,x)=>{n++;if(!c)falhas++;console.log((c?'ok   ':'FALHOU ')+x);};
(async()=>{const b=await chromium.launch(),p=await (await b.newContext({viewport:{width:1366,height:900}})).newPage(),er=[];p.on('pageerror',x=>er.push(x.message));
  await p.route('**/comprovantes/*.pdf',r=>r.fulfill({status:200,contentType:'application/pdf',body:'%PDF-1.4 '+'x'.repeat(900)}));
  await p.goto('http://localhost:8765/odonto/app/');await p.waitForTimeout(1200);await p.evaluate('('+base+')()');await p.evaluate('('+dados+')(false)');
  await p.evaluate(()=>{COMPRO_INOVE=[1,2,3,4].map(i=>({arq:'comprovantes/t'+i+'.pdf',data:'2024-0'+(i+2)+'-10',valor:100*i,tx:'T'+i}));
    window.B={linhas:[],arq:{},falha:0};var f0=SB.from,s0=SB.storage.from;
    SB.from=t=>{if(t!=='odo_fin_comissoes')return f0(t);var op,row,id;var o={insert:r=>{op='i';row=r;return o;},update:r=>{op='u';row=r;return o;},select:()=>o,eq:(k,v)=>{if(k==='id')id=v;return o;},single:()=>{var l;if(op==='i'){l=Object.assign({id:'L'+B.linhas.length},row);B.linhas.push(l);}else{l=B.linhas.find(x=>x.id===id);if(l)Object.assign(l,row);}return Promise.resolve({data:l&&JSON.parse(JSON.stringify(l)),error:null});}};return o;};
    SB.storage.from=k=>Object.assign({},s0(k),{upload:(c,f)=>{if(B.falha&&Object.keys(B.arq).length>=B.falha)return Promise.resolve({error:{message:'x'}});B.arq[c]=f;return Promise.resolve({data:{},error:null});},download:c=>Promise.resolve({data:B.arq[c],error:null})});
    S.tab.prot='financeiro';FIN.ed=null;FIN.aba='hist';render();});
  ok(!(await p.$('.pixg')),'usuário comum não vê o botão');await p.evaluate(()=>ACT.pixGuarda());await p.waitForTimeout(200);ok(await p.evaluate(()=>!B.linhas.length),'usuário comum não consegue nem chamando a ação');
  await p.evaluate(()=>{RL.admin=true;B.falha=2;render();});const tot=()=>p.evaluate(()=>{var R=comMeses();return JSON.stringify([R.keys.map(k=>[k,R.M[k].rec]),finComPend()]);});const antes=await tot();
  ok(/4 comprovantes/.test(await p.$eval('.pixg',x=>x.innerText)),'master vê o botão com os 4');await p.waitForTimeout(3500);await p.screenshot({path:path.join(__dirname,'saida','pix-guarda.png')});
  await p.click('[data-act="pixGuarda"]');await p.waitForFunction(()=>!PIXG.busy);ok(await p.evaluate(()=>pixFalta().length===2)&&(await tot())===antes,'falha no meio: guarda o que deu e o total não muda');
  await p.evaluate(()=>{B.falha=0;});await p.click('[data-act="pixGuarda"]');await p.waitForFunction(()=>!PIXG.busy);
  const f=await p.evaluate(()=>[B.linhas.length,Object.keys(B.arq).every(c=>c.indexOf(RL.user.id+'/comissoes/')===0),FIN.C.every(c=>!/^comprovantes/.test(c.comprovante_path)),document.querySelector('.pixg').innerText]);
  ok(f[0]===4,'clicar de novo não duplica (4 registros)');ok(f[1]&&f[2],'arquivos vão para a pasta privada da conta');ok(/estão guardados na sua conta/.test(f[3]),'avisa quando terminou');ok((await tot())===antes,'total da comissão igual ao de antes');
  await p.evaluate(()=>{COMPRO_INOVE=[];render();});ok((await tot())===antes&&!(await p.$('.pixg')),'depois de apagar do site, o total continua igual');ok(!er.length,'sem erro na tela '+er.join());
  await b.close();console.log(falhas?falhas+' FALHA(S)':'TUDO PASSOU ('+n+' conferências)');process.exit(falhas?1:0);})();
