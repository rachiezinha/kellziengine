#!/usr/bin/env node
// Ponto de entrada do elenco fixo: personagens + roupas + cenários + composição de quadros 9:16.
//
// Em código (Node):
//   const elenco = require('./meu-elenco/elenco.js');
//   elenco.personagem('penelope', { roupa: 'mago', expressao: 'feliz', pose: 'acenando', t: 1.2, boca: 0.6 })  -> <svg> 400x680
//   elenco.cenario('taverna', { hora: 'noite', t: 1.2 })                                                       -> <svg> 1080x1920
//   elenco.cena({ cenario: 'vila', hora: 'dia', t: 1.2, personagens: [ { id: 'penelope', x: 300, ... } ] })    -> <svg> 1080x1920
//
// Na linha de comando:
//   node elenco.js listar
//   node elenco.js personagem penelope --roupa mago --expressao feliz --pose acenando --saida r.svg
//   node elenco.js cenario taverna --hora noite --saida t.svg
//   node elenco.js cena minha-cena.json --saida quadro.svg          (JSON no formato de elenco.cena)
//   Acrescente --formato 16:9 em cenario/cena para a versão horizontal 1920x1080.
//   Troque .svg por .png na --saida para receber PNG (precisa do Playwright).
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('./personagem.js');
const S = require('./cenarios.js');

const papeis = () => JSON.parse(fs.readFileSync(path.join(__dirname, 'dados', 'papeis.json'), 'utf8'));

function semSvg(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }

/**
 * Compõe um quadro 9:16: cenário + personagens (ordenados pela profundidade) + luz da hora.
 * personagens: [{ id, x (centro, 0–1080), y (pés, padrão S.CHAO), escala (padrão 1.25), ...opções de personagem }]
 * camera: { x, y, zoom } opcional, centro e aproximação (1 = quadro inteiro).
 * formato: '9:16' (padrão, 1080×1920) ou '16:9' (1920×1080, cenário estendido para os lados).
 */
// No 16:9 o mesmo roteiro funciona: x continua no sistema 0–1080 e é afastado do centro por "espalhar"
// (padrão 1.6) para ocupar a tela larga. Para posicionar à mão só no 16:9, use "x169" (de -740 a 1820).
const xLargo = (o, x, x169) => x169 ?? 540 + ((x ?? 540) - 540) * (o.espalhar ?? 1.6);

