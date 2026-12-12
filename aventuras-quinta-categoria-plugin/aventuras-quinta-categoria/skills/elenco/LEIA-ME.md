# Meu elenco: Aventuras de Quinta Categoria

Elenco fixo do projeto de animação, desenhado por código no mesmo traço plano da skill (chibi, contorno marrom,
cores chapadas). Tudo é trocável: roupa, expressão, pose, cenário, hora do dia e posição na tela.
Este é o plugin `aventuras-quinta-categoria`: nos comandos abaixo, `meu-elenco/` é a pasta `skills/elenco/` do plugin.
Sem dependências para gerar SVG. Para PNG/MP4: Playwright (`npm i playwright`) e FFmpeg.

## O elenco

| id        | Nome    | Apelido                 | Marca registrada                                  |
|-----------|---------|-------------------------|---------------------------------------------------|
| `penelope` | Penélope | A Cronista              | cabelo cacheado ondulado, laço rosa, bolsa, livro |
| `morgana` | Morgana | A Gamer                 | chapéu de bruxa, fones roxos, controle            |
| `kenji`   | Kenji   | O Caótico               | cabelo espetado, bandana vermelha, gordinho       |
| `augusto` | Augusto | O Concursado            | loiro, óculos redondos, colete verde e gravata    |
| `damiao`  | Damião  | O Solo Leveling Baiano  | black power, capa azul e dourada, brinco          |

A folha original está em `referencia/folha-de-personagens.webp`.
Os boards prontos (todas as roupas, expressões, poses e cenários) ficam em `boards/`.

## O que dá para trocar

- **Roupas** (`dados/roupas.json`): `padrao` (a de série), `pijama`, `exercicio`, `cidade` (moderna), `aldeao`,
  `festa_junina`, `praia`, `inverno`, `gala`, `chef` e as classes de RPG `guerreiro`, `mago`, `ladino`,
  `arqueiro`, `bardo`, `clerigo`, `realeza` e `pirata`.
  Cada roupa usa a cor de assinatura de quem veste (`@assinatura`, `@assinatura2`), e cada personagem tem a
  sua versão com personalidade em `ajustes_de_roupa` (o campo `_estilo` explica a ideia). Exemplos de pijama:
  camisola de corações (Penélope), moletom de gatinho (Morgana), macacão de dinossauro (Kenji), pijama clássico
  de botão (Augusto) e robe de veludo com estrelas (Damião).
- **Peças e estampas extras para criar roupas:** estampas de área `xadrez`, `chita`, `bolinhas`, `listras_v`;
  `babado` em túnica/saia; `avental`, `cachecol`, `oculos_sol`; gola `paleto`; `botoes`; gravata `borboleta`;
  calçados `chinelo` e pantufa com `orelhas` (coelho/gato); chapéus `palha`, `chef`, `gorro`, `cartola`,
  `chapeu_praia`, `mascara_dormir`, `faixa_cabelo`; capuz com orelhas `dino` e `urso`.
- **Expressões (20):** neutro, feliz, rindo, surpreso, bravo, triste, chorando, apaixonado, maravilhado,
  convencido, sereno, assustado, confuso, tedio, descolado, envergonhado, determinado, tonto, dormindo, gritando.
- **Poses (12):** parado, acenando, apontando, comemorando, maos_na_cintura, bracos_cruzados, pensando,
  assustado, segurando, apresentando, facepalm, correndo. `virado: "esq"` espelha o personagem.
- **Itens:** cajado, cetro, espada, adaga, escudo (`item2`, na outra mão), livro, pena, arco, alaude, controle,
  pergaminho (o "decreto"), celular, caneca, lanterna, garrafa, varinha, caixa, frigideira, grimorio, ursinho,
  travesseiro, pizza, coco, milho, taca, colher, bandeirinha.
- **Cenários (35), em dia, tarde ou noite, em 9:16 e 16:9:** vila, prefeitura, mercado, estrada, floresta,
  acampamento, taverna, masmorra, castelo, biblioteca, casa, quarto, campo_de_treino, portal, praia, arraial,
  sala_de_prova, cozinha, inverno (vila na neve), salao_de_festa, tribunal (julgar a lei absurda), cemiterio
  (fofo-assustador, com fantasminhas), telhado (cidade à noite), parque e rua_comercial.
