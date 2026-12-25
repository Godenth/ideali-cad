/* Editor de vídeo da Mika. Roda TODO no navegador da pessoa: o vídeo não sai do computador para ser editado.
   assiste()  acha onde tem movimento, corta o que está parado e separa imagens para a Mika olhar
   monta()    decide cortes, velocidade, zoom e transições (sem IA)
   previa()   toca tudo ao vivo na tela do editor
   renderiza() desenha quadro a quadro, mistura música, sons e voz e gera MP4 H.264 + AAC (formato do Instagram)
   Música e sons são feitos aqui por cálculo: não há música de terceiros. Bibliotecas: lib/mediabunny (MPL-2.0). */
let MB = null;
async function lib() { if (!MB) MB = await import('./lib/mediabunny.min.mjs'); return MB; }
const W = 1080, H = 1920, FPS = 30, SR = 48000, F1 = '"Plus Jakarta Sans",Figtree,system-ui,sans-serif', F2 = 'Figtree,system-ui,sans-serif';
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, sai = k => 1 - Math.pow(1 - lim(k), 3), vaivem = k => { k = lim(k); return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; };
const mola = k => { k = lim(k); return k === 0 || k === 1 ? k : 1 + Math.pow(2, -9 * k) * Math.sin((k * 9 - .75) * 2.0944) * -1; };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

async function abre(blob) {
  const M = await lib(), input = new M.Input({ source: new M.BlobSource(blob), formats: M.ALL_FORMATS });
  let v; try { v = await input.getPrimaryVideoTrack(); } catch (e) { throw new Error('Não consegui abrir este vídeo. Use MP4 ou MOV.'); }
  if (!v) throw new Error('Este arquivo não tem imagem.'); if (!(await v.canDecode())) throw new Error('O navegador não consegue ler este vídeo. Abra o Ideali no Chrome, ou grave em MP4 (H.264).');
  const ini = await v.getFirstTimestamp(), fim = await v.computeDuration(); return { M, input, v, ini, dur: fim - ini, w: v.displayWidth, h: v.displayHeight };
}

/* ---------- assistir ---------- */
async function assiste(blob, prog = () => {}) {
  const V = await abre(blob), dur = Math.min(V.dur, 600); if (dur < 3) throw new Error('O vídeo é muito curto. Use pelo menos 3 segundos.');
  const passo = Math.max(.4, dur / 260), ts = []; for (let t = 0; t < dur - .05; t += passo) ts.push(V.ini + t);
  const LW = 96, LH = Math.max(24, Math.round(96 * V.h / V.w)), sink = new V.M.CanvasSink(V.v, { width: LW, height: LH, fit: 'fill', poolSize: 1 }), tmp = canvas(LW, LH), g = tmp.getContext('2d', { willReadFrequently: true });
  let ant = null, i = 0; const L = [];
  for await (const q of sink.canvasesAtTimestamps(ts)) {
    if (q) { g.drawImage(q.canvas, 0, 0); const d = g.getImageData(0, 0, LW, LH).data, y = new Uint8Array(LW * LH); let s = 0, n = 0, sx = 0, sy = 0; for (let p = 0; p < y.length; p++) { y[p] = (d[p * 4] * 3 + d[p * 4 + 1] * 6 + d[p * 4 + 2]) / 10; if (ant) { const df = Math.abs(y[p] - ant[p]); if (df > 12) { s += df; n++; sx += df * (p % LW); sy += df * (p / LW | 0); } } }
      L.push({ t: ts[i] - V.ini, m: s / y.length, cx: s ? sx / s / LW : .5, cy: s ? sy / s / LH : .5, n: n / y.length }); ant = y; }
    i++; prog(i / ts.length);
  }
  /* imagens para a Mika: espalhadas, preferindo onde mexeu e parou logo depois */
  const q = [], N = 5, s2 = new V.M.CanvasSink(V.v, { width: 512, height: Math.round(512 * V.h / V.w / 2) * 2, fit: 'fill', poolSize: 1 });
  for await (const c of s2.canvasesAtTimestamps([...Array(N)].map((_, k) => V.ini + dur * (k + .6) / N))) if (c) { const k = canvas(c.canvas.width, c.canvas.height); k.getContext('2d').drawImage(c.canvas, 0, 0); q.push(k.toDataURL('image/jpeg', .7).split(',')[1]); }
  V.input.dispose?.(); return { dur, w: V.w, h: V.h, passo, mov: L, quadros: q };
}

/* ---------- montar ---------- */
function monta(an, alvo = 24) {
  const L = an.mov, vs = L.map(x => x.m).filter(x => x > 0).sort((a, b) => a - b), corte = vs.length ? Math.max(.12, vs[vs.length >> 1] * .22) : 0;
  let R = [], c = null; L.forEach((x, i) => { if (i && x.m > corte) { const a = Math.max(0, x.t - an.passo - .15), b = Math.min(an.dur, x.t + .35); if (c && a - c.b < .9) c.b = b; else { c = { a, b }; R.push(c); } } });
  R = R.filter(r => r.b - r.a > .7); if (!R.length) R = [{ a: 0, b: an.dur }];
  const util = R.reduce((s, r) => s + r.b - r.a, 0), sp = lim(util / alvo, 1, 4), pico = 2.6 + (alvo > 25 ? .6 : 0); let T = [];
  R.forEach(r => { const d = (r.b - r.a) / sp, n = Math.max(1, Math.round(d / pico)); for (let i = 0; i < n; i++) T.push({ a: mix(r.a, r.b, i / n), b: mix(r.a, r.b, (i + 1) / n) }); });
  T.forEach(t => { const D = L.filter(x => x.t >= t.a && x.t <= t.b), s = D.reduce((a, x) => a + x.m, 0) || 1; t.cx = D.reduce((a, x) => a + x.m * x.cx, 0) / s || .5; t.cy = D.reduce((a, x) => a + x.m * x.cy, 0) / s || .5; t.p = s / Math.max(1, D.length); });
  /* comprido demais mesmo acelerado: fica com os trechos mais movimentados, na ordem */
  let tot = T.reduce((s, t) => s + (t.b - t.a) / sp, 0); if (tot > alvo * 1.15) { const ord = T.map((t, i) => i).sort((a, b) => T[a].p - T[b].p), fora = new Set(); for (const i of ord) { if (tot <= alvo * 1.05 || i === 0 || i === T.length - 1) continue; fora.add(i); tot -= (T[i].b - T[i].a) / sp; } T = T.filter((t, i) => !fora.has(i)); }
  const TR = ['zoom', 'desliza', 'faixas', 'flash']; let x = 0;
  return { sp, util, cortado: Math.max(0, an.dur - T.reduce((s, t) => s + t.b - t.a, 0)), trechos: T.map((t, i) => { const d = Math.max(.9, (t.b - t.a) / sp), o = { a: t.a, b: t.b, d, ini: x, cx: lim(t.cx || .5, .12, .88), cy: lim(t.cy || .5, .12, .88), perto: i % 3 !== 0, tr: TR[i % TR.length] }; x += d; return o; }), corpo: x };
}

/* fotos: cada uma vira uma cena, com movimento de câmera */
function montaFotos(n, alvo = 20) { const TR = ['zoom', 'desliza', 'faixas', 'flash'], d = lim(alvo / n, 1.9, 3.6), T = []; for (let i = 0; i < n; i++) T.push({ foto: i, a: 0, b: d, d, ini: i * d, cx: .5, cy: .48, perto: i % 2 === 1, tr: TR[i % 4] }); return { sp: 1, util: n * d, cortado: 0, trechos: T, corpo: n * d }; }