/** Janela visível no 16:9 (coordenadas do palco), já com câmera aplicada. */
function vista16(o) {
  const V = S.VISTA16, cam = o.camera || {};
  const z = Math.max(1, cam.zoom || 1), w = V.w / z, h = V.h / z;
  const cx0 = cam.x169 ?? (cam.x != null ? xLargo(o, cam.x) : V.x + V.w / 2), cy0 = cam.y ?? V.y + V.h / 2;
  const cx = Math.min(V.x + V.w - w / 2 + (z > 1 ? 0 : 0), Math.max(V.x + w / 2, cx0));
  const cy = Math.min(S.H - h / 2, Math.max(h / 2, z > 1 ? cy0 : V.y + V.h / 2));
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
/** Converte um ponto do roteiro (x 0–1080, y do palco) para a tela 1920×1080 do 16:9. */
function paraTela16(o, x, y, x169) {
  const v = vista16(o);
  return { x: ((xLargo(o, x, x169) - v.x) * 1920) / v.w, y: ((y - v.y) * 1080) / v.h, k: 1920 / v.w };
}

function cena(o) {
  const hora = o.hora || S.PADRAO_HORA[o.cenario] || 'dia';
  const t = o.t || 0;
  const largo = o.formato === '16:9';
  const c = S.cenario(o.cenario || papeis().cenario_padrao || 'vila', { hora, t, formato: o.formato });
  const lista = [...(o.personagens || [])].sort((a, b) => (a.y || S.CHAO) - (b.y || S.CHAO));
  const figs = lista.map((p) => {
    const esc = p.escala || 1.25;
    const y = p.y || S.CHAO;
    const w = P.LARGURA * esc, h = P.ALTURA * esc;
    const svg = P.personagem(p.id, { t, ...p });
    const px = largo ? xLargo(o, p.x, p.x169) : p.x;
    return `<svg x="${(px - P.PE_X * esc).toFixed(1)}" y="${(y - P.PE_Y * esc).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="0 0 ${P.LARGURA} ${P.ALTURA}" overflow="visible">${semSvg(svg)}</svg>`;
  }).join('');
  // à noite os personagens escurecem menos que o fundo, para continuarem legíveis
  const faixa = largo ? `x="${-S.EXT}" width="${S.W + 2 * S.EXT}"` : `width="${S.W}"`;
  const tintaPers = hora === 'noite' ? `<rect ${faixa} height="${S.H}" fill="#141a45" opacity="0.22"/>` : hora === 'tarde' ? `<rect ${faixa} height="${S.H}" fill="#ff8a3a" opacity="0.06"/>` : '';
  let corpo = c.fundo + c.tinta + c.luzes + figs + tintaPers + (o.extra || '');
  if (largo) {
    const v = vista16(o);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v.x.toFixed(1)} ${v.y.toFixed(1)} ${v.w.toFixed(1)} ${v.h.toFixed(1)}" width="1920" height="1080">${corpo}</svg>`;
  }
  if (o.camera && o.camera.zoom && o.camera.zoom !== 1) {
    const z = Math.max(1, o.camera.zoom), hw = S.W / (2 * z), hh = S.H / (2 * z);
    // a câmera nunca mostra fora do cenário
    const cx = Math.min(S.W - hw, Math.max(hw, o.camera.x ?? S.W / 2)), cy = Math.min(S.H - hh, Math.max(hh, o.camera.y ?? S.H / 2));
    corpo = `<g transform="translate(${S.W / 2} ${S.H / 2}) scale(${z}) translate(${-cx} ${-cy})">${corpo}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S.W} ${S.H}" width="${S.W}" height="${S.H}">${corpo}</svg>`;
}

// Converte SVG em PNG com o navegador do Playwright (se instalado).
async function paraPNG(svg, arquivo, { largura, altura, transparente = true } = {}) {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch {
    throw new Error('Para PNG instale o Playwright: npm i playwright && npx playwright install chromium. Ou salve como .svg.');
  }
  const m = svg.match(/width="(\d+)" height="(\d+)"/);
  const w = largura || +m[1], h = altura || Math.round((w * +m[2]) / +m[1]);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${w}px;height:${h}px}</style>${svg}`);
  await p.screenshot({ path: arquivo, omitBackground: transparente });
  await b.close();
}

function listar() {
  return { ...P.listar(), cenarios: Object.keys(S.CENARIOS), horas: ['dia', 'tarde', 'noite'], papeis: papeis() };
}

module.exports = { personagem: P.personagem, cenario: S.cenarioSVG, cena, vista16, paraTela16, xLargo, paraPNG, listar, dados: P.dados, EXPRESSOES: P.EXPRESSOES, POSES: P.POSES, DESCRICOES: S.DESCRICOES, CHAO: S.CHAO, W: S.W, H: S.H };

// ---------- linha de comando ----------
function args(v) {
  const o = { _: [] };
  for (let i = 0; i < v.length; i++) {
    if (v[i].startsWith('--')) { const k = v[i].slice(2); const val = v[i + 1] && !v[i + 1].startsWith('--') ? v[++i] : true; o[k] = isNaN(val) || val === true ? val : +val; }
    else o._.push(v[i]);
  }
  return o;
}
async function cli() {
  const a = args(process.argv.slice(2));
  const [cmd, alvo] = a._;
  let svg;
  if (!cmd || cmd === 'ajuda') { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 18).map((l) => l.replace(/^\/\/ ?/, '')).join('\n')); return; }
  if (cmd === 'listar') { console.log(JSON.stringify(listar(), null, 2)); return; }
  if (cmd === 'personagem') svg = P.personagem(alvo, a);
  else if (cmd === 'cenario') svg = S.cenarioSVG(alvo, { ...a, formato: a.formato ? String(a.formato) : undefined });
  else if (cmd === 'cena') svg = cena({ ...JSON.parse(fs.readFileSync(alvo, 'utf8')), ...(a.formato ? { formato: a.formato } : {}) });
  else throw new Error('Comando desconhecido: ' + cmd + ' (use listar, personagem, cenario ou cena)');
  const saida = a.saida || `${cmd}-${(alvo || 'saida').replace(/\W+/g, '_')}.svg`;
  if (saida.endsWith('.png')) await paraPNG(svg, saida, { largura: a.largura, transparente: cmd === 'personagem' });
  else fs.writeFileSync(saida, svg);
  console.log('salvo:', saida);
}
if (require.main === module) cli().catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
