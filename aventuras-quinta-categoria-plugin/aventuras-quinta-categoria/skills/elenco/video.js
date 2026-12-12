// Renderiza um episódio curto a partir de um roteiro por planos: elenco + cenário + falas em balão +
// vozes da Fish Audio (opcional, com boca sincronizada pelo volume) + trilha e efeitos gerados por código.
//
// Uso: node video.js roteiro.json saida.mp4 [--sem-voz] [--16x9]
// "formato": "16:9" no roteiro (ou --16x9) gera o vídeo horizontal 1920x1080 com o mesmo roteiro.
// Precisa de Playwright e FFmpeg. Vozes: a chave da Fish Audio no proxy ou em FISH_API_KEY.
// Sem chave (ou com --sem-voz) o vídeo sai só com legendas, e o tempo de cada fala é estimado pelo texto.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const elenco = require('./elenco.js');
const A = require('./audio.js');

const AQUI = __dirname;
const CACHE = path.join(AQUI, '.cache-vozes');
const FONTE = fs.readFileSync(path.join(AQUI, 'fontes', 'fredoka.woff2')).toString('base64');
const vozes = () => JSON.parse(fs.readFileSync(path.join(AQUI, 'dados', 'vozes.json'), 'utf8'));

// ---------- vozes ----------
async function falarFish(texto, id, modelo) {
  fs.mkdirSync(CACHE, { recursive: true });
  const arq = path.join(CACHE, crypto.createHash('sha1').update(`${modelo}|${id}|${texto}`).digest('hex').slice(0, 16) + '.mp3');
  if (fs.existsSync(arq)) return arq;
  // curl respeita o proxy da rede (HTTPS_PROXY) e existe no Windows, Mac e Linux
  const corpo = path.join(CACHE, 'pedido.json');
  fs.writeFileSync(corpo, JSON.stringify({ text: texto, reference_id: id, format: 'mp3', normalize: true, latency: 'normal' }));
  const cod = execFileSync('curl', ['-s', '-o', arq + '.tmp', '-w', '%{http_code}', '-X', 'POST', 'https://api.fish.audio/v1/tts',
    '-H', 'Content-Type: application/json', '-H', 'Authorization: Bearer ' + (process.env.FISH_API_KEY || 'proxy-injected'), '-H', 'model: ' + modelo,
    '--data-binary', '@' + corpo], { encoding: 'utf8' }).trim();
  if (cod !== '200') { const msg = fs.existsSync(arq + '.tmp') ? fs.readFileSync(arq + '.tmp', 'utf8').slice(0, 300) : ''; fs.rmSync(arq + '.tmp', { force: true }); throw new Error(`Fish Audio respondeu ${cod}: ${msg}`); }
  fs.renameSync(arq + '.tmp', arq);
  return arq;
}
function decodificar(arq) {
  const buf = execFileSync('ffmpeg', ['-loglevel', 'error', '-i', arq, '-ac', '1', '-ar', String(A.SR), '-f', 'f32le', '-']);
  const a = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4);
  // corta o silêncio do começo e do fim (deixa 50 ms de folga)
  let i0 = 0, i1 = a.length - 1;
  while (i0 < a.length && Math.abs(a[i0]) < 0.012) i0++;
  while (i1 > i0 && Math.abs(a[i1]) < 0.012) i1--;
  const folga = Math.round(0.05 * A.SR);
  return a.slice(Math.max(0, i0 - folga), Math.min(a.length, i1 + folga));
}

// ---------- linha do tempo ----------
const estimar = (texto) => 0.35 + texto.length / 17;

async function montarTempo(r, comVoz) {
  const cfg = vozes();
  let inicio = 0;
  const planos = [];
  for (const pl of r.planos) {
    const falas = [];
    if (r.formato && !pl.formato) pl.formato = r.formato;
    let cursor = pl.espera ?? 0.15;
    for (const f of pl.falas || []) {
      cursor += f.pausa ?? 0;
      let amostras = null, dur = estimar(f.texto);
      if (comVoz && cfg[f.id]) {
        const arq = await falarFish(f.falado || f.texto, cfg[f.id].id, cfg.modelo || 's1');
        amostras = decodificar(arq);
        dur = amostras.length / A.SR;
      }
      falas.push({ ...f, de: cursor, ate: cursor + dur, amostras });
      cursor += dur + (f.respiro ?? 0.12);
    }
    const dur = Math.max(pl.duracao || 0, cursor + (pl.sobra ?? 0.2));
    planos.push({ ...pl, falas, inicio, dur });
    inicio += dur;
  }
  return { planos, total: inicio };
}
// "f1" = começo da fala 1, "fim1" = fim da fala 1, "+0.3" soma; número = segundos dentro do plano.
function quando(pl, v) {
  if (typeof v === 'number') return v;
  const m = String(v).match(/^(fim|f)(\d+)([+-][\d.]+)?$/);
  if (!m) throw new Error('tempo inválido: ' + v);
  const f = pl.falas[+m[2]];
  return (m[1] === 'f' ? f.de : f.ate) + (m[3] ? parseFloat(m[3]) : 0);
}

