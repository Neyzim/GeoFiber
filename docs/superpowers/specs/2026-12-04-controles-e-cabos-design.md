# Controles do mapa e cabos limpos — entrega 2 (design)

Origem: `Refactor_Interface.md`, entrega 2 ("elementos flutuantes e controles do mapa"). Continua
`2026-12-03-interface-principal-design.md`, que deixou para cá:
- C9: barra de 12 botões só de ícone;
- C11: a coluna direita empilha ficha, camadas e legenda e pode passar da altura da tela;
- §7.2: cabos limpos, com a arquitetura definida lá.

Também resolve dois problemas vistos nas capturas da Etapa 2: o campo "Filtrar a lista" alto demais e a
legenda abrindo por cima do mapa no celular.

## Decisões do dono (2026-12-04)

- **Controles: opção A, "separar em dois"** (comparada com "ferramentas com texto embaixo" e "só arrumar"):
  - a coluna fina da esquerda fica **só com as ferramentas de edição** (Selecionar, Novo elemento, Novo
    cabo, Mover, Editar traçado);
  - **zoom, enquadrar, minha localização, camadas e legenda** vão para uma pilha compacta no
    **canto inferior direito** (Imagem 1);
  - legenda e camadas abrem **ao lado da pilha**: à esquerda dela no computador, acima dela no celular;
  - a coluna da direita fica **só para a ficha**.
- **Pontinhos nas caixas: sim, discretos**, só a partir de um zoom médio.

## Abordagens (controles)

| | Abordagem | Situação |
|---|---|---|
| A | Separar em dois: ferramentas à esquerda, controles à direita embaixo | **Escolhida** |
| B | Ferramentas com texto numa pílula embaixo; controles à direita | Mais mapa ocupado |
| C | Só arrumar a coluna única | Não resolve a mistura nem a coluna direita cheia |

## Como fica

**Pilha de controles** (`app-map-controls`, novo, `shared/map/`):
- **Ordem, de cima para baixo:** Camadas, Legenda | Minha localização, Enquadrar | Aproximar, Afastar.
- **Tamanho:** botões de 34px, igual à barra de ferramentas.
- **Dicas e acessibilidade:** dica à esquerda; `aria-pressed` em Camadas e Legenda.
- **Posição:** `right: 12px`, logo acima da barra de situação.
- **Com ficha aberta no computador:** a pilha e o painel aberto se afastam para a esquerda da ficha
  (`right: 12 + 400 + 12px`), para não ficarem por baixo dela.
- **Celular:** a gaveta passa por cima (z-index maior).

**Legenda e camadas:**
- **Um de cada vez:** abrir um fecha o outro.
- **No celular** a legenda **começa fechada**. A preferência salva continua valendo no computador.
- **"Filtrar a lista"** fica um campo denso de 40px, em vez dos 56px do padrão.

**Barra de ferramentas:**
- fica só com as 5 ferramentas;
- saem as entradas `showLayerPanel`, `showLegend` e `visibleCount` e as saídas de zoom, camadas e legenda.

**Escala do Leaflet:** vai para o canto inferior esquerdo, que fica livre; o canto direito é da pilha.

**Cabos limpos (§7.2):**
- **Três espessuras:** principal (Backbone, Alimentação) 5px, Distribuição e Interconexão 4px, Drop 2,5px.
- **Contorno claro** sob cada cabo: linha branca de espessura +3px, opacidade 0,85, num painel do Leaflet
  abaixo dos cabos (`gf-cable-halo`), sem clique. Lê sobre ruas e satélite; sob o tracejado, o
  contorno contínuo deixa os vãos claros.
- **Pontinhos nas caixas:**
  - onde um vértice do cabo coincide (≤ 1 m) com uma caixa ou OLT (`cableStops`, função pura);
  - círculo de 3px, fundo branco, borda na cor do cabo;
  - só com zoom ≥ 16; sem clique.
- **Cores por tipo:** não mudam.
- **Tracejado por situação:** não muda.
- **Selecionado:** engrossa e os outros esmaecem, como já era.

## Decisões minhas (revisar se incomodar)

- **Sem o serviço `map-palette` previsto na §7.2.** Ele existia para ler `--gf-map-*` na troca de tema,
  mas as cores dos cabos não mudam com o tema. Elas continuam numa fonte só (`CABLE_ROLES`), usada pelo
  mapa e pela legenda, e o contorno é branco nos dois temas. Se o tema um dia mudar os cabos, o serviço
  entra.
- **Cores dos tipos mantidas.** A Alimentação (vermelha) fica parecida com o "Danificado" (vermelho),
  mas este tem tracejado próprio. Harmonizar as cores mudaria o que os técnicos já aprenderam; fica
  para quando o dono quiser.
- **Os pontinhos usam só os vértices que caem numa caixa.** O cabo no mapa não traz a lista de
  elementos do traçado; essa lista só vem quando a ficha do cabo abre.

## Fora de escopo

Telas de apoio (entrega 3); ícones por grupo; backend do impacto.

## Revisão (2026-12-04, pedido do dono)

O dono notou que, com a ficha aberta, a pilha só mudava de lugar e pediu uma barra horizontal. Ela foi
para o **canto inferior esquerdo**, em linha. A ficha fica à direita, então a barra nunca se move.
Legenda e camadas abrem **acima** dela, alinhadas à esquerda, e cobrem a lateral do mapa, não o centro.

Testei a barra centralizada no rodapé e descartei: a legenda aberta cobria justamente o meio do mapa. A
escala do Leaflet voltou para o canto inferior direito. Saíram `sheetOpen` e a classe
`project--sheet-open`. Onde este documento fala em "pilha no canto inferior direito" e "se afasta da
ficha", vale esta revisão.

## Revisão 2 (2026-12-04): balão centralizado (RI-51)

O dono pediu que o balão de informações fique centralizado ao clicar num elemento: os balões grandes
perto da borda saíam da tela.

Ao trocar a seleção, o mapa desliza até o balão ficar no centro da área livre. Área livre é o mapa
menos a barra superior, as ferramentas, os controles e a ficha (`mapInsets`). Se o balão não cabe nela,
o topo dele fica alinhado ao topo da área.

Quando a seleção vem da busca ou da legenda, o mapa já está voando até o item; a centralização espera o
voo acabar.

Ficou de fora, por decisão minha: a legenda aberta não entra na conta. Ela fica no canto inferior
esquerdo e quase não chega ao centro.

**Ajuste (pedido do dono):** havia um deslocamento antes de centralizar: a página voava até o elemento e
o balão deslizava depois. Agora é um voo só. A página pede o foco, e o mapa calcula o destino já com o
balão no centro e voa uma vez. Conferido no navegador: um trecho de movimento no clique e na busca.

