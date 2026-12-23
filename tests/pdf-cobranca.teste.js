// PDF de fechamento (geraPdfCobranca) com o layout em blocos (um bloco por pedido).
// Uso: node tests/pdf-cobranca.teste.js  (precisa de python -m http.server 8765 na raiz)
const { chromium } = require('playwright');
const { preparar } = require('./banco-de-mentira');
const fs = require('fs');
const path = require('path');

function rowPedido(o) {
  return Object.assign({
    numero: 1, cliente_id: null, paciente: '', elementos: [], tipo_trabalho_id: null,
    valor: 0, status: 'entrada', recebido_em: null, prazo: null, urgente: false,
    cancelado_em: null, deleted_at: null, itens: [], extras: [], ajustes: 0,
    observacoes: '', material: '', fresadora: ''
  }, o);
}

let total = 0, falhas = 0;
const ok = (c, t) => { total++; console.log(c ? 'ok  ' : 'FALHOU', t); if (!c) falhas++; };
const semAcento = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const limpa = s => semAcento(s).replace(/·/g, '-').replace(/×/g, 'x').replace(/\s+/g, ' ').trim();

(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1100, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message));

  const ps = [
    [127, 'Paciente Exemplo 1', [14], 10, 'finalizado', '2026-11-30', { tipo_trabalho_id: 't3' }],
    [192, 'Paciente Exemplo 2', [12], 20, 'arquivado', '2026-11-30'],
    [193, 'Paciente Exemplo 3', [44], 10, 'arquivado', '2026-11-30'],
    [194, 'Paciente Exemplo 4', [21], 20, 'finalizado', '2026-11-30'],
    [195, 'Paciente Exemplo 5', [14, 22], 40, 'finalizado', '2026-12-01'],
    [196, 'Paciente Exemplo 6', [36, 37, 32, 31, 41, 42, 46], 70, 'finalizado', '2026-12-02'],
    [197, 'Paciente Exemplo 7', [46], 10, 'finalizado', '2026-12-02'],
    [198, 'Paciente Exemplo 8', [34], 20, 'finalizado', '2026-12-02'],
    [199, 'Paciente Exemplo 9', [21], 10, 'finalizado', '2026-12-02'],
    [200, 'Paciente Exemplo 10', [16, 26], 40, 'finalizado', '2026-12-02'],
    [201, 'Paciente Exemplo 11', [16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26], 120, 'finalizado', '2026-12-03'],
    [202, 'Paciente Exemplo 12', [21], 20, 'finalizado', '2026-12-03'],
    [203, 'Paciente Exemplo 13', [35, 36], 40, 'finalizado', '2026-12-07'],
    [204, 'Paciente Exemplo 14', [36], 10, 'finalizado', '2026-12-07'],
    [205, 'Paciente Exemplo 15', [24], 20, 'finalizado', '2026-12-07'],
    [206, 'Gustavo Farmácia', [26], 10, 'finalizado', '2026-12-08'],
    [207, 'Paciente Exemplo 16', [13], 20, 'finalizado', '2026-12-08'],
    [208, 'Paciente Exemplo 17', [26], 10, 'finalizado', '2026-12-08'],
    [209, 'Paciente Exemplo 18', [13, 15, 16, 23, 11, 12, 21, 22, 14], 90, 'finalizado', '2026-12-10'],
    [210, 'Paciente Exemplo 19', [14, 15], 40, 'finalizado', '2026-12-11'],
    [213, 'Paciente Exemplo 20', [36, 46], 20, 'finalizado', '2026-12-14', { itens: [{ d: 36, t: 't1' }, { d: 46, t: 't1' }] }],
    [214, 'Paciente Exemplo 21', [11, 21], 40, 'finalizado', '2026-12-15', { itens: [{ d: 11, t: 't2' }, { d: 21, t: 't2' }] }],
    [215, 'Paciente Exemplo 22', [21], 20, 'finalizado', '2026-12-15', { itens: [{ d: 21, t: 't1' }] }],
    [216, 'Paciente Exemplo 23', [15, 16], 20, 'finalizado', '2026-12-16', { itens: [{ d: 15, t: 't2' }, { d: 16, t: 't1' }] }],
    [217, 'Paciente Exemplo 24', [14], 10, 'finalizado', '2026-12-16', { itens: [{ d: 14, t: 't3' }] }],
    [218, 'Paciente Exemplo 25', [11, 12, 13, 14, 15, 21, 22, 23, 24, 25], 100, 'finalizado', '2026-12-16', { itens: [{ d: 11, t: 't3' }, { d: 12, t: 't3' }, { d: 13, t: 't2' }, { d: 14, t: 't3' }, { d: 15, t: 't3' }, { d: 21, t: 't3' }, { d: 22, t: 't1' }, { d: 23, t: 't2' }, { d: 24, t: 't3' }, { d: 25, t: 't3' }], material: 'Dissilicato de lítio', fresadora: 'Roland DWX-52D' }],
    [219, 'Paciente Exemplo 26', [22], 20, 'finalizado', '2026-12-15'],
    [220, 'Paciente Exemplo 27', [], 200, 'finalizado', '2026-12-16', { extras: [{ t: 't2', q: 2 }] }],
    [230, 'Paciente Exemplo da Costa Ferreira e Almeida Bueno de Paula Rodrigues Martins da Silva Pereira Prado', [11, 12, 13, 14, 15, 16, 21, 22, 23, 24, 25, 26], 0, 'finalizado', '2026-12-17', { material: 'Zircônia', fresadora: 'Roland DWX-52D', observacoes: 'Paciente com bruxismo acentuado. Reforçar contatos oclusais e conferir a mordida antes de enviar. A clínica pediu para usar material mais claro, combinando com os dentes vizinhos. Enviar fotos das peças prontas antes do despacho, por favor.' }]
  ];
  const pedidos = ps.map(a => rowPedido(Object.assign({
    user_id: 'u1', cliente_id: 'c1', numero: a[0], paciente: a[1], elementos: a[2],
    valor: a[3], status: a[4], recebido_em: a[5]
  }, a[6] || {})));

  await preparar(p, {
    usuario: { id: 'u1', email: 'teste@ideali.com' },
    db: {
      perfis: [{ user_id: 'u1', nome: 'Teste', preferencias: {} }],
      assinaturas: [{ user_id: 'u1', plano: 'basico', status: 'teste' }],
      clientes: [{ id: 'c1', nome: 'Dr. Exemplo Três', tipo: 'dentista', deleted_at: null }],
      tipos_trabalho: [
        { id: 't1', nome: 'Coroa sobre implante', forma: 'elemento', valor_padrao: 15, ativo: true, deleted_at: null },
        { id: 't2', nome: 'Faceta', forma: 'elemento', valor_padrao: 15, ativo: true, deleted_at: null },
        { id: 't3', nome: 'Coroa sobre dente', forma: 'elemento', valor_padrao: 15, ativo: true, deleted_at: null }
      ],
      precos_cliente: [],
      pedidos
    }
  });

  await p.goto('http://localhost:8765/app/');
  await p.waitForFunction(() => window.S && S.sessao && window.ui && ui.dadosOk, null, { timeout: 15000 });
  await p.waitForTimeout(400);

  const r = await p.evaluate(async () => {
    var x = await geraPdfCobranca('c1', true);
    if (!x) return null;
    var b64 = await new Promise(function (ok, ruim) {
      var fr = new FileReader();
      fr.onload = function () { ok(String(fr.result).split(',')[1]); };
      fr.onerror = function () { ruim(fr.error); };
      fr.readAsDataURL(x.blob);
    });
    return { b64: b64, nome: x.nome, tot: x.tot, nCob: cobPeds('c1').length };
  });

  const saida = path.join(__dirname, 'saida');
  fs.mkdirSync(saida, { recursive: true });
  ok(!!r, 'geraPdfCobranca devolveu blob');
  if (!r) {
    console.log('\n' + (total - falhas) + ' passaram, ' + (falhas + 1) + ' falharam');
    await b.close();
    process.exit(1);
  }

  fs.writeFileSync(path.join(saida, 'fechamento-blocos.pdf'), Buffer.from(r.b64, 'base64'));

  const cdns = [
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/',
    'https://unpkg.com/pdfjs-dist@3.11.174/build/',
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/'
  ];
  const carregou = await p.evaluate(async (cdns) => {
    const load = src => new Promise((ok, ruim) => {
      const s = document.createElement('script');
      s.src = src; s.onload = ok; s.onerror = () => { s.remove(); ruim(new Error('falhou ' + src)); };
      document.head.appendChild(s);
    });
    const erros = [];
    for (const base of cdns) {
      try {
        await load(base + 'pdf.min.js');
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
        return { ok: true, base: base };
      } catch (e) { erros.push(e.message); }
    }
    return { ok: false, erros: erros };
  }, cdns);
  if (!carregou.ok) {
    console.log('FALHOU carregar pdfjs:', JSON.stringify(carregou.erros));
    await b.close();
    process.exit(1);
  }

  const rend = await p.evaluate(async (b64) => {
    const bin = atob(b64), arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const doc = await pdfjsLib.getDocument({ data: arr }).promise;
    const pngs = [], texts = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const pg = await doc.getPage(n);
      const vp = pg.getViewport({ scale: 2 });
      const cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      pngs.push(cv.toDataURL('image/png'));
      const tc = await pg.getTextContent();
      texts.push(tc.items.map(it => it.str).join(' '));
    }
    return { numPages: doc.numPages, pngs: pngs, texts: texts };
  }, r.b64);

  rend.pngs.forEach((d, i) => {
    fs.writeFileSync(path.join(saida, 'fechamento-blocos-p' + (i + 1) + '.png'), Buffer.from(String(d).split(',')[1], 'base64'));
  });

  const textoPag = rend.texts.map(t => limpa(t));
  const texto = textoPag.join(' ');
  const nomeCompleto = limpa('Paciente Exemplo da Costa Ferreira e Almeida Bueno de Paula Rodrigues Martins da Silva Pereira Prado');
  const pagBloco230 = textoPag.findIndex(t => /230 - /.test(t) || t.indexOf('#230') >= 0);
  const pngsSalvos = fs.existsSync(path.join(saida, 'fechamento-blocos-p1.png')) && fs.existsSync(path.join(saida, 'fechamento-blocos-p2.png'));

  ok(errs.length === 0, 'nenhum pageerror' + (errs.length ? ' - ' + errs.join(' | ') : ''));
  ok(r.nCob === 29, 'cobPeds tem 29 pedidos');
  ok(Math.abs(r.tot - 1060) < 0.01, 'total igual a soma dos valores de exemplo (1060)');
  ok(/^fechamento_dr_exemplo_tres_/.test(r.nome), 'nome do arquivo comeca por fechamento_dr_exemplo_tres_');
  ok(texto.indexOf('Fechamento') >= 0 && texto.indexOf('Dr. Exemplo Tres') >= 0, 'texto tem Fechamento e Dr. Exemplo Tres');
  ok(texto.indexOf('Pedidos de 30/11/2026 a 17/12/2026') >= 0, 'texto tem a linha do periodo');
  ok(texto.indexOf('Total: R$ 1.060,00') >= 0 && texto.indexOf('29 pedidos - 80 elementos') >= 0, 'texto tem Total: R$ 1.320,00 e 29 pedidos - 80 elementos');
  ok(texto.indexOf('#127') >= 0 && texto.indexOf('Paciente Exemplo 1') >= 0, 'texto tem #127 e Paciente Exemplo 1');
  ok(texto.indexOf('#201') >= 0 && texto.indexOf('Paciente Exemplo 11') >= 0, 'texto tem #201 e Paciente Exemplo 11');
  ok(texto.indexOf('11, 12, 13, 14, 15, 16, 21, 22, 23, 24, 25, 26') >= 0, 'texto tem os 12 elementos do #201 (ordenados)');
  ok(texto.indexOf('Coroa sobre dente (7) + Faceta (2) + Coroa sobre implante') >= 0 && texto.indexOf('(1)') < 0, 'texto tem o trabalho do 218 com contagem so quando 2+');
  ok(texto.indexOf('Material: Dissilicato de litio - Fresadora: Roland DWX-52D') >= 0, 'texto tem Detalhes do 218 (material e fresadora)');
  ok(texto.indexOf('Faceta - 2x') >= 0, 'texto tem os extras do 220');
  ok(texto.indexOf('Obs.: Paciente com bruxismo acentuado') >= 0, 'texto tem Obs. do 230');
  ok(pagBloco230 >= 0 && textoPag[pagBloco230].indexOf(nomeCompleto) >= 0, 'nome inteiro do 230 esta na mesma pagina do bloco (nao truncado)');
  ok(pagBloco230 >= 0 && textoPag[pagBloco230].indexOf('antes do despacho, por favor') >= 0, 'obs inteira do 230 esta na mesma pagina (bloco nao dividido)');
  ok(rend.numPages >= 2 && pngsSalvos, 'pelo menos 2 paginas e PNGs blocos p1/p2 salvos');

  console.log('\n' + (total - falhas) + ' passaram, ' + falhas + ' falharam - PDF em ' + path.join(saida, 'fechamento-blocos.pdf'));
  await b.close();
  process.exit(falhas ? 1 : 0);
})();
