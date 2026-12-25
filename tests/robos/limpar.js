// Apaga o banco de teste e os relatórios dos robôs (só pastas daqui de dentro). "trava" = só destrava.
const fs=require('fs'),path=require('path'),so=process.argv[2]==='trava';
(so?['dados/.rodando']:['dados','relatorios']).forEach(x=>fs.rmSync(path.join(__dirname,x),{recursive:true,force:true}));console.log(so?'Destravado.':'Banco de teste e relatórios apagados.');
