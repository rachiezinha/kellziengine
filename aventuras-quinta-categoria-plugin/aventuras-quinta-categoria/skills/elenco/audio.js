// Trilha e efeitos sonoros gerados por código (WAV 44,1 kHz mono), sem arquivos de terceiros.
// musica(duracao)            -> Float32Array com uma trilha alegre em loop (C - Am - F - G)
// efeito(tipo)               -> Float32Array: pop, ding, campainha, magia, boom, whoosh, womp, estrela
// mixar(trilha, [{em, som, vol}]) e salvarWav(arquivo, amostras)
'use strict';
const fs = require('fs');
const SR = 44100;

const nota = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI -> Hz
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const tri = (f, t) => 2 * Math.abs(2 * ((f * t) % 1) - 1) - 1;
const quad = (f, t) => ((f * t) % 1 < 0.5 ? 1 : -1);

function musica(dur, bpm = 116) {
  const n = Math.round(dur * SR), out = new Float32Array(n);
  const b = 60 / bpm;
  const acordes = [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]]; // C Am F G
  const melodia = [72, 74, 76, 79, 76, 74, 72, 74, 72, 69, 72, 76, 74, 72, 69, 67, 69, 72, 77, 76, 74, 72, 69, 72, 71, 74, 79, 77, 76, 74, 72, 71];
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const batida = t / b, compasso = Math.floor(batida / 4) % 4, ac = acordes[compasso];
    const tb = (batida % 1) * b;
    let s = 0;
    s += 0.18 * tri(nota(ac[0] - 12), t) * env(tb, 0.01, 0.25); // baixo nos tempos
    const oit = Math.floor(batida * 2), to = ((batida * 2) % 1) * (b / 2);
    s += 0.05 * quad(nota(ac[oit % 3] + 12), t) * env(to, 0.005, 0.08); // arpejo
    const mi = Math.floor(batida) % melodia.length;
    if (Math.floor(batida) % 8 !== 7) s += 0.07 * tri(nota(melodia[mi]), t) * env(tb, 0.01, 0.3);
    if (Math.floor(batida * 2) % 2 === 1) { const x = Math.sin(i * 12.9898) * 43758.5453; s += 0.03 * ((x - Math.floor(x)) * 2 - 1) * env(to, 0.001, 0.03); }
    out[i] = s;
  }
  return out;
}

function gerar(dur, fn) { const n = Math.round(dur * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = fn(i / SR, i); return o; }
let semente = 1;
const ruido = () => { semente = (semente * 16807) % 2147483647; return semente / 1073741823.5 - 1; };

function efeito(tipo) {
  switch (tipo) {
    case 'pop': return gerar(0.12, (t) => 0.5 * Math.sin(2 * Math.PI * (900 - 3000 * t) * t) * env(t, 0.002, 0.03));
    case 'ding': return gerar(0.9, (t) => 0.35 * (Math.sin(2 * Math.PI * 1318 * t) * env(t, 0.003, 0.2) + (t > 0.12 ? Math.sin(2 * Math.PI * 1760 * (t - 0.12)) * env(t - 0.12, 0.003, 0.3) : 0)));
    case 'campainha': return gerar(1.3, (t) => 0.35 * (t < 0.5 ? Math.sin(2 * Math.PI * 784 * t) * env(t, 0.003, 0.35) : Math.sin(2 * Math.PI * 622 * (t - 0.5)) * env(t - 0.5, 0.003, 0.4)));
    case 'magia': return gerar(1.4, (t) => { let s = 0; for (let k = 0; k < 6; k++) { const tk = t - k * 0.12; if (tk > 0) s += Math.sin(2 * Math.PI * nota(76 + k * 3) * tk) * env(tk, 0.005, 0.25); } return 0.16 * s + 0.08 * ruido() * env(t, 0.6, 0.4); });
    case 'boom': { let lp = 0; return gerar(1.0, (t) => { lp += 0.06 * (ruido() - lp); return 0.9 * lp * env(t, 0.005, 0.25) + 0.5 * Math.sin(2 * Math.PI * (80 - 40 * t) * t) * env(t, 0.005, 0.3); }); }
    case 'whoosh': { let lp = 0; return gerar(0.5, (t) => { const k = 0.02 + 0.2 * Math.sin(Math.PI * t / 0.5); lp += k * (ruido() - lp); return 0.6 * lp * Math.sin(Math.PI * t / 0.5); }); }
    case 'womp': return gerar(2.2, (t) => { const i = Math.min(3, Math.floor(t / 0.45)), tt = t - i * 0.45; const f = [311, 294, 277, 262][i] * (i === 3 ? 1 - 0.04 * Math.sin(tt * 30) : 1); const d = i === 3 ? 0.9 : 0.3; return 0.22 * (tri(f, t) * 0.7 + quad(f, t) * 0.3) * env(tt, 0.02, d) * (t < 2.2 ? 1 : 0); });
    case 'estrela': return gerar(0.5, (t) => 0.25 * Math.sin(2 * Math.PI * (1200 + 1400 * t) * t) * env(t, 0.004, 0.12));
    default: throw new Error('efeito desconhecido: ' + tipo);
  }
}

function mixar(base, eventos) {
  const out = Float32Array.from(base);
  for (const { em, som, vol = 1 } of eventos) {
    const s = typeof som === 'string' ? efeito(som) : som;
    const i0 = Math.round(em * SR);
    for (let i = 0; i < s.length && i0 + i < out.length; i++) if (i0 + i >= 0) out[i0 + i] += s[i] * vol;
  }
  return out;
}

function salvarWav(arquivo, a) {
  let pico = 0; for (const v of a) pico = Math.max(pico, Math.abs(v));
  const g = pico > 0.98 ? 0.98 / pico : 1;
  const buf = Buffer.alloc(44 + a.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + a.length * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(a.length * 2, 40);
  for (let i = 0; i < a.length; i++) buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, a[i] * g)) * 32767), 44 + i * 2);
  fs.writeFileSync(arquivo, buf);
}

module.exports = { SR, musica, efeito, mixar, salvarWav };