/* ---------- som ---------- */
const nota = n => 440 * Math.pow(2, (n - 69) / 12);
const MUSICAS = {
  animada: { bpm: 116, ac: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], bat: 1, arp: 1 },
  tecnologica: { bpm: 104, ac: [[50, 57, 60, 65], [50, 57, 60, 64], [46, 53, 58, 62], [48, 55, 58, 64]], bat: 1, arp: 2 },
  calma: { bpm: 84, ac: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]], bat: 0, arp: 1 },
};
const musicas = Object.keys(MUSICAS);
async function som(P, dur, nome, voz, trilha, de = 0, fx = true) {
  const X = new OfflineAudioContext(2, Math.ceil(dur * SR), SR), fim = X.createDynamicsCompressor(); fim.threshold.value = -14; fim.ratio.value = 5; const mestre = X.createGain(); mestre.gain.value = .92; fim.connect(mestre).connect(X.destination);
  const rb = X.createBuffer(1, SR, SR), rd = rb.getChannelData(0); let sem = 7; for (let i = 0; i < SR; i++) { sem = sem * 16807 % 2147483647; rd[i] = sem / 1073741823.5 - 1; }
  const toca = (tp, f, t, d, v, sd, q) => { if (t >= dur) return; const o = X.createOscillator(), g = X.createGain(); o.type = tp; o.frequency.setValueAtTime(f, t); if (q) o.frequency.exponentialRampToValueAtTime(q, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(sd); o.start(t); o.stop(t + d + .02); };
  const ruido = (t, d, v, tp, f0, f1, sd, sobe) => { if (t < 0 || t >= dur) return; const s = X.createBufferSource(), f = X.createBiquadFilter(), g = X.createGain(); s.buffer = rb; s.loop = true; f.type = tp; f.Q.value = tp === 'bandpass' ? 1.4 : .7; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (sobe ? d * .6 : .004)); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f).connect(g).connect(sd); s.start(t, (t * 7) % .8); s.stop(t + d + .02); };
  const m = MUSICAS[nome]; if (m) {
    const G = X.createGain(), baixo = voz ? .2 : .55; G.gain.setValueAtTime(0, 0); G.gain.linearRampToValueAtTime(baixo, .25); if (voz) { G.gain.setValueAtTime(baixo, Math.min(dur - 2.2, .3 + voz.duration)); G.gain.linearRampToValueAtTime(.5, Math.min(dur - 1.6, .9 + voz.duration)); } G.gain.setValueAtTime(voz ? .5 : baixo, dur - 1.3); G.gain.linearRampToValueAtTime(0, dur - .05);
    const bomba = X.createGain(), lp = X.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, 0); lp.frequency.exponentialRampToValueAtTime(5200, P.t0); lp.frequency.setValueAtTime(5200, P.t1); lp.frequency.exponentialRampToValueAtTime(1100, dur); bomba.connect(lp).connect(G); G.connect(fim); const seco = X.createGain(); seco.connect(G);
    /* a batida entra exatamente quando acaba a abertura */
    const b = 60 / m.bpm, n0 = -Math.ceil(P.t0 / b); for (let i = n0; P.t0 + i * b < dur; i++) { const t = P.t0 + i * b; if (t < 0) continue; const comp = Math.floor((i - n0) / 4), ac = m.ac[comp % 4], q = ((i % 4) + 4) % 4, corpo = i >= 0 && t < P.t1;
      if ((i - n0) % 4 === 0) ac.forEach((n, k) => [-6, 6].forEach(c => { const o = X.createOscillator(), g = X.createGain(), d = b * 4.05; o.type = 'sawtooth'; o.frequency.value = nota(n); o.detune.value = c; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.04, t + .18); g.gain.setValueAtTime(.04, t + d - .3); g.gain.linearRampToValueAtTime(0, t + d); const pn = X.createStereoPanner(); pn.pan.value = (k - 1.5) * .35 * (c > 0 ? 1 : -1); o.connect(g).connect(pn).connect(bomba); o.start(t); o.stop(t + d); }));
      for (let h = 0; h < 4; h++) { const tt = t + h * b / 4; if (m.arp && (m.arp === 2 || h % 2 === 0)) toca(m.arp === 2 ? 'square' : 'triangle', nota(ac[((i - n0) * 2 + h * (m.arp === 2 ? 3 : 1)) % 4 & 3] + 12), tt, .22, m.arp === 2 ? .035 : .1, bomba); if (corpo && m.bat && h % 2) ruido(tt, .05, .1, 'highpass', 8000, 9000, seco); }
      if (corpo) { toca('sine', nota(ac[0] - 24), t, b * .9, .36, seco); if (m.bat) { toca('sine', 150, t, .28, .85, seco, 42); bomba.gain.setValueAtTime(.35, t); bomba.gain.linearRampToValueAtTime(1, t + b * .55); if (q === 1 || q === 3) { ruido(t, .16, .34, 'bandpass', 1700, 1400, seco); ruido(t, .1, .16, 'highpass', 3000, 5000, seco); } } else if (q === 0) toca('sine', 110, t, .35, .4, seco, 45); } }
    ruido(Math.max(0, P.t0 - 1), Math.min(1, P.t0), .16, 'highpass', 700, 7000, fim, true);
  }
  /* música escolhida pela pessoa: nivela o volume, repete se for curta e abaixa quando tem voz */
  if (trilha) { const c = trilha.getChannelData(0); let e = 0, k = 0; for (let i = 0; i < c.length; i += 97) { e += c[i] * c[i]; k++; } const base = lim(.13 / Math.sqrt(e / k || 1), .1, 3), s = X.createBufferSource(), g = X.createGain(), b = voz ? base * .32 : base; s.buffer = trilha; s.loop = true; g.gain.setValueAtTime(0, 0); g.gain.linearRampToValueAtTime(b, .2); if (voz) { const f = Math.min(dur - 2.2, .3 + voz.duration); g.gain.setValueAtTime(b, f); g.gain.linearRampToValueAtTime(base * .9, f + .6); } g.gain.setValueAtTime(voz ? base * .9 : b, dur - 1.4); g.gain.linearRampToValueAtTime(0, dur - .05); de = lim(de, 0, Math.max(0, trilha.duration - 3)); s.loopStart = de; s.loopEnd = trilha.duration; s.connect(g).connect(fim); s.start(0, de); }
  /* efeitos sonoros: a pessoa decide se ficam */
  if (fx) { P.cortes.forEach(t => ruido(t - .16, .42, .34, 'bandpass', 380, 4200, fim, true)); toca('sine', 95, P.t0, .7, .7, fim, 34);
  P.pops.forEach((t, i) => { toca('sine', 520 + (i % 3) * 90, t, .1, .16, fim, 980); }); P.palavras.forEach(t => toca('triangle', 1250, t, .045, .05, fim));
  [76, 83, 88].forEach((n, i) => toca('sine', nota(n), P.t1 + .32 + i * .09, 1.3, .15, fim)); }
  if (voz) { const s = X.createBufferSource(), g = X.createGain(); s.buffer = voz; let mx = 0; for (const v of voz.getChannelData(0)) mx = Math.max(mx, Math.abs(v)); g.gain.value = mx ? Math.min(6, .95 / mx) : 1; s.connect(g).connect(fim); s.start(.3); }
  const B = await X.startRendering(); /* volume de rede social, com limite macio para não estourar */
  let e = 0, k = 0; const C = [B.getChannelData(0), B.getChannelData(1)]; for (let i = Math.floor(P.t0 * SR); i < P.t1 * SR && i < B.length; i += 7) { e += C[0][i] * C[0][i]; k++; } const G2 = k && e ? lim(.17 / Math.sqrt(e / k), .5, 4) : 1;
  C.forEach(c => { for (let i = 0; i < c.length; i++) { const v = c[i] * G2, m0 = Math.abs(v); c[i] = m0 < .6 ? v : Math.sign(v) * (.6 + .34 * Math.tanh((m0 - .6) / .34)); } });
  return B;
}

/* ---------- desenho ---------- */
function linhas(g, t, w) { const L = []; let l = []; String(t).trim().split(/\s+/).forEach(p => { if (l.length && g.measureText(l.concat(p).join(' ')).width > w) { L.push(l); l = [p]; } else l.push(p); }); if (l.length) L.push(l); return L; }
function letreiro(g, t, w, tam, min, max) { let L; do { g.font = `800 ${tam}px ${F1}`; L = linhas(g, t, w); tam -= 4; } while (tam > min && (L.length > max || L.some(l => g.measureText(l.join(' ')).width > w))); return { L, tam: tam + 4 }; }
/* letra com serifa do modelo Revista (a do próprio aparelho) */
const F3 = 'Georgia, "Noto Serif", "Times New Roman", serif';
function serifa(g, t, w, tam, min, max) { let L; do { g.font = `400 ${tam}px ${F3}`; L = linhas(g, t, w); tam -= 4; } while (tam > min && (L.length > max || L.some(l => g.measureText(l.join(' ')).width > w))); return { L, tam: tam + 4 }; }
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };

