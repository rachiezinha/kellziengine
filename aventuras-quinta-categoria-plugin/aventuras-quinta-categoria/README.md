# Plugin: Aventuras de Quinta Categoria

O elenco fixo (Penélope, Morgana, Kenji, Augusto e Damião), os NPCs da cidade e de RPG e os 35 cenários do projeto,
no estilo chibi plano.

## Instalar no Claude Code

1. Descompacte o zip em uma pasta, por exemplo `~/plugins/aventuras-quinta-categoria`.
2. No Claude Code, rode:
   ```
   /plugin marketplace add ~/plugins/aventuras-quinta-categoria
   /plugin install aventuras-quinta-categoria@aventuras-quinta-categoria
   ```
3. Reinicie o Claude Code. A skill aparece como `aventuras-quinta-categoria:elenco`. Ela é chamada sozinha quando
   você pede cenas, vídeos ou episódios com o elenco, e também pode ser chamada à mão com
   `/aventuras-quinta-categoria:elenco`.

Para usar com a skill Cidade Absurda, mantenha a Cidade Absurda instalada do jeito que ela veio, porque ela continua
conferindo a sua assinatura. Este plugin só traz o elenco e os cenários, que são do seu projeto.

Para PNG e vídeo são precisos Node.js, Playwright (`npm i playwright`) e FFmpeg.
