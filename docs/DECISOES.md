# Decisões de interface

Escolhas feitas durante a implementação sem pedido explícito do dono, ou a pedido dele quando o motivo
não está na regra (RI) correspondente. Revisar se alguma incomodar. As regras em vigor estão em
[`SPECS.md`](SPECS.md); a identidade visual, em [`../DESIGN.md`](../DESIGN.md).

## Nome e linguagem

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
  templates); dicas (`body-small`) subiram para 13px; logo da barra em `brand-2`.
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
