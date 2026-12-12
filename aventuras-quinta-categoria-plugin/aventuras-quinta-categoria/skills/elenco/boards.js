// Gera os boards de referência do elenco (PNG) no estilo da folha de personagens.
// Uso:  node boards.js            -> gera tudo em ./boards
//       node boards.js roupas     -> só os boards de roupa
//       node boards.js expressoes -> só as expressões
//       node boards.js poses      -> só as poses
//       node boards.js cenarios   -> os cenários (dia/noite e tarde)
//       node boards.js cenas      -> quadros de exemplo com o elenco no cenário
//       node boards.js 16x9       -> cenários e cenas de exemplo na versão horizontal
//       node boards.js npcs       -> NPCs da cidade (apresentação, situações e expressões)
// Precisa do Playwright (npm i playwright) para virar PNG; sem ele, salva os .html.
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('./personagem.js');

const SAIDA = path.join(__dirname, 'boards');
const FONTE = "'Baloo 2','Fredoka','Nunito','Arial Rounded MT Bold',Arial,sans-serif";

const css = `
  body{margin:0;background:#f4e9d8;font-family:${FONTE};color:#5a3420}
  .folha{padding:36px 40px 40px;width:max-content}
  .topo{display:flex;align-items:center;gap:24px;margin-bottom:22px}
  .fita{background:#f2d9b0;border:4px solid #5a3420;border-radius:14px;padding:8px 26px;font-weight:800;font-size:34px;box-shadow:0 5px 0 #c9a77a}
  .sub{font-size:30px;font-weight:700;color:#7a4a2a}
  .grade{display:flex;gap:18px;flex-wrap:wrap}
  .card{background:#fbf5ea;border:3px solid #e2cfae;border-radius:22px;padding:10px 6px 14px;text-align:center}
  .nome{font-weight:800;font-size:26px;margin-top:-6px}
  .apelido{font-size:18px;color:#9a6a44;font-weight:600}
  .linha{display:flex;align-items:center;gap:14px;margin-bottom:14px}
  .rot{width:170px;font-weight:800;font-size:22px;text-align:right}
  .mini{background:#fbf5ea;border:3px solid #e2cfae;border-radius:16px;text-align:center;font-size:15px;font-weight:700;padding-bottom:6px}
`;
const svg = (s, w) => s.replace('width="400" height="680"', `width="${w}" height="${Math.round((w * 680) / 400)}"`);
const ids = () => E.listar().personagens;

function boardRoupa(roupa) {
  const { personagens, roupas } = E.dados();
  const temVersao = Object.values(personagens).some((p) => p.ajustes_de_roupa && p.ajustes_de_roupa[roupa]);
  const desc = (roupa === 'padrao' ? 'Roupa de série' : roupas[roupa]._descricao || '') + (temVersao ? ' Cada um tem a sua versão.' : '');
  const cards = ids().map((id) => {
    const p = personagens[id];
    const pose = ['bracos_cruzados', 'maos_na_cintura'].includes(p.pose_padrao) && roupa !== 'padrao' ? 'parado' : undefined;
    return `<div class="card">${svg(E.personagem(id, { roupa, pose, expressao: 'feliz' }), 280)}<div class="nome">${p.nome}</div><div class="apelido">${p.apelido}</div></div>`;
  }).join('');
  return `<div class="folha"><div class="topo"><div class="fita">${roupa === 'padrao' ? 'Elenco' : 'Roupa: ' + roupa}</div><div class="sub">${desc}</div></div><div class="grade">${cards}</div></div>`;
}

function boardExpressoes() {
  const { personagens } = E.dados();
  const exprs = Object.keys(E.EXPRESSOES);
  const linhas = ids().map((id) => {
    const cel = exprs.map((ex) => `<div class="mini">${svg(E.personagem(id, { expressao: ex, pose: 'parado', sombra: false }), 130).replace('viewBox="0 0 400 680"', 'viewBox="20 -10 360 400"').replace(/height="\d+"/, 'height="144"')}<div>${ex}</div></div>`).join('');
    return `<div class="linha"><div class="rot">${personagens[id].nome}</div>${cel}</div>`;
  }).join('');
  return `<div class="folha"><div class="topo"><div class="fita">Expressões</div><div class="sub">use expressao: "nome" · boca: 0–1 para falar · piscar: true</div></div>${linhas}</div>`;
}