const letras = () => Promise.all([`800 90px "Plus Jakarta Sans"`, `600 40px Figtree`, `700 40px Figtree`].map(f => document.fonts.load(f).catch(() => 0)));
/* desenha qualquer instante do vídeo pronto. O mesmo código serve para o arquivo final (K = 1) e para a prévia ao vivo (K menor) */
function diretor(R, V, FT, K) {
  const cor = R.cor || '#9E8CFF', escuro = '#120d24', T0 = 2.7, T2 = 3.3, TD = .36;
  let S = R.plano.trechos, corpo = R.plano.corpo; if (R.voz) { const k = Math.max(1, (R.voz.duration + .3 - T0 + .4) / corpo); if (k > 1) { S = S.map(s => ({ ...s, ini: s.ini * k, d: s.d * k })); corpo *= k; } }
  const T1 = T0 + corpo, dur = T1 + T2, fr = (R.linhas || []).filter(Boolean), fd = corpo / Math.max(1, fr.length), retrato = !FT && V.h > V.w * 1.15, ult = Math.max(0, V.dur - 2.2);
  const LG = fr.map((t, i) => { const p = t.split(/\s+/), a = T0 + i * fd + .15, b = T0 + (i + 1) * fd - .12, ps = Math.min(.24, (b - a) * .55 / p.length); return { t, a, b, ps, n: p.length }; });
  const P = { t0: T0, t1: T1, cortes: [T0, ...S.slice(1).map(s => T0 + s.ini), T1], pops: LG.map(l => l.a), palavras: String(R.abertura || '').split(/\s+/).map((_, i) => .28 + i * .13) };
  /* que instante do vídeo original aparece em cada quadro */
  const onde = t => { if (t < T0) return { t: ult + Math.min(t, 2.1) * .8, i: -1 }; if (t >= T1) return { t: V.dur - .08, i: S.length }; const x = t - T0; let i = S.length - 1; while (i && S[i].ini > x) i--; const s = S[i], k = lim((x - s.ini) / s.d); return { t: mix(s.a, s.b, k), i, k, x: x - s.ini }; };
  const peq = canvas(27, 48), gp = peq.getContext('2d'), peq2 = canvas(108, 192), gq = peq2.getContext('2d'), peq3 = canvas(432, 768), g3 = peq3.getContext('2d'), cena = canvas(W * K, H * K), gc = cena.getContext('2d'), antes = canvas(W * K, H * K), ga = antes.getContext('2d'); gc.scale(K, K); ga.scale(K, K); [gp, gq, g3, gc, ga].forEach(x => { x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; }); let src = null, iAnt = -1, sw = V.w, sh = V.h;
  const cobre = (c, x, y, w, h, cx, cy, z) => { const e = Math.max(w / sw, h / sh) * z, cw = w / e, ch = h / e; c.drawImage(src, lim(cx * sw - cw / 2, 0, sw - cw), lim(cy * sh - ch / 2, 0, sh - ch), cw, ch, x, y, w, h); };
  const fundo = (c, t, f) => { cobre(g3, 0, 0, 432, 768, .5, .5, 1.05); gq.drawImage(peq3, 0, 0, 108, 192); gp.drawImage(peq2, 0, 0, 27, 48); gp.fillStyle = escuro; gp.globalAlpha = .5; gp.fillRect(0, 0, 27, 48); gp.globalAlpha = 1; gq.drawImage(peq, 0, 0, 108, 192); g3.drawImage(peq2, 0, 0, 432, 768); c.drawImage(peq3, 0, 0, W, H); [[.2, .2, 0], [.85, .75, 2]].forEach(([x, y, f0]) => { const X0 = W * (x + .08 * Math.sin(t * .7 + f0)), Y0 = H * (y + .05 * Math.cos(t * .9 + f0)), r = c.createRadialGradient(X0, Y0, 0, X0, Y0, 780); r.addColorStop(0, cor + '66'); r.addColorStop(1, cor + '00'); c.fillStyle = r; c.fillRect(0, 0, W, H); }); c.fillStyle = `rgba(10,7,20,${f})`; c.fillRect(0, 0, W, H); };
  const pilula = (c, txt, x, y, k, tam = 38) => { if (!txt || k <= 0) return 0; c.save(); c.font = `700 ${tam}px ${F2}`; const w = c.measureText(txt).width + tam * 1.5, h = tam * 1.85; c.translate(x, y + h / 2); c.scale(k, k); c.fillStyle = cor; rr(c, -w / 2, -h / 2, w, h, h); c.fill(); c.fillStyle = '#120d24'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, 2); c.restore(); return h; };
  const corpoCena = (c, t, q) => { const s = S[q.i], e = vaivem(q.x / .7), pv = q.i ? S[q.i - 1].perto : false; fundo(c, t, .28);
    if (retrato) { cobre(c, 0, 0, W, H, s.cx, s.cy, 1 + (s.perto ? .22 : .04) * sai(q.k)); const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(10,7,20,.6)'); v.addColorStop(.25, 'rgba(10,7,20,0)'); v.addColorStop(.6, 'rgba(10,7,20,0)'); v.addColorStop(1, 'rgba(10,7,20,.8)'); c.fillStyle = v; c.fillRect(0, 0, W, H); }
    else { const a = FT ? lim(1000 / (sw / sh), 620, 1060) : Math.min(1000, 1000 / (V.w / V.h) + 90), hh = mix(pv ? 1060 : a, s.perto ? 1060 : a, e), y = 870 - hh / 2, x = 40, z = s.perto ? 1.04 + .16 * vaivem(q.k) : 1 + .05 * q.k; c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 60 * K; c.shadowOffsetY = 24 * K; c.fillStyle = '#000'; rr(c, x, y, 1000, hh, 44); c.fill(); c.shadowColor = 'transparent'; c.clip(); cobre(c, x, y, 1000, hh, mix(.5, s.cx, s.perto ? .85 : 0), mix(.5, s.cy, s.perto ? .7 : 0), z);
      const b = lim((q.x - .25) / .9); if (b > 0 && b < 1) { const X0 = mix(-500, 1500, vaivem(b)), l = c.createLinearGradient(X0, y, X0 + 320, y + 160); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.5, 'rgba(255,255,255,.16)'); l.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = l; c.fillRect(x, y, 1000, hh); } c.restore(); c.strokeStyle = cor + 'aa'; c.lineWidth = 3; rr(c, x, y, 1000, hh, 44); c.stroke();
      if (R.plano.sp > 1.3) { c.save(); c.font = `700 30px ${F2}`; const tx = '▶▶ acelerado ' + String(Math.round(R.plano.sp * 10) / 10).replace('.', ',') + 'x', w = c.measureText(tx).width + 40; c.fillStyle = 'rgba(12,8,24,.72)'; rr(c, 1010 - w, y + 26, w, 54, 27); c.fill(); c.fillStyle = '#fff'; c.textBaseline = 'middle'; c.fillText(tx, 1030 - w, y + 54); c.restore(); } } };
  const topo = (c, t) => { const n = S.length, w = (W - 120 - (n - 1) * 8) / n; if (!R.semBarras) S.forEach((s, i) => { c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, 60 + i * (w + 8), 170, w, 7, 4); c.fill(); const k = lim((t - T0 - s.ini) / s.d); if (k) { c.fillStyle = '#fff'; rr(c, 60 + i * (w + 8), 170, w * k, 7, 4); c.fill(); } }); pilula(c, R.etiqueta, W / 2, 206, mola((t - T0 - .2) / .6), 36); };
  const legenda = (c, t) => { const l = LG.find(x => t >= x.a && t <= x.b); if (!l) return; const o = letreiro(c, l.t, 860, 74, 48, 3), lh = o.tam * 1.24, y0 = (retrato ? 1430 : 1470) - lh * o.L.length / 2, som_ = sai((l.b - t) / .18); let n = 0; const at = Math.floor((t - l.a) / l.ps); c.save(); c.globalAlpha = som_; c.textAlign = 'left'; c.textBaseline = 'middle';
    let lw = 0; o.L.forEach(p => { lw = Math.max(lw, c.measureText(p.join(' ')).width); }); const ab = mola((t - l.a) / .45); c.save(); c.translate(W / 2, y0 + lh * o.L.length / 2); c.scale(mix(.86, 1, ab), mix(.86, 1, ab)); c.globalAlpha = som_ * lim((t - l.a) / .12); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 40 * K; c.fillStyle = 'rgba(14,10,28,.86)'; rr(c, -lw / 2 - 44, -lh * o.L.length / 2 - 26, lw + 88, lh * o.L.length + 52, 36); c.fill(); c.restore();
    o.L.forEach((p, j) => { let x = W / 2 - c.measureText(p.join(' ')).width / 2; const y = y0 + lh * (j + .5); p.forEach(w => { const larg = c.measureText(w).width, k = mola((t - l.a - n * l.ps) / .32), viva = n === Math.min(at, l.n - 1) && t < l.a + (l.n + 1.5) * l.ps; if (k > 0) { c.save(); c.translate(x + larg / 2, y + (1 - k) * 34); c.scale(mix(.6, 1, k), mix(.6, 1, k)); if (viva) { c.fillStyle = cor; rr(c, -larg / 2 - 14, -o.tam * .56, larg + 28, o.tam * 1.12, 16); c.fill(); } c.fillStyle = viva ? '#120d24' : '#fff'; c.fillText(w, -larg / 2, 3); c.restore(); } x += larg + c.measureText(' ').width; n++; }); }); c.restore(); };
  const entrada = (c, t) => { fundo(c, t, 0); cobre(c, 0, 0, W, H, .5, .5, 1.35 - .2 * sai(t / T0)); const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(14,9,30,.72)'); v.addColorStop(.45, 'rgba(14,9,30,.5)'); v.addColorStop(1, 'rgba(14,9,30,.92)'); c.fillStyle = v; c.fillRect(0, 0, W, H); const r = c.createRadialGradient(W, H, 0, W, H, 1200); r.addColorStop(0, cor + '77'); r.addColorStop(1, cor + '00'); c.fillStyle = r; c.fillRect(0, 0, W, H);
    const o = letreiro(c, R.abertura || '', 900, 132, 72, 5), lh = o.tam * 1.08, y0 = 960 - lh * o.L.length / 2; pilula(c, R.etiqueta, W / 2, y0 - 130, mola((t - .05) / .5), 42); c.font = `800 ${o.tam}px ${F1}`; c.textAlign = 'left'; c.textBaseline = 'middle'; let n = 0; o.L.forEach((p, j) => { let x = W / 2 - c.measureText(p.join(' ')).width / 2; p.forEach(w => { const k = sai((t - .22 - n * .13) / .42); c.save(); c.beginPath(); c.rect(0, y0 + lh * j - 8, W, lh + 16); c.clip(); c.globalAlpha = lim(k * 1.6); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 24 * K; c.fillText(w, x, y0 + lh * (j + .5) + (1 - k) * lh); c.restore(); x += c.measureText(w + ' ').width; n++; }); });
    const kb = vaivem((t - .5 - n * .1) / .6); c.fillStyle = cor; rr(c, W / 2 - 170 * kb, y0 + lh * o.L.length + 34, 340 * kb, 14, 7); if (kb > .02) c.fill(); };
  const despede = (c, t) => { const x = t - T1; fundo(c, t, .45); for (let i = 0; i < 3; i++) { const k = lim((x - .2 - i * .22) / 1.5); if (k > 0 && k < 1) { c.strokeStyle = cor; c.globalAlpha = (1 - k) * .6; c.lineWidth = 6; c.beginPath(); c.arc(W / 2, 640, 150 + 420 * sai(k), 0, 7); c.stroke(); c.globalAlpha = 1; } } const k = mola((x - .15) / .7); if (k > 0) { c.save(); c.translate(W / 2, 640); c.scale(k, k); c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 50 * K; c.beginPath(); c.arc(0, 0, 160, 0, 7); c.fill(); c.shadowColor = 'transparent'; if (R.logo) { const e = Math.min(220 / R.logo.width, 220 / R.logo.height); c.drawImage(R.logo, -R.logo.width * e / 2, -R.logo.height * e / 2, R.logo.width * e, R.logo.height * e); } else { c.fillStyle = escuro; c.font = `800 150px ${F1}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((R.nome || 'I').trim()[0].toUpperCase(), 0, 10); } c.restore(); }
    c.textAlign = 'center'; c.textBaseline = 'middle'; let a = sai((x - .4) / .5); c.globalAlpha = a; c.fillStyle = '#d9d2f2'; c.font = `700 46px ${F2}`; c.fillText(R.nome || '', W / 2, 880 + (1 - a) * 30); c.globalAlpha = 1; const o = letreiro(c, R.final || '', 880, 104, 60, 4), lh = o.tam * 1.1; let n = 0; c.textAlign = 'left'; o.L.forEach((p, j) => { let X0 = W / 2 - c.measureText(p.join(' ')).width / 2; p.forEach(w => { const kk = mola((x - .55 - n * .09) / .45); if (kk > 0) { const l = c.measureText(w).width; c.save(); c.translate(X0 + l / 2, 1010 + lh * (j + .5)); c.scale(kk, kk); c.fillStyle = '#fff'; c.fillText(w, -l / 2, 0); c.restore(); } X0 += c.measureText(w + ' ').width; n++; }); }); if (R.arroba) pilula(c, R.arroba, W / 2, 1060 + lh * o.L.length, mola((x - .7 - n * .08) / .5) * (1 + .03 * Math.sin(x * 6)), 46); };
  /* ---- modelo Ficha do caso: imagem grande em cima, frase e dados do trabalho embaixo. Só mostra o dado que a pessoa preencheu ---- */
  const FI = (R.ficha || []).filter(x => x && x[1]), breu = '#0b1116', HI = 1120;
  const fichaCena = (c, t, q) => { const s = S[q.i], z = s.perto ? 1.16 + .12 * vaivem(q.k) : 1.02 + .07 * q.k; c.fillStyle = breu; c.fillRect(0, 0, W, H); cobre(c, 0, 0, W, HI, s.cx, s.cy, z); const v = c.createLinearGradient(0, HI - 420, 0, HI); v.addColorStop(0, 'rgba(11,17,22,0)'); v.addColorStop(1, breu); c.fillStyle = v; c.fillRect(0, HI - 420, W, 421); const u = c.createLinearGradient(0, 0, 0, 330); u.addColorStop(0, 'rgba(11,17,22,.8)'); u.addColorStop(1, 'rgba(11,17,22,0)'); c.fillStyle = u; c.fillRect(0, 0, W, 330);
    c.save(); c.textBaseline = 'middle'; const y0 = 1370, lh = 104; FI.slice(0, 3).forEach((f, i) => { const k = sai((t - T0 - .5 - i * .22) / .5); if (k <= 0) return; const y = y0 + i * lh; c.globalAlpha = k; c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(76, y, 928 * k, 3); c.font = `600 42px ${F2}`; c.textAlign = 'left'; c.fillStyle = '#a9bac0'; c.fillText(f[0], 76, y + lh / 2 + 2); c.textAlign = 'right'; c.fillStyle = '#fff'; let tam = 46; do { c.font = `800 ${tam}px ${F1}`; tam -= 2; } while (tam > 28 && c.measureText(f[1]).width > 640); c.fillText(f[1], 1004 + (1 - k) * 40, y + lh / 2 + 2); }); c.restore(); };
  const fichaTopo = (c, t) => { const n = S.length, w = (W - 120 - (n - 1) * 8) / n; if (!R.semBarras) S.forEach((s, i) => { c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, 60 + i * (w + 8), 170, w, 7, 4); c.fill(); const k = lim((t - T0 - s.ini) / s.d); if (k) { c.fillStyle = '#fff'; rr(c, 60 + i * (w + 8), 170, w * k, 7, 4); c.fill(); } }); const k = sai((t - T0 - .1) / .5); c.save(); c.globalAlpha = k; c.fillStyle = cor; c.fillRect(76, 222, 10, 52); c.font = `800 38px ${F1}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 18 * K; c.fillText(R.etiqueta || 'Ficha do caso', 108, 250); c.restore(); };
  const fichaLegenda = (c, t) => { const l = LG.find(x => t >= x.a && t <= x.b); if (!l) return; const o = letreiro(c, l.t, 928, 76, 48, 2), lh = o.tam * 1.14, y0 = (FI.length ? 1215 : 1330) - lh * o.L.length / 2, som_ = sai((l.b - t) / .18); let n = 0; c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 22 * K; o.L.forEach((p, j) => { let x = 76; p.forEach(w => { const k = sai((t - l.a - n * l.ps * .8) / .3); c.globalAlpha = som_ * k; c.fillStyle = '#fff'; c.fillText(w, x, y0 + lh * (j + .5) + (1 - k) * 26); x += c.measureText(w + ' ').width; n++; }); }); c.restore(); };
  const fichaEntrada = (c, t) => { c.fillStyle = breu; c.fillRect(0, 0, W, H); cobre(c, 0, 0, W, H, .5, .5, 1.3 - .16 * sai(t / T0)); const v = c.createLinearGradient(0, 0, 0, H); v.addColorStop(0, 'rgba(11,17,22,.35)'); v.addColorStop(.4, 'rgba(11,17,22,.25)'); v.addColorStop(.72, 'rgba(11,17,22,.94)'); v.addColorStop(1, breu); c.fillStyle = v; c.fillRect(0, 0, W, H); const o = letreiro(c, R.abertura || '', 928, 126, 72, 4), lh = o.tam * 1.06, y0 = 1560 - lh * o.L.length, kb = sai((t - .1) / .5); c.fillStyle = cor; c.fillRect(76, y0 - 96, 170 * kb, 12); c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; let n = 0; o.L.forEach((p, j) => { let x = 76; p.forEach(w => { const k = sai((t - .22 - n * .13) / .42); c.globalAlpha = lim(k * 1.6); c.fillText(w, x, y0 + lh * (j + .5) + (1 - k) * 50); x += c.measureText(w + ' ').width; n++; }); }); c.restore(); };
  /* ---- modelo Revista: fundo claro, letra grande com serifa, imagem até a borda ---- */
  const papel = '#f3efe8', tinta = '#1c1a17';
  const revCabeca = (c, k) => { c.save(); c.globalAlpha = k; c.fillStyle = tinta; c.textBaseline = 'middle'; c.font = `700 32px ${F2}`; c.textAlign = 'left'; c.fillText((R.nome || '').slice(0, 26), 76, 226); c.textAlign = 'right'; c.fillText(R.etiqueta || '', 1004, 226); c.fillRect(76, 262, 928 * k, 3); c.restore(); };
  const revTexto = (c, o, y0, t, ini, passo, some = 1) => { const lh = o.tam * 1.06; let n = 0; c.save(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = tinta; c.font = `400 ${o.tam}px ${F3}`; o.L.forEach((p, j) => { let x = 76; p.forEach(w => { const k = sai((t - ini - n * passo) / .4); c.globalAlpha = k * some; c.fillText(w, x, y0 + lh * (j + .5) + (1 - k) * 34); x += c.measureText(w + ' ').width; n++; }); }); c.restore(); };
  const revCena = (c, t, q) => { const s = S[q.i]; c.fillStyle = papel; c.fillRect(0, 0, W, H); cobre(c, 76, 700, W - 76, 900, s.cx, s.cy, s.perto ? 1.16 + .12 * vaivem(q.k) : 1.02 + .07 * q.k); c.save(); c.fillStyle = tinta; c.textBaseline = 'middle'; c.font = `700 32px ${F2}`; c.fillText(R.arroba || R.nome || '', 76, 1652); c.restore(); };
  const revTopo = (c, t) => { const n = S.length, w = (W - 120 - (n - 1) * 8) / n; if (!R.semBarras) S.forEach((s, i) => { c.fillStyle = 'rgba(28,26,23,.2)'; rr(c, 60 + i * (w + 8), 170, w, 7, 4); c.fill(); const k = lim((t - T0 - s.ini) / s.d); if (k) { c.fillStyle = tinta; rr(c, 60 + i * (w + 8), 170, w * k, 7, 4); c.fill(); } }); revCabeca(c, 1); };
  const revLegenda = (c, t) => { const l = LG.find(x => t >= x.a && t <= x.b); if (!l) return; const o = serifa(c, l.t, 900, 118, 60, 3); revTexto(c, o, 480 - o.tam * 1.06 * o.L.length / 2, t, l.a, l.ps * .8, sai((l.b - t) / .18)); };
  const revEntrada = (c, t) => { c.fillStyle = papel; c.fillRect(0, 0, W, H); const o = serifa(c, R.abertura || '', 928, 176, 84, 4), alt = o.tam * 1.06 * o.L.length, y = Math.max(900, 350 + alt + 70), k = sai((t - .1) / .8), h = 1600 - y; c.save(); c.beginPath(); c.rect(76, y + (1 - k) * h, W - 76, h * k); c.clip(); cobre(c, 76, y, W - 76, h, .5, .5, 1.25 - .15 * sai(t / T0)); c.restore(); revCabeca(c, sai(t / .5)); revTexto(c, o, 350, t, .25, .12); };
  const revFim = (c, t) => { const x = t - T1; c.fillStyle = papel; c.fillRect(0, 0, W, H); c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; const k = sai((x - .1) / .5); c.globalAlpha = k; if (R.logo) { const e = Math.min(260 / R.logo.width, 220 / R.logo.height); c.fillStyle = '#fff'; rr(c, W / 2 - 160, 420, 320, 280, 30); c.fill(); c.drawImage(R.logo, W / 2 - R.logo.width * e / 2, 560 - R.logo.height * e / 2, R.logo.width * e, R.logo.height * e); } c.fillStyle = tinta; const o = serifa(c, R.final || '', 900, 124, 64, 3), lh = o.tam * 1.08; o.L.forEach((p, j) => { const kj = sai((x - .35 - j * .15) / .5); c.globalAlpha = kj; c.fillText(p.join(' '), W / 2, 880 + lh * (j + .5) + (1 - kj) * 30); }); const y = 880 + lh * o.L.length + 90, kb = sai((x - .8) / .5); c.globalAlpha = kb; c.fillRect(W / 2 - 60 * kb, y, 120 * kb, 4); c.font = `800 46px ${F1}`; c.fillText((R.nome || '').slice(0, 30), W / 2, y + 74); if (R.arroba) { c.font = `600 42px ${F2}`; c.fillText(R.arroba, W / 2, y + 140); } c.restore(); };
  const MO = { ficha: [fichaCena, fichaTopo, fichaLegenda, fichaEntrada, despede], revista: [revCena, revTopo, revLegenda, revEntrada, revFim] }[R.modelo] || [corpoCena, topo, legenda, entrada, despede], [aCena, aTopo, aLeg, aEnt, aFim] = MO;
  const quadro = (g, t, q, parado) => {
    if (q.i !== iAnt && !parado) { ga.drawImage(cena, 0, 0, W, H); iAnt = q.i; }
    if (q.i < 0) aEnt(gc, t); else if (q.i >= S.length) aFim(gc, t); else aCena(gc, t, q);
    const tc = q.i < 0 ? 9 : q.i >= S.length ? t - T1 : q.x, tp = q.i < 0 ? '' : q.i === 0 ? 'faixas' : q.i >= S.length ? 'zoom' : S[q.i].tr, k = parado ? 1 : tc / TD;
    if (k >= 1 || !tp) g.drawImage(cena, 0, 0, W, H);
    else if (tp === 'zoom') { const a = vaivem(k), z1 = 1 + .9 * a, z2 = 1.35 - .35 * a; g.fillStyle = escuro; g.fillRect(0, 0, W, H); g.save(); g.translate(W / 2, H / 2); g.scale(z2, z2); g.drawImage(cena, -W / 2, -H / 2, W, H); g.restore(); for (let i = 0; i < 4; i++) { g.save(); g.globalAlpha = (1 - a) * (i ? .35 : 1); g.translate(W / 2, H / 2); const z = z1 * (1 + i * .05 * a); g.scale(z, z); g.drawImage(antes, -W / 2, -H / 2, W, H); g.restore(); } }
    else if (tp === 'desliza') { const a = vaivem(k), v = Math.sin(a * Math.PI); for (let i = 0; i < 4; i++) { g.globalAlpha = i ? .4 : 1; const d = i * 34 * v; g.drawImage(antes, -W * a + d, 0, W, H); g.drawImage(cena, W - W * a + d, 0, W, H); } g.globalAlpha = 1; }
    else if (tp === 'faixas') { g.drawImage(k < .5 ? antes : cena, 0, 0, W, H); const nb = 6, hb = H / nb; for (let i = 0; i < nb; i++) { const a = vaivem(lim(k * 1.5 - i * .08)), x0 = a < .5 ? 0 : W * (a - .5) * 2, x1 = a < .5 ? W * a * 2 : W; g.fillStyle = i % 2 ? cor : '#4b36a8'; const e = i % 2; g.fillRect(e ? W - x1 : x0, i * hb - 1, x1 - x0, hb + 2); } }
    else { g.drawImage(k < .3 ? antes : cena, 0, 0, W, H); g.fillStyle = cor; g.globalAlpha = Math.max(0, k < .3 ? k / .3 : 1 - (k - .3) / .7) * .95; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    if (q.i >= 0 && q.i < S.length) { aTopo(g, t); aLeg(g, t); }
  };
  return { S, P, LG, T0, T1, dur, onde, quadro, fonte: c => { src = c; sw = c.videoWidth || c.width; sh = c.videoHeight || c.height; }, tem: () => !!src };
}

async function renderiza(blob, R, prog = () => {}, para = () => false) {
  /* R: {plano, etiqueta, abertura, linhas[], final, nome, arroba, logo(img), cor '#rrggbb', musica, voz(AudioBuffer)} */
  const FT = R.fotos && R.fotos.length ? R.fotos : null, V = FT ? { M: await lib(), dur: 99, ini: 0, w: FT[0].width, h: FT[0].height, input: {} } : await abre(blob), M = V.M, D = diretor(R, V, FT, 1), { S, P, dur, onde } = D, N = Math.round(dur * FPS);
  const cfg = { codec: 'avc', bitrate: 7e6, keyFrameInterval: 2 }; if (!(await M.canEncodeVideo('avc', { width: W, height: H, bitrate: 7e6 }))) throw new Error('Este navegador não consegue gerar vídeo para o Instagram. Abra o Ideali no Google Chrome e tente de novo.');
  if (!(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 160e3 }))) (await import('./lib/mediabunny-aac-encoder.min.mjs')).registerAacEncoder();
  await letras();
  const audio = await som(P, dur, R.musica, R.voz, R.trilha, R.trilhaDe || 0, !R.semFx); prog(.04);
  const cv = canvas(W, H), g = cv.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'high';
  const out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }), vs = new M.CanvasSource(cv, cfg), as = new M.AudioBufferSource({ codec: 'aac', bitrate: 160e3 }); out.addVideoTrack(vs, { frameRate: FPS }); out.addAudioTrack(as); await out.start(); await as.add(audio); as.close();
  const Q = [...Array(N)].map((_, n) => onde(n / FPS)), it = FT ? (async function* () { for (const q of Q) { const s0 = S[q.i]; yield { canvas: FT[q.i < 0 || !s0 ? FT.length - 1 : s0.foto] }; } })() : new M.CanvasSink(V.v, { poolSize: 2 }).canvasesAtTimestamps(Q.map(q => V.ini + lim(q.t, 0, Math.max(0, V.dur - .04))));
  let n = 0;
  for await (const f of it) {
    if (para()) { await out.cancel(); V.input.dispose?.(); throw new Error('Edição cancelada.'); }
    if (f) D.fonte(f.canvas); else if (!D.tem()) { n++; continue; } D.quadro(g, n / FPS, Q[n]);
    await vs.add(n / FPS, 1 / FPS); n++; if (n % 6 === 0) { prog(.04 + .95 * n / N); await new Promise(r => setTimeout(r, 0)); }
  }
  vs.close(); await out.finalize(); V.input.dispose?.(); prog(1); return { blob: new Blob([out.target.buffer], { type: 'video/mp4' }), dur, cortes: S.length };
}
/* troca só o som de um vídeo já pronto (a imagem é copiada, sem refazer): serve para deixar ou retirar os efeitos no fim */
async function trocaSom(blob, R, info) {
  const FT = R.fotos && R.fotos.length ? R.fotos : null, D = diretor(R, FT ? { w: FT[0].width, h: FT[0].height, dur: 99 } : info, FT, 1), V = await abre(blob), M = V.M;
  if (!(await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: SR, bitrate: 160e3 }))) (await import('./lib/mediabunny-aac-encoder.min.mjs')).registerAacEncoder();
  const audio = await som(D.P, D.dur, R.musica, R.voz, R.trilha, R.trilhaDe || 0, !R.semFx), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new M.BufferTarget() }), vs = new M.EncodedVideoPacketSource(V.v.codec), as = new M.AudioBufferSource({ codec: 'aac', bitrate: 160e3 });
  out.addVideoTrack(vs, { frameRate: FPS }); out.addAudioTrack(as); await out.start(); await as.add(audio); as.close(); const cfg = await V.v.getDecoderConfig(); let um = true;
  for await (const p of new M.EncodedPacketSink(V.v).packets()) { await vs.add(p, um ? { decoderConfig: cfg } : undefined); um = false; } vs.close(); await out.finalize(); V.input.dispose?.(); return new Blob([out.target.buffer], { type: 'video/mp4' });
}
/* prévia ao vivo: toca o vídeo original no ritmo dos cortes, com letras, efeitos, voz e música, sem gerar arquivo.
   o: {url|null, fotos|null, quadro (imagem de reserva), info:{w,h,dur}, R, ao(t, tocando), erro(msg)}; R.ig = {u, v} toca a prévia da música do Instagram */
