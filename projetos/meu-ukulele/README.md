# Meu Ukulele

Aplicativo pessoal de repertório para ukulele, com interface em preto, branco e grafite inspirada no Cérebro. Abre diretamente no repertório, com acesso à música em um toque. Não exige conta, dependências ou compilação.

## Abrir

Site: https://rubensaugustoarq-dev.github.io/biblioteca-html/projetos/meu-ukulele/

No iPhone, abra no Safari e use **Compartilhar → Adicionar à Tela de Início**.

## Funcionalidades

- Repertório com pesquisa, favoritos, filtros de progresso e links diretos a cada música.
- Editor de cifras e anotações pessoais. Notação `[C]texto` exibe o acorde acima do texto. Importa texto `.txt`, `.cho` e `.chordpro` sem buscar conteúdo externo.
- Metrônomo por música com 30–180 BPM, controle de som, marcação visual e tap tempo.
- Exercícios genéricos de batida, com 3 e 4 tempos, e editor de batidas pessoais de 2, 3 ou 4 tempos.
- Faixa de setas grandes acima da cifra. A batida principal aparece uma vez; desenhos adicionais aparecem somente nas mudanças marcadas por verso.
- Marcações pessoais de ciclo de entrada, tempo de entrada e repetições de cada verso; contador de ciclos durante o treino.
- Quadro de acordes na página inicial: 35 acordes em cinco famílias (maiores, menores, com sétima, com sétima maior e menores com sétima), mais uma segunda forma de E. Cada dedo tem uma cor e um número. Tocar em um acorde abre o diagrama ampliado. A página Acordes inclui também a posição F9/Fadd9.
- Tamanho da cifra, rolagem automática, tema claro/escuro e impressão.
- Backup JSON com validação e confirmação de importação; mescla registros por ID.
- Cache offline limitado à pasta deste app.

## Conteúdo inicial

“Riptide — Vance Joy” e “Parabéns pra Você” entram como fichas com links às aulas selecionadas na conversa. As fichas começam sem letras, cifras ou batidas específicas dessas músicas. O usuário insere o próprio material no editor. Os BPM iniciais são velocidades de exercício, não os andamentos das gravações. O app não baixa nem incorpora gravações, partituras ou letras de terceiros.

## Armazenamento

Os dados são salvos em `localStorage`, chave `meu-ukulele:v1`, neste navegador e nesta origem. Não há servidor de dados, autenticação ou sincronização entre aparelhos. Limpar os dados do site também remove o repertório local. Exporte um backup para guardar e transferir os dados. Uma cópia anterior à última importação permanece na chave `meu-ukulele:v1:before-import`. Se o carregamento detectar um arquivo local inválido, tenta preservá-lo em `meu-ukulele:v1:recovery`.

O código da interface é público no GitHub; o texto inserido no navegador não é enviado ao repositório. Links de aulas abrem no serviço externo e precisam de internet. O metrônomo exige um toque para liberar o áudio e pausa quando a aba fica oculta. O suporte a áudio, instalação e cache offline depende do navegador.

## Receber uma cifra pessoal

A rota `#receber/<dados>` permite abrir uma cifra enviada ao usuário, conferir os acordes acima do texto e tocar em **Salvar e abrir música**. Os dados são JSON UTF-8 em Base64URL, com `type: "ukulele-sheet"`, `version: 1` e `song` contendo `id`, `title`, `artist`, `body`, `sourceUrl` e `notes`. O fragmento da URL é processado no navegador; o app não publica esse conteúdo no GitHub nem o envia por requisição HTTP. O link deve ficar com quem puder acessar a cifra.

Essa operação preserva BPM, batida, favoritos, progresso, anotações existentes e as demais músicas. Antes de alterar o repertório, guarda uma cópia em `meu-ukulele:v1:before-sheet-import`. Depois de salvar, troca a URL pela rota normal da música. Nenhuma cifra pessoal é incluída nos arquivos públicos do projeto. Os testes usam apenas textos genéricos.

