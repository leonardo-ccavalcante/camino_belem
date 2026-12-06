# Camino a Belén

Jogo de Advento para percorrer em grupo os passos bíblicos até o nascimento de Jesus.
Cada pessoa entra com o próprio celular, uma roleta escolhe quem guia cada estação, e todos veem a mesma tela de quem guia: o relato animado, a Palavra de Deus e um convite a recordar, agradecer e partilhar.

Disponível em **espanhol, português (Brasil), italiano, inglês, alemão e francês**. O idioma se escolhe na lista da barra superior, ao lado da música; na primeira visita vale o idioma do navegador. De 1 a 14 pessoas; há uma estação por pessoa e a última é sempre Belém.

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

## Sessões com código

Funciona como o Kahoot:

1. Quem organiza toca em **Abrir una sesión nueva** e recebe um código de 6 dígitos.
2. Os demais abrem o mesmo endereço, digitam o código em **Tengo un código** e escrevem o nome. Também dá para compartilhar o link direto (`https://seu-app.up.railway.app/?sala=482913`).
3. Ao tocar em **Preparar la salida**, quem organiza **fecha a sessão**: ninguém novo entra mais, nem com o código nem com o link. Quem já estava dentro pode recarregar a página e voltar.
4. Se quem organiza voltar aos nomes, a sessão reabre. Ao terminar, **Empezar otro camino** começa outra partida com o mesmo código e as mesmas pessoas.

Cada sessão é independente: várias famílias ou grupos podem usar o mesmo endereço ao mesmo tempo, cada um com o seu código.

## Como a sincronização funciona

- O servidor guarda cada sessão **em memória**; não há banco de dados.
- `POST /api/sala` abre uma sessão e devolve o código. `GET /api/sala/:codigo` diz se ela existe e se está fechada.
- Os celulares recebem as mudanças por *Server-Sent Events* (`GET /api/sala/:codigo/eventos`) e escrevem com `POST /api/sala/:codigo`.
- O fechamento vale no servidor: numa sessão fechada, só escutam e escrevem os aparelhos que já estavam dentro (a lista fica na própria partida, em `disp`).
- Se o servidor reiniciar (um novo deploy, por exemplo), o primeiro celular que reconectar devolve a partida ao servidor. Se ninguém estiver conectado nesse momento, a partida se perde.
- Uma sessão sem ninguém conectado é apagada depois de 24 horas (10 minutos se nunca chegou a ter partida).
- Quem abre a sessão é quem organiza: é a única pessoa que dá a saída, troca o idioma e recomeça. Isso fica gravado no navegador dela.
- Não há contas nem senha: o código é a chave de entrada enquanto a sessão está aberta.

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
    data.en.js            idem em inglês
    data.de.js            idem em alemão
    data.fr.js            idem em francês
    i18n.js               textos da interface nos seis idiomas e seleção de idioma
    papas.js              46 reflexões breves dos papas Francisco e Leão XIV (Advento e Natal), com fonte
    scenes.js             cenas animadas em SVG
    audio.js              música sintetizada (Web Audio)
    net.js                sincronização com o servidor (fora do Claude)
    analitica.js          PostHog, opcional (só com as variáveis do servidor)
    app.js                estado do jogo, telas e ações
