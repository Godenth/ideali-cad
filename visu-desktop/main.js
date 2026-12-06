'use strict';
const { app, BrowserWindow, Menu, ipcMain, dialog, session } = require('electron');
const path = require('path');
const fs = require('fs');
const fsp = require('fs/promises');

app.setName('Ideali Visualizador');

const EXT_OK = new Set(['.stl', '.ply', '.obj', '.zip', '.html', '.htm']);

let win = null;

function caminhosValidos(argv){
  const out = [];
  for (let i = 1; i < argv.length; i++){
    const a = argv[i];
    if (!a || a.startsWith('-')) continue;
    try {
      if (!fs.existsSync(a) || !fs.statSync(a).isFile()) continue;
      if (!EXT_OK.has(path.extname(a).toLowerCase())) continue;
      out.push(path.resolve(a));
    } catch(e){ /* ignora */ }
  }
  return out;
}

async function abrirCaminhos(caminhos){
  if (!win || win.isDestroyed() || !caminhos.length) return;
  const dados = [];
  for (const c of caminhos){
    try {
      const buf = await fsp.readFile(c);
      dados.push({ name: path.basename(c), buffer: buf });
    } catch(e){ /* ignora */ }
  }
  if (dados.length) win.webContents.send('ideali:abrir', dados);
}

function criarJanela(){
  win = new BrowserWindow({
    title: 'Ideali Visualizador',
    icon: path.join(__dirname, 'visu', 'icon-512.png'),
    backgroundColor: '#121019',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });
  win.maximize();
  win.show();
  win.on('page-title-updated', e => e.preventDefault());
  win.loadFile(path.join(__dirname, 'visu', 'index.html'));

  const abertura = caminhosValidos(process.argv);
  if (abertura.length){
    win.webContents.on('did-finish-load', () => { abrirCaminhos(abertura); });
  }

  win.webContents.on('did-finish-load', () => { win.show(); });
  win.on('closed', () => { win = null; });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock){
  app.quit();
} else {
  app.on('second-instance', (event, argv) => {
    if (win){
      if (win.isMinimized()) win.restore();
      win.focus();
      abrirCaminhos(caminhosValidos(argv));
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);

    // "Salvar como" do Windows para downloads (Salvar, Foto, Vídeo)
    session.defaultSession.on('will-download', (event, item) => {
      const alvo = dialog.showSaveDialog(win, {
        defaultPath: item.getFilename()
      });
      if (alvo.canceled || !alvo.filePath){
        item.cancel();
      } else {
        item.setSavePath(alvo.filePath);
      }
    });

    ipcMain.handle('ideali:ler-caminhos', async (e, caminhos) => {
      const dados = [];
      for (const c of (caminhos || [])){
        try {
          if (!fs.existsSync(c)) continue;
          const buf = await fsp.readFile(c);
          dados.push({ name: path.basename(c), buffer: buf });
        } catch(err){ /* ignora */ }
      }
      return dados;
    });

    criarJanela();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) criarJanela();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
