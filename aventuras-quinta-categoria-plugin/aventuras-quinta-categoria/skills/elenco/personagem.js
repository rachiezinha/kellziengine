// Desenha os personagens do elenco fixo em SVG plano (estilo chibi, contorno marrom, cores chapadas).
// Sem dependências. Cada personagem é uma figura de 400 x 680 com os pés em (200, 665).
'use strict';
const fs = require('fs');
const path = require('path');

const DADOS = path.join(__dirname, 'dados');
const lerJSON = (f) => JSON.parse(fs.readFileSync(path.join(DADOS, f), 'utf8'));

const CONTORNO = '#3b2418';
const LW = 5.5; // espessura do contorno
const LARGURA = 400, ALTURA = 680, PE_X = 200, PE_Y = 665;

// ---------- utilidades ----------
const f1 = (n) => Math.round(n * 10) / 10;
const rad = (g) => (g * Math.PI) / 180;
function attrs(o) {
  return Object.entries(o)
    .filter(([, v]) => v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}="${v}"`)
    .join(' ');
}
const P = (d, fill, extra = {}) =>
  `<path ${attrs({ d, fill: fill || 'none', stroke: extra.stroke === undefined ? CONTORNO : extra.stroke, 'stroke-width': extra.sw === undefined ? LW : extra.sw, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', opacity: extra.op, transform: extra.tf })}/>`;
const E = (cx, cy, rx, ry, fill, extra = {}) =>
  `<ellipse ${attrs({ cx: f1(cx), cy: f1(cy), rx: f1(rx), ry: f1(ry), fill: fill || 'none', stroke: extra.stroke === undefined ? CONTORNO : extra.stroke, 'stroke-width': extra.sw === undefined ? LW : extra.sw, opacity: extra.op, transform: extra.tf })}/>`;
const C = (cx, cy, r, fill, extra = {}) => E(cx, cy, r, r, fill, extra);
const R0 = (x, y, w, h, fill, rx = 10, sw = 4.5) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${CONTORNO}" stroke-width="${sw}"/>`;
const espelhoX = (d) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${f1(400 - parseFloat(x))} ${y}`);

function escurecer(hex, k = 0.78) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k), g = Math.round(((n >> 8) & 255) * k), b = Math.round((n & 255) * k);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}
function clarear(hex, k = 0.35) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * k));
  return '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1);
}

// Caminho "nuvem": liga pontos com arcos para fora (cachos, copas de árvore, nuvens).
function nuvemPontos(pts, fator = 0.62, fechar = true) {
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const n = fechar ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const r = Math.max(dist * fator, dist / 2 + 0.01);
    d += ` A${f1(r)} ${f1(r)} 0 0 1 ${f1(b[0])} ${f1(b[1])}`;
  }
  return d + (fechar ? ' Z' : '');
}
function nuvemElipse(cx, cy, rx, ry, n, a0 = 0, a1 = 360, jitter = 0) {
  const pts = [];
  const cheio = a1 - a0 >= 360;
  const passos = cheio ? n : n;
  for (let i = 0; i <= passos - (cheio ? 1 : 0); i++) {
    const a = rad(a0 + ((a1 - a0) * i) / passos);
    const j = jitter ? 1 + jitter * Math.sin(i * 2.7) : 1;
    pts.push([cx + rx * j * Math.cos(a), cy + ry * j * Math.sin(a)]);
  }
  return pts;
}

// Contorno ondulado: ondas suaves alternando para fora e para dentro (cabelo cacheado ondulado).
function onda(cx, cy, rx, ry, n, amp) {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a0 = rad((360 * i) / n), a1 = rad((360 * (i + 1)) / n), am = (a0 + a1) / 2;
    const p0 = [cx + rx * Math.cos(a0), cy + ry * Math.sin(a0)];
    const p1 = [cx + rx * Math.cos(a1), cy + ry * Math.sin(a1)];
    const out = i % 2 ? -0.35 : 1;
    const cm = [cx + (rx + amp * 2 * out) * Math.cos(am), cy + (ry + amp * 2 * out) * Math.sin(am)];
    if (!i) d += `M${f1(p0[0])} ${f1(p0[1])}`;
    d += ` Q${f1(cm[0])} ${f1(cm[1])} ${f1(p1[0])} ${f1(p1[1])}`;
  }
  return d + ' Z';
}

// Curva suave passando pelos pontos (Catmull-Rom convertida em Bézier).
function suave(pts, fechar = false) {
  const n = pts.length;
  const pt = (i) => (fechar ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  let d = `M${f1(pts[0][0])} ${f1(pts[0][1])}`;
  const fim = fechar ? n : n - 1;
  for (let i = 0; i < fim; i++) {
    const p0 = pt(i - 1), p1 = pt(i), p2 = pt(i + 1), p3 = pt(i + 2);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${f1(c1[0])} ${f1(c1[1])} ${f1(c2[0])} ${f1(c2[1])} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d + (fechar ? ' Z' : '');
}

// Mecha ondulada em S que afina e termina num cachinho virado para dentro (k = -1 vira p/ esquerda, 1 p/ direita).
function mechaS(x, y, h, w, k, cor, luz) {
  const n = 10, esq = [], dir = [], meio = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const cx = x + k * 9 * Math.sin(t * Math.PI * 1.6);
    const cy = y + t * h;
    const lw = (w / 2) * (1 - 0.3 * t);
    esq.push([cx - lw, cy]);
    dir.push([cx + lw, cy]);
    meio.push([cx + k * lw * 0.25, cy]);
  }
  const ult = meio[n];
  // cachinho: a ponta enrola para o lado k
  const ponta = [[ult[0] + k * 4, ult[1] + 18], [ult[0] + k * 18, ult[1] + 12], [ult[0] + k * 20, ult[1] - 2]];
  const contorno = k > 0 ? [...esq, ...ponta, ...dir.reverse()] : [...dir, ...ponta, ...esq.reverse()];
  const corpo = `<path d="${suave(contorno, true)}" fill="${cor}" stroke="${CONTORNO}" stroke-width="${LW}" stroke-linejoin="round"/>`;
  const reflexo = `<path d="${suave(meio.slice(1, 7))}" fill="none" stroke="${luz}" stroke-width="5" stroke-linecap="round"/>`;
  return corpo + reflexo;
}

// ---------- dados ----------
let _cache = null;
function dados() {
  if (!_cache) {
    const personagens = lerJSON('personagens.json');
    // NPCs (figurantes fixos da cidade) ficam em npcs.json e usam exatamente o mesmo modelo
    if (fs.existsSync(path.join(DADOS, 'npcs.json'))) for (const [k, v] of Object.entries(lerJSON('npcs.json'))) if (!k.startsWith('_')) personagens[k] = { ...v, npc: 'cidade' };
    // NPCs de RPG (taverna, forja, guilda...) em npcs_rpg.json, mesmo modelo
    if (fs.existsSync(path.join(DADOS, 'npcs_rpg.json'))) for (const [k, v] of Object.entries(lerJSON('npcs_rpg.json'))) if (!k.startsWith('_')) personagens[k] = { ...v, npc: 'rpg' };
    _cache = { personagens, roupas: lerJSON('roupas.json') };
  }
  return _cache;
}
function recarregar() { _cache = null; }

function mesclar(a, b) {
  if (b === null) return null;
  if (typeof a !== 'object' || a === null || typeof b !== 'object' || Array.isArray(b)) return b === undefined ? a : b;
  const out = { ...a };
  for (const k of Object.keys(b)) out[k] = mesclar(a[k], b[k]);
  return out;
}
function resolverCores(obj, pers) {
  if (typeof obj === 'string') {
    if (obj === '@assinatura') return pers.assinatura;
    if (obj === '@assinatura2') return pers.assinatura2;
    if (obj === '@pele') return pers.pele;
    if (obj === '@cabelo') return pers.cabelo.cor;
    return obj;
  }
  if (Array.isArray(obj)) return obj.map((v) => resolverCores(v, pers));
  if (obj && typeof obj === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(obj)) if (!k.startsWith('_')) o[k] = resolverCores(v, pers);
    return o;
  }
  return obj;
}

// Monta a roupa final: nome de roupas.json (ou objeto), + ajustes do personagem, + ajustes da chamada, - camadas removidas.
function montarRoupa(pers, idPers, roupa, ajustes, remover) {
  const { roupas } = dados();
  let base;
  if (!roupa || roupa === 'padrao') base = pers.roupa_padrao;
  else if (typeof roupa === 'string') {
    if (!roupas[roupa]) throw new Error(`Roupa "${roupa}" não existe. Opções: ${Object.keys(roupas).filter((k) => !k.startsWith('_')).join(', ')}`);
    base = roupas[roupa];
  } else base = roupa;
  let r = mesclar({}, base);
  const nomeRoupa = typeof roupa === 'string' ? roupa : 'padrao';
  if (pers.ajustes_de_roupa && pers.ajustes_de_roupa[nomeRoupa]) r = mesclar(r, pers.ajustes_de_roupa[nomeRoupa]);
  if (ajustes) r = mesclar(r, ajustes);
  for (const k of remover || []) delete r[k];
  return resolverCores(r, pers);
}

// ---------- expressões ----------
const EXPRESSOES = {
  neutro: { olhos: 'normal', boca: 'sorriso' },
  feliz: { olhos: 'normal', boca: 'aberta' },
  rindo: { olhos: 'feliz', boca: 'riso' },
  surpreso: { olhos: 'arregalado', boca: 'o', sobr: 'alta' },
  bravo: { olhos: 'normal', boca: 'bravo', sobr: 'brava', efeitos: ['raiva'] },
  triste: { olhos: 'normal', boca: 'triste', sobr: 'triste', efeitos: ['lagrima'] },
  chorando: { olhos: 'fechado_triste', boca: 'chorando', sobr: 'triste', efeitos: ['cascata'] },
  apaixonado: { olhos: 'coracao', boca: 'aberta', efeitos: ['vergonha'] },
  maravilhado: { olhos: 'estrela', boca: 'aberta', efeitos: ['brilhos'] },
  convencido: { olhos: 'semicerrado', boca: 'lado', sobr: 'uma_alta' },
  sereno: { olhos: 'fechado', boca: 'sorriso' },
  assustado: { olhos: 'arregalado', boca: 'ondulada', sobr: 'triste', efeitos: ['gota'] },
  confuso: { olhos: 'confuso', boca: 'ondulada', sobr: 'uma_alta', efeitos: ['gota'] },
  tedio: { olhos: 'semicerrado', boca: 'reta' },
  descolado: { olhos: 'oculos_escuros', boca: 'lado', efeitos: ['brilhos'] },
  envergonhado: { olhos: 'feliz', boca: 'ondulada', efeitos: ['vergonha', 'gota'] },
  determinado: { olhos: 'normal', boca: 'lado', sobr: 'brava', efeitos: ['brilhos'] },
  tonto: { olhos: 'espiral', boca: 'ondulada' },
  dormindo: { olhos: 'fechado', boca: 'o_pequeno', efeitos: ['zzz'] },
  gritando: { olhos: 'fechado_forte', boca: 'grito', sobr: 'brava', efeitos: ['impacto'] },
};

const EYE_L = [157, 224], EYE_R = [243, 224];

function olho(cx, cy, tipo, cor, pele, lado) {
  const s = [];
  if (tipo === 'normal' || tipo === 'semicerrado' || tipo === 'confuso' || tipo === 'arregalado') {
    const grande = tipo === 'arregalado';
    const rx = 25, ry = 29;
    s.push(E(cx, cy, rx, ry, '#ffffff', { sw: 4.5 }));
    if (grande) {
      s.push(E(cx, cy + 2, 12, 14, cor, { stroke: 'none' }));
      s.push(C(cx - 4, cy - 3, 4.5, '#ffffff', { stroke: 'none' }));
    } else {
      const pr = tipo === 'confuso' && lado > 0 ? 0.72 : 1;
      s.push(E(cx + lado * 1, cy + 3, 19.5 * pr, 23.5 * pr, cor, { stroke: 'none' }));
      s.push(E(cx - 6, cy - 7, 7.5 * pr, 8.5 * pr, '#ffffff', { stroke: 'none' }));
      s.push(C(cx + 8, cy + 11, 3.6 * pr, '#ffffff', { stroke: 'none' }));
    }
    if (tipo === 'semicerrado') {
      s.push(P(`M${cx - 32} ${cy - 36} L${cx + 32} ${cy - 36} L${cx + 32} ${cy - 3} Q${cx} ${cy + 4} ${cx - 32} ${cy - 3} Z`, pele, { stroke: 'none' }));
      s.push(P(`M${cx - 26} ${cy - 3} Q${cx} ${cy + 3} ${cx + 26} ${cy - 3}`, null, { sw: 5 }));
    }
    return s.join('');
  }
  if (tipo === 'feliz') return P(`M${cx - 20} ${cy + 8} Q${cx} ${cy - 18} ${cx + 20} ${cy + 8}`, null, { sw: 6.5 });
  if (tipo === 'fechado') return P(`M${cx - 20} ${cy} Q${cx} ${cy + 14} ${cx + 20} ${cy}`, null, { sw: 6 });
  if (tipo === 'fechado_triste') return P(`M${cx - 20} ${cy + 4} Q${cx} ${cy - 6} ${cx + 20} ${cy + 4}`, null, { sw: 6 });
  if (tipo === 'fechado_forte') {
    const d = lado < 0 ? `M${cx - 20} ${cy - 12} L${cx + 14} ${cy} L${cx - 20} ${cy + 12}` : `M${cx + 20} ${cy - 12} L${cx - 14} ${cy} L${cx + 20} ${cy + 12}`;
    return P(d, null, { sw: 6.5 });
  }
  if (tipo === 'estrela') {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 11 : 27, a = rad(-90 + i * 36);
      d += (i ? 'L' : 'M') + f1(cx + r * Math.cos(a)) + ' ' + f1(cy + r * Math.sin(a)) + ' ';
    }
    return P(d + 'Z', '#f6c23a', { sw: 4.5 }) + C(cx - 5, cy - 5, 4, '#fff7d6', { stroke: 'none' });
  }
  if (tipo === 'coracao') {
    const d = `M${cx} ${cy + 22} C${cx - 34} ${cy} ${cx - 26} ${cy - 26} ${cx} ${cy - 12} C${cx + 26} ${cy - 26} ${cx + 34} ${cy} ${cx} ${cy + 22} Z`;
    return P(d, '#e8495f', { sw: 4.5 }) + E(cx - 9, cy - 8, 5, 4, '#ffc2cb', { stroke: 'none' });
  }
  if (tipo === 'espiral') {
    let d = `M${cx} ${cy}`;
    for (let i = 1; i <= 26; i++) { const a = i * 0.55 * lado, r = i * 0.95; d += ` L${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`; }
    return E(cx, cy, 25, 29, '#ffffff', { sw: 4.5 }) + P(d, null, { sw: 4 });
  }
  return '';
}

function boca(tipo, abertura) {
  const x = 200, y = 268;
  if (typeof abertura === 'number' && abertura > 0.08) {
    const h = 6 + 24 * Math.min(1, abertura), w = 13 + 5 * Math.min(1, abertura);
    return P(`M${x - w} ${y - 4} Q${x} ${y - 7} ${x + w} ${y - 4} Q${x + w * 0.8} ${y - 4 + h} ${x} ${y - 4 + h} Q${x - w * 0.8} ${y - 4 + h} ${x - w} ${y - 4} Z`, '#7a2a24', { sw: 4.5 }) +
      (h > 14 ? E(x, y - 4 + h - 5, w * 0.55, 4.5, '#ef7f86', { stroke: 'none' }) : '');
  }
  switch (tipo) {
    case 'sorriso': return P(`M${x - 13} ${y - 5} Q${x} ${y + 9} ${x + 13} ${y - 5}`, null, { sw: 5 });
    case 'aberta': return P(`M${x - 17} ${y - 6} Q${x} ${y - 9} ${x + 17} ${y - 6} Q${x + 14} ${y + 20} ${x} ${y + 20} Q${x - 14} ${y + 20} ${x - 17} ${y - 6} Z`, '#7a2a24', { sw: 4.5 }) + E(x, y + 14, 9, 5, '#ef7f86', { stroke: 'none' });
    case 'riso': return P(`M${x - 24} ${y - 9} Q${x} ${y - 13} ${x + 24} ${y - 9} Q${x + 20} ${y + 28} ${x} ${y + 28} Q${x - 20} ${y + 28} ${x - 24} ${y - 9} Z`, '#7a2a24', { sw: 4.5 }) + P(`M${x - 19} ${y - 7} L${x + 19} ${y - 7} L${x + 17} ${y} L${x - 17} ${y} Z`, '#ffffff', { stroke: 'none' }) + E(x, y + 20, 12, 6, '#ef7f86', { stroke: 'none' });
    case 'o': return E(x, y + 4, 10, 13, '#7a2a24', { sw: 4.5 });
    case 'o_pequeno': return E(x, y + 2, 6, 7, '#7a2a24', { sw: 4 });
    case 'reta': return P(`M${x - 11} ${y} L${x + 11} ${y}`, null, { sw: 5 });
    case 'triste': return P(`M${x - 12} ${y + 6} Q${x} ${y - 6} ${x + 12} ${y + 6}`, null, { sw: 5 });
    case 'bravo': return P(`M${x - 14} ${y + 6} Q${x} ${y - 4} ${x + 14} ${y + 6} Z`, '#7a2a24', { sw: 4.5 });
    case 'lado': return P(`M${x - 13} ${y + 1} Q${x + 2} ${y + 7} ${x + 15} ${y - 7}`, null, { sw: 5 });
    case 'ondulada': return P(`M${x - 16} ${y + 2} q4 -6 8 0 t8 0 t8 0 t8 0`, null, { sw: 4.5 });
    case 'chorando': return P(`M${x - 20} ${y + 12} Q${x} ${y - 12} ${x + 20} ${y + 12} Z`, '#7a2a24', { sw: 4.5 });
    case 'grito': return P(`M${x - 22} ${y - 8} Q${x} ${y - 14} ${x + 22} ${y - 8} L${x + 14} ${y + 26} Q${x} ${y + 32} ${x - 14} ${y + 26} Z`, '#7a2a24', { sw: 4.5 }) + E(x, y + 20, 10, 6, '#ef7f86', { stroke: 'none' });
    default: return '';
  }
}

function sobrancelhas(tipo, cor) {
  if (!tipo) return '';
  const o = { sw: 6.5, stroke: cor };
  const [lx, ly] = EYE_L, [rx] = EYE_R;
  const y = ly - 44;
  switch (tipo) {
    case 'brava': return P(`M${lx - 20} ${y - 4} L${lx + 18} ${y + 8}`, null, o) + P(`M${rx + 20} ${y - 4} L${rx - 18} ${y + 8}`, null, o);
    case 'triste': return P(`M${lx - 20} ${y + 8} L${lx + 18} ${y - 4}`, null, o) + P(`M${rx + 20} ${y + 8} L${rx - 18} ${y - 4}`, null, o);
    case 'alta': return P(`M${lx - 18} ${y - 2} Q${lx} ${y - 14} ${lx + 18} ${y - 4}`, null, o) + P(`M${rx - 18} ${y - 4} Q${rx} ${y - 14} ${rx + 18} ${y - 2}`, null, o);
    case 'uma_alta': return P(`M${lx - 18} ${y + 4} L${lx + 18} ${y + 4}`, null, o) + P(`M${rx - 18} ${y - 4} Q${rx} ${y - 16} ${rx + 18} ${y - 4}`, null, o);
    default: return '';
  }
}

function efeitos(lista, t) {
  const s = [];
  for (const ef of lista || []) {
    if (ef === 'lagrima') s.push(P(`M${EYE_L[0] - 10} 252 Q${EYE_L[0] - 18} 270 ${EYE_L[0] - 10} 276 Q${EYE_L[0] - 2} 270 ${EYE_L[0] - 10} 252 Z`, '#8fd3f4', { sw: 3.5 }));
    if (ef === 'cascata') for (const x of [EYE_L[0] - 4, EYE_R[0] + 4]) s.push(P(`M${x - 8} 236 L${x - 10} 300 Q${x} 310 ${x + 10} 300 L${x + 8} 236 Z`, '#8fd3f4', { sw: 3.5, op: 0.9 }));
    if (ef === 'gota') s.push(P(`M318 140 Q302 170 312 182 Q326 190 332 172 Q332 158 318 140 Z`, '#bfe8fb', { sw: 4 }));
    if (ef === 'vergonha') for (const x of [128, 272]) for (const k of [-12, 0, 12]) s.push(P(`M${x + k - 4} 256 L${x + k + 4} 248`, null, { stroke: '#e8495f', sw: 3.5 }));
    if (ef === 'raiva') s.push(P('M300 120 q10 -2 12 -12 M320 110 q2 10 12 12 M300 136 q10 2 12 12 M320 146 q2 -10 12 -12', null, { stroke: '#d63a3a', sw: 5.5 }));
    if (ef === 'brilhos') {
      const pulso = 1 + 0.15 * Math.sin((t || 0) * 6);
      for (const [x, y, r] of [[330, 108, 18], [352, 150, 10], [62, 120, 11]]) {
        const k = r * pulso;
        s.push(P(`M${x} ${y - k} Q${x} ${y} ${x + k} ${y} Q${x} ${y} ${x} ${y + k} Q${x} ${y} ${x - k} ${y} Q${x} ${y} ${x} ${y - k} Z`, '#f6c23a', { sw: 3 }));
      }
    }
    if (ef === 'zzz') s.push(`<text x="300" y="120" font-family="Arial Rounded MT Bold,Arial,sans-serif" font-weight="bold" font-size="40" fill="#6b7fb0">z<tspan font-size="30" dy="-22">z</tspan></text>`);
    if (ef === 'impacto') for (const [x1, y1, x2, y2] of [[50, 160, 22, 140], [44, 200, 14, 200], [350, 160, 378, 140], [356, 200, 386, 200]]) s.push(P(`M${x1} ${y1} L${x2} ${y2}`, null, { sw: 5 }));
  }
  return s.join('');
}

// ---------- cabelos ----------
const CABELOS = {
  cacheado_longo(c, sombra) {
    // Volume único com contorno em ondas suaves (até o quadril), sombra interna perto do pescoço,
    // linhas de definição em S, franja em ondas, mechas da frente curtas e brilho no topo.
    const fundo = escurecer(c, 0.78), luz = clarear(c, 0.28), linha = escurecer(c, 0.62);
    const massa = [[200, 84], [262, 92], [312, 128], [338, 182], [348, 230], [336, 258], [360, 302], [344, 336], [366, 382], [346, 414],
      [360, 456], [332, 490], [304, 472], [278, 496], [250, 474], [150, 474], [122, 496], [96, 472], [68, 490], [40, 456],
      [54, 414], [34, 382], [56, 336], [40, 302], [64, 258], [52, 230], [62, 182], [88, 128], [138, 92]];
    const sombraInterna = `<path d="${suave([[112, 236], [200, 226], [288, 236], [306, 330], [296, 430], [200, 452], [104, 430], [94, 330]], true)}" fill="${fundo}"/>`;
    const def = [
      [[74, 250], [62, 292], [78, 330], [64, 372], [80, 410], [70, 450]],
      [[326, 250], [338, 292], [322, 330], [336, 372], [320, 410], [330, 450]],
      [[100, 300], [92, 340], [104, 380], [94, 420]],
      [[300, 300], [308, 340], [296, 380], [306, 420]],
    ].map((pts) => `<path d="${suave(pts)}" fill="none" stroke="${linha}" stroke-width="4.5" stroke-linecap="round"/>`).join('');
    const reflexos = [
      [[70, 296], [64, 322], [72, 346]], [[330, 296], [336, 322], [328, 346]], [[64, 428], [60, 450]], [[336, 428], [340, 450]],
    ].map((pts) => `<path d="${suave(pts)}" fill="none" stroke="${luz}" stroke-width="5" stroke-linecap="round"/>`).join('');
    const tras = `<path d="${suave(massa, true)}" fill="${c}" stroke="${CONTORNO}" stroke-width="${LW}" stroke-linejoin="round"/>` + sombraInterna + def + reflexos;
    const d = 'M84 252 C66 150 118 84 200 84 C282 84 334 150 316 252 ' +
      'C312 230 306 206 296 192 C292 176 280 164 266 170 C272 182 270 192 262 196 ' +
      'C254 176 240 160 222 164 C230 176 228 188 220 192 C210 172 192 160 174 168 ' +
      'C182 178 180 190 172 194 C162 174 144 164 128 174 C124 190 112 204 106 214 C98 226 90 240 84 252 Z';
    const brilho = P('M128 128 C150 108 176 100 196 100', null, { stroke: luz, sw: 7 }) + P('M214 100 C240 102 262 112 276 126', null, { stroke: luz, sw: 7 }) +
      P('M150 140 C162 128 176 122 186 120 M232 122 C246 126 256 132 262 140', null, { stroke: luz, sw: 4, op: 0.8 });
    const frente = mechaS(98, 160, 170, 48, 1, c, luz) + mechaS(302, 160, 170, 48, -1, c, luz) + P(d, c) + brilho;
    return { tras, frente };
  },
  liso_longo(c, sombra) {
    const tras = P('M90 210 C78 118 140 86 200 86 C260 86 322 118 310 210 L334 470 L312 486 L292 470 L270 488 L248 470 L226 486 L200 470 L174 486 L152 470 L130 488 L108 470 L88 486 L66 470 Z', c);
    const frente = P('M86 222 C80 116 140 88 200 88 C260 88 320 116 314 222 L298 222 L292 168 L272 184 L258 158 L238 180 L218 156 L198 182 L178 158 L160 182 L144 160 L124 186 L104 222 Z', c) +
      P('M88 186 L114 196 L120 366 L100 378 L80 360 Z', c) + P(espelhoX('M88 186 L114 196 L120 366 L100 378 L80 360 Z'), c) +
      P('M150 112 q30 -8 60 -4', null, { stroke: clarear(c, 0.25), sw: 5 });
    return { tras, frente };
  },
  espetado(c, sombra) {
    const pts = [];
    const n = 13;
    for (let i = 0; i <= n * 2; i++) {
      const a = rad(150 + (240 * i) / (n * 2));
      const r = i % 2 ? 112 : 158 + 14 * Math.sin(i * 1.7);
      pts.push([200 + r * Math.cos(a), 192 + r * 0.95 * Math.sin(a)]);
    }
    const tras = P('M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L') + ' Z', c);
    const frente = P('M84 214 C78 110 140 80 200 80 C262 80 322 110 316 214 L298 160 L284 196 L262 140 L240 190 L212 138 L192 188 L166 140 L150 196 L128 150 L112 204 Z', c) +
      P('M140 110 L160 92 M232 96 L256 108', null, { stroke: sombra, sw: 5 });
    return { tras, frente };
  },
  liso_curto(c, sombra) {
    const tras = E(200, 190, 124, 104, c);
    const frente = P('M84 222 C76 110 150 74 212 80 C280 86 326 124 316 222 L302 206 C298 176 288 164 272 160 C236 182 180 176 140 150 C126 170 108 192 98 222 Z', c) +
      P('M150 120 Q190 150 260 140 M120 140 Q150 160 176 160', null, { stroke: sombra, sw: 4.5 });
    return { tras, frente };
  },
  afro(c, sombra) {
    const tras = P(nuvemPontos(nuvemElipse(200, 172, 150, 120, 20, 0, 360, 0.05), 0.62), c);
    const capPts = nuvemElipse(200, 186, 124, 108, 9, 178, 362);
    const franja = [[318, 190], [286, 156], [252, 166], [218, 150], [184, 164], [150, 150], [116, 166], [82, 190]];
    let d = nuvemPontos(capPts, 0.6, false);
    d += ` L${franja[0][0]} ${franja[0][1]}`;
    for (let i = 1; i < franja.length; i++) { const a = franja[i - 1], b = franja[i]; const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.6; d += ` A${f1(r)} ${f1(r)} 0 0 1 ${b[0]} ${b[1]}`; }
    d += ' Z';
    const cachos = [[150, 96], [206, 86], [262, 102], [120, 132], [292, 140], [180, 120], [236, 126]].map(([x, y]) => P(`M${x - 8} ${y + 4} q8 -12 16 0`, null, { stroke: sombra, sw: 4 })).join('');
    return { tras, frente: P(d, c) + cachos };
  },
  careca() { return { tras: '', frente: '' }; },
  // coque no alto, cabelo puxado para trás com risca no meio
  coque(c, sombra) {
    const luz = clarear(c, 0.3);
    const tras = C(200, 66, 50, c) + P('M164 60 Q200 40 236 60', null, { stroke: sombra, sw: 4.5 }) + P('M170 80 Q200 96 230 80', null, { stroke: sombra, sw: 4.5 }) + P('M176 112 Q200 120 224 112', null, { stroke: sombra, sw: 8 });
    const frente = P('M86 226 C76 112 140 84 200 84 C260 84 324 112 314 226 C306 176 280 132 206 118 L200 96 L194 118 C120 132 94 176 86 226 Z', c) +
      P('M200 96 L200 120', null, { stroke: sombra, sw: 4 }) + P('M138 116 Q160 104 186 102 M214 102 Q240 104 262 116', null, { stroke: luz, sw: 5 });
    return { tras, frente };
  },
  // penteado de político: topete armado para trás, risca do lado e laterais bem aparadas
  penteado(c, sombra) {
    const luz = clarear(c, 0.32);
    const tras = E(200, 186, 122, 100, c);
    const frente = P('M86 228 C70 150 98 92 150 74 C176 56 236 52 274 72 C318 94 330 150 314 228 C306 200 300 178 290 164 C280 144 262 134 240 132 C214 128 176 132 150 126 C134 140 116 156 104 182 C96 198 90 214 86 228 Z', c) +
      P('M150 126 C142 108 150 86 170 76', null, { stroke: sombra, sw: 4.5 }) +
      P('M180 70 C220 64 262 76 284 104 M176 92 C214 84 252 94 272 116 M196 112 C226 108 252 114 266 126', null, { stroke: sombra, sw: 4 }) +
      P('M188 80 C220 74 246 80 262 92', null, { stroke: luz, sw: 6 }) + P('M120 120 C112 136 104 150 100 166', null, { stroke: luz, sw: 5 });
    return { tras, frente };
  },
  // careca em cima, tufos dos lados e três fios penteados (o famoso "pente de lado")
  calvo_lados(c, sombra) {
    const tufo = 'M84 246 C70 214 74 176 96 160 C104 170 112 176 122 176 C112 192 112 214 118 236 C106 236 94 240 84 246 Z';
    const frente = P(tufo, c) + P(espelhoX(tufo), c) + P('M146 112 Q196 92 258 108 M152 124 Q200 106 254 120', null, { stroke: c, sw: 6 }) + P('M96 186 Q100 210 96 230', null, { stroke: sombra, sw: 4 }) + P(espelhoX('M96 186 Q100 210 96 230'), null, { stroke: sombra, sw: 4 });
    return { tras: '', frente };
  },
  cacheado_curto(c, sombra) {
    const tras = P(nuvemPontos(nuvemElipse(200, 184, 140, 116, 18, 0, 360, 0.05), 0.62), c);
    const capPts = nuvemElipse(200, 190, 126, 104, 10, 178, 362);
    const franja = [[320, 206], [296, 170], [266, 182], [238, 160], [206, 176], [176, 158], [146, 178], [114, 166], [80, 206]];
    let d = nuvemPontos(capPts, 0.6, false) + ` L${franja[0][0]} ${franja[0][1]}`;
    for (let i = 1; i < franja.length; i++) { const a = franja[i - 1], b = franja[i]; const r = Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.62; d += ` A${f1(r)} ${f1(r)} 0 0 1 ${b[0]} ${b[1]}`; }
    const cachos = [[150, 108], [204, 98], [258, 112], [124, 140], [284, 146], [184, 132], [232, 136]].map(([x, y]) => P(`M${x - 8} ${y + 4} q8 -12 16 0`, null, { stroke: sombra, sw: 4 })).join('');
    return { tras, frente: P(d + ' Z', c) + cachos };
  },
  // franjinha reta e duas marias-chiquinhas com elástico
  maria_chiquinha(c, sombra) {
    const rabo = 'M86 196 C40 196 24 260 36 318 C44 352 66 362 74 340 C64 300 76 250 104 222 Z';
    const tras = P(rabo, c) + P(espelhoX(rabo), c) + P('M50 260 Q46 290 56 320', null, { stroke: sombra, sw: 4 }) + P(espelhoX('M50 260 Q46 290 56 320'), null, { stroke: sombra, sw: 4 }) + E(200, 186, 122, 102, c);
    const frente = P('M86 222 C76 112 150 78 200 80 C250 78 324 112 314 222 L304 196 C300 170 288 154 270 150 L262 178 L240 152 L222 180 L200 152 L178 180 L160 152 L138 178 L130 150 C112 158 100 178 96 222 Z', c) +
      C(92, 204, 13, '#e8495f') + C(308, 204, 13, '#e8495f') + P('M150 110 q30 -10 64 -6', null, { stroke: clarear(c, 0.25), sw: 5 });
    return { tras, frente };
  },
  rabo_de_cavalo(c, sombra) {
    const tras = P('M290 150 C360 170 370 300 330 380 C320 330 300 260 270 200 Z', c);
    const r = CABELOS.liso_curto(c, sombra);
    return { tras: tras + r.tras, frente: r.frente };
  },
};

// ---------- chapéus e acessórios de cabeça ----------
function chapeu(ch, t) {
  if (!ch) return { tras: '', frente: '' };
  if (ch.torto) { const r0 = chapeu({ ...ch, torto: 0 }, t); return { tras: r0.tras, frente: `<g transform="rotate(${ch.torto} 200 160)">${r0.frente}</g>` }; }
  const cor = ch.cor || '#5b3a8c';
  const somb = ch.sombra || escurecer(cor);
  switch (ch.tipo) {
    case 'bruxa': {
      const balanco = 4 * Math.sin((t || 0) * 2);
      const cone = `M118 116 C140 60 150 20 176 -8 C200 -36 236 -52 ${f1(292 + balanco)} -44 C256 -30 236 -6 232 30 C230 60 262 96 286 116 Z`;
      return {
        tras: '',
        frente: E(200, 120, 178, 34, cor) + P(cone, cor) + P('M124 100 C170 88 236 88 280 100 L286 118 C230 106 170 106 118 118 Z', ch.faixa || somb) +
          (ch.emblemaForma ? motivo(ch.emblemaForma, 214, 66, 1.4, ch.emblema || '#f2c94c') : P('M206 52 a20 20 0 1 0 24 30 a15 15 0 1 1 -24 -30 Z', ch.emblema || '#f2c94c', { sw: 4 })) +
          (ch.estrelas ? motivo('estrela', 170, 30, 0.8, ch.estrelas) + motivo('estrela', 250, -10, 0.6, ch.estrelas) + motivo('estrela', 300, 118, 0.6, ch.estrelas) : '') +
          (ch.laco ? P('M242 100 C214 70 196 110 226 116 Z', ch.laco) + P('M262 100 C290 70 308 110 278 116 Z', ch.laco) + C(252, 106, 11, escurecer(ch.laco)) : '') +
          (ch.remendo ? motivo('remendo', 180, 40, 1, ch.remendo) : ''),
      };
    }
    case 'lenco': {
      const est = ch.bolinhas ? [[140, 120], [190, 100], [240, 108], [278, 136], [120, 158], [168, 140], [220, 130], [262, 168]].map(([x, y]) => C(x, y, 6, ch.bolinhas, { stroke: 'none' })).join('') : '';
      return {
        tras: P('M290 176 C320 180 340 200 344 224 C330 216 318 212 306 214 C316 226 318 240 312 252 C300 236 290 222 280 214 Z', somb),
        frente: P('M84 214 C74 120 140 76 200 76 C262 76 328 120 316 214 C304 196 290 186 270 182 C240 176 160 176 130 182 C110 186 96 196 84 214 Z', cor) + est +
          P('M92 196 C140 174 260 174 308 196', null, { stroke: somb, sw: 5 }) + C(298, 200, 14, cor),
      };
    }
    case 'palha':
      return { tras: '', frente: E(200, 132, 176, 30, cor) + P('M118 128 C120 60 160 44 200 44 C240 44 280 60 282 128 Z', cor) + P('M120 112 Q200 96 280 112 L282 126 Q200 112 118 128 Z', ch.faixa || '#a8302c', { sw: 4 }) + P('M60 138 l20 -4 M300 120 l24 6 M160 70 l14 -6 M228 60 l12 8', null, { stroke: somb, sw: 4 }) + (ch.remendo ? motivo('remendo', 250, 80, 0.9, ch.remendo) : '') + (ch.flor ? motivo('flor', 268, 116, 1.3, ch.flor) : '') };
    case 'chef':
      return { tras: '', frente: P('M110 150 L116 86 C70 70 90 10 140 26 C150 -10 250 -10 260 26 C310 10 330 70 284 86 L290 150 Z', cor) + P('M112 128 L288 128', null, { stroke: somb, sw: 5 }) + (ch.torto ? '' : '') + (ch.emblemaForma ? motivo(ch.emblemaForma, 200, 104, 0.8, ch.emblema || '#e46f82') : '') };
    case 'gorro':
      return { tras: '', frente: P('M84 178 C80 80 150 52 200 52 C250 52 320 80 316 178 Z', cor) + P('M80 184 Q200 150 320 184 L322 150 Q200 118 78 150 Z', ch.barra || somb) + (ch.listra ? P('M100 110 Q200 84 300 110', null, { stroke: ch.listra, sw: 9 }) : '') + C(200, 46, 24, ch.pompom || '#fbf5e8') + (ch.orelhas === 'gato' ? P('M104 100 L96 34 L150 70 Z', cor) + P(espelhoX('M104 100 L96 34 L150 70 Z'), cor) : '') + (ch.emblemaForma ? motivo(ch.emblemaForma, 200, 168, 0.8, ch.emblema || '#fbf5e8') : '') };
    case 'cartola':
      return { tras: '', frente: E(200, 122, 138, 22, cor) + P('M136 120 L144 -6 Q200 -16 256 -6 L264 120 Z', cor) + P('M140 92 L260 92 L262 116 L138 116 Z', ch.faixa || '#a8302c', { sw: 4 }) + E(200, -6, 56, 10, escurecer(cor, 0.85), { sw: 4 }) + (ch.emblemaForma ? motivo(ch.emblemaForma, 240, 104, 0.6, ch.emblema || '#e8b62e') : '') };
    case 'chapeu_praia':
      return { tras: '', frente: E(200, 130, 196, 38, cor) + P('M124 128 C124 64 164 50 200 50 C236 50 276 64 276 128 Z', cor) + P('M124 108 Q200 94 276 108 L276 126 Q200 112 124 126 Z', ch.faixa || '#e46f82', { sw: 4 }) + (ch.flor ? motivo('flor', 262, 112, 1.6, ch.flor) : '') + (ch.laco ? P('M276 112 C300 92 314 130 284 128 Z', ch.laco) : '') };
    case 'mascara_dormir':
      return { tras: '', frente: P('M86 150 Q200 120 314 150', null, { stroke: ch.elastico || CONTORNO, sw: 8 }) + P('M120 140 Q120 112 158 112 Q192 112 196 130 Q200 120 204 130 Q208 112 242 112 Q280 112 280 140 Q280 160 242 160 Q212 160 200 150 Q188 160 158 160 Q120 160 120 140 Z', cor) + (ch.desenho === 'coracao' ? motivo('coracao', 158, 136, 0.9, ch.cor2 || '#fbf5e8') + motivo('coracao', 242, 136, 0.9, ch.cor2 || '#fbf5e8') : P('M140 140 Q158 152 176 140 M224 140 Q242 152 260 140', null, { stroke: ch.cor2 || '#fbf5e8', sw: 5 })) };
    case 'panela':
      return {
        tras: '',
        frente: P('M84 196 L92 70 Q200 50 308 70 L316 196 Q200 178 84 196 Z', cor) + E(200, 70, 108, 18, escurecer(cor, 0.85)) + P('M308 110 L380 96 Q392 96 392 108 L392 118 Q392 128 380 128 L310 140', cor) + P('M120 90 L124 170', null, { stroke: '#ffffff', sw: 7, op: 0.5 }) + P('M180 120 l10 -6 M230 140 l12 4', null, { stroke: somb, sw: 4 }),
      };
    case 'faixa_cabelo':
      return { tras: '', frente: P('M88 176 C120 138 280 138 312 176 L314 156 C280 118 120 118 86 156 Z', cor) + (ch.emblemaForma ? motivo(ch.emblemaForma, 200, 140, 0.7, ch.emblema || '#fbf5e8') : '') };
    case 'tiara_flores':
      return { tras: '', frente: P('M96 150 Q200 96 304 150', null, { stroke: '#6e9e52', sw: 8 }) + [[104, 146], [140, 124], [178, 112], [222, 112], [260, 124], [296, 146]].map(([x, y], i) => motivo('flor', x, y, 1, i % 2 ? (ch.cor2 || '#fbf5e8') : cor) + C(x, y + 2, 4, '#f2c94c', { stroke: 'none' })).join('') + [[122, 136], [240, 118]].map(([x, y]) => P(`M${x} ${y} q8 -10 16 -4 q-6 8 -16 4 Z`, '#7fae5a', { sw: 3 })).join('') };
    case 'capacete':
      return {
        tras: '',
        frente: (ch.pluma ? P('M196 60 C190 0 240 -30 292 -10 C252 -6 230 20 222 66 Z', ch.pluma) : '') +
          P('M80 214 C74 96 140 64 200 64 C260 64 326 96 320 214 L300 214 C298 170 270 150 200 150 C130 150 102 170 100 214 Z', cor) +
          P('M96 168 C130 142 270 142 304 168', null, { stroke: somb, sw: 8 }) + P('M193 150 L207 150 L207 212 Q200 220 193 212 Z', cor, { sw: 4.5 }) +
          C(124, 112, 5, somb, { stroke: 'none' }) + C(276, 112, 5, somb, { stroke: 'none' }) + P('M150 92 Q180 80 210 82', null, { stroke: '#ffffff', sw: 6, op: 0.6 }) +
          (ch.emblemaForma ? motivo(ch.emblemaForma, 250, 104, 0.9, ch.emblema || '#e8b62e') : '') + (ch.borda ? P('M96 168 C130 142 270 142 304 168', null, { stroke: ch.borda, sw: 6 }) : ''),
      };
    case 'boina':
      return {
        tras: '',
        frente: (ch.pena ? P('M240 100 C250 40 300 0 342 -6 C320 30 290 70 252 108 Z', ch.pena) + P('M248 104 C270 60 300 30 336 0', null, { sw: 3 }) : '') +
          E(184, 104, 112, 44, cor, { tf: 'rotate(-10 184 104)' }) + C(178, 62, 9, somb) + (ch.laco ? P('M100 112 C74 86 58 126 90 130 Z', ch.laco) + P('M118 112 C140 86 152 126 122 130 Z', ch.laco) + C(108, 120, 10, escurecer(ch.laco)) : '') + (ch.emblemaForma ? motivo(ch.emblemaForma, 230, 100, 0.9, ch.emblema || '#f2c94c') : '') + (ch.remendo ? motivo('remendo', 150, 96, 0.9, ch.remendo) : ''),
      };
    case 'coroa':
      return {
        tras: '',
        frente: P('M126 118 L120 54 L156 84 L178 40 L200 78 L222 40 L244 84 L280 54 L274 118 Z', cor) + P('M126 104 L274 104', null, { stroke: somb, sw: 5 }) +
          (ch.joiaForma ? motivo(ch.joiaForma, 200, 92, 0.8, ch.joia || '#c0392b') : C(200, 98, 9, ch.joia || '#c0392b', { sw: 4 })) + (ch.simples ? '' : C(156, 100, 6, ch.joia2 || '#3a7bd5', { sw: 3.5 }) + C(244, 100, 6, ch.joia3 || '#3a9a5a', { sw: 3.5 })),
      };
    case 'tricornio':
      return {
        tras: '',
        frente: P('M58 150 C80 70 150 40 200 40 C250 40 320 70 342 150 C300 126 250 118 200 128 C150 118 100 126 58 150 Z', cor) +
          P('M78 140 C140 106 260 106 322 140', null, { stroke: escurecer(cor, 0.6), sw: 5 }) +
          (ch.borda ? P('M58 150 C100 126 150 118 200 128 C250 118 300 126 342 150', null, { stroke: ch.borda, sw: 7 }) : '') +
          (ch.emblemaForma ? motivo(ch.emblemaForma, 200, 88, 1.2, ch.emblema || '#fbf5e8') : C(200, 86, 14, ch.emblema || '#fbf5e8', { sw: 4 }) + P('M190 106 L210 112 M210 106 L190 112', null, { sw: 3.5 })) +
          (ch.laco ? P('M280 112 C258 84 240 120 270 124 Z', ch.laco) + P('M298 110 C318 84 332 122 302 124 Z', ch.laco) + C(288, 116, 10, escurecer(ch.laco)) : ''),
      };
    case 'touca':
      return {
        tras: '',
        frente: P('M84 176 C80 80 150 50 210 52 C280 56 330 100 340 170 C320 150 290 130 250 130 C190 130 130 140 84 176 Z', cor) +
          P('M300 90 C340 120 360 170 372 210', null, { stroke: cor, sw: 34 }) + P('M300 90 C340 120 360 170 372 210', null, { sw: 0 }) + C(374, 222, 22, ch.pompom || '#fbf5e8'),
      };
    case 'bone':
      return {
        tras: '',
        frente: P('M84 186 C80 88 150 62 204 64 C262 66 318 100 316 186 C260 160 140 160 84 186 Z', cor) + P('M252 172 C300 160 360 166 372 186 C340 196 290 196 248 188 Z', somb) + C(200, 66, 8, somb),
      };
    default: return { tras: '', frente: '' };
  }
}

function capuz(cp) {
  if (!cp) return { tras: '', frente: '' };
  const cor = cp.cor, s = cp.sombra || escurecer(cor);
  const orelhas = cp.orelhas === 'dino' ? [[110, 92], [150, 58], [200, 46], [250, 58], [290, 92]].map(([x, y], i) => P(`M${x - 22} ${y + 18} L${x} ${y - 30 - (i === 2 ? 8 : 0)} L${x + 22} ${y + 18} Z`, cp.espinhos || '#f2c94c')).join('') :
    cp.orelhas === 'urso' ? C(96, 80, 34, cor) + C(96, 80, 16, cp.dentro || '#f2a0b8', { sw: 4 }) + C(304, 80, 34, cor) + C(304, 80, 16, cp.dentro || '#f2a0b8', { sw: 4 }) :
    cp.orelhas === 'gato' ? P('M92 128 L78 30 L156 76 Z', cor) + P('M100 112 L94 56 L138 82 Z', cp.dentro || '#f2a0b8', { sw: 4 }) + P(espelhoX('M92 128 L78 30 L156 76 Z'), cor) + P(espelhoX('M100 112 L94 56 L138 82 Z'), cp.dentro || '#f2a0b8', { sw: 4 }) : '';
  return {
    tras: orelhas + P('M58 280 C40 110 130 50 200 50 C270 50 360 110 342 280 C320 320 80 320 58 280 Z', cor),
    frente: P('M62 270 C56 96 140 56 200 56 C260 56 344 96 338 270 L314 276 C320 150 274 112 200 112 C126 112 80 150 86 276 Z', cor) +
      P('M90 270 C86 156 130 120 200 120 C270 120 314 156 310 270', null, { stroke: cp.borda || s, sw: 7 }) + (cp.remendo ? motivo('remendo', 300, 120, 0.9, cp.remendo) : '') + (cp.emblemaForma ? motivo(cp.emblemaForma, 200, 84, 0.9, cp.emblema || '#f2c94c') : ''),
  };
}

// ---------- braços e poses ----------
const POSES = {
  parado: { e: [14, 10], d: [14, 10] },
  acenando: { e: [14, 10], d: [125, 165], aceno: 'd' },
  apontando: { e: [14, 10], d: [88, 92] },
  comemorando: { e: [140, 165], d: [140, 165] },
  maos_na_cintura: { e: [46, -42], d: [46, -42] },
  bracos_cruzados: { e: [6, -90, 72], d: [6, -90, 72], cruzado: true },
  pensando: { e: [14, 10], d: [22, -155, 52] },
  assustado: { e: [62, 172], d: [62, 172] },
  segurando: { e: [14, 10], d: [20, -38] },
  apresentando: { e: [14, 10], d: [55, 75] },
  facepalm: { e: [14, 10], d: [18, -160, 60] },
  correndo: { e: [-30, -60], d: [40, 80] },
};

function vec(lado, ang) { return [lado * Math.sin(rad(ang)), Math.cos(rad(ang))]; }
function bracoGeo(lado, a1, a2, len2 = 50) {
  const S = [lado < 0 ? 146 : 254, 316];
  const v1 = vec(lado, a1), v2 = vec(lado, a2);
  const El = [S[0] + 52 * v1[0], S[1] + 52 * v1[1]];
  const H = [El[0] + len2 * v2[0], El[1] + len2 * v2[1]];
  return { S, El, H };
}
function ponto(g, frac) {
  // ponto ao longo do braço (0 = ombro, 1 = mão) por comprimento
  const l1 = Math.hypot(g.El[0] - g.S[0], g.El[1] - g.S[1]), l2 = Math.hypot(g.H[0] - g.El[0], g.H[1] - g.El[1]);
  let alvo = (l1 + l2) * frac;
  if (alvo <= l1) { const k = alvo / l1; return [g.S[0] + (g.El[0] - g.S[0]) * k, g.S[1] + (g.El[1] - g.S[1]) * k]; }
  const k = (alvo - l1) / l2; return [g.El[0] + (g.H[0] - g.El[0]) * k, g.El[1] + (g.H[1] - g.El[1]) * k];
}
function segmentoAte(g, frac) {
  const l1 = Math.hypot(g.El[0] - g.S[0], g.El[1] - g.S[1]), l2 = Math.hypot(g.H[0] - g.El[0], g.H[1] - g.El[1]);
  const alvo = (l1 + l2) * frac;
  if (alvo <= l1) { const k = alvo / l1; return `M${f1(g.S[0])} ${f1(g.S[1])} L${f1(g.S[0] + (g.El[0] - g.S[0]) * k)} ${f1(g.S[1] + (g.El[1] - g.S[1]) * k)}`; }
  const k = (alvo - l1) / l2;
  return `M${f1(g.S[0])} ${f1(g.S[1])} L${f1(g.El[0])} ${f1(g.El[1])} L${f1(g.El[0] + (g.H[0] - g.El[0]) * k)} ${f1(g.El[1] + (g.H[1] - g.El[1]) * k)}`;
}
function tubo(d, cor, w) {
  return `<path d="${d}" fill="none" stroke="${CONTORNO}" stroke-width="${w + LW * 2}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function desenharBraco(g, pele, manga, luvas) {
  const W = 30;
  const full = `M${f1(g.S[0])} ${f1(g.S[1])} L${f1(g.El[0])} ${f1(g.El[1])} L${f1(g.H[0])} ${f1(g.H[1])}`;
  let s = tubo(full, pele, W);
  if (manga && manga.cor) {
    const frac = { curta: 0.36, longa: 0.86, longa_dobrada: 0.62, bufante: 0.3, regata: 0 }[manga.tipo] ?? 0.86;
    if (frac > 0) {
    const seg = segmentoAte(g, frac);
    s += `<path d="${seg}" fill="none" stroke="${CONTORNO}" stroke-width="${W + 2 + LW * 2}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${seg}" fill="none" stroke="${manga.cor}" stroke-width="${W + 2}" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (manga.tipo === 'bufante') s += C(g.S[0] + (g.El[0] - g.S[0]) * 0.18, g.S[1] + (g.El[1] - g.S[1]) * 0.18, 25, manga.cor);
    if (manga.tipo === 'longa_dobrada') { const p = ponto(g, 0.62); s += C(p[0], p[1], 18, escurecer(manga.cor, 0.92)); }
    }
  }
  if (luvas) { const p = ponto(g, 0.84); s += C(p[0], p[1], 19, escurecer(luvas, 0.85)); }
  s += C(g.H[0], g.H[1], 18, luvas || pele);
  return s;
}

function bracosCruzados(pele, manga, luvas) {
  // braços de cima descendo do ombro, antebraços dobrados na frente do peito
  let s = '';
  const W = 30;
  const fr = manga ? ({ longa: 0.9, longa_dobrada: 0.45 }[manga.tipo] || 0) : 0;
  const semManga = manga && manga.tipo === 'regata';
  const ante = (x1, y1, x2, y2) => {
    let t = tubo(`M${x1} ${y1} L${x2} ${y2}`, pele, W);
    if (fr > 0) {
      const xm = x1 + (x2 - x1) * fr, ym = y1 + (y2 - y1) * fr;
      t += tubo(`M${x1} ${y1} L${f1(xm)} ${f1(ym)}`, manga.cor, W + 2);
    }
    return t;
  };
  for (const lado of [-1, 1]) {
    const x = lado < 0 ? 146 : 254;
    s += tubo(`M${x} 316 L${x + lado * 6} 362`, manga && !semManga ? manga.cor : pele, W + 2);
    if (manga && manga.tipo === 'bufante') s += C(x, 322, 25, manga.cor);
  }
  s += C(236, 350, 17, luvas || pele);
  s += ante(150, 356, 232, 350);
  s += ante(252, 374, 172, 368);
  s += C(166, 368, 17, luvas || pele);
  return s;
}

// ---------- itens ----------
function item(it, H, t, ladoMao) {
  if (!it) return '';
  const [x, y] = H;
  switch (it.tipo) {
    case 'cajado': {
      const brilho = 0.45 + 0.25 * Math.sin((t || 0) * 4);
      return P(`M${x} ${y - 190} L${x} ${y + 150}`, null, { sw: 16 }) + P(`M${x} ${y - 190} L${x} ${y + 150}`, null, { stroke: '#8a5530', sw: 8 }) +
        P(`M${x - 22} ${y - 196} C${x - 30} ${y - 230} ${x} ${y - 240} ${x + 4} ${y - 222} M${x + 22} ${y - 196} C${x + 30} ${y - 230} ${x} ${y - 240} ${x - 4} ${y - 222}`, null, { stroke: '#8a5530', sw: 7 }) +
        C(x, y - 214, 30 * (it.grande ? 1.5 : 1), it.cor || '#7fd3f7', { stroke: 'none', op: brilho }) +
        (it.topo && it.topo !== 'cristal' ? motivo(it.topo, x, y - 218, 1.6, it.cor || '#7fd3f7') : C(x, y - 214, 15 * (it.grande ? 1.4 : 1), it.cor || '#7fd3f7', { sw: 4.5 }) + C(x - 5, y - 219, 4, '#ffffff', { stroke: 'none' }));
    }
    case 'cetro':
      return P(`M${x} ${y - 120} L${x} ${y + 40}`, null, { sw: 14 }) + P(`M${x} ${y - 120} L${x} ${y + 40}`, null, { stroke: '#e8b62e', sw: 7 }) +
        (it.topo ? motivo(it.topo, x, y - 134, 1.4, it.cor || '#c0392b') : C(x, y - 132, 18, it.cor || '#c0392b', { sw: 4.5 }) + C(x - 5, y - 137, 4, '#ffffff', { stroke: 'none' })) + P(`M${x - 18} ${y - 108} L${x + 18} ${y - 108}`, null, { stroke: '#e8b62e', sw: 7 });
    case 'espada': {
      const curva = it.curva, g = it.grande ? 1.45 : 1;
      if (it.madeira) return P(`M${x - 10} ${y - 20} L${x - 10} ${y - 150} Q${x} ${y - 172} ${x + 10} ${y - 150} L${x + 10} ${y - 20} Z`, '#c8955a', { sw: 4.5 }) + P(`M${x - 6} ${y - 100} l12 -8 M${x - 6} ${y - 70} l12 -8`, null, { stroke: '#8a5530', sw: 3 }) + P(`M${x - 26} ${y - 22} L${x + 26} ${y - 22}`, null, { sw: 14 }) + P(`M${x - 26} ${y - 22} L${x + 26} ${y - 22}`, null, { stroke: '#8a5530', sw: 7 }) + P(`M${x - 11} ${y - 120} L${x + 11} ${y - 112} M${x - 11} ${y - 112} L${x + 11} ${y - 104}`, null, { stroke: '#fbf5e8', sw: 5 });
      if (it.grande) return P(`M${x - 13} ${y - 20} L${x - 13} ${y - 230} L${x} ${y - 262} L${x + 13} ${y - 230} L${x + 13} ${y - 20} Z`, '#dfe5ec', { sw: 5 }) + P(`M${x} ${y - 230} L${x} ${y - 34}`, null, { stroke: it.brilho || '#7fb6ff', sw: 4 }) +
        P(`M${x - 44} ${y - 22} Q${x} ${y - 40} ${x + 44} ${y - 22}`, null, { sw: 18 }) + P(`M${x - 44} ${y - 22} Q${x} ${y - 40} ${x + 44} ${y - 22}`, null, { stroke: '#e8b62e', sw: 10 }) + C(x, y - 30, 9, it.joia || '#3a7bd5', { sw: 4 }) + C(x, y + 26, 10, '#e8b62e', { sw: 4 });
      const lam = curva ? `M${x - 6} ${y - 18} C${x - 14} ${y - 90} ${x + 6} ${y - 140} ${x + 34} ${y - 172} C${x + 20} ${y - 130} ${x + 12} ${y - 80} ${x + 8} ${y - 18} Z` : `M${x - 9} ${y - 20} L${x - 9} ${y - 160} L${x} ${y - 182} L${x + 9} ${y - 160} L${x + 9} ${y - 20} Z`;
      return P(lam, '#dfe5ec', { sw: 4.5 }) + P(`M${x} ${y - 160} L${x} ${y - 30}`, null, { stroke: '#aab4c0', sw: 3 }) +
        P(`M${x - 30} ${y - 22} L${x + 30} ${y - 22}`, null, { sw: 16 }) + P(`M${x - 30} ${y - 22} L${x + 30} ${y - 22}`, null, { stroke: '#e8b62e', sw: 8 }) + C(x, y + 24, 8, '#e8b62e', { sw: 4 });
    }
    case 'adaga':
      return P(`M${x - 6} ${y - 16} L${x - 6} ${y - 78} L${x} ${y - 92} L${x + 6} ${y - 78} L${x + 6} ${y - 16} Z`, '#dfe5ec', { sw: 4 }) + P(`M${x - 18} ${y - 16} L${x + 18} ${y - 16}`, null, { sw: 12 }) + P(`M${x - 18} ${y - 16} L${x + 18} ${y - 16}`, null, { stroke: '#6b7f9a', sw: 5 });
    case 'escudo':
      if (it.forma === 'tampa') return E(x, y - 6, 54, 48, '#aab4c0') + E(x, y - 6, 42, 36, null, { stroke: '#8a93a0', sw: 4 }) + E(x, y - 8, 14, 9, '#3a2e2a') + P(`M${x - 30} ${y - 26} Q${x - 14} ${y - 38} ${x} ${y - 40}`, null, { stroke: '#ffffff', sw: 5, op: 0.7 });
      if (it.emblemaForma) return C(x, y - 6, 50, it.cor || '#a8302c') + C(x, y - 6, 38, null, { stroke: it.borda || escurecer(it.cor || '#a8302c'), sw: 5 }) + motivo(it.emblemaForma, x, y - 6, 1.5, it.emblema || '#e8b62e');
      return C(x, y - 6, 50, it.cor || '#a8302c') + C(x, y - 6, 38, null, { stroke: escurecer(it.cor || '#a8302c'), sw: 5 }) +
        P(`M${x} ${y - 34} L${x + 8} ${y - 14} L${x + 28} ${y - 12} L${x + 12} ${y + 2} L${x + 18} ${y + 22} L${x} ${y + 10} L${x - 18} ${y + 22} L${x - 12} ${y + 2} L${x - 28} ${y - 12} L${x - 8} ${y - 14} Z`, it.emblema || '#e8b62e', { sw: 3.5 });
    case 'livro':
      return P(`M${x - 34} ${y - 40} L${x + 30} ${y - 46} L${x + 34} ${y + 6} L${x - 30} ${y + 12} Z`, it.cor || '#8e2a2e') + P(`M${x - 26} ${y - 34} L${x + 24} ${y - 39}`, null, { stroke: '#f2c94c', sw: 4 }) + P(`M${x + 30} ${y - 44} L${x + 36} ${y + 4}`, null, { stroke: '#fbf5e8', sw: 5 });
    case 'pena':
      return P(`M${x} ${y + 6} C${x + 4} ${y - 40} ${x + 30} ${y - 90} ${x + 54} ${y - 104} C${x + 50} ${y - 70} ${x + 30} ${y - 30} ${x} ${y + 6} Z`, '#fbf5e8', { sw: 4 }) + P(`M${x} ${y + 6} L${x + 46} ${y - 96}`, null, { sw: 3 });
    case 'arco':
      return P(`M${x + 10} ${y - 130} C${x + 70} ${y - 70} ${x + 70} ${y + 70} ${x + 10} ${y + 130}`, null, { sw: 14 }) + P(`M${x + 10} ${y - 130} C${x + 70} ${y - 70} ${x + 70} ${y + 70} ${x + 10} ${y + 130}`, null, { stroke: it.cor || '#8a5530', sw: 7 }) + P(`M${x + 10} ${y - 130} L${x + 10} ${y + 130}`, null, { stroke: '#f3e6cc', sw: 2.5 }) + (it.enfeite ? motivo(it.enfeite, x + 56, y, 0.9, it.corEnfeite || '#e46f82') : '');
    case 'alaude':
      return P(`M${x - 8} ${y - 10} L${x - 70} ${y - 120}`, null, { sw: 16 }) + P(`M${x - 8} ${y - 10} L${x - 70} ${y - 120}`, null, { stroke: '#8a5530', sw: 8 }) + P(`M${x - 74} ${y - 128} l-12 -14 l10 -6 z`, '#5a3420', { sw: 4 }) +
        E(x - 10, y + 10, 44, 34, it.cor || '#c98a4a', { tf: `rotate(-30 ${x - 10} ${y + 10})` }) + C(x - 16, y + 4, 10, '#5a3420', { sw: 3.5 }) + (it.enfeite ? motivo(it.enfeite, x + 12, y + 22, 0.7, it.corEnfeite || '#e46f82') : '');
    case 'controle':
      return P(`M${x - 40} ${y - 26} Q${x} ${y - 36} ${x + 40} ${y - 26} Q${x + 56} ${y - 10} ${x + 46} ${y + 14} Q${x + 36} ${y + 26} ${x + 22} ${y + 6} L${x - 22} ${y + 6} Q${x - 36} ${y + 26} ${x - 46} ${y + 14} Q${x - 56} ${y - 10} ${x - 40} ${y - 26} Z`, '#fbf5e8') +
        P(`M${x - 30} ${y - 14} l14 0 M${x - 23} ${y - 21} l0 14`, null, { stroke: '#5b3a8c', sw: 5 }) + C(x + 22, y - 18, 5, '#e46f82', { stroke: 'none' }) + C(x + 32, y - 8, 5, '#7fd3f7', { stroke: 'none' });
    case 'pergaminho':
      return P(`M${x - 40} ${y - 60} L${x + 30} ${y - 60} L${x + 30} ${y + 20} L${x - 40} ${y + 20} Z`, '#f7ead2') + E(x - 5, y - 62, 40, 9, '#e8d3ae') + E(x - 5, y + 22, 40, 9, '#e8d3ae') +
        P(`M${x - 28} ${y - 40} l46 0 M${x - 28} ${y - 26} l40 0 M${x - 28} ${y - 12} l46 0 M${x - 28} ${y + 2} l30 0`, null, { stroke: '#a8724a', sw: 3 }) + C(x + 18, y + 8, 7, '#c0392b', { sw: 3 });
    case 'celular':
      return P(`M${x - 16} ${y - 54} L${x + 16} ${y - 54} Q${x + 20} ${y - 54} ${x + 20} ${y - 50} L${x + 20} ${y + 4} Q${x + 20} ${y + 8} ${x + 16} ${y + 8} L${x - 16} ${y + 8} Q${x - 20} ${y + 8} ${x - 20} ${y + 4} L${x - 20} ${y - 50} Q${x - 20} ${y - 54} ${x - 16} ${y - 54} Z`, '#2a2a33') + P(`M${x - 13} ${y - 46} L${x + 13} ${y - 46} L${x + 13} ${y - 2} L${x - 13} ${y - 2} Z`, '#7fd3f7', { stroke: 'none' });
    case 'varinha': {
      const b = 1 + 0.2 * Math.sin((t || 0) * 8);
      return P(`M${x - 4} ${y + 10} L${x + 34} ${y - 110}`, null, { sw: 14 }) + P(`M${x - 4} ${y + 10} L${x + 34} ${y - 110}`, null, { stroke: it.cor || '#5a3420', sw: 7 }) +
        C(x + 38, y - 124, 34 * b, '#fff3a8', { stroke: 'none', op: 0.45 }) +
        P(`M${x + 38} ${y - 150} L${x + 45} ${y - 131} L${x + 64} ${y - 128} L${x + 49} ${y - 116} L${x + 54} ${y - 96} L${x + 38} ${y - 107} L${x + 22} ${y - 96} L${x + 27} ${y - 116} L${x + 12} ${y - 128} L${x + 31} ${y - 131} Z`, '#f6c23a', { sw: 4 });
    }
    case 'caixa':
      return P(`M${x - 50} ${y - 70} L${x + 50} ${y - 70} L${x + 50} ${y + 14} L${x - 50} ${y + 14} Z`, '#d9a86a') + P(`M${x - 50} ${y - 70} L${x - 36} ${y - 88} L${x + 64} ${y - 88} L${x + 50} ${y - 70} M${x + 50} ${y + 14} L${x + 64} ${y - 4} L${x + 64} ${y - 88}`, '#c4904f') +
        P(`M${x - 6} ${y - 70} L${x - 6} ${y + 14} M${x + 8} ${y - 88} L${x - 6} ${y - 70}`, null, { stroke: '#f3e6cc', sw: 10 }) + P(`M${x - 30} ${y - 30} l10 10 l20 -20`, null, { stroke: '#e46f82', sw: 6 });
    case 'ursinho':
      return C(x - 26, y - 70, 14, it.cor || '#c98a4a') + C(x + 26, y - 70, 14, it.cor || '#c98a4a') + C(x, y - 48, 34, it.cor || '#c98a4a') + E(x, y + 6, 32, 30, it.cor || '#c98a4a') + E(x, y - 40, 14, 10, clarear(it.cor || '#c98a4a', 0.4), { sw: 3 }) + C(x - 11, y - 56, 4, CONTORNO, { stroke: 'none' }) + C(x + 11, y - 56, 4, CONTORNO, { stroke: 'none' }) + C(x, y - 43, 4, CONTORNO, { stroke: 'none' }) + (it.laco ? motivo('coracao', x, y - 14, 0.8, it.laco) : '');
    case 'travesseiro':
      return P(`M${x - 56} ${y - 60} Q${x} ${y - 74} ${x + 56} ${y - 60} Q${x + 66} ${y - 16} ${x + 56} ${y + 24} Q${x} ${y + 36} ${x - 56} ${y + 24} Q${x - 66} ${y - 16} ${x - 56} ${y - 60} Z`, it.cor || '#fbf5e8') + (it.emblemaForma ? motivo(it.emblemaForma, x, y - 18, 1.2, it.emblema || '#e46f82') : '');
    case 'pizza':
      return P(`M${x - 30} ${y - 70} L${x + 40} ${y - 60} L${x + 2} ${y + 14} Z`, '#f6c23a') + P(`M${x - 30} ${y - 70} L${x + 40} ${y - 60}`, null, { stroke: '#c98a4a', sw: 12 }) + C(x + 4, y - 40, 7, '#d63a3a', { sw: 3 }) + C(x - 8, y - 56, 6, '#d63a3a', { sw: 3 }) + C(x + 18, y - 52, 5, '#d63a3a', { sw: 3 });
    case 'coco':
      return P(`M${x - 34} ${y - 30} Q${x - 34} ${y - 76} ${x} ${y - 76} Q${x + 34} ${y - 76} ${x + 34} ${y - 30} Q${x + 34} ${y + 12} ${x} ${y + 12} Q${x - 34} ${y + 12} ${x - 34} ${y - 30} Z`, '#7fae5a') + E(x, y - 70, 20, 7, '#fbf5e8', { sw: 3 }) + P(`M${x + 6} ${y - 70} L${x + 24} ${y - 120}`, null, { stroke: it.canudo || '#e46f82', sw: 7 });
    case 'milho':
      return E(x, y - 50, 18, 44, '#f6c23a') + P(`M${x - 10} ${y - 70} l20 0 M${x - 12} ${y - 50} l24 0 M${x - 10} ${y - 30} l20 0`, null, { stroke: '#d9a02a', sw: 3 }) + P(`M${x} ${y} Q${x - 30} ${y - 30} ${x - 22} ${y - 70} Q${x - 10} ${y - 30} ${x} ${y} Q${x + 30} ${y - 30} ${x + 22} ${y - 70} Q${x + 10} ${y - 30} ${x} ${y} Z`, '#7fae5a', { sw: 4 });
    case 'taca':
      return P(`M${x - 18} ${y - 86} L${x + 18} ${y - 86} Q${x + 18} ${y - 50} ${x} ${y - 46} Q${x - 18} ${y - 50} ${x - 18} ${y - 86} Z`, it.cor || '#f6e08a', { sw: 4 }) + P(`M${x} ${y - 46} L${x} ${y - 10} M${x - 14} ${y - 8} L${x + 14} ${y - 8}`, null, { sw: 5 }) + C(x - 6, y - 72, 3, '#ffffff', { stroke: 'none' }) + C(x + 4, y - 62, 2.5, '#ffffff', { stroke: 'none' });
    case 'colher':
      return P(`M${x} ${y + 10} L${x + 2} ${y - 100}`, null, { sw: 14 }) + P(`M${x} ${y + 10} L${x + 2} ${y - 100}`, null, { stroke: '#c8955a', sw: 7 }) + E(x + 2, y - 120, 18, 26, '#c8955a');
    case 'bandeirinha':
      return P(`M${x} ${y + 10} L${x} ${y - 120}`, null, { sw: 6 }) + P(`M${x} ${y - 120} L${x + 50} ${y - 120} L${x + 50} ${y - 70} L${x + 25} ${y - 84} L${x} ${y - 70} Z`, it.cor || '#e8495f', { sw: 4 });
    case 'frigideira':
      return P(`M${x} ${y + 10} L${x + 4} ${y - 90}`, null, { sw: 16 }) + P(`M${x} ${y + 10} L${x + 4} ${y - 90}`, null, { stroke: '#3a2e2a', sw: 9 }) + E(x + 6, y - 140, 52, 50, '#5a5a66') + E(x + 6, y - 140, 40, 38, '#3a3a44', { sw: 3 }) + P(`M${x - 18} ${y - 162} Q${x - 4} ${y - 176} ${x + 12} ${y - 178}`, null, { stroke: '#ffffff', sw: 5, op: 0.5 }) + (it.ovo ? E(x + 6, y - 140, 22, 18, '#fbf5e8', { sw: 3 }) + C(x + 8, y - 140, 8, '#f6c23a', { stroke: 'none' }) : '');
    case 'grimorio':
      return P(`M${x - 40} ${y - 50} L${x + 36} ${y - 56} L${x + 40} ${y + 12} L${x - 36} ${y + 18} Z`, it.cor || '#3a4a3a') + P(`M${x + 36} ${y - 54} L${x + 46} ${y + 6} L${x + 40} ${y + 12}`, null, { stroke: '#fbf5e8', sw: 8 }) + motivo(it.emblemaForma || 'losango', x, y - 18, 0.9, it.emblema || '#c8b88a') + P(`M${x - 32} ${y - 44} L${x - 30} ${y + 10}`, null, { stroke: escurecer(it.cor || '#3a4a3a', 0.7), sw: 6 });
    case 'garrafa':
      return P(`M${x - 14} ${y - 56} L${x + 14} ${y - 56} L${x + 16} ${y + 14} Q${x} ${y + 22} ${x - 16} ${y + 14} Z`, it.cor || '#7fd3f7', { sw: 4.5 }) +
        P(`M${x - 9} ${y - 70} L${x + 9} ${y - 70} L${x + 9} ${y - 56} L${x - 9} ${y - 56} Z`, '#fbf5e8', { sw: 4 }) + P(`M${x - 8} ${y - 40} L${x - 8} ${y}`, null, { stroke: '#ffffff', sw: 4, op: 0.7 });
    case 'caneca':
      return P(`M${x - 22} ${y - 40} L${x + 22} ${y - 40} L${x + 18} ${y + 10} L${x - 18} ${y + 10} Z`, '#c98a4a') + P(`M${x + 22} ${y - 30} q22 4 18 22 q-4 12 -20 8`, null, { sw: 6 }) + E(x, y - 42, 22, 7, '#fbf5e8');
    case 'microfone':
      return R0(x - 9, y - 70, 18, 80, '#3a3a44', 6, 4) + C(x, y - 84, 20, '#9aa6b5', { sw: 4.5 }) + P(`M${x - 14} ${y - 92} L${x + 14} ${y - 92} M${x - 18} ${y - 82} L${x + 18} ${y - 82} M${x - 14} ${y - 72} L${x + 14} ${y - 72}`, null, { sw: 2.5, op: 0.6 }) + R0(x - 10, y - 44, 20, 10, it.cor || '#e8495f', 3, 3);
    case 'martelo':
      return `<g transform="rotate(-25 ${x} ${y})">` + P(`M${x} ${y + 14} L${x} ${y - 90}`, null, { sw: 16 }) + P(`M${x} ${y + 14} L${x} ${y - 90}`, null, { stroke: '#a8683a', sw: 9 }) + R0(x - 40, y - 126, 80, 40, '#8a5530', 10, 5) + P(`M${x - 26} ${y - 126} L${x - 26} ${y - 86} M${x + 26} ${y - 126} L${x + 26} ${y - 86}`, null, { stroke: '#e8b62e', sw: 6 }) + '</g>';
    case 'pao':
      return `<g transform="rotate(28 ${x} ${y - 40})">` + E(x, y - 40, 22, 86, '#e0a050') + P(`M${x - 10} ${y - 96} l20 -12 M${x - 12} ${y - 60} l22 -12 M${x - 12} ${y - 24} l22 -12 M${x - 10} ${y + 12} l18 -10`, null, { stroke: '#f6d38a', sw: 5 }) + '</g>';
    case 'prancheta':
      return R0(x - 38, y - 96, 76, 104, '#c8955a', 8) + R0(x - 28, y - 82, 56, 82, '#fbfbf5', 3, 3) + R0(x - 16, y - 104, 32, 18, '#9aa6b5', 5, 3.5) + P(`M${x - 18} ${y - 62} l8 8 l14 -16 M${x - 18} ${y - 36} l8 8 l14 -16`, null, { stroke: '#4f8a3a', sw: 4 }) + P(`M${x + 6} ${y - 58} l12 0 M${x + 6} ${y - 32} l12 0 M${x - 18} ${y - 12} l36 0`, null, { stroke: '#9aa6b5', sw: 3.5 });
    case 'bengala':
      return P(`M${x + 4} ${y + 172} L${x} ${y - 14} Q${x - 2} ${y - 46} ${x - 30} ${y - 44} Q${x - 50} ${y - 40} ${x - 46} ${y - 22}`, null, { sw: 16 }) + P(`M${x + 4} ${y + 172} L${x} ${y - 14} Q${x - 2} ${y - 46} ${x - 30} ${y - 44} Q${x - 50} ${y - 40} ${x - 46} ${y - 22}`, null, { stroke: it.cor || '#8a5530', sw: 9 });
    case 'pirulito':
      return P(`M${x} ${y + 10} L${x} ${y - 70}`, null, { stroke: '#fbf5e8', sw: 8 }) + C(x, y - 100, 34, it.cor || '#e8495f') + P(`M${x} ${y - 100} m-6 0 a6 6 0 1 1 12 0 a12 12 0 1 1 -24 0 a18 18 0 1 1 36 0 a24 24 0 1 1 -48 0`, null, { stroke: '#fbf5e8', sw: 4 });
    case 'cesta':
      return E(x - 30, y - 66, 26, 12, '#e0a050', { tf: `rotate(-20 ${x - 30} ${y - 66})` }) + E(x + 10, y - 70, 28, 12, '#c8853a', { tf: `rotate(15 ${x + 10} ${y - 70})` }) + C(x + 34, y - 60, 14, '#e8b060') +
        P(`M${x - 56} ${y - 56} L${x + 56} ${y - 56} L${x + 44} ${y + 6} L${x - 44} ${y + 6} Z`, '#c8955a') + P(`M${x - 50} ${y - 36} L${x + 50} ${y - 36} M${x - 46} ${y - 16} L${x + 46} ${y - 16}`, null, { stroke: '#8a5530', sw: 3.5 }) +
        P(`M${x - 50} ${y - 56} Q${x} ${y - 140} ${x + 50} ${y - 56}`, null, { sw: 12 }) + P(`M${x - 50} ${y - 56} Q${x} ${y - 140} ${x + 50} ${y - 56}`, null, { stroke: '#c8955a', sw: 6 }) + (it.pano ? P(`M${x - 40} ${y - 56} L${x - 20} ${y - 40} L${x + 4} ${y - 56}`, it.pano, { sw: 3.5 }) : '');
    case 'martelo_ferreiro': {
      const brasa = it.brasa ? C(x + 6, y - 120, 14 + 3 * Math.sin((t || 0) * 9), '#ffb040', { stroke: 'none', op: 0.5 }) : '';
      return `<g transform="rotate(24 ${x} ${y})">` + P(`M${x} ${y + 20} L${x} ${y - 100}`, null, { sw: 17 }) + P(`M${x} ${y + 20} L${x} ${y - 100}`, null, { stroke: '#8a5530', sw: 9 }) + R0(x - 20, y - 6, 40, 14, '#3a2e2a', 4, 3.5) +
        P(`M${x - 46} ${y - 134} L${x + 30} ${y - 134} L${x + 48} ${y - 124} L${x + 48} ${y - 98} L${x + 30} ${y - 90} L${x - 46} ${y - 90} Z`, '#6a707c', { sw: 5 }) + P(`M${x - 40} ${y - 124} L${x + 24} ${y - 124}`, null, { stroke: '#aab4c0', sw: 4 }) + '</g>' + brasa;
    }
    case 'pocao': {
      const b = (t || 0) * 3, cor = it.cor || '#7fe07a';
      return C(x, y - 34, 34, '#e9f6fb', { sw: 4.5 }) + P(`M${x - 30} ${y - 26} Q${x} ${y - 36} ${x + 30} ${y - 26} Q${x + 28} ${y + 2} ${x} ${y + 2} Q${x - 28} ${y + 2} ${x - 30} ${y - 26} Z`, cor, { stroke: 'none' }) + C(x, y - 34, 34, null, { sw: 4.5 }) +
        R0(x - 12, y - 92, 24, 30, '#e9f6fb', 4, 4) + R0(x - 15, y - 104, 30, 16, '#a8683a', 5, 4) +
        [0, 1, 2].map((i) => C(f1(x - 10 + i * 10), f1(y - 70 - ((b * 20 + i * 18) % 50)), 4 + i, cor, { sw: 2.5, op: 0.85 })).join('') + C(x - 12, y - 46, 6, '#ffffff', { stroke: 'none', op: 0.8 });
    }
    case 'lanca':
      return P(`M${x} ${y + 170} L${x} ${y - 210}`, null, { sw: 15 }) + P(`M${x} ${y + 170} L${x} ${y - 210}`, null, { stroke: '#8a5530', sw: 8 }) +
        P(`M${x} ${y - 270} L${x + 16} ${y - 222} L${x} ${y - 208} L${x - 16} ${y - 222} Z`, '#dfe5ec', { sw: 4.5 }) + (it.flamula ? P(`M${x + 4} ${y - 204} L${x + 64} ${y - 190} L${x + 4} ${y - 172} Z`, it.flamula, { sw: 4 }) : '');
    case 'moedas':
      return P(`M${x - 34} ${y - 50} Q${x - 50} ${y + 10} ${x} ${y + 12} Q${x + 50} ${y + 10} ${x + 34} ${y - 50} Q${x} ${y - 60} ${x - 34} ${y - 50} Z`, it.cor || '#b07a44') + P(`M${x - 22} ${y - 58} L${x - 12} ${y - 76} L${x + 12} ${y - 76} L${x + 22} ${y - 58}`, it.cor || '#b07a44') + P(`M${x - 20} ${y - 58} Q${x} ${y - 50} ${x + 20} ${y - 58}`, null, { stroke: '#e8b62e', sw: 5 }) +
        P(`M${x - 10} ${y - 30} l0 22 M${x - 18} ${y - 24} q8 -8 16 0 q8 8 -8 10 q-14 2 -8 10 q8 8 16 0`, null, { stroke: '#f6d36a', sw: 4 }) + C(x + 30, y + 6, 10, '#f6c23a', { sw: 3 });
    case 'pano':
      return P(`M${x - 16} ${y - 20} Q${x - 30} ${y + 30} ${x - 10} ${y + 70} L${x + 14} ${y + 64} Q${x + 2} ${y + 30} ${x + 14} ${y - 18} Z`, it.cor || '#fbf5e8', { sw: 4 }) + P(`M${x - 18} ${y + 50} l26 -6`, null, { stroke: it.listra || '#7fa8d8', sw: 4 });
    case 'lanterna':
      return P(`M${x} ${y - 10} L${x} ${y + 20}`, null, { sw: 5 }) + P(`M${x - 20} ${y + 20} L${x + 20} ${y + 20} L${x + 16} ${y + 70} L${x - 16} ${y + 70} Z`, '#f6c23a') + C(x, y + 45, 30, '#f6c23a', { stroke: 'none', op: 0.35 });
    default: return '';
  }
}

// ---------- corpo e roupas ----------
const TORSO = 'M150 298 Q200 286 250 298 Q268 304 266 324 L262 414 Q200 424 138 414 L134 324 Q132 304 150 298 Z';
const TORSO_BARRIGA = 'M150 298 Q200 286 250 298 Q270 304 272 330 Q284 378 264 416 Q200 430 136 416 Q116 378 128 330 Q130 304 150 298 Z';

function pernas(r, pele) {
  const s = [];
  const corPerna = r.calca ? r.calca.cor : (r.meias ? r.meias.cor : pele);
  const L = 'M178 404 L176 548', R = 'M222 404 L224 548';
  s.push(tubo(L, corPerna, 38), tubo(R, corPerna, 38));
  if (!r.calca && r.meias && r.meias.listras) for (const y of [478, 500, 522, 544]) s.push(P(`M158 ${y} L196 ${y} M204 ${y} L242 ${y}`, null, { stroke: r.meias.listras, sw: 9 }));
  if (r.calca && r.calca.estampa === 'remendo') s.push(motivo('remendo', 176, 480, 0.7, r.calca.corEstampa || clarear(r.calca.cor, 0.3)));
  if (r.calca && r.calca.estampa && r.calca.estampa !== 'remendo') { s.push(padraoArea(r.calca, 'M157 400 L199 400 L197 550 L155 550 Z')); s.push(padraoArea(r.calca, 'M201 400 L243 400 L245 550 L203 550 Z')); }
  if (r.calca && r.calca.listras) for (const y of [440, 480, 520]) s.push(P(`M158 ${y} L196 ${y} M204 ${y} L242 ${y}`, null, { stroke: r.calca.listras, sw: 6 }));
  if (r.shorts) {
    s.push(P('M138 404 L262 404 L266 470 Q244 478 222 472 L206 440 L194 440 L178 472 Q156 478 134 470 Z', r.shorts.cor));
    if (r.shorts.faixa) s.push(P('M140 412 L136 468 M260 412 L264 468', null, { stroke: r.shorts.faixa, sw: 7 }));
  }
  return s.join('');
}
function botas(b, pele) {
  if (!b) return '';
  if (b.cano === 'chinelo') { const pe = 'M150 560 Q150 548 176 548 Q200 548 200 562 L200 584 Q200 590 190 590 L146 590 Q134 590 136 580 Z'; return P('M134 590 L202 590', null, { stroke: b.cor, sw: 10 }) + P(espelhoX('M134 590 L202 590'), null, { stroke: b.cor, sw: 10 }) + P(pe, pele) + P(espelhoX(pe), pele) + P('M160 562 L176 576 L192 562', null, { stroke: b.sola || b.cor, sw: 6 }) + P(espelhoX('M160 562 L176 576 L192 562'), null, { stroke: b.sola || b.cor, sw: 6 }); }
  const cano = b.cano || 'alto';
  const topo = { alto: 518, baixo: 550, tenis: 554, pantufa: 556 }[cano] ?? 518;
  let d = `M152 ${topo} L198 ${topo} L200 576 Q200 588 190 588 L144 588 Q132 588 134 576 Q138 562 152 558 Z`;
  if (cano === 'pantufa') d = `M150 ${topo} Q176 ${topo - 10} 200 ${topo} L202 580 Q202 590 190 590 L140 590 Q122 590 124 574 Q128 560 150 ${topo} Z`;
  const cd = b.corDir || b.cor;
  let s = P(d, b.cor) + P(espelhoX(d), cd);
  if (cano === 'alto') s += P(`M152 ${topo + 10} L198 ${topo + 10}`, null, { stroke: escurecer(b.cor, 0.7), sw: 5 }) + P(`M202 ${topo + 10} L248 ${topo + 10}`, null, { stroke: escurecer(cd, 0.7), sw: 5 });
  if (b.orelhas === 'coelho') {
    // orelhas de coelho em pé em cima de cada pantufa (bem visíveis abaixo da roupa)
    const orelha = (x, inc) => { const tip = topo - 46; return P(`M${x - 9} ${topo + 4} Q${x - 14 + inc} ${tip + 6} ${x + inc} ${tip} Q${x + 14 + inc} ${tip + 6} ${x + 9} ${topo + 4} Z`, b.cor, { sw: 4 }) + P(`M${x - 3} ${topo} Q${x - 5 + inc} ${tip + 16} ${x + inc} ${tip + 10} Q${x + 5 + inc} ${tip + 16} ${x + 3} ${topo} Z`, b.dentro || '#f2a0b8', { stroke: 'none' }); };
    s += orelha(150, -8) + orelha(172, -2) + orelha(228, 2) + orelha(250, 8);
  }
  if (b.orelhas === 'gato') s += [158, 242].map((x) => P(`M${x - 18} ${topo + 4} L${x - 14} ${topo - 20} L${x - 2} ${topo} Z M${x + 2} ${topo} L${x + 14} ${topo - 20} L${x + 18} ${topo + 4} Z`, b.cor, { sw: 4 })).join('');
  if (b.olhinhos) s += [168, 232].map((x) => C(x - 8, topo + 18, 3.5, CONTORNO, { stroke: 'none' }) + C(x + 8, topo + 18, 3.5, CONTORNO, { stroke: 'none' })).join('');
  if (b.laco) s += motivo('coracao', 176, topo + 4, 0.75, b.laco) + motivo('coracao', 224, topo + 4, 0.75, b.laco);
  if (cano === 'tenis') s += P('M136 578 L200 578 M200 578 L264 578', null, { stroke: b.sola || '#e46f82', sw: 9 }) + P('M152 566 L182 560 M248 566 L218 560', null, { stroke: b.sola || '#e46f82', sw: 4 });
  return s;
}
function tronco(r, pele, barriga) {
  const s = [];
  const camisa = r.camisa;
  s.push(P('M186 270 L214 270 L214 300 L186 300 Z', pele)); // pescoço
  s.push(P(barriga ? TORSO_BARRIGA : TORSO, camisa ? camisa.cor : (r.tunica ? r.tunica.cor : pele)));
  if (camisa && camisa.estampa) s.push(padraoArea(camisa, barriga ? TORSO_BARRIGA : TORSO));
  if (camisa && camisa.listras) for (const y of [330, 360, 390]) s.push(P(`M138 ${y} L262 ${y}`, null, { stroke: camisa.listras, sw: 6 }));
  if (r.tunica) {
    const y = { longa: 556, media: 500 }[r.tunica.comprimento] ?? 486;
    const larg = { longa: 98, media: 90 }[r.tunica.comprimento] ?? 82;
    const d = `M150 298 Q200 286 250 298 Q268 304 266 324 L${200 + larg} ${y} Q200 ${y + 14} ${200 - larg} ${y} L134 324 Q132 304 150 298 Z`;
    s.push(P(d, r.tunica.cor), padraoArea(r.tunica, d));
    if (r.tunica.babado) { let b = `M${200 - larg} ${y}`; for (let i = 0; i < 8; i++) { const x0 = 200 - larg + (i * 2 * larg) / 8, x1 = x0 + (2 * larg) / 8; b += ` Q${f1((x0 + x1) / 2)} ${y + 26} ${f1(x1)} ${y}`; } s.push(P(b + ` L${200 + larg} ${y - 4} L${200 - larg} ${y - 4} Z`, r.tunica.babado)); }
    if (r.tunica.borda) s.push(P(`M${200 - larg + 3} ${y - 9} Q200 ${y + 5} ${200 + larg - 3} ${y - 9}`, null, { stroke: r.tunica.borda, sw: 9 }), P(`M200 300 L200 ${y + 6}`, null, { stroke: r.tunica.borda, sw: 7 }));
    s.push(estampar(r.tunica, 'tunica_' + ({ longa: 'longa', media: 'media' }[r.tunica.comprimento] || 'curta')));
  }
  if (r.saia) {
    const d = 'M140 398 L260 398 L290 494 Q200 512 110 494 Z';
    s.push(P(d, r.saia.cor), padraoArea(r.saia, d));
    if (r.saia.babado) { let b = 'M110 494'; for (let i = 0; i < 7; i++) { const x0 = 110 + i * 180 / 7, x1 = x0 + 180 / 7; b += ` Q${f1((x0 + x1) / 2)} 522 ${f1(x1)} 494`; } s.push(P(b + ' Z', r.saia.babado)); }
    if (r.saia.borda) s.push(P('M114 486 Q200 503 286 486', null, { stroke: r.saia.borda, sw: 8 }));
    s.push(estampar(r.saia, 'saia', '#8e2a2e'));
  }
  if (camisa && camisa.manga === 'regata') s.push(P('M150 298 Q162 316 146 336 M250 298 Q238 316 254 336', null, { sw: 4 }));
  if (camisa && camisa.gola === 'amarrada') s.push(P('M188 300 L200 330 L212 300', null, { sw: 4 }), P('M192 312 L208 318 M192 322 L206 326', null, { stroke: '#8a5530', sw: 3 }));
  else if (camisa && camisa.gola === 'paleto') s.push(P('M176 298 L200 360 L224 298 Z', camisa.interna || '#fbf5e8', { sw: 4.5 }), P('M150 300 L176 298 L192 340 L170 352 Z', escurecer(camisa.cor, 0.85), { sw: 4.5 }), P(espelhoX('M150 300 L176 298 L192 340 L170 352 Z'), escurecer(camisa.cor, 0.85), { sw: 4.5 }), C(200, 378, 5, camisa.botao || '#e8b62e', { sw: 3 }));
  else if (camisa && camisa.gola === 'redonda') s.push(P('M176 296 Q200 314 224 296', null, { sw: 4.5 }));
  else if (camisa) s.push(P('M200 302 L172 294 L182 318 Z', camisa.cor, { sw: 4.5 }), P('M200 302 L228 294 L218 318 Z', camisa.cor, { sw: 4.5 }));
  if (r.armadura) {
    const a = r.armadura;
    s.push(P('M146 302 Q200 290 254 302 L260 392 Q200 418 140 392 Z', a.cor));
    s.push(P('M200 300 L200 410', null, { stroke: a.sombra || escurecer(a.cor), sw: 5 }), P('M158 320 Q176 312 190 316', null, { stroke: '#ffffff', sw: 6, op: 0.6 }));
    if (a.borda) s.push(P('M146 302 Q200 290 254 302 L260 392 Q200 418 140 392 Z', null, { stroke: a.borda, sw: 7 }));
    if (a.detalhe) s.push(a.emblema ? motivo(a.emblema, 200, 352, 1.3, a.detalhe) : P('M182 344 L200 334 L218 344 L200 372 Z', a.detalhe, { sw: 4 }));
    if (a.estampa === 'remendo') s.push(motivo('remendo', 166, 378, 0.9, a.corEstampa || '#c8955a'), motivo('remendo', 238, 330, 0.7, a.corEstampa || '#c8955a'));
    s.push(P('M140 404 L260 404 L266 452 L234 456 L232 420 L168 420 L166 456 L134 452 Z', a.sombra || escurecer(a.cor)));
  }
  if (r.colete) {
    const L = 'M150 298 Q140 302 136 324 L138 414 L186 418 L190 334 L176 300 Z';
    s.push(P(L, r.colete.cor), P(espelhoX(L), r.colete.cor));
    if (r.colete.borda) s.push(P('M176 300 L190 334 L186 418', null, { stroke: r.colete.borda, sw: 6 }), P(espelhoX('M176 300 L190 334 L186 418'), null, { stroke: r.colete.borda, sw: 6 }));
    s.push(estampar(r.colete, 'colete'));
  }
  if (camisa && camisa.botoes) for (const y of [324, 352, 380]) s.push(C(200, y, 5, camisa.botoes, { sw: 3 }));
  if (r.gravata && r.gravata.tipo === 'borboleta') s.push(P('M200 308 L176 296 L176 322 Z', r.gravata.cor, { sw: 4 }), P('M200 308 L224 296 L224 322 Z', r.gravata.cor, { sw: 4 }), C(200, 309, 6, escurecer(r.gravata.cor), { sw: 3 }));
  else if (r.gravata) s.push(P('M194 304 L206 304 L210 314 L205 362 L200 370 L195 362 L190 314 Z', r.gravata.cor, { sw: 4 }));
  if (r.suspensorio) s.push(P('M160 300 L168 404 M240 300 L232 404', null, { sw: 14 }), P('M160 300 L168 404 M240 300 L232 404', null, { stroke: r.suspensorio.cor, sw: 8 }), C(167, 396, 6, r.suspensorio.botao || '#f2c94c', { sw: 3 }), C(233, 396, 6, r.suspensorio.botao || '#f2c94c', { sw: 3 }));
  if (r.faixa) {
    const [c1, c2] = r.faixa.cores || ['#2f8a4a', '#f2c94c'];
    s.push(P('M150 300 L180 296 L266 396 L250 420 Z', c1, { sw: 4.5 }), P('M165 298 L258 408', null, { stroke: c2, sw: 7 }), r.faixa.medalha === false ? '' : C(236, 380, 13, '#e8b62e', { sw: 3.5 }) + motivo('estrela', 236, 380, 0.55, '#fbf5e8'));
  }
  if (r.jabot) s.push(P('M184 298 L216 298 L222 330 Q210 340 200 332 Q190 340 178 330 Z', r.jabot.cor || '#fbf5e8', { sw: 4 }), P('M186 316 Q200 324 214 316', null, { sw: 3 }));
  if (r.colar) s.push(P('M172 300 Q200 336 228 300', null, { stroke: r.colar.cor, sw: 4 }), C(200, 330, 9, r.colar.cor, { sw: 4 }));
  if (r.avental) { const av = r.avental; s.push(P('M164 318 L236 318 L240 400 L262 404 L258 520 Q200 532 142 520 L138 404 L160 400 Z', av.cor), P('M164 318 L150 296 M236 318 L250 296', null, { stroke: av.cor, sw: 6 }), P('M176 448 L224 448 L222 486 L178 486 Z', av.bolso || escurecer(av.cor, 0.92), { sw: 4 })); if (av.emblemaForma) s.push(motivo(av.emblemaForma, 200, 360, 1, av.emblema || '#e46f82')); }
  if (r.cinto && !(r.avental && r.avental.semCinto !== false)) {
    s.push(P('M136 398 Q200 408 264 398 L264 416 Q200 426 136 416 Z', r.cinto.cor, { sw: 4.5 }));
    s.push(P('M188 400 L212 400 L212 420 L188 420 Z', r.cinto.fivela || '#e8b62e', { sw: 4 }), P('M194 406 L206 406 L206 414 L194 414 Z', r.cinto.cor, { stroke: 'none' }));
  }
  if (r.bolsa) {
    const b = r.bolsa;
    if (b.tipo === 'pochete') s.push(P('M214 410 L258 406 L262 440 Q238 448 216 442 Z', b.cor, { sw: 4.5 }), P('M216 420 L260 416', null, { sw: 3.5 }));
    else {
      const dir = b.lado !== 'esq';
      const alca = dir ? 'M160 302 L240 420' : 'M240 302 L160 420';
      s.push(P(alca, null, { sw: 13 }), P(alca, null, { stroke: b.cor, sw: 6 }));
      const bx = dir ? 214 : 132;
      s.push(P(`M${bx} 414 L${bx + 54} 414 L${bx + 54} 462 Q${bx + 27} 470 ${bx} 462 Z`, b.cor), P(`M${bx} 414 L${bx + 54} 414 L${bx + 50} 438 Q${bx + 27} 446 ${bx + 4} 438 Z`, escurecer(b.cor, 0.85), { sw: 4.5 }), C(bx + 27, 438, 5, '#e8b62e', { sw: 3 }));
    }
  }
  return s.join('');
}
// Motivos pequenos para estampas e emblemas: coracao, estrela, lua, caveira, remendo, flor, livro, raio, losango.
function motivo(tipo, x, y, k, cor) {
  const sw = Math.max(2.5, 4 * k);
  switch (tipo) {
    case 'coracao': return P(`M${x} ${y + 12 * k} C${x - 18 * k} ${y} ${x - 14 * k} ${y - 14 * k} ${x} ${y - 6 * k} C${x + 14 * k} ${y - 14 * k} ${x + 18 * k} ${y} ${x} ${y + 12 * k} Z`, cor, { sw });
    case 'estrela': { let d = ''; for (let i = 0; i < 10; i++) { const r = (i % 2 ? 6 : 14) * k, a = rad(-90 + i * 36); d += (i ? 'L' : 'M') + f1(x + r * Math.cos(a)) + ' ' + f1(y + r * Math.sin(a)); } return P(d + 'Z', cor, { sw }); }
    case 'lua': return P(`M${x - 2 * k} ${y - 14 * k} a14 14 0 1 0 ${14 * k} ${22 * k} a11 11 0 1 1 ${-14 * k} ${-22 * k} Z`, cor, { sw });
    case 'caveira': return P(`M${x - 12 * k} ${y + 2 * k} C${x - 14 * k} ${y - 16 * k} ${x + 14 * k} ${y - 16 * k} ${x + 12 * k} ${y + 2 * k} L${x + 8 * k} ${y + 6 * k} L${x + 8 * k} ${y + 12 * k} L${x - 8 * k} ${y + 12 * k} L${x - 8 * k} ${y + 6 * k} Z`, cor, { sw }) + C(x - 5 * k, y - 2 * k, 3.5 * k, CONTORNO, { stroke: 'none' }) + C(x + 5 * k, y - 2 * k, 3.5 * k, CONTORNO, { stroke: 'none' });
    case 'remendo': return P(`M${x - 12 * k} ${y - 10 * k} L${x + 12 * k} ${y - 12 * k} L${x + 13 * k} ${y + 10 * k} L${x - 11 * k} ${y + 12 * k} Z`, cor, { sw }) + P(`M${x - 8 * k} ${y - 7 * k} l3 3 M${x + 6 * k} ${y - 8 * k} l3 3 M${x - 7 * k} ${y + 7 * k} l3 3 M${x + 7 * k} ${y + 6 * k} l3 3`, null, { sw: 2.5 });
    case 'flor': return flor(x, y, cor);
    case 'livro': return P(`M${x - 14 * k} ${y - 10 * k} L${x} ${y - 6 * k} L${x + 14 * k} ${y - 10 * k} L${x + 14 * k} ${y + 10 * k} L${x} ${y + 14 * k} L${x - 14 * k} ${y + 10 * k} Z M${x} ${y - 6 * k} L${x} ${y + 14 * k}`, cor, { sw });
    case 'raio': return P(`M${x + 4 * k} ${y - 16 * k} L${x - 10 * k} ${y + 2 * k} L${x} ${y + 2 * k} L${x - 4 * k} ${y + 16 * k} L${x + 10 * k} ${y - 2 * k} L${x} ${y - 2 * k} Z`, cor, { sw });
    default: return P(`M${x} ${y - 14 * k} L${x + 12 * k} ${y} L${x} ${y + 14 * k} L${x - 12 * k} ${y} Z`, cor, { sw });
  }
}
let _clipN = 0;
// Estampas de área inteira (xadrez, listras, chita, bolinhas) recortadas no formato da peça.
function padraoArea(camada, d) {
  const tipo = camada && camada.estampa;
  if (!['xadrez', 'chita', 'bolinhas', 'listras_v'].includes(tipo)) return '';
  const id = 'clp' + (++_clipN) + Math.random().toString(36).slice(2, 6);
  const c2 = camada.corEstampa || escurecer(camada.cor, 0.75);
  let g = '';
  if (tipo === 'xadrez') {
    for (let x = 60; x < 340; x += 26) g += `<path d="M${x} 280 L${x} 620" stroke="${c2}" stroke-width="9" opacity="0.55"/>`;
    for (let y = 290; y < 620; y += 26) g += `<path d="M60 ${y} L340 ${y}" stroke="${c2}" stroke-width="9" opacity="0.55"/>`;
  } else if (tipo === 'listras_v') {
    for (let x = 64; x < 340; x += 24) g += `<path d="M${x} 280 L${x} 620" stroke="${c2}" stroke-width="8"/>`;
  } else if (tipo === 'bolinhas') {
    for (let y = 300, l = 0; y < 620; y += 26, l++) for (let x = 70 + (l % 2) * 13; x < 340; x += 26) g += `<circle cx="${x}" cy="${y}" r="5" fill="${c2}"/>`;
  } else {
    const cores = camada.cores || ['#e8495f', '#f2c94c', '#3a9ad9', '#7fae5a'];
    let i = 0;
    for (let y = 310, l = 0; y < 620; y += 34, l++) for (let x = 76 + (l % 2) * 17; x < 340; x += 34) { g += motivo('flor', x, y, 1, cores[i++ % cores.length]) + `<circle cx="${x + 15}" cy="${y + 12}" r="3" fill="#fbf5e8"/>`; }
  }
  return `<defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs><g clip-path="url(#${id})">${g}</g>` + P(d, null);
}

const ESTAMPA_POS = {
  saia: [[156, 458], [200, 474], [244, 458], [178, 430], [222, 430]],
  tunica_curta: [[166, 452], [234, 452], [200, 470]],
  tunica_longa: [[150, 528], [250, 528], [200, 512], [170, 470], [230, 470]],
  tunica_media: [[160, 476], [240, 476], [200, 456], [178, 420], [222, 420]],
  colete: [[158, 372], [242, 392]],
  capa: [[116, 530], [284, 530]],
};
function estampar(camada, lugar, corPadrao) {
  if (!camada || !camada.estampa || camada.estampa === 'flor' && lugar === 'saia' && false) return '';
  const tipo = camada.estampa;
  if (['arabesco', 'arminho', 'xadrez', 'chita', 'bolinhas', 'listras_v'].includes(tipo) || (tipo === 'lua' && lugar === 'capa')) return '';
  const cor = camada.corEstampa || corPadrao || '#f2c94c';
  return (ESTAMPA_POS[lugar] || []).map(([x, y]) => motivo(tipo, x, y, lugar === 'colete' ? 0.8 : 0.75, tipo === 'remendo' ? (camada.corEstampa || clarear(camada.cor, 0.3)) : cor)).join('');
}

function flor(x, y, cor) {
  return P(`M${x} ${y - 9} Q${x + 6} ${y - 2} ${x} ${y + 3} Q${x - 6} ${y - 2} ${x} ${y - 9} Z M${x - 10} ${y + 2} Q${x - 3} ${y} ${x} ${y + 5} Q${x - 6} ${y + 9} ${x - 10} ${y + 2} Z M${x + 10} ${y + 2} Q${x + 3} ${y} ${x} ${y + 5} Q${x + 6} ${y + 9} ${x + 10} ${y + 2} Z`, cor, { stroke: 'none' });
}
function capa(c, t, parte) {
  if (!c) return '';
  const vento = 6 * Math.sin((t || 0) * 2.2);
  if (parte === 'tras') {
    const lg = c.longa ? 12 : 0, ab = c.longa ? 30 : 0;
    let s = P(`M144 300 L256 300 L${f1(306 + ab + vento)} ${566 + lg} Q200 ${590 + lg} ${f1(94 - ab + vento)} ${566 + lg} Z`, c.cor);
    
    s += estampar(c, 'capa');
    if (c.forro) s += P(`M${f1(100 + vento)} 560 Q200 582 ${f1(300 + vento)} 560`, null, { stroke: c.forro, sw: 6 });
    if (c.borda) s += P(`M${f1(98 + vento)} 560 Q200 584 ${f1(302 + vento)} 560`, null, { stroke: c.borda, sw: 8 });
    if (c.estampa === 'arabesco') for (const x of [118, 282]) s += P(`M${x + vento - 12} 536 q6 -12 12 0 t12 0 M${x + vento - 6} 520 q6 -10 12 0`, null, { stroke: c.borda || '#e8b62e', sw: 3.5 });
    if (c.estampa === 'lua') s += P(`M${f1(108 + vento)} 520 a12 12 0 1 0 14 18 a9 9 0 1 1 -14 -18 Z`, c.borda || '#f2c94c', { sw: 3 });
    if (c.estampa === 'arminho') s += P(`M${f1(94 + vento)} 566 Q200 590 ${f1(306 + vento)} 566 L${f1(300 + vento)} 540 Q200 562 ${f1(100 + vento)} 540 Z`, '#fbf5e8') + [130, 170, 230, 270].map((x) => P(`M${x + vento} 556 l0 10`, null, { sw: 5 })).join('');
    return s;
  }
  // frente: manto sobre os ombros (gola alta fica atrás da cabeça)
  const L = 'M200 292 C168 290 134 298 120 330 L114 392 Q138 384 160 394 L170 326 Q186 304 200 304 Z';
  let s = P(L, c.cor) + P(espelhoX(L), c.cor);
  if (c.borda) s += P('M114 392 Q138 384 160 394 L170 326', null, { stroke: c.borda, sw: 7 }) + P(espelhoX('M114 392 Q138 384 160 394 L170 326'), null, { stroke: c.borda, sw: 7 });
  if (c.estampa === 'arminho') s += P('M200 296 C168 294 134 302 124 330 L128 344 C140 318 170 310 200 312 Z', '#fbf5e8', { sw: 4 }) + P(espelhoX('M200 296 C168 294 134 302 124 330 L128 344 C140 318 170 310 200 312 Z'), '#fbf5e8', { sw: 4 });
  s += C(200, 304, 11, c.fecho || '#e8b62e', { sw: 4 });
  return s;
}

// Gola alta em leque: fica atrás da cabeça e aparece dos dois lados do rosto.
function golaAlta(c) {
  if (!c || !c.gola_alta) return '';
  const d = 'M150 324 L30 150 Q48 138 62 152 Q130 262 200 266 Q270 262 338 152 Q352 138 370 150 L250 324 Z';
  return P(d, c.forro || escurecer(c.cor, 0.8)) + P('M30 150 Q48 138 62 152 M338 152 Q352 138 370 150', null, { stroke: c.borda || '#e8b62e', sw: 8 }) +
    P('M32 152 L150 324 M368 152 L250 324', null, { stroke: c.borda || '#e8b62e', sw: 8 });
}

function cachecol(c, t) {
  if (!c) return '';
  const v = 4 * Math.sin((t || 0) * 3);
  let s = P('M150 300 Q200 330 250 300 L252 322 Q200 352 148 322 Z', c.cor) + P(`M222 318 L238 318 L${246 + v} 404 L${214 + v} 404 Z`, c.cor);
  if (c.listra) s += P('M160 312 Q200 334 240 312', null, { stroke: c.listra, sw: 6 }) + P(`M${216 + v} 380 L${246 + v} 380`, null, { stroke: c.listra, sw: 6 });
  return s + P(`M${216 + v} 404 l0 10 M${226 + v} 404 l0 10 M${236 + v} 404 l0 10 M${244 + v} 404 l0 10`, null, { sw: 3.5 });
}

function aura(a, t) {
  const k = 1 + 0.05 * Math.sin((t || 0) * 3);
  const pts = [];
  for (let i = 0; i < 18; i++) { const ang = rad(i * 20), r = (i % 2 ? 0.86 : 1) * (1 + 0.06 * Math.sin((t || 0) * 5 + i)); pts.push([200 + 170 * k * r * Math.cos(ang), 330 + 290 * k * r * Math.sin(ang)]); }
  const d = 'M' + pts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join(' L') + ' Z';
  return E(200, 330, 200 * k, 320 * k, a.cor, { stroke: 'none', op: 0.18 }) + `<path d="${d}" fill="${a.cor}" opacity="0.28" stroke="${a.cor}" stroke-width="6" stroke-linejoin="round"/>`;
}

function toalha(tw) {
  if (!tw) return '';
  // toalha estreita em volta do pescoço, pontas caindo no peito
  const L = 'M196 296 C178 292 160 298 158 314 L160 384 L182 382 L180 318 C184 308 192 304 200 304 Z';
  const R = 'M204 296 C222 292 240 298 242 314 L240 364 L218 362 L220 318 C216 308 208 304 200 304 Z';
  let s = P(L, tw.cor, { sw: 4.5 }) + P(R, tw.cor, { sw: 4.5 });
  if (tw.listra) s += P('M160 372 L181 370', null, { stroke: tw.listra, sw: 6 }) + P('M219 352 L240 352', null, { stroke: tw.listra, sw: 6 });
  return s;
}

// ---------- montagem do personagem ----------
/**
 * Desenha um personagem.
 * @param {string} id  penelope | morgana | kenji | augusto | damiao (ou outro de personagens.json)
 * @param {object} o   { roupa, ajustes, remover, expressao, pose, boca (0..1 para falar), piscar, t (segundos),
 *                       olhar (-1..1), virado ('dir'|'esq'), pulo (px), inclinar (graus), item, sombra, respirar }
 * @returns {string}   <svg> de 400x680 (pés em 200,665)
 */
function personagem(id, o = {}) {
  const { personagens } = dados();
  if (id === 'rosalie') id = 'penelope'; // nome antigo
  const pers = personagens[id];
  if (!pers) throw new Error(`Personagem "${id}" não existe. Opções: ${Object.keys(personagens).filter((k) => !k.startsWith('_')).join(', ')}`);
  const r = montarRoupa(pers, id, o.roupa, o.ajustes, o.remover);
  if (o.item !== undefined) r.item = o.item === null ? undefined : (typeof o.item === 'string' ? { tipo: o.item } : o.item);
  if (o.item2 !== undefined) r.item2 = o.item2 === null ? undefined : (typeof o.item2 === 'string' ? { tipo: o.item2 } : o.item2);
  const t = o.t || 0;
  const pele = pers.pele;
  const exprNome = o.expressao || 'neutro';
  const ex = typeof exprNome === 'object' ? exprNome : EXPRESSOES[exprNome];
  if (!ex) throw new Error(`Expressão "${exprNome}" não existe. Opções: ${Object.keys(EXPRESSOES).join(', ')}`);
  const poseNome = o.pose || pers.pose_padrao || 'parado';
  let pose = typeof poseNome === 'object' ? poseNome : POSES[poseNome];
  if (!pose) throw new Error(`Pose "${poseNome}" não existe. Opções: ${Object.keys(POSES).join(', ')}`);

  // quem segura item em pose parada abre um pouco o braço, para o objeto não ficar colado no corpo
  if (pose.cruzado && (r.item || r.item2)) pose = POSES.parado;
  if (poseNome === 'parado' || pose === POSES.parado) {
    pose = { ...pose };
    if (r.item) pose.d = [30, 20];
    if (r.item2) pose.e = [30, 20];
  }
  const corpoTipo = pers.corpo || {};
  const ac = pers.acessorios || {};
  const temChapeu = !!((r.chapeu && !['tiara_flores', 'mascara_dormir'].includes(r.chapeu.tipo)) || r.capuz);
  const manterLaco = r.chapeu && r.chapeu.manterLaco, manterBandana = r.chapeu && r.chapeu.manterBandana;
  const ch = chapeu(r.chapeu, t);
  const cp = capuz(r.capuz);
  const cab = (CABELOS[pers.cabelo.estilo] || CABELOS.liso_curto)(pers.cabelo.cor, pers.cabelo.sombra || escurecer(pers.cabelo.cor));
  const manga = r.camisa ? { cor: r.camisa.cor, tipo: r.camisa.manga } : r.tunica ? { cor: r.tunica.cor, tipo: 'longa' } : r.armadura ? { cor: '#3a2e2a', tipo: 'longa' } : null;
  const luvas = r.luvas ? r.luvas.cor : null;

  // braços
  const aceno = pose.aceno ? 18 * Math.sin(t * 9) : 0;
  const gE = bracoGeo(-1, pose.e[0], pose.e[1] + (pose.aceno === 'e' ? aceno : 0), pose.e[2]);
  const gD = bracoGeo(1, pose.d[0], pose.d[1] + (pose.aceno === 'd' ? aceno : 0), pose.d[2]);
  let bracosNaFrente = '';
  const bracos = () => {
    let s = '';
    const desenhaItemNaMao = (g, it) => (it ? item(it, g.H, t) + C(g.H[0], g.H[1], 18, luvas || pele) : '');
    if (pose.cruzado) {
      s += bracosCruzados(pele, manga, luvas);
    } else {
      // braço levantado (mão acima do ombro ou no rosto) vai na frente da cabeça
      const frente = (g) => g.H[1] < 340;
      for (const [g, it] of [[gE, r.item2], [gD, r.item]]) {
        const d = desenharBraco(g, pele, manga, luvas) + desenhaItemNaMao(g, it);
        if (frente(g)) bracosNaFrente += d; else s += d;
      }
    }
    return s;
  };

  // cabeça
  const piscar = o.piscar || (o.piscarAuto && (t % 3.2) < 0.12);
  let tipoOlho = piscar ? 'fechado' : ex.olhos;
  let oculosEscuros = tipoOlho === 'oculos_escuros';
  if (oculosEscuros) tipoOlho = 'normal';
  const olhar = (o.olhar || 0) * 5;
  const cabeca = [];
  if (['afro', 'liso_curto', 'espetado', 'careca', 'coque', 'calvo_lados', 'cacheado_curto', 'maria_chiquinha', 'penteado'].includes(pers.cabelo.estilo)) {
    cabeca.push(E(88, 230, 17, 22, pele), E(312, 230, 17, 22, pele));
  }
  const rosto = corpoTipo.rosto || 1;
  cabeca.push(E(200, 200, 114 * rosto, 106 * (rosto > 1 ? 1 + (rosto - 1) * 0.4 : 1), pele));
  cabeca.push(E(200 - 74 * rosto, 262, 19 * rosto, 11 * rosto, pers.bochecha || '#f2898f', { stroke: 'none', op: 0.55 }), E(200 + 74 * rosto, 262, 19 * rosto, 11 * rosto, pers.bochecha || '#f2898f', { stroke: 'none', op: 0.55 }));
  cabeca.push(`<g transform="translate(${olhar} 0)">` + olho(EYE_L[0], EYE_L[1], tipoOlho, pers.olhos, pele, -1) + olho(EYE_R[0], EYE_R[1], tipoOlho, pers.olhos, pele, 1) + '</g>');
  cabeca.push(boca(ex.boca, o.boca));

  const acessCabeca = [];
  if (manterLaco || manterBandana) acessCabeca.push(ch.frente);
  if (ac.bandana && (!temChapeu || manterBandana)) {
    const bc = ac.bandana.cor, bs = ac.bandana.sombra || escurecer(bc);
    const v = 6 * Math.sin(t * 5);
    acessCabeca.push(P(`M96 156 C70 150 50 170 ${30 + v} 200 C58 190 76 184 92 182 Z`, bc), P(`M92 166 C66 176 52 206 ${46 - v} 236 C70 214 86 196 100 186 Z`, bs));
    acessCabeca.push(P('M88 176 C120 138 280 138 312 176 L314 150 C280 112 120 112 86 150 Z', bc), P('M96 160 C140 132 260 132 304 160', null, { stroke: bs, sw: 4 }));
    acessCabeca.push(E(92, 168, 16, 14, bc));
  }
  if (ac.laco && (!temChapeu || manterLaco)) {
    const lc = ac.laco.cor, ls = ac.laco.sombra || escurecer(lc);
    acessCabeca.push(P('M112 108 C70 70 54 120 84 140 C96 148 108 132 112 120 Z', lc), P('M128 110 C150 60 196 82 176 116 C168 128 146 126 132 122 Z', lc));
    acessCabeca.push(P('M110 122 L96 172 L110 166 L118 176 L120 126 Z', ls), P('M122 120 L134 168 L144 158 L154 166 L132 118 Z', ls));
    acessCabeca.push(C(121, 116, 14, ls));
  }
  if (!(manterLaco || manterBandana)) acessCabeca.push(ch.frente);
  if (ac.fone) {
    const fc = ac.fone.cor, fs = ac.fone.sombra || escurecer(fc);
    if (!r.chapeu) acessCabeca.push(P('M84 210 C76 80 324 80 316 210', null, { sw: 18 }), P('M84 210 C76 80 324 80 316 210', null, { stroke: fc, sw: 9 }));
    acessCabeca.push(P('M64 192 Q64 176 80 176 L96 176 L96 256 L80 256 Q64 256 64 240 Z', fc), P(espelhoX('M64 192 Q64 176 80 176 L96 176 L96 256 L80 256 Q64 256 64 240 Z'), fc));
    acessCabeca.push(P('M72 196 L72 236', null, { stroke: fs, sw: 6 }), P('M328 196 L328 236', null, { stroke: fs, sw: 6 }));
  }
  // marcas de rosto dos NPCs: sardas, rugas, barba, bigode, bobes, pérolas e apito
  if (ac.sardas) for (const [x, y] of [[118, 246], [132, 252], [124, 260], [282, 246], [268, 252], [276, 260]]) acessCabeca.push(C(x, y, 3.2, ac.sardas.cor || '#c8784a', { stroke: 'none' }));
  if (ac.rugas) acessCabeca.push(P('M110 214 l-14 -6 M110 226 l-16 2 M290 214 l14 -6 M290 226 l16 2', null, { sw: 3.2, op: 0.7 }), P('M160 252 q-4 10 4 18 M240 252 q4 10 -4 18', null, { sw: 3, op: 0.45 }));
  if (ac.barba) {
    const bc = ac.barba.cor;
    if (ac.barba.tipo === 'cavanhaque') acessCabeca.push(P('M184 288 Q200 284 216 288 L212 318 Q200 330 188 318 Z', bc, { sw: 4 }));
    else if (ac.barba.tipo === 'longa') acessCabeca.push(P('M92 232 Q96 300 140 340 Q160 380 176 420 Q190 452 200 470 Q210 452 224 420 Q240 380 260 340 Q304 300 308 232 Q298 262 282 276 Q252 306 200 306 Q148 306 118 276 Q102 262 92 232 Z', bc), P('M170 340 q8 40 22 80 M230 340 q-8 40 -22 80 M200 320 l0 110', null, { stroke: escurecer(bc, 0.8), sw: 3.5 }));
    else if (ac.barba.tipo === 'trancada') acessCabeca.push(P('M90 232 Q92 322 170 340 L180 346 L220 346 L230 340 Q308 322 310 232 Q300 262 284 276 Q252 306 200 306 Q148 306 116 276 Q100 262 90 232 Z', bc), ...[0, 1, 2].map((i) => E(200, 366 + i * 28, 20 - i * 2, 16, bc)), R0(186, 446, 28, 14, ac.barba.anel || '#e8b62e', 4, 3.5));
    else acessCabeca.push(P('M90 232 Q92 332 200 346 Q308 332 310 232 Q300 262 284 276 Q252 306 200 306 Q148 306 116 276 Q100 262 90 232 Z', bc), P('M150 316 q10 6 20 4 M230 316 q-10 6 -20 4', null, { stroke: escurecer(bc, 0.8), sw: 3.5 }));
  }
  if (ac.bigode) {
    const mc = ac.bigode.cor, tipo = ac.bigode.tipo || 'cheio';
    if (tipo === 'guidao') acessCabeca.push(P('M200 252 C186 244 166 244 154 256 C142 266 128 262 124 250 C122 272 150 280 170 270 C184 264 194 260 200 260 C206 260 216 264 230 270 C250 280 278 272 276 250 C272 262 258 266 246 256 C234 244 214 244 200 252 Z', mc, { sw: 4 }));
    else if (tipo === 'escovinha') acessCabeca.push(P('M176 248 L224 248 L226 262 L174 262 Z', mc, { sw: 4 }));
    else acessCabeca.push(P('M200 250 C186 240 156 242 150 262 C166 260 184 264 200 260 C216 264 234 260 250 262 C244 242 214 240 200 250 Z', mc, { sw: 4 }));
  }
  if (ac.bobes && !temChapeu) for (const [i, [x, y, a]] of [[136, 104, -30], [178, 86, -10], [222, 86, 10], [264, 104, 30]].entries()) { const bc = ac.bobes.cores[i % ac.bobes.cores.length]; acessCabeca.push(`<g transform="rotate(${a} ${x} ${y})">` + R0(x - 22, y - 14, 44, 28, bc) + P(`M${x - 10} ${y - 14} L${x - 10} ${y + 14} M${x} ${y - 14} L${x} ${y + 14} M${x + 10} ${y - 14} L${x + 10} ${y + 14}`, null, { stroke: escurecer(bc, 0.75), sw: 3 }) + '</g>'); }
  if (ac.fuligem) acessCabeca.push(E(128, 262, 16, 9, ac.fuligem.cor || '#4a4040', { stroke: 'none', op: 0.45 }), E(266, 186, 12, 7, ac.fuligem.cor || '#4a4040', { stroke: 'none', op: 0.4 }), E(244, 274, 9, 6, ac.fuligem.cor || '#4a4040', { stroke: 'none', op: 0.4 }));
  if (ac.goggles && !temChapeu) { const gc = ac.goggles.cor || '#8a5530', lc = ac.goggles.lente || '#7fd3f7'; acessCabeca.push(P('M88 150 Q200 118 312 150', null, { stroke: gc, sw: 14 }), C(160, 132, 26, '#b8b8c0', { sw: 4.5 }), C(160, 132, 17, lc, { sw: 3 }), C(240, 132, 26, '#b8b8c0', { sw: 4.5 }), C(240, 132, 17, lc, { sw: 3 }), C(153, 125, 5, '#ffffff', { stroke: 'none' }), C(233, 125, 5, '#ffffff', { stroke: 'none' })); }
  if (ac.perolas) for (let i = 0; i <= 10; i++) { const u = i / 10, x = 164 + 72 * u, y = 300 + 4 * 34 * u * (1 - u); acessCabeca.push(C(f1(x), f1(y), 6.5, ac.perolas.cor || '#fbf5e8', { sw: 2.5 })); }
  if (ac.apito) acessCabeca.push(P('M176 298 Q200 340 224 298', null, { stroke: ac.apito.cordao || '#e8495f', sw: 4 }), P('M196 336 L222 336 L222 352 L204 352 Q194 352 194 344 Z', ac.apito.cor || '#e8b62e', { sw: 3.5 }), C(212, 344, 4, CONTORNO, { stroke: 'none' }));
  if (r.oculos_sol && !ac.oculos) oculosEscuros = true;
  if (ac.oculos || oculosEscuros) {
    if (oculosEscuros) {
      const lente = 'M124 208 Q124 198 134 198 L182 198 Q190 198 188 208 L184 236 Q180 254 158 254 Q130 254 126 234 Z';
      acessCabeca.push(P(lente, '#1d1714'), P(espelhoX(lente), '#1d1714'), P('M188 210 Q200 204 212 210', null, { sw: 6 }), P('M138 206 L156 206', null, { stroke: '#7a7f8a', sw: 4 }), P('M244 206 L262 206', null, { stroke: '#7a7f8a', sw: 4 }));
    } else {
      const oc = ac.oculos.cor || '#1d1714';
      if (ac.oculos.tipo === 'meia_lua') acessCabeca.push(...[EYE_L, EYE_R].map(([x, y]) => P(`M${x - 34} ${y + 8} L${x + 34} ${y + 8} Q${x + 30} ${y + 42} ${x} ${y + 42} Q${x - 30} ${y + 42} ${x - 34} ${y + 8} Z`, '#e9f6fb', { stroke: oc, sw: 6, op: 0.85 })), P('M191 232 Q200 226 209 232', null, { stroke: oc, sw: 6 }), P('M123 232 L94 212 M277 232 L306 212', null, { stroke: oc, sw: 5 }));
      else acessCabeca.push(C(EYE_L[0], EYE_L[1] + 2, 36, null, { stroke: oc, sw: 8 }), C(EYE_R[0], EYE_R[1] + 2, 36, null, { stroke: oc, sw: 8 }), P('M193 220 Q200 212 207 220', null, { stroke: oc, sw: 7 }), P('M121 214 L94 206 M279 214 L306 206', null, { stroke: oc, sw: 6 }));
    }
  }
  if (ac.brincos) {
    const bx = ['liso_longo', 'cacheado_longo'].includes(pers.cabelo.estilo) ? [102, 298] : [88, 312];
    const by = ['liso_longo', 'cacheado_longo'].includes(pers.cabelo.estilo) ? 270 : 258;
    acessCabeca.push(C(bx[0], by, 8, ac.brincos.cor, { sw: 3.5 }));
    if (!ac.brincos.so_um) acessCabeca.push(C(bx[1], by, 8, ac.brincos.cor, { sw: 3.5 }));
  }

  const alcas = r.mochila ? P('M158 300 L160 400 M242 300 L240 400', null, { sw: 13 }) + P('M158 300 L160 400 M242 300 L240 400', null, { stroke: escurecer(r.mochila.cor, 0.7), sw: 7 }) : '';
  const resp = o.respirar === false ? 0 : Math.sin(t * 2.4);
  const dyCabeca = 2.2 * resp;
  const inclinar = o.inclinar || 0;
  const corpo = [
    r.aura ? aura(r.aura, t) : '',
    capa(r.capa, t, 'tras'),
    golaAlta(r.capa),
    pernas(r, pele),
    botas(r.botas, pele),
    tronco(r, pele, corpoTipo.barriga),
    alcas,
    bracos(),
    capa(r.capa, t, 'frente'),
    toalha(r.toalha),
    cachecol(r.cachecol, t),
    r.ombreiras ? (() => { const o2 = r.ombreiras, g = o2.grande ? 1.35 : 1; return E(146 - 4 * (g - 1) * 10, 312, 32 * g, 24 * g, o2.cor) + E(254 + 4 * (g - 1) * 10, 312, 32 * g, 24 * g, o2.cor) + (o2.borda ? P(`M${146 - 30 * g} 320 Q146 ${306 - 10 * g} ${146 + 30 * g} 320 M${254 - 30 * g} 320 Q254 ${306 - 10 * g} ${254 + 30 * g} 320`, null, { stroke: o2.borda, sw: 7 }) : P('M124 318 Q146 300 168 318 M232 318 Q254 300 276 318', null, { stroke: o2.sombra || escurecer(o2.cor), sw: 4 })) + (o2.cravos ? [146, 254].map((x) => C(x, 300 - 6 * g, 6, o2.cravos, { sw: 3 })).join('') : ''); })() : '',
  ].join('');
  const cabecaSemTras = [
    ch.tras,
    cabeca.join(''),
    cab.frente,
    sobrancelhas(ex.sobr, escurecer(pers.cabelo.cor, 0.7)),
    cp.frente,
    acessCabeca.join(''),
    efeitos(ex.efeitos, t),
  ].join('');
  // capuz e cabelo de trás ficam atrás do corpo
  const atras = cp.tras + cab.tras;

  const virar = o.virado === 'esq' ? 'translate(400 0) scale(-1 1)' : '';
  const pulo = o.pulo || 0;
  const sombra = o.sombra === false ? '' : `<ellipse cx="200" cy="666" rx="${f1(110 - Math.min(60, Math.abs(pulo) * 0.3))}" ry="16" fill="#3b2418" opacity="0.18"/>`;
  const esc = pers.altura || 1;
  // mochila térmica de entrega: atrás de tudo, maior que a cabeça
  const mochila = r.mochila ? `<g transform="translate(200 0) scale(${corpoTipo.largura || 1} 1) translate(-200 0)">` + R0(88, 64, 224, 368, r.mochila.cor, 22, 5.5) + P('M88 120 L312 120', null, { sw: 4.5 }) + (r.mochila.faixa ? P('M92 300 L308 300', null, { stroke: r.mochila.faixa, sw: 12 }) : '') + (r.mochila.emblemaForma ? motivo(r.mochila.emblemaForma, 112, 200, 1.1, r.mochila.emblema || '#fbf5e8') + motivo(r.mochila.emblemaForma, 288, 200, 1.1, r.mochila.emblema || '#fbf5e8') : '') + '</g>' : '';
  const interno =
    `<g transform="translate(0 ${-pulo}) translate(200 665) scale(${esc}) translate(-200 -665) ${virar}">` +
    `<g transform="translate(0 80)">` + mochila +
    `<g transform="translate(0 ${f1(dyCabeca)}) rotate(${inclinar} 200 290)">${atras}</g>` +
    `<g transform="translate(200 0) scale(${corpoTipo.largura || 1} 1) translate(-200 0)">` + corpo + '</g>' +
    `<g transform="translate(0 ${f1(dyCabeca)}) rotate(${inclinar} 200 290)">${cabecaSemTras}</g>` +
    (bracosNaFrente ? `<g transform="translate(200 0) scale(${corpoTipo.largura || 1} 1) translate(-200 0)">${bracosNaFrente}</g>` : '') +
    `</g></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LARGURA} ${ALTURA}" width="${LARGURA}" height="${ALTURA}">${sombra}${interno}</svg>`;
}

function listar() {
  const { personagens, roupas } = dados();
  return {
    personagens: Object.keys(personagens).filter((k) => !k.startsWith('_') && !personagens[k].npc),
    npcs: Object.keys(personagens).filter((k) => !k.startsWith('_') && personagens[k].npc === 'cidade'),
    npcs_rpg: Object.keys(personagens).filter((k) => !k.startsWith('_') && personagens[k].npc === 'rpg'),
    roupas: Object.keys(roupas).filter((k) => !k.startsWith('_')),
    expressoes: Object.keys(EXPRESSOES),
    poses: Object.keys(POSES),
    cabelos: Object.keys(CABELOS),
    chapeus: ['bruxa', 'capacete', 'boina', 'coroa', 'tricornio', 'touca', 'bone', 'panela', 'tiara_flores', 'palha', 'chef', 'gorro', 'cartola', 'chapeu_praia', 'mascara_dormir', 'faixa_cabelo', 'lenco'],
    itens: ['cajado', 'cetro', 'espada', 'adaga', 'escudo', 'livro', 'pena', 'arco', 'alaude', 'controle', 'pergaminho', 'celular', 'caneca', 'lanterna', 'garrafa', 'varinha', 'caixa', 'frigideira', 'grimorio', 'ursinho', 'travesseiro', 'pizza', 'coco', 'milho', 'taca', 'colher', 'bandeirinha', 'microfone', 'martelo', 'pao', 'prancheta', 'bengala', 'pirulito', 'cesta', 'martelo_ferreiro', 'pocao', 'lanca', 'moedas', 'pano'],
  };
}

module.exports = { personagem, motivo, listar, dados, recarregar, EXPRESSOES, POSES, LARGURA, ALTURA, PE_X, PE_Y, escurecer, clarear, nuvemPontos, nuvemElipse, CONTORNO };