scripts/build-single.js   gera dist/index.html, o jogo em um arquivo só
test/suite.js             bateria de testes automatizados (cada tela e cada regra)
test/estres.js            teste de força bruta (carga no servidor e cliques aleatórios)
```

Os arquivos em `public/js` são scripts clássicos carregados em ordem; não há etapa de build para o deploy.

## Testes

Os testes abrem o jogo em um Chrome real, contra o `server.js` de verdade.

- **`test/suite.js`** percorre partidas completas e confere cada regra: dados, cenas, áudio, partidas de 1 a 14 pessoas, vários aparelhos, permissões, os seis idiomas e a sincronização pelo servidor (incluindo um reinício no meio da partida).
- **`test/estres.js`** é força bruta: 400 escritas simultâneas, 150 aparelhos na mesma sessão, 1.500 requisições aleatórias, HTTP malformado e 300 tentativas de entrar numa sessão fechada contra o servidor; depois, "macacos" clicando ao acaso em quatro aparelhos ao mesmo tempo, com recargas, nomes hostis, ações forçadas e um reinício do servidor. A cada rodada confere que não há erros, que todos veem a mesma partida e que nada sai da tela.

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

Esse arquivo funciona aberto direto no navegador (em um só aparelho) e é o que se publica como artefato do Claude, onde a sincronização usa o armazenamento do próprio artefato. No artefato não há códigos de sessão: cada artefato é uma única partida compartilhada.

## Textos bíblicos

O relato animado de cada estação é uma narração livre. O versículo exibido vem de:

- **Espanhol:** Sagrada Biblia, versão oficial da Conferencia Episcopal Española, com link para a passagem em conferenciaepiscopal.es/biblia.
- **Italiano:** La Sacra Bibbia, CEI 2008, com link para a passagem em bibbiaedu.it.
- **Português:** tradução livre provisória, identificada assim na tela, com a citação para ler na Bíblia da CNBB. Falta substituir pelos 14 versículos da edição da CNBB.
- **Inglês:** World English Bible, tradução em domínio público, com a citação para ler a passagem na própria Bíblia.
- **Francês:** Bible Crampon (1923), em domínio público, também só com a citação.
- **Alemão:** tradução livre, identificada assim na tela, com a citação.

Nestes três idiomas não usei as Bíblias oficiais dos bispos (NABRE, AELF, Einheitsübersetzung), que têm direitos reservados. Para trocá-las basta editar o campo `palabra` de cada estação em `data.en.js`, `data.fr.js` e `data.de.js`, e os textos `pal_fuente` e `fin_gloria` em `i18n.js`.

## Analítica com PostHog (opcional)

O jogo só carrega o PostHog se o servidor tiver estas duas variáveis (no Railway: *Variables* do serviço). Sem elas, nada é carregado nem enviado.

| Variável | Valor |
| --- | --- |
| `POSTHOG_PROJECT_TOKEN` | o token do projeto (`phc_…`), em *Project settings* do PostHog |
| `POSTHOG_HOST` | `https://eu.i.posthog.com` (nuvem europeia) ou `https://us.i.posthog.com` |

Para testar no computador: copie `.env.example` para `.env`, preencha e rode `node --env-file=.env server.js`.

O que é enviado: a visita (`$pageview`) e alguns eventos do jogo — `journey_created`, `session_joined`, `journey_started` (com o número de pessoas), `station_completed` (com a estação), `journey_finished`, `manger_word_left`, `language_changed` e `reflection_opened`. Cada um leva o idioma e se é sessão ou um aparelho só.

Erros (*Error tracking* do PostHog): os erros de JavaScript não tratados no navegador são capturados automaticamente (`capture_exceptions`), e o jogo envia também as falhas que ele mesmo trata ao sincronizar (abrir sessão, procurar um código, gravar a partida), com o passo em que ocorreram. O código não é minificado, então os rastros já apontam para os arquivos de `public/js` e não é preciso subir source maps. O servidor (`server.js`) não envia erros ao PostHog: eles ficam nos logs do Railway.

O que não é enviado, por configuração em `public/js/analitica.js`:

- nomes das pessoas e palavras escritas (não há captura automática de cliques, porque os botões levam nomes);
- gravação de sessão;
- cookies ou dados guardados no navegador (`cookieless_mode: 'always'`), então não é preciso aviso de cookies. O PostHog conta os visitantes com um identificador anônimo calculado no servidor dele, que muda a cada dia. Para isso o projeto precisa ter **Enable cookieless tracking** ligado (*Settings → Web analytics*); sem essa opção, o PostHog descarta os eventos;
- o código da sessão, que é retirado dos endereços antes do envio.

A versão em arquivo único (artifact do Claude) não leva PostHog.

## Reflexão final dos papas

Na tela final aparece uma frase breve do papa Francisco ou do papa Leão XIV, com a fonte, a data e o link para o texto completo em vatican.va. Ela vem logo depois da «palavra para o presépio»; em seguida fica o bloco «Si tenemos tiempo…», com as três perguntas, que é um drop-down e começa fechado.

- São 46 frases, de textos de Advento e de Natal (2013 a 2026): uma por documento, tirada da versão oficial em espanhol, português, italiano, inglês, alemão e francês. Quando o documento não existe em um idioma (hoje, um Angelus sem versão francesa), a frase aparece no original italiano, com o link correspondente, e o sorteio prefere as que existem no idioma da sessão.
- Cada frase está ligada a uma estação do caminho. No final, o jogo prefere uma frase ligada a uma estação que o grupo percorreu.
- Todos na sessão veem a mesma. Cada aparelho lembra as que já viu e avisa a sessão ao entrar, para que a escolhida seja nova para todos enquanto houver frases novas.

O «Glória» da tela final cita Lucas 2,14 no texto da CEE (espanhol) e da CEI 2008 (italiano); em português e em alemão segue em tradução livre; em inglês cita a World English Bible e em francês a Bible Crampon.

## Licença

Código sob licença MIT (ver `LICENSE`). Os versículos citados pertencem às respectivas conferências episcopais.
