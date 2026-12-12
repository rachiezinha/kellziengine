// Cenários do elenco em SVG plano 1080 x 1920 (9:16), no mesmo traço dos personagens.
// Cada cenário aceita { hora: 'dia' | 'tarde' | 'noite', t: segundos } e tem um chão onde os pés ficam (CHAO).
'use strict';
const { nuvemPontos, nuvemElipse, escurecer, clarear, CONTORNO, motivo } = require('./personagem.js');

const W = 1080, H = 1920, CHAO = 1640;
const LW = 6;
// No 16:9 o palco se estende EXT px para cada lado (de -740 a 1820) e a janela padrão é VISTA16.
const EXT = 740;
const VISTA16 = { x: -EXT, y: 380, w: W + 2 * EXT, h: (W + 2 * EXT) * 9 / 16 };
let X0 = 0, XW = W, LARGO = false;
let LUA = ''; // a lua da noite vai para a camada de luzes (não escurece com a tinta da noite)
const XF = () => X0 + XW;
const nEsc = (n) => Math.round(n * XW / W);
const f1 = (n) => Math.round(n * 10) / 10;
const at = (o) => Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false).map(([k, v]) => `${k}="${v}"`).join(' ');
const P = (d, fill, o = {}) => `<path ${at({ d, fill: fill || 'none', stroke: o.stroke === undefined ? CONTORNO : o.stroke, 'stroke-width': o.sw === undefined ? LW : o.sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: o.op, transform: o.tf })}/>`;
const R = (x, y, w, h, fill, o = {}) => `<rect ${at({ x: f1(x), y: f1(y), width: f1(w), height: f1(h), rx: o.rx || 0, fill: fill || 'none', stroke: o.stroke === undefined ? CONTORNO : o.stroke, 'stroke-width': o.sw === undefined ? LW : o.sw, opacity: o.op, transform: o.tf })}/>`;
const E = (cx, cy, rx, ry, fill, o = {}) => `<ellipse ${at({ cx: f1(cx), cy: f1(cy), rx: f1(rx), ry: f1(ry), fill: fill || 'none', stroke: o.stroke === undefined ? CONTORNO : o.stroke, 'stroke-width': o.sw === undefined ? LW : o.sw, opacity: o.op, transform: o.tf })}/>`;
const C = (cx, cy, r, fill, o) => E(cx, cy, r, r, fill, o);
const SEM = { stroke: 'none' };

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const CEUS = {
  dia: { topo: '#9fd4e6', base: '#f3ead3', sol: '#fbe39a', nuvem: '#fffaf0' },
  tarde: { topo: '#f0a05a', base: '#fbe0b0', sol: '#ffd27a', nuvem: '#ffe9d0' },
  noite: { topo: '#1d2550', base: '#4a4f86', sol: '#f6efc8', nuvem: '#6a6fa3' },
};
const TINTA = { dia: () => '', tarde: () => `<rect x="${X0}" width="${XW}" height="${H}" fill="#ff8a3a" opacity="0.10"/>`, noite: (op = 0.48) => `<rect x="${X0}" width="${XW}" height="${H}" fill="#141a45" opacity="${op}"/>` };

