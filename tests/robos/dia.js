// O que o rodar-dia.bat chama: baixa a versão mais nova do Ideali e põe os robôs para trabalhar.
// Versão nova → roda antes o roteiro completo de testes. Sem internet → segue com a versão que já está aqui.
const {spawnSync}=require('child_process'),fs=require('fs'),path=require('path');const REPO=path.join(__dirname,'../..');
const git=(...a)=>{const r=spawnSync('git',a,{cwd:REPO,encoding:'utf8',timeout:3e5,env:Object.assign({},process.env,{GIT_TERMINAL_PROMPT:'0'})});return {ok:r.status===0,t:String(r.stdout||'').trim(),e:String(r.stderr||(r.error&&r.error.message)||'').trim().slice(0,300)};};
const roda=(...a)=>spawnSync(process.execPath,a,{cwd:__dirname,stdio:'inherit'}).status===0;
const trava='tests/robos/package-lock.json',lock=()=>fs.readFileSync(path.join(__dirname,'package-lock.json'),'utf8').replace(/\r/g,'');
function atualiza(){const ramo=git('rev-parse','--abbrev-ref','HEAD');if(!ramo.ok)return 'NÃO ATUALIZOU: o git não respondeu. '+ramo.e;
  if(ramo.t!=='main')return 'NÃO ATUALIZOU: esta pasta está no ramo '+ramo.t+', não no main.';
  git('checkout','--',trava); // o npm às vezes regrava só este arquivo
  if(git('status','--porcelain','--untracked-files=no').t)return 'NÃO ATUALIZOU: há arquivos mudados nesta pasta. Nada foi apagado.';
  const antes=git('rev-parse','HEAD').t,l=lock(),p=git('pull','--ff-only','origin','main');if(!p.ok)return 'NÃO ATUALIZOU: '+p.e;
  if(git('rev-parse','HEAD').t===antes)return 'Já estava na versão mais nova.';
  if(lock()!==l){const o={cwd:__dirname,stdio:'inherit',shell:true};if(spawnSync('npm ci',o).status!==0||spawnSync('npx playwright install chromium',o).status!==0)return 'Versão nova baixada, mas FALHOU a instalação das peças. Rode o 1-instalar.bat.';}
  return 'Versão nova baixada.';}
console.log(new Date().toLocaleString('pt-BR'));
const T=path.join(__dirname,'dados','.rodando');if(fs.existsSync(T)&&Date.now()-fs.statSync(T).mtimeMs<18e4){console.log('A Rede dos robôs está aberta na tela, então o movimento de hoje é por lá. Os testes ficam para a próxima rodada.\nPULOU HOJE');process.exit(0);}
console.log(atualiza());
const v=git('rev-parse','--short','HEAD').t,arq=path.join(__dirname,'dados','versao-testada.txt'),ja=fs.existsSync(arq)?fs.readFileSync(arq,'utf8'):'';console.log('Versão do Ideali: '+(v||'?'));
let ok=true;if(v&&v!==ja){console.log('\n== Testes completos da versão nova ==');ok=roda('rede.js','testes');ok=roda('vaga-gravada.teste.js')&&ok;if(ok)fs.writeFileSync(arq,v);}
console.log('\n== Dia de uso ==');ok=roda('rede.js','dia')&&ok;console.log(ok?'\nTUDO CERTO':'\nTEM FALHA: veja a pasta relatorios');process.exit(ok?0:1);
