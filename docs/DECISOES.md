# Decisões de interface

Escolhas feitas durante a implementação sem pedido explícito do dono, ou a pedido dele quando o motivo
não está na regra (RI) correspondente. Revisar se alguma incomodar. As regras em vigor estão em
[`SPECS.md`](SPECS.md); a identidade visual, em [`../DESIGN.md`](../DESIGN.md).

## Nome e linguagem

- Ícone do site (escolha do dono, 2026-12-18): **pino com divisor**, entre cinco opções, por juntar o mapa e a
  rede. É o mesmo na barra superior, no lugar do "GF" (pedido do dono).
- Nome na tela (pedido do dono, 2026-12-04): **"Geo Fiber"**, separado: títulos das abas, barra superior,
  tela de entrada, mensagem de servidor fora do ar e `GUIA.md`. Código, pacotes, repositórios, README e o
  Swagger do backend seguem "GeoFiber".

## Visual (Esquema Unifilar e Petróleo)

- Painel lateral de 400px no computador; gaveta embaixo só no celular.
- Gaveta do celular arrastável: abre com 35%, vai livremente até 90%, soltar abaixo de 20% fecha (pedido do
  dono em 2026-11-22; antes era 60dvh fixo).
- Destaque verde mais escuro (`#177a54`) para botões e aba ativa no tema claro; `#1f9d6b` fica como situação
  "normal".
- Duas cores de situação a mais: `info` (azul, instalado/ocupado) e `inactive` (cinza).
- Fontes IBM Plex Sans + IBM Plex Mono.
- Traços distintos para planejado, reservado, desativado e rompido.
- Situação numa linha abaixo do nome; "Editar dados" vira botão de ícone no cabeçalho.
- Etapa 2 (2026-12-04): secundário tonal feito por CSS global sobre `mat-stroked-button` (sem trocar
  templates); dicas (`body-small`) subiram para 13px.
- Etapa 3 (2026-12-04): animações pela tag do componente em `styles.scss` (sem editar templates nem estourar
  o orçamento de 4 kB das fichas); saída das fichas instantânea; legenda também anima ao abrir a página.

## Barra superior e menus

- Barra superior fina (28px, só ícones) no computador com mouse; cresce para 64px no hover, foco ou menu
  aberto, por cima do mapa (fichas alinhadas à altura fina). Telas de toque sem mudança.
- (Pedido do dono, 2026-12-04, RI-48 e/f) O conteúdo da barra cresce junto com ela e os menus abrem
  crescendo a partir do botão (animação própria, pois o Material desliga a dele com "reduzir movimento").
  O Windows do dono está com "Efeitos de animação" desligado (liga "reduzir movimento" no navegador): a
  barra anima igual nesse modo (antes mudava na hora e piscava ao abrir um menu); os menus só esmaecem.
  Apertar a barra a segura cheia por 500ms (`pressed`) e os botões dela ignoram o
  `_mat-animation-noopable` do Material, senão davam um "tilt" ao abrir um menu.

## Mapa

- Barra de ferramentas em coluna fina (40px, botões de 34px) (RI-34).
- Listras com zoom do navegador ≠ 100% vinham do `plus-lighter` do Leaflet 1.9.4; `styles.scss` usa blocos
  de 257px com mistura normal (conferido em 50%, 67%, 100% e 125%).
- Escolha de tipo vira popup de 216px ao lado da barra. Escala do Leaflet no canto inferior direito; a barra
  de controles (horizontal, pedido do dono para não se mover com a ficha aberta) fica no canto inferior
  esquerdo (RI-49).
- Entrega 2 (2026-12-04): sem o serviço `map-palette` (as cores dos cabos não mudam com o tema; seguem em
  `CABLE_ROLES`); cores dos tipos mantidas; pontinhos deduzidos pela posição (vértice a ≤ 1 m de caixa/OLT).