function boardPoses() {
  const { personagens } = E.dados();
  const poses = Object.keys(E.POSES);
  const linhas = ids().map((id) => {
    const cel = poses.map((po) => `<div class="mini">${svg(E.personagem(id, { pose: po, t: 0.15, expressao: po === 'assustado' ? 'assustado' : po === 'comemorando' ? 'rindo' : po === 'pensando' ? 'confuso' : 'neutro' }), 130)}<div>${po}</div></div>`).join('');
    return `<div class="linha"><div class="rot">${personagens[id].nome}</div>${cel}</div>`;
  }).join('');
  return `<div class="folha"><div class="topo"><div class="fita">Poses</div><div class="sub">use pose: "nome" · virado: "esq" espelha</div></div>${linhas}</div>`;
}

function boardCenarios(horas = ['dia', 'noite']) {
  const S = require('./cenarios.js');
  const cards = Object.keys(S.CENARIOS).map((n) => {
    const imgs = horas.map((h) => S.cenarioSVG(n, { hora: h, t: 0.4 }).replace('width="1080" height="1920"', 'width="216" height="384"')).join('');
    return `<div class="card" style="padding:10px"><div style="display:flex;gap:8px">${imgs}</div><div class="nome" style="margin-top:6px">${n}</div><div class="apelido" style="width:${horas.length * 224 - 10}px;margin:auto">${S.DESCRICOES[n] || ''}</div></div>`;
  }).join('');
  return `<div class="folha" style="width:${4 * (horas.length * 224 + 34)}px"><div class="topo"><div class="fita">Cenários</div><div class="sub">${horas.join(' / ')} · 1080×1920 · use cenario: "nome", hora: "dia" | "tarde" | "noite"</div></div><div class="grade">${cards}</div></div>`;
}

function boardCenarios16(hora = 'dia') {
  const S = require('./cenarios.js');
  const cards = Object.keys(S.CENARIOS).map((n) => `<div class="card" style="padding:10px">${S.cenarioSVG(n, { hora, t: 0.4, formato: '16:9' }).replace('width="1920" height="1080"', 'width="480" height="270"')}<div class="nome" style="margin-top:6px">${n}</div></div>`).join('');
  return `<div class="folha" style="width:${4 * 520 + 20}px"><div class="topo"><div class="fita">Cenários 16:9</div><div class="sub">${hora} · 1920×1080 · use formato: "16:9"</div></div><div class="grade">${cards}</div></div>`;
}

