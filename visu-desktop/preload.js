'use strict';
const { contextBridge, ipcRenderer } = require('electron');

function fileDe(dados){
  return new File([new Uint8Array(dados.buffer)], dados.name);
}

contextBridge.exposeInMainWorld('idealiDesktop', {
  abrirCaminhos: (caminhos) => ipcRenderer.invoke('ideali:ler-caminhos', caminhos),
  onAbrir: (fn) => {
    ipcRenderer.on('ideali:abrir', (e, dados) => {
      try { fn(dados.map(fileDe)); } catch(err){ /* ignora */ }
    });
  }
});
