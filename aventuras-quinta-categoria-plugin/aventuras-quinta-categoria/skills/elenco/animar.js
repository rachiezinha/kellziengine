// Renderiza uma cena animada curta (para testar o elenco ou gerar planos prontos).
// Uso: node animar.js roteiro.json saida.mp4
// roteiro.json = o mesmo objeto de elenco.cena(), mais:
//   "duracao": segundos, "fps": 24,
//   "falas": [ { "id": "penelope", "de": 0.5, "ate": 2.5 } ]   -> boca mexendo nesse intervalo
//   "camera": { "de": {x,y,zoom}, "para": {x,y,zoom} }          -> aproximação suave (opcional)
//   "formato": "16:9"                                         -> versão horizontal 1920x1080
// Precisa de Playwright e FFmpeg.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const elenco = require('./elenco.js');

const suaviza = (u) => u * u * (3 - 2 * u);

function quadro(r, t) {
  const pers = (r.personagens || []).map((p) => {
    const fala = (r.falas || []).find((f) => f.id === p.id && t >= f.de && t <= f.ate);
    const boca = fala ? Math.max(0, Math.abs(Math.sin(t * 13)) * 0.9 - 0.1 + 0.2 * Math.sin(t * 7)) : undefined;
    return { piscarAuto: true, ...p, boca: p.boca ?? boca, t: t + (p.x || 0) / 400 };
  });
  let camera;
  if (r.camera && r.camera.de) {
    const u = suaviza(Math.min(1, t / (r.duracao || 1)));
    const de = r.camera.de, pa = r.camera.para || de;
    camera = { x: de.x + (pa.x - de.x) * u, y: de.y + (pa.y - de.y) * u, zoom: de.zoom + (pa.zoom - de.zoom) * u };
  } else camera = r.camera;
  return elenco.cena({ ...r, personagens: pers, t, camera });
}

async function animar(r, saida) {
  const { chromium } = require('playwright');
  const fps = r.fps || 24, n = Math.round((r.duracao || 3) * fps);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'elenco-'));
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: r.formato === '16:9' ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 } });
  await p.setContent('<style>html,body{margin:0}svg{display:block}</style><div id="q"></div>');
  for (let i = 0; i < n; i++) {
    await p.evaluate((s) => { document.getElementById('q').innerHTML = s; }, quadro(r, i / fps));
    await p.screenshot({ path: path.join(dir, `q${String(i).padStart(5, '0')}.png`) });
  }
  await b.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(dir, 'q%05d.png'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', saida]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('salvo:', saida);
}

module.exports = { quadro, animar };
if (require.main === module) {
  const [roteiro, saida = 'teste.mp4'] = process.argv.slice(2);
  animar(JSON.parse(fs.readFileSync(roteiro, 'utf8')), saida).catch((e) => { console.error('ERRO:', e.message); process.exit(1); });
}