// ---------- boca pela voz ----------
function bocaDaVoz(f, tl) {
  if (!f.amostras) return Math.max(0, Math.abs(Math.sin(tl * 13)) * 0.9 - 0.1 + 0.2 * Math.sin(tl * 7));
  const i = Math.floor((tl - f.de) * A.SR), janela = Math.floor(A.SR / 30);
  let s = 0;
  for (let k = Math.max(0, i - janela); k < Math.min(f.amostras.length, i + janela); k++) s += f.amostras[k] * f.amostras[k];
  const rms = Math.sqrt(s / (2 * janela));
  return Math.min(1, Math.max(0, (rms - 0.015) * 7));
}

// ---------- desenho de sobreposições ----------
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function quebrar(texto, max) {
  const linhas = []; let l = '';
  for (const p of texto.split(' ')) { if ((l + ' ' + p).trim().length > max && l) { linhas.push(l); l = p; } else l = (l + ' ' + p).trim(); }
  if (l) linhas.push(l);
  return linhas;
}
function balao(f, tl, pers) {
  const p = elenco.dados().personagens[f.id];
  const u = Math.min(1, (tl - f.de) / 0.18), k = 0.6 + 0.4 * (1 - Math.pow(1 - u, 3)) + 0.06 * Math.sin(u * Math.PI);
  const linhas = quebrar(f.texto, 22);
  const lh = 78, w = 940, h = 70 + linhas.length * lh, x = 70, y = f.y ?? 170;
  const cor = p ? p.assinatura : '#5a3420';
  const alvo = pers.find((q) => q.id === f.id);
  const bx = alvo ? Math.max(x + 80, Math.min(x + w - 80, alvo.x)) : x + w / 2;
  let s = `<g transform="translate(540 ${y + h / 2}) scale(${k.toFixed(3)}) translate(-540 ${-(y + h / 2)})" opacity="${Math.min(1, u * 2).toFixed(2)}">`;
  s += `<path d="M${bx - 34} ${y + h - 4} L${bx} ${y + h + 60} L${bx + 34} ${y + h - 4} Z" fill="#fffaf0" stroke="#3b2418" stroke-width="7" stroke-linejoin="round"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="44" fill="#fffaf0" stroke="#3b2418" stroke-width="7"/>`;
  s += `<path d="M${bx - 30} ${y + h - 6} L${bx + 30} ${y + h - 6}" stroke="#fffaf0" stroke-width="10"/>`;
  if (p) {
    const nw = 40 + p.nome.length * 30;
    s += `<rect x="${x + 40}" y="${y - 40}" width="${nw}" height="72" rx="36" fill="${cor}" stroke="#3b2418" stroke-width="6"/>`;
    s += `<text x="${x + 40 + nw / 2}" y="${y + 10}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="46" fill="#fffaf0">${esc(p.nome)}</text>`;
  }
  linhas.forEach((l, i) => { s += `<text x="540" y="${y + 92 + i * lh}" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="62" fill="#3b2418">${esc(l)}</text>`; });
  return s + '</g>';
}
function balao16(f, tl, pl, pers) {
  const p = elenco.dados().personagens[f.id];
  const u = Math.min(1, (tl - f.de) / 0.18), k = 0.6 + 0.4 * (1 - Math.pow(1 - u, 3)) + 0.06 * Math.sin(u * Math.PI);
  const linhas = quebrar(f.texto, 34);
  const lh = 66, w = 1300, h = 56 + linhas.length * lh, x = 310, y = f.y16 ?? 70;
  const cor = p ? p.assinatura : '#5a3420';
  const alvo = pers.find((q) => q.id === f.id);
  const tx = alvo ? elenco.paraTela16(pl, alvo.x, 0, alvo.x169).x : 960;
  const bx = Math.max(x + 70, Math.min(x + w - 70, tx));
  let s = `<g transform="translate(960 ${y + h / 2}) scale(${k.toFixed(3)}) translate(-960 ${-(y + h / 2)})" opacity="${Math.min(1, u * 2).toFixed(2)}">`;
  s += `<path d="M${bx - 30} ${y + h - 4} L${bx} ${y + h + 50} L${bx + 30} ${y + h - 4} Z" fill="#fffaf0" stroke="#3b2418" stroke-width="6" stroke-linejoin="round"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="38" fill="#fffaf0" stroke="#3b2418" stroke-width="6"/>`;
  s += `<path d="M${bx - 26} ${y + h - 5} L${bx + 26} ${y + h - 5}" stroke="#fffaf0" stroke-width="9"/>`;
  if (p) {
    const nw = 36 + p.nome.length * 25;
    s += `<rect x="${x + 36}" y="${y - 34}" width="${nw}" height="60" rx="30" fill="${cor}" stroke="#3b2418" stroke-width="5"/>`;
    s += `<text x="${x + 36 + nw / 2}" y="${y + 8}" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="38" fill="#fffaf0">${esc(p.nome)}</text>`;
  }
  linhas.forEach((l, i) => { s += `<text x="960" y="${y + 76 + i * lh}" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="52" fill="#3b2418">${esc(l)}</text>`; });
  return s + '</g>';
}
function efeito16(e, tl, pl) {
  if (e.tipo === 'flash') return efeitoSVG(e, tl).replace('width="1080" height="1920"', 'width="1920" height="1080"');
  if (e.tipo === 'avaliacao') return `<g transform="translate(420 -560)">${efeitoSVG(e, tl)}</g>`;
  if (e.tipo === 'brilhos') { const q = elenco.paraTela16(pl, e.x, e.y, e.x169); return `<g transform="translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${(q.k * 1.2).toFixed(3)}) translate(${-e.x} ${-e.y})">${efeitoSVG(e, tl)}</g>`; }
  return efeitoSVG(e, tl);
}
function efeitoSVG(e, tl) {
  const d = tl - e.t0;
  if (e.tipo === 'flash') return d >= 0 && d < 0.5 ? `<rect width="1080" height="1920" fill="#fffbe6" opacity="${(1 - d / 0.5).toFixed(2)}"/>` : '';
  if (e.tipo === 'brilhos' && d >= 0 && d < 1.2) {
    let s = '';
    for (let i = 0; i < 14; i++) { const a = i * 0.45, r = 60 + d * 520, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r * 0.8, k = 26 * (1 - d / 1.2);
      s += `<path d="M${x} ${y - k} Q${x} ${y} ${x + k} ${y} Q${x} ${y} ${x} ${y + k} Q${x} ${y} ${x - k} ${y} Q${x} ${y} ${x} ${y - k} Z" fill="${i % 2 ? '#f6c23a' : '#bfefff'}" stroke="#3b2418" stroke-width="3"/>`; }
    return s;
  }
  if (e.tipo === 'avaliacao' && d >= 0) {
    const u = Math.min(1, d / 0.25), k = 0.7 + 0.3 * u;
    let s = `<g transform="translate(540 1160) scale(${k}) translate(-540 -1160)" opacity="${u}"><rect x="170" y="1040" width="740" height="240" rx="40" fill="#fffaf0" stroke="#3b2418" stroke-width="7"/>`;
    s += `<text x="540" y="1110" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="44" fill="#7a4a2a">Avalie sua entrega</text>`;
    for (let i = 0; i < 5; i++) { const x = 300 + i * 120, y = 1200, on = i < (e.nota || 1) && d > 0.35 + i * 0.1; const r = 46, ri = 20;
      let p = ''; for (let j = 0; j < 10; j++) { const rr = j % 2 ? ri : r, a = -Math.PI / 2 + j * Math.PI / 5; p += (j ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); }
      s += `<path d="${p}Z" fill="${on ? '#f6c23a' : '#e6dccb'}" stroke="#3b2418" stroke-width="5" stroke-linejoin="round"/>`; }
    return s + '</g>';
  }
  return '';
}
function cartela(pl, tl) {
  const u = Math.min(1, tl / 0.5);
  let s = `<rect width="1080" height="1920" fill="#f4e9d8"/>`;
  for (let i = 0; i < 12; i++) s += `<circle cx="${(i * 97) % 1080}" cy="${(i * 211) % 1920}" r="${30 + (i % 4) * 14}" fill="#efdcc0"/>`;
  const ids = ['penelope', 'morgana', 'kenji', 'augusto', 'damiao'];
  const figs = ids.map((id, i) => {
    const esc = 1.0, x = 130 + i * 205, y = 1560 - (i % 2) * 60 + (1 - u) * 400;
    const svg = elenco.personagem(id, { expressao: ['rindo', 'feliz', 'rindo', 'convencido', 'descolado'][i], pose: ['acenando', 'parado', 'comemorando', 'bracos_cruzados', 'parado'][i], t: tl + i });
    return `<svg x="${x - 200 * esc}" y="${y - 665 * esc}" width="${400 * esc}" height="${680 * esc}" viewBox="0 0 400 680">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`;
  }).join('');
  s += `<g transform="translate(540 600) scale(${0.8 + 0.2 * u}) translate(-540 -600)" opacity="${u}">`;
  s += `<path d="M120 470 L960 470 L1010 560 L960 650 L120 650 L70 560 Z" fill="#f2d9b0" stroke="#5a3420" stroke-width="9" stroke-linejoin="round"/>`;
  s += `<text x="540" y="545" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="76" fill="#5a3420">Aventuras de</text>`;
  s += `<text x="540" y="628" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="76" fill="#5a3420">Quinta Categoria</text></g>`;
  if (pl.subtitulo) s += `<text x="540" y="790" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="52" fill="#9a6a44" opacity="${u}">${esc(pl.subtitulo)}</text>`;
  return s + figs;
}

