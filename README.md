# Camino a Belén

Jogo de Advento para percorrer em grupo os passos bíblicos até o nascimento de Jesus.
Cada pessoa entra com o próprio celular, uma roleta escolhe quem guia cada estação, e todos veem a mesma tela de quem guia: o relato animado, a Palavra de Deus e um convite a recordar, agradecer e partilhar.

Disponível em **espanhol, português (Brasil) e italiano**. De 1 a 14 pessoas; há uma estação por pessoa e a última é sempre Belém.

## Rodar localmente

Requer Node 20 ou superior. Não há dependências para instalar.

```bash
npm start            # http://localhost:3000
npm run dev          # igual, reiniciando ao salvar o servidor
```

Para testar o multiplayer, abra o mesmo endereço em duas janelas (uma delas anônima).

## Deploy no Railway

1. No Railway: **New Project → Deploy from GitHub repo** e escolha este repositório.
2. O Railway detecta o projeto Node e executa `npm start`. Não é preciso configurar build, variáveis nem banco de dados.
3. Em **Settings → Networking**, clique em **Generate Domain** para obter o endereço público.
4. Opcional: em **Settings → Deploy**, defina `/health` como *healthcheck path*.

O servidor lê a porta da variável `PORT`, que o Railway define sozinho.

Use **uma única réplica**: as partidas ficam na memória do processo, então duas réplicas não enxergariam a mesma partida.

## Salas

Cada sala é uma partida independente, escolhida pelo endereço:

| Endereço | Sala |
| --- | --- |
| `https://seu-app.up.railway.app/` | `principal` |
| `https://seu-app.up.railway.app/?sala=familia` | `familia` |

Compartilhe com o grupo o endereço completo, com o `?sala=`. Quem tiver o endereço de uma sala pode entrar e participar; não há senha.
Nomes de sala aceitam letras minúsculas, números e hífen (até 40 caracteres).

## Como a sincronização funciona

- O servidor guarda cada partida **em memória**; não há banco de dados.
- Os celulares recebem as mudanças por *Server-Sent Events* (`GET /api/sala/:id/eventos`) e escrevem com `POST /api/sala/:id`.
- Se o servidor reiniciar (um novo deploy, por exemplo), o primeiro celular que reconectar devolve a partida ao servidor. Se ninguém estiver conectado nesse momento, a partida se perde.
- Uma sala sem ninguém conectado é apagada depois de 24 horas.
- Quem cria o caminho é quem organiza: é a única pessoa que dá a saída, troca o idioma e recomeça. Isso fica gravado no navegador dela.

## Estrutura

```
server.js                 servidor sem dependências: arquivos estáticos + salas
public/
  index.html              página (cabeçalho, símbolos SVG, diálogo da guia)
  css/styles.css          estilos
  js/
    data.es.js            as 14 estações em espanhol (relato, versículo, card)
    data.pt.js            idem em português
    data.it.js            idem em italiano
    i18n.js               textos da interface nos três idiomas e seleção de idioma
    scenes.js             cenas animadas em SVG
    audio.js              música sintetizada (Web Audio)
    net.js                sincronização com o servidor (fora do Claude)
    app.js                estado do jogo, telas e ações
scripts/build-single.js   gera dist/index.html, o jogo em um arquivo só
test/suite.js             bateria de testes automatizados (cada tela e cada regra)
test/estres.js            teste de força bruta (carga no servidor e cliques aleatórios)
```

Os arquivos em `public/js` são scripts clássicos carregados em ordem; não há etapa de build para o deploy.

## Testes

Os testes abrem o jogo em um Chrome real, contra o `server.js` de verdade.

- **`test/suite.js`** percorre partidas completas e confere cada regra: dados, cenas, áudio, partidas de 1 a 14 pessoas, vários aparelhos, permissões, os três idiomas e a sincronização pelo servidor (incluindo um reinício no meio da partida).
- **`test/estres.js`** é força bruta: 400 escritas simultâneas, 150 aparelhos na mesma sala, 1.500 requisições aleatórias e HTTP malformado contra o servidor; depois, "macacos" clicando ao acaso em quatro aparelhos ao mesmo tempo, com recargas, nomes hostis, ações forçadas e um reinício do servidor. A cada rodada confere que não há erros, que todos veem a mesma partida e que nada sai da tela.

```bash
npm i --no-save playwright
npx playwright install chromium
npm test                              # os dois, cerca de 20 minutos
npm run test:suite                    # só a bateria
npm run test:estres                   # só a força bruta
```

Variáveis opcionais: `CHROME` (caminho de um Chrome já instalado), `PW` (caminho do módulo Playwright), `PUERTO`, e para a força bruta `SEMILLAS=1,2,3` e `PASOS=450`.

## Versão em arquivo único

```bash
npm run build:single                  # gera dist/index.html
```

Esse arquivo funciona aberto direto no navegador (em um só aparelho) e é o que se publica como artefato do Claude, onde a sincronização usa o armazenamento do próprio artefato.

## Textos bíblicos

O relato animado de cada estação é uma narração livre. O versículo exibido vem de:

- **Espanhol:** Sagrada Biblia, versão oficial da Conferencia Episcopal Española, com link para a passagem em conferenciaepiscopal.es/biblia.
- **Italiano:** La Sacra Bibbia, CEI 2008, com link para a passagem em bibbiaedu.it.
- **Português:** tradução livre provisória, identificada assim na tela, com a citação para ler na Bíblia da CNBB. Falta substituir pelos 14 versículos da edição da CNBB.

## Licença

Código sob licença MIT (ver `LICENSE`). Os versículos citados pertencem às respectivas conferências episcopais.