function boardCenas(formato) {
  const el = require('./elenco.js');
  const ex = [
    { cenario: 'prefeitura', hora: 'dia', personagens: [{ id: 'kenji', roupa: 'realeza', x: 300, expressao: 'convencido', item: 'pergaminho', pose: 'segurando' }, { id: 'augusto', x: 760, y: 1720, expressao: 'assustado', pose: 'assustado' }] },
    { cenario: 'taverna', hora: 'noite', personagens: [{ id: 'penelope', x: 250, expressao: 'rindo', pose: 'acenando', t: 0.2 }, { id: 'damiao', x: 560, y: 1700, expressao: 'descolado' }, { id: 'morgana', x: 860, expressao: 'feliz', item: 'controle', pose: 'segurando' }] },
    { cenario: 'quarto', hora: 'noite', personagens: [{ id: 'augusto', roupa: 'pijama', x: 380, y: 1700, expressao: 'dormindo', item: 'livro' }, { id: 'kenji', roupa: 'pijama', x: 780, expressao: 'rindo', pose: 'comemorando' }] },
    { cenario: 'campo_de_treino', hora: 'tarde', personagens: [{ id: 'kenji', roupa: 'exercicio', x: 300, expressao: 'determinado', pose: 'comemorando' }, { id: 'penelope', roupa: 'exercicio', x: 760, y: 1700, expressao: 'tonto', item: 'garrafa' }] },
    { cenario: 'portal', personagens: [{ id: 'damiao', roupa: 'guerreiro', x: 540, y: 1720, escala: 1.45, expressao: 'determinado', virado: 'esq' }] },
    { cenario: 'masmorra', personagens: [{ id: 'morgana', roupa: 'mago', x: 330, expressao: 'surpreso' }, { id: 'kenji', roupa: 'guerreiro', x: 760, y: 1700, expressao: 'gritando', pose: 'parado' }] },
    { cenario: 'arraial', personagens: [{ id: 'penelope', roupa: 'festa_junina', x: 280, expressao: 'rindo', pose: 'acenando' }, { id: 'kenji', roupa: 'festa_junina', x: 780, y: 1700, expressao: 'convencido' }] },
    { cenario: 'praia', personagens: [{ id: 'morgana', roupa: 'praia', x: 300, y: 1700, expressao: 'tedio' }, { id: 'damiao', roupa: 'praia', x: 760, expressao: 'descolado', pose: 'bracos_cruzados' }] },
    { cenario: 'salao_de_festa', personagens: [{ id: 'augusto', roupa: 'gala', x: 300, expressao: 'envergonhado' }, { id: 'penelope', roupa: 'gala', x: 760, y: 1700, expressao: 'apaixonado' }] },
    { cenario: 'cozinha', hora: 'tarde', personagens: [{ id: 'kenji', roupa: 'chef', x: 320, expressao: 'gritando', pose: 'assustado' }, { id: 'damiao', roupa: 'chef', x: 780, y: 1700, expressao: 'determinado' }] },
    { cenario: 'inverno', hora: 'tarde', personagens: [{ id: 'penelope', roupa: 'inverno', x: 300, expressao: 'feliz' }, { id: 'morgana', roupa: 'inverno', x: 740, y: 1700, expressao: 'descolado' }] },
    { cenario: 'sala_de_prova', personagens: [{ id: 'augusto', x: 540, y: 1720, escala: 1.3, expressao: 'confuso', pose: 'pensando' }] },
    { cenario: 'tribunal', personagens: [{ id: 'kenji', roupa: 'realeza', x: 540, y: 1600, expressao: 'convencido', pose: 'apontando' }, { id: 'augusto', x: 260, y: 1740, expressao: 'assustado', pose: 'assustado' }, { id: 'penelope', x: 830, y: 1740, expressao: 'determinado', item: 'pergaminho', pose: 'segurando' }] },
    { cenario: 'cemiterio', personagens: [{ id: 'morgana', x: 330, expressao: 'feliz', pose: 'acenando' }, { id: 'kenji', x: 760, y: 1700, expressao: 'assustado', pose: 'assustado' }] },
    { cenario: 'telhado', personagens: [{ id: 'damiao', roupa: 'guerreiro', x: 540, y: 1700, escala: 1.4, expressao: 'determinado' }] },
    { cenario: 'quarto_morgana', hora: 'noite', personagens: [{ id: 'morgana', roupa: 'pijama', x: 380, y: 1720, expressao: 'determinado', pose: 'segurando' }, { id: 'kenji', roupa: 'pijama', x: 800, expressao: 'tonto' }] },
    { cenario: 'rua_comercial', hora: 'tarde', personagens: [{ id: 'penelope', roupa: 'cidade', x: 300, expressao: 'feliz', item: 'celular', pose: 'segurando' }, { id: 'augusto', roupa: 'cidade', x: 760, expressao: 'tedio' }] },
    { cenario: 'parque', hora: 'noite', personagens: [{ id: 'penelope', x: 340, expressao: 'apaixonado' }, { id: 'damiao', x: 740, expressao: 'descolado', pose: 'bracos_cruzados' }] },
    { cenario: 'quarto_penelope', personagens: [{ id: 'penelope', roupa: 'pijama', x: 540, y: 1700, escala: 1.3, expressao: 'apaixonado', item: 'pena', pose: 'segurando' }] },
    { cenario: 'quarto_kenji', personagens: [{ id: 'kenji', x: 400, expressao: 'rindo', pose: 'comemorando' }, { id: 'augusto', x: 800, y: 1700, expressao: 'tonto', pose: 'facepalm' }] },
    { cenario: 'quarto_augusto', hora: 'noite', personagens: [{ id: 'augusto', roupa: 'pijama', x: 540, y: 1700, escala: 1.3, expressao: 'tonto', item: 'livro' }] },
    { cenario: 'quarto_damiao', personagens: [{ id: 'damiao', x: 540, y: 1700, escala: 1.35, expressao: 'descolado', pose: 'maos_na_cintura' }] },
    { cenario: 'fachada_casa', hora: 'tarde', personagens: [{ id: 'kenji', roupa: 'cidade', x: 300, item: 'caixa', pose: 'segurando', expressao: 'rindo' }, { id: 'morgana', x: 780, y: 1700, expressao: 'surpreso' }] },
    { cenario: 'sala_de_estar', hora: 'noite', personagens: [{ id: 'morgana', roupa: 'pijama', x: 280, expressao: 'convencido', pose: 'bracos_cruzados' }, { id: 'kenji', roupa: 'pijama', x: 560, y: 1700, expressao: 'chorando' }, { id: 'penelope', roupa: 'pijama', x: 830, expressao: 'rindo', pose: 'apontando' }] },
    { cenario: 'sala_de_jantar', hora: 'noite', personagens: [{ id: 'penelope', x: 200, expressao: 'feliz' }, { id: 'kenji', x: 420, y: 1700, expressao: 'rindo', pose: 'comemorando' }, { id: 'augusto', x: 640, expressao: 'tedio' }, { id: 'damiao', x: 880, y: 1700, expressao: 'convencido' }] },
    { cenario: 'banheiro', personagens: [{ id: 'morgana', roupa: 'pijama', x: 540, y: 1700, escala: 1.3, expressao: 'tedio' }] },
    { cenario: 'quintal', hora: 'tarde', personagens: [{ id: 'kenji', roupa: 'praia', x: 760, y: 1700, expressao: 'rindo', pose: 'comemorando' }, { id: 'damiao', roupa: 'praia', x: 300, expressao: 'descolado' }] },
  ];
  if (formato === '16:9') {
    const cards16 = ex.map((c) => `<div class="card" style="padding:8px">${el.cena({ ...c, formato }).replace('width="1920" height="1080"', 'width="640" height="360"')}<div class="apelido">${c.cenario} · ${c.hora || 'padrão'}</div></div>`).join('');
    return `<div class="folha" style="width:${3 * 676 + 20}px"><div class="topo"><div class="fita">Cenas de exemplo 16:9</div><div class="sub">elenco.cena({ ..., formato: "16:9" }) · mesmo roteiro do 9:16</div></div><div class="grade">${cards16}</div></div>`;
  }
  const cards = ex.map((c) => `<div class="card" style="padding:8px">${el.cena(c).replace('width="1080" height="1920"', 'width="324" height="576"')}<div class="apelido">${c.cenario} · ${c.hora || 'padrão'}</div></div>`).join('');
  return `<div class="folha" style="width:${3 * 360 + 20}px"><div class="topo"><div class="fita">Cenas de exemplo</div><div class="sub">elenco.cena({...})</div></div><div class="grade">${cards}</div></div>`;
}