// ---------- peças reutilizáveis ----------
function ceu(hora, t, ate = 1400, id = 'c') {
  const c = CEUS[hora] || CEUS.dia;
  let s = `<defs><linearGradient id="${id}ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.topo}"/><stop offset="1" stop-color="${c.base}"/></linearGradient></defs>`;
  s += `<rect x="${X0}" width="${XW}" height="${ate}" fill="url(#${id}ceu)"/>`;
  if (hora === 'noite') {
    const r = rng(7);
    for (let i = 0; i < nEsc(70); i++) { const x = X0 + r() * XW, y = (LARGO ? 380 : 0) + r() * (ate * 0.7 - (LARGO ? 380 : 0)), k = 2 + r() * 3.5; s += C(x, y, k * (0.75 + 0.25 * Math.sin(t * 3 + i)), '#fff6d6', { stroke: 'none', op: 0.85 }); }
    const [lx, ly] = LARGO ? [1500, 620] : [820, 260];
    const lua = C(lx, ly, 84, c.sol, { sw: 5 }) + C(lx - 30, ly - 20, 14, '#e2dab0', SEM) + C(lx + 30, ly + 30, 10, '#e2dab0', SEM);
    s += lua;
    if (!id.startsWith('jan')) LUA = C(lx, ly, 170, '#f6efc8', { stroke: 'none', op: 0.14 }) + lua;
    const ec = (t % 6) / 1.2; // estrela cadente a cada 6 s
    if (ec < 1) { const ex = X0 + XW * (0.15 + 0.5 * ec), ey = (LARGO ? 480 : 140) + 200 * ec; s += P(`M${f1(ex)} ${f1(ey)} L${f1(ex - 160)} ${f1(ey - 64)}`, null, { stroke: '#fff6d6', sw: 5, op: 1 - ec }) + C(ex, ey, 7, '#fffbe6', { stroke: 'none', op: 1 - ec * 0.5 }); }
  } else {
    const y = LARGO ? (hora === 'tarde' ? 800 : 620) : hora === 'tarde' ? 520 : 260, sx = LARGO ? 1500 : 840;
    s += C(sx, y, 140, c.sol, { stroke: 'none', op: 0.35 }) + C(sx, y, 92, c.sol, { sw: 5 });
  }
  const dx = (t * 12) % (XW + 600);
  const nuvens = LARGO ? [[-560, 640, 1], [120, 760, 0.8], [700, 560, 0.7], [1180, 720, 0.9], [1700, 600, 0.75]] : [[120, 300, 1], [620, 470, 0.8], [980, 200, 0.65]];
  for (const [x, y, k] of nuvens) {
    const xx = X0 + ((x - X0 + dx + 300) % (XW + 600)) - 300;
    s += nuvem(xx, y, k, c.nuvem);
  }
  return s;
}
function nuvem(x, y, k, cor) {
  const pts = [[x - 120 * k, y + 30 * k], [x - 90 * k, y - 20 * k], [x - 30 * k, y - 50 * k], [x + 40 * k, y - 40 * k], [x + 100 * k, y - 10 * k], [x + 130 * k, y + 30 * k]];
  return P(nuvemPontos(pts, 0.6, false) + ' Z', cor, { sw: 5 });
}
function colinas(y, cor, cor2, seed = 1) {
  const r = rng(seed);
  let d = `M${X0} ${y + 40}`;
  for (let x = X0; x <= XF(); x += 180) d += ` Q${x + 90} ${y - 60 - r() * 60} ${x + 180} ${y + 10 + r() * 30}`;
  let s = P(d + ` L${XF()} ${H} L${X0} ${H} Z`, cor, { sw: 5 });
  if (cor2) { let d2 = `M${X0} ${y + 120}`; for (let x = X0 - 90; x <= XF(); x += 240) d2 += ` Q${x + 120} ${y + 30 - r() * 50} ${x + 240} ${y + 120}`; s += P(d2 + ` L${XF()} ${H} L${X0} ${H} Z`, cor2, { sw: 5 }); }
  return s;
}
function casa(x, base, w, h, parede, telhado, noite, op = {}) {
  const topo = base - h;
  let s = R(x, topo, w, h, parede);
  const tr = op.torre;
  if (tr) s += P(`M${x - 16} ${topo + 4} L${x + w / 2} ${topo - w * 0.9} L${x + w + 16} ${topo + 4} Z`, telhado);
  else s += P(`M${x - 22} ${topo + 8} L${x + w * 0.5} ${topo - h * 0.42} L${x + w + 22} ${topo + 8} Z`, telhado) + P(`M${x + 6} ${topo - 6} L${x + w - 6} ${topo - 6}`, null, { stroke: escurecer(telhado, 0.8), sw: 5 });
  if (op.chamine) s += R(x + w * 0.7, topo - h * 0.36, 34, 70, escurecer(parede, 0.85));
  const jw = Math.min(56, w * 0.24);
  const luzes = [];
  const janelas = op.janelas || [[x + w * 0.2, topo + h * 0.22], [x + w * 0.8 - jw, topo + h * 0.22]];
  for (const [jx, jy] of janelas) {
    s += R(jx, jy, jw, jw * 1.1, noite ? '#f8d77a' : '#bfe3ea', { rx: 6 }) + P(`M${jx + jw / 2} ${jy} L${jx + jw / 2} ${jy + jw * 1.1} M${jx} ${jy + jw * 0.55} L${jx + jw} ${jy + jw * 0.55}`, null, { sw: 4 });
    if (noite) luzes.push(R(jx, jy, jw, jw * 1.1, '#f8d77a', { rx: 6, sw: 4 }) + C(jx + jw / 2, jy + jw / 2, jw * 1.2, '#ffd36a', { stroke: 'none', op: 0.25 }));
  }
  if (!op.semPorta) s += P(`M${x + w / 2 - 34} ${base} L${x + w / 2 - 34} ${base - 92} Q${x + w / 2} ${base - 126} ${x + w / 2 + 34} ${base - 92} L${x + w / 2 + 34} ${base} Z`, '#8a5530') + C(x + w / 2 + 18, base - 48, 5, '#e8b62e', { sw: 3 });
  return { s, luzes: luzes.join('') };
}
function arvore(x, base, k, cor, tronco = '#8a5530') {
  return R(x - 22 * k, base - 170 * k, 44 * k, 170 * k, tronco, { rx: 8 }) +
    P(nuvemPontos(nuvemElipse(x, base - 250 * k, 130 * k, 120 * k, 11, 0, 360, 0.06), 0.62), cor) +
    P(`M${x - 50 * k} ${base - 270 * k} q20 -20 40 -10 M${x + 20 * k} ${base - 310 * k} q20 -14 38 0`, null, { stroke: escurecer(cor, 0.8), sw: 5 });
}
function arbusto(x, base, k, cor, flores) {
  let s = P(nuvemPontos(nuvemElipse(x, base - 40 * k, 90 * k, 55 * k, 9, 180, 360), 0.6, false) + ' Z', cor);
  if (flores) { const r = rng(Math.round(x)); for (let i = 0; i < 6; i++) s += C(x - 60 * k + r() * 120 * k, base - 20 * k - r() * 60 * k, 9 * k, flores, { sw: 3.5 }); }
  return s;
}
function poste(x, base, noite) {
  const s = R(x - 9, base - 420, 18, 420, '#3a2e2a', { rx: 6 }) + P(`M${x - 40} ${base - 420} L${x + 40} ${base - 420} L${x + 28} ${base - 500} L${x - 28} ${base - 500} Z`, noite ? '#ffe08a' : '#d8e6ea') + P(`M${x - 46} ${base - 500} L${x + 46} ${base - 500} L${x} ${base - 540} Z`, '#3a2e2a') + R(x - 30, base - 30, 60, 30, '#3a2e2a', { rx: 6 });
  const luz = noite ? C(x, base - 460, 160, '#ffd36a', { stroke: 'none', op: 0.22 }) + P(`M${x - 40} ${base - 420} L${x + 40} ${base - 420} L${x + 28} ${base - 500} L${x - 28} ${base - 500} Z`, '#ffe08a') : '';
  return { s, luz };
}
function chaoPedras(y, cor, seed = 3) {
  const r = rng(seed);
  let s = R(X0 - 10, y, XW + 20, H - y + 10, cor);
  for (let i = 0; i < nEsc(70); i++) { const yy = y + 30 + r() * (H - y - 40); const k = 0.4 + (yy - y) / (H - y); s += E(X0 + r() * XW, yy, 34 * k, 13 * k, escurecer(cor, 0.9), { stroke: escurecer(cor, 0.75), sw: 3 }); }
  return s;
}
function chaoTabuas(y, cor) {
  let s = R(X0 - 10, y, XW + 20, H - y + 10, cor);
  for (let i = 1; i < 9; i++) { const yy = y + (H - y) * Math.pow(i / 9, 1.4); s += P(`M${X0} ${f1(yy)} L${XF()} ${f1(yy)}`, null, { stroke: escurecer(cor, 0.78), sw: 4 }); }
  for (let i = LARGO ? -9 : 0; i < (LARGO ? 18 : 9); i++) { const xb = -200 + i * 185; s += P(`M${f1(W / 2 + (xb - W / 2) * 0.55)} ${y} L${xb} ${H}`, null, { stroke: escurecer(cor, 0.82), sw: 3 }); }
  return s;
}
function parede(cor, ate, tipo) {
  let s = R(X0 - 10, -10, XW + 20, ate + 10, cor);
  const ini = (passo, desl = 0) => desl + Math.floor((X0 - desl) / passo) * passo;
  if (tipo === 'tabuas') for (let x = ini(120); x < XF(); x += 120) s += P(`M${x} 0 L${x} ${ate}`, null, { stroke: escurecer(cor, 0.8), sw: 4 });
  if (tipo === 'listras') for (let x = ini(90, 30); x < XF(); x += 90) s += R(x, 0, 34, ate, clarear(cor, 0.25), SEM);
  if (tipo === 'pedras') {
    const r = rng(11);
    for (let y = 0, l = 0; y < ate; y += 110, l++) for (let x = ini(220) + (l % 2) * -110; x < XF(); x += 220) s += R(x + 6, y + 6, 208, 98, escurecer(cor, 0.94 + r() * 0.06), { rx: 14, stroke: escurecer(cor, 0.72), sw: 4 });
  }
  return s;
}
function janelaInterna(x, y, w, h, hora, t, id) {
  const c = CEUS[hora] || CEUS.dia;
  let s = `<defs><clipPath id="${id}"><path d="M${x} ${y + h} L${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L${x + w} ${y + h} Z"/></clipPath></defs>`;
  s += `<g clip-path="url(#${id})">${R(x, y, w, h, c.topo, SEM)}${R(x, y + h * 0.55, w, h * 0.45, c.base, SEM)}`;
  if (hora === 'noite') s += C(x + w * 0.7, y + h * 0.3, w * 0.12, c.sol, SEM) + C(x + w * 0.25, y + h * 0.25, 4, '#fff6d6', SEM) + C(x + w * 0.45, y + h * 0.5, 3, '#fff6d6', SEM);
  else s += nuvem(x + w * 0.4 + ((t * 8) % 60), y + h * 0.35, 0.45, c.nuvem) + colinas(y + h * 0.75, '#a8c97a', null, 2).replace(/L-?[\d.]+ 1920 L-?[\d.]+ 1920/, `L${x + w} ${y + h} L${x} ${y + h}`);
  s += '</g>';
  s += P(`M${x} ${y + h} L${x} ${y + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${y + w / 2} L${x + w} ${y + h} Z`, null, { stroke: '#5a3420', sw: 14 }) + P(`M${x + w / 2} ${y} L${x + w / 2} ${y + h} M${x} ${y + h * 0.55} L${x + w} ${y + h * 0.55}`, null, { stroke: '#5a3420', sw: 9 });
  return s;
}
function tocha(x, y, t) {
  const fl = 1 + 0.12 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29);
  const base = R(x - 12, y, 24, 90, '#5a3420', { rx: 5 }) + P(`M${x - 26} ${y} L${x + 26} ${y} L${x + 18} ${y + 20} L${x - 18} ${y + 20} Z`, '#3a2e2a');
  const fogo = P(`M${x} ${y - 70 * fl} C${x + 34} ${y - 30} ${x + 26} ${y} ${x} ${y} C${x - 26} ${y} ${x - 34} ${y - 30} ${x} ${y - 70 * fl} Z`, '#ff9a3a', { sw: 4 }) + P(`M${x} ${y - 40 * fl} C${x + 14} ${y - 18} ${x + 10} ${y} ${x} ${y} C${x - 10} ${y} ${x - 14} ${y - 18} ${x} ${y - 40 * fl} Z`, '#ffe08a', SEM);
  return { s: base, luz: C(x, y - 30, 190 * fl, '#ffb45a', { stroke: 'none', op: 0.22 }) + fogo };
}
function barril(x, base, k = 1) {
  return R(x - 60 * k, base - 150 * k, 120 * k, 150 * k, '#a8683a', { rx: 30 * k }) + P(`M${x - 60 * k} ${base - 112 * k} L${x + 60 * k} ${base - 112 * k} M${x - 60 * k} ${base - 38 * k} L${x + 60 * k} ${base - 38 * k}`, null, { stroke: '#5a4a44', sw: 9 * k });
}
function caixote(x, base, k = 1, frutas) {
  let s = R(x - 70 * k, base - 100 * k, 140 * k, 100 * k, '#c8955a') + P(`M${x - 70 * k} ${base - 100 * k} L${x + 70 * k} ${base} M${x + 70 * k} ${base - 100 * k} L${x - 70 * k} ${base}`, null, { stroke: '#8a5530', sw: 5 });
  if (frutas) for (let i = 0; i < 5; i++) s += C(x - 48 * k + i * 24 * k, base - 108 * k - (i % 2) * 14 * k, 18 * k, frutas, { sw: 4 });
  return s;
}
function bandeirolas(y, cores, t) {
  const a = X0 - 20, L = XW + 40, n = nEsc(13);
  let s = P(`M${a} ${y} Q${a + L / 2} ${y + 140} ${a + L} ${y}`, null, { sw: 4 });
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * (L / n);
    const u = (x - a) / L, yy = y + 4 * 140 * u * (1 - u) * 0.5 * 2;
    const bal = 4 * Math.sin(t * 3 + i);
    s += P(`M${f1(x - 26)} ${f1(yy - 6)} L${f1(x + 26)} ${f1(yy - 6)} L${f1(x + bal)} ${f1(yy + 54)} Z`, cores[i % cores.length], { sw: 4 });
  }
  return s;
}
function toldo(x, y, w, c1, c2) {
  const n = 6, lw = w / n;
  let s = '';
  for (let i = 0; i < n; i++) s += P(`M${x + i * lw} ${y} L${x + (i + 1) * lw} ${y} L${x + (i + 1) * lw + 10} ${y + 120} L${x + i * lw + 10} ${y + 120} Z`, i % 2 ? c2 : c1, { sw: 4 });
  let d = `M${x + 10} ${y + 120}`;
  for (let i = 0; i < n; i++) d += ` Q${x + 10 + (i + 0.5) * lw} ${y + 170} ${x + 10 + (i + 1) * lw} ${y + 120}`;
  s += P(d + ' Z', c1, { sw: 4 }) + P(`M${x} ${y} L${x + w} ${y} L${x + w + 10} ${y + 120} L${x + 10} ${y + 120} Z`, null);
  return s;
}
function estante(x, y, w, h, seed) {
  const r = rng(seed);
  const cores = ['#a8322d', '#4f6b34', '#233d8c', '#e8b62e', '#5b3a8c', '#e46f82', '#8a5530', '#3a8a8a'];
  let s = R(x, y, w, h, '#7a4a2a');
  const prat = 4, ph = h / prat;
  for (let p = 0; p < prat; p++) {
    const yb = y + (p + 1) * ph - 14;
    s += R(x + 14, y + p * ph + 12, w - 28, ph - 26, '#4a2c18', SEM);
    let xx = x + 20;
    while (xx < x + w - 40) {
      const lw = 22 + r() * 20, lh = ph * (0.5 + r() * 0.3);
      if (r() < 0.1) { xx += 30; continue; }
      s += R(xx, yb - lh, lw, lh, cores[Math.floor(r() * cores.length)], { sw: 3.5, rx: 3 });
      xx += lw + 3;
    }
    s += R(x, y + (p + 1) * ph - 14, w, 16, '#8a5530', { sw: 4 });
  }
  return s;
}
function coqueiro(x, base, k) {
  const tx = x + 70 * k, ty = base - 560 * k;
  let s = P(`M${x} ${base} Q${x - 30 * k} ${base - 320 * k} ${tx} ${ty}`, null, { stroke: '#8a5530', sw: 34 * k }) + P(`M${x} ${base} Q${x - 30 * k} ${base - 320 * k} ${tx} ${ty}`, null, { stroke: '#a8683a', sw: 22 * k });
  for (const [a, b] of [[-130, 60], [140, 30], [-90, 100], [110, 100], [10, -100]]) s += P(`M${tx} ${ty} Q${tx + a / 2} ${ty + b * k - 60 * k} ${tx + a * k} ${ty + b * k}`, null, { stroke: '#5f9a3f', sw: 30 * k });
  return s + C(tx - 14 * k, ty + 30 * k, 20 * k, '#7a5a2a', { sw: 4 }) + C(tx + 16 * k, ty + 36 * k, 20 * k, '#7a5a2a', { sw: 4 });
}
// cordão de lampadinhas: { s: fio + bulbos apagados, luz: bulbos acesos (só à noite) }
function cordao(xa, xb, y, queda, t, noite, cores = ['#ffe08a', '#ff9ac0', '#9ee8ff', '#c9f59a']) {
  let s = P(`M${xa} ${y} Q${(xa + xb) / 2} ${y + queda * 2} ${xb} ${y}`, null, { sw: 4 });
  let luz = '';
  const n = Math.max(4, Math.round((xb - xa) / 70));
  for (let i = 1; i < n; i++) {
    const u = i / n, x = xa + (xb - xa) * u, yy = y + 4 * queda * u * (1 - u);
    const c = cores[i % cores.length];
    s += E(x, yy + 16, 10, 14, noite ? c : '#fbf5e8', { sw: 3 });
    if (noite) { const pis = 0.7 + 0.3 * Math.sin(t * 4 + i * 1.7); luz += C(x, yy + 16, 34, c, { stroke: 'none', op: 0.35 * pis }) + E(x, yy + 16, 10, 14, c, { sw: 3 }); }
  }
  return { s, luz };
}
function lapide(x, base, k, cor = '#a9a9b5', tipo = 0) {
  if (tipo === 1) return R(x - 10 * k, base - 150 * k, 20 * k, 150 * k, cor, { sw: 5 }) + R(x - 50 * k, base - 120 * k, 100 * k, 20 * k, cor, { sw: 5 });
  return P(`M${x - 55 * k} ${base} L${x - 55 * k} ${base - 100 * k} Q${x - 55 * k} ${base - 160 * k} ${x} ${base - 160 * k} Q${x + 55 * k} ${base - 160 * k} ${x + 55 * k} ${base - 100 * k} L${x + 55 * k} ${base} Z`, cor) +
    `<text x="${x}" y="${base - 90 * k}" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="${f1(32 * k)}" fill="${escurecer(cor, 0.6)}">RIP</text>` + P(`M${x - 30 * k} ${base - 60 * k} l60 0 M${x - 24 * k} ${base - 40 * k} l48 0`, null, { stroke: escurecer(cor, 0.75), sw: 3 });
}
function fantasma(x, y, k, t) {
  const v = 14 * Math.sin(t * 2.2 + x), a = 6 * Math.sin(t * 1.6 + x);
  const yy = y + v;
  return `<g transform="rotate(${f1(a)} ${x} ${yy})" opacity="0.92">` + P(`M${x - 46 * k} ${yy + 60 * k} L${x - 46 * k} ${yy - 10 * k} Q${x - 46 * k} ${yy - 70 * k} ${x} ${yy - 70 * k} Q${x + 46 * k} ${yy - 70 * k} ${x + 46 * k} ${yy - 10 * k} L${x + 46 * k} ${yy + 60 * k} Q${x + 31 * k} ${yy + 44 * k} ${x + 15 * k} ${yy + 60 * k} Q${x} ${yy + 44 * k} ${x - 15 * k} ${yy + 60 * k} Q${x - 31 * k} ${yy + 44 * k} ${x - 46 * k} ${yy + 60 * k} Z`, '#f4f6ff', { sw: 5 }) +
    C(x - 16 * k, yy - 18 * k, 7 * k, CONTORNO, SEM) + C(x + 16 * k, yy - 18 * k, 7 * k, CONTORNO, SEM) + E(x, yy + 6 * k, 8 * k, 10 * k, CONTORNO, SEM) + C(x - 28 * k, yy - 2 * k, 7 * k, '#f2a0b8', { stroke: 'none', op: 0.7 }) + C(x + 28 * k, yy - 2 * k, 7 * k, '#f2a0b8', { stroke: 'none', op: 0.7 }) + '</g>';
}
function predio(x, base, w, h, cor, noite, seed) {
  const r = rng(seed);
  let s = R(x, base - h, w, h, cor, { sw: 5 }), luz = '';
  for (let yy = base - h + 30; yy < base - 50; yy += 60) for (let xx = x + 22; xx < x + w - 40; xx += 52) {
    const acesa = r() < 0.55;
    s += R(xx, yy, 28, 34, noite && acesa ? '#3a3550' : '#bfd8e6', { sw: 3 });
    if (noite && acesa) luz += R(xx, yy, 28, 34, '#ffd77a', { sw: 3 }) + C(xx + 14, yy + 17, 30, '#ffd36a', { stroke: 'none', op: 0.16 });
  }
  return { s, luz };
}
function banco(x, base, k = 1) {
  return R(x - 120 * k, base - 90 * k, 240 * k, 22 * k, '#a8683a', { sw: 5 }) + R(x - 120 * k, base - 150 * k, 240 * k, 22 * k, '#a8683a', { sw: 5 }) + R(x - 120 * k, base - 120 * k, 240 * k, 18 * k, '#8a5530', { sw: 4 }) + R(x - 110 * k, base - 70 * k, 14 * k, 70 * k, '#3a2e2a', SEM) + R(x + 96 * k, base - 70 * k, 14 * k, 70 * k, '#3a2e2a', SEM);
}
const TXT = (x, y, txt, tam, cor) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="${tam}" fill="${cor}">${txt}</text>`;
// ---------- móveis e enfeites de casa ----------
// papel de parede com motivo repetido (coracao, estrela, lua, flor, losango, bolinha) e rodapé/lambri
function papel(cor, ate, mot, corMot, passo = 120, lambri) {
  let s = R(X0 - 10, -10, XW + 20, ate + 10, cor);
  for (let y = 40, l = 0; y < (lambri ? lambri.y : ate) - 20; y += passo, l++) for (let x = Math.floor(X0 / passo) * passo + (l % 2) * passo / 2; x < XF() + passo; x += passo) {
    if (mot === 'bolinha') s += C(x, y, 7, corMot, SEM);
    else if (mot === 'listra') s += R(x - 14, 0, 28, ate, corMot, SEM);
    else s += motivo(mot === 'lua_estrela' ? (l % 2 ? 'lua' : 'estrela') : mot, x, y, 0.9, corMot).replace(/stroke="#3b2418"/g, 'stroke="none"');
  }
  if (lambri) { s += R(X0 - 10, lambri.y, XW + 20, ate - lambri.y, lambri.cor) + R(X0 - 10, lambri.y - 10, XW + 20, 20, lambri.friso || escurecer(lambri.cor, 0.85)); for (let x = Math.floor(X0 / 120) * 120 + 20; x < XF(); x += 120) s += R(x, lambri.y + 30, 80, ate - lambri.y - 60, null, { stroke: escurecer(lambri.cor, 0.88), sw: 4, rx: 6 }); }
  return s + R(X0 - 10, ate - 24, XW + 20, 24, escurecer(lambri ? lambri.cor : cor, 0.75));
}
function cortinas(x, y, w, h, cor, t, laco) {
  const b = 6 * Math.sin(t * 1.2);
  let s = R(x - 30, y - 30, w + 60, 14, '#8a5530', { rx: 7 });
  s += P(`M${x - 24} ${y - 20} L${x + w * 0.22} ${y - 20} Q${x + w * 0.12 + b} ${y + h * 0.5} ${x + w * 0.2} ${y + h + 20} L${x - 24} ${y + h + 20} Z`, cor);
  s += P(`M${x + w + 24} ${y - 20} L${x + w * 0.78} ${y - 20} Q${x + w * 0.88 - b} ${y + h * 0.5} ${x + w * 0.8} ${y + h + 20} L${x + w + 24} ${y + h + 20} Z`, cor);
  if (laco) s += motivo('coracao', x + w * 0.12, y + h * 0.55, 1.2, laco) + motivo('coracao', x + w * 0.88, y + h * 0.55, 1.2, laco);
  return s;
}
// cama vista de frente: cabeceira, colchão, cobertor e travesseiro
function cama(x, base, w, o = {}) {
  const cab = o.cabeceira || '#a8683a', cob = o.coberta || '#9ec3e0';
  let s = '';
  if (o.dossel) s += P(`M${x - 10} ${base - 520} L${x + w + 10} ${base - 520}`, null, { stroke: '#fbf5e8', sw: 14 }) + P(`M${x - 10} ${base - 520} Q${x + 30} ${base - 300} ${x - 6} ${base - 90} L${x + 40} ${base - 90} Q${x + 60} ${base - 330} ${x + 60} ${base - 520} Z M${x + w + 10} ${base - 520} Q${x + w - 30} ${base - 300} ${x + w + 6} ${base - 90} L${x + w - 40} ${base - 90} Q${x + w - 60} ${base - 330} ${x + w - 60} ${base - 520} Z`, o.dossel, { op: 0.9 }) + P(`M${x - 10} ${base - 520} Q${x + w / 2} ${base - 440} ${x + w + 10} ${base - 520}`, null, { stroke: o.dossel, sw: 26 });
  s += P(`M${x} ${base} L${x} ${base - (o.alta || 300)} Q${x + w / 2} ${base - (o.alta || 300) - 60} ${x + w} ${base - (o.alta || 300)} L${x + w} ${base} Z`, cab);
  if (o.emblema) s += motivo(o.emblema, x + w / 2, base - (o.alta || 300) + 20, 2, o.corEmblema || '#e8b62e');
  s += R(x + 14, base - 150, w - 28, 60, '#fbf5e8', { rx: 14 });
  s += R(x + 40, base - 200, w * 0.36, 70, o.travesseiro || '#fbf5e8', { rx: 26 });
  if (o.orelhasTrav) s += P(`M${x + 54} ${base - 190} L${x + 60} ${base - 226} L${x + 84} ${base - 196} Z M${x + 40 + w * 0.36 - 14} ${base - 190} L${x + 40 + w * 0.36 - 20} ${base - 226} L${x + 40 + w * 0.36 - 44} ${base - 196} Z`, o.travesseiro);
  s += P(`M${x - 6} ${base - 120} Q${x + w * 0.5} ${base - 150} ${x + w + 6} ${base - 120} L${x + w + 10} ${base - 10} Q${x + w * 0.5} ${base + 6} ${x - 10} ${base - 10} Z`, cob);
  if (o.estampa) for (const [u, v] of [[0.2, 0.5], [0.45, 0.35], [0.7, 0.55], [0.85, 0.3], [0.32, 0.8], [0.6, 0.82]]) s += motivo(o.estampa, x + w * u, base - 120 + 110 * v, 1, o.corEstampa || '#fbf5e8');
  if (o.bagunca) s += P(`M${x + w * 0.3} ${base - 130} Q${x + w * 0.5} ${base - 180} ${x + w * 0.7} ${base - 120} Q${x + w * 0.55} ${base - 100} ${x + w * 0.3} ${base - 130} Z`, escurecer(cob, 0.9));
  s += R(x + 6, base - 6, 20, 40, escurecer(cab, 0.8), SEM) + R(x + w - 26, base - 6, 20, 40, escurecer(cab, 0.8), SEM);
  return s;
}
function vaso(x, base, k = 1, folha = '#6e9e52', cor = '#c8955a') {
  return P(nuvemPontos(nuvemElipse(x, base - 90 * k, 60 * k, 70 * k, 9, 0, 360, 0.06), 0.6), folha) + P(`M${x - 40 * k} ${base - 60 * k} L${x + 40 * k} ${base - 60 * k} L${x + 30 * k} ${base} L${x - 30 * k} ${base} Z`, cor);
}
function quadro(x, y, w, h, fundo, conteudo = '', moldura = '#8a5530', ang = 0) {
  return `<g transform="rotate(${ang} ${x + w / 2} ${y + h / 2})">` + R(x, y, w, h, fundo, { sw: 5 }) + conteudo + R(x - 6, y - 6, w + 12, h + 12, null, { stroke: moldura, sw: 10 }) + '</g>';
}
function abajur(x, base, cor, noite) {
  const s = R(x - 8, base - 110, 16, 110, '#5a4a44', SEM) + P(`M${x - 46} ${base - 110} L${x + 46} ${base - 110} L${x + 30} ${base - 180} L${x - 30} ${base - 180} Z`, cor);
  return { s, luz: noite ? C(x, base - 140, 230, '#ffd36a', { stroke: 'none', op: 0.22 }) + P(`M${x - 46} ${base - 110} L${x + 46} ${base - 110} L${x + 30} ${base - 180} L${x - 30} ${base - 180} Z`, '#ffe9a0') : '' };
}
function mesa(x, base, w, cor = '#a8683a', alt = 190) {
  return R(x, base - alt, w, 26, cor) + R(x + 14, base - alt + 26, 20, alt - 26, escurecer(cor, 0.85), { sw: 4 }) + R(x + w - 34, base - alt + 26, 20, alt - 26, escurecer(cor, 0.85), { sw: 4 });
}
function livros(x, base, n, seed, alt = 70) {
  const r = rng(seed), cores = ['#a8322d', '#4f6b34', '#233d8c', '#e8b62e', '#5b3a8c', '#e46f82', '#3a8a8a'];
  let s = '', xx = x;
  for (let i = 0; i < n; i++) { const w = 18 + r() * 14, h = alt * (0.7 + r() * 0.3); s += R(xx, base - h, w, h, cores[Math.floor(r() * cores.length)], { sw: 3.5, rx: 3 }); xx += w + 2; }
  return s;
}
function pilhaLivros(x, base, n, seed) {
  const r = rng(seed), cores = ['#a8322d', '#4f6b34', '#233d8c', '#e8b62e', '#5a6070', '#7a3b2e'];
  let s = '';
  for (let i = 0; i < n; i++) { const w = 110 + r() * 30, dx = (r() - 0.5) * 14; s += R(x - w / 2 + dx, base - (i + 1) * 24, w, 24, cores[Math.floor(r() * cores.length)], { sw: 3.5, rx: 3 }); }
  return s;
}
function tapete(x, y, rx, ry, cor, borda, forma) {
  if (forma === 'coracao') return motivo('coracao', x, y, rx / 18, cor).replace(/transform="[^"]*"/, '') ;
  return E(x, y, rx, ry, cor) + (borda ? E(x, y, rx * 0.8, ry * 0.75, null, { stroke: borda, sw: 6 }) : '');
}
function gatinho(x, base, k, t, dormindo) {
  const r = 1 + 0.03 * Math.sin(t * 2);
  let s = E(x, base - 30 * k, 60 * k * r, 34 * k * r, '#2b2238') + C(x + 44 * k, base - 50 * k, 28 * k, '#2b2238') + P(`M${x + 24 * k} ${base - 66 * k} L${x + 28 * k} ${base - 96 * k} L${x + 44 * k} ${base - 74 * k} Z M${x + 50 * k} ${base - 74 * k} L${x + 64 * k} ${base - 96 * k} L${x + 68 * k} ${base - 64 * k} Z`, '#2b2238');
  s += P(`M${x - 56 * k} ${base - 30 * k} Q${x - 96 * k} ${base - 40 * k} ${x - 80 * k} ${base - 6 * k}`, null, { stroke: '#2b2238', sw: 14 * k });
  s += dormindo ? P(`M${x + 32 * k} ${base - 52 * k} q6 5 12 0 M${x + 48 * k} ${base - 52 * k} q6 5 12 0`, null, { stroke: '#f2c94c', sw: 3 }) : C(x + 36 * k, base - 54 * k, 4 * k, '#f2c94c', SEM) + C(x + 54 * k, base - 54 * k, 4 * k, '#f2c94c', SEM);
  return s + C(x + 30 * k, base - 42 * k, 4 * k, '#f2a0b8', { stroke: 'none', op: 0.8 }) + C(x + 60 * k, base - 42 * k, 4 * k, '#f2a0b8', { stroke: 'none', op: 0.8 });
}
function monitor(x, y, w, h, tela, conteudo = '', moldura = '#1c1826') {
  return R(x, y, w, h, moldura, { rx: 12 }) + R(x + 12, y + 12, w - 24, h - 24, tela, { rx: 6, sw: 4 }) + conteudo + R(x + w / 2 - 14, y + h, 28, 40, moldura, SEM) + R(x + w / 2 - 44, y + h + 36, 88, 12, moldura, { rx: 6, sw: 3 });
}
// gabinete de PC com lateral de vidro e ventoinhas (fan: cor ou função que devolve cor)
function gabinete(x, base, w, h, cor, vidro, fan, t, noite) {
  const fc = typeof fan === 'function' ? fan : () => fan;
  let s = sombra(x + w / 2, base + 2, w * 0.6) + R(x, base - h, w, h, cor, { rx: 10 }) + R(x + 10, base - h + 12, w * 0.66, h - 24, vidro, { rx: 6, sw: 3 }) + C(x + w - 14, base - h + 18, 5, fc(0), { sw: 2 });
  let luz = '';
  const cx = x + 10 + w * 0.33, r = Math.min(w * 0.27, h * 0.17);
  for (const y of [base - h + h * 0.3, base - h + h * 0.68]) {
    s += C(cx, y, r, escurecer(vidro, 0.8), { stroke: fc(y), sw: 5 });
    for (let k = 0; k < 4; k++) s += P(`M${f1(cx)} ${f1(y)} L${f1(cx + r * 0.8 * Math.cos(t * 9 + k * 1.57))} ${f1(y + r * 0.8 * Math.sin(t * 9 + k * 1.57))}`, null, { stroke: '#6a6a76', sw: 6 });
    if (noite) luz += C(cx, y, r * 1.5, fc(y), { stroke: 'none', op: 0.28 });
  }
  return { s, luz };
}
function teclado(x, y, w, cor, tecla) {
  let s = R(x, y, w, 24, cor, { rx: 6, sw: 4 });
  const n = Math.floor((w - 12) / 21);
  for (let i = 0; i < n; i++) s += R(x + 7 + i * 21, y + 6, 16, 12, tecla(i), { sw: 0, stroke: 'none', rx: 2 });
  return s;
}
function cadeiraGamer(x, base, cor, cor2, extra = '') {
  return sombra(x, base + 6, 90) + R(x - 75, base - 400, 150, 260, cor, { rx: 34 }) + R(x - 50, base - 370, 100, 170, cor2, { rx: 22, sw: 0, stroke: 'none' }) + extra + R(x - 95, base - 170, 190, 50, cor, { rx: 18 }) + R(x - 10, base - 120, 20, 70, '#2a2438', SEM) + P(`M${x - 75} ${base - 40} L${x + 75} ${base - 40}`, null, { stroke: '#2a2438', sw: 14 }) + C(x - 75, base - 30, 10, '#2a2438', SEM) + C(x + 75, base - 30, 10, '#2a2438', SEM);
}
function vela(x, y, t) {
  const fl = 1 + 0.15 * Math.sin(t * 11);
  return { s: R(x - 12, y, 24, 60, '#fbf5e8', { sw: 4 }), luz: P(`M${x} ${y - 34 * fl} C${x + 14} ${y - 14} ${x + 10} ${y} ${x} ${y} C${x - 10} ${y} ${x - 14} ${y - 14} ${x} ${y - 34 * fl} Z`, '#ffcf5a', { sw: 3 }) + C(x, y - 14, 90, '#ffd36a', { stroke: 'none', op: 0.2 }) };
}

// ---------- detalhes de cômodo (mais carinho) ----------
const SOMBRA = '#2a1a10';
const sombra = (x, base, rx, op = 0.16) => E(x, base, rx, Math.max(8, rx * 0.09), SOMBRA, { stroke: 'none', op });
// forro com sanca e sombra suave na junção parede/chão e nos cantos
function teto(cor, y = 300) {
  return R(X0 - 10, -10, XW + 20, y + 10, clarear(cor, 0.15)) + R(X0 - 10, y - 6, XW + 20, 30, escurecer(cor, 0.92), { sw: 5 }) + R(X0 - 10, y + 24, XW + 20, 14, SOMBRA, { stroke: 'none', op: 0.1 });
}
function ambiente(chao) {
  let s = R(X0 - 10, chao, XW + 20, 26, SOMBRA, { stroke: 'none', op: 0.14 }) + R(X0 - 10, chao + 26, XW + 20, 40, SOMBRA, { stroke: 'none', op: 0.06 });
  for (const [x, w, op] of [[X0, 70, 0.07], [X0, 30, 0.06], [XF() - 70, 70, 0.07], [XF() - 30, 30, 0.06]]) s += R(x, 0, w, H, SOMBRA, { stroke: 'none', op });
  return s;
}
// facho de luz da janela no chão (dia/tarde: sol; noite: luar)
function facho(x, y, w, h, hora, chao = 1460) {
  const cor = hora === 'noite' ? '#cfd8ff' : '#fff3c4', op = hora === 'noite' ? 0.1 : 0.2;
  return P(`M${x + 40} ${chao + 14} L${x + w + 40} ${chao + 14} L${x + w + 240} ${chao + 230} L${x + 200} ${chao + 230} Z`, cor, { stroke: 'none', op });
}
function prateleira(x, y, w, cor = '#8a5530') {
  return R(x, y + 18, w, 16, SOMBRA, { stroke: 'none', op: 0.12 }) + R(x, y, w, 18, cor, { sw: 4, rx: 4 }) + P(`M${x + 24} ${y + 18} L${x + 24} ${y + 50} L${x + 54} ${y + 18} M${x + w - 24} ${y + 18} L${x + w - 24} ${y + 50} L${x + w - 54} ${y + 18}`, null, { stroke: escurecer(cor, 0.8), sw: 6 });
}
function criado(x, base, w, h, cor) {
  return sombra(x + w / 2, base, w * 0.6) + R(x, base - h, w, h, cor, { rx: 8 }) + R(x - 6, base - h - 4, w + 12, 18, escurecer(cor, 0.88), { rx: 6, sw: 4 }) + R(x + 14, base - h + 30, w - 28, h * 0.36, clarear(cor, 0.12), { rx: 6, sw: 4 }) + R(x + 14, base - h + 40 + h * 0.36, w - 28, h * 0.36, clarear(cor, 0.12), { rx: 6, sw: 4 }) + C(x + w / 2, base - h + 30 + h * 0.18, 6, '#e8b62e', { sw: 3 }) + C(x + w / 2, base - h + 40 + h * 0.54, 6, '#e8b62e', { sw: 3 });
}
function almofada(x, y, w, h, cor, det) {
  let s = R(x, y, w, h, cor, { rx: Math.min(w, h) * 0.38, sw: 5 }) + P(`M${x + w * 0.2} ${y + h * 0.2} Q${x + w * 0.5} ${y + h * 0.32} ${x + w * 0.8} ${y + h * 0.2}`, null, { stroke: escurecer(cor, 0.85), sw: 3 });
  if (det === 'botao') s += C(x + w / 2, y + h / 2, 6, escurecer(cor, 0.8), { sw: 3 });
  else if (det) s += motivo(det, x + w / 2, y + h / 2, Math.min(w, h) / 60, '#fbf5e8');
  return s;
}
// planta grande (costela-de-adão) num vaso
function planta(x, base, k = 1, vasoCor = '#e8dcc8', folha = '#5f9a4a') {
  let s = sombra(x, base, 70 * k);
  for (const [a, l] of [[-70, 1], [-40, 1.15], [-12, 1.25], [18, 1.2], [46, 1.1], [75, 0.95]]) {
    const rad = (a - 90) * Math.PI / 180, ex = x + Math.cos(rad) * 190 * k * l, ey = base - 110 * k + Math.sin(rad) * 190 * k * l;
    s += P(`M${x} ${base - 110 * k} Q${f1((x + ex) / 2)} ${f1(ey + 40 * k)} ${f1(ex)} ${f1(ey)}`, null, { stroke: '#3f6e34', sw: 5 * k });
    s += E(ex, ey, 52 * k, 36 * k, folha, { sw: 4, tf: `rotate(${a} ${f1(ex)} ${f1(ey)})` }) + P(`M${f1(ex - Math.sin(rad) * 0)} ${f1(ey)} l${f1(Math.cos(rad) * 30 * k)} ${f1(Math.sin(rad) * 30 * k)}`, null, { stroke: '#3f6e34', sw: 3 });
  }
  return s + P(`M${x - 60 * k} ${base - 120 * k} L${x + 60 * k} ${base - 120 * k} L${x + 46 * k} ${base} L${x - 46 * k} ${base} Z`, vasoCor) + R(x - 66 * k, base - 128 * k, 132 * k, 22 * k, escurecer(vasoCor, 0.9), { rx: 8, sw: 4 });
}
// planta pendurada com ramas caindo (balança devagar)
function pendurada(x, y, k, t, folha = '#6aa84f', vasoCor = '#c8955a') {
  const b = 6 * Math.sin(t * 1.1);
  let s = P(`M${x} ${y - 160 * k} L${x - 40 * k} ${y} M${x} ${y - 160 * k} L${x + 40 * k} ${y}`, null, { stroke: '#a8885a', sw: 3 });
  for (const [dx, comp] of [[-40, 240], [-14, 180], [12, 280], [38, 200]]) {
    for (let i = 0; i < comp / 34; i++) { const yy = y + 20 * k + i * 34 * k, xx = x + dx * k + b * i / 5 + (i % 2 ? 8 : -8) * k; s += E(xx, yy, 13 * k, 9 * k, i % 3 ? folha : escurecer(folha, 0.85), { sw: 3, tf: `rotate(${i % 2 ? 30 : -30} ${f1(xx)} ${f1(yy)})` }); }
  }
  return s + P(`M${x - 50 * k} ${y - 20 * k} L${x + 50 * k} ${y - 20 * k} Q${x + 46 * k} ${y + 40 * k} ${x} ${y + 44 * k} Q${x - 46 * k} ${y + 40 * k} ${x - 50 * k} ${y - 20 * k} Z`, vasoCor);
}
// tapete retangular em perspectiva, com borda e franja
function tapeteRet(x, y, w, h, cor, borda, franja = '#fbf5e8') {
  const d = w * 0.08;
  let s = sombra(x + w / 2, y + h + 4, w * 0.5, 0.08);
  for (let i = 0; i <= 10; i++) { const u = i / 10; s += P(`M${f1(x + d + (w - 2 * d) * u)} ${y} l0 -14 M${f1(x + w * u)} ${y + h} l0 14`, null, { stroke: franja, sw: 4 }); }
  s += P(`M${x + d} ${y} L${x + w - d} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`, cor);
  if (borda) s += P(`M${x + d + 24} ${y + 14} L${x + w - d - 24} ${y + 14} L${x + w - 30} ${y + h - 16} L${x + 30} ${y + h - 16} Z`, null, { stroke: borda, sw: 7 });
  return s;
}
// luminária pendente; à noite acende
function pendente(x, y, cor, noite, fio = 0) {
  const s = P(`M${x} ${fio} L${x} ${y}`, null, { sw: 4 }) + P(`M${x - 70} ${y + 70} Q${x - 60} ${y} ${x} ${y} Q${x + 60} ${y} ${x + 70} ${y + 70} Z`, cor) + E(x, y + 72, 30, 10, noite ? '#ffe9a0' : '#fbf5e8', { sw: 3 });
  return { s, luz: noite ? P(`M${x - 66} ${y + 72} L${x + 66} ${y + 72} L${x + 220} ${y + 600} L${x - 220} ${y + 600} Z`, '#ffd36a', { stroke: 'none', op: 0.1 }) + C(x, y + 80, 120, '#ffd36a', { stroke: 'none', op: 0.25 }) + E(x, y + 72, 30, 10, '#fff3c0', { sw: 3 }) : '' };
}
function caneca(x, base, cor, fumaca, t = 0) {
  let s = R(x - 24, base - 52, 48, 52, cor, { rx: 8, sw: 4 }) + P(`M${x + 24} ${base - 40} q22 2 0 26`, null, { sw: 5 });
  if (fumaca) for (let i = 0; i < 2; i++) { const y = base - 70 - ((t * 40 + i * 30) % 60); s += P(`M${x - 6 + i * 12} ${f1(y + 20)} q-8 -10 0 -20`, null, { stroke: '#ffffff', sw: 4, op: 0.6 }); }
  return s;
}
function relogioParede(x, y, r, cor, t) {
  const a1 = (t * 6) % 360, a2 = (t * 90) % 360;
  return C(x, y, r + 8, cor, { sw: 5 }) + C(x, y, r, '#fbf5e8', { sw: 3 }) + [0, 90, 180, 270].map((a) => P(`M${x} ${y - r + 6} l0 10`, null, { sw: 4, tf: `rotate(${a} ${x} ${y})` })).join('') + P(`M${x} ${y} L${x} ${y - r * 0.55}`, null, { sw: 5, tf: `rotate(${f1(a1)} ${x} ${y})` }) + P(`M${x} ${y} L${x} ${y - r * 0.8}`, null, { stroke: '#e8495f', sw: 3, tf: `rotate(${f1(a2)} ${x} ${y})` }) + C(x, y, 5, CONTORNO, SEM);
}
// pelúcia genérica (urso/coelho/morcego)
function pelucia(x, base, k, cor, tipo = 'urso') {
  let s = E(x, base - 34 * k, 34 * k, 34 * k, cor) + C(x, base - 92 * k, 36 * k, cor);
  if (tipo === 'urso') s += C(x - 28 * k, base - 120 * k, 13 * k, cor) + C(x + 28 * k, base - 120 * k, 13 * k, cor);
  if (tipo === 'coelho') s += E(x - 14 * k, base - 140 * k, 10 * k, 30 * k, cor) + E(x + 14 * k, base - 140 * k, 10 * k, 30 * k, cor);
  if (tipo === 'morcego') s += P(`M${x - 30 * k} ${base - 50 * k} L${x - 80 * k} ${base - 80 * k} L${x - 66 * k} ${base - 46 * k} L${x - 80 * k} ${base - 30 * k} Z M${x + 30 * k} ${base - 50 * k} L${x + 80 * k} ${base - 80 * k} L${x + 66 * k} ${base - 46 * k} L${x + 80 * k} ${base - 30 * k} Z`, cor) + P(`M${x - 26 * k} ${base - 114 * k} l-4 -24 l18 12 M${x + 26 * k} ${base - 114 * k} l4 -24 l-18 12`, cor, { sw: 4 });
  if (tipo === 'fantasma') return P(`M${x - 36 * k} ${base} L${x - 36 * k} ${base - 80 * k} Q${x} ${base - 140 * k} ${x + 36 * k} ${base - 80 * k} L${x + 36 * k} ${base} L${x + 18 * k} ${base - 12 * k} L${x} ${base} L${x - 18 * k} ${base - 12 * k} Z`, cor) + C(x - 12 * k, base - 80 * k, 4 * k, CONTORNO, SEM) + C(x + 12 * k, base - 80 * k, 4 * k, CONTORNO, SEM);
  return s + C(x - 12 * k, base - 96 * k, 4 * k, CONTORNO, SEM) + C(x + 12 * k, base - 96 * k, 4 * k, CONTORNO, SEM) + E(x, base - 82 * k, 7 * k, 5 * k, escurecer(cor, 0.7), SEM);
}
// lata de energético / refrigerante
const lata = (x, base, cor, k = 1) => R(x - 15 * k, base - 52 * k, 30 * k, 52 * k, cor, { rx: 5, sw: 3.5 }) + R(x - 15 * k, base - 40 * k, 30 * k, 14 * k, '#fbf5e8', { sw: 0, stroke: 'none', op: 0.75 });
// copo de miojo com hashis
const miojo = (x, base, k = 1) => P(`M${x - 34 * k} ${base - 70 * k} L${x + 34 * k} ${base - 70 * k} L${x + 26 * k} ${base} L${x - 26 * k} ${base} Z`, '#fbf5e8', { sw: 4 }) + R(x - 30 * k, base - 52 * k, 60 * k, 16 * k, '#e8495f', { sw: 0, stroke: 'none' }) + P(`M${x - 4 * k} ${base - 66 * k} L${x + 30 * k} ${base - 130 * k} M${x + 8 * k} ${base - 66 * k} L${x + 44 * k} ${base - 124 * k}`, null, { stroke: '#c8955a', sw: 6 });
function sofa(x, base, w, cor, almofadas = []) {
  const e = escurecer(cor, 0.85);
  let s = sombra(x + w / 2, base + 4, w * 0.55, 0.2) + R(x + 40, base - 330, w - 80, 220, cor, { rx: 40 });
  almofadas.forEach(([c, det], i) => { const n = almofadas.length, ww = 110, xx = x + 90 + (w - 180 - ww) * (n === 1 ? 0.5 : i / (n - 1)); s += almofada(xx, base - 270 + (i % 2) * 8, ww, 96, c, det); });
  s += R(x + 40, base - 150, w - 80, 90, clarear(cor, 0.08), { rx: 24 }) + P(`M${x + w / 2} ${base - 150} L${x + w / 2} ${base - 64}`, null, { stroke: e, sw: 4 });
  s += R(x, base - 230, 90, 190, cor, { rx: 36 }) + R(x + w - 90, base - 230, 90, 190, cor, { rx: 36 }) + R(x + 10, base - 70, w - 20, 50, e, { rx: 16 });
  return s + R(x + 30, base - 22, 22, 26, '#5a3420', { rx: 4, sw: 3 }) + R(x + w - 52, base - 22, 22, 26, '#5a3420', { rx: 4, sw: 3 });
}
function tv(x, y, w, h, tela, conteudo = '') {
  return R(x, y, w, h, '#1c1826', { rx: 14 }) + R(x + 14, y + 14, w - 28, h - 28, tela, { rx: 6, sw: 4 }) + conteudo + P(`M${x + 30} ${y + 30} l60 0`, null, { stroke: '#ffffff', sw: 6, op: 0.35 });
}
// controle de videogame
const controle = (x, y, cor, ang = 0) => `<g transform="rotate(${ang} ${x} ${y})">` + P(`M${x - 46} ${y - 18} Q${x} ${y - 30} ${x + 46} ${y - 18} Q${x + 66} ${y + 26} ${x + 40} ${y + 30} Q${x + 24} ${y + 30} ${x + 16} ${y + 12} L${x - 16} ${y + 12} Q${x - 24} ${y + 30} ${x - 40} ${y + 30} Q${x - 66} ${y + 26} ${x - 46} ${y - 18} Z`, cor, { sw: 4 }) + P(`M${x - 32} ${y - 4} l16 0 M${x - 24} ${y - 12} l0 16`, null, { stroke: '#fbf5e8', sw: 4 }) + C(x + 24, y - 8, 5, '#fbf5e8', { sw: 2 }) + C(x + 34, y + 2, 5, '#fbf5e8', { sw: 2 }) + '</g>';
// fita adesiva (pôster colado torto)
const fita = (x, y, ang = 20) => R(x - 26, y - 9, 52, 18, '#f3ecd0', { sw: 2.5, op: 0.9, tf: `rotate(${ang} ${x} ${y})` });

// ---------- cenários ----------
const CENARIOS = {
  vila({ hora, t, noite }) {
    let s = ceu(hora, t, 1400, 'vila') + colinas(1090, '#b9d38f', '#a3c47a', 4);
    // moinho
    const mx = 170, my = 1060, ang = (t * 40) % 360;
    s += P(`M${mx - 70} 1250 L${mx - 40} ${my - 120} L${mx + 40} ${my - 120} L${mx + 70} 1250 Z`, '#f3e3c3') + P(`M${mx - 50} ${my - 120} L${mx} ${my - 190} L${mx + 50} ${my - 120} Z`, '#a8562e');
    s += `<g transform="rotate(${f1(ang)} ${mx} ${my - 110})">` + [0, 90, 180, 270].map((a) => `<g transform="rotate(${a} ${mx} ${my - 110})">${P(`M${mx - 12} ${my - 110} L${mx - 12} ${my - 330} L${mx + 30} ${my - 330} L${mx + 30} ${my - 140} Z`, '#fbf5e8', { sw: 5 })}</g>`).join('') + '</g>' + C(mx, my - 110, 14, '#8a5530');
    const lz = [];
    const casas = [[300, 1360, 210, 250, '#f7ead2', '#b8302c'], [520, 1360, 150, 470, '#efe0c3', '#5b3a8c', { torre: true, janelas: [[565, 1010]], semPorta: false }], [690, 1360, 200, 280, '#f3d9b1', '#233d8c', { chamine: true }], [900, 1360, 200, 240, '#f7ead2', '#4f6b34']];
    for (const [x, b, w, h, pa, te, op] of casas) { const c = casa(x, b, w, h, pa, te, noite, op); s += c.s; lz.push(c.luzes); }
    s += arvore(80, 1380, 0.9, '#7fae5a');
    if (LARGO) {
      for (const [x, w, h, pa, te, op] of [[-700, 230, 280, '#f3d9b1', '#a8562e', { chamine: true }], [-440, 200, 360, '#f7ead2', '#233d8c'], [-200, 170, 240, '#efe0c3', '#4f6b34'], [1140, 210, 300, '#f7ead2', '#5b3a8c', { chamine: true }], [1390, 180, 230, '#f3e6cc', '#b8302c'], [1600, 200, 330, '#efe0c3', '#a8562e']]) { const c = casa(x, 1360, w, h, pa, te, noite, op || {}); s += c.s; lz.push(c.luzes); }
      s += arvore(-520, 1390, 0.8, '#7fae5a') + arvore(1110, 1390, 0.85, '#6e9e52') + arvore(1780, 1380, 1, '#7fae5a');
    }
    s += chaoPedras(1360, '#e8d3ae', 5);
    s += E(540, 1420, 230, 36, '#cfe3ea', { sw: 5 }) + R(500, 1330, 80, 90, '#d9cbb0', { rx: 10 }) + P('M540 1330 Q520 1290 500 1300 M540 1330 Q560 1290 580 1300', null, { stroke: '#7fd3f7', sw: 7 });
    const p1 = poste(70, 1700, noite), p2 = poste(1010, 1700, noite);
    s += p1.s + p2.s + arbusto(150, 1920, 1.6, '#7fae5a', '#e46f82') + arbusto(960, 1920, 1.6, '#7fae5a', '#f2c94c');
    return { fundo: s, luzes: lz.join('') + p1.luz + p2.luz };
  },

  prefeitura({ hora, t, noite }) {
    let s = ceu(hora, t, 1400, 'pref');
    s += P('M100 700 L540 470 L980 700 Z', '#e9d7b5') + C(540, 610, 46, '#e8b62e') + P('M540 590 L540 612 L556 620', null, { sw: 5 });
    s += R(540 - 4, 300, 8, 175, '#5a4a44', SEM) + P(`M544 300 Q${600 + 6 * Math.sin(t * 4)} 290 650 312 Q${600 + 6 * Math.sin(t * 4 + 1)} 336 544 344 Z`, '#b8302c', { sw: 4 });
    s += R(140, 700, 800, 660, '#f3e6cc');
    const lz = [];
    for (let i = 0; i < 6; i++) { const x = 180 + i * 140; s += R(x, 740, 50, 580, '#fbf5e8') + R(x - 14, 720, 78, 26, '#e9d7b5') + R(x - 14, 1310, 78, 26, '#e9d7b5'); }
    s += P('M460 1360 L460 1080 Q540 1000 620 1080 L620 1360 Z', '#8a5530') + P('M540 1040 L540 1360', null, { sw: 5 }) + C(520, 1220, 7, '#e8b62e', { sw: 3 }) + C(560, 1220, 7, '#e8b62e', { sw: 3 });
    for (const x of [245, 805]) { s += R(x - 34, 850, 68, 90, noite ? '#f8d77a' : '#bfe3ea', { rx: 6 }); if (noite) lz.push(C(x, 895, 70, '#ffd36a', { stroke: 'none', op: 0.25 }) + R(x - 34, 850, 68, 90, '#f8d77a', { rx: 6 })); }
    if (LARGO) {
      for (const [x, w, h, pa, te, op] of [[-700, 220, 300, '#f3d9b1', '#a8562e', { chamine: true }], [-450, 210, 380, '#f7ead2', '#233d8c'], [1240, 200, 340, '#efe0c3', '#4f6b34'], [1470, 230, 280, '#f7ead2', '#b8302c', { chamine: true }]]) { const c = casa(x, 1480, w, h, pa, te, noite, op || {}); s += c.s; lz.push(c.luzes); }
      s += arvore(-150, 1490, 1, '#7fae5a') + arvore(1140, 1490, 0.9, '#6e9e52') + arvore(1760, 1490, 0.9, '#7fae5a');
    }
    s += R(100, 1360, 880, 40, '#d9cbb0') + R(70, 1400, 940, 40, '#cfc0a2') + R(40, 1440, 1000, 40, '#c4b391');
    s += chaoPedras(1480, '#e8d3ae', 9);
    // quadro de decretos
    s += R(40, 1150, 16, 460, '#5a3420', SEM) + R(224, 1150, 16, 460, '#5a3420', SEM) + R(30, 1130, 220, 220, '#a8683a', { rx: 8 });
    for (const [x, y, w, h] of [[50, 1150, 90, 120], [150, 1160, 84, 100], [70, 1278, 150, 56]]) s += R(x, y, w, h, '#fbf5e8', { sw: 4 }) + P(`M${x + 12} ${y + 22} l${w - 30} 0 M${x + 12} ${y + 40} l${w - 40} 0 M${x + 12} ${y + 58} l${w - 30} 0`, null, { stroke: '#a8724a', sw: 3 });
    s += C(120, 1250, 12, '#b8302c', { sw: 3 });
    const p2 = poste(1000, 1720, noite);
    s += p2.s + arbusto(320, 1500, 1.1, '#7fae5a', '#e46f82') + arbusto(760, 1500, 1.1, '#7fae5a', '#f2c94c');
    return { fundo: s, luzes: lz.join('') + p2.luz };
  },

  mercado({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'merc');
    const lz = [];
    for (const [x, w, h, pa, te] of [[-20, 230, 300, '#f3d9b1', '#a8562e'], [230, 200, 360, '#f7ead2', '#233d8c'], [450, 220, 280, '#efe0c3', '#b8302c'], [690, 200, 340, '#f3e6cc', '#4f6b34'], [910, 200, 300, '#f7ead2', '#5b3a8c']]) { const c = casa(x, 1300, w, h, pa, te, noite, { semPorta: true }); s += c.s; lz.push(c.luzes); }
    s += chaoPedras(1300, '#e6cfa6', 12);
    if (LARGO) for (const [x, w, h, pa, te] of [[-740, 240, 320, '#f7ead2', '#4f6b34'], [-500, 230, 260, '#f3e6cc', '#b8302c'], [-270, 250, 380, '#efe0c3', '#5b3a8c'], [1110, 230, 340, '#f3d9b1', '#233d8c'], [1340, 220, 280, '#f7ead2', '#a8562e'], [1560, 260, 360, '#f3e6cc', '#4f6b34']]) { const c = casa(x, 1300, w, h, pa, te, noite, { semPorta: true }); s += c.s; lz.push(c.luzes); }
    s += bandeirolas(560, ['#e46f82', '#f2c94c', '#7fd3f7', '#7fae5a', '#9a7bd0'], t);
    const barracas = [[40, '#b8302c', '#fbf5e8', '#e46f82'], [390, '#233d8c', '#fbf5e8', '#f2c94c'], [740, '#4f7a3a', '#f3e6cc', '#e88a3a']];
    if (LARGO) barracas.push([-660, '#5b3a8c', '#fbf5e8', '#9a7bd0'], [-310, '#e88a3a', '#fbf5e8', '#7fae5a'], [1090, '#e46f82', '#fbf5e8', '#e8495f'], [1440, '#233d8c', '#f3e6cc', '#f2c94c']);
    for (const [x, c1, c2, fruta] of barracas) {
      s += R(x + 16, 1000, 14, 420, '#8a5530', SEM) + R(x + 290, 1000, 14, 420, '#8a5530', SEM);
      s += toldo(x, 960, 300, c1, c2);
      s += R(x, 1300, 320, 140, '#c8955a') + P(`M${x} 1340 L${x + 320} 1340`, null, { stroke: '#8a5530', sw: 5 });
      for (let i = 0; i < 7; i++) s += C(x + 40 + i * 40, 1286 - (i % 2) * 18, 22, fruta, { sw: 4 });
      s += P(`M${x + 160} 1080 L${x + 160} 1120`, null, { sw: 4 }) + R(x + 140, 1120, 40, 50, noite ? '#ffe08a' : '#e6dccb', { rx: 8, sw: 4 });
      if (noite) lz.push(C(x + 160, 1145, 140, '#ffd36a', { stroke: 'none', op: 0.25 }) + R(x + 140, 1120, 40, 50, '#ffe08a', { rx: 8, sw: 4 }));
    }
    s += caixote(150, 1560, 1, '#e46f82') + caixote(940, 1560, 1, '#f2c94c') + barril(1000, 1700, 0.9);
    if (LARGO) s += caixote(-480, 1580, 1, '#7fae5a') + barril(-600, 1700, 1) + caixote(1300, 1590, 1, '#e8495f') + barril(1650, 1690, 0.9);
    return { fundo: s, luzes: lz.join('') };
  },

  estrada({ hora, t }) {
    let s = ceu(hora, t, 1300, 'estr');
    if (LARGO) s += P('M-800 1150 L-560 880 L-380 1000 L-180 800 L40 1150 Z M1040 1150 L1260 840 L1420 980 L1600 820 L1880 1150 Z', '#9aa6c2') + P('M-210 840 L-180 800 L-148 840 L-166 836 L-180 850 Z M1570 860 L1600 820 L1632 860 L1612 856 L1600 870 Z', '#fbf5e8', { sw: 4 });
    s += P('M-40 1150 L180 860 L330 1010 L500 780 L720 1060 L880 900 L1120 1150 Z', '#9aa6c2') + P('M150 900 L180 860 L214 900 L196 896 L180 910 Z M470 820 L500 780 L532 820 L512 814 L500 830 Z', '#fbf5e8', { sw: 4 });
    // castelo no morro
    s += P('M640 1060 Q780 930 940 1060 Z', '#8fb56a');
    s += R(740, 900, 120, 100, '#d8cfc0', { sw: 5 }) + R(720, 860, 40, 140, '#d8cfc0', { sw: 5 }) + R(840, 860, 40, 140, '#d8cfc0', { sw: 5 }) + P('M716 862 L740 820 L764 862 Z M836 862 L860 820 L884 862 Z', '#b8302c', { sw: 5 });
    s += colinas(1100, '#b9d38f', '#a3c47a', 8);
    s += P('M470 1200 Q520 1260 480 1340 Q380 1560 140 1920 L940 1920 Q720 1560 640 1340 Q610 1260 560 1200 Z', '#e2c48f', { sw: 5 });
    for (let i = 0; i < 6; i++) { const x = 60 + i * 60, y = 1400 + i * 70; s += R(x - 8, y - 70, 16, 80, '#8a5530', { sw: 4 }); }
    s += P('M60 1350 L360 1700 M60 1380 L360 1730', null, { stroke: '#8a5530', sw: 8 });
    s += R(890, 1300, 20, 300, '#8a5530', { sw: 5 }) + P('M820 1330 L980 1330 L1010 1360 L980 1390 L820 1390 Z', '#c8955a', { sw: 5 }) + P('M980 1410 L830 1410 L800 1440 L830 1470 L980 1470 Z', '#c8955a', { sw: 5 });
    if (LARGO) {
      s += arvore(-560, 1320, 1.1, '#7fae5a') + arvore(-260, 1260, 0.8, '#6e9e52') + arvore(1350, 1300, 1.2, '#6e9e52') + arvore(1680, 1340, 1, '#7fae5a');
      s += arbusto(-400, 1700, 1.4, '#8fb56a', '#e46f82') + arbusto(1500, 1720, 1.4, '#8fb56a', '#f2c94c');
      s += P('M-700 1500 Q-600 1440 -500 1480 Q-420 1510 -360 1470', null, { stroke: '#d9cbb0', sw: 0 }) + E(-200, 1640, 90, 40, '#a9a9b5') + E(1280, 1600, 70, 30, '#a9a9b5');
    }
    s += arvore(980, 1250, 1, '#7fae5a') + arbusto(160, 1920, 1.8, '#8fb56a', '#fbf5e8');
    return { fundo: s, luzes: '' };
  },

  floresta({ hora, t, noite }) {
    let s = ceu(hora, t, 1100, 'flor');
    const r = rng(21);
    for (let i = LARGO ? -5 : 0; i < (LARGO ? 12 : 7); i++) s += P(nuvemPontos(nuvemElipse(i * 170, 820, 150, 170, 10, 0, 360, 0.05), 0.6), '#5f8f4a', { sw: 5 });
    s += R(X0 - 10, 900, XW + 20, 500, '#5f8f4a', SEM);
    for (const [x, k] of [[60, 1.5], [330, 1.25], [760, 1.35], [1030, 1.6]]) s += arvore(x, 1400, k, '#7fae5a', '#7a4a2a');
    if (LARGO) for (const [x, k] of [[-660, 1.5], [-380, 1.3], [-120, 1.4], [1220, 1.4], [1480, 1.25], [1740, 1.6]]) s += arvore(x, 1400, k, '#7fae5a', '#7a4a2a');
    s += R(X0 - 10, 1380, XW + 20, 560, '#8fb56a');
    s += P('M380 1380 Q540 1370 700 1380 Q900 1600 1000 1920 L80 1920 Q180 1600 380 1380 Z', '#dcc28f', { sw: 5 });
    for (let i = 0; i < nEsc(40); i++) { const x = X0 + r() * XW, y = 1400 + r() * 500; s += P(`M${f1(x)} ${f1(y)} l-6 -18 M${f1(x)} ${f1(y)} l6 -20 M${f1(x)} ${f1(y)} l0 -24`, null, { stroke: '#5f8f4a', sw: 4 }); }
    for (const [x, y, k] of [[140, 1560, 1], [930, 1500, 0.8], [240, 1780, 0.7], ...(LARGO ? [[-420, 1600, 1], [-200, 1760, 0.8], [1300, 1580, 0.9], [1620, 1740, 1.1]] : [])]) s += R(x - 10 * k, y - 40 * k, 20 * k, 40 * k, '#fbf5e8', { sw: 4 }) + P(`M${x - 44 * k} ${y - 36 * k} Q${x} ${y - 100 * k} ${x + 44 * k} ${y - 36 * k} Z`, '#d63a3a', { sw: 4 }) + C(x - 12 * k, y - 60 * k, 7 * k, '#fbf5e8', SEM) + C(x + 16 * k, y - 50 * k, 5 * k, '#fbf5e8', SEM);
    s += arbusto(60, 1920, 1.8, '#6e9e52') + arbusto(1020, 1920, 1.8, '#6e9e52', '#f2c94c');
    if (LARGO) s += arbusto(-560, 1880, 1.6, '#6e9e52', '#e46f82') + arbusto(1600, 1880, 1.6, '#6e9e52');
    let luz = '';
    if (noite) for (let i = 0; i < nEsc(18); i++) { const x = X0 + ((r() * XW + 30 * Math.sin(t + i)) % XW + XW) % XW, y = 900 + r() * 800 + 20 * Math.cos(t * 1.3 + i); luz += C(x, y, 26, '#e8ff8a', { stroke: 'none', op: 0.25 }) + C(x, y, 6, '#f6ffc0', { stroke: 'none', op: 0.6 + 0.4 * Math.sin(t * 5 + i) }); }
    return { fundo: s, luzes: luz };
  },

  acampamento({ hora, t, noite }) {
    const base = CENARIOS.floresta({ hora, t, noite });
    let s = base.fundo;
    s += P('M90 1560 L300 1220 L510 1560 Z', '#e9a24a') + P('M300 1220 L250 1560 L350 1560 Z', '#7a4a2a') + P('M300 1220 L300 1180', null, { sw: 6 });
    s += R(640, 1480, 300, 54, '#8a5530', { rx: 26 }) + E(640, 1507, 18, 26, '#c8955a', { sw: 4 });
    if (LARGO) s += P('M1180 1580 L1340 1320 L1500 1580 Z', '#5f8fb0') + P('M1340 1320 L1300 1580 L1380 1580 Z', '#3a5a7a') + R(-420, 1560, 120, 80, '#c8955a') + P('M-420 1560 L-300 1640 M-300 1560 L-420 1640', null, { stroke: '#8a5530', sw: 5 }) + R(-260, 1520, 60, 120, '#f2c94c', { rx: 10 }) + R(-250, 1500, 40, 24, '#3a2e2a', { rx: 6 });
    const fl = 1 + 0.1 * Math.sin(t * 12) + 0.05 * Math.sin(t * 31);
    const fx = 540, fy = 1560;
    s += E(fx, fy, 120, 30, '#7a7480') + P(`M${fx - 90} ${fy - 4} L${fx + 90} ${fy - 30} M${fx - 90} ${fy - 30} L${fx + 90} ${fy - 4}`, null, { stroke: '#7a4a2a', sw: 18 });
    const fogo = P(`M${fx} ${fy - 190 * fl} C${fx + 90} ${fy - 90} ${fx + 70} ${fy - 10} ${fx} ${fy - 10} C${fx - 70} ${fy - 10} ${fx - 90} ${fy - 90} ${fx} ${fy - 190 * fl} Z`, '#ff8a3a', { sw: 5 }) +
      P(`M${fx} ${fy - 120 * fl} C${fx + 44} ${fy - 60} ${fx + 34} ${fy - 14} ${fx} ${fy - 14} C${fx - 34} ${fy - 14} ${fx - 44} ${fy - 60} ${fx} ${fy - 120 * fl} Z`, '#ffe08a', SEM);
    const brilho = C(fx, fy - 80, 420 * fl, '#ffb45a', { stroke: 'none', op: noite ? 0.22 : 0.08 });
    return { fundo: s, luzes: base.luzes + brilho + fogo };
  },

  taverna({ hora, t }) {
    let s = parede('#b07a4c', 1440, 'tabuas');
    s += R(X0 - 10, 120, XW + 20, 50, '#6b4024') + R(X0 - 10, 1060, XW + 20, 30, '#6b4024');
    s += janelaInterna(780, 300, 220, 300, hora, t, 'tvjan');
    s += estante(60, 340, 520, 640, 5).replace(/#4a2c18/, '#4a2c18');
    // garrafas na estante de cima
    s += R(80, 1140, 920, 300, '#8a5530') + R(60, 1110, 960, 50, '#a8683a', { rx: 10 });
    for (const [x, c] of [[200, '#4f7a3a'], [260, '#a8322d'], [700, '#233d8c']]) s += P(`M${x - 18} 1110 L${x - 18} 1060 Q${x - 18} 1040 ${x - 6} 1034 L${x - 6} 1010 L${x + 6} 1010 L${x + 6} 1034 Q${x + 18} 1040 ${x + 18} 1060 L${x + 18} 1110 Z`, c, { sw: 4 });
    s += P('M820 1110 L820 1050 L880 1050 L880 1110 Z', '#c98a4a', { sw: 4 }) + E(850, 1050, 30, 8, '#fbf5e8', { sw: 4 });
    if (LARGO) {
      s += janelaInterna(-560, 300, 220, 300, hora, t, 'tvjan2') + estante(1160, 340, 420, 640, 8);
      // lareira à direita
      s += R(1220, 1040, 420, 400, '#9a8a7a') + R(1200, 1000, 460, 50, '#6b4024') + P('M1300 1440 L1300 1180 Q1430 1100 1560 1180 L1560 1440 Z', '#2a1e1a');
    }
    s += chaoTabuas(1440, '#7a4f30');
    if (LARGO) for (const x of [-520, -170]) s += E(x, 1560, 150, 34, '#8a5530') + R(x - 14, 1560, 28, 140, '#6b4024', { sw: 5 }) + P(`M${x - 40} 1550 L${x - 40} 1500 L${x - 4} 1500 L${x - 4} 1550 Z`, '#c98a4a', { sw: 4 }) + E(x - 22, 1500, 18, 6, '#fbf5e8', { sw: 3 }) + R(x - 190, 1640, 70, 30, '#8a5530', { rx: 8 }) + R(x + 120, 1640, 70, 30, '#8a5530', { rx: 8 });
    s += barril(110, 1720, 1.1) + barril(980, 1780, 1.2) + barril(900, 1660, 0.8);
    s += R(500, 230, 200, 120, '#8a5530', { rx: 12 }) + P('M560 270 L620 270 L615 320 L565 320 Z', '#f2c94c', { sw: 4 }) + P('M620 280 q22 6 0 30', null, { sw: 5 });
    let luz = '';
    if (LARGO) { const fl = 1 + 0.1 * Math.sin(t * 12); luz += P(`M1430 ${1420 - 150 * fl} C1500 1360 1490 1420 1430 1420 C1370 1420 1360 1360 1430 ${1420 - 150 * fl} Z`, '#ff8a3a', { sw: 5 }) + P(`M1430 ${1420 - 80 * fl} C1460 1390 1455 1420 1430 1420 C1405 1420 1400 1390 1430 ${1420 - 80 * fl} Z`, '#ffe08a', SEM) + C(1430, 1340, 320 * fl, '#ffb45a', { stroke: 'none', op: 0.16 }); }
    for (const x of [270, 810, ...(LARGO ? [-400, 1350] : [])]) { const fl = 1 + 0.05 * Math.sin(t * 7 + x); s += P(`M${x} 170 L${x} 240`, null, { sw: 5 }) + P(`M${x - 34} 240 L${x + 34} 240 L${x + 22} 300 L${x - 22} 300 Z`, '#3a2e2a'); luz += P(`M${x - 28} 246 L${x + 28} 246 L${x + 18} 294 L${x - 18} 294 Z`, '#ffe08a', SEM) + C(x, 270, 230 * fl, '#ffcf6a', { stroke: 'none', op: 0.16 }); }
    return { fundo: s, luzes: luz, interior: true };
  },

  masmorra({ t }) {
    let s = parede('#6b6778', 1460, 'pedras');
    s += P('M380 1460 L380 900 Q540 720 700 900 L700 1460 Z', '#26222e') + P('M380 900 Q540 720 700 900', null, { stroke: '#4f4b5c', sw: 26 });
    for (let x = 420; x < 680; x += 52) s += R(x, 860, 12, 600, '#5a5a66', { sw: 4 });
    if (LARGO) for (const cx of [-420, 1500]) { s += P(`M${cx - 160} 1460 L${cx - 160} 900 Q${cx} 720 ${cx + 160} 900 L${cx + 160} 1460 Z`, '#26222e') + P(`M${cx - 160} 900 Q${cx} 720 ${cx + 160} 900`, null, { stroke: '#4f4b5c', sw: 26 }); for (let x = cx - 120; x < cx + 140; x += 52) s += R(x, 860, 12, 600, '#5a5a66', { sw: 4 }); }
    s += R(X0 - 10, 1460, XW + 20, 470, '#4f4b5c');
    const r = rng(9);
    for (let i = 0; i < nEsc(30); i++) s += E(X0 + r() * XW, 1500 + r() * 400, 40, 12, '#454151', { stroke: '#3a3644', sw: 3 });
    s += E(800, 1760, 140, 26, '#6e7fa8', { sw: 4, op: 0.8 });
    let luz = '';
    for (const x of [200, 880, ...(LARGO ? [-150, 1180, -700, 1760] : [])]) { const tc = tocha(x, 900, t + x); s += tc.s; luz += tc.luz; }
    s += P('M120 300 q20 40 0 80 q-20 40 0 80 q20 40 0 80', null, { stroke: '#8a8a96', sw: 12 }) + P('M960 260 q20 40 0 80 q-20 40 0 80', null, { stroke: '#8a8a96', sw: 12 });
    s += E(160, 1700, 54, 20, '#fbf5e8', { sw: 4 }) + C(220, 1680, 30, '#fbf5e8', { sw: 4 }) + C(212, 1676, 6, '#26222e', SEM) + C(230, 1676, 6, '#26222e', SEM);
    return { fundo: s, luzes: luz, interior: true, escuro: true };
  },

  castelo({ hora, t }) {
    let s = parede('#d8cfc0', 1400, 'pedras');
    for (const x of [100, 830, ...(LARGO ? [-600, -270, 1180, 1500] : [])]) s += janelaInterna(x, 260, 150, 420, hora, t, 'cj' + x);
    for (const x of [330, 680, ...(LARGO ? [-430, -110, 1340, 1660] : [])]) { s += P(`M${x} 200 L${x + 70} 200 L${x + 70} 640 L${x + 35} 600 L${x} 640 Z`, '#b8302c', { sw: 5 }) + C(x + 35, 330, 22, '#e8b62e', { sw: 4 }) + R(x - 10, 186, 90, 18, '#8a5530', { sw: 4 }); }
    // trono
    s += P('M420 1280 L420 780 Q540 680 660 780 L660 1280 Z', '#e8b62e') + P('M455 1260 L455 820 Q540 750 625 820 L625 1260 Z', '#b8302c') + C(540, 760, 22, '#7fd3f7', { sw: 4 }) + R(400, 1150, 280, 130, '#e8b62e', { rx: 12 });
    s += R(X0 - 10, 1400, XW + 20, 530, '#cbbfa9');
    for (let y = 1400, i = 0; y < H; y += 90, i++) for (let x = (LARGO ? -720 : 0) + (i % 2) * 90; x < XF(); x += 180) s += R(x, y, 90, 90, '#bdb09a', SEM);
    s += P('M470 1280 L610 1280 L900 1920 L180 1920 Z', '#b8302c') + P('M490 1280 L210 1920 M590 1280 L870 1920', null, { stroke: '#e8b62e', sw: 8 });
    s += R(340, 1280, 400, 120, '#b9ab94');
    if (LARGO) for (const x of [-560, 1640]) s += R(x - 50, 1250, 100, 150, '#b9ab94') + P(`M${x - 40} 1250 L${x - 40} 1050 Q${x} 1000 ${x + 40} 1050 L${x + 40} 1250 Z`, '#c9c0b0') + C(x, 1010, 46, '#c9c0b0');
    for (const x of [40, 960, ...(LARGO ? [-320, 1320] : [])]) s += R(x, 0, 80, 1500, '#e6dccb') + R(x - 16, 1440, 112, 80, '#cfc4b0');
    return { fundo: s, luzes: '', interior: true };
  },

  biblioteca({ hora, t }) {
    let s = parede('#c99a6a', 1440, 'tabuas');
    s += estante(30, 180, 330, 1260, 3) + estante(720, 180, 330, 1260, 4);
    s += janelaInterna(420, 260, 240, 420, hora, t, 'bjan');
    s += estante(390, 760, 300, 680, 6);
    if (LARGO) s += estante(-720, 180, 330, 1260, 7) + estante(-370, 520, 330, 920, 8) + estante(1090, 520, 330, 920, 9) + estante(1440, 180, 360, 1260, 10);
    s += chaoTabuas(1440, '#8a5a36');
    s += E(540, 1730, 400, 110, '#8e2a2e') + E(540, 1730, 340, 86, null, { stroke: '#e8b62e', sw: 6 });
    if (LARGO) s += C(-180, 1500, 70, '#3a8ad9') + P('M-250 1500 Q-180 1440 -110 1500 M-180 1430 L-180 1570', null, { stroke: '#7fae5a', sw: 10 }) + R(-200, 1570, 40, 90, '#8a5530', { sw: 4 }) + R(-260, 1650, 160, 24, '#8a5530', { rx: 8 }) + E(1300, 1700, 130, 40, '#a8302c') + R(1220, 1560, 160, 120, '#a8302c', { rx: 30 }) + R(1220, 1480, 160, 110, '#8e2a2e', { rx: 30 });
    s += R(40, 1500, 200, 26, '#7a4a2a') + R(60, 1526, 20, 160, '#7a4a2a', { sw: 4 }) + R(200, 1526, 20, 160, '#7a4a2a', { sw: 4 });
    for (let i = 0; i < 4; i++) s += R(70 + i * 6, 1470 - i * 26, 130, 26, ['#a8322d', '#233d8c', '#4f6b34', '#e8b62e'][i], { sw: 4 });
    const v = vela(190, 1366, t);
    s += P('M880 300 L880 1440 M940 300 L940 1440', null, { stroke: '#8a5530', sw: 12 });
    for (let y = 360; y < 1440; y += 120) s += P(`M880 ${y} L940 ${y}`, null, { stroke: '#8a5530', sw: 10 });
    return { fundo: s + v.s, luzes: v.luz, interior: true };
  },

  casa({ hora, t, noite }) {
    let s = parede('#f3d9b1', 1460, 'listras');
    s += R(X0 - 10, 1360, XW + 20, 100, '#e8c79a');
    s += janelaInterna(660, 360, 300, 400, hora, t, 'cjan') + P('M630 330 Q660 600 640 800 L700 800 Q690 560 690 340 Z M990 330 Q960 600 980 800 L920 800 Q930 560 930 340 Z', '#e46f82', { sw: 5 });
    s += R(160, 420, 260, 200, '#fbf5e8', { rx: 6 }) + R(150, 410, 280, 220, null, { stroke: '#8a5530', sw: 14 }) + P('M180 600 L260 500 L320 560 L360 520 L400 600 Z', '#7fae5a', { sw: 4 }) + C(360, 470, 22, '#f2c94c', { sw: 4 });
    if (LARGO) {
      s += R(-600, 900, 240, 560, '#a8683a', { rx: 8 }) + R(-580, 920, 200, 520, '#8a5530', { rx: 6 }) + C(-410, 1190, 10, '#e8b62e', { sw: 3 });
      s += R(-280, 560, 160, 120, '#fbf5e8', { rx: 6 }) + R(-290, 550, 180, 140, null, { stroke: '#8a5530', sw: 12 }) + C(-200, 620, 30, '#e46f82', { sw: 4 });
      s += estante(1160, 760, 320, 700, 12) + R(1560, 1240, 200, 220, '#c8955a', { rx: 10 }) + R(1590, 1150, 140, 90, '#3a3f55', { rx: 10 });
    }
    s += chaoTabuas(1460, '#b07a4c');
    s += R(240, 1080, 600, 200, '#4f7a8a', { rx: 40 }) + R(200, 1180, 680, 200, '#5f8f9e', { rx: 40 }) + R(170, 1140, 100, 240, '#4f7a8a', { rx: 40 }) + R(810, 1140, 100, 240, '#4f7a8a', { rx: 40 }) + R(240, 1380, 30, 70, '#5a3420', SEM) + R(810, 1380, 30, 70, '#5a3420', SEM);
    s += R(330, 1130, 120, 90, '#f2c94c', { rx: 20 }) + R(640, 1130, 120, 90, '#e46f82', { rx: 20 });
    s += E(540, 1740, 420, 120, '#e8b62e', { op: 0.85 }) + E(540, 1740, 340, 90, null, { stroke: '#fbf5e8', sw: 6 });
    s += R(40, 1180, 100, 130, '#c8955a', { rx: 10 }) + P(nuvemPontos(nuvemElipse(90, 1100, 80, 90, 9, 0, 360, 0.05), 0.6), '#6e9e52');
    if (LARGO) s += R(-160, 1280, 90, 110, '#c8955a', { rx: 10 }) + P(nuvemPontos(nuvemElipse(-115, 1210, 70, 80, 9, 0, 360, 0.05), 0.6), '#7fae5a') + E(-420, 1740, 220, 70, '#9ec3e0', { op: 0.9 });
    let luz = '';
    s += P('M1000 1460 L1000 1080', null, { sw: 10 }) + P('M940 1080 L1060 1080 L1030 980 L970 980 Z', '#f7ead2');
    if (noite) luz = P('M940 1080 L1060 1080 L1030 980 L970 980 Z', '#ffe08a') + C(1000, 1040, 280, '#ffd36a', { stroke: 'none', op: 0.2 });
    return { fundo: s, luzes: luz, interior: true };
  },

  quarto({ hora, t, noite }) {
    let s = parede('#d9e4ef', 1460, 'listras');
    for (const [x, y] of [[120, 200], [420, 140], [300, 380], [980, 200], [560, 300]]) s += P(`M${x} ${y - 16} L${x + 5} ${y - 5} L${x + 16} ${y} L${x + 5} ${y + 5} L${x} ${y + 16} L${x - 5} ${y + 5} L${x - 16} ${y} L${x - 5} ${y - 5} Z`, '#f2c94c', { sw: 3 });
    s += janelaInterna(640, 380, 300, 380, hora, t, 'qjan');
    if (LARGO) {
      s += R(-660, 760, 380, 700, '#a8683a', { rx: 10 }) + P('M-470 770 L-470 1450', null, { sw: 5 }) + C(-490, 1100, 9, '#e8b62e', { sw: 3 }) + C(-450, 1100, 9, '#e8b62e', { sw: 3 });
      s += R(-220, 520, 150, 200, '#9a7bd0', { rx: 6 }) + P('M-180 680 l34 -90 l34 90', null, { stroke: '#fbf5e8', sw: 8 });
      // escrivaninha com computador
      s += R(1180, 1180, 440, 30, '#8a5530') + R(1200, 1210, 26, 250, '#8a5530', { sw: 4 }) + R(1574, 1210, 26, 250, '#8a5530', { sw: 4 });
      s += R(1300, 1000, 240, 160, '#2f3340', { rx: 12 }) + R(1316, 1016, 208, 128, noite ? '#7fd3f7' : '#4fa3ff', { rx: 6, sw: 4 }) + R(1405, 1160, 30, 22, '#2f3340', SEM) + R(1240, 1150, 40, 30, '#e46f82', { rx: 6, sw: 4 });
      s += R(1680, 1300, 120, 160, '#9a7bd0', { rx: 20 }) + R(1660, 1100, 160, 210, '#9a7bd0', { rx: 30 });
    }
    s += chaoTabuas(1460, '#c8955a');
    s += R(30, 900, 40, 560, '#8a5530', { rx: 10 }) + R(30, 1200, 440, 200, '#fbf5e8', { rx: 20 }) + R(30, 1250, 440, 210, '#9ec3e0', { rx: 20 }) + R(60, 1150, 160, 90, '#fbf5e8', { rx: 30 });
    for (let x = 60; x < 460; x += 70) s += P(`M${x} 1270 l0 180`, null, { stroke: '#cfe3f2', sw: 10 });
    s += R(500, 1250, 140, 210, '#a8683a', { rx: 8 }) + P('M500 1330 L640 1330', null, { sw: 4 }) + C(570, 1300, 8, '#e8b62e', { sw: 3 });
    s += R(555, 1180, 30, 70, '#5a4a44', SEM) + P('M520 1180 L620 1180 L600 1110 L540 1110 Z', '#e46f82');
    s += R(720, 900, 260, 24, '#8a5530') + C(760, 870, 30, '#f2c94c', { sw: 4 }) + R(820, 830, 50, 70, '#7fd3f7', { sw: 4 }) + R(900, 850, 60, 50, '#e46f82', { sw: 4 });
    s += E(620, 1760, 360, 100, '#9a7bd0', { op: 0.9 });
    const luz = (LARGO && noite ? C(1420, 1080, 260, '#7fd3f7', { stroke: 'none', op: 0.18 }) : '') + (noite ? P('M520 1180 L620 1180 L600 1110 L540 1110 Z', '#ffe08a') + C(570, 1150, 260, '#ffd36a', { stroke: 'none', op: 0.22 }) : '');
    return { fundo: s, luzes: luz, interior: true };
  },

  campo_de_treino({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'treino') + colinas(1080, '#b9d38f', null, 6);
    s += arvore(120, 1230, 1, '#7fae5a') + arvore(960, 1230, 1.2, '#7fae5a');
    if (LARGO) s += arvore(-560, 1230, 1.1, '#7fae5a') + arvore(-240, 1220, 0.9, '#6e9e52') + arvore(1380, 1230, 1, '#6e9e52') + arvore(1700, 1230, 1.2, '#7fae5a');
    for (let x = -20 + (LARGO ? -770 : 0); x < XF(); x += 110) s += R(x, 1100, 26, 200, '#c8955a', { sw: 5 });
    s += P(`M${X0 - 20} 1150 L${XF() + 20} 1150 M${X0 - 20} 1230 L${XF() + 20} 1230`, null, { stroke: '#a8683a', sw: 14 });
    s += R(X0 - 10, 1290, XW + 20, 640, '#dcc28f');
    const r = rng(14);
    for (let i = 0; i < nEsc(40); i++) s += E(X0 + r() * XW, 1320 + r() * 600, 18, 6, '#c9ad78', SEM);
    for (const [x, k] of [[200, 1], [880, 0.9], ...(LARGO ? [[-440, 0.95], [1520, 1]] : [])]) {
      s += R(x - 10 * k, 1520 - 240 * k, 20 * k, 240 * k, '#8a5530', { sw: 5 }) + P(`M${x - 90 * k} ${1520 - 190 * k} L${x + 90 * k} ${1520 - 190 * k}`, null, { stroke: '#8a5530', sw: 18 * k });
      s += E(x, 1520 - 200 * k, 66 * k, 86 * k, '#e2c48f') + C(x, 1520 - 320 * k, 46 * k, '#e2c48f') + C(x, 1520 - 200 * k, 30 * k, '#d63a3a', { sw: 4 }) + C(x, 1520 - 200 * k, 14 * k, '#fbf5e8', { sw: 3 });
    }
    s += R(420, 1220, 240, 20, '#8a5530', { sw: 5 }) + R(430, 1240, 18, 120, '#8a5530', { sw: 4 }) + R(632, 1240, 18, 120, '#8a5530', { sw: 4 });
    for (let i = 0; i < 4; i++) s += P(`M${465 + i * 50} 1110 L${465 + i * 50} 1300`, null, { stroke: i % 2 ? '#aab4c0' : '#8a5530', sw: 10 });
    if (LARGO) s += R(-150, 1600, 40, 100, '#8a5530') + R(-60, 1600, 40, 100, '#8a5530') + E(-85, 1560, 130, 60, '#e2c48f') + R(1180, 1620, 140, 40, '#5a5a66', { rx: 10 }) + C(1160, 1640, 30, '#3a3a44') + C(1340, 1640, 30, '#3a3a44');
    s += R(900, 1580, 120, 50, '#5a5a66', { rx: 10 }) + R(880, 1595, 20, 20, '#3a3a44', { sw: 4 }) + R(1020, 1595, 20, 20, '#3a3a44', { sw: 4 });
    s += bandeirolas(520, ['#a8302c', '#e8b62e', '#233d8c'], t);
    let luzT = '';
    if (noite) for (const x of [360, 720, ...(LARGO ? [-300, 1300] : [])]) { const tc = tocha(x, 1280, t + x); s += R(x - 8, 1370, 16, 220, '#5a3420') + tc.s; luzT += tc.luz; }
    return { fundo: s, luzes: luzT };
  },

  portal({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'port');
    const lz = [];
    for (const [x, w, h, pa, te] of [[-40, 260, 520, '#c9b79a', '#6b4024'], [820, 300, 560, '#c9b79a', '#4a3270'], ...(LARGO ? [[-720, 260, 440, '#bfae90', '#4a3270'], [-400, 300, 600, '#d2c2a4', '#6b4024'], [1180, 280, 480, '#bfae90', '#6b4024'], [1500, 300, 620, '#c9b79a', '#4a3270']] : [])]) { const c = casa(x, 1360, w, h, pa, te, noite, { semPorta: true, janelas: [[x + 70, 1360 - h + 140], [x + 70, 1360 - h + 300]] }); s += c.s; lz.push(c.luzes); }
    s += chaoPedras(1360, '#bfae90', 31);
    const cx = 540, cy = 1060, rx = 250, ry = 360;
    s += E(cx, cy, rx + 20, ry + 20, '#3a2e5a', { sw: 7 });
    let p = E(cx, cy, rx + 160, ry + 160, '#4fa3ff', { stroke: 'none', op: 0.16 }) + E(cx, cy, rx + 60, ry + 60, '#7fd3f7', { stroke: 'none', op: 0.22 });
    p += E(cx, cy, rx, ry, '#1e3fa8', { sw: 7 });
    for (let i = 0; i < 6; i++) {
      const k = 1 - i * 0.15, a = (t * (40 + i * 25) + i * 50) % 360;
      p += E(cx, cy, rx * k, ry * k, null, { stroke: i % 2 ? '#7fd3f7' : '#bfefff', sw: 7, op: 0.75, tf: `rotate(${f1(a)} ${cx} ${cy})` }).replace(/stroke-width="7"/, 'stroke-width="7" stroke-dasharray="180 90"');
    }
    p += E(cx, cy, 60, 90, '#e9fbff', { stroke: 'none', op: 0.8 });
    const r = rng(77);
    for (let i = 0; i < 24; i++) { const a = r() * 6.28 + t, d = 0.6 + r() * 0.8; const x = cx + Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d - ((t * 60 + i * 40) % 300); p += P(`M${f1(x)} ${f1(y - 10)} L${f1(x + 4)} ${f1(y)} L${f1(x)} ${f1(y + 10)} L${f1(x - 4)} ${f1(y)} Z`, '#bfefff', { stroke: 'none', op: 0.8 }); }
    for (const [x, y, a] of [[330, 1420, -14], [760, 1440, 12]]) s += P(`M${x - 70} ${y} L${x + 70} ${y - 20}`, null, { stroke: '#3a2e2a', sw: 6, tf: `rotate(${a} ${x} ${y})` });
    return { fundo: s, luzes: lz.join('') + p };
  },
  praia({ hora, t }) {
    let s = ceu(hora, t, 1200, 'praia');
    const mar = hora === 'noite' ? '#2a4a8a' : hora === 'tarde' ? '#3a8fb0' : '#3fb0d0';
    s += P(`M${X0} 1080 Q${X0 + 270} 1060 ${X0 + 540} 1080 T${X0 + 1080} 1080 T${X0 + 1620} 1080 T${X0 + 2160} 1080 T${X0 + 2700} 1080 L${XF()} 1340 L${X0} 1340 Z`, mar, { sw: 5 });
    for (let i = 0; i < 4; i++) { const y = 1130 + i * 52, dx = 30 * Math.sin(t * 1.5 + i); let o = `M${f1(X0 - 40 + dx)} ${y} Q${f1(X0 + 90 + dx)} ${y - 18} ${f1(X0 + 220 + dx)} ${y}`; for (let x = X0 + 480; x < XF() + 300; x += 260) o += ` T${f1(x + dx)} ${y}`; s += P(o, null, { stroke: clarear(mar, 0.35), sw: 5 }); }
    const esp = 1330 + 10 * Math.sin(t * 1.2);
    s += P(`M${X0 - 10} ${f1(esp)} Q${X0 + 270} ${f1(esp - 30)} ${X0 + 540} ${f1(esp)} T${X0 + 1090} ${f1(esp)} T${X0 + 1630} ${f1(esp)} T${X0 + 2170} ${f1(esp)} T${X0 + 2710} ${f1(esp)} L${XF() + 10} 1360 L${X0 - 10} 1360 Z`, '#fbf5e8', { sw: 5 });
    let luzP = '';
    if (hora === 'noite') { const lx = LARGO ? 1500 : 820; for (let i = 0; i < 6; i++) { const yy = 1110 + i * 38, w = 120 - i * 12 + 14 * Math.sin(t * 2 + i); luzP += P(`M${f1(lx - w)} ${yy} L${f1(lx + w)} ${yy}`, null, { stroke: '#fff3c0', sw: 8, op: 0.55 }); } }
    s += R(X0 - 10, 1350, XW + 20, 600, '#f2d79a');
    const r = rng(21);
    for (let i = 0; i < nEsc(50); i++) s += C(X0 + r() * XW, 1380 + r() * 540, 3 + r() * 3, '#d9b878', SEM);
    // coqueiro
    if (LARGO) { s += P('M-620 1560 L-400 1560 L-440 1460 L-520 1430 L-590 1470 Z', '#9a9aa6') + P('M-300 1700 L-120 1700 L-140 1640 L-120 1640 L-130 1590 L-190 1580 L-200 1630 L-240 1590 L-280 1630 L-300 1640 Z', '#e8c67a') + P('M1300 1760 Q1340 1460 1380 1440 Q1420 1460 1440 1760 Z', '#4fa3ff') + P('M1370 1460 L1370 1750', null, { stroke: '#fbf5e8', sw: 8 }); s += coqueiro(1660, 1560, 0.9); }
    s += coqueiro(120, 1520, 1);
    if (false) s += P('M120 1520 Q90 1200 190 960', null, { stroke: '#8a5530', sw: 34 }) + P('M120 1520 Q90 1200 190 960', null, { stroke: '#a8683a', sw: 22 });
    // guarda-sol + toalha + balde
    s += P('M820 1640 L760 1210', null, { stroke: '#fbf5e8', sw: 12 }) + P('M600 1260 Q760 1110 920 1170 Z', '#e8495f') + P('M650 1236 Q760 1130 800 1180 Z', '#fbf5e8', { sw: 4 });
    s += P('M560 1560 L860 1520 L900 1620 L590 1670 Z', '#3a9ad9') + P('M600 1580 L870 1545 M610 1630 L885 1590', null, { stroke: '#fbf5e8', sw: 10 });
    s += P('M940 1700 L1010 1700 L1000 1770 L950 1770 Z', '#f2c94c') + P('M945 1700 Q975 1660 1005 1700', null, { sw: 4 }) + P('M300 1800 l20 -20 l20 20 l-20 14 Z', '#e46f82', { sw: 4 });
    for (const x of [400, ...(LARGO ? [-300, 1240] : [])]) { s += P(`M${x} 1620 L${x} 1380`, null, { stroke: '#8a5530', sw: 12 }) + P(`M${x - 20} 1380 L${x + 20} 1380 L${x + 14} 1350 L${x - 14} 1350 Z`, '#6b4024', { sw: 4 }); if (hora === 'noite') { const fl = 1 + 0.12 * Math.sin(t * 11 + x); luzP += P(`M${x} ${1350 - 60 * fl} C${x + 26} 1320 ${x + 18} 1350 ${x} 1350 C${x - 18} 1350 ${x - 26} 1320 ${x} ${1350 - 60 * fl} Z`, '#ff9a3a', { sw: 4 }) + C(x, 1320, 170 * fl, '#ffb45a', { stroke: 'none', op: 0.22 }); } }
    return { fundo: s, luzes: luzP };
  },

  arraial({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'arr') + colinas(1060, '#7fae5a', '#9ac36a', 8);
    // barraquinhas
    for (const [x, c1, txt] of [[30, '#e8495f', 'PESCARIA'], [730, '#3a9ad9', 'CORREIO'], ...(LARGO ? [[-690, '#7fae5a', 'PIPOCA'], [-330, '#f2a13a', 'QUENTÃO'], [1130, '#9a7bd0', 'BINGO'], [1480, '#e46f82', 'CANJICA']] : [])]) {
      s += R(x, 1040, 320, 280, '#c8955a') + toldo(x - 10, 960, 330, c1, '#fbf5e8') + R(x + 40, 1180, 240, 70, '#fbf5e8', { rx: 8 });
      s += `<text x="${x + 160}" y="1230" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="38" fill="${c1}">${txt}</text>`;
    }
    s += R(X0 - 10, 1300, XW + 20, 640, '#c9a06a');
    const r = rng(33);
    for (let i = 0; i < nEsc(40); i++) s += E(X0 + r() * XW, 1330 + r() * 600, 14, 5, '#b88d58', SEM);
    // fogueira de festa
    const fx = 540, fy = 1460;
    for (const [a, b] of [[-90, -30], [90, -30], [-60, 10], [60, 10]]) s += P(`M${fx + a} ${fy + 20} L${fx - a * 0.3} ${fy + b - 60}`, null, { stroke: '#8a5530', sw: 22 });
    const fogo = (k, cor) => { const v = 14 * Math.sin(t * 9); return P(`M${fx - 70 * k} ${fy} Q${fx - 80 * k} ${fy - 120 * k} ${fx + v} ${fy - 230 * k} Q${fx + 80 * k} ${fy - 120 * k} ${fx + 70 * k} ${fy} Z`, cor, { sw: 5 }); };
    const luz = C(fx, fy - 100, 300, '#ffb347', { stroke: 'none', op: noite ? 0.3 : 0.12 }) + fogo(1, '#f26b2a') + fogo(0.65, '#f6c23a') + fogo(0.32, '#fff2b0');
    s += bandeirolas(260, ['#e8495f', '#f2c94c', '#3a9ad9', '#7fae5a', '#e46f82'], t) + bandeirolas(520, ['#3a9ad9', '#e46f82', '#f2c94c', '#7fae5a'], t + 1);
    for (const x of [120, 960, ...(LARGO ? [-560, 1640] : [])]) s += P(`M${x} 1330 L${x} 560`, null, { stroke: '#8a5530', sw: 16 });
    const cd = cordao(X0 - 20, XF() + 20, 700, 60, t, noite);
    s += cd.s;
    return { fundo: s, luzes: luz + cd.luz };
  },

  sala_de_prova({ hora, t, noite }) {
    let s = parede('#e2e6d8', 1400, null);
    s += R(X0 - 10, 1300, XW + 20, 110, '#b9c2a8');
    const _ini516 = s.length;
    s += R(140, 220, 800, 440, '#2f5a46', { rx: 10 }) + R(130, 210, 820, 460, null, { stroke: '#8a5530', sw: 20 }) + R(300, 650, 480, 22, '#8a5530');
    s += `<text x="540" y="330" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="58" fill="#fbf5e8">PROVA</text>`;
    s += P('M200 420 L520 420 M200 500 L700 500 M200 580 L440 580', null, { stroke: '#fbf5e8', sw: 8, op: 0.8 }) + P('M780 560 Q840 470 880 560 Q830 600 780 560 Z', null, { stroke: '#fbf5e8', sw: 6 });
    // relógio
    const ang = (t * 30) % 360;
    const [rx_, ry_] = LARGO ? [1200, 300] : [960, 120];
    s += C(rx_, ry_, 70, '#fbf5e8', { sw: 7 }) + P(`M${rx_} ${ry_} L${rx_} ${ry_ - 46}`, null, { sw: 7, tf: `rotate(${f1(ang)} ${rx_} ${ry_})` }) + P(`M${rx_} ${ry_} L${rx_ + 32} ${ry_}`, null, { sw: 7 }) + C(rx_, ry_, 6, CONTORNO, SEM);
    if (LARGO) s = s.slice(0, _ini516) + `<g transform="translate(0 170)">` + s.slice(_ini516) + '</g>';
    if (!LARGO) s += janelaInterna(30, 760, 220, 340, hora, t, 'sjan');
    if (LARGO) { s += janelaInterna(-520, 620, 260, 460, hora, t, 'sjan2') + janelaInterna(1300, 620, 260, 460, hora, t, 'sjan3') + R(-240, 520, 200, 260, '#fbf5e8', { rx: 6 }) + `<text x="-140" y="640" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="40" fill="#a8302c">SILÊNCIO</text>` + P('M-200 690 L-80 690', null, { stroke: '#a8302c', sw: 8 }); s += R(1640, 900, 150, 400, '#8a8f9e', { rx: 6 }) + R(1650, 910, 130, 180, '#a5aab8', { sw: 4 }) + R(1650, 1110, 130, 180, '#a5aab8', { sw: 4 }); }
    s += chaoTabuas(1400, '#c9b08a');
    // carteiras
    for (const [x, y, k] of [[330, 1250, 0.8], [750, 1250, 0.8], [140, 1500, 1], [940, 1500, 1], ...(LARGO ? [[-90, 1250, 0.8], [1170, 1250, 0.8], [-300, 1500, 1], [1380, 1500, 1], [-620, 1500, 1], [1700, 1500, 1]] : [])]) {
      s += R(x - 110 * k, y - 20 * k, 220 * k, 30 * k, '#c8955a', { sw: 5 }) + R(x - 100 * k, y + 10 * k, 16 * k, 150 * k, '#6a6f80', { sw: 4 }) + R(x + 84 * k, y + 10 * k, 16 * k, 150 * k, '#6a6f80', { sw: 4 });
      s += R(x - 40 * k, y - 36 * k, 80 * k, 20 * k, '#fbf5e8', { sw: 3 });
    }
    // mesa do fiscal com luminária
    s += R(440, 1290, 200, 24, '#8a5530') + R(454, 1314, 16, 100, '#6a4630', { sw: 4 }) + R(610, 1314, 16, 100, '#6a4630', { sw: 4 }) + P('M610 1290 L610 1236 L574 1210', null, { sw: 6 }) + P('M546 1210 L602 1210 L588 1182 L560 1182 Z', '#3a9ad9', { sw: 4 }) + R(470, 1262, 70, 28, '#fbf5e8', { sw: 3 });
    const luzS = noite ? C(574, 1240, 200, '#ffe9a0', { stroke: 'none', op: 0.25 }) + P('M546 1210 L602 1210 L588 1182 L560 1182 Z', '#ffe08a', { sw: 4 }) : '';
    return { fundo: s, luzes: luzS, interior: true };
  },

  cozinha({ hora, t, noite }) {
    let s = parede('#f3e6c8', 1460, null);
    for (let y = 700; y < 1100; y += 60) for (let x = LARGO ? -780 : 0; x < XF(); x += 60) s += R(x + 2, y + 2, 56, 56, (x / 60 + y / 60) % 2 ? '#fbf5e8' : '#cfe3f2', { sw: 2, stroke: '#b9c8d6' });
    if (LARGO) for (const x of [-660, 1180]) s += R(x, 220, 420, 260, '#c8955a', { rx: 8 }) + R(x + 20, 240, 180, 220, '#d9a86c', { sw: 4 }) + R(x + 220, 240, 180, 220, '#d9a86c', { sw: 4 }) + C(x + 180, 360, 8, '#5a3420', SEM) + C(x + 240, 360, 8, '#5a3420', SEM);
    const _ini537 = s.length;
    s += R(40, 220, 420, 260, '#c8955a', { rx: 8 }) + R(60, 240, 180, 220, '#d9a86c', { sw: 4 }) + R(260, 240, 180, 220, '#d9a86c', { sw: 4 }) + C(220, 360, 8, '#5a3420', SEM) + C(280, 360, 8, '#5a3420', SEM);
    s += janelaInterna(620, 220, 360, 380, hora, t, 'kjan');
    let luzK = '';
    if (noite) luzK = C(830, 900, 380, '#ffd36a', { stroke: 'none', op: 0.16 });
    for (const [x, c] of [[560, '#a8302c'], [640, '#e8b62e'], [720, '#3a9ad9']]) s += P(`M${x} 640 l0 60`, null, { sw: 4 }) + E(x, 720, 30, 20, c, { sw: 4 });
    if (LARGO) s = s.slice(0, _ini537) + `<g transform="translate(0 140)">` + s.slice(_ini537) + '</g>';
    s += R(X0 - 10, 1100, XW + 20, 40, '#8a5530') + R(X0 - 10, 1140, XW + 20, 320, '#a8683a');
    for (let x = LARGO ? -780 : 30; x < XF(); x += 270) s += R(x, 1170, 240, 260, '#b9784a', { rx: 10, sw: 5 }) + R(x + 100, 1190, 40, 12, '#e8b62e', { rx: 6, sw: 3 });
    // fogão e panela
    s += R(700, 1060, 260, 44, '#5a5a66', { rx: 8 }) + E(830, 1040, 110, 26, '#7a7a88') + R(730, 940, 200, 100, '#8a8a98', { rx: 12 });
    for (let i = 0; i < 3; i++) { const y = 900 - ((t * 60 + i * 50) % 150); s += P(`M${790 + i * 40} ${f1(y + 40)} q-16 -20 0 -40 q16 -20 0 -40`, null, { stroke: '#ffffff', sw: 6, op: 0.6 }); }
    s += R(120, 1010, 70, 90, '#fbf5e8', { rx: 10 }) + P('M120 1030 L190 1030', null, { stroke: '#e46f82', sw: 6 }) + C(330, 1060, 36, '#e8495f') + C(390, 1074, 30, '#f2c94c');
    s += chaoTabuas(1460, '#c8955a');
    if (LARGO) {
      s += R(-720, 760, 260, 700, '#e8eef4', { rx: 20 }) + P('M-720 1000 L-460 1000', null, { sw: 5 }) + R(-500, 860, 16, 90, '#9aa6b5', { rx: 8, sw: 3 }) + R(-500, 1040, 16, 120, '#9aa6b5', { rx: 8, sw: 3 }) + C(-620, 830, 16, '#e8495f', { sw: 3 }) + C(-580, 870, 12, '#f2c94c', { sw: 3 });
      s += E(1460, 1560, 230, 40, '#c8955a') + R(1440, 1580, 40, 160, '#8a5530', { sw: 5 }) + E(1460, 1740, 90, 20, '#8a5530') + C(1400, 1530, 30, '#fbf5e8', { sw: 4 }) + C(1520, 1524, 36, '#e8495f', { sw: 4 }) + P('M1640 1700 L1640 1460 Q1700 1440 1700 1500 L1700 1700', null, { stroke: '#8a5530', sw: 14 }) + R(1620, 1600, 120, 24, '#8a5530');
    }
    const cdK = cordao(X0 + 40, XF() - 40, 650, 30, t, noite, ['#ffe08a']);
    return { fundo: s + cdK.s, luzes: luzK + cdK.luz, interior: true };
  },

  inverno({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'inv').replace(/#9fd4e6/g, '#b9d4e6');
    s += colinas(1000, '#eef4fa', '#dfe9f3', 12);
    const lz = [];
    for (const [x, w, h, pa, te] of [[20, 280, 400, '#c9b79a', '#7a3b2e'], [700, 320, 440, '#e2d2b0', '#3a5a8a'], ...(LARGO ? [[-700, 260, 360, '#e2d2b0', '#4f6b34'], [-380, 240, 460, '#c9b79a', '#5b3a8c'], [1120, 260, 380, '#c9b79a', '#a8302c'], [1460, 300, 460, '#e2d2b0', '#7a3b2e']] : [])]) {
      const c = casa(x, 1330, w, h, pa, te, noite, {}); s += c.s; lz.push(c.luzes);
      s += P(`M${x - 30} ${1330 - h + 10} Q${x + w / 2} ${1330 - h - 40} ${x + w + 30} ${1330 - h + 10} Q${x + w / 2} ${1330 - h - 10} ${x - 30} ${1330 - h + 10} Z`, '#ffffff', { sw: 4 });
    }
    for (const x of [420, 600, ...(LARGO ? [-60, 1840 - 40] : [])]) s += P(`M${x} 1300 L${x - 70} 1300 L${x} 1060 L${x + 70} 1300 Z`, '#3f7a5a') + P(`M${x - 50} 1220 L${x + 50} 1220 M${x - 30} 1140 L${x + 30} 1140`, null, { stroke: '#ffffff', sw: 12 });
    s += R(X0 - 10, 1320, XW + 20, 620, '#f4f8fc');
    const r = rng(44);
    for (let i = 0; i < nEsc(30); i++) s += E(X0 + r() * XW, 1350 + r() * 580, 30, 8, '#dfe9f3', SEM);
    if (noite) for (const x of [330, 700, ...(LARGO ? [-420, 1380] : [])]) { const pp = poste(x, 1380, true); s += pp.s; lz.push(pp.luz); }
    // boneco de neve
    s += C(880, 1560, 90, '#ffffff') + C(880, 1430, 64, '#ffffff') + C(862, 1416, 7, CONTORNO, SEM) + C(898, 1416, 7, CONTORNO, SEM) + P('M880 1434 L930 1444 L880 1450 Z', '#f26b2a', { sw: 4 }) + P('M830 1470 Q880 1490 930 1470 L936 1490 Q880 1510 824 1490 Z', '#e8495f', { sw: 4 }) + R(840, 1330, 80, 40, '#2f3340') + R(820, 1366, 120, 12, '#2f3340');
    // neve caindo
    let neve = '';
    for (let i = 0; i < nEsc(70); i++) { const x = X0 + ((r() * XW + 30 * Math.sin(t + i)) % XW + XW) % XW, y = (r() * H + t * 90) % H; neve += C(f1(x), f1(y), 4 + (i % 3) * 2, '#ffffff', { stroke: 'none', op: 0.9 }); }
    return { fundo: s, luzes: lz.join('') + neve };
  },

  salao_de_festa({ hora, t, noite }) {
    let s = parede('#5a2a4a', 1440, 'listras');
    for (const x of [80, 1000, ...(LARGO ? [-400, 1480] : [])]) s += R(x - 40, 0, 80, 1440, '#e8d5a8') + R(x - 52, 1380, 104, 60, '#cfb98a') + R(x - 52, 0, 104, 50, '#cfb98a');
    for (const x of [240, 840, ...(LARGO ? [-560, -160, 1240, 1640] : [])]) s += P(`M${x - 120} 0 Q${x - 140} 500 ${x - 60} 1000 L${x + 60} 1000 Q${x - 20} 500 ${x + 40} 0 Z`, '#a8302c') + P(`M${x - 70} 1000 L${x + 40} 1000`, null, { stroke: '#e8b62e', sw: 10 });
    // lustre
    const _ini579 = s.length;
    s += P('M540 0 L540 180', null, { sw: 6 }) + P('M400 220 Q540 300 680 220 L660 190 Q540 250 420 190 Z', '#e8b62e');
    for (const x of [420, 480, 540, 600, 660]) s += E(x, 270, 12, 22, '#bfefff', { sw: 3 });
    if (LARGO) s = s.slice(0, _ini579) + `<g transform="translate(0 300)">` + s.slice(_ini579) + '</g>';
    let luz = C(540, LARGO ? 560 : 260, 320, '#ffe08a', { stroke: 'none', op: 0.18 });
    if (LARGO) for (const lx of [-400, 1480]) { s += P(`M${lx} 0 L${lx} 420`, null, { sw: 6 }) + P(`M${lx - 100} 460 Q${lx} 520 ${lx + 100} 460 L${lx + 86} 436 Q${lx} 480 ${lx - 86} 436 Z`, '#e8b62e'); for (const dx of [-80, -40, 0, 40, 80]) s += E(lx + dx, 500, 10, 18, '#bfefff', { sw: 3 }); luz += C(lx, 480, 260, '#ffe08a', { stroke: 'none', op: 0.16 }); }
    // palco com faixa
    s += R(260, 1020, 560, 80, '#fbf5e8', { rx: 10 }) + `<text x="540" y="1076" text-anchor="middle" font-family="Fredoka, Arial Rounded MT Bold, sans-serif" font-weight="700" font-size="46" fill="#a8302c">GRANDE BAILE</text>`;
    s += bandeirolas(-40, ['#e8b62e', '#fbf5e8'], t);
    // chão xadrez
    s += R(X0 - 10, 1440, XW + 20, 500, '#2a2a36');
    for (let i = LARGO ? -9 : 0; i < (LARGO ? 21 : 12); i++) for (let j = 0; j < 6; j++) if ((i + j) % 2 === 0) { const y0 = 1440 + Math.pow(j / 6, 1.3) * 480, y1 = 1440 + Math.pow((j + 1) / 6, 1.3) * 480; const sx = (y) => (x) => W / 2 + (x - W / 2) * (0.6 + 0.4 * (y - 1440) / 480); s += P(`M${f1(sx(y0)(i * 90))} ${f1(y0)} L${f1(sx(y0)((i + 1) * 90))} ${f1(y0)} L${f1(sx(y1)((i + 1) * 90))} ${f1(y1)} L${f1(sx(y1)(i * 90))} ${f1(y1)} Z`, '#f3ead3', SEM); }
    // mesa de doces
    if (LARGO) s += R(1500, 1250, 300, 200, '#fbf5e8', { rx: 6 }) + P('M1500 1290 Q1560 1320 1620 1290 Q1680 1320 1740 1290 Q1770 1310 1800 1290', null, { stroke: '#e46f82', sw: 6 }) + P('M1560 1250 L1560 1190 L1650 1190 L1650 1250', '#f6e08a') + C(1720, 1220, 26, '#a8302c') + C(1740, 1196, 18, '#f2c94c');
    s += R(-10, 1250, 230, 200, '#fbf5e8', { rx: 6 }) + P('M-10 1290 Q50 1320 110 1290 Q170 1320 220 1290', null, { stroke: '#e46f82', sw: 6 }) + P('M60 1250 L60 1170 L150 1170 L150 1250', '#f2c4d0') + R(80, 1130, 50, 40, '#fbf5e8', { sw: 4 }) + C(105, 1118, 10, '#e8495f', { sw: 3 });
    const cdF = cordao(X0 - 10, XF() + 10, LARGO ? 760 : 620, 50, t, noite, ['#ffe08a', '#fff3c0']);
    return { fundo: s + cdF.s, luzes: luz + cdF.luz, interior: true };
  },
  tribunal({ hora, t, noite }) {
    let s = parede('#9a6a44', 1440, 'tabuas');
    s += R(X0 - 10, 1000, XW + 20, 440, '#7a4f30') + P(`M${X0} 1000 L${XF()} 1000`, null, { stroke: '#5a3420', sw: 12 });
    for (let x = (LARGO ? -740 : 0) + 30; x < XF(); x += 180) s += R(x, 1050, 120, 330, '#8a5a36', { rx: 6, sw: 4 });
    // brasão da cidade com a balança
    const by = LARGO ? 560 : 330;
    s += C(540, by, 130, '#e8b62e') + C(540, by, 100, '#f6e08a', { sw: 4 }) + P(`M540 ${by - 70} L540 ${by + 60} M470 ${by - 40} L610 ${by - 40}`, null, { sw: 7 }) + P(`M450 ${by + 10} L470 ${by - 40} L490 ${by + 10} Z M590 ${by + 10} L610 ${by - 40} L630 ${by + 10} Z`, '#e8b62e', { sw: 4 }) + R(500, by + 56, 80, 16, '#8a5530', { sw: 4 });
    for (const x of [200, 880]) s += P(`M${x} ${by - 160} L${x} ${by + 260}`, null, { stroke: '#5a3420', sw: 8 }) + P(`M${x} ${by - 150} L${x + 110} ${by - 150} L${x + 110} ${by + 40} L${x + 55} ${by + 10} L${x} ${by + 40} Z`, x < 540 ? '#233d8c' : '#a8302c', { sw: 5 }) + C(x + 55, by - 70, 20, '#e8b62e', { sw: 4 });
    if (LARGO) for (const x of [-560, -260, 1340, 1640]) s += janelaInterna(x - 90, 420, 180, 420, hora, t, 'tj' + x);
    // bancada do juiz
    s += R(240, 1060, 600, 300, '#6b4024') + R(220, 1030, 640, 50, '#8a5530', { rx: 10 }) + R(400, 1130, 280, 130, '#8a5a36', { rx: 8, sw: 4 }) + TXT(540, 1215, 'LEI Nº 1', 60, '#f6e08a');
    s += R(570, 980, 60, 26, '#5a3420', { rx: 8, sw: 4 }) + R(596, 940, 12, 44, '#5a3420', SEM) + P('M640 1020 L720 1020', null, { stroke: '#5a3420', sw: 14 });
    s += chaoTabuas(1440, '#8a5a36');
    // grade da plateia
    for (const x of [100, 980, ...(LARGO ? [-600, -260, 1340, 1680] : [])]) s += R(x - 90, 1540, 180, 22, '#6b4024', { sw: 5 }) + R(x - 80, 1562, 16, 90, '#6b4024', SEM) + R(x + 64, 1562, 16, 90, '#6b4024', SEM) + R(x - 90, 1460, 180, 80, '#8a5530', { rx: 8 });
    let luz = '';
    for (const x of [300, 780, ...(LARGO ? [-400, 1480] : [])]) { s += P(`M${x} 0 L${x} ${LARGO ? 470 : 180}`, null, { sw: 5 }) + P(`M${x - 40} ${LARGO ? 470 : 180} L${x + 40} ${LARGO ? 470 : 180} L${x + 26} ${LARGO ? 520 : 230} L${x - 26} ${LARGO ? 520 : 230} Z`, '#e8b62e'); if (noite) luz += C(x, LARGO ? 520 : 230, 260, '#ffd36a', { stroke: 'none', op: 0.2 }); }
    return { fundo: s, luzes: luz, interior: true };
  },

  cemiterio({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'cem') + colinas(1060, '#6e8a6a', '#5f7a5a', 17);
    // mausoléu
    s += R(380, 880, 320, 300, '#b9b4c4') + P('M360 890 L540 760 L720 890 Z', '#9a94a8') + P('M490 1180 L490 1020 Q540 970 590 1020 L590 1180 Z', '#3a3448') + C(540, 840, 22, '#e8b62e', { sw: 4 });
    // árvore seca
    const arvSeca = (x, k) => P(`M${x} 1300 Q${x - 10 * k} ${1300 - 200 * k} ${x + 10 * k} ${1300 - 380 * k} M${x + 6 * k} ${1300 - 260 * k} Q${x - 80 * k} ${1300 - 320 * k} ${x - 120 * k} ${1300 - 420 * k} M${x + 4 * k} ${1300 - 300 * k} Q${x + 90 * k} ${1300 - 340 * k} ${x + 130 * k} ${1300 - 440 * k} M${x - 70 * k} ${1300 - 350 * k} l-30 -50`, null, { stroke: '#4a3a3a', sw: 22 * k });
    s += arvSeca(120, 1) + arvSeca(950, 0.8);
    if (LARGO) s += arvSeca(-480, 1.1) + arvSeca(1600, 1) + R(-360, 960, 260, 220, '#a9a4b5') + P('M-380 970 L-230 860 L-80 970 Z', '#8f8a9e') + P('M-270 1180 L-270 1060 Q-230 1020 -190 1060 L-190 1180 Z', '#3a3448');
    s += R(X0 - 10, 1290, XW + 20, 660, '#7f9a72');
    // cerca de ferro
    for (let x = X0 + 10; x < XF(); x += 46) s += P(`M${x} 1310 L${x} 1180 M${x - 8} 1194 L${x} 1176 L${x + 8} 1194`, null, { stroke: '#3a3448', sw: 6 });
    s += P(`M${X0} 1230 L${XF()} 1230 M${X0} 1290 L${XF()} 1290`, null, { stroke: '#3a3448', sw: 8 });
    const lap = [[160, 1420, 0.9, 0], [360, 1400, 0.7, 1], [760, 1400, 0.75, 0], [940, 1430, 0.95, 1], [120, 1820, 1.2, 0], [960, 1820, 1.1, 0], ...(LARGO ? [[-600, 1420, 0.9, 0], [-380, 1440, 0.8, 1], [-160, 1400, 0.7, 0], [1240, 1410, 0.8, 1], [1460, 1440, 0.9, 0], [1700, 1400, 0.75, 0], [-520, 1800, 1.1, 1], [1560, 1810, 1.2, 0]] : [])];
    for (const [x, b, k, tp] of lap) s += lapide(x, b, k, '#b0acbc', tp) + E(x, b + 4, 70 * k, 12 * k, '#6e8a62', SEM);
    // abóboras
    let luz = '';
    for (const [x, y] of [[300, 1700], [820, 1560], ...(LARGO ? [[-300, 1640], [1380, 1700]] : [])]) {
      s += E(x, y, 54, 42, '#f28a2a') + P(`M${x - 20} ${y - 40} Q${x} ${y - 30} ${x + 20} ${y - 40} M${x} ${y - 42} L${x + 4} ${y - 64}`, null, { stroke: '#5f8a3a', sw: 6 }) + P(`M${x - 28} ${y - 8} l10 -14 l10 14 Z M${x + 8} ${y - 8} l10 -14 l10 14 Z M${x - 24} ${y + 14} Q${x} ${y + 30} ${x + 24} ${y + 14} Z`, CONTORNO, { sw: 2 });
      if (noite) luz += C(x, y, 90, '#ffb347', { stroke: 'none', op: 0.25 }) + P(`M${x - 28} ${y - 8} l10 -14 l10 14 Z M${x + 8} ${y - 8} l10 -14 l10 14 Z M${x - 24} ${y + 14} Q${x} ${y + 30} ${x + 24} ${y + 14} Z`, '#ffe08a', { sw: 2 });
    }
    // névoa e fantasminhas fofos
    for (let i = 0; i < nEsc(6); i++) { const x = X0 + ((i * 260 + t * 30) % (XW + 400)) - 200; luz += E(x, 1340 + (i % 3) * 120, 260, 40, '#e8ecff', { stroke: 'none', op: noite ? 0.18 : 0.12 }); }
    luz += fantasma(840, LARGO ? 1000 : 900, 0.9, t) + (LARGO ? fantasma(-300, 1060, 0.7, t + 2) + fantasma(1500, 980, 0.8, t + 4) : fantasma(260, 1080, 0.6, t + 2));
    return { fundo: s, luzes: luz };
  },

  telhado({ hora, t, noite }) {
    let s = ceu(hora, t, 1500, 'tel');
    let luz = '';
    // cidade ao fundo
    const r = rng(51);
    for (let x = X0 - 40; x < XF(); x += 150 + Math.round(r() * 60)) { const w = 120 + r() * 80, h = 260 + r() * (LARGO ? 280 : 420); const p = predio(x, 1260, w, h, noite ? '#4a4f7a' : '#9aa6c2', noite, Math.round(x + 900)); s += p.s; luz += p.luz; }
    s += R(X0 - 10, 1200, XW + 20, 80, noite ? '#3a3f66' : '#8a96b2', SEM);
    // telhado em primeiro plano
    s += P(`M${X0 - 20} 1380 L${XF() + 20} 1300 L${XF() + 20} 1960 L${X0 - 20} 1960 Z`, '#b8502c');
    for (let i = 0; i < 9; i++) { const y = 1400 + i * 64; s += P(`M${X0 - 20} ${y} Q${X0 + XW / 2} ${y - 50} ${XF() + 20} ${y - 80}`, null, { stroke: '#8a3a20', sw: 5 }); }
    for (let x = (LARGO ? -740 : 0); x < XF(); x += 70) s += P(`M${x} 1390 L${x + 4} 1960`, null, { stroke: '#9a4226', sw: 3 });
    // chaminé, antena e caixa d'água
    s += R(780, 1100, 120, 260, '#a8562e') + R(760, 1080, 160, 40, '#8a4226') + E(840, 1060, 50, 20, '#c9c0b0', { stroke: 'none', op: 0.6 });
    s += P('M200 1380 L200 1100 M150 1150 L250 1150 M165 1200 L235 1200', null, { stroke: '#5a5a66', sw: 8 });
    if (LARGO) s += R(-560, 1100, 220, 220, '#8a96b2', { rx: 20 }) + R(-570, 1080, 240, 40, '#6a7690', { rx: 10 }) + R(-520, 1320, 20, 80, '#5a5a66', SEM) + R(-400, 1320, 20, 80, '#5a5a66', SEM) + R(1400, 1080, 140, 240, '#a8562e') + R(1380, 1060, 180, 40, '#8a4226');
    // varal com roupinhas
    const vx0 = LARGO ? 1060 : 260, vx1 = LARGO ? 1360 : 700;
    s += P(`M${vx0} 1180 Q${(vx0 + vx1) / 2} 1230 ${vx1} 1180`, null, { sw: 4 });
    for (const [u, c] of [[0.25, '#e46f82'], [0.5, '#7fd3f7'], [0.75, '#f2c94c']]) { const x = vx0 + (vx1 - vx0) * u, y = 1180 + 50 * 4 * u * (1 - u) * 0.5 * 2 - 4, bal = 6 * Math.sin(t * 3 + u * 9); s += P(`M${x - 26} ${y} L${x + 26} ${y} L${x + 22 + bal} ${y + 60} L${x - 22 + bal} ${y + 60} Z`, c, { sw: 4 }); }
    if (noite) luz += C(LARGO ? 1500 : 820, LARGO ? 620 : 260, 300, '#f6efc8', { stroke: 'none', op: 0.1 });
    return { fundo: s, luzes: luz };
  },

  parque({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'par') + colinas(1040, '#9ac36a', '#86b35a', 23);
    for (const [x, k] of [[100, 1.1], [980, 1.2], ...(LARGO ? [[-620, 1.2], [-300, 0.9], [1360, 1], [1700, 1.15]] : [])]) s += arvore(x, 1300, k, '#7fae5a');
    s += R(X0 - 10, 1280, XW + 20, 680, '#9ac36a');
    // lago com patinhos
    s += E(LARGO ? -260 : 760, 1380, 260, 60, '#7fc6e0') + E(LARGO ? -260 : 760, 1380, 200, 40, null, { stroke: '#bfe8f4', sw: 5 });
    const px = (LARGO ? -260 : 760) + 60 * Math.sin(t * 0.6);
    s += E(px, 1376, 26, 16, '#fbf5e8', { sw: 4 }) + C(px + 20, 1356, 12, '#fbf5e8', { sw: 4 }) + P(`M${f1(px + 30)} 1356 l14 4 l-14 4`, '#f2a13a', { sw: 3 });
    // trilha
    s += P(`M${X0 - 10} 1560 Q540 1480 ${XF() + 10} 1560 L${XF() + 10} 1680 Q540 1600 ${X0 - 10} 1680 Z`, '#e2c48f', { sw: 5 });
    // balanço e escorregador
    s += P('M180 1300 L230 1060 L410 1060 L460 1300', null, { stroke: '#e8495f', sw: 12 }) + P('M230 1060 L410 1060', null, { stroke: '#e8495f', sw: 14 });
    const bal = 14 * Math.sin(t * 2);
    s += P(`M290 1066 L${290 + bal} 1220 M350 1066 L${350 + bal} 1220`, null, { sw: 4 }) + R(276 + bal, 1220, 90, 16, '#3a9ad9', { rx: 6, sw: 4 });
    if (LARGO) s += P('M1160 1300 L1160 1080 L1220 1080 L1220 1300 M1160 1140 L1220 1140 M1160 1200 L1220 1200', null, { stroke: '#3a9ad9', sw: 10 }) + P('M1220 1080 L1420 1300', null, { stroke: '#f2c94c', sw: 26 }) + R(1150, 1060, 80, 24, '#3a9ad9', { rx: 6 });
    s += banco(540, 1500, 1) + arbusto(80, 1800, 1.4, '#7fae5a', '#e46f82') + arbusto(1000, 1800, 1.4, '#7fae5a', '#f2c94c');
    if (LARGO) s += banco(1500, 1520, 1) + arbusto(-560, 1800, 1.4, '#7fae5a', '#fbf5e8') + R(-640, 1420, 160, 130, '#e8495f', { rx: 10 }) + R(-650, 1380, 180, 50, '#fbf5e8', { rx: 10 }) + TXT(-560, 1500, 'PIPOCA', 34, '#fbf5e8') + C(-610, 1560, 22, '#3a3a44') + C(-510, 1560, 22, '#3a3a44');
    const p1 = poste(330, 1520, noite), p2 = poste(760, 1520, noite);
    s += p1.s + p2.s;
    let luz = p1.luz + p2.luz;
    if (LARGO) { const p3 = poste(-140, 1520, noite), p4 = poste(1260, 1520, noite); s += p3.s + p4.s; luz += p3.luz + p4.luz; }
    if (noite) { const r = rng(5); for (let i = 0; i < nEsc(12); i++) { const x = X0 + r() * XW, y = 1150 + r() * 400 + 16 * Math.sin(t * 1.4 + i); luz += C(x, y, 22, '#e8ff8a', { stroke: 'none', op: 0.25 }) + C(x, y, 5, '#f6ffc0', { stroke: 'none', op: 0.6 + 0.4 * Math.sin(t * 5 + i) }); } }
    return { fundo: s, luzes: luz };
  },

  rua_comercial({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'rua');
    let luz = '';
    const lojas = [[-10, 280, '#f3d9b1', '#e8495f', 'PADARIA'], [270, 270, '#cfe3ea', '#3a9ad9', 'FARMÁCIA'], [540, 270, '#efe0c3', '#7a4a2a', 'SEBO'], [810, 280, '#d9cdea', '#5b3a8c', 'LAN HOUSE'],
      ...(LARGO ? [[-740, 250, '#e2f0d6', '#4f7a3a', 'FLORES'], [-490, 230, '#fbe0b0', '#f2a13a', 'SORVETES'], [-260, 250, '#f0d0d8', '#e46f82', 'DOCES'], [1090, 250, '#e0e6ee', '#233d8c', 'CORREIO'], [1340, 240, '#f3d9b1', '#a8302c', 'PIZZARIA'], [1580, 250, '#cfe3ea', '#3a8a8a', 'BARBEARIA']] : [])];
    for (const [x, w, pa, c, nome] of lojas) {
      s += R(x, 820, w, 560, pa) + P(`M${x - 10} 820 L${x + w + 10} 820 L${x + w + 10} 790 L${x - 10} 790 Z`, escurecer(pa, 0.8));
      s += R(x + 20, 860, w - 40, 70, c, { rx: 10 }) + TXT(x + w / 2, 910, nome, nome.length > 8 ? 30 : 38, '#fbf5e8');
      s += toldo(x + 6, 960, w - 22, c, '#fbf5e8');
      s += R(x + 26, 1140, w * 0.45, 170, noite ? '#ffe9a0' : '#bfe3ea', { rx: 6 }) + R(x + w * 0.58, 1120, w * 0.3, 260, '#8a5530', { rx: 6 });
      if (noite) luz += R(x + 26, 1140, w * 0.45, 170, '#ffe9a0', { rx: 6 }) + C(x + 26 + w * 0.22, 1230, 150, '#ffd36a', { stroke: 'none', op: 0.2 }) + R(x + 20, 860, w - 40, 70, c, { rx: 10, sw: 6 }) + TXT(x + w / 2, 910, nome, nome.length > 8 ? 30 : 38, '#fff6d6') + R(x + 20, 860, w - 40, 70, '#ffffff', { rx: 10, stroke: 'none', op: 0.12 });
    }
    // calçada, meio-fio e rua
    s += R(X0 - 10, 1380, XW + 20, 260, '#d9cfbf');
    for (let x = (LARGO ? -740 : 0); x < XF(); x += 90) s += P(`M${x} 1380 L${x - 30} 1640`, null, { stroke: '#c4b8a4', sw: 4 });
    s += R(X0 - 10, 1640, XW + 20, 30, '#a8a49a') + R(X0 - 10, 1670, XW + 20, 280, '#5a5a66');
    for (let x = (LARGO ? -740 : 0) + 40; x < XF(); x += 260) s += R(x, 1790, 140, 18, '#f6e08a', SEM);
    const p1 = poste(140, 1640, noite), p2 = poste(950, 1640, noite);
    s += p1.s + p2.s; luz += p1.luz + p2.luz;
    if (LARGO) { const p3 = poste(-520, 1640, noite), p4 = poste(1620, 1640, noite); s += p3.s + p4.s; luz += p3.luz + p4.luz; }
    s += R(660, 1560, 50, 80, '#d63a3a', { rx: 10 }) + R(650, 1540, 70, 26, '#d63a3a', { rx: 10 }) + R(640, 1580, 90, 14, '#a8302c', { rx: 6, sw: 4 });
    return { fundo: s, luzes: luz };
  },


  quarto_morgana({ hora, t, noite }) {
    let s = papel('#4a3570', 1460, 'lua_estrela', '#5f4888', 130, { y: 1180, cor: '#3d2a5c' }) + teto('#5a4580', 290);
    let luz = '';
    // estrelinhas que brilham no escuro no teto
    for (const [x, y] of [[90, 120], [260, 60], [420, 170], [620, 80], [790, 190], [960, 100], [180, 230], [700, 240]]) { s += motivo('estrela', x, y, 0.8, '#d9e8a0').replace(/stroke="#3b2418"/g, 'stroke="none"'); if (noite) luz += motivo('estrela', x, y, 0.8, '#eaff9a').replace(/stroke="#3b2418"/g, 'stroke="none"') + C(x, y, 30, '#eaff9a', { stroke: 'none', op: 0.25 }); }
    // luminária de lua pendurada
    s += P('M980 0 L980 330', null, { sw: 3 }) + motivo('lua', 980, 380, 3, noite ? '#fff3b0' : '#f2c94c');
    if (noite) luz += C(980, 380, 110, '#fff3b0', { stroke: 'none', op: 0.25 }) + motivo('lua', 980, 380, 3, '#fff3b0');
    // janela com cortinas roxas e lua de pelúcia
    s += janelaInterna(110, 500, 250, 330, hora, t, 'mjan') + cortinas(110, 500, 250, 330, '#7a3a9a', t);
    // pôsteres e prateleira de bonequinhos
    s += quadro(420, 470, 170, 230, '#2b2238', P('M450 660 L505 540 L560 660 Z', '#7fd3f7', { sw: 4 }) + C(505, 575, 16, '#f2c94c', { sw: 3 }), '#c9b3f0', -3);
    s += quadro(630, 500, 190, 130, '#e46f82', TXT(725, 588, 'GG', 66, '#fbf5e8'), '#c9b3f0', 4);
    s += quadro(860, 470, 140, 200, '#2b2238', gatinho(905, 640, 0.8, t, false), '#c9b3f0', -2);
    s += R(420, 760, 520, 18, '#8a5530');
    for (const [x, c] of [[460, '#e46f82'], [530, '#7fd3f7'], [600, '#f2c94c'], [670, '#9a7bd0'], [740, '#7fae5a']]) s += R(x - 15, 712, 30, 48, c, { rx: 10, sw: 4 }) + C(x, 700, 17, c, { sw: 4 }) + P(`M${x - 14} 690 l4 -16 l8 10 M${x + 14} 690 l-4 -16 l-8 10`, c, { sw: 3 });
    s += vaso(880, 760, 0.6, '#7fae5a', '#e46f82');
    // cordão de luzinhas
    const cd = cordao(X0 + 30, XF() - 30, 440, 40, t, true, ['#c9b3f0', '#ff9ac0', '#9ee8ff']);
    s += cd.s; luz += cd.luz.replace(/opacity="0\.\d+"/g, (m) => noite ? m : 'opacity="0.12"');
    s += chaoTabuas(1460, '#6a5a7a') + ambiente(1460) + facho(110, 500, 250, 330, hora);
    // prateleira de pelúcias e luminária de lava acima da cama
    s += prateleira(40, 1000, 360, '#2b2238') + pelucia(100, 1000, 0.55, '#3d3550', 'morcego') + pelucia(190, 1000, 0.55, '#fbf5e8', 'fantasma') + pelucia(270, 1000, 0.5, '#c9b3f0', 'coelho');
    s += P('M340 1000 L326 990 L336 920 L344 920 L354 990 Z', '#2b2238', { sw: 4 }) + P('M336 920 L330 880 Q340 850 350 880 L344 920 Z', '#9a7bd0', { sw: 3 }) + C(340, 870 + 30 * Math.sin(t * 0.9), 7, '#ff9ac0', { sw: 0, stroke: 'none' }) + C(339, 900 - 20 * Math.sin(t * 0.7), 5, '#ff9ac0', { sw: 0, stroke: 'none' });
    if (noite) luz += C(340, 890, 70, '#ff9ac0', { stroke: 'none', op: 0.22 });
    s += sombra(220, 1448, 220);
    // cama com coberta de luas e travesseiro de gatinho
    s += cama(20, 1440, 400, { cabeceira: '#2b2238', coberta: '#5b3a8c', estampa: 'lua', corEstampa: '#f2c94c', travesseiro: '#c9b3f0', orelhasTrav: true, alta: 280 });
    s += gatinho(300, 1290, 0.9, t, true) + almofada(250, 1236, 90, 70, '#e46f82', 'coracao');
    // pantufas de gatinho
    for (const x of [70, 150]) s += E(x, 1560, 34, 18, '#2b2238') + P(`M${x - 22} 1550 l4 -16 l10 10 M${x + 2} 1546 l6 -14 l8 14`, '#2b2238', { sw: 3 }) + C(x - 10, 1556, 3, '#f2c94c', SEM) + C(x + 6, 1556, 3, '#f2c94c', SEM);
    // escrivaninha gamer
    s += sombra(765, 1466, 300, 0.2) + mesa(470, 1460, 590, '#2b2238', 280);
    for (let i = 0; i < 10; i++) { const c = `hsl(${Math.round((270 + 40 * Math.sin(t + i * 0.6)) % 360)},80%,70%)`; s += R(480 + i * 57, 1206, 50, 7, c, { sw: 0, stroke: 'none', rx: 3 }); if (noite) luz += E(505 + i * 57, 1216, 40, 20, c, { stroke: 'none', op: 0.3 }); }
    const cor1 = ['#4fa3ff', '#9a7bd0', '#e46f82'][Math.floor(t * 0.7) % 3];
    s += monitor(500, 1010, 240, 150, cor1, P('M570 1120 l30 -44 l30 44 Z', '#fbf5e8', { sw: 3 }) + C(660, 1060, 14, '#f2c94c', { sw: 3 })) + monitor(760, 1030, 210, 130, '#7fae5a', gatinho(830, 1130, 0.55, t, false));
    s += E(640, 1176, 150, 12, '#5b3a8c', { sw: 3 }) + motivo('lua', 560, 1176, 0.6, '#f2c94c') + R(520, 1150, 200, 24, '#1c1826', { rx: 6 }) + E(780, 1160, 24, 12, '#1c1826');
    for (let i = 0; i < 8; i++) s += R(530 + i * 23, 1155, 18, 12, i === 3 ? '#f2a0b8' : '#3d3550', { sw: 0, stroke: 'none', rx: 3 });
    // chá de bubble de taro e cactinho
    s += P('M930 1180 L966 1180 L960 1110 L936 1110 Z', '#c9b3f0', { sw: 4 }) + R(930, 1100, 36, 12, '#fbf5e8', { rx: 4, sw: 3 }) + P('M954 1100 L962 1060', null, { stroke: '#e46f82', sw: 6 }) + C(942, 1168, 5, '#2b2238', SEM) + C(954, 1162, 5, '#2b2238', SEM) + R(886, 1150, 30, 30, '#e46f82', { rx: 6, sw: 3 }) + R(892, 1110, 18, 44, '#7fae5a', { rx: 9, sw: 3 }) + C(901, 1106, 5, '#ff9ac0', { sw: 2 });
    { const g = gabinete(966, 1460, 90, 200, '#2b2238', '#3d2a5c', (k) => `hsl(${Math.round(280 + 30 * Math.sin(t * 2 + k))},80%,70%)`, t, noite); s += g.s + P('M972 1262 L980 1236 L996 1260 Z M1050 1262 L1042 1236 L1026 1260 Z', '#2b2238', { sw: 4 }); luz += g.luz; }
    // fone de gatinho no suporte
    s += R(1000, 1080, 12, 100, '#1c1826', SEM) + P('M970 1090 Q1006 1030 1042 1090', null, { stroke: '#9a7bd0', sw: 12 }) + R(958, 1080, 26, 40, '#9a7bd0', { rx: 10 }) + R(1028, 1080, 26, 40, '#9a7bd0', { rx: 10 }) + P('M966 1066 l-6 -26 l20 14 Z M1046 1066 l6 -26 l-20 14 Z', '#f2a0b8', { sw: 3 });
    // cadeira gamer com orelhinhas
    s += sombra(715, 1566, 90) + R(640, 1260, 150, 220, '#7a3a9a', { rx: 40 }) + P('M650 1270 L660 1220 L690 1262 Z M780 1270 L770 1220 L740 1262 Z', '#7a3a9a') + R(610, 1420, 210, 50, '#5b3a8c', { rx: 20 }) + R(705, 1470, 20, 80, '#2b2238', SEM) + P('M640 1560 L790 1560', null, { stroke: '#2b2238', sw: 14 }) + motivo('lua', 715, 1330, 1.4, '#f2c94c');
    // tapete de gatinho
    s += E(540, 1720, 260, 70, '#2b2238') + P('M330 1690 L350 1630 L400 1676 Z M750 1690 L730 1630 L680 1676 Z', '#2b2238') + C(470, 1712, 12, '#f2c94c', SEM) + C(610, 1712, 12, '#f2c94c', SEM) + P('M520 1736 q20 14 40 0', null, { stroke: '#f2a0b8', sw: 5 });
    if (LARGO) {
      s += estante(-700, 700, 330, 760, 31) + R(-330, 1300, 260, 160, '#1c1826', { rx: 10 }) + monitor(-320, 1060, 240, 150, '#2a5a9a', TXT(-200, 1150, 'PLAY', 40, '#fbf5e8')) + R(-280, 1330, 70, 20, '#fbf5e8', { rx: 8, sw: 3 }) + E(-160, 1660, 130, 80, '#e46f82');
      // arranhador com gato dormindo e guarda-roupa com adesivos
      s += R(1120, 1100, 30, 360, '#c8955a', { sw: 5 }) + R(1080, 1420, 200, 40, '#9a7bd0', { rx: 12 }) + R(1060, 1080, 160, 40, '#9a7bd0', { rx: 14 }) + gatinho(1120, 1085, 0.8, t + 1, true) + R(1300, 720, 380, 740, '#5b3a8c', { rx: 10 }) + P('M1490 730 L1490 1450', null, { sw: 5 });
      for (const [x, y, m, c] of [[1380, 860, 'estrela', '#f2c94c'], [1590, 900, 'coracao', '#e46f82'], [1400, 1100, 'lua', '#c9b3f0'], [1600, 1180, 'caveira', '#fbf5e8']]) s += motivo(m, x, y, 1.6, c);
    }
    luz += C(640, 1090, 200, cor1, { stroke: 'none', op: noite ? 0.16 : 0.06 });
    return { fundo: s, luzes: luz, interior: true };
  },

  quarto_penelope({ hora, t, noite }) {
    let s = papel('#f9dfe6', 1460, 'coracao', '#f2c4d0', 120, { y: 1160, cor: '#fbf5e8', friso: '#f2a0b8' }) + teto('#fdf1f4', 290);
    let luz = '';
    // guirlanda de flores no alto e lustre de tecido
    s += P(`M${X0} 330 Q${X0 + XW / 4} 400 ${X0 + XW / 2} 330 Q${X0 + XW * 3 / 4} 400 ${XF()} 330`, null, { stroke: '#7fae5a', sw: 6 });
    for (let x = X0 + 40; x < XF(); x += 70) { const u = ((x - X0) % (XW / 2)) / (XW / 2), y = 330 + 4 * 70 * u * (1 - u) * 0.5; s += motivo('flor', x, y + 6, 0.9, ['#e46f82', '#fbf5e8', '#f2c94c'][Math.round(x / 70) % 3]); }
    const pd = pendente(330, 360, '#f8c8d4', noite); s += pd.s + P('M260 430 Q275 446 290 430 Q305 446 320 430 Q335 446 350 430 Q365 446 380 430 Q395 446 400 430', null, { stroke: '#e46f82', sw: 4 }); luz += pd.luz;
    s += janelaInterna(640, 470, 300, 380, hora, t, 'rjan') + cortinas(640, 470, 300, 380, '#fbf5e8', t, '#e46f82');
    const cdr = cordao(620, 960, 450, 18, t, noite, ['#ffe08a', '#ff9ac0']); s += cdr.s; luz += cdr.luz;
    // prateleira com livros, globo de neve e porta-retrato
    s += prateleira(600, 1030, 400, '#fbf5e8') + livros(616, 1030, 7, 21, 66) + C(830, 996, 30, '#dff0f6', { sw: 4 }) + R(806, 1018, 48, 14, '#e46f82', { rx: 4, sw: 3 }) + motivo('coracao', 830, 998, 0.6, '#e46f82') + quadro(890, 966, 60, 56, '#f9dfe6', motivo('coracao', 920, 994, 0.7, '#e46f82'), '#e8b62e', 4);
    s += vaso(700, 880, 0.45, '#7fae5a', '#e46f82') + vaso(880, 880, 0.45, '#e46f82', '#f2c4d0');
    // varal de fotos (polaroids)
    s += P('M90 520 Q330 580 570 520', null, { sw: 4 });
    for (const [x, ang, c] of [[160, -6, '#9ec3e0'], [260, 4, '#f2c94c'], [360, -3, '#7fae5a'], [460, 6, '#e46f82']]) s += quadro(x - 40, 540, 80, 90, c, C(x, 575, 14, '#fbf5e8', SEM), '#fbf5e8', ang);
    // pôster do jogo de fazendinha (mais de 999 h jogadas)
    s += quadro(60, 690, 150, 190, '#bfe9c0', R(66, 800, 138, 74, '#a8d878', { sw: 0, stroke: 'none' }) + R(96, 770, 50, 40, '#f2a0b8', { sw: 3 }) + P('M90 772 L121 744 L152 772 Z', '#e46f82', { sw: 3 }) + P('M170 810 q0 -24 -12 -30 M170 810 q0 -24 12 -30', null, { stroke: '#4f8a3a', sw: 4 }) + TXT(135, 722, 'FAZENDINHA', 18, '#e46f82') + TXT(135, 864, '♥ 999 h', 18, '#fbf5e8'), '#fbf5e8', -3);
    // headset de orelhinha de coelho pendurado
    s += C(580, 906, 5, '#8a5530', SEM) + P('M548 960 Q580 900 612 960', null, { stroke: '#f2a0b8', sw: 10 }) + R(536, 950, 24, 38, '#f2a0b8', { rx: 10, sw: 4 }) + R(600, 950, 24, 38, '#f2a0b8', { rx: 10, sw: 4 }) + E(566, 900, 8, 22, '#fbf5e8', { sw: 3, tf: 'rotate(-15 566 900)' }) + E(594, 900, 8, 22, '#fbf5e8', { sw: 3, tf: 'rotate(15 594 900)' });
    // espelho de coração e estante de crônicas
    s += motivo('coracao', 330, 760, 5.5, '#e8b62e') + motivo('coracao', 330, 760, 4.6, '#dff0f6');
    // cama com dossel
    s += sombra(230, 1448, 230) + cama(20, 1440, 420, { cabeceira: '#fbf5e8', coberta: '#f8c8d4', estampa: 'coracao', corEstampa: '#e46f82', travesseiro: '#e46f82', dossel: '#f4b8ca', alta: 280 });
    s += almofada(150, 1230, 90, 70, '#fbf5e8', 'flor') + almofada(240, 1240, 80, 64, '#f2c94c', 'coracao') + P('M30 1330 Q230 1300 430 1330 L430 1350 Q230 1320 30 1350 Z', '#fbf5e8', { sw: 4 });
    s += `<g transform="rotate(-8 140 1300)">` + R(80, 1276, 120, 56, '#f2a0b8', { rx: 22 }) + R(114, 1284, 52, 40, '#bfe9c0', { rx: 4, sw: 3 }) + motivo('coracao', 140, 1304, 0.5, '#e46f82') + C(96, 1304, 7, '#fbf5e8', { sw: 2 }) + C(184, 1298, 5, '#fbf5e8', { sw: 2 }) + C(178, 1312, 5, '#fbf5e8', { sw: 2 }) + '</g>';
    // ursinho de pelúcia
    s += E(340, 1302, 42, 36, '#c98a4a') + E(340, 1310, 22, 18, '#f3d9b1', { sw: 3 }) + E(302, 1296, 13, 20, '#c98a4a', { tf: 'rotate(25 302 1296)' }) + E(378, 1296, 13, 20, '#c98a4a', { tf: 'rotate(-25 378 1296)' });
    s += C(306, 1218, 17, '#c98a4a') + C(306, 1218, 8, '#f3d9b1', { sw: 0, stroke: 'none' }) + C(374, 1218, 17, '#c98a4a') + C(374, 1218, 8, '#f3d9b1', { sw: 0, stroke: 'none' }) + C(340, 1250, 40, '#c98a4a');
    s += E(340, 1264, 18, 13, '#f3d9b1', { sw: 3 }) + E(340, 1258, 7, 5, CONTORNO, SEM) + P('M340 1263 L340 1270 M333 1272 Q340 1277 347 1272', null, { sw: 2.5 }) + C(325, 1244, 4.5, CONTORNO, SEM) + C(355, 1244, 4.5, CONTORNO, SEM) + C(318, 1256, 6, '#f2a0b8', { stroke: 'none', op: 0.7 }) + C(362, 1256, 6, '#f2a0b8', { stroke: 'none', op: 0.7 });
    s += P('M322 1286 L340 1294 L358 1286 L358 1302 L340 1294 L322 1302 Z', '#e46f82', { sw: 3 });
    // setup gamer pastel: monitor rosa com o jogo de fazendinha, teclado de bolinhas, gabinete branco
    s += sombra(790, 1466, 240, 0.18) + mesa(560, 1460, 460, '#fbf5e8', 250) + R(560, 1210, 460, 26, '#f2c4d0');
    const faz = R(662, 1080, 216, 70, '#a8d878', { sw: 0, stroke: 'none' }) + R(700, 1040, 44, 36, '#f2a0b8', { sw: 3 }) + P('M694 1042 L722 1016 L750 1042 Z', '#e46f82', { sw: 3 }) + [0, 1, 2].map((i) => P(`M${790 + i * 26} 1110 q0 -20 -8 -26 M${790 + i * 26} 1110 q0 -20 8 -26`, null, { stroke: '#4f8a3a', sw: 3 })).join('') + motivo('coracao', 850, 1040, 0.6, '#e46f82') + TXT(690, 1140, 'Dia 312', 14, '#4f6b34') + C(f1(700 + 60 * ((t * 0.3) % 1)), 1096, 9, '#fbf5e8', { sw: 2 });
    s += monitor(650, 1012, 240, 150, '#bfe9f6', faz, '#f8c8d4');
    s += teclado(664, 1182, 200, '#fbf5e8', (i) => ['#f8c8d4', '#bfe9f6', '#fbe8a0', '#c9f0c0'][i % 4]) + E(900, 1196, 16, 11, '#f8c8d4') + E(893, 1182, 4, 9, '#f8c8d4', { sw: 2 }) + E(907, 1182, 4, 9, '#f8c8d4', { sw: 2 });
    s += P('M940 1210 L930 1140 L990 1140 L980 1210 Z', '#bfe3ea', { sw: 4 });
    for (const [x, y] of [[940, 1120], [962, 1104], [984, 1122]]) s += motivo('flor', x, y, 1.1, '#e8495f');
    const ab = abajur(600, 1210, '#f2a0b8', noite); s += ab.s; luz += ab.luz;
    { const g = gabinete(590, 1460, 96, 196, '#fbf5e8', '#f9dfe6', (k) => `hsl(${Math.round(330 + 20 * Math.sin(t * 2 + k))},80%,78%)`, t, noite); s += g.s; luz += g.luz; }
    s += cadeiraGamer(820, 1590, '#f2a0b8', '#fbf5e8', motivo('coracao', 820, 1290, 1.4, '#e46f82'));
    if (noite) luz += C(770, 1090, 200, '#bfe9f6', { stroke: 'none', op: 0.14 });
    s += chaoTabuas(1460, '#e2b894') + ambiente(1460) + facho(640, 470, 300, 380, hora);
    // criado-mudo com chá e livrinhos, pantufas de coelho e cesto de roupa
    s += criado(446, 1460, 104, 150, '#fbf5e8') + caneca(474, 1306, '#f2a0b8', true, t) + R(500, 1290, 44, 16, '#9ec3e0', { sw: 3, rx: 3 }) + R(504, 1274, 38, 16, '#e46f82', { sw: 3, rx: 3 });
    for (const x of [380, 440]) s += E(x, 1590, 32, 16, '#fbf5e8') + E(x - 8, 1560, 7, 20, '#fbf5e8', { sw: 3 }) + E(x + 8, 1560, 7, 20, '#fbf5e8', { sw: 3 }) + E(x - 8, 1562, 3, 12, '#f2a0b8', SEM) + E(x + 8, 1562, 3, 12, '#f2a0b8', SEM) + C(x, 1586, 4, '#e46f82', SEM);
    s += sombra(980, 1546, 70) + P('M920 1440 L1040 1440 L1028 1546 L932 1546 Z', '#e8c9a0') + P('M920 1460 L1040 1460 M924 1490 L1036 1490 M928 1520 L1032 1520', null, { stroke: '#c8a070', sw: 4 }) + P('M916 1440 Q950 1400 990 1430 Q1020 1400 1046 1440 Z', '#f2a0b8');
    s += tapeteRet(300, 1660, 480, 110, '#fbe3ea', '#f2a0b8', '#fbf5e8') + motivo('coracao', 540, 1716, 2, '#f2a0b8');
    if (LARGO) {
      // penteadeira com espelho de lâmpadas, estante e poltrona
      s += mesa(-700, 1460, 360, '#fbf5e8', 240) + R(-620, 860, 200, 300, '#dff0f6', { rx: 100 }) + R(-630, 850, 220, 320, null, { stroke: '#e8b62e', sw: 12, rx: 110 });
      for (let i = 0; i < 7; i++) { const a = Math.PI * (0.1 + i * 0.8 / 6), x = -520 - 125 * Math.cos(a), y = 1010 - 165 * Math.sin(a); s += C(x, y, 12, noite ? '#ffe9a0' : '#fbf5e8', { sw: 3 }); if (noite) luz += C(x, y, 30, '#ffe08a', { stroke: 'none', op: 0.3 }); }
      s += `<g transform="translate(-1180 10)">` + R(660, 1150, 120, 34, '#9ec3e0', { rx: 10 }) + P('M650 1210 L790 1210 L776 1170 L664 1170 Z', '#9ec3e0') + R(676, 1110, 88, 54, '#fbf5e8', { sw: 3 }) + P('M686 1126 l60 0 M686 1138 l48 0', null, { stroke: '#7a7a88', sw: 2.5 }) + TXT(720, 1122, 'Cap. 1', 12, '#e46f82') + R(654, 1146, 132, 10, '#5a6070', { rx: 5, sw: 3 }) + [0, 1, 2, 3, 4, 5].map((i) => C(676 + i * 18, 1194, 6, '#fbf5e8', { sw: 2 })).join('') + P('M790 1206 Q830 1120 870 1100 Q840 1150 800 1208 Z', '#fbf5e8', { sw: 3 }) + '</g>';
      s += R(-660, 1190, 30, 30, '#e46f82', { rx: 6, sw: 3 }) + estante(-300, 760, 300, 700, 41);
      s += R(1120, 1250, 240, 210, '#e46f82', { rx: 60 }) + R(1100, 1360, 280, 100, '#f2a0b8', { rx: 30 }) + P('M1160 1260 L1300 1420 L1250 1440 L1130 1290 Z', '#fbf5e8') + vaso(1460, 1460, 1, '#e46f82', '#fbf5e8') + R(1540, 700, 260, 300, '#fbf5e8', { rx: 10 }) + TXT(1670, 790, 'Crônicas', 40, '#e46f82') + livros(1560, 960, 9, 44, 110);
    }
    return { fundo: s, luzes: luz, interior: true };
  },

  quarto_kenji({ hora, t, noite }) {
    const rgb = (k, l = 60) => `hsl(${Math.round((t * 70 + k * 45) % 360)},85%,${l}%)`;
    let s = papel('#3f7c80', 1460, 'bolinha', '#478a8e', 80) + teto('#d9e6e2', 290);
    let luz = '';
    // ventilador de teto girando, com uma camiseta pendurada na pá
    {
      const cx = 540, cy = 350, a0 = t * 4.2;
      s += P(`M${cx} 290 L${cx} ${cy}`, null, { sw: 9 });
      const pas = [0, 1, 2, 3].map((i) => { const a = a0 + i * Math.PI / 2, c = Math.cos(a), sn = Math.sin(a); const p = (r, w) => `${f1(cx + c * r - sn * w)} ${f1(cy + (sn * r + c * w) * 0.22)}`; return { sn, d: `M${p(30, -16)} L${p(190, -34)} Q${p(215, 0)} ${p(190, 34)} L${p(30, 16)} Z`, tip: [cx + c * 190, cy + sn * 190 * 0.22] }; });
      for (const pa of pas.filter((q) => q.sn <= 0)) s += P(pa.d, '#c8955a', { sw: 4 });
      s += E(cx, cy, 34, 18, '#8a8a98');
      for (const pa of pas.filter((q) => q.sn > 0)) s += P(pa.d, '#c8955a', { sw: 4 });
      const [tx, ty] = pas[0].tip;
      s += P(`M${f1(tx - 30)} ${f1(ty)} L${f1(tx + 30)} ${f1(ty)} L${f1(tx + 46)} ${f1(ty + 20)} L${f1(tx + 34)} ${f1(ty + 32)} L${f1(tx + 26)} ${f1(ty + 24)} L${f1(tx + 26)} ${f1(ty + 74)} L${f1(tx - 26)} ${f1(ty + 74)} L${f1(tx - 26)} ${f1(ty + 24)} L${f1(tx - 34)} ${f1(ty + 32)} L${f1(tx - 46)} ${f1(ty + 20)} Z`, '#f2c94c', { sw: 4 }) + TXT(f1(tx), f1(ty + 58), '42', 22, '#d63a3a');
    }
    // neon torto "PLAYER 1" que pisca
    const aceso = Math.sin(t * 23) > -0.6 || !noite;
    s += `<g transform="rotate(-3 540 430)">` + R(350, 392, 380, 82, '#1c1826', { rx: 16 }) + TXT(540, 452, 'PLAYER 1', 50, noite && aceso ? '#ff7ab8' : '#b06a8a') + '</g>';
    if (noite && aceso) luz += `<g transform="rotate(-3 540 430)">` + E(540, 434, 230, 70, '#ff7ab8', { stroke: 'none', op: 0.22 }) + TXT(540, 452, 'PLAYER 1', 50, '#ffd0e6') + '</g>';
    // janela com persiana quebrada
    s += janelaInterna(80, 500, 240, 320, hora, t, 'kjan3');
    for (let y = 520; y < 640; y += 20) s += R(76, y, 248, 14, '#e8e0cc', { sw: 3, rx: 4 });
    s += R(76, 640, 140, 14, '#e8e0cc', { sw: 3, rx: 4, tf: 'rotate(28 76 647)' }) + P('M300 500 L300 700', null, { stroke: '#c9c0b0', sw: 3 }) + C(300, 704, 8, '#e8e0cc', { sw: 3 });
    // pôster de alien pixelado (colado com fita, torto)
    s += quadro(110, 840, 170, 180, '#1c2a4a', [[0, 0, 1, 0, 0, 0, 1, 0], [0, 0, 0, 1, 1, 1, 0, 0], [0, 1, 1, 1, 1, 1, 1, 0], [1, 1, 0, 1, 1, 0, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1], [0, 1, 0, 0, 0, 0, 1, 0], [1, 0, 0, 0, 0, 0, 0, 1]].map((l, j) => l.map((v, i) => v ? R(131 + i * 16, 866 + j * 16, 16, 16, '#7fe07a', SEM) : '').join('')).join('') + TXT(195, 1002, 'NÃO SOMOS', 18, '#fbf5e8'), '#fbf5e8', 6) + fita(118, 838, -30) + fita(276, 1018, -30);
    // quadro branco do plano infalível
    s += R(370, 540, 400, 270, '#fbffff', { rx: 8 }) + R(362, 532, 416, 286, null, { stroke: '#9aa6b5', sw: 10, rx: 10 }) + R(470, 810, 200, 14, '#9aa6b5', { rx: 6, sw: 3 });
    s += TXT(570, 586, 'PLANO INFALÍVEL Nº 47', 26, '#233d8c');
    s += C(430, 660, 16, null, { stroke: '#2a2a2a', sw: 4 }) + P('M430 676 L430 720 M410 694 L450 694 M430 720 L414 750 M430 720 L446 750', null, { stroke: '#2a2a2a', sw: 4 });
    s += P('M470 680 Q520 640 560 670 M552 660 L562 672 L548 678', null, { stroke: '#e8495f', sw: 4 }) + R(570, 640, 80, 54, null, { stroke: '#2a2a2a', sw: 4, rx: 6 }) + TXT(610, 674, 'PC', 22, '#2a2a2a');
    s += P('M660 668 Q700 640 720 690 M712 680 L722 692 L728 678', null, { stroke: '#e8495f', sw: 4 }) + TXT(712, 730, '???', 30, '#e8495f') + TXT(560, 780, 'E = mc² + pizza', 24, '#4f6b34') + P('M400 770 Q440 790 470 770', null, { stroke: '#e8495f', sw: 3 });
    s += C(388, 552, 9, '#e8495f', { sw: 3 }) + C(752, 552, 9, '#3a9ad9', { sw: 3 });
    // pôster de robô gigante
    s += quadro(810, 470, 200, 260, '#f2a13a', R(868, 560, 84, 90, '#9aa6b5', { sw: 4 }) + R(884, 520, 52, 40, '#d63a3a', { sw: 4 }) + R(894, 532, 32, 12, '#7fe0ff', { sw: 2 }) + R(840, 566, 26, 70, '#9aa6b5', { sw: 4 }) + R(954, 566, 26, 70, '#9aa6b5', { sw: 4 }) + R(874, 650, 30, 60, '#5a6070', { sw: 4 }) + R(916, 650, 30, 60, '#5a6070', { sw: 4 }) + motivo('raio', 910, 600, 1, '#f2c94c'), '#fbf5e8', -5) + fita(812, 470, 25) + fita(1006, 730, 25);
    // prateleira nerd: mangás, dado d20, cubo mágico, robozinho e troféu
    s += prateleira(780, 850, 280, '#5a3420');
    s += livros(796, 850, 6, 47, 64);
    s += P('M940 850 L924 822 L940 796 L966 796 L982 822 L966 850 Z', '#9a7bd0', { sw: 4 }) + P('M940 850 L953 806 L966 850 Z', null, { stroke: '#6a4ba0', sw: 3 }) + TXT(953, 840, '20', 14, '#fbf5e8');
    s += R(992, 808, 40, 40, '#2a2a2a', { sw: 3, rx: 4 }) + [['#e8495f', '#f2c94c', '#3a9ad9'], ['#7fae5a', '#fbf5e8', '#f2a13a'], ['#3a9ad9', '#e8495f', '#7fae5a']].map((l, j) => l.map((c, i) => R(995 + i * 12.3, 811 + j * 12.3, 10.5, 10.5, c, { sw: 0, stroke: 'none', rx: 2 })).join('')).join('');
    s += `<g transform="translate(-730 104)">` + prateleira(780, 1000, 280, '#5a3420') + '</g>';
    s += `<g transform="translate(-730 104)">`;
    s += P('M820 1000 L812 956 Q840 920 868 956 L860 1000 Z', '#e8b62e') + P('M812 960 Q790 960 800 980 M868 960 Q890 960 880 980', null, { stroke: '#e8b62e', sw: 6 }) + R(818, 990, 44, 10, '#8a5530', { sw: 3 }) + controle(840, 950, '#d63a3a', 0).replace(/scale\([^)]*\)/, '').replace('<g transform="rotate(0 840 950)">', '<g transform="translate(840 950) scale(0.4) translate(-840 -950)">');
    s += TXT(840, 1034, '1º LUGAR*', 20, '#f2c94c') + TXT(840, 1052, '*categoria júnior', 11, '#fbf5e8');
    s += R(930, 944, 46, 40, '#9aa6b5', { rx: 6, sw: 4 }) + R(936, 984, 34, 16, '#9aa6b5', { sw: 3 }) + C(944, 962, 5, '#7fe0ff', SEM) + C(962, 962, 5, '#7fe0ff', SEM) + P('M953 944 L953 926', null, { sw: 3 }) + C(953, 922, 5, '#e8495f', { sw: 2 });
    s += R(1000, 940, 50, 60, '#e8eef4', { sw: 4, rx: 4 }) + R(1004, 950, 42, 24, '#d63a3a', { stroke: 'none', sw: 0 }) + TXT(1025, 968, 'KIT', 16, '#fbf5e8');
    s += '</g>';
    s += chaoTabuas(1460, '#a8784a') + ambiente(1460) + facho(80, 500, 240, 320, hora);
    // cama desarrumada: coberta de pixels, notebook aberto e meia pendurada
    s += sombra(230, 1446, 230) + cama(20, 1440, 420, { cabeceira: '#d63a3a', coberta: '#3a5a8a', travesseiro: '#fbf5e8', bagunca: true, alta: 230 });
    { const r = rng(5); for (let i = 0; i < 14; i++) s += R(60 + r() * 330, 1340 + r() * 80, 20, 20, ['#f2c94c', '#7fe07a', '#e8495f', '#7fd3f7'][i % 4], { sw: 0, stroke: 'none', op: 0.9 }); }
    s += P('M200 1316 L330 1316 L348 1300 L222 1300 Z', '#5a6070', { sw: 4 }) + P('M222 1300 L236 1220 L352 1220 L348 1300 Z', '#5a6070', { sw: 4 }) + P('M240 1230 L340 1230 L336 1292 L232 1292 Z', '#1d3a2a', { sw: 3 }) + P('M246 1246 l40 0 M246 1262 l70 0 M246 1278 l30 0', null, { stroke: '#7fe07a', sw: 4 });
    s += P('M424 1340 L430 1420 Q432 1440 452 1436', null, { stroke: '#fbf5e8', sw: 16 }) + P('M424 1350 l12 0', null, { stroke: '#e8495f', sw: 6 });
    s += R(80, 1440, 260, 30, '#e8c67a', { sw: 4, rx: 4 }) + TXT(210, 1462, 'PIZZA', 18, '#a8302c');
    // escrivaninha: 2 monitores, teclado RGB com tecla faltando, latas, miojo e post-its
    s += sombra(790, 1466, 300, 0.2) + mesa(520, 1460, 540, '#3a3a44', 250);
    for (let i = 0; i < 9; i++) { const x = 530 + i * 58; s += R(x, 1238, 52, 8, i === 5 ? '#3a3a44' : rgb(i), { sw: 0, stroke: 'none', rx: 3 }); if (noite && i !== 5) luz += R(x, 1238, 52, 8, rgb(i), { stroke: 'none', rx: 3 }) + E(x + 26, 1250, 44, 22, rgb(i), { stroke: 'none', op: 0.25 }); }
    const jx = (t * 40) % 200;
    const jogo = R(574, 1110, 242, 38, '#4f8a3a', { sw: 0, stroke: 'none' }) + R(574, 1102, 242, 10, '#7fae5a', { sw: 0, stroke: 'none' }) + R(660, 1060, 40, 20, '#c8955a', { sw: 2 }) + C(620, 1050, 7, '#f2c94c', { sw: 2 }) + C(720, 1040, 7, '#f2c94c', { sw: 2 }) + R(f1(590 + jx * 0.9), 1076, 18, 26, '#d63a3a', { sw: 2 }) + TXT(780, 1036, 'x99', 16, '#fbf5e8');
    s += monitor(560, 1002, 270, 160, '#7fd3f7', jogo);
    const cod = [60, 90, 40, 70, 100, 50, 80, 30, 66].map((w, i) => R(864 + (i % 3 === 1 ? 14 : 0), 968 + i * 19, w * 0.9, 7, i % 4 === 3 ? '#f2c94c' : '#7fe07a', { sw: 0, stroke: 'none', rx: 3 })).join('');
    s += monitor(846, 942, 140, 220, '#10261a', cod);
    for (const [x, y, c, a] of [[552, 1000, '#f6e08a', -10], [812, 990, '#f2b6c0', 8], [548, 1080, '#bfe3ea', 5], [838, 1100, '#f6e08a', -6]]) s += R(x - 22, y - 22, 44, 44, c, { sw: 3, tf: `rotate(${a} ${x} ${y})` });
    s += TXT(552, 1004, '!!', 18, '#e8495f');
    s += R(590, 1184, 200, 22, '#2a2438', { rx: 6, sw: 4 });
    for (let i = 0; i < 9; i++) s += R(598 + i * 21, 1189, 16, 12, i === 6 ? '#0e0c14' : rgb(i, 70), { sw: 0, stroke: 'none', rx: 2 });
    s += E(820, 1198, 16, 10, '#2a2438') + R(800, 1204, 60, 4, rgb(3), { sw: 0, stroke: 'none' });
    s += miojo(548, 1210, 0.65);
    for (const [x, y] of [[1004, 1210], [1028, 1210], [1052, 1210], [1016, 1173], [1040, 1173], [1028, 1136]]) s += lata(x, y, (x + y) % 3 ? '#7fe07a' : '#d63a3a', 0.72);
    // gabinete com lateral de vidro e ventoinhas RGB girando, e um ninho de cabos
    s += sombra(600, 1462, 80) + R(536, 1240, 130, 220, '#1c1826', { rx: 10 }) + R(548, 1254, 86, 192, '#2a2438', { rx: 6, sw: 3 });
    for (const y of [1300, 1394]) { s += C(591, y, 34, '#1c1826', { stroke: rgb(y), sw: 5 }); for (let k = 0; k < 4; k++) s += P(`M591 ${y} L${f1(591 + 28 * Math.cos(t * 9 + k * 1.57))} ${f1(y + 28 * Math.sin(t * 9 + k * 1.57))}`, null, { stroke: '#5a5a66', sw: 7 }); if (noite) luz += C(591, y, 50, rgb(y), { stroke: 'none', op: 0.25 }); }
    s += P('M640 1450 Q700 1540 800 1500 Q900 1470 880 1540 Q860 1600 980 1580 Q1040 1570 1060 1520', null, { stroke: '#1c1826', sw: 8 }) + P('M620 1452 Q660 1560 760 1530 Q840 1510 900 1560', null, { stroke: '#e8495f', sw: 6 }) + P('M650 1456 Q760 1470 820 1520 Q860 1550 940 1530', null, { stroke: '#3a9ad9', sw: 6 });
    // cadeira gamer com moletom jogado
    s += sombra(960, 1566, 90) + R(890, 1170, 150, 270, '#d63a3a', { rx: 34 }) + R(912, 1200, 106, 180, '#1c1826', { rx: 22, sw: 0, stroke: 'none' }) + R(870, 1400, 190, 50, '#1c1826', { rx: 18 }) + R(955, 1450, 20, 70, '#1c1826', SEM) + P('M890 1530 L1040 1530', null, { stroke: '#1c1826', sw: 14 }) + C(890, 1540, 10, '#1c1826', SEM) + C(1040, 1540, 10, '#1c1826', SEM);
    s += P('M884 1222 Q868 1300 888 1366 L912 1360 Q900 1296 908 1228 Z M1046 1222 Q1062 1300 1042 1366 L1018 1360 Q1030 1296 1022 1228 Z', '#4f7a3a', { sw: 4 }) + P('M880 1196 Q965 1160 1050 1196 L1052 1240 Q965 1220 878 1240 Z', '#4f7a3a', { sw: 4 }) + P('M922 1194 Q965 1130 1008 1194 Q965 1212 922 1194 Z', '#3f6a2a', { sw: 4 }) + P('M944 1236 L940 1270 M986 1236 L990 1270', null, { stroke: '#fbf5e8', sw: 4 });
    // chão: controle largado, mangá aberto, pilha de roupa
    s += controle(150, 1700, '#2a2a2a', -20) + P('M930 1720 L990 1700 L1050 1720 L1050 1680 L990 1660 L930 1680 Z', '#fbf5e8', { sw: 4 }) + P('M990 1662 L990 1702', null, { sw: 3 }) + P('M944 1684 l36 -8 M944 1696 l36 -8 M1000 1678 l36 8', null, { stroke: '#9aa6b5', sw: 3 });
    s += P('M20 1820 Q40 1760 110 1770 Q150 1740 200 1780 Q240 1800 230 1840 Q120 1860 20 1820 Z', '#d63a3a') + P('M60 1790 Q120 1770 170 1800', null, { stroke: '#4f7a3a', sw: 12 }) + P('M100 1830 Q150 1810 210 1826', null, { stroke: '#3a5a8a', sw: 12 });
    if (noite) luz += C(695, 1080, 230, '#7fd3f7', { stroke: 'none', op: 0.12 }) + C(916, 1050, 150, '#7fe07a', { stroke: 'none', op: 0.1 }) + P('M240 1230 L340 1230 L336 1292 L232 1292 Z', '#2f6a4a', { stroke: 'none', op: 0.6 }) + C(290, 1260, 90, '#7fe07a', { stroke: 'none', op: 0.12 });
    if (LARGO) {
      // estante lotada, impressora 3D imprimindo e pôster espacial
      s += sombra(-570, 1466, 170) + estante(-720, 700, 300, 760, 77) + R(-700, 640, 120, 60, '#e8eef4', { sw: 4 }) + R(-570, 650, 110, 50, '#f2a13a', { sw: 4 }) + TXT(-640, 678, 'MECHA', 16, '#d63a3a');
      s += quadro(-380, 460, 220, 300, '#1c2a4a', C(-300, 540, 6, '#fff6d6', SEM) + C(-200, 520, 4, '#fff6d6', SEM) + C(-240, 640, 30, '#f2a13a', { sw: 4 }) + P('M-320 720 L-290 620 L-260 720 Z', '#e8eef4', { sw: 4 }) + P('M-304 720 L-290 750 L-276 720 Z', '#f2a13a', { sw: 3 }) + TXT(-270, 500, 'ESPAÇO', 26, '#fbf5e8'), '#fbf5e8', 4);
      s += sombra(-270, 1466, 110) + R(-380, 1300, 220, 160, '#5a5a66', { rx: 8 }) + C(-350, 1466, 12, '#2a2a2a') + C(-190, 1466, 12, '#2a2a2a');
      const nx = -270 + 50 * Math.sin(t * 3);
      s += R(-380, 1080, 220, 220, null, { stroke: '#2a2a2a', sw: 10 }) + P(`M-380 1140 L-160 1140`, null, { stroke: '#2a2a2a', sw: 8 }) + R(f1(nx - 20), 1130, 40, 40, '#e8495f', { rx: 6, sw: 4 }) + P(`M${f1(nx)} 1170 L${f1(nx)} 1186`, null, { sw: 4 }) + R(-320, 1286, 100, 14, '#d8d8e0', { sw: 3 }) + R(-300, 1236, 60, 50, '#f2c94c', { sw: 4 }) + R(-290, 1222, 40, 16, '#f2c94c', { sw: 3 });
      if (noite) luz += C(f1(nx), 1170, 40, '#ff6a6a', { stroke: 'none', op: 0.4 });
      // bancada de inventor com robô caseiro, porta com placa e cesto transbordando
      s += sombra(1310, 1466, 200) + mesa(1120, 1460, 380, '#8a6a4a', 230);
      const pisca = Math.sin(t * 3) > 0.85;
      s += R(1180, 1100, 130, 130, '#9aa6b5', { rx: 12 }) + R(1210, 1040, 70, 60, '#9aa6b5', { rx: 10 }) + C(1245, 1068, 16, pisca ? '#2a2a2a' : '#7fe0ff', { sw: 3 }) + P('M1245 1040 L1245 1010', null, { sw: 4 }) + C(1245, 1006, 7, '#e8495f', { sw: 3 }) + R(1200, 1130, 90, 40, '#2a2a2a', { rx: 6, sw: 3 }) + C(1220, 1150, 6, '#7fe07a', SEM) + C(1245, 1150, 6, '#f2c94c', SEM) + C(1270, 1150, 6, '#e8495f', SEM) + P('M1310 1180 Q1360 1150 1380 1220 Q1400 1170 1440 1200', null, { stroke: '#e8495f', sw: 5 });
      s += R(1380, 1180, 80, 50, '#f2c94c', { rx: 8 }) + R(1392, 1190, 56, 20, '#3a5a3a', { sw: 3 }) + P('M1440 1150 L1480 1100', null, { stroke: '#5a5a66', sw: 10 });
      if (noite && !pisca) luz += C(1245, 1068, 50, '#7fe0ff', { stroke: 'none', op: 0.3 });
      s += R(1580, 700, 220, 760, '#a8683a') + R(1600, 730, 180, 300, '#b8784a', { sw: 4 }) + R(1600, 1060, 180, 370, '#b8784a', { sw: 4 }) + C(1610, 1100, 10, '#e8b62e', { sw: 3 });
      s += `<g transform="rotate(4 1690 860)">` + R(1610, 800, 160, 120, '#fbf5e8', { sw: 4 }) + TXT(1690, 846, 'NÃO ENTRE', 24, '#d63a3a') + TXT(1690, 880, '(só c/ pizza)', 17, '#5a3420') + TXT(1690, 906, 'BOSS LVL 99', 15, '#233d8c') + '</g>';
      s += P('M1760 1000 Q1800 1060 1780 1180 L1730 1180 Q1720 1080 1760 1000 Z', '#d63a3a', { sw: 4 });
      s += sombra(1530, 1466, 60) + P('M1480 1340 L1580 1340 L1570 1460 L1490 1460 Z', '#e8dcc8') + P('M1470 1340 Q1500 1290 1530 1320 Q1560 1280 1590 1330', '#3a5a8a') + P('M1500 1320 Q1520 1260 1560 1300', null, { stroke: '#fbf5e8', sw: 14 });
    }
    return { fundo: s, luzes: luz, interior: true };
  },

  quarto_augusto({ hora, t, noite }) {
    let s = papel('#dfe6ee', 1460, 'listra', '#d4dde7', 90, { y: 1240, cor: '#c9d3de' }) + teto('#f2f4f6', 290);
    let luz = '';
    const plf = pendente(540, 330, '#fbf5e8', noite); s += plf.s; luz += plf.luz;
    // quadro de metas do dia
    s += R(80, 340, 300, 110, '#2f4a3a', { rx: 6 }) + R(72, 332, 316, 126, null, { stroke: '#8a5530', sw: 10, rx: 8 }) + TXT(230, 374, 'META DO DIA', 24, '#fbf5e8') + TXT(230, 406, '200 questões ✓', 20, '#c9f59a') + TXT(230, 436, 'prêmio: 1h de jogo ★', 18, '#f2e24a');
    s += janelaInterna(780, 470, 240, 340, hora, t, 'ajan') + R(770, 440, 260, 30, '#8a96a8', { rx: 6 });
    // calendário com X até a PROVA
    s += R(80, 470, 300, 320, '#fbf5e8', { sw: 5 }) + R(80, 470, 300, 60, '#a8302c', { sw: 5 }) + TXT(230, 515, 'MAIO', 38, '#fbf5e8');
    for (let i = 0; i < 20; i++) { const x = 104 + (i % 5) * 56, y = 552 + Math.floor(i / 5) * 56; s += R(x, y, 44, 44, '#ffffff', { sw: 2.5 }); if (i < 16) s += P(`M${x + 8} ${y + 8} l28 28 M${x + 36} ${y + 8} l-28 28`, null, { stroke: '#7a3b2e', sw: 4 }); }
    s += C(104 + 3 * 56 + 22, 552 + 3 * 56 + 22, 34, null, { stroke: '#e8495f', sw: 6 }) + TXT(230, 830, 'PROVA!', 34, '#e8495f');
    // quadro de cortiça com post-its
    s += R(420, 470, 300, 230, '#c8955a', { rx: 6 }) + R(410, 460, 320, 250, null, { stroke: '#8a5530', sw: 10, rx: 8 });
    const r = rng(8);
    for (const [x, y, c] of [[450, 500, '#f6e08a'], [540, 490, '#f2b6c0'], [630, 510, '#bfe3ea'], [470, 600, '#c9f59a'], [580, 590, '#f6e08a'], [660, 610, '#f6e08a']]) s += R(x, y, 70, 70, c, { sw: 3, tf: `rotate(${f1((r() - 0.5) * 12)} ${x + 35} ${y + 35})` }) + P(`M${x + 12} ${y + 28} l40 0 M${x + 12} ${y + 44} l30 0`, null, { stroke: '#7a7a88', sw: 3 }) + C(x + 35, y + 6, 6, '#e8495f', { sw: 2 });
    s += P('M485 535 L600 525 L665 545 L505 635', null, { stroke: '#e8495f', sw: 3 });
    // relógio
    const ang = (t * 30) % 360;
    s += C(560, 790, 50, '#fbf5e8', { sw: 6 }) + P('M560 790 L560 756', null, { sw: 6, tf: `rotate(${f1(ang)} 560 790)` }) + P('M560 790 L584 790', null, { sw: 6 });
    // fichários coloridos e etiquetados
    s += prateleira(60, 950, 360, '#7a5a3a');
    [['#a8302c', 'PORT'], ['#233d8c', 'MAT'], ['#4f6b34', 'RLM'], ['#e8b62e', 'INFO'], ['#5b3a8c', 'ATUAL'], ['#3a8a8a', 'REDAÇ']].forEach(([c, n], i) => { const x = 76 + i * 56; s += R(x, 840, 50, 110, c, { rx: 4, sw: 4 }) + R(x + 8, 858, 34, 46, '#fbf5e8', { sw: 2.5 }) + `<text x="${x + 25}" y="881" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="11" fill="${c}">${n}</text>` + C(x + 25, 930, 6, '#fbf5e8', { sw: 2 }); });
    // prateleira de jogos em ordem alfabética, controle no suporte
    s += prateleira(730, 1092, 300, '#7a5a3a') + R(746, 1036, 60, 22, '#fbf5e8', { sw: 3, rx: 4 }) + TXT(776, 1053, 'A → Z', 15, '#233d8c');
    ['#a8302c', '#233d8c', '#4f6b34', '#e8b62e', '#5b3a8c', '#3a8a8a', '#7a3b2e'].forEach((c, i) => { s += R(816 + i * 17, 1010, 15, 82, c, { rx: 2, sw: 3 }) + R(816 + i * 17, 1020, 15, 8, '#fbf5e8', { sw: 0, stroke: 'none' }); });
    s += R(960, 1072, 50, 20, '#5a6070', { rx: 4, sw: 3 }) + controle(985, 1056, '#3a4f7a', 0).replace('<g transform="rotate(0 985 1056)">', '<g transform="translate(985 1056) scale(0.55) translate(-985 -1056)">');
    // camisa passada no cabide
    s += P('M620 880 q0 -16 14 -16', null, { sw: 4 }) + P('M574 900 L634 886 L694 900', null, { stroke: '#5a3420', sw: 6 }) + P('M580 900 L688 900 L712 940 L690 950 L684 1080 L584 1080 L578 950 L556 940 Z', '#fbfbff', { sw: 4 }) + P('M634 900 L620 930 L634 1080 M634 900 L648 930', null, { sw: 3 }) + P('M630 930 L638 930 L642 1000 L634 1012 L626 1000 Z', '#233d8c', { sw: 3 });
    s += chaoTabuas(1460, '#a89a88') + ambiente(1460) + facho(780, 470, 240, 340, hora);
    s += sombra(840, 1448, 220);
    // cama arrumadíssima
    s += cama(640, 1440, 400, { cabeceira: '#5a6070', coberta: '#8a96a8', travesseiro: '#fbf5e8', alta: 220 }) + P('M640 1360 L1040 1360', null, { stroke: '#fbf5e8', sw: 12 }) + R(860, 1340, 150, 40, '#3a4f7a', { rx: 8, sw: 4 }) + R(860, 1352, 150, 6, '#c9d3de', { sw: 0, stroke: 'none' }) + almofada(900, 1240, 100, 62, '#c9d3de', 'botao');
    // setup organizado: monitor de estudo + monitor de jogo pausado, cabos presos, gabinete discreto
    s += sombra(300, 1466, 280, 0.2) + mesa(40, 1460, 520, '#7a5a3a', 250);
    s += R(30, 1180, 132, 30, '#7a3b2e', { rx: 4, sw: 4 }) + TXT(96, 1201, '5000 QUESTÕES', 11, '#e8b62e') + pilhaLivros(96, 1180, 3, 9) + C(96, 1084, 24, '#e8495f') + P('M88 1062 l8 -12 l8 12', '#7fae5a', { sw: 3 }) + P('M78 1084 l36 0', null, { stroke: '#fbf5e8', sw: 3 });
    const doc = R(180, 1066, 120, 78, '#ffffff', { sw: 0, stroke: 'none' }) + TXT(240, 1084, 'EDITAL', 14, '#233d8c') + [0, 1, 2, 3].map((i) => R(190, 1092 + i * 12, 9, 9, i < 3 ? '#7fe07a' : '#ffffff', { sw: 2 }) + R(206, 1094 + i * 12, 80 - (i % 2) * 20, 5, '#9aa6b5', { sw: 0, stroke: 'none' })).join('');
    const jogoP = R(358, 1066, 134, 78, '#3a5a3a', { sw: 0, stroke: 'none' }) + R(390, 1090, 10, 26, '#fbf5e8', SEM) + R(408, 1090, 10, 26, '#fbf5e8', SEM) + TXT(456, 1112, 'PAUSADO', 14, '#fbf5e8') + TXT(425, 1136, '(depois do simulado)', 10, '#c9f59a');
    s += monitor(168, 1042, 144, 120, '#ffffff', doc, '#3a3f55') + monitor(346, 1042, 158, 120, '#3a5a3a', jogoP, '#3a3f55');
    s += P('M240 1210 L240 1250 L420 1250 L420 1210', null, { stroke: '#2a2a2a', sw: 4 }) + R(320, 1244, 24, 12, '#9aa6b5', { rx: 3, sw: 2 });
    s += teclado(200, 1182, 200, '#5a6070', () => '#c9d3de') + E(430, 1196, 15, 10, '#5a6070') + R(408, 1188, 50, 18, '#c9d3de', { sw: 0, stroke: 'none', op: 0.5, rx: 6 });
    s += R(470, 1166, 36, 44, '#9aa6b5', { rx: 6, sw: 4 }) + ['#f2e24a', '#ff9ac0', '#7fe07a', '#ffb347'].map((c, i) => R(472 + i * 8, 1140 - (i % 2) * 8, 7, 30, c, { sw: 2, rx: 2 })).join('') + caneca(532, 1210, '#fbf5e8', true, t);
    { const g = gabinete(80, 1460, 100, 196, '#5a6070', '#3a3f55', '#7fb8ff', t, noite); s += g.s; luz += g.luz; }
    s += cadeiraGamer(300, 1590, '#3a3f55', '#5a6070', R(282, 1230, 36, 50, '#8a96a8', { rx: 10, sw: 3 }));
    if (noite) luz += C(340, 1100, 220, '#dfefff', { stroke: 'none', op: 0.13 });
    // lixeirinha com um único papel amassado, sapatos alinhados
    s += R(450, 1400, 60, 64, '#9aa6b5', { rx: 6, sw: 4 }) + C(480, 1396, 14, '#fbf5e8', { sw: 3 }) + P('M470 1392 l8 6 l6 -8', null, { stroke: '#9aa6b5', sw: 2 });
    for (const [x, c] of [[700, '#3a2418'], [800, '#5a3420']]) s += E(x - 16, 1520, 22, 12, c) + E(x + 16, 1520, 22, 12, c);
    // criado-mudo com despertador
    s += sombra(605, 1462, 60) + R(560, 1320, 90, 140, '#7a5a3a', { sw: 5 }) + C(605, 1290, 26, '#e8495f') + C(605, 1290, 18, '#fbf5e8', { sw: 3 }) + C(588, 1264, 8, '#e8495f', { sw: 3 }) + C(622, 1264, 8, '#e8495f', { sw: 3 });
    s += tapeteRet(260, 1650, 560, 120, '#8a96a8', '#c9d3de', '#dfe6ee');
    if (LARGO) {
      s += estante(-700, 640, 330, 820, 61) + estante(-360, 640, 330, 820, 62);
      s += R(1110, 520, 420, 300, '#ffffff', { sw: 6, rx: 6 }) + R(1100, 510, 440, 320, null, { stroke: '#8a96a8', sw: 10, rx: 8 }) + TXT(1320, 580, 'CRONOGRAMA', 40, '#233d8c');
      for (let i = 0; i < 4; i++) s += P(`M1140 ${630 + i * 46} l${200 + (i % 2) * 120} 0`, null, { stroke: ['#a8302c', '#233d8c', '#4f6b34', '#7a3b2e'][i], sw: 6 });
      s += sombra(1290, 1466, 180) + R(1120, 1340, 340, 120, '#7a5a3a', { rx: 8 }) + R(1136, 1356, 150, 88, '#8a6a4a', { sw: 4, rx: 4 }) + R(1294, 1356, 150, 88, '#8a6a4a', { sw: 4, rx: 4 }) + tv(1150, 1150, 280, 180, '#2f4a6a', R(1180, 1180, 220, 30, '#4f6b34', { sw: 0, stroke: 'none' }) + TXT(1290, 1250, 'QUIZ 100%', 30, '#f2e24a') + TXT(1290, 1290, 'recorde: Augusto', 18, '#fbf5e8')) + R(1280, 1330, 20, 12, '#1c1826', SEM) + R(1150, 1376, 110, 40, '#fbf5e8', { rx: 6, sw: 4 }) + C(1240, 1396, 5, '#3a9ad9', SEM);
      if (noite) luz += C(1290, 1240, 200, '#7fd3f7', { stroke: 'none', op: 0.12 });
      s += P('M1640 1460 L1640 900 M1600 920 L1680 920', null, { stroke: '#5a3420', sw: 12 }) + P('M1600 930 Q1580 1100 1610 1200 L1670 1200 Q1700 1100 1680 930 Z', '#3a3f55') + vaso(1530, 1460, 0.5, '#7fae5a', '#c9d3de') + quadro(1580, 560, 160, 120, '#fbf5e8', TXT(1660, 630, 'DIPLOMA', 22, '#7a3b2e'), '#e8b62e');
    }
    return { fundo: s, luzes: luz, interior: true };
  },

  quarto_damiao({ hora, t, noite }) {
    let s = papel('#1f2d5c', 1460, 'losango', '#2a3a70', 140, { y: 1220, cor: '#16224a', friso: '#e8b62e' }) + teto('#2a3a70', 290);
    let luz = '';
    // lustre dourado
    s += P('M540 290 L540 360', null, { stroke: '#e8b62e', sw: 6 }) + P('M440 390 Q540 440 640 390', null, { stroke: '#e8b62e', sw: 8 }) + E(540, 372, 40, 18, '#e8b62e');
    for (const x of [440, 490, 540, 590, 640]) { s += R(x - 7, 360 + (x === 540 ? 40 : 18), 14, 30, '#fbf5e8', { sw: 3 }); if (noite) luz += C(x, 350 + (x === 540 ? 40 : 18), 40, '#ffd36a', { stroke: 'none', op: 0.35 }) + P(`M${x} ${358 + (x === 540 ? 40 : 18)} q8 -14 0 -22 q-8 8 0 22 Z`, '#ffcf5a', { sw: 2 }); }
    // janela com fitinhas coloridas balançando
    s += janelaInterna(780, 480, 240, 360, hora, t, 'djan') + R(770, 450, 260, 26, '#e8b62e', { rx: 6 });
    const fit = ['#e8495f', '#f2c94c', '#3a9ad9', '#7fae5a', '#e46f82', '#fbf5e8', '#9a7bd0'];
    for (let i = 0; i < 9; i++) { const x = 800 + i * 25, bal = 10 * Math.sin(t * 2.4 + i); s += P(`M${x} 660 Q${x + bal} 720 ${x + bal * 1.6} 790`, null, { stroke: fit[i % fit.length], sw: 6 }); }
    // estandartes e espada exposta
    for (const x of [100, 560]) s += P(`M${x} 460 L${x + 120} 460 L${x + 120} 760 L${x + 60} 720 L${x} 760 Z`, '#233d8c', { sw: 5 }) + R(x - 10, 446, 140, 18, '#e8b62e', { sw: 4 }) + TXT(x + 60, 610, 'D', 90, '#e8b62e');
    // faixa preta emoldurada, medalhas e placa OSS!
    s += R(250, 500, 280, 180, '#f3e3c3', { sw: 5 }) + R(242, 492, 296, 196, null, { stroke: '#e8b62e', sw: 10, rx: 4 }) + TXT(390, 532, 'FAIXA PRETA', 24, '#5a3420');
    s += R(268, 562, 244, 28, '#1c1826', { sw: 3, rx: 4 }) + P('M388 590 L356 660 L380 668 L400 594 Z M396 590 L426 656 L450 646 L410 586 Z', '#1c1826', { sw: 3 }) + R(374, 552, 34, 48, '#1c1826', { rx: 8, sw: 3 }) + P('M362 640 L384 648 M426 636 L446 628', null, { stroke: '#e8b62e', sw: 6 }) + TXT(470, 664, '1º DAN', 18, '#5a3420');
    for (const [x, c] of [[258, '#e8495f'], [522, '#3a9ad9']]) s += P(`M${x - 14} 712 L${x} 752 L${x + 14} 712 Z`, c, { sw: 3 }) + C(x, 768, 20, '#e8b62e', { sw: 4 }) + motivo('estrela', x, 768, 0.6, '#fbf5e8');
    s += R(300, 716, 180, 84, '#16224a', { rx: 10 }) + TXT(390, 778, 'OSS!', 54, '#e8b62e');
    // berimbau encostado
    s += P('M60 1440 Q40 1000 90 820', null, { stroke: '#8a5530', sw: 10 }) + P('M60 1440 L90 820', null, { stroke: '#d8cfc0', sw: 3 }) + E(66, 1330, 46, 50, '#c98a4a');
    // pandeiro e espada-de-são-jorge
    s += C(160, 900, 44, '#c98a4a') + C(160, 900, 32, '#f3e3c3', { sw: 3 }) + [0, 1, 2, 3, 4, 5].map((i) => C(f1(160 + 38 * Math.cos(i * 1.05)), f1(900 + 38 * Math.sin(i * 1.05)), 6, '#e8b62e', { sw: 2 })).join('');
    s += chaoTabuas(1460, '#5a4030') + ambiente(1460) + facho(780, 480, 240, 360, hora);
    s += sombra(350, 1448, 230);
    // cama imponente
    s += cama(130, 1440, 440, { cabeceira: '#e8b62e', coberta: '#233d8c', travesseiro: '#fbf5e8', alta: 380, emblema: 'estrela', corEmblema: '#233d8c' }) + P('M124 1320 Q350 1290 576 1320', null, { stroke: '#e8b62e', sw: 12 });
    // espelho dourado e baú
    s += almofada(190, 1212, 100, 76, '#e8b62e', 'estrela') + almofada(300, 1216, 100, 76, '#233d8c', 'estrela') + almofada(410, 1212, 100, 76, '#e8b62e', 'estrela');
    s += P('M400 1330 Q470 1300 550 1320 L560 1440 Q470 1450 390 1430 Z', '#e9e2d4', { sw: 4 }) + P('M410 1360 q20 -8 40 0 M460 1380 q20 -8 40 0 M420 1410 q20 -8 40 0 M500 1350 q20 -8 40 0', null, { stroke: '#b8ae9c', sw: 3 });
    // halteres
    for (const x of [150, 250]) s += R(x - 30, 1546, 60, 14, '#5a5a66', { rx: 6, sw: 4 }) + R(x - 44, 1532, 18, 42, '#3a3a44', { rx: 6, sw: 4 }) + R(x + 26, 1532, 18, 42, '#3a3a44', { rx: 6, sw: 4 });
    // setup de caçador: monitor ultrawide com a dungeon, teclado azul e dourado, gabinete com ventoinhas azuis, óculos de VR
    s += sombra(830, 1466, 240, 0.2) + mesa(600, 1460, 460, '#16224a', 250) + R(600, 1210, 460, 10, '#e8b62e', { sw: 3 });
    const dg = R(632, 1024, 336, 126, '#14103a', { sw: 0, stroke: 'none' }) + E(860, 1084, 40 + 4 * Math.sin(t * 3), 52, '#4fb8ff', { sw: 3 }) + E(860, 1084, 22, 32, '#e9fbff', SEM) + P('M700 1140 L712 1100 L724 1140 Z M708 1100 L716 1100 L712 1088 Z', '#0a0a14', { sw: 0, stroke: 'none' }) + R(640, 1032, 120, 10, '#3a3a44', { sw: 2, rx: 3 }) + R(640, 1032, 96, 10, '#5ae07a', { sw: 0, stroke: 'none', rx: 3 }) + TXT(735, 1070, 'DUNGEON S', 16, '#e8b62e') + R(640, 1140, 320, 8, '#2a2458', { sw: 0, stroke: 'none' });
    s += monitor(620, 1012, 360, 150, '#14103a', dg, '#0e1630') + R(620, 1012, 360, 150, null, { stroke: '#e8b62e', sw: 4, rx: 12 });
    s += teclado(690, 1182, 220, '#0e1630', (i) => i % 5 === 2 ? '#e8b62e' : '#4fb8ff') + E(944, 1196, 16, 11, '#e8b62e');
    s += R(990, 1172, 64, 34, '#1c1826', { rx: 12 }) + R(998, 1178, 48, 20, '#4fb8ff', { rx: 7, sw: 3 });
    { const g = gabinete(950, 1460, 100, 200, '#0e1630', '#16224a', '#4fb8ff', t, noite); s += g.s + R(950, 1260, 100, 200, null, { stroke: '#e8b62e', sw: 4, rx: 10 }); luz += g.luz; }
    s += cadeiraGamer(800, 1590, '#233d8c', '#e8b62e', motivo('estrela', 800, 1300, 1.6, '#233d8c')) + P('M730 1190 L748 1150 L770 1186 L800 1140 L830 1186 L852 1150 L870 1190 Z', '#e8b62e', { sw: 4 });
    if (noite) luz += C(800, 1090, 240, '#4fb8ff', { stroke: 'none', op: 0.14 }) + E(860, 1084, 30, 40, '#bfe9ff', { stroke: 'none', op: 0.5 });
    s += controle(260, 1370, '#e8b62e', -12);
    // janela do SISTEMA flutuando (holograma)
    { const fy = 6 * Math.sin(t * 1.6), x0 = 190, y0 = 830 + fy;
      luz += R(x0, y0, 360, 150, '#4fb8ff', { stroke: '#bfe9ff', sw: 4, rx: 10, op: 0.32 }) + R(x0, y0, 360, 150, null, { stroke: '#bfe9ff', sw: 4, rx: 10 }) + R(x0 + 10, y0 + 10, 340, 36, '#bfe9ff', { stroke: 'none', op: 0.3, rx: 6 });
      luz += TXT(x0 + 180, y0 + 37, '[ SISTEMA ]', 24, '#ffffff') + TXT(x0 + 180, y0 + 80, 'Missão diária: 50 katas', 22, '#e9fbff') + TXT(x0 + 180, y0 + 112, 'Recompensa: 1 monster', 22, '#f2e24a') + TXT(x0 + 180, y0 + 138, '(não recusável)', 15, '#bfe9ff');
      if (noite) luz += E(x0 + 180, y0 + 75, 260, 120, '#4fb8ff', { stroke: 'none', op: 0.15 }); }
    s += tapeteRet(230, 1650, 620, 130, '#233d8c', '#e8b62e', '#e8b62e') + motivo('estrela', 540, 1716, 2, '#e8b62e');
    if (noite) luz += C(860, 660, 200, '#f6efc8', { stroke: 'none', op: 0.12 });
    if (LARGO) {
      // canto de treino e armadura
      s += R(-700, 1380, 300, 20, '#5a5a66') + R(-690, 1400, 14, 60, '#5a5a66', SEM) + R(-416, 1400, 14, 60, '#5a5a66', SEM);
      for (const x of [-660, -580, -500]) s += R(x, 1330, 50, 50, '#3a3a44', { rx: 10 }) + R(x + 18, 1346, 14, 20, '#5a5a66', SEM);
      s += tv(-720, 700, 330, 210, '#1a1030', R(-690, 870, 270, 20, '#3a2a5a', { sw: 0, stroke: 'none' }) + R(-580, 760, 90, 100, '#5b3a8c', { rx: 20, sw: 3 }) + C(-560, 790, 8, '#ff5a5a', SEM) + C(-510, 790, 8, '#ff5a5a', SEM) + R(-680, 730, 220, 14, '#3a3a44', { sw: 2, rx: 4 }) + R(-680, 730, 40, 14, '#ff5a5a', { sw: 0, stroke: 'none', rx: 4 }) + R(-660, 830, 24, 40, '#233d8c', { sw: 2 }) + TXT(-540, 742, 'CHEFE', 14, '#fbf5e8'));
      if (noite) luz += C(-555, 805, 200, '#9a7bd0', { stroke: 'none', op: 0.14 });
      // kimono de karatê (gi) no cabideiro, com a faixa preta
      s += R(-340, 900, 20, 500, '#5a3420') + R(-400, 1400, 140, 30, '#5a3420', { rx: 8 }) + P('M-420 944 L-240 944', null, { stroke: '#5a3420', sw: 8 }) + P('M-330 944 L-330 912 q0 -16 14 -16', null, { stroke: '#5a3420', sw: 5 });
      s += P('M-400 944 L-260 944 L-200 996 L-228 1046 L-262 1014 L-262 1170 L-398 1170 L-398 1014 L-432 1046 L-460 996 Z', '#fbfbf5') + P('M-360 944 L-330 1060 L-300 944', null, { sw: 4 }) + P('M-330 1060 L-292 1100', null, { sw: 4 });
      s += R(-400, 1100, 140, 22, '#1c1826', { sw: 3 }) + R(-344, 1094, 28, 34, '#1c1826', { rx: 6, sw: 3 }) + P('M-336 1128 L-352 1180 L-336 1184 L-324 1130 Z M-324 1128 L-306 1176 L-292 1170 L-314 1126 Z', '#1c1826', { sw: 3 });
      s += R(1120, 640, 360, 20, '#e8b62e') + R(1120, 840, 360, 20, '#e8b62e');
      for (const [x, y, c] of [[1170, 640, '#e8b62e'], [1260, 640, '#d8cfc0'], [1360, 640, '#c98a4a'], [1200, 840, '#e8495f'], [1330, 840, '#e8b62e']]) s += P(`M${x - 24} ${y} L${x - 30} ${y - 50} L${x + 30} ${y - 50} L${x + 24} ${y} Z`, c) + C(x, y - 70, 20, c);
      s += sombra(1300, 1462, 140) + R(1170, 1300, 260, 160, '#7a4a2a', { rx: 14 }) + R(1170, 1300, 260, 50, '#8a5530', { rx: 14 }) + R(1280, 1330, 40, 40, '#e8b62e', { rx: 6, sw: 4 }) + P('M1190 1300 L1190 1460 M1410 1300 L1410 1460', null, { stroke: '#e8b62e', sw: 8 }) + P('M1300 1286 L1288 1300 L1300 1314 L1312 1300 Z', '#7fd3f7', { sw: 3 });
      if (noite) luz += C(1300, 1300, 50, '#7fd3f7', { stroke: 'none', op: 0.35 });
      s += vaso(1600, 1460, 1, '#4f7a3a', '#e8b62e') + P('M1580 1350 L1570 1240 M1600 1350 L1604 1220 M1620 1350 L1640 1250', null, { stroke: '#2f5a2a', sw: 14 }) + quadro(1560, 560, 200, 260, '#1e3fa8', E(1660, 690, 60, 90, '#7fd3f7', { sw: 4 }) + E(1660, 690, 30, 50, '#e9fbff', SEM), '#e8b62e');
    }
    return { fundo: s, luzes: luz, interior: true };
  },
  fachada_casa({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'fach') + colinas(1000, '#b9d38f', null, 29);
    const lz = [];
    if (LARGO) for (const [x, w, h, pa, te] of [[-720, 260, 380, '#efe0c3', '#4f6b34'], [-420, 240, 320, '#f3d9b1', '#233d8c'], [1220, 260, 360, '#f7ead2', '#a8302c'], [1520, 280, 420, '#efe0c3', '#5b3a8c']]) { const c = casa(x, 1330, w, h, pa, te, noite, { chamine: true }); s += c.s; lz.push(c.luzes); }
    // a casa da turma: dois andares, porta com campainha
    const _c0 = s.length, _l0 = lz.length;
    s += R(160, 640, 760, 700, '#f3e3c3') + P('M120 660 L540 300 L960 660 Z', '#b8502c') + P('M170 650 L910 650', null, { stroke: '#8a3a20', sw: 6 }) + R(700, 360, 70, 160, '#a8562e');
    s += C(540, 520, 60, noite ? '#f8d77a' : '#bfe3ea', { sw: 6 }) + P('M540 460 L540 580 M480 520 L600 520', null, { sw: 5 });
    if (noite) lz.push(C(540, 520, 60, '#f8d77a', { sw: 6 }) + C(540, 520, 120, '#ffd36a', { stroke: 'none', op: 0.25 }));
    const jan = (x, y, cor) => { s += R(x, y, 170, 180, noite ? '#f8d77a' : '#bfe3ea', { rx: 8 }) + P(`M${x + 85} ${y} L${x + 85} ${y + 180} M${x} ${y + 90} L${x + 170} ${y + 90}`, null, { sw: 5 }) + R(x - 14, y + 176, 198, 22, '#fbf5e8', { rx: 6 }) + P(`M${x - 20} ${y - 10} L${x + 30} ${y - 10} L${x + 30} ${y + 190} L${x - 20} ${y + 190} Z M${x + 190} ${y - 10} L${x + 140} ${y - 10} L${x + 140} ${y + 190} L${x + 190} ${y + 190} Z`, cor, { op: 0.9 }); if (noite) lz.push(R(x, y, 170, 180, '#f8d77a', { rx: 8 }) + C(x + 85, y + 90, 150, '#ffd36a', { stroke: 'none', op: 0.22 })); };
    jan(230, 720, '#e46f82'); jan(680, 720, '#5b3a8c'); jan(230, 1020, '#f2c94c');
    // vaso de flores nas janelas
    for (const x of [250, 700]) for (let i = 0; i < 4; i++) s += motivo('flor', x + 20 + i * 40, 900, 1.2, ['#e8495f', '#f2c94c', '#e46f82', '#fbf5e8'][i]);
    // porta com número, campainha e capacho
    s += P('M590 1340 L590 1060 Q680 990 770 1060 L770 1340 Z', '#3a9ad9') + R(620, 1110, 120, 90, '#2a7ab9', { rx: 8, sw: 4 }) + R(620, 1220, 120, 90, '#2a7ab9', { rx: 8, sw: 4 }) + C(745, 1220, 9, '#e8b62e', { sw: 3 });
    s += R(660, 1020, 40, 40, '#fbf5e8', { rx: 6, sw: 4 }) + TXT(680, 1050, '5', 30, '#3a9ad9') + C(800, 1180, 14, '#e8b62e', { sw: 4 }) + R(570, 1340, 220, 30, '#8a5530', { rx: 8 }) + R(560, 1370, 240, 30, '#a8683a', { rx: 8 });
    s += R(600, 1400, 160, 24, '#c98a4a', { rx: 6, sw: 4 }) + TXT(680, 1419, 'BEM-VINDOS', 17, '#7a3a20');
    const ab = noite ? C(820, 1080, 130, '#ffd36a', { stroke: 'none', op: 0.3 }) : '';
    s += P('M820 1040 L840 1040 L836 1080 L824 1080 Z', noite ? '#ffe08a' : '#e6dccb', { sw: 4 }); lz.push(ab);
    if (LARGO) { const g = 'translate(540 1340) scale(0.8) translate(-540 -1340)'; s = s.slice(0, _c0) + `<g transform="${g}">` + s.slice(_c0) + '</g>'; for (let i = _l0; i < lz.length; i++) lz[i] = `<g transform="${g}">${lz[i]}</g>`; }
    // caixa de correio, cerca e jardim
    s += R(70, 1260, 14, 200, '#5a3420', SEM) + R(30, 1200, 100, 70, '#e8495f', { rx: 30 }) + R(122, 1210, 10, 40, '#f2c94c', SEM);
    s += R(X0 - 10, 1440, XW + 20, 520, '#9ac36a') + P('M600 1440 L760 1440 L860 1960 L500 1960 Z', '#e2c48f', { sw: 5 });
    for (let x = (LARGO ? -740 : 0); x < XF(); x += 60) if (x < 520 || x > 820) s += P(`M${x} 1560 L${x} 1430 L${x + 16} 1410 L${x + 32} 1430 L${x + 32} 1560 Z`, '#fbf5e8', { sw: 4 });
    s += P(`M${X0} 1470 L520 1470 M820 1470 L${XF()} 1470 M${X0} 1530 L520 1530 M820 1530 L${XF()} 1530`, null, { stroke: '#e6dccb', sw: 10 });
    s += arbusto(260, 1440, 1.2, '#7fae5a', '#e46f82') + arbusto(980, 1440, 1.1, '#7fae5a', '#f2c94c') + arvore(1000, 1400, 0.9, '#7fae5a');
    if (LARGO) s += arbusto(-500, 1440, 1.2, '#7fae5a', '#fbf5e8') + arbusto(1400, 1440, 1.2, '#7fae5a', '#e46f82');
    return { fundo: s, luzes: lz.join('') };
  },

  sala_de_estar({ hora, t, noite }) {
    const ELENCO = ['#e46f82', '#7a3a9a', '#d63a3a', '#4f7a3a', '#233d8c'];
    const ctrl = (x, y, c, a, k = 0.6) => `<g transform="translate(${x} ${y}) scale(${k}) translate(${-x} ${-y})">` + controle(x, y, c, a) + '</g>';
    let s = papel('#efe0c4', 1460, 'flor', '#e6d2ae', 130, { y: 1200, cor: '#c8955a', friso: '#a8683a' }) + teto('#f6ecda', 290);
    let luz = '';
    const pd = pendente(540, 340, '#e8b62e', noite); s += pd.s; luz += pd.luz;
    s += janelaInterna(60, 480, 250, 380, hora, t, 'sejan') + cortinas(60, 480, 250, 380, '#e8b62e', t);
    // galeria: a turma na praia, placar de recordes da casa, LAR e coração de pixel
    const cabecas = (x0, y0, k) => [['#5a3420', '#f6d3b3'], ['#2b2238', '#f6d3b3'], ['#5a3420', '#f6d3b3'], ['#f2d27a', '#f6d3b3'], ['#3a2418', '#b87a50']].map(([cab, pele], i) => { const x = x0 + i * 40 * k; return R(x - 14 * k, y0 + 16 * k, 28 * k, 30 * k, ELENCO[i], { rx: 8, sw: 2.5 }) + C(x, y0, 16 * k, pele, { sw: 2.5 }) + P(`M${x - 16 * k} ${y0 - 2 * k} Q${x} ${y0 - 26 * k} ${x + 16 * k} ${y0 - 2 * k}`, cab, { sw: 2.5 }); }).join('');
    s += quadro(390, 470, 250, 170, '#9ed8f0', R(390, 580, 250, 60, '#f3d9a0', { sw: 0, stroke: 'none' }) + P('M390 570 Q450 556 515 570 T640 570', null, { stroke: '#fbffff', sw: 5 }) + C(600, 505, 18, '#fbe39a', { sw: 3 }) + cabecas(435, 590, 1), '#fbf5e8', -2);
    const rec = [['MORGANA', '99.999'], ['KENJI', '99.998*'], ['DAMIÃO', '90.000'], ['AUGUSTO', '88.888'], ['PENÉLOPE', '♥♥♥♥♥']];
    s += quadro(690, 470, 270, 260, '#1c1826', TXT(825, 512, 'RECORDES', 30, '#f2e24a') + rec.map(([n, p], i) => `<text x="708" y="${556 + i * 34}" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" fill="${['#ff9ac0', '#c9a3f0', '#ff7a6a', '#a8e07a', '#7fb8ff'][[4, 1, 2, 3, 0][i] === undefined ? i : i]}">${i + 1}. ${n}</text><text x="944" y="${556 + i * 34}" text-anchor="end" font-family="Fredoka, sans-serif" font-weight="700" font-size="20" fill="#fbf5e8">${p}</text>`).join(''), '#e8b62e');
    s += quadro(410, 690, 140, 100, '#fbf5e8', TXT(480, 750, 'LAR', 40, '#a8302c') + motivo('coracao', 480, 772, 0.5, '#e46f82'), '#8a5530', 3);
    s += quadro(590, 690, 70, 70, '#fbf5e8', [[0, 1, 0, 1, 0], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]].map((l, j) => l.map((v, i) => v ? R(600 + i * 10, 700 + j * 10, 10, 10, '#e8495f', SEM) : '').join('')).join(''), '#8a5530', -4);
    // prateleira de jogos de tabuleiro e dados
    s += prateleira(870, 1000, 190, '#8a5530');
    [['#e8495f', 30], ['#3a9ad9', 26], ['#f2c94c', 22]].reduce((y, [c, h]) => { s += R(884, y - h, 120, h, c, { rx: 4, sw: 3.5 }) + R(904, y - h + 6, 50, h - 12, '#fbf5e8', { sw: 0, stroke: 'none', op: 0.7 }); return y - h; }, 1000);
    s += R(1016, 974, 26, 26, '#fbf5e8', { rx: 5, sw: 3 }) + C(1023, 981, 3, CONTORNO, SEM) + C(1035, 993, 3, CONTORNO, SEM);
    s += chaoTabuas(1460, '#b07a4c') + ambiente(1460) + facho(60, 480, 250, 380, hora);
    // sofá com almofadas nas cores de cada um, manta e gatinho no encosto
    s += sofa(220, 1460, 640, '#5a8a8a', ELENCO.map((c, i) => [c, ['coracao', 'lua', 'raio', 'livro', 'estrela'][i]]));
    s += gatinho(770, 1132, 0.7, t, true);
    s += P('M770 1240 Q830 1230 860 1250 L862 1420 Q830 1430 800 1400 Q790 1320 770 1300 Z', '#f2c94c', { sw: 4 }) + P('M780 1270 L855 1270 M786 1300 L858 1300 M800 1340 L860 1340', null, { stroke: '#e8495f', sw: 5 });
    s += ctrl(380, 1336, '#e46f82', -14) + ctrl(640, 1334, '#233d8c', 10);
    // rack com a TV (corrida em tela dividida), console e controles nas cores do elenco
    s += sombra(970, 1466, 110) + R(870, 1330, 200, 130, '#8a5530', { rx: 8 }) + R(884, 1346, 84, 100, '#a8683a', { sw: 4, rx: 4 }) + R(974, 1346, 84, 100, '#a8683a', { sw: 4, rx: 4 }) + R(890, 1356, 70, 22, '#fbf5e8', { rx: 6, sw: 3 }) + C(948, 1367, 4, '#3a9ad9', SEM);
    for (let i = 0; i < 3; i++) s += R(982 + i * 22, 1356, 16, 80, ['#e8495f', '#3a9ad9', '#f2c94c'][i], { rx: 2, sw: 3 });
    const tela = R(894, 1144, 172, 102, '#7fae5a', { sw: 0, stroke: 'none' }) + P('M894 1195 L1066 1195', null, { stroke: '#1c1826', sw: 4 }) + [1170, 1222].map((y) => R(894, y - 12, 172, 24, '#8a8a98', { sw: 0, stroke: 'none' }) + P(`M894 ${y} L1066 ${y}`, null, { stroke: '#fbf5e8', sw: 2, op: 0.8 })).join('') + ELENCO.map((c, i) => R(f1(900 + ((t * (40 + i * 7) + i * 30) % 150)), (i % 2 ? 1214 : 1162), 16, 12, c, { sw: 2, rx: 3 })).join('');
    s += tv(880, 1130, 200, 130, '#7fae5a', tela) + R(970, 1260, 20, 70, '#1c1826', SEM);
    if (noite) luz += C(980, 1200, 200, '#bfe9ff', { stroke: 'none', op: 0.14 });
    // planta grande, pufe com pipoca e o resto dos controles, tapete
    s += planta(120, 1470, 0.85);
    s += sombra(100, 1612, 80) + R(30, 1540, 150, 70, '#d63a3a', { rx: 26 }) + E(105, 1540, 75, 18, '#e8495f') + E(84, 1528, 34, 14, '#fbf5e8', { sw: 4 }) + [0, 1, 2, 3, 4].map((i) => C(66 + i * 9, 1518 - (i % 2) * 5, 7, '#fff3c4', { sw: 2.5 })).join('') + ctrl(140, 1530, '#7a3a9a', 20, 0.5);
    s += ctrl(960, 1560, '#d63a3a', -30, 0.55) + ctrl(1010, 1600, '#4f7a3a', 15, 0.55);
    s += tapeteRet(230, 1640, 620, 150, '#c8955a', '#fbf5e8', '#fbf5e8') + [0, 1, 2, 3].map((i) => motivo('losango', 330 + i * 140, 1716, 1.2, '#a8683a')).join('');
    if (LARGO) {
      // estante, poltrona com luminária de chão e aquário
      s += sombra(-570, 1466, 170) + estante(-720, 700, 300, 760, 91);
      s += sombra(-260, 1466, 120) + R(-360, 1250, 200, 210, '#a8302c', { rx: 50 }) + R(-380, 1350, 240, 110, '#c84a3c', { rx: 30 }) + almofada(-310, 1280, 100, 70, '#f2c94c', 'estrela');
      const lp = abajur(-80, 1460, '#f2c94c', noite); s += lp.s.replace('R(-88, 1350, 16, 110', 'R(-88, 1100, 16, 360').replace(/1350|1280/g, (m) => m === '1350' ? '1100' : '1030') ; luz += lp.luz.replace(/1320/g, '1070').replace(/1350|1280/g, (m) => m === '1350' ? '1100' : '1030');
      s += quadro(-380, 600, 240, 200, '#9ec3e0', P('M-360 780 L-300 700 L-250 750 L-200 680 L-150 780 Z', '#7fae5a', { sw: 4 }), '#8a5530', 0);
      // hall de entrada: sapateira com um par de cada, cabideiro com moletom e capa, porta
      s += sombra(1300, 1466, 130) + R(1180, 1360, 240, 100, '#8a5530', { rx: 6 }) + P('M1180 1410 L1420 1410', null, { stroke: '#5a3420', sw: 4 });
      ELENCO.forEach((c, i) => { const x = 1206 + i * 46; s += E(x, 1400, 18, 9, c, { sw: 3 }) + E(x, 1450, 18, 9, i % 2 ? '#fbf5e8' : c, { sw: 3 }); });
      s += R(1230, 1300, 140, 50, '#e8dcc8', { rx: 10 }) + C(1270, 1316, 8, '#e8b62e', { sw: 3 }) + C(1300, 1320, 8, '#9aa6b5', { sw: 3 });
      s += R(1250, 860, 100, 140, '#dff0f6', { rx: 50 }) + R(1244, 854, 112, 152, null, { stroke: '#e8b62e', sw: 8, rx: 56 });
      s += R(1466, 860, 14, 600, '#5a3420', SEM) + R(1430, 1440, 86, 20, '#5a3420', { rx: 6 }) + P('M1440 880 L1506 880', null, { stroke: '#5a3420', sw: 8 }) + P('M1446 890 Q1420 960 1430 1080 L1470 1080 Q1470 960 1460 890 Z', '#4f7a3a', { sw: 4 }) + P('M1490 890 Q1530 1000 1520 1160 L1480 1160 Q1476 1000 1476 890 Z', '#233d8c', { sw: 4 }) + P('M1480 1150 L1520 1150', null, { stroke: '#e8b62e', sw: 6 });
      s += R(1580, 700, 220, 760, '#3a9ad9') + R(1600, 730, 180, 300, '#2a7ab9', { sw: 4, rx: 6 }) + R(1600, 1060, 180, 370, '#2a7ab9', { sw: 4, rx: 6 }) + C(1610, 1120, 10, '#e8b62e', { sw: 3 }) + R(1650, 760, 80, 60, '#fbf5e8', { rx: 6, sw: 3 }) + TXT(1690, 802, '5', 36, '#3a9ad9');
    }
    return { fundo: s, luzes: luz, interior: true };
  },

  sala_de_jantar({ hora, t, noite }) {
    const ELENCO = ['#e46f82', '#7a3a9a', '#d63a3a', '#4f7a3a', '#233d8c'];
    let s = papel('#f1e4c8', 1460, 'flor', '#e6d3ae', 130, { y: 1180, cor: '#9a6a44', friso: '#7a4a2a' }) + teto('#f8efdc', 290);
    let luz = '';
    // lustre de braços com lâmpadas de vela
    s += P('M540 290 L540 390', null, { sw: 5 }) + P('M400 440 Q470 480 540 420 Q610 480 680 440', null, { stroke: '#e8b62e', sw: 8 }) + E(540, 410, 34, 24, '#e8b62e');
    for (const x of [400, 470, 540, 610, 680]) { const y = x === 540 ? 380 : (x === 470 || x === 610 ? 420 : 400); s += R(x - 14, y + 30, 28, 14, '#e8b62e', { rx: 4, sw: 3 }) + R(x - 7, y, 14, 32, '#fbf5e8', { sw: 3 }) + P(`M${x} ${y - 4} q7 -12 0 -20 q-7 8 0 20 Z`, noite ? '#ffcf5a' : '#fbe9b0', { sw: 2 }); if (noite) luz += C(x, y - 10, 44, '#ffd36a', { stroke: 'none', op: 0.35 }) + P(`M${x} ${y - 4} q7 -12 0 -20 q-7 8 0 20 Z`, '#ffcf5a', { sw: 2 }); }
    if (noite) luz += C(540, 600, 420, '#ffd36a', { stroke: 'none', op: 0.1 });
    // janela com bandô
    s += janelaInterna(60, 500, 250, 360, hora, t, 'sjj') + cortinas(60, 500, 250, 360, '#a8302c', t);
    s += P('M26 454 L344 454 L344 500 Q312 526 280 500 Q248 526 216 500 Q184 526 152 500 Q120 526 88 500 Q56 526 26 500 Z', '#c8403c');
    // retrato da família: cada um com sua marca
    const fam = [
      ['#e46f82', '#f6d3b3', (x, y) => P(`M${x - 24} ${y + 4} Q${x - 30} ${y - 30} ${x} ${y - 30} Q${x + 30} ${y - 30} ${x + 24} ${y + 4} L${x + 28} ${y + 40} L${x + 14} ${y + 10} L${x - 14} ${y + 10} L${x - 28} ${y + 40} Z`, '#5a3420', { sw: 3 }) + P(`M${x + 6} ${y - 30} l16 -10 l0 20 Z M${x + 6} ${y - 30} l-4 -14 l12 4 Z`, '#e46f82', { sw: 2.5 })],
      ['#7a3a9a', '#f6d3b3', (x, y) => P(`M${x - 24} ${y + 4} Q${x} ${y - 36} ${x + 24} ${y + 4} L${x + 24} ${y + 36} L${x + 12} ${y + 4} L${x - 12} ${y + 4} L${x - 24} ${y + 36} Z`, '#2b2238', { sw: 3 }) + P(`M${x - 26} ${y - 2} Q${x} ${y - 40} ${x + 26} ${y - 2}`, null, { stroke: '#9a7bd0', sw: 5 }) + P(`M${x - 22} ${y - 20} l-6 -16 l14 8 Z M${x + 22} ${y - 20} l6 -16 l-14 8 Z`, '#9a7bd0', { sw: 2.5 })],
      ['#d63a3a', '#f6d3b3', (x, y) => P(`M${x - 24} ${y - 2} L${x - 30} ${y - 26} L${x - 14} ${y - 20} L${x - 10} ${y - 40} L${x + 2} ${y - 22} L${x + 14} ${y - 40} L${x + 16} ${y - 20} L${x + 30} ${y - 26} L${x + 24} ${y - 2} Z`, '#5a3420', { sw: 3 }) + R(x - 24, y - 12, 48, 8, '#d63a3a', { sw: 2.5 })],
      ['#4f7a3a', '#f6d3b3', (x, y) => P(`M${x - 24} ${y - 2} Q${x} ${y - 36} ${x + 24} ${y - 2} Z`, '#f2d27a', { sw: 3 }) + C(x - 9, y + 2, 8, null, { sw: 2.5 }) + C(x + 9, y + 2, 8, null, { sw: 2.5 })],
      ['#233d8c', '#b87a50', (x, y) => [[-18, -14], [-6, -22], [8, -22], [20, -14], [-22, -2], [22, -2]].map(([dx, dy]) => C(x + dx, y + dy, 10, '#3a2418', { sw: 2.5 })).join('') + R(x - 18, y - 2, 36, 9, '#1c1826', { rx: 4, sw: 0, stroke: 'none' })],
    ];
    s += quadro(370, 480, 340, 240, '#dff0f6', R(370, 650, 340, 70, '#c9e3b0', { sw: 0, stroke: 'none' }) + fam.map(([roupa, pele, cab], i) => { const x = 410 + i * 65, y = 610; return R(x - 22, y + 24, 44, 60, roupa, { rx: 14, sw: 3 }) + C(x, y, 26, pele, { sw: 3 }) + cab(x, y) + C(x - 8, y + 4, 3, CONTORNO, SEM) + C(x + 8, y + 4, 3, CONTORNO, SEM); }).join(''), '#e8b62e');
    s += R(470, 738, 140, 34, '#e8b62e', { rx: 6, sw: 4 }) + TXT(540, 763, 'Família', 24, '#5a3420');
    s += relogioParede(752, 640, 34, '#8a5530', t);
    // cristaleira com pratos, xícaras e o troféu da noite de jogos
    s += sombra(920, 1466, 140) + R(800, 560, 240, 900, '#8a5530', { rx: 8 }) + P('M790 560 L1050 560 L1040 530 L800 530 Z', '#7a4a2a') + R(820, 580, 200, 380, '#cfe8ee', { sw: 4 }) + P('M920 580 L920 960 M820 770 L1020 770', null, { sw: 4 });
    for (const x of [846, 880]) s += C(x, 730, 26, '#fbf5e8', { sw: 3 }) + C(x, 730, 16, null, { stroke: '#3a9ad9', sw: 3 });
    s += P('M950 770 L944 730 Q970 700 996 730 L990 770 Z', '#e8b62e', { sw: 3 }) + R(950, 760, 40, 10, '#8a5530', { sw: 2 }) + TXT(970, 694, 'JOGOS', 13, '#a8302c');
    for (const [x, y] of [[846, 950], [886, 950], [952, 950], [992, 950]]) s += P(`M${x - 14} ${y} L${x + 14} ${y} L${x + 10} ${y - 28} L${x - 10} ${y - 28} Z`, '#fbf5e8', { sw: 3 });
    s += R(940, 880, 70, 40, '#e8495f', { rx: 4, sw: 3 }) + R(944, 846, 64, 34, '#3a9ad9', { rx: 4, sw: 3 }) + R(846, 880, 56, 40, '#f2c94c', { rx: 4, sw: 3 });
    s += R(820, 1000, 200, 440, '#a8683a', { sw: 4 }) + R(836, 1020, 80, 400, null, { stroke: '#8a5530', sw: 4, rx: 4 }) + R(924, 1020, 80, 400, null, { stroke: '#8a5530', sw: 4, rx: 4 }) + C(904, 1220, 7, '#e8b62e', { sw: 3 }) + C(936, 1220, 7, '#e8b62e', { sw: 3 });
    s += chaoTabuas(1460, '#9a6a44') + ambiente(1460) + facho(60, 500, 250, 360, hora);
    s += tapeteRet(20, 1466, 1040, 120, '#a8302c', '#e8b62e', '#e8b62e');
    // cadeiras de espaldar alto, uma na cor de cada um
    ELENCO.forEach((c, i) => { const x = 150 + i * 195; s += R(x - 58, 1120, 116, 240, '#7a4a2a', { rx: 16 }) + P(`M${x - 58} 1140 Q${x} 1090 ${x + 58} 1140`, '#7a4a2a') + R(x - 40, 1150, 80, 150, c, { rx: 14 }) + C(x, 1190, 6, escurecer(c, 0.75), { sw: 2 }) + C(x - 18, 1240, 5, escurecer(c, 0.75), { sw: 2 }) + C(x + 18, 1240, 5, escurecer(c, 0.75), { sw: 2 }); });
    // mesa posta: toalha com renda, trilho xadrez, comida brasileira de domingo
    s += P('M70 1290 L1010 1290 L1040 1340 L40 1340 Z', '#fbf5e8') + P('M300 1290 L780 1290 L790 1340 L290 1340 Z', '#e8495f', { sw: 4 });
    for (let x = 300; x < 780; x += 24) s += P(`M${x} 1290 L${x - 2} 1340`, null, { stroke: '#fbf5e8', sw: 3, op: 0.7 });
    s += R(40, 1340, 1000, 50, '#fbf5e8', { sw: 5 });
    let rd = `M40 1390`; for (let x = 40; x < 1040; x += 40) rd += ` Q${x + 20} 1420 ${x + 40} 1390`; s += P(rd + ' Z', '#fbf5e8', { sw: 4 });
    for (let x = 60; x < 1040; x += 40) s += C(x, 1398, 4, '#e6dccb', SEM);
    s += R(100, 1410, 26, 50, '#7a4a2a', SEM) + R(954, 1410, 26, 50, '#7a4a2a', SEM);
    ELENCO.forEach((c, i) => { const x = 150 + i * 195; s += E(x, 1316, 46, 13, '#fbf5e8', { sw: 3 }) + E(x, 1316, 30, 8, null, { stroke: '#9ec3e0', sw: 2.5 }) + P(`M${x + 50} 1324 L${x + 64} 1300 L${x + 78} 1324 Z`, c, { sw: 3 }) + P(`M${x - 62} 1316 L${x - 52} 1316 L${x - 54} 1286 L${x - 60} 1286 Z`, '#dff0f6', { sw: 2.5 }); });
    s += R(230, 1260, 60, 40, '#1c1826', { rx: 10 }) + E(260, 1260, 34, 10, '#3a2418', { sw: 3 }) + P('M222 1270 l-10 0 M298 1270 l10 0', null, { stroke: '#1c1826', sw: 6 });
    for (let i = 0; i < 3; i++) { const y = 1236 - ((t * 45 + i * 30) % 80); s += P(`M${246 + i * 14} ${f1(y + 20)} q-8 -10 0 -20`, null, { stroke: '#ffffff', sw: 4, op: 0.6 }); }
    s += E(445, 1286, 40, 14, '#fbf5e8') + E(445, 1276, 30, 16, '#fbfbf5', { sw: 3 });
    s += E(540, 1290, 30, 9, '#fbf5e8', { sw: 3 }) + P('M524 1290 L528 1240 L552 1240 L556 1290 Z', '#bfe3ea', { sw: 3 });
    for (const [x, y, c] of [[528, 1220, '#e8495f'], [552, 1214, '#f2c94c'], [540, 1200, '#e46f82']]) s += motivo('flor', x, y, 1, c);
    s += P('M612 1290 L624 1256 L656 1256 L668 1290 Z', '#f2b84a', { sw: 3 }) + E(640, 1256, 16, 6, '#8a4a1a', { sw: 2 }) + P('M626 1262 q14 10 28 0', null, { stroke: '#8a4a1a', sw: 4 }) + E(640, 1294, 40, 8, '#fbf5e8', { sw: 3 });
    s += E(835, 1290, 44, 14, '#fbf5e8') + E(835, 1280, 34, 14, '#7fae5a', { sw: 3 }) + C(820, 1274, 7, '#e8495f', { sw: 2 }) + C(846, 1272, 7, '#f2c94c', { sw: 2 });
    s += P('M964 1300 L960 1250 Q976 1236 990 1250 L994 1300 Z', '#ffb347', { sw: 3 }) + P('M990 1256 q16 4 4 26', null, { sw: 4 });
    for (const x of [410, 670]) { s += R(x - 6, 1250, 12, 40, '#fbf5e8', { sw: 3 }); const v = vela(x, 1250, t); if (noite) luz += v.luz.replace(/C\([^)]*\)/, ''); else s += P(`M${x} 1244 q5 -8 0 -14 q-5 6 0 14 Z`, '#ffcf5a', { sw: 2 }); }
    if (LARGO) {
      // aparador com bolo na redoma, pratos decorativos e jogo de tabuleiro guardado
      s += sombra(-480, 1466, 220) + R(-700, 1200, 440, 260, '#8a5530', { rx: 10 }) + R(-680, 1220, 130, 220, '#a8683a', { sw: 4 }) + R(-540, 1220, 130, 220, '#a8683a', { sw: 4 }) + R(-400, 1220, 120, 220, '#a8683a', { sw: 4 }) + [-615, -475, -340].map((x) => C(x, 1330, 7, '#e8b62e', { sw: 3 })).join('');
      s += E(-600, 1196, 70, 14, '#fbf5e8') + R(-640, 1140, 80, 50, '#fbe3ea', { rx: 8 }) + P('M-640 1150 Q-600 1170 -560 1150', null, { stroke: '#e46f82', sw: 5 }) + C(-600, 1132, 8, '#e8495f', { sw: 3 }) + P('M-660 1192 L-660 1130 Q-600 1060 -540 1130 L-540 1192', '#dff0f6', { op: 0.55, sw: 4 });
      s += R(-480, 1150, 160, 46, '#3a9ad9', { rx: 6, sw: 4 }) + R(-470, 1110, 150, 40, '#f2c94c', { rx: 6, sw: 4 }) + TXT(-395, 1137, 'JOGO DA VIDA ADULTA', 12, '#5a3420');
      s += vaso(-200, 1460, 1, '#6e9e52', '#c8955a');
      for (const [x, y, c] of [[-640, 820, '#3a9ad9'], [-500, 780, '#e8495f'], [-360, 820, '#7fae5a'], [-500, 940, '#f2c94c']]) s += C(x, y, 56, '#fbf5e8', { sw: 5 }) + C(x, y, 40, null, { stroke: c, sw: 6 }) + motivo('flor', x, y, 1.2, c);
      // arco para a cozinha: geladeira com ímãs e desenhos
      s += P('M1160 1460 L1160 860 Q1300 720 1440 860 L1440 1460 Z', '#e9d9b8') + P('M1160 1460 L1160 860 Q1300 720 1440 860 L1440 1460', null, { stroke: '#7a4a2a', sw: 16 });
      s += R(1200, 920, 160, 540, '#e8eef4', { rx: 16 }) + P('M1200 1120 L1360 1120', null, { sw: 4 }) + R(1340, 980, 8, 80, '#9aa6b5', SEM) + R(1340, 1150, 8, 100, '#9aa6b5', SEM);
      s += quadro(1220, 1150, 60, 70, '#fbf5e8', P('M1232 1206 L1248 1172 L1264 1206 Z', '#7fae5a', { sw: 2 }), '#fbf5e8', -5) + quadro(1290, 1200, 50, 50, '#fbf5e8', C(1315, 1225, 12, '#f2c94c', { sw: 2 }), '#fbf5e8', 6) + C(1240, 960, 9, '#e8495f', { sw: 3 }) + C(1300, 1000, 9, '#3a9ad9', { sw: 3 }) + R(1230, 1300, 80, 60, '#fbf5e8', { sw: 3 }) + TXT(1270, 1336, 'COMPRAS', 12, '#a8302c');
      s += R(1380, 1250, 40, 210, '#c8955a', { sw: 4 }) + R(1520, 1100, 240, 360, '#e8dcc8', { rx: 8 }) + quadro(1540, 600, 200, 260, '#fbf5e8', TXT(1640, 660, 'Lar', 40, '#a8302c') + TXT(1640, 720, 'doce', 40, '#4f7a3a') + TXT(1640, 780, 'lar', 40, '#233d8c'), '#8a5530', 2);
      s += vaso(1640, 1100, 0.8, '#e46f82', '#fbf5e8');
    }
    return { fundo: s, luzes: luz, interior: true };
  },

  banheiro({ hora, t, noite }) {
    let s = R(X0 - 10, -10, XW + 20, 1480, '#d6eef2');
    for (let y = 760; y < 1460; y += 70) for (let x = (LARGO ? -770 : 0); x < XF(); x += 70) s += R(x + 2, y + 2, 66, 66, (x / 70 + y / 70) % 2 ? '#fbffff' : '#bfe3ea', { sw: 2, stroke: '#a9d3dc' });
    s += R(X0 - 10, 740, XW + 20, 24, '#7fc6e0');
    s += janelaInterna(140, 380, 200, 260, hora, t, 'bh');
    // pia, espelho e escovas nas cores do elenco
    s += R(640, 380, 280, 340, '#dff0f6', { rx: 30 }) + R(630, 370, 300, 360, null, { stroke: '#e8b62e', sw: 12, rx: 36 }) + P('M680 440 l50 -40 M690 500 l90 -70', null, { stroke: '#ffffff', sw: 8, op: 0.8 });
    s += R(620, 1000, 320, 40, '#fbffff', { rx: 14 }) + P('M640 1040 L920 1040 L880 1160 L680 1160 Z', '#fbffff') + R(760, 1160, 40, 300, '#e6eef2') + P('M770 1000 L770 960 L810 960', null, { stroke: '#9aa6b5', sw: 10 });
    s += R(660, 940, 70, 60, '#7fc6e0', { rx: 10, sw: 4 });
    ['#e46f82', '#7a3a9a', '#d63a3a', '#4f7a3a', '#233d8c'].forEach((c, i) => { s += P(`M${672 + i * 11} 950 L${666 + i * 11} 880`, null, { stroke: c, sw: 7 }); });
    s += R(860, 950, 46, 50, '#fbf5e8', { rx: 10, sw: 4 }) + R(876, 930, 14, 20, '#e46f82', SEM);
    // banheira com espuma e patinho
    s += P('M60 1180 L560 1180 L540 1420 Q300 1460 80 1420 Z', '#fbffff') + R(40, 1160, 540, 40, '#fbffff', { rx: 20 }) + R(100, 1420, 30, 40, '#e8b62e', SEM) + R(490, 1420, 30, 40, '#e8b62e', SEM);
    for (const [x, y, r] of [[120, 1150, 40], [190, 1130, 50], [270, 1150, 42], [350, 1135, 48], [430, 1150, 40], [500, 1140, 36]]) s += C(x, y + 4 * Math.sin(t * 2 + x), r, '#ffffff', { sw: 4 });
    const px = 300 + 30 * Math.sin(t * 0.8);
    s += E(px, 1090, 36, 24, '#f6c23a') + C(px + 26, 1060, 18, '#f6c23a') + P(`M${f1(px + 42)} 1060 l16 4 l-16 6 Z`, '#f2a13a', { sw: 3 }) + C(px + 30, 1054, 4, CONTORNO, SEM);
    for (let i = 0; i < 4; i++) { const y = 1000 - ((t * 50 + i * 60) % 240), x = 160 + i * 90 + 20 * Math.sin(t + i); s += C(x, y, 12 + (i % 2) * 6, '#ffffff', { stroke: '#9ed3e0', sw: 3, op: 0.8 }); }
    // toalhas penduradas (uma de cada)
    s += R(360, 700, 220, 14, '#9aa6b5', { rx: 7 });
    for (const [x, c] of [[380, '#e46f82'], [450, '#7a3a9a'], [520, '#233d8c']]) s += P(`M${x} 708 L${x + 52} 708 L${x + 50} 880 L${x + 2} 880 Z`, c, { sw: 4 }) + P(`M${x + 2} 850 L${x + 50} 850`, null, { stroke: '#fbf5e8', sw: 6 });
    s += R(X0 - 10, 1460, XW + 20, 500, '#9ed3e0');
    for (let y = 1460, l = 0; y < 1960; y += 80, l++) for (let x = (LARGO ? -770 : 0) + (l % 2) * 40; x < XF(); x += 80) s += R(x, y, 40, 40, '#8ac6d6', SEM);
    s += E(540, 1700, 200, 50, '#e46f82') + E(540, 1700, 160, 36, null, { stroke: '#fbf5e8', sw: 5 });
    if (LARGO) {
      s += R(-660, 1080, 200, 380, '#fbffff', { rx: 20 }) + R(-680, 1040, 240, 60, '#fbffff', { rx: 20 }) + E(-560, 1340, 110, 50, '#fbffff') + R(-640, 880, 160, 160, '#fbffff', { rx: 10 }) + R(-570, 900, 16, 20, '#9aa6b5', { rx: 4 }) + R(-380, 1200, 140, 260, '#a8683a', { rx: 10 }) + vaso(-310, 1200, 0.6, '#6e9e52', '#fbf5e8');
      s += R(1160, 520, 30, 940, '#9aa6b5', SEM) + P('M1180 520 L1500 520', null, { stroke: '#9aa6b5', sw: 12 }) + P('M1200 530 L1480 530 L1470 1440 L1210 1440 Z', '#f2c4d0', { op: 0.9 });
      for (let x = 1240; x < 1480; x += 60) s += P(`M${x} 540 L${x} 1430`, null, { stroke: '#e8a4b8', sw: 4 });
      s += R(1560, 1100, 200, 360, '#fbf5e8', { rx: 10 }) + R(1580, 1120, 160, 150, '#e8495f', { rx: 6, sw: 4 }) + R(1580, 1290, 160, 150, '#3a9ad9', { rx: 6, sw: 4 });
    }
    let luz = '';
    if (noite) luz = C(780, 560, 300, '#fff3c0', { stroke: 'none', op: 0.16 });
    return { fundo: s, luzes: luz, interior: true };
  },

  quintal({ hora, t, noite }) {
    let s = ceu(hora, t, 1300, 'quin');
    s += R(X0 - 10, 960, XW + 20, 400, '#d8b48a') + P(`M${X0 - 10} 960 L${XF() + 10} 960`, null, { stroke: '#a8683a', sw: 14 });
    for (let x = (LARGO ? -740 : 0); x < XF(); x += 90) s += P(`M${x} 960 L${x} 1360`, null, { stroke: '#c49a6c', sw: 4 });
    s += arvore(120, 1340, 1.2, '#7fae5a') + arvore(960, 1340, 1.1, '#6e9e52');
    s += R(X0 - 10, 1340, XW + 20, 620, '#9ac36a');
    const r = rng(77);
    for (let i = 0; i < nEsc(36); i++) { const x = X0 + r() * XW, y = 1380 + r() * 560; s += P(`M${f1(x)} ${f1(y)} l-6 -16 M${f1(x)} ${f1(y)} l6 -18`, null, { stroke: '#7fae5a', sw: 4 }); }
    // varal com a roupa de cada um
    s += P('M220 900 L220 1360 M860 900 L860 1360', null, { stroke: '#8a5530', sw: 12 }) + P('M220 920 Q540 980 860 920', null, { sw: 4 });
    [['#e46f82', 'v'], ['#7a3a9a', 'c'], ['#d63a3a', 'c'], ['#4f7a3a', 'c'], ['#233d8c', 'capa']].forEach(([c, tp], i) => {
      const x = 290 + i * 125, y = 940 + 60 * 4 * ((x - 220) / 640) * (1 - (x - 220) / 640) * 0.5, b = 6 * Math.sin(t * 2.5 + i);
      if (tp === 'v') s += P(`M${x - 30} ${y} L${x + 30} ${y} L${x + 50 + b} ${y + 130} L${x - 50 + b} ${y + 130} Z`, c, { sw: 4 });
      else if (tp === 'capa') s += P(`M${x - 40} ${y} L${x + 40} ${y} L${x + 54 + b} ${y + 160} L${x - 54 + b} ${y + 160} Z`, c, { sw: 4 }) + P(`M${x - 54 + b} ${y + 150} L${x + 54 + b} ${y + 150}`, null, { stroke: '#e8b62e', sw: 8 });
      else s += P(`M${x - 34} ${y} L${x + 34} ${y} L${x + 54} ${y + 30} L${x + 36} ${y + 44} L${x + 30 + b} ${y + 110} L${x - 30 + b} ${y + 110} L${x - 36} ${y + 44} L${x - 54} ${y + 30} Z`, c, { sw: 4 });
      s += R(x - 6, y - 10, 12, 20, '#f2c94c', { sw: 2.5 });
    });
    // churrasqueira e horta
    s += R(800, 1380, 220, 160, '#b8502c') + R(780, 1350, 260, 40, '#8a3a20', { rx: 6 }) + R(880, 1200, 60, 160, '#b8502c');
    for (let i = 0; i < 3; i++) { const y = 1180 - ((t * 60 + i * 50) % 160); s += C(910 + 14 * Math.sin(t + i), y, 22 + i * 4, '#d8d8e0', { stroke: 'none', op: 0.6 }); }
    s += R(60, 1420, 320, 90, '#8a5530', { rx: 8 });
    for (let i = 0; i < 5; i++) s += P(`M${100 + i * 60} 1420 Q${90 + i * 60} 1370 ${100 + i * 60} 1340 Q${115 + i * 60} 1380 ${100 + i * 60} 1420 Z`, '#4f8a3a', { sw: 3 }) + C(100 + i * 60, 1350, 9, i % 2 ? '#e8495f' : '#f2a13a', { sw: 3 });
    // piscininha de plástico
    s += E(540, 1700, 220, 66, '#3a9ad9') + E(540, 1690, 190, 48, '#7fd3f7', { sw: 4 }) + P(`M400 ${1690 + 4 * Math.sin(t * 2)} Q470 ${1680 - 4 * Math.sin(t * 2)} 540 ${1690 + 4 * Math.sin(t * 2)} T680 1690`, null, { stroke: '#bfefff', sw: 4 });
    let luz = '';
    if (LARGO) {
      // rede entre árvores e casinha de cachorro
      s += arvore(-640, 1340, 1.2, '#7fae5a') + arvore(-200, 1340, 1.1, '#6e9e52') + P('M-610 1140 Q-420 1300 -230 1140 Q-420 1250 -610 1140 Z', '#e8495f') + P('M-560 1170 Q-420 1270 -280 1170', null, { stroke: '#f2c94c', sw: 8 });
      s += R(1200, 1320, 260, 200, '#e8b62e') + P('M1180 1330 L1330 1220 L1480 1330 Z', '#a8302c') + P('M1290 1520 L1290 1420 Q1330 1380 1370 1420 L1370 1520 Z', '#5a3420') + TXT(1330, 1300, 'REX', 34, '#fbf5e8');
      s += R(1560, 1300, 220, 30, '#a8683a', { rx: 6 }) + R(1580, 1330, 16, 120, '#8a5530', SEM) + R(1744, 1330, 16, 120, '#8a5530', SEM) + R(1640, 1250, 40, 50, '#fbf5e8', { rx: 6, sw: 4 });
      const cd = cordao(-740, 1820, 880, 40, t, noite); s += cd.s; luz += cd.luz;
    }
    if (noite) luz += C(910, 1360, 160, '#ffb347', { stroke: 'none', op: 0.25 });
    return { fundo: s, luzes: luz };
  },
};

