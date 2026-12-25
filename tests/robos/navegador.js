// Abre o app verdadeiro (arquivos desta pasta do projeto) e entrega tudo que iria ao servidor para o banco de TESTE.
const fs=require('fs'),path=require('path');const {chromium,devices}=require('playwright');
const REPO=path.join(__dirname,'../..'),APP='http://ideali.teste/odonto/app/index.html';
const TIPO={html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',woff2:'font/woff2'};
const LIB=path.join(__dirname,'node_modules/@supabase/supabase-js/dist/umd/supabase.js');
// ver=true: janela na tela, para o dono passear pela Rede de teste (ver.js)
async function navegador(srv,ver){const b=await chromium.launch(Object.assign({headless:!ver||!!process.env.ESCONDIDO,args:srv?['--host-resolver-rules=MAP * ~NOTFOUND'].concat(ver?['--start-maximized']:[]):[]},process.env.CHROME?{executablePath:process.env.CHROME}:{}));const bloqueados=new Set();
  async function abre(cel){const c=await b.newContext(Object.assign(cel?{...devices['iPhone 13'],defaultBrowserType:undefined}:ver&&!process.env.ESCONDIDO?{viewport:null}:{viewport:{width:1366,height:850}},{reducedMotion:ver?'no-preference':'reduce',serviceWorkers:'block',locale:'pt-BR',timezoneId:'America/Sao_Paulo'}));
    // srv=null: Ideali de verdade (real.js). Só passa o necessário e a lista grande de pré-cadastros não é baixada
    if(!srv){await c.routeWebSocket(/.*/,w=>w.close());await c.route('**/*',r=>{const u=new URL(r.request().url());return /\/rpc\/odo_rede_pre$/.test(u.pathname)&&r.request().method()==='POST'?r.fulfill({body:'[]',contentType:'application/json',headers:{'access-control-allow-origin':'*'}}):/^(idealisystems\.com|cdn\.jsdelivr\.net|qxspiaqaigjkmilxxfri\.supabase\.co)$/.test(u.hostname)&&!/\.(webp|png|jpg|mp4|woff2?)$/.test(u.pathname)?r.continue():r.abort();});}
    else{await c.routeWebSocket(/.*/,w=>{bloqueados.add('tempo real');w.close();});
    await c.route('**/*',async r=>{const q=r.request(),u=new URL(q.url());
      if(u.hostname==='ideali.teste'){const f=path.normalize(path.join(REPO,decodeURIComponent(u.pathname)));if(!f.startsWith(REPO)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:''});return r.fulfill({body:fs.readFileSync(f),contentType:TIPO[f.split('.').pop()]||'application/octet-stream'});}
      if(u.hostname==='cdn.jsdelivr.net'&&u.pathname.includes('supabase-js'))return r.fulfill({body:fs.readFileSync(LIB),contentType:'text/javascript'});
      if(u.hostname.endsWith('.supabase.co'))return r.fulfill(await srv.pede(q.method(),q.url(),q.postData(),q.headers())).catch(()=>{});
      bloqueados.add(u.hostname);return r.abort();});}
    const p=await c.newPage();p.erros=[];p.app=srv?APP:'https://idealisystems.com/odonto/app/';p.avisos=[];p.on('pageerror',e=>p.erros.push(e.message.slice(0,200)));p.on('dialog',d=>d.accept().catch(()=>{}));p.setDefaultTimeout(12000);
    await p.addInitScript(()=>{window.__avisos=[];addEventListener('DOMContentLoaded',()=>{const o=window.toast;if(typeof o==='function')window.toast=function(m){window.__avisos.push(String(m));return o.apply(this,arguments);};});});
    return p;}
  return {abre,bloqueados,fecha:()=>b.close()};}
