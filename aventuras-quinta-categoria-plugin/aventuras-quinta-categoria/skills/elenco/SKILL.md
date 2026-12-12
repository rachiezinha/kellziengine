---
name: elenco
description: "Elenco fixo do projeto de animação \"Aventuras de Quinta Categoria\" (Penélope, Morgana, Kenji, Augusto e Damião), mais NPCs da cidade e de RPG e 35 cenários, desenhados por código no estilo chibi plano (contorno marrom, cores chapadas). Use quando pedirem uma cena, um quadro, um sprite, um board, um vídeo ou um episódio com esses personagens; quando falarem em Penélope, Morgana, Kenji, Augusto, Damião, nos NPCs (prefeito, fiscal, taverneiro, ferreiro...) ou nos quartos e na casa deles; e sempre junto com a skill Cidade Absurda, para trocar os bonequinhos genéricos por este elenco."
---

# Aventuras de Quinta Categoria: elenco, NPCs e cenários

Tudo fica nesta pasta (a pasta deste SKILL.md). Leia `LEIA-ME.md` antes de desenhar: ele tem a lista de roupas,
expressões, poses, cenários, NPCs e exemplos. Nos comandos do LEIA-ME, `meu-elenco/` é esta pasta.

Para gerar SVG basta Node. Para PNG e MP4 são precisos Playwright (`npm i playwright`) e FFmpeg. Se faltar algum,
instale um de cada vez, contando para a pessoa em uma linha o que está instalando.

```js
const E = require('<pasta desta skill>/elenco.js');
E.personagem('morgana', { roupa: 'pijama', expressao: 'feliz', pose: 'acenando' });   // <svg> 400x680
E.cena({ cenario: 'quarto_morgana', hora: 'noite', personagens: [...] });            // quadro 1080x1920
E.cena({ ..., formato: '16:9' });                                                      // quadro 1920x1080
E.listar();   // personagens, npcs, npcs_rpg, roupas, expressoes, poses, cenarios...
```

## Regras

1. **Elenco:** os protagonistas são SEMPRE Penélope, Morgana, Kenji, Augusto e Damião. Não invente outros.
   Os papéis (quem narra, quem sofre com a lei, quem vira o jogo, quem é a autoridade) vêm de
   `dados/papeis.json`, a menos que a pessoa peça outra distribuição.
2. **Figurantes:** use os NPCs fixos. Na cidade use `dados/npcs.json` (prefeito, fiscal, dona_neide, seu_ze,
   vo_cida, juiza, tuca, entregador). Em histórias de RPG use `dados/npcs_rpg.json` (taverneiro, padeira,
   ferreiro, alquimista, guarda, recepcionista, mercador, sabio). Eles usam a mesma função `personagem(id, {...})`
   e não substituem o elenco principal.
3. **Roupa pela situação:** escolha a roupa pelo contexto da cena: `padrao`, `pijama`, `exercicio`, `cidade`,
   `aldeao`, `festa_junina`, `praia`, `inverno`, `gala`, `chef`, e as classes de RPG `guerreiro`, `mago`,
   `ladino`, `arqueiro`, `bardo`, `clerigo`, `realeza` e `pirata`. Cada personagem e cada NPC já tem a sua versão
   de cada roupa (`ajustes_de_roupa`). A marca de cada um continua em qualquer roupa.
4. **Cenários:** use `E.cenario(...)` / `E.cena(...)` em dia, tarde ou noite, em 9:16 ou 16:9. O padrão da cidade
   é `vila`, e a lei é anunciada na `prefeitura`. A casa tem um quarto para cada um, a sala de estar, a sala de
   jantar, o banheiro, o quintal e a fachada. Se faltar um lugar, use o mais próximo ou crie um novo em
   `cenarios.js` no mesmo traço.
5. **Estilo:** contorno marrom, cores chapadas, olhos grandes e as marcas de cada um: o laço da Penélope, os fones
   da Morgana, a bandana do Kenji, os óculos do Augusto, a capa e o brinco do Damião. Todos os cinco são gamers,
   e cada quarto tem um setup de PC. A referência está em `referencia/folha-de-personagens.webp`, e os boards
   prontos ficam em `boards/`.
6. **Animação:** a cada quadro, passe `t` (segundos) e `boca` (0 a 1) durante as falas. Para o vídeo completo a
   partir de um roteiro, use `video.js` (veja o LEIA-ME). As vozes saem da Fish Audio, com a chave no proxy ou em
   `FISH_API_KEY`. Nunca escreva a chave em arquivo nem peça para a pessoa colar a chave no chat.
7. **Novidades:** roupas, personagens e NPCs novos entram em `dados/*.json`, sem mexer no código. Depois de
   mudar algo, rode `node boards.js tudo` para gerar os boards de novo.

## Junto com a skill Cidade Absurda

Se a skill Cidade Absurda estiver instalada e a pessoa pedir uma história "Nessa cidade, …", siga a Cidade
Absurda do jeito que ela manda: primeiro o `abrir.py` dela e depois as instruções que ele imprime. Onde ela mandar
desenhar personagens e cenários, use este elenco no lugar dos bonequinhos genéricos:
- Se o desenho for em SVG ou HTML, insira o SVG direto.
- Se for em canvas ou em outro motor, use `E.paraPNG(svg, arquivo)` e componha como sprite.

O roteiro, a estrutura, o ritmo, a narração, as legendas e a duração continuam sendo os da Cidade Absurda. Se
o `abrir.py` dela parar (assinatura, chave ou conexão), mostre a mensagem e pare aquela história. Este plugin não
substitui nem contorna a Cidade Absurda. Sozinho, ele serve para cenas, boards, sprites e vídeos do próprio projeto.