function previa(cv, o) {
  const K = .4, g = cv.getContext('2d', { alpha: false }), foto = canvas(2, 2), gf = foto.getContext('2d'); cv.width = W * K; cv.height = H * K; g.scale(K, K); g.imageSmoothingQuality = 'high';
  let R = o.R, D, t = 0, toca_ = false, p0 = 0, raf = 0, ult = 0, vivo = true, mudo = false, X = null, fonte = null, som_ = null, chave = '', ped = 0, tm = 0, ia = null, reserva = null, sujo = true, media = 10, folga = 30; /* computador lento: menos quadros, para a tela não travar */
  const FT = o.fotos || null, V = FT ? { w: FT[0].width, h: FT[0].height, dur: 99 } : o.info, vid = FT ? null : document.createElement('video');
  const novo = () => { D = diretor({ ...R, semBarras: true }, V, FT, K); if (reserva) D.fonte(reserva); else if (foto.width > 2) D.fonte(foto); t = Math.min(t, D.dur - .05); sujo = true; };
  novo(); letras().then(() => { sujo = true; });
  if (vid) { vid.muted = true; vid.playsInline = true; vid.preload = 'auto'; vid.onerror = () => { if (!o.quadro || reserva) return; const i = new Image(); i.onload = () => { reserva = i; if (D) D.fonte(i); sujo = true; }; i.src = 'data:image/jpeg;base64,' + o.quadro; }; vid.onseeked = vid.onloadeddata = () => { sujo = true; }; vid.src = o.url; }
  const cala = () => { if (fonte) { try { fonte.stop(); } catch (e) { } fonte = null; } if (ia) ia.pause(); };
  const fala = () => { cala(); if (!toca_ || mudo) return; if (!X) X = new (window.AudioContext || window.webkitAudioContext)(); if (X.state === 'suspended') X.resume(); if (som_ && t < som_.duration) { fonte = X.createBufferSource(); fonte.buffer = som_; fonte.connect(X.destination); fonte.start(0, t); }
    if (R.ig && R.ig.u) { if (!ia || ia._u !== R.ig.u) { ia = new Audio(R.ig.u); ia._u = R.ig.u; ia.onerror = () => { if (vivo && R.ig && ia._u === R.ig.u && o.erro) o.erro(R.ig.id); }; } ia.volume = R.ig.v / 100; try { ia.currentTime = t; } catch (e) { } ia.play().catch(() => { }); } };
  /* o som é misturado de novo só quando muda algo que se ouve */
  const mistura = ja => { const c = [R.semFx ? 0 : 1, R.musica, R.trilhaDe || 0, R.trilha ? R.trilha.length : 0, R.voz ? R.voz.length + ':' + R.voz.duration : 0, D.dur, D.P.pops.join(), D.P.palavras.length].join('|') + (R.trilha ? R.trilhaId : ''); if (c === chave) return; chave = c; const n = ++ped; clearTimeout(tm); tm = setTimeout(() => som(D.P, D.dur, R.musica, R.voz, R.trilha, R.trilhaDe || 0, !R.semFx).then(b => { if (vivo && n === ped) { som_ = b; if (toca_) fala(); } }), ja ? 0 : 450); };
  mistura(true);
  const segue = q => { if (!vid || reserva) return; const max = Math.max(0, (vid.duration || V.dur) - .05), alvo = lim(q.t, 0, max), s = D.S[q.i], v = q.i < 0 ? .8 : s ? (s.b - s.a) / s.d : 0, dif = Math.abs(vid.currentTime - alvo); if (!vid.seeking && dif > (toca_ && v ? .35 : .04)) vid.currentTime = alvo;
    if (toca_ && v > .05) { vid.playbackRate = lim(v, .25, 8); if (vid.paused) vid.play().catch(() => { }); } else if (!vid.paused) vid.pause();
    if (vid.readyState >= 2 && !vid.seeking) { const lw = Math.min(960, vid.videoWidth), lh = Math.round(lw * vid.videoHeight / vid.videoWidth); if (foto.width !== lw || foto.height !== lh) { foto.width = lw; foto.height = lh; } gf.drawImage(vid, 0, 0, lw, lh); D.fonte(foto); } };
  const passo = agora => { if (!vivo) return; raf = requestAnimationFrame(passo); if (toca_) { t = Math.max(0, (agora - p0) / 1000); if (t >= D.dur) { if (o.fim && o.fim()) return; vai(0); } } if (!toca_ && !sujo) return; if (toca_ && agora - ult < folga) return; ult = agora; sujo = false; const c0 = performance.now(); const q = D.onde(Math.max(0, t)); segue(q); if (FT) { const s = D.S[q.i]; D.fonte(FT[q.i < 0 || !s ? FT.length - 1 : s.foto]); } if (D.tem()) D.quadro(g, Math.max(0, t), q, !toca_); media = media * .9 + (performance.now() - c0) * .1; folga = lim(media * 1.7, 30, 130); if (o.ao) o.ao(t, toca_); };
  const vai = x => { t = lim(x, 0, D.dur - .05); p0 = performance.now() - t * 1000; sujo = true; if (toca_) fala(); };
  const esconde = () => { if (document.hidden && toca_ && !mudo) { para(); if (o.ao) o.ao(t, false); } }; document.addEventListener('visibilitychange', esconde);
  const toca = () => { if (toca_) return; toca_ = true; p0 = performance.now() - t * 1000; fala(); }, para = () => { toca_ = false; cala(); if (vid) vid.pause(); sujo = true; };
  raf = requestAnimationFrame(passo);
  /* momentos: abertura, cada frase e o final, com o instante em que o texto está todo na tela */
  const momentos = () => [{ a: 0, b: D.T0, v: D.T0 - .35 }, ...D.LG.map(l => ({ a: l.a - .15, b: l.b + .12, v: l.a + (l.b - l.a) * .82 })), { a: D.T1, b: D.dur, v: D.T1 + 2.3 }];
  return { toca, para, vai, momentos, tocando: () => toca_, tempo: () => t, dur: () => D.dur, muda: n => { const ig = R.ig && R.ig.u; R = { ...R, ...n }; novo(); mistura(); if (toca_ && (R.ig && R.ig.u) !== ig) fala(); else if (ia && R.ig) ia.volume = R.ig.v / 100; }, mudo: m => { mudo = m; if (m) cala(); else if (toca_) fala(); },
    fecha: () => { vivo = false; toca_ = false; cancelAnimationFrame(raf); clearTimeout(tm); cala(); document.removeEventListener('visibilitychange', esconde); if (vid) { vid.pause(); vid.onerror = null; vid.removeAttribute('src'); vid.load(); } if (X) X.close(); } };
}