function cartela16(pl, tl) {
  const u = Math.min(1, tl / 0.5);
  let s = `<rect width="1920" height="1080" fill="#f4e9d8"/>`;
  for (let i = 0; i < 14; i++) s += `<circle cx="${(i * 173) % 1920}" cy="${(i * 131) % 1080}" r="${30 + (i % 4) * 14}" fill="#efdcc0"/>`;
  const ids = ['penelope', 'morgana', 'kenji', 'augusto', 'damiao'];
  const figs = ids.map((id, i) => {
    const e = 0.9, x = 480 + i * 240, y = 1050 - (i % 2) * 30 + (1 - u) * 400;
    const svg = elenco.personagem(id, { expressao: ['rindo', 'feliz', 'rindo', 'convencido', 'descolado'][i], pose: ['acenando', 'parado', 'comemorando', 'bracos_cruzados', 'parado'][i], t: tl + i });
    return `<svg x="${x - 200 * e}" y="${y - 665 * e}" width="${400 * e}" height="${680 * e}" viewBox="0 0 400 680">${svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</svg>`;
  }).join('');
  s += `<g transform="translate(960 190) scale(${0.8 + 0.2 * u}) translate(-960 -190)" opacity="${u}">`;
  s += `<path d="M420 120 L1500 120 L1550 190 L1500 260 L420 260 L370 190 Z" fill="#f2d9b0" stroke="#5a3420" stroke-width="8" stroke-linejoin="round"/>`;
  s += `<text x="960" y="215" text-anchor="middle" font-family="Fredoka" font-weight="700" font-size="72" fill="#5a3420">Aventuras de Quinta Categoria</text></g>`;
  if (pl.subtitulo) s += `<text x="960" y="340" text-anchor="middle" font-family="Fredoka" font-weight="600" font-size="46" fill="#9a6a44" opacity="${u}">${esc(pl.subtitulo)}</text>`;
  return s + figs;
}

