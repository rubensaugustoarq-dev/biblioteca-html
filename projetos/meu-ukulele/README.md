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
- Diagramas estáticos de dez acordes básicos, próprios para G–C–E–A.
- Tamanho da cifra, rolagem automática, tema claro/escuro e impressão.
- Backup JSON com validação e confirmação de importação; mescla registros por ID.
- Cache offline limitado à pasta deste app.

## Conteúdo inicial

“Riptide — Vance Joy” e “Parabéns pra Você” entram como fichas com links às aulas selecionadas na conversa. As fichas começam sem letras, cifras ou batidas específicas dessas músicas. O usuário insere o próprio material no editor. Os BPM iniciais são velocidades de exercício, não os andamentos das gravações. O app não baixa nem incorpora gravações, partituras ou letras de terceiros.

## Armazenamento

Os dados são salvos em `localStorage`, chave `meu-ukulele:v1`, neste navegador e nesta origem. Não há servidor de dados, autenticação ou sincronização entre aparelhos. Limpar os dados do site também remove o repertório local. Exporte um backup para guardar e transferir os dados. Uma cópia anterior à última importação permanece na chave `meu-ukulele:v1:before-import`. Se o carregamento detectar um arquivo local inválido, tenta preservá-lo em `meu-ukulele:v1:recovery`.

O código da interface é público no GitHub; o texto inserido no navegador não é enviado ao repositório. Links de aulas abrem no serviço externo e precisam de internet. O metrônomo exige um toque para liberar o áudio e pausa quando a aba fica oculta. O suporte a áudio, instalação e cache offline depende do navegador.

## Desenvolvimento

Sirva esta pasta por HTTP, por exemplo: `python -m http.server 8765`. A interface usa HTML, CSS, módulos JavaScript e Web Audio para cliques do metrônomo. Todo o conteúdo editável passa por escape de HTML. URLs de referência aceitam apenas HTTP/HTTPS. Os backups têm limite de 2 MB, 500 músicas e 100 batidas.

Arquivos: `index.html` (estrutura), `styles.css` (interface), `core.js` (dados, validação e cifras), `app.js` (interações), `sw.js` (cache), `manifest.webmanifest` e `icon.svg` (instalação).

Publicação: adicionar esta pasta à branch `fitquick`, preservando os demais projetos do repositório. O GitHub Pages existente publica a raiz dessa branch. Verifique o site real após o deploy.

Validação automatizada: `node --test tests/core.test.mjs` e `python tests/browser_test.py`. O teste de navegador inicia um servidor temporário e requer Playwright e Chromium. Use `UKULELE_BROWSER` para informar um executável alternativo e `UKULELE_TEST_URL` para testar um servidor já ativo.