/* uma imagem parada de como o vídeo fica (para os cartões da semana). im: imagem do vídeo já carregada */
async function capa(cv, im, R, K = .4) {
  await letras(); const g = cv.getContext('2d', { alpha: false }); cv.width = W * K; cv.height = H * K; g.scale(K, K);
  const D = diretor({ ...R, linhas: [(R.linhas || []).filter(Boolean)[0] || R.abertura || ''], semBarras: true, plano: { sp: 1, trechos: [{ a: 0, b: 4, d: 4, ini: 0, cx: .5, cy: .5, perto: false, tr: 'zoom' }], corpo: 4 } }, { w: im.width, h: im.height, dur: 9 }, null, K);
  D.fonte(im); const t = D.LG[0] ? D.LG[0].a + (D.LG[0].b - D.LG[0].a) * .8 : 4; D.quadro(g, t, D.onde(t), true);
}
const mistura2 = (a, b, k) => { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)), A = h(a), B = h(b); return '#' + A.map((v, i) => ('0' + Math.round(v + (B[i] - v) * k).toString(16)).slice(-2)).join(''); };
/* posts de imagem (1080 x 1350) dos modelos Ficha do caso, Dica rápida, Do desenho à peça (im = as duas imagens) e Aula em passos (x.n = 0 é a capa, x.tot = total de imagens). x: {t, r, e, ficha, nome, arroba, cor, logo} */
async function arte(cv, mod, x, im) {
  await letras(); const LA = 1080, AL = 1350, g = cv.getContext('2d', { alpha: false }), cor = x.cor || '#9E8CFF'; cv.width = LA; cv.height = AL; g.textBaseline = 'middle'; g.imageSmoothingQuality = 'high'; const pe = x.arroba || x.nome || '';
  const logo = (X, Y, m) => { if (!x.logo) return; const e = Math.min(m / x.logo.width, m / x.logo.height); g.save(); g.fillStyle = '#fff'; rr(g, X - m * .62, Y - m * .62, m * 1.24, m * 1.24, m * .3); g.fill(); g.drawImage(x.logo, X - x.logo.width * e / 2, Y - x.logo.height * e / 2, x.logo.width * e, x.logo.height * e); g.restore(); };
  if (mod === 'dica') {
    const bg = mistura2(cor, '#0c0a16', .66), cl = mistura2(cor, '#ffffff', .62); g.fillStyle = bg; g.fillRect(0, 0, LA, AL); g.save(); if (!x.rot) { g.strokeStyle = mistura2(cor, '#0c0a16', .5); g.lineWidth = 74; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(560, 1130); g.lineTo(730, 1290); g.lineTo(1120, 830); g.stroke(); } g.restore();
    g.textAlign = 'left'; g.fillStyle = cl; g.font = `800 50px ${F1}`; g.fillText(String(x.rot || 'Dica rápida').slice(0, 28), 90, 128); g.fillRect(90, 178, 120, 9); const o = letreiro(g, x.t || '', 900, 126, 66, 6), lh = o.tam * 1.12; g.fillStyle = '#fff'; o.L.forEach((p, j) => g.fillText(p.join(' '), 90, 300 + lh * (j + .5))); let y = 300 + lh * o.L.length + 52;
    if (x.r) { let tam = 48, L; do { g.font = `600 ${tam}px ${F2}`; L = linhas(g, x.r, 880); tam -= 3; } while (tam > 34 && y + L.length * tam * 1.4 > 1200); g.fillStyle = mistura2(cor, '#ffffff', .84); L.slice(0, 5).forEach((p, j) => g.fillText(p.join(' '), 90, y + (tam + 3) * 1.36 * (j + .5))); }
    g.font = `700 38px ${F2}`; g.fillStyle = cl; g.fillText(pe, x.logo ? 190 : 90, 1262); logo(132, 1262, 66); return;
  }
  if (mod === 'peca') {
    const [a, b2] = im || [], me = AL / 2 - 70, bota = (m, y, h) => { if (!m) { g.fillStyle = '#d9d4e6'; g.fillRect(0, y, LA, h); return; } const e = Math.max(LA / m.width, h / m.height), cw = LA / e, ch = h / e; g.drawImage(m, (m.width - cw) / 2, (m.height - ch) / 2, cw, ch, 0, y, LA, h); }; g.fillStyle = '#0b1116'; g.fillRect(0, 0, LA, AL); bota(a, 0, me); bota(b2, me + 10, me); g.fillStyle = cor; g.fillRect(0, me, LA, 10);
    const placa = (t, y, f, c) => { g.font = `800 38px ${F1}`; g.textAlign = 'left'; const w = g.measureText(t).width + 48; g.fillStyle = f; rr(g, 48, y, w, 72, 14); g.fill(); g.fillStyle = c; g.fillText(t, 72, y + 38); }; placa(x.la || 'Desenho', 44, 'rgba(11,17,22,.86)', '#fff'); placa(x.lb || 'Pronto', me + 54, cor, '#120d24');
    g.save(); g.translate(LA / 2, me + 5); g.fillStyle = cor; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill(); g.strokeStyle = '#120d24'; g.lineWidth = 11; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, 24); g.moveTo(-22, 4); g.lineTo(0, 26); g.lineTo(22, 4); g.stroke(); g.restore();
    const o = letreiro(g, x.t || '', x.logo ? 820 : 940, 56, 36, 2), lh = o.tam * 1.12, y0 = me * 2 + 10 + (AL - me * 2 - 10) / 2 - lh * o.L.length / 2; g.textAlign = 'left'; g.fillStyle = '#fff'; o.L.forEach((p, j) => g.fillText(p.join(' '), 60, y0 + lh * (j + .5))); logo(985, me * 2 + 10 + (AL - me * 2 - 10) / 2, 66); return;
  }
  if (mod === 'aula') {
    const n = x.n || 0, tot = x.tot || 4, forte = mistura2(cor, '#1a0f4a', .45), escr = '#161338', cinza = mistura2(cor, '#ffffff', .7), pontos = (X, c1, c2) => { for (let i = 0, p = X; i < tot; i++) { const w = i === n ? 74 : 24; g.fillStyle = i === n ? c1 : c2; rr(g, p, 1258, w, 24, 12); g.fill(); p += w + 16; } };
    if (!n) { g.fillStyle = forte; g.fillRect(0, 0, LA, AL); let y = 90; if (im) { const h = 560, e = Math.max(LA / im.width, h / im.height), cw = LA / e, ch = h / e; g.drawImage(im, (im.width - cw) / 2, (im.height - ch) / 2, cw, ch, 0, 0, LA, h); y = 640; } g.textAlign = 'left'; g.fillStyle = mistura2(cor, '#ffffff', .66); g.font = `800 46px ${F1}`; g.fillText('Aula em ' + (tot - 1) + ' passos', 90, y + 30); const o = letreiro(g, x.t || '', 900, im ? 104 : 136, 60, im ? 4 : 5), lh = o.tam * 1.1; g.fillStyle = '#fff'; o.L.forEach((p, j) => g.fillText(p.join(' '), 90, y + 100 + lh * (j + .5))); pontos(90, '#fff', 'rgba(255,255,255,.35)'); g.textAlign = 'right'; g.font = `700 38px ${F2}`; g.fillStyle = '#fff'; g.fillText('Arraste para o lado', 990, 1270); return; }
    g.fillStyle = '#fff'; g.fillRect(0, 0, LA, AL); g.fillStyle = forte; g.fillRect(0, 0, 290, AL); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `800 330px ${F1}`; g.fillText(String(n), 145, 640); g.textAlign = 'left'; g.fillStyle = forte; g.font = `800 40px ${F1}`; g.fillText('Passo ' + n + ' de ' + (tot - 1), 360, 150); const o = letreiro(g, x.t || '', 650, 96, 54, 5), lh = o.tam * 1.1; g.fillStyle = escr; o.L.forEach((p, j) => g.fillText(p.join(' '), 360, 240 + lh * (j + .5))); let y = 240 + lh * o.L.length + 60, tam = 50, L; do { g.font = `500 ${tam}px ${F2}`; L = linhas(g, x.r || '', 640); tam -= 2; } while (tam > 32 && y + L.length * (tam + 2) * 1.4 > 1190); g.fillStyle = '#46426a'; L.slice(0, 13).forEach((p, j) => g.fillText(p.join(' '), 360, y + (tam + 2) * 1.4 * (j + .5))); pontos(360, forte, cinza); g.textAlign = 'right'; g.font = `700 32px ${F2}`; g.fillStyle = '#6b6790'; g.fillText(pe.slice(0, 24), 1020, 1270); return;
  }
  const F = (x.ficha || []).filter(f => f && f[1]).slice(0, 3), breu = '#0b1116', o = letreiro(g, x.t || '', 928, 84, 52, 2), lh = o.tam * 1.12, hr = 82, HB = o.L.length * lh + (F.length ? F.length * hr + 40 : 130) + 120, HI = Math.max(620, AL - HB); g.fillStyle = breu; g.fillRect(0, 0, LA, AL);
  if (im) { const e = Math.max(LA / im.width, HI / im.height), cw = LA / e, ch = HI / e; g.drawImage(im, (im.width - cw) / 2, (im.height - ch) / 2, cw, ch, 0, 0, LA, HI); } let v = g.createLinearGradient(0, HI - 260, 0, HI); v.addColorStop(0, 'rgba(11,17,22,0)'); v.addColorStop(1, breu); g.fillStyle = v; g.fillRect(0, HI - 260, LA, 261); v = g.createLinearGradient(0, 0, 0, 230); v.addColorStop(0, 'rgba(11,17,22,.78)'); v.addColorStop(1, 'rgba(11,17,22,0)'); g.fillStyle = v; g.fillRect(0, 0, LA, 230);
  g.textAlign = 'left'; g.fillStyle = cor; g.fillRect(76, 72, 10, 50); g.fillStyle = '#fff'; g.font = `800 40px ${F1}`; g.fillText(x.e || 'Ficha do caso', 108, 98); logo(960, 100, 70); g.font = `800 ${o.tam}px ${F1}`; o.L.forEach((p, j) => g.fillText(p.join(' '), 76, HI + 10 + lh * (j + .5))); let y = HI + 10 + lh * o.L.length + 28;
  F.forEach((f, i) => { const Y = y + i * hr; g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(76, Y, 928, 3); g.textAlign = 'left'; g.fillStyle = '#a9bac0'; g.font = `600 36px ${F2}`; g.fillText(f[0], 76, Y + hr / 2 + 2); g.textAlign = 'right'; g.fillStyle = '#fff'; let t = 40; do { g.font = `800 ${t}px ${F1}`; t -= 2; } while (t > 24 && g.measureText(f[1]).width > 640); g.fillText(f[1], 1004, Y + hr / 2 + 2); });
  g.textAlign = 'left'; if (!F.length && x.r) { g.font = `600 40px ${F2}`; g.fillStyle = '#c3d0d4'; linhas(g, x.r, 928).slice(0, 2).forEach((p, j) => g.fillText(p.join(' '), 76, y + 52 * (j + .5))); } g.font = `700 32px ${F2}`; g.fillStyle = cor; g.fillText(pe, 76, AL - 52);
}