// ---------- NPCs ----------
const SITUACOES = ['padrao', 'cidade', 'pijama', 'festa_junina', 'praia', 'inverno', 'gala', 'exercicio', 'guerreiro', 'mago', 'realeza'];
function boardNpcs(grupo = 'npcs', titulo = 'NPCs da Cidade', sub = 'figurantes fixos · mesmo modelo do elenco') {
  const { personagens } = E.dados();
  const cards = E.listar()[grupo].map((id) => { const p = personagens[id]; return `<div class="card" style="width:300px">${svg(E.personagem(id, { expressao: 'feliz', t: 0.2 }), 280)}<div class="nome">${p.nome}</div><div class="apelido">${p.apelido}</div><div style="font-size:16px;font-weight:600;padding:6px 10px 0">${p.papel || ''}</div><div style="font-size:14px;color:#9a6a44;padding:4px 10px 0">id: <b>${id}</b></div></div>`; }).join('');
  return `<div class="folha" style="width:${4 * 336}px"><div class="topo"><div class="fita">${titulo}</div><div class="sub">${sub}</div></div><div class="grade">${cards}</div></div>`;
}
function boardNpcsSituacoes(grupo = 'npcs', titulo = 'NPCs por situação') {
  const { personagens } = E.dados();
  const linhas = E.listar()[grupo].map((id) => {
    const p = personagens[id];
    const cel = SITUACOES.map((r) => `<div class="mini">${svg(E.personagem(id, { roupa: r, expressao: 'feliz', pose: ['bracos_cruzados', 'maos_na_cintura'].includes(p.pose_padrao) && r !== 'padrao' ? 'parado' : undefined, t: 0.2 }), 140)}<div>${r}</div></div>`).join('');
    return `<div class="linha"><div class="rot">${p.nome}<div style="font-size:14px;color:#9a6a44;font-weight:600">${(p.ajustes_de_roupa || {})._estilo || ''}</div></div>${cel}</div>`;
  }).join('');
  return `<div class="folha"><div class="topo"><div class="fita">${titulo}</div><div class="sub">roupa: "nome" · cada NPC mantém a sua marca em qualquer roupa</div></div>${linhas}</div>`;
}
function boardNpcsExpressoes(grupo = 'npcs', titulo = 'NPCs: expressões') {
  const { personagens } = E.dados();
  const exprs = ['neutro', 'feliz', 'rindo', 'bravo', 'surpreso', 'assustado', 'convencido', 'chorando', 'confuso', 'gritando', 'apaixonado', 'dormindo'];
  const linhas = E.listar()[grupo].map((id) => {
    const a = personagens[id].altura || 1;
    const vb = `${(200 - 180 * a).toFixed(1)} ${(665 - 705 * a).toFixed(1)} ${(360 * a).toFixed(1)} ${(430 * a).toFixed(1)}`;
    const cel = exprs.map((ex) => `<div class="mini">${svg(E.personagem(id, { expressao: ex, pose: 'parado', sombra: false }), 130).replace('viewBox="0 0 400 680"', `viewBox="${vb}"`).replace(/height="\d+"/, 'height="155"')}<div>${ex}</div></div>`).join('');
    return `<div class="linha"><div class="rot">${personagens[id].nome}</div>${cel}</div>`;
  }).join('');
  return `<div class="folha"><div class="topo"><div class="fita">${titulo}</div><div class="sub">todas as expressões e poses do elenco funcionam</div></div>${linhas}</div>`;
}