- **A casa do elenco (os cinco são gamers, cada um tem setup de PC com a sua cara):**
  - quarto_morgana: luas e estrelas, estrelinhas que brilham no teto, pelúcias, gabinete roxo de orelhinhas,
    fone de gatinho, cadeira de gatinho (`quarto_gamer` continua funcionando como apelido).
  - quarto_penelope: corações, cama de dossel com ursinho e portátil rosa, setup pastel com o jogo de
    fazendinha, headset de coelhinho, varal de fotos; no 16:9 a máquina de escrever de cronista.
  - quarto_kenji: gamer e nerd caótico: neon PLAYER 1 piscando, ventilador girando com camiseta, quadro do
    PLANO INFALÍVEL Nº 47, teclado RGB sem uma tecla, pirâmide de latinhas, ninho de cabos, troféu
    "1º LUGAR*" (*categoria júnior); no 16:9 impressora 3D, robô caseiro e porta "NÃO ENTRE (só c/ pizza)".
  - quarto_augusto: concurseiro organizado: calendário riscado até a PROVA, edital num monitor e jogo PAUSADO
    no outro, fichários por matéria, pomodoro, jogos em ordem alfabética, prêmio da meta = 1h de jogo.
  - quarto_damiao: azul e dourado, faixa preta de karatê emoldurada, medalhas e placa OSS!, janela do
    SISTEMA (missão diária: 50 katas; recompensa: 1 monster), cadeira-trono, berimbau, pandeiro; no 16:9
    kimono no cabideiro e TV com a luta contra o chefe.
  - sala_de_estar: sofá com almofadas na cor de cada um, gatinho no encosto, TV com corrida em tela dividida,
    controles de todas as cores, quadro de RECORDES da casa; no 16:9 estante, poltrona e hall de entrada.
  - sala_de_jantar: cadeira na cor de cada um, feijoada fumegando, pudim, lustre de velas, retrato da família
    e cristaleira com o troféu da noite de jogos; no 16:9 aparador com bolo e arco para a cozinha.
  - fachada_casa (porta azul nº 5), banheiro (escovas e toalhas nas cores do elenco, patinho) e quintal
    (varal com a roupa de cada um, churrasqueira, horta, piscininha).
  - O nome antigo `rosalie` (e `quarto_rosalie`) continua funcionando e vira a Penélope.
  À noite cada cenário acende as próprias luzes: janelas, postes, lampiões, tochas, letreiros, cordões de
  lampadinhas, abóboras, reflexo da lua no mar, LED do quarto da Morgana. A lua não escurece e passa uma estrela
  cadente a cada 6 segundos. Boards: `cenarios-noite.png` (9:16) e `cenarios-16x9-noite.png`.
- **Animação:** `t` (segundos) move o moinho, as nuvens, o fogo, as tochas, o portal, a capa, a respiração e
  o aceno; `boca` (0 a 1) abre a boca para a fala; `piscar` / `piscarAuto` fecham os olhos.

Laço e bandana somem quando entra chapéu ou capuz. Óculos, fones e brinco ficam sempre.

## Como usar

```js
const elenco = require('./meu-elenco/elenco.js');

// um personagem (SVG 400x680, pés em 200,665)
elenco.personagem('kenji', { roupa: 'guerreiro', expressao: 'determinado', pose: 'parado', t: 1.5 });

// um quadro inteiro 9:16 (SVG 1080x1920)
elenco.cena({
  cenario: 'prefeitura', hora: 'dia', t: 2.0,
  camera: { x: 540, y: 1200, zoom: 1.3 },
  personagens: [
    { id: 'kenji', roupa: 'realeza', x: 300, expressao: 'convencido', item: 'pergaminho', pose: 'segurando' },
    { id: 'augusto', x: 760, y: 1720, expressao: 'assustado', pose: 'assustado', boca: 0.7 },
  ],
});
```

`x` = centro do personagem (0 a 1080), `y` = linha dos pés (padrão 1640; mais baixo = mais perto da câmera),
`escala` padrão 1.25. Quem tem `y` maior é desenhado na frente.

Linha de comando:

```
node meu-elenco/elenco.js listar
node meu-elenco/elenco.js personagem morgana --roupa pijama --expressao dormindo --saida m.png
node meu-elenco/elenco.js cenario masmorra --hora noite --saida fundo.png
node meu-elenco/animar.js meu-elenco/exemplos/abertura-vila.json teste.mp4
node meu-elenco/boards.js          (gera de novo todos os boards depois de mudar algo)
```