async function pode() { const M = await lib(); return M.canEncodeVideo('avc', { width: W, height: H, bitrate: 7e6 }); }
/* amostra das músicas que já vêm no Ideali, só para ouvir */
const ouvir = nome => som({ t0: 1.2, t1: 30, cortes: [], pops: [], palavras: [] }, 14, nome);
/* desenho da música (0 a 1) e o melhor começo: onde ela engata, não a introdução */
function mapa(b, n = 160) {
  const c = b.getChannelData(0), q = Math.max(1, Math.floor(c.length / n)), V = []; for (let i = 0; i < n; i++) { let e = 0, k = 0; for (let j = i * q; j < Math.min(c.length, (i + 1) * q); j += 31) { e += c[j] * c[j]; k++; } V.push(Math.sqrt(e / (k || 1))); }
  const mx = Math.max(...V, 1e-6), seg = b.duration / n, jan = Math.max(1, Math.round(10 / seg)), fim = Math.max(1, n - Math.max(jan, Math.round(26 / seg))); let mel = 0, i0 = 0;
  if (b.duration > 34) { const S = []; for (let i = 0; i < fim; i++) { let t = 0; for (let j = i; j < i + jan; j++) t += V[j] || 0; S.push(t / jan); } mel = Math.max(...S); i0 = S.findIndex(x => x >= mel * .93); }
  return { v: V.map(x => x / mx), de: Math.max(0, Math.round((i0 * seg) * 10) / 10) };
}
window.EdMika = { capa, arte, previa, ouvir, mapa, assiste, monta, montaFotos, renderiza, trocaSom, pode, musicas };