async function salvar(nome, corpo) {
  fs.mkdirSync(SAIDA, { recursive: true });
  const html = `<!doctype html><meta charset="utf-8"><style>${css}</style>${corpo}`;
  const arqHtml = path.join(SAIDA, nome + '.html');
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { fs.writeFileSync(arqHtml, html); console.log('salvo (sem Playwright, só HTML):', arqHtml); return; }
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  await p.setContent(html);
  const el = await p.$('.folha');
  const png = path.join(SAIDA, nome + '.png');
  await el.screenshot({ path: png });
  await b.close();
  console.log('salvo:', png);
}

async function main() {
  const qual = process.argv[2] || 'tudo';
  if (qual === 'tudo' || qual === 'roupas') {
    const so = process.argv[3] ? process.argv[3].split(',') : null;
    for (const r of E.listar().roupas) if (!so || so.includes(r)) await salvar('roupa-' + r, boardRoupa(r));
  }
  if (qual === 'tudo' || qual === 'expressoes') await salvar('expressoes', boardExpressoes());
  if (qual === 'tudo' || qual === 'poses') await salvar('poses', boardPoses());
  if (qual === 'tudo' || qual === 'cenarios') { await salvar('cenarios', boardCenarios(['dia', 'noite'])); await salvar('cenarios-tarde', boardCenarios(['tarde'])); await salvar('cenarios-noite', boardCenarios(['noite'])); }
  if (qual === 'tudo' || qual === 'cenas') await salvar('cenas-exemplo', boardCenas());
  if (qual === 'tudo' || qual === 'npcs') { await salvar('npcs', boardNpcs()); await salvar('npcs-situacoes', boardNpcsSituacoes()); await salvar('npcs-expressoes', boardNpcsExpressoes()); }
  if (qual === 'tudo' || qual === 'npcs' || qual === 'npcs_rpg') { await salvar('npcs-rpg', boardNpcs('npcs_rpg', 'NPCs de RPG', 'taverna, forja, guilda e estrada · mesmo modelo do elenco')); await salvar('npcs-rpg-situacoes', boardNpcsSituacoes('npcs_rpg', 'NPCs de RPG por situação')); await salvar('npcs-rpg-expressoes', boardNpcsExpressoes('npcs_rpg', 'NPCs de RPG: expressões')); }
  if (qual === 'tudo' || qual === '16x9') { await salvar('cenarios-16x9', boardCenarios16('dia')); await salvar('cenarios-16x9-noite', boardCenarios16('noite')); await salvar('cenas-exemplo-16x9', boardCenas('16:9')); }
}
if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { boardNpcs, boardNpcsSituacoes, boardNpcsExpressoes, boardCenarios16, boardCenarios, boardCenas, boardRoupa, boardExpressoes, boardPoses, salvar };