// ---------- quadro ----------
function quadro(pl, tl) {
  const largo = pl.formato === '16:9';
  if (pl.tipo === 'cartela' && largo) return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">${cartela16(pl, tl)}</svg>`;
  if (pl.tipo === 'cartela') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">${cartela(pl, tl)}</svg>`;
  const pers = (pl.personagens || []).map((p) => {
    let q = { piscarAuto: true, ...p };
    for (const m of pl.mudancas || []) if (m.id === p.id && tl >= quando(pl, m.em)) q = { ...q, ...m, em: undefined };
    for (const f of pl.falas) if (f.id === p.id && tl >= f.de) { if (f.expressao) q.expressao = f.expressao; if (f.pose) q.pose = f.pose; }
    const falando = pl.falas.find((f) => f.id === p.id && tl >= f.de && tl <= f.ate);
    if (falando) q.boca = bocaDaVoz(falando, tl);
    q.t = tl + (p.x || 0) / 300;
    return q;
  });
  let camera = pl.camera;
  if (camera && camera.de) {
    const u = Math.min(1, tl / pl.dur), sv = u * u * (3 - 2 * u), a = camera.de, b = camera.para || a;
    camera = { x: a.x + (b.x - a.x) * sv, y: a.y + (b.y - a.y) * sv, zoom: a.zoom + (b.zoom - a.zoom) * sv };
  }
  const efs = (pl.efeitos || []).map((e) => ({ ...e, t0: quando(pl, e.em) }));
  const tremor = efs.find((e) => e.tipo === 'tremor' && tl >= e.t0 && tl < e.t0 + (e.dur || 0.6));
  if (tremor) { camera = { ...(camera || { x: 540, y: largo ? 1100 : 960, zoom: 1 }) }; camera.x += 14 * Math.sin(tl * 90); camera.y += 10 * Math.cos(tl * 70); camera.zoom = largo ? Math.max(1.04, camera.zoom || 1) : camera.zoom || 1.0001; }
  let svg = elenco.cena({ ...pl, personagens: pers, t: tl, camera });
  const fala = pl.falas.find((f) => tl >= f.de && tl <= f.ate + 0.15);
  if (largo) {
    const extra16 = efs.map((e) => efeito16(e, tl, { ...pl, camera })).join('') + (fala ? balao16(fala, tl, { ...pl, camera }, pers) : '');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080">${svg}${extra16}</svg>`;
  }
  const extra = efs.map((e) => efeitoSVG(e, tl)).join('') + (fala ? balao(fala, tl, pers) : '');
  return svg.replace(/<\/svg>$/, extra + '</svg>');
}