const calmo=async p=>{await p.waitForLoadState('networkidle').catch(()=>{});await p.waitForTimeout(150);};
const gravou=async p=>{await p.waitForTimeout(1300);await calmo(p);}; // o app espera um instante antes de gravar a empresa
async function entra(p,c,onde='rede/vagas'){await p.goto('about:blank');await p.goto(p.app+'#'+onde);await p.waitForFunction(()=>typeof ACT!=='undefined'&&!!SB);await p.evaluate(()=>ACT.siteEntrar());
  await p.fill('#rl-e',c.email);await p.fill('#rl-s',c.senha);await p.click('#rl-f .rl-b');await p.waitForFunction(()=>RL.user&&RL.perfil&&RC.ok&&!document.getElementById('rl-ov'));await calmo(p);}
async function cadastra(p,c,codigo){await p.goto(APP);await p.waitForFunction(()=>typeof ACT!=='undefined'&&!!SB);await p.evaluate(()=>ACT.siteCad());
  await p.fill('#rl-e',c.email);await p.click('#rl-f .rl-b');await p.waitForFunction(()=>RL.user&&RL.user.is_anonymous&&S.role==='novo');
  // as perguntas do cadastro são preenchidas de uma vez; quem grava é a função do próprio app
  await p.evaluate(c=>{Object.assign(S.cad,{nome:c.nome,whats:c.whats,prof:c.prof,cargo:c.cargo,idade:String(c.idade),sexo:c.sexo,uf:c.uf,cidade:c.cidade,escola:c.escola,sit:c.sit,entOk:true});gfIr();},c);
  await p.waitForFunction(()=>!!RL.perfil);await p.waitForSelector('#rc-c');await p.waitForFunction(()=>!RL.provBusy);await p.fill('#rc-c',codigo);await p.click('#rc-cod .rc-b');
  await p.waitForSelector('#sn-1');await p.waitForTimeout(250);await p.fill('#sn-1',c.senha);await p.fill('#sn-2',c.senha);await p.click('#rl-snf .rl-b');await p.waitForSelector('#rl-sn',{state:'detached'});await calmo(p);}
