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
    [127, 'Maria Zoreca', [14], 15, 'finalizado', '2026-11-30', { tipo_trabalho_id: 't3' }],
    [192, 'Sinval Rodrigues', [12], 15, 'arquivado', '2026-11-30'],
    [193, 'Marcia Fagundes', [44], 15, 'arquivado', '2026-11-30'],
    [194, 'Valeria Lima', [21], 15, 'finalizado', '2026-11-30'],
    [195, 'Jair Dias', [14, 22], 30, 'finalizado', '2026-12-01'],
    [196, 'Paulo Cardoso', [36, 37, 32, 31, 41, 42, 46], 105, 'finalizado', '2026-12-02'],
    [197, 'Nildes Mathias', [46], 15, 'finalizado', '2026-12-02'],
    [198, 'Maria Sirlene Cruz', [34], 15, 'finalizado', '2026-12-02'],
    [199, 'Ailton de Lima', [21], 15, 'finalizado', '2026-12-02'],
    [200, 'Ronaldo Lobó', [16, 26], 30, 'finalizado', '2026-12-02'],
    [201, 'João dos Reis', [16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26], 240, 'finalizado', '2026-12-03'],
    [202, 'James Vitória', [21], 15, 'finalizado', '2026-12-03'],
    [203, 'Rosana Santa Rosa', [35, 36], 30, 'finalizado', '2026-12-07'],
    [204, 'Edmar Borges', [36], 15, 'finalizado', '2026-12-07'],
    [205, 'Silma Floriano Coelho', [24], 15, 'finalizado', '2026-12-07'],
    [206, 'Gustavo Farmácia', [26], 15, 'finalizado', '2026-12-08'],
    [207, 'Nora Regina', [13], 15, 'finalizado', '2026-12-08'],
    [208, 'Cláudia Bonifácio', [26], 15, 'finalizado', '2026-12-08'],
    [209, 'Ângelo Ribeiro', [13, 15, 16, 23, 11, 12, 21, 22, 14], 135, 'finalizado', '2026-12-10'],
    [210, 'Edvaldo Moreira', [14, 15], 30, 'finalizado', '2026-12-11'],
    [213, 'Fabiano Rezende', [36, 46], 30, 'finalizado', '2026-12-14', { itens: [{ d: 36, t: 't1' }, { d: 46, t: 't1' }] }],
    [214, 'Joyce da Silva Ribeiro', [11, 21], 30, 'finalizado', '2026-12-15', { itens: [{ d: 11, t: 't2' }, { d: 21, t: 't2' }] }],
    [215, 'Alenir Maria Oliveira', [21], 15, 'finalizado', '2026-12-15', { itens: [{ d: 21, t: 't1' }] }],
    [216, 'Aparecido Cardoso', [15, 16], 30, 'finalizado', '2026-12-16', { itens: [{ d: 15, t: 't2' }, { d: 16, t: 't1' }] }],
    [217, 'Jackson Martins', [14], 15, 'finalizado', '2026-12-16', { itens: [{ d: 14, t: 't3' }] }],
    [218, 'Sebastião Júnior', [11, 12, 13, 14, 15, 21, 22, 23, 24, 25], 150, 'finalizado', '2026-12-16', { itens: [{ d: 11, t: 't3' }, { d: 12, t: 't3' }, { d: 13, t: 't2' }, { d: 14, t: 't3' }, { d: 15, t: 't3' }, { d: 21, t: 't3' }, { d: 22, t: 't1' }, { d: 23, t: 't2' }, { d: 24, t: 't3' }, { d: 25, t: 't3' }], material: 'Dissilicato de lítio', fresadora: 'Roland DWX-52D' }],
    [219, 'Neide Aparecida Machado', [22], 15, 'finalizado', '2026-12-15'],
    [220, 'Elisse de Fátima', [], 240, 'finalizado', '2026-12-16', { extras: [{ t: 't2', q: 2 }] }],
    [230, 'Ana Beatriz Souza e Silva Madeira Bueno de Oliveira Cardoso de Jesus Nazareno da Conceição Pereira', [11, 12, 13, 14, 15, 16, 21, 22, 23, 24, 25, 26], 0, 'finalizado', '2026-12-17', { material: 'Zircônia', fresadora: 'Roland DWX-52D', observacoes: 'Paciente com bruxismo acentuado. Reforçar contatos oclusais e conferir a mordida antes de enviar. A clínica pediu para usar material mais claro, combinando com os dentes vizinhos. Enviar fotos das peças prontas antes do despacho, por favor.' }]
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
      clientes: [{ id: 'c1', nome: 'Maick Amaral', tipo: 'dentista', deleted_at: null }],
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
  const nomeCompleto = limpa('Ana Beatriz Souza e Silva Madeira Bueno de Oliveira Cardoso de Jesus Nazareno da Conceição Pereira');
  const pagBloco230 = textoPag.findIndex(t => /230 - /.test(t) || t.indexOf('#230') >= 0);
  const pngsSalvos = fs.existsSync(path.join(saida, 'fechamento-blocos-p1.png')) && fs.existsSync(path.join(saida, 'fechamento-blocos-p2.png'));

  ok(errs.length === 0, 'nenhum pageerror' + (errs.length ? ' - ' + errs.join(' | ') : ''));
  ok(r.nCob === 29, 'cobPeds tem 29 pedidos');
  ok(Math.abs(r.tot - 1320) < 0.01, 'total igual ao PDF antigo (1320)');
  ok(/^fechamento_maick_amaral_/.test(r.nome), 'nome do arquivo comeca por fechamento_maick_amaral_');
  ok(texto.indexOf('Fechamento') >= 0 && texto.indexOf('Maick Amaral') >= 0, 'texto tem Fechamento e Maick Amaral');
  ok(texto.indexOf('Pedidos de 30/11/2026 a 17/12/2026') >= 0, 'texto tem a linha do periodo');
  ok(texto.indexOf('Total: R$ 1.320,00') >= 0 && texto.indexOf('29 pedidos - 80 elementos') >= 0, 'texto tem Total: R$ 1.320,00 e 29 pedidos - 80 elementos');
  ok(texto.indexOf('#127') >= 0 && texto.indexOf('Maria Zoreca') >= 0, 'texto tem #127 e Maria Zoreca');
  ok(texto.indexOf('#201') >= 0 && texto.indexOf('Joao dos Reis') >= 0, 'texto tem #201 e Joao dos Reis');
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