// ---------- render ----------
async function renderizar(r, saida, { comVoz = true } = {}) {
  let tempo;
  try { tempo = await montarTempo(r, comVoz); } catch (e) {
    if (!comVoz) throw e;
    console.log('AVISO: sem vozes (' + e.message + '). Seguindo só com legendas.');
    tempo = await montarTempo(r, false); comVoz = false;
  }
  const fps = r.fps || 24, n = Math.ceil(tempo.total * fps);
  console.log(`duração: ${tempo.total.toFixed(1)} s · ${n} quadros · vozes: ${comVoz ? 'sim' : 'não'}`);

  // áudio
  const sons = [];
  for (const pl of tempo.planos) {
    for (const f of pl.falas) if (f.amostras) sons.push({ em: pl.inicio + f.de, som: f.amostras, vol: 1 });
    for (const s of pl.sons || []) sons.push({ em: pl.inicio + quando(pl, s.em), som: s.tipo, vol: s.vol ?? 0.8 });
  }
  const trilha = A.musica(tempo.total + 0.5);
  const volTrilha = comVoz ? 0.32 : 0.6;
  for (let i = 0; i < trilha.length; i++) { const t = i / A.SR; trilha[i] *= volTrilha * Math.min(1, t / 0.5, (tempo.total + 0.5 - t) / 1.2); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'video-'));
  const wav = path.join(dir, 'audio.wav');
  A.salvarWav(wav, A.mixar(trilha, sons));

  // imagens
  const { chromium } = require('playwright');
  const b = await chromium.launch();
  const largo = r.formato === '16:9';
  const p = await b.newPage({ viewport: largo ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 } });
  await p.setContent(`<style>@font-face{font-family:Fredoka;src:url(data:font/woff2;base64,${FONTE}) format('woff2');font-weight:300 700}html,body{margin:0}svg{display:block}</style><div id="q"></div>`);
  await p.evaluate(() => document.fonts.load('700 40px Fredoka'));
  for (let i = 0; i < n; i++) {
    const t = i / fps;
    const pl = tempo.planos.find((x) => t >= x.inicio && t < x.inicio + x.dur) || tempo.planos[tempo.planos.length - 1];
    await p.evaluate((s) => { document.getElementById('q').innerHTML = s; }, quadro(pl, t - pl.inicio));
    await p.screenshot({ path: path.join(dir, `q${String(i).padStart(5, '0')}.png`) });
    if (i % 120 === 0) console.log(`  quadro ${i}/${n}`);
  }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'q%05d.png'), '-i', wav, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-shortest', saida]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('salvo:', saida);
}

module.exports = { renderizar, quadro, montarTempo };
if (require.main === module) {
  const a = process.argv.slice(2);
  const [roteiro, saida = 'episodio.mp4'] = a.filter((x) => !x.startsWith('--'));
  const r = JSON.parse(fs.readFileSync(roteiro, 'utf8'));
  if (a.includes('--16x9')) r.formato = '16:9';
  renderizar(r, saida, { comVoz: !a.includes('--sem-voz') }).catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
}