const secao=async(p,s)=>{const b=p.locator('[data-act="redeSec"][data-v="'+s+'"]:visible').first();if(await b.count())await b.click();else await p.evaluate(s=>{S.cfgOn=false;S.redeOn=true;ACT.redeSec(s);},s);await calmo(p);};
const confirma=async p=>{await p.click('#rc-raiz [data-rc=sim]');await p.waitForSelector('#rc-raiz',{state:'detached'});await calmo(p);};
const avisos=p=>p.evaluate(()=>window.__avisos.splice(0));
const A={
  async criaEmpresa(p,c){await p.evaluate(c=>{S.neg={tipo:c.tipo,nome:c.emp,uf:c.uf,cid:c.cidade,papel:'faz',cargo:'',rt:'',servs:[],eq:[],vagas:[],aba:'inicio'};empCria();},c);await p.waitForFunction(()=>!!EMP.row);await calmo(p);},
  async pedeSelo(p,c,cnpj){await p.evaluate(async()=>{await vfCarrega();ACT.vfVer();if(!VF.ab)ACT.vfAbre();});await p.waitForSelector('#vf [data-vf=responsavel]');
    if(c.selo==='cro')await p.click('#vf [data-act=vfForma][data-v=cro]');else{await p.fill('#vf [data-vf=cnpj]',cnpj);await p.fill('#vf [data-vf=razao]',c.emp+' LTDA');}
    await p.fill('#vf [data-vf=responsavel]',c.nome);if(await p.locator('#vf [data-vf=cro]').count()){await p.selectOption('#vf [data-vf=cro_uf]',c.uf);await p.fill('#vf [data-vf=cro]',String(9000+c.i));}
    await p.click('#vf [data-act=vfEnvia]');await p.waitForFunction(()=>VF.M&&VF.M.status==='aguardando'&&!VF.ab);await calmo(p);},
  async decide(p,emp,acao,motivo){await p.evaluate(()=>{S.cfgOn=false;S.redeOn=true;return vfCarrega();});await secao(p,'verif');const v=await p.evaluate(n=>{const e=VF.F.find(x=>x.nome===n);VF.vis=vfGrupo(e);render();return e.id;},emp);
    await p.click('[data-act=vfDecide][data-v="'+acao+'|'+v+'"]');if(await p.locator('#vf-mt').count())await p.fill('#vf-mt',motivo||'Conferido no teste');await confirma(p);},
  async publica(p,frase){await p.evaluate(()=>ACT.vagaNova());await p.waitForFunction(()=>S.vn&&!!document.getElementById('va'));await p.waitForTimeout(400);await p.evaluate(()=>{vnZera();vnVai('frase');});
    await p.fill('#vn-fr',frase);await p.evaluate(()=>document.getElementById('vn-f').requestSubmit());await p.waitForFunction(()=>S.vn.t!=='frase'&&!VA.ench);await p.evaluate(()=>vnVai('rev'));
    await p.evaluate(()=>document.getElementById('vn-f').requestSubmit());await p.waitForFunction(()=>!!S.vn.ok);await gravou(p);return p.evaluate(()=>{const v=S.neg.vagas[0];return {id:v.id,cargo:v.cargo};});},
  // página da empresa na Rede e, nos laboratórios, o contato com endereço
  async pagina(p,c){await p.evaluate(async c=>{const i='@'+c.dom,h='Seg a sex, 8h às 18h';await SB.from('odo_empresas').update({perfil:{sobre:c.emp+', em '+c.cidade+'. Atendemos com hora marcada e equipe própria.',esp:[],softs:[],maqs:[],prazos:[],entrega:[],horario:h,whats:c.whats,whats_ab:false,insta:i,insta_ab:true,fotos:[]}}).eq('id',EMP.row.id);await empCarrega();
      ctGrava({whats:c.whats,tel:c.tel,email:c.email,end:c.end,bairro:c.bairro,cep:c.cep,horario:h,site:'www.'+c.dom+'.example.com',insta:i},'');},c);await calmo(p);await p.waitForFunction(()=>!!(EMP.row.dados.contato||{}).end);},
  async minhasVagas(p){await p.evaluate(()=>{S.redeOn=false;S.cfgOn=true;S.cfgAba='empresa';S.cfeT='vagas';render();});await calmo(p);},
  async tira(p,id){await A.minhasVagas(p);await p.locator('[data-act=negVagaTira][data-v="'+id+'"]').first().click();await gravou(p);},
  async edita(p,id,txt){await A.minhasVagas(p);await p.locator('[data-act=vagaEdita][data-v="'+id+'"]').first().click();await p.waitForFunction(()=>S.vn&&S.vn.ed&&document.getElementById('va'));await p.waitForTimeout(400);
    await p.evaluate(()=>vnVai('txt'));await p.fill('#vn-txt',txt);await p.evaluate(()=>{vnVai('rev');document.getElementById('vn-f').requestSubmit();});await p.waitForFunction(()=>!!S.vn.ok);await gravou(p);},
  async interesse(p,id){await secao(p,'vagas');await p.evaluate(id=>{S.rede.raio='brasil';S.rede.area='todas';S.rede.vsel=id;render();},id);await p.locator('[data-act=redeVaga][data-v="'+id+'"]:visible').first().click();await confirma(p);},
  async contato(p,id){await p.evaluate(id=>ACT.redeCont(id),id);await confirma(p);},
  async responde(p,id,sim){await secao(p,'contatos');await p.click('[data-act='+(sim?'rcSim':'rcNao')+'][data-v="'+id+'"]');await confirma(p);},
  async cancela(p,id){await secao(p,'contatos');await p.click('[data-act=rcDesfaz][data-v="'+id+'"]');await calmo(p);},
  async perfil(p,o){await p.evaluate(async o=>{const P=pfDe(S.role);if(o.resumo)P.resumo=o.resumo;if(o.exp)P.exp=o.exp;if(o.softs)P.softs=o.softs;if(o.aberto!==undefined)P.aberto=o.aberto;rlSalvaPf(true);},o);await calmo(p);}};
module.exports={navegador,entra,cadastra,secao,confirma,avisos,calmo,gravou,A,APP};