## NPCs da cidade (figurantes fixos)

Ficam em `dados/npcs.json` e usam a mesma função e o mesmo modelo do elenco: corpo e marca fixos, roupa padrão e
`ajustes_de_roupa` para cada situação. Qualquer roupa de `roupas.json` funciona, e a marca de cada um continua
em todas as roupas. Por exemplo, a faixa do prefeito aparece até no pijama, e a mochila térmica do Biel até na armadura.

| id | nome | papel | marca que nunca sai |
|---|---|---|---|
| `prefeito` | Prefeito Leôncio, O Autor das Leis | inventa a lei absurda | faixa verde-amarela, bigode, microfone |
| `fiscal` | Fiscal Gervásio, O Fiscal da Lei | aplica e multa | colete refletivo, prancheta, apito |
| `dona_neide` | Dona Neide, A Vizinha Fofoqueira | espalha a notícia | bobes, pérolas, celular |
| `seu_ze` | Seu Zé, O Padeiro | comércio da esquina | barba branca, pão |
| `vo_cida` | Vó Cida, A Avó de Todo Mundo | conselheira | coque, óculos, colete de tricô, bengala |
| `juiza` | Dra. Hortência, A Juíza | julga a lei | toga, jabô, óculos meia-lua, martelo |
| `tuca` | Tuca, A Criança Curiosa | pergunta "mas por quê?" | marias-chiquinhas, sardas, pirulito |
| `entregador` | Biel, O Entregador | aparece em qualquer lugar | mochila térmica, caixa |

```js
const E = require('./meu-elenco/elenco.js');
E.personagem('prefeito', { roupa: 'praia', expressao: 'gritando' });
E.listar().npcs;   // ids dos NPCs (E.listar().personagens continua só com o elenco)
```

O prefeito agora usa o cabelo `penteado` (topete grisalho de político).

### NPCs de RPG (`dados/npcs_rpg.json`)

São figurantes de fantasia para taverna, forja, guilda e estrada, no mesmo modelo: a marca vale em qualquer roupa.

| id | nome | marca |
|---|---|---|
| `taverneiro` | Bartolo, O Taverneiro | barba ruiva, pano listrado no ombro, caneca |
| `padeira` | Dona Fermina, A Padeira do Reino | lenço de bolinhas, farinha na bochecha, cesta de pão |
| `ferreiro` | Mestre Bigorna, O Ferreiro | barba trançada com anel, luvas de couro, martelo em brasa |
| `alquimista` | Madame Ampola, A Alquimista | cabelo verde-água, óculos de proteção na testa, poção borbulhando |
| `guarda` | Sargento Brito, O Guarda do Portão | capacete, bigode escovinha, lança com flâmula |
| `recepcionista` | Lina, A Recepcionista da Guilda | laço azul, gravatinha vermelha, pergaminho de missão |
| `mercador` | Zeca Mascate, O Mercador Errante | bigode guidão, mochilão de mascate, saquinho de moedas |
| `sabio` | Mestre Ozório, O Sábio da Missão | barba até a cintura, chapéu de estrelas, cajado de estrela |

`E.listar().npcs_rpg` lista os ids. Peças novas:
- cabelo `penteado`
- chapéu `lenco` (com `bolinhas`)
- barbas `tipo: 'longa'` e `tipo: 'trancada'` (com `anel`)
- acessórios `fuligem` (com cor branca vira farinha) e `goggles`
- itens `cesta`, `martelo_ferreiro` (`brasa`), `pocao`, `lanca` (`flamula`), `moedas`, `pano`

Boards: `node meu-elenco/boards.js npcs_rpg` gera `boards/npcs-rpg*.png`.

Para criar um NPC novo, copie um bloco de `dados/npcs.json` ou de `dados/npcs_rpg.json`. Os campos são os mesmos de `personagens.json`.
Peças novas disponíveis para todos:
- cabelos `coque`, `calvo_lados`, `cacheado_curto`, `maria_chiquinha`
- acessórios `sardas`, `rugas`, `barba`, `bigode` (guidao/escovinha/cheio), `bobes`, `perolas`, `apito`, óculos `meia_lua`
- camadas `suspensorio`, `faixa`, `jabot`, `mochila`
- itens `microfone`, `martelo`, `pao`, `prancheta`, `bengala`, `pirulito`