Na versão 1.2, um campo opcional `song.rhythmId` válido no link aplica a batida expressamente escolhida para a cifra recebida. Se não houver esse campo, a batida anterior é mantida. As marcações dos versos permanecem quando o texto é igual; alterações no texto limpam marcações que poderiam ter perdido a correspondência.

## Batida e entradas dos versos

O preset `pop-4` organiza a sequência fornecida pelo usuário em oito posições: `D - D U - U D U`, isto é, quatro tempos e seis toques nas cordas por ciclo. A existência desse preset não associa a batida automaticamente a nenhuma canção. A associação é feita pelo usuário ou por um link pessoal com essa escolha expressa.

Em uma música, use **Ajustar** na faixa de batida ou **Marcar entrada** no verso. O campo `rhythmGuide.totalCycles` é o total de ciclos informado pelo usuário. Cada item de `rhythmGuide.lines` contém o índice original da linha (`line`), o ciclo em que começa (`startCycle`), a posição de entrada dentro do ciclo (`entryStep`, começando em zero), a quantidade de repetições anotada (`cycles`) e uma mudança opcional de batida (`patternId`). Campos vazios permanecem sem estimativa. Não é feita análise de gravações nem inferência de entradas vocais.

Durante o treino, o ciclo começa em 1. Entradas com ciclo e tempo preenchidos destacam o verso correspondente. Mudanças de batida com um ciclo informado começam no início desse ciclo. Um total de ciclos informado encerra o treino ao completar esse total. A contagem de toques totais só é calculada quando a batida é constante; com mudanças, a interface informa que as batidas são variáveis. Para alterar o BPM sem sair da cifra, toque no número de BPM da barra inferior.

O teste de navegador verifica a faixa única, mudanças por verso, marcações persistentes, destaque no ciclo indicado, mudança de compasso e encerramento no total informado.

## Desenvolvimento

Sirva esta pasta por HTTP, por exemplo: `python -m http.server 8765`. A interface usa HTML, CSS, módulos JavaScript e Web Audio para cliques do metrônomo. Todo o conteúdo editável passa por escape de HTML. URLs de referência aceitam apenas HTTP/HTTPS. Os backups têm limite de 2 MB, 500 músicas e 100 batidas.

Arquivos: `index.html` (estrutura), `styles.css` (interface), `core.js` (dados, validação e cifras), `app.js` (interações), `rhythm-guide.js` (faixa e versos), `sw.js` (cache), `manifest.webmanifest` e `icon.svg` (instalação).

Publicação: adicionar esta pasta à branch `fitquick`, preservando os demais projetos do repositório. O GitHub Pages existente publica a raiz dessa branch. Verifique o site real após o deploy.

Validação automatizada: `node --test tests/core.test.mjs` e `python tests/browser_test.py`. O teste de navegador inicia um servidor temporário e requer Playwright e Chromium. Use `UKULELE_BROWSER` para informar um executável alternativo e `UKULELE_TEST_URL` para testar um servidor já ativo.

Na versão 1.2.1, a faixa da música mostra apenas as setas grandes e os espaços de retorno, sem a contagem numérica de subdivisões. A marcação interna do metrônomo e as entradas configuradas permanecem ativas.

Na versão 1.3.0, a página inicial recebeu o quadro de acordes, desenhado em SVG a partir de uma imagem de referência enviada pelo usuário. Duas posições da imagem foram corrigidas: E7 usa `1202` (a imagem repetia o desenho de Em7, `0202`) e Am7 usa `0000` (a posição `0433` não contém a nota Lá). O teste `core.test.mjs` confere as notas de todos os diagramas.

Na versão 1.4.0, a página inicial ganhou o cartão "Como trocar as cordas", com um vídeo de @amanda_vannini. O vídeo não é copiado para este repositório: o player oficial do TikTok só carrega depois do toque em "Ver aqui" e precisa de internet. O botão "Abrir no TikTok" leva ao vídeo original.