Object.defineProperty(CENARIOS, 'quarto_rosalie', { value: (o) => CENARIOS.quarto_penelope(o), enumerable: false }); // nome antigo
Object.defineProperty(CENARIOS, 'quarto_gamer', { value: (o) => CENARIOS.quarto_morgana(o), enumerable: false }); // nome antigo

const PADRAO_HORA = { acampamento: 'noite', portal: 'noite', arraial: 'noite', salao_de_festa: 'noite', cemiterio: 'noite', telhado: 'noite' };
const DESCRICOES = {
  vila: 'Praça do vilarejo com moinho, torre e casinhas (cenário padrão da "cidade").',
  prefeitura: 'Fachada da prefeitura com quadro de decretos: onde a lei absurda é anunciada.',
  mercado: 'Feira com barracas listradas, frutas e bandeirolas.',
  estrada: 'Estrada de terra com castelo no morro e placa: começo de viagem.',
  floresta: 'Floresta com cogumelos e trilha (à noite, vagalumes).',
  acampamento: 'Clareira com barraca e fogueira animada (padrão: noite).',
  taverna: 'Interior de taverna: balcão, barris, lampiões.',
  masmorra: 'Masmorra de pedra com grade e tochas animadas.',
  castelo: 'Sala do trono com tapete vermelho, estandartes e janelas.',
  biblioteca: 'Biblioteca com estantes, escada e mesa com vela (Penélope cronista / Augusto estudando).',
  casa: 'Sala de casa: sofá, janela com cortina, quadro e abajur (cenas com a família).',
  quarto: 'Quarto com cama, criado-mudo e estrelinhas na parede (cenas de pijama).',
  campo_de_treino: 'Campo de treino com bonecos de palha, alvo e suporte de armas (cenas de exercício).',
  portal: 'Rua à noite com portal azul girando (Damião e seus "portais").',
  praia: 'Praia com ondas animadas, coqueiro, guarda-sol e toalha (roupa praia).',
  arraial: 'Arraial de festa junina: bandeirinhas, barraquinhas e fogueira animada (padrão: noite; roupa festa_junina).',
  sala_de_prova: 'Sala de prova com lousa, carteiras e relógio correndo (o pesadelo/o sonho do Augusto concurseiro).',
  cozinha: 'Cozinha com azulejos, fogão com panela fumegando e armários (roupa chef).',
  inverno: 'Vila na neve com boneco de neve, pinheiros e neve caindo (roupa inverno).',
  salao_de_festa: 'Salão de baile com lustre, cortinas, chão xadrez e mesa de doces (padrão: noite; roupa gala).',
  tribunal: 'Tribunal da cidade: bancada do juiz com "LEI Nº 1", brasão com balança e plateia (julgar a lei absurda).',
  cemiterio: 'Cemitério fofo-assustador: lápides, mausoléu, abóboras acesas, névoa e fantasminhas (padrão: noite; a cara da Morgana).',
  telhado: 'Telhado com a cidade ao fundo, chaminé, antena e varal (padrão: noite; o lugar do Damião imponente).',
  parque: 'Parque com lago e patinho, balanço, banco, postes e vagalumes à noite.',
  rua_comercial: 'Rua do comércio: padaria, farmácia, sebo e lan house, com letreiros que acendem à noite.',
  quarto_morgana: 'Quarto da Morgana: luas e estrelas, estrelinhas que brilham no teto, cama com gatinho dormindo, pelúcias, setup gamer roxo com gabinete de orelhinhas e LED, fone de gatinho, cadeira de gatinho e luzinhas.',
  quarto_penelope: 'Quarto da Penélope: corações, cama de dossel com ursinho e portátil rosa, setup gamer pastel (jogo de fazendinha, gabinete branco, cadeira de coração), headset de coelhinho, varal de fotos e máquina de escrever de cronista (16:9).',
  quarto_kenji: 'Quarto do Kenji, gamer e nerd caótico: neon PLAYER 1 piscando, ventilador com camiseta girando, quadro do PLANO INFALÍVEL Nº 47, monitores, teclado RGB sem uma tecla, pirâmide de latinhas, miojo, ninho de cabos e troféu 1º LUGAR*.',
  quarto_augusto: 'Quarto do Augusto, concurseiro gamer: calendário riscado até a PROVA, edital no monitor e jogo PAUSADO no outro, fichários por matéria, pomodoro, jogos em ordem alfabética, café e cama impecável.',
  fachada_casa: 'Frente da casa da turma: porta azul nº 5 com campainha, janelas com flores, caixa de correio e cerca (perfeita para entregas).',
  sala_de_estar: 'Sala de estar dos cinco gamers: sofá com almofadas na cor de cada um e gatinho no encosto, TV com corrida em tela dividida, controles de todas as cores, quadro de RECORDES da casa, pufe com pipoca (16:9: estante, poltrona e o hall com sapateira, cabideiro e a porta nº 5).',
  sala_de_jantar: 'Sala de jantar: mesa posta para os cinco (cadeiras nas cores de cada um), toalha de renda, feijoada fumegando, pudim, lustre de velas, retrato da família com a marca de cada um e cristaleira com o troféu da noite de jogos (16:9: aparador com bolo e arco para a cozinha).',
  banheiro: 'Banheiro: banheira com espuma e patinho, escovas e toalhas nas cores do elenco, espelho dourado.',
  quintal: 'Quintal: varal com a roupa de cada um, churrasqueira fumegando, horta e piscininha (no 16:9, rede e casinha do cachorro).',
  quarto_damiao: 'Quarto do Damião: azul e dourado, faixa preta de karatê emoldurada, medalhas e placa OSS!, janela do SISTEMA flutuando, setup gamer de trono, berimbau, pandeiro e fitinhas na janela (16:9: kimono, TV com chefe, troféus).',
};