- A ajuda some com ficha aberta só no celular; no computador fica.
- Menu ⋮ das fichas só com "Excluir"; a faixa "Criar …" vale para elemento e cabo ("Criar cabo de
  distribuição").
- Entrar na criação (elemento ou cabo) tira a seleção; rastreio e impacto abertos continuam.
- O X da janela de escolha do tipo só fecha a janela (a faixa "Criar …" fica); o X da faixa ou ESC encerra
  a criação.
- O balão do cabo usa a lista carregada pela ficha (uma requisição só).
- A posição do cliente vem do clique no mapa e não é editável no formulário.

## Fichas e formulários

- Erro do servidor ao salvar a lista do cabo mantém o rascunho aberto.
- Um único diálogo de fibras serve fusão, conector, splitter e porta; sempre envia a ponta explícita.

## Histórico de alterações

- A frase de uma importação diz o que ela criou ("criou 312 caixas"): o backend não marca importação, então a
  contagem do item principal substitui "importou 312 itens".
- A faixa do mapa diz "Onde ficava X · exclusão em dd/MM HH:mm" (substantivo neutro; "excluído em" não serve para
  caixa e OLT, que são femininas). Criação diz "Posição de X · criação em …"; um item movido mostra só a posição
  de antes, tracejada ("Onde ficava X antes da alteração em …"), porque o lugar novo já é o do próprio item no mapa;
  uma alteração que não moveu o item diz "Posição de X depois da alteração em …".
- Item sem ponto próprio (caixa, OLT, cliente) é um círculo cinza tracejado (`historyMarkers`), não um ícone.
- A ficha do cliente não tem ⋮; o histórico entra como botão de ícone.
- `powerCapacity` aparece como "Portas de atendimento", o mesmo nome do formulário da caixa.
- Itens de dentro de uma ação passam de 12 e ficam recolhidos ("Mostrar N itens de dentro"), porque excluir um cabo
  de 450 fibras gera uma lista enorme; a palavra da ação do filho some quando é igual à do pai.
- O overlay do histórico permanece quando uma ficha, rastreio ou impacto abre: é a referência de "onde ficava"
  enquanto se olha a rede atual; custo: o mapa fica esmaecido até fechar.
- A faixa do histórico não aparece durante a criação de elementos (a faixa "Criar …" tem prioridade).

## Fusões e portas

- Fibra de cabo que passa pela caixa, no "abrir cabo", mostra a ponta B (chega) e, se livre, a A.
- Nome curto da emenda: "CABO-01 Verde·2" = cabo, cor do tubo, número da fibra no tubo. A consulta usa o
  nome completo ("CABO-01, tubo 1 (Verde), fibra 2 (Amarelo)").
- "Abrir ficha do cabo" (cabo sem fibras) volta ao mapa com o cabo selecionado.
- "+ bandeja" mostra as capacidades em botões (6/12/24/36/48), sem menu.
- (2026-12-04) Seletores das colunas com `<select>` nativo; com o ponto a 56px da borda só o número cabe
  por fora: o nome da cor vai no `aria-label`/`title` e "→ Cabo 03…" do lado de dentro; "Rastrear sinal"
  mantido no painel da emenda; toque em fibra ligada a splitter só mostra o aviso com o destino; a rede só
  é carregada por link direto na CTO.
- (Pedido do dono, 2026-12-04) A dica fica num "?" no canto superior direito que abre no hover (no toque,
  ao tocar); sem nada escolhido não há painel e o quadro usa a tela inteira. Aviso com Desfazer fixo
  embaixo, no meio.

## Telas de apoio

- Usuários e Importar ficam no menu **Mais** da barra superior (não no menu da conta, para não duplicar).

## Importação

- Selects nativos (`<select>`) em vez de `mat-select`: testes diretos e acessível; visual igual.
- A prévia mostra só itens novos e movidos escolhidos (iguais e ignorados ficam de fora).
- Pedido sem nada a importar é bloqueado com mensagem, não enviado.
- Só erro 409 recarrega a rede; outros erros mantêm o rascunho.
- No jsdom o mapa é substituído por um stub nos testes da página (o Leaflet não roda ali).

## Cabo, OLT e relatórios (roteiro §1.3, itens 7 a 9)

- Cabo novo: a caixa clicada duas vezes no traçado entra uma vez só na lista (a primeira); a lista só é
  gravada com duas ou mais marcadas, porque o backend exige início e fim (RN-07).
- "Fibras por tubo" começa em 12 e os tubos são montados mesmo quando a lista falha (são pedidos
  independentes; o aviso diz o que faltou).
- Ligações da OLT: tela própria (`/olts/:id/ligacoes`) reaproveitando o quadro de fusões, em vez de
  colocar o quadro dentro da ficha da OLT (a ficha é estreita no celular). A coluna das portas mostra
  uma placa por vez. O formulário "Ligar fibra…" saiu do menu da porta; "Desligar fibra" ficou.
- Relatórios: **região** é a última área vista no mapa (não há bairro nem cidade no cadastro).
  Planilha em CSV com ";" e vírgula decimal (Excel em português) e BOM para os acentos. O resumo conta
  o cabo inteiro quando algum ponto dele está na área. A ocupação vem do backend (`GET
  /reports/occupancy`), porque contar clientes por porta PON exige refazer o caminho de cada cliente.
- Planilha do histórico: até 5.000 entradas (50 páginas de 100), com aviso quando corta. Planilha de
  clientes afetados: a lista do impacto, que o backend corta em 2.000 clientes.
- Relatórios aparecem no menu **Mais** para qualquer papel dentro de um provedor.

## Ligações dentro da caixa (roteiro §1.3, item 12)

- **Sangria = a fibra vira dois pedaços** no backend (mesmo cabo, tubo, número e cor), cada um com as
  pontas A e B e as caixas onde começa e termina. Todo o sistema liga "fibra + ponta A/B" (fusões,
  portas, OLT, tela de fusões) e o banco exige duas pontas por fibra; dar mais pontas a uma fibra mexeria
  em tudo isso. Alternativas descartadas pelo dono: dividir o cabo em dois na caixa (o mapa mostraria
  dois cabos e o orçamento óptico contaria perda de fusão em fibras inteiras) e não fazer nada.
- As ligações que já existiam no fim do cabo seguem com o pedaço que chega lá. Corta-se em qualquer
  caixa por onde o cabo passa (CEO ou CTO); na de início ou de fim não precisa.
- A tela pede as fibras de cada cabo **com a caixa** (`?boxId=`), e o backend devolve só os pedaços que
  passam por ela: o front não precisa saber a ordem das caixas do cabo. Na OLT, o front fica com o
  pedaço sem caixa de corte do lado da OLT.
- Na ficha do cabo, os pedaços aparecem um a um (cada um tem pontas e situação próprias), mas contam
  como uma fibra.
- **Splitter ligado em splitter fica guardado na entrada** do splitter de baixo (a saída que a alimenta
  e a perda, opcional), sem tabela nova: o histórico, o isolamento por provedor e a exclusão junto com
  as portas já valem. A ligação não ocupa bandeja nem posição: é uma ligação da caixa.
- Na tela, a ligação se faz no mesmo arrasto das fusões (saída sobre entrada, em qualquer ordem), e o
  desfazer fica no painel que abre ao tocar numa das duas portas. No histórico aparece só "Ligada a
  outro splitter" (Sim/Não) e a perda, sem o id da outra porta.

## O que aparece ao afastar o mapa (RI-68)

- **Absorver em vez de só esconder:** um limite fixo de zoom por tipo deixaria vazio o mapa de uma rede só de
  CTOs. Com a absorção, sempre fica alguém, no lugar real, com a contagem.
- **DIO no nível da CEO.** O pedido não falava dele; costuma ficar junto da OLT e some nela.
- **Sem `leaflet.markercluster`:** ele agrupa por distância, sem saber o tipo, e mostra um círculo no meio do
  caminho. A regra própria é pura e testada; a biblioteca saiu do projeto.
- **Clientes só pela CTO** (pedido do dono: são os que mais pesam). Com um cliente selecionado, a CTO e os vizinhos
  continuam à vista, para dar para passar de um a outro.
- **Cliente novo fica selecionado ao salvar:** sem isso ele não apareceria e pareceria que não gravou.

## Ícones do mapa (RI-67)

- **Silhueta no lugar da sigla**, branca sobre a cor do tipo. O marcador cresceu de 34×38 para 38×44 para a
  silhueta ser lida sem aproximar o mapa.
- **CTO, CEO e DIO** seguem os modelos enviados pelo dono, simplificados. Uma CTO com todos os dentes parecia um
  chip e, com as portas à mostra, uma calculadora; ficaram a tampa, a dobradiça, as travas e a saída do cabo.
- **OLT** (gabinete com placas) e **cliente** (casa) não têm modelo de referência.
- **Legenda, escolha de tipo e ajuda** usam o mesmo ícone: sem a sigla no marcador, são elas que explicam o mapa.
- **Esc fecha também as Camadas**, que dividem o lugar com a Legenda. No computador, fechar a Legenda com Esc
  fica lembrado, como fechar no X.

## Orçamento óptico, etapa 1: splitters (roteiro §1.3, item 13)

- **A perda padrão é calculada no backend** e só mostrada na tela (`defaultAttenuationDb`), como pede o
  design aprovado: o número tem que ser o mesmo na ficha, no rastreio e nos relatórios. Valores de
  referência fixos (tabela do balanceado e `10·log10(100/%) + 0,5`); a configuração por provedor vem com a
  etapa 2.
- **Desbalanceado novo exige as porcentagens**; os antigos continuam válidos sem elas e a tela pede
  "Informar proporção". Num desbalanceado, o `PUT` sem porcentagens mantém as atuais, para a troca de tipo
  (clientes/fusões) não precisar reenviá-las.
- **Partes iguais são só o ponto de partida** nas divisões acima de 1:2: dá para gravar assim, e a tela
  avisa que todas as saídas estão iguais. O aviso para clientes (1:2 + balanceado) orienta, sem bloquear.
- **Nomes com "1:2"**, como o resto da tela, e não "1x2" do design. O balanceado continua sem a palavra
  "balanceado" no quadro de fusões ("Splitter 1:8") e com ela na ficha, como antes.
- **A perda da saída é editada só na ficha da caixa**; a tela de fusões mostra a porcentagem de cada saída,
  mas não a perda. O design pedia as duas; ficou para quando o sinal esperado aparecer na tela de fusões.
- A opção "entrada = saída de outro splitter" do design já existe pela RI-63 (arrastar na tela de fusões);
  a ficha da caixa não ganhou uma segunda forma de fazer isso.

## Módulo da porta PON (roteiro §1.3, item 14)

- **Potência mínima da faixa** em cada classe do catálogo inicial (escolha do dono): a conta do sinal fica
  do lado seguro. **GPON e XGS-PON** (escolha do dono); o XGS-PON usa a mesma sensibilidade (-28 dBm) nas
  três classes, como referência.
- **Catálogo por provedor, semeado na primeira leitura** (`GET /pon-modules`), uma vez só: o que o
  administrador excluir não volta. Provedores antigos ganham o catálogo ao abrir a ficha de uma OLT.
- **Só o administrador mexe no catálogo**, numa tela própria (`/modulos-pon`), como Usuários; o técnico
  escolhe o módulo das portas. A tela "Modelos de caixas e cabos" não recebeu o catálogo porque os modelos de lá
  ficam só no navegador e o catálogo fica no servidor.
- **Endpoints separados para o módulo da porta** (`PUT …/ports/{id}/module` e o lote `PUT …/ports/module`):
  o `PUT` da porta substitui tudo, e quem liga fibra (quadro de ligações) não manda o módulo; assim ligar
  fibra não apaga o módulo.
- **A troca de módulo é pelo menu ⋮ e por botões de lote, sem diálogo**; o módulo de uma placa costuma ser
  o mesmo em todas as portas. Sem confirmação: trocar de novo desfaz.
- **No histórico, "Módulo da porta" aparece como Sim/Não**, como as outras referências por id; o catálogo
  em si fica fora do histórico.

## Desempenho do rastreio e do impacto (roteiro §1.3, item 11)

- Medido no backend com uma rede de 2 OLTs × 16 portas PON, cascata 1:8 + 1:8 e 2.048 clientes: o
  impacto levava 43 a 48 s (quase 18 mil consultas), o relatório de ocupação 42 s e o rastreio 0,9 s.
  Passou muito de 300 ms, então a rede passou a ser carregada de uma vez (uma consulta por tabela) e
  percorrida na memória, como o roteiro previa. Depois: impacto de uma porta PON ~0,3 s, rastreio
  ~0,2 s, ocupação ~0,3 s e impacto de um cabo com 1.024 clientes ~0,5 s (o maior caso; a resposta lista
  os 1.024).
- A carga lê a rede inteira do provedor em cada pedido, sem cache entre pedidos: mais simples e sempre
  atual. Se redes muito maiores ficarem lentas, o próximo passo é guardar a rede entre pedidos e
  invalidar a cada escrita.
- A medição grande fica fora da suíte normal (`gradlew scaleTest`, cerca de 3 minutos); a suíte normal
  garante que o número de consultas não cresce com a rede.