Boards: `node meu-elenco/boards.js npcs` gera `boards/npcs.png`, `npcs-situacoes.png` e `npcs-expressoes.png`.

## Formato 16:9 (horizontal)

Tudo funciona também em 1920x1080: passe `formato: "16:9"`.
- `elenco.cenario('vila', { formato: '16:9' })` desenha o cenário estendido para os lados (mais casas, móveis,
  estantes, barracas etc.; o palco vai de x = -740 a 1820).
- `elenco.cena({ ..., formato: '16:9' })` usa **o mesmo roteiro do 9:16**: o `x` de cada personagem (0 a 1080)
  é afastado do centro por `espalhar` (padrão 1.6) para ocupar a tela larga. Para posicionar à mão só no
  16:9, use `x169` (de -740 a 1820). A câmera (`x`, `y`, `zoom`) funciona igual.
- Vídeo: `"formato": "16:9"` no roteiro ou `node meu-elenco/video.js roteiro.json saida.mp4 --16x9`
  (balões, cartela final e efeitos já vêm no layout horizontal). `animar.js` também aceita `"formato"`.
- Linha de comando: `node meu-elenco/elenco.js cenario praia --formato 16:9 --saida praia.png`.
- Boards: `node meu-elenco/boards.js 16x9` (cenarios-16x9.png, cenarios-16x9-noite.png, cenas-exemplo-16x9.png).

## Para criar coisas novas

- **Roupa nova:** copie uma entrada de `dados/roupas.json` com outro nome e mude as camadas
  (camisa, colete, tunica, saia, calca, shorts, meias, botas, cinto, gravata, capa, capuz, chapeu, armadura,
  ombreiras, luvas, bolsa, colar, toalha, avental, cachecol, oculos_sol, aura, item, item2).
- **Roupa diferente só para um personagem:** em `dados/personagens.json`, use `ajustes_de_roupa`,
  por exemplo `"mago": { "chapeu": { "cor": "#000000" } }`.
- **Ajuste pontual numa cena:** `ajustes: { capa: null }` tira a capa e `remover: ["chapeu"]` tira o chapéu.
- **Tipo físico:** `corpo: { largura, barriga, rosto }` (o Kenji usa largura 1.2 e barriga).
- **Papéis nas histórias:** `dados/papeis.json` diz quem narra, quem sofre com a lei, quem vira o jogo etc.

## Episódio completo a partir de um roteiro (video.js)

```
node meu-elenco/video.js meu-elenco/exemplos/varinha-ifood.json episodio.mp4
node meu-elenco/video.js meu-elenco/exemplos/varinha-ifood.json episodio.mp4 --sem-voz
```

O roteiro é uma lista de `planos`. Cada plano tem cenário, hora, câmera (`de`/`para`), personagens, `falas`
(`id`, `texto`, e opcionalmente `expressao`, `pose`, `pausa`), `mudancas` (troca de roupa, item ou expressão
num momento), `efeitos` (`flash`, `tremor`, `brilhos`, `avaliacao`) e `sons` (`pop`, `ding`, `campainha`,
`magia`, `boom`, `whoosh`, `womp`, `estrela`). Os tempos podem ser em segundos ou presos às falas:
`"f1"` = começo da fala 1, `"fim0+0.3"` = 0,3 s depois do fim da fala 0. O último plano pode ser
`{ "tipo": "cartela" }`, a vinheta com o título da série.

- **Vozes:** Fish Audio. A voz de cada personagem fica em `dados/vozes.json` (troque pelos IDs das suas vozes).
  A chave vem do proxy do ambiente na nuvem ou da variável `FISH_API_KEY` no seu computador. O tempo de cada
  plano se ajusta à duração real das falas (o silêncio das pontas é cortado), e a boca mexe conforme o volume da voz.
  O modelo gratuito da API (`s2.1-pro-free`) já vem configurado; os pagos precisam de crédito de API na Fish Audio. As falas já geradas ficam em
  `.cache-vozes/` e não são cobradas de novo.
- **Sem chave:** o vídeo sai com balões, trilha e efeitos, e o tempo das falas é estimado pelo texto.
- **Trilha e efeitos:** gerados por código em `audio.js`, livres de direitos.
- **Fonte:** Fredoka (licença OFL), em `fontes/`.