/** Desenha só o cenário. @returns {string} <svg> 1080x1920 */
function cenario(nome, o = {}) {
  const fn = CENARIOS[nome];
  if (!fn) throw new Error(`Cenário "${nome}" não existe. Opções: ${Object.keys(CENARIOS).join(', ')}`);
  const hora = o.hora || PADRAO_HORA[nome] || 'dia';
  const t = o.t || 0;
  const largo = o.formato === '16:9';
  [X0, XW, LARGO] = largo ? [-EXT, W + 2 * EXT, true] : [0, W, false];
  try {
    LUA = '';
    const r = fn({ hora, t, noite: hora === 'noite' });
    const tinta = hora === 'noite' ? TINTA.noite(r.interior ? 0.28 : 0.48) : (TINTA[hora] || TINTA.dia)();
    return { fundo: r.fundo, tinta: r.escuro ? '' : tinta, luzes: (hora === 'noite' ? LUA : '') + (r.luzes || '') };
  } finally { [X0, XW, LARGO] = [0, W, false]; }
}
function cenarioSVG(nome, o = {}) {
  const c = cenario(nome, o);
  if (o.formato === '16:9') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VISTA16.x} ${VISTA16.y} ${VISTA16.w} ${VISTA16.h}" width="1920" height="1080">${c.fundo}${c.tinta}${c.luzes}</svg>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${c.fundo}${c.tinta}${c.luzes}</svg>`;
}

module.exports = { cenario, cenarioSVG, CENARIOS, DESCRICOES, PADRAO_HORA, W, H, CHAO, EXT, VISTA16 };
