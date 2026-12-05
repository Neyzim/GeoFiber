# Interface principal — barra superior e pontos de acesso (design)

Data: 2026-12-03 · Origem: `Refactor_Interface.md` (Etapa 1, entrega 1) · Referências: `C:\Users\Admin\Desktop\Referencies` (Imagens 1–4).

## 0. Avaliação (Etapa 1)

### 0.1 Requisitos mapeados

| # | Requisito (`Refactor_Interface.md`) | Onde é atendido | Quando |
|---|---|---|---|
| R1 | Interface bonita, profissional, acessível a leigos | §5, §6; paleta/tipografia na Etapa 2 | Entrega 1 + Etapa 2 |
| R2 | Mapa protagonista na navegação geográfica | §5.1 mapa em tela cheia, tudo sobreposto | Entrega 1 |
| R3 | Dor 1 — falta hierarquia e clareza | §5.2 um lugar de navegação; §6.4 ação principal destacada | Entrega 1 |
| R4 | Dor 2 — acesso às fusões escondido | §6.4 "Ver fusões" na fileira da ficha da caixa | Entrega 1 |
| R5 | Dor 3 — botões genéricos ("Voltar") | §6.5 | Entrega 1 |
| R6 | Barra superior com transparência (Imagem 1) sem prejudicar leitura (Imagem 2) | §5.3 | Entrega 1 |
| R7 | Paleta da Imagem 3, troca de tema centralizada | §7 (Petróleo, escala `--gf-brand-*`) | Estrutura na entrega 1; valores na Etapa 2 |
| R8 | Mapa como fundo contínuo (Imagem 4) | §5.1 | Entrega 1 |
| R9 | Tela de fusões fora de escopo (só entradas) | §2 não objetivos | — |
| R10 | Ordem: principal → flutuantes/controles → apoio | §2, §7.2, §9 | — |
| R11 | Angular + Material + Leaflet, SCSS puro, sem lib de UI | §3 | Sempre |
| R12 | Tokens `--gf-*` claro/escuro; utilitários `.gf-*` só se precisar | §3, §7 | Sempre |
| R13 | Não quebrar o Unifilar | §7.1 fronteira + `--gf-unifilar-*` congelados | Entrega 1 |

### 0.2 Análise das referências

| Imagem | O que tem | Levamos | Evitamos |
|---|---|---|---|
| **1 — mapa clean** | Mapa base claro e dessaturado; painel branco opaco flutuando; caminho "New York › New Clover Station" no topo; controles de zoom pequenos empilhados à direita; pontos por situação com contorno branco; conta e alerta no canto | Caminho/contexto no topo (nome do provedor ao lado do logo); controles compactos; marcadores com contorno claro (entrega 2) | Painel de métricas denso — o GeoFiber não é painel de indicadores |
| **2 — mapa clean** | Trilho escuro de ícones + lista lateral + mapa + coluna de atividades; linhas grossas arredondadas com nós; selos de situação com texto ("DELIVERED"); aviso flutuante centralizado no topo do mapa; zoom discreto no canto | Cabos limpos (§7.2); selos com texto, não só cor; aviso centralizado no topo (já usado em "Criar …" e demonstração); **painéis opacos** — a transparência fica só no fundo da barra | Trilho + lista lateral: dois lugares de navegação (abordagem B, rejeitada) |
| **3 — paleta** | Escala de 7 tons de uma cor, do quase preto ao quase branco | A ideia da escala (§7); escolhido **Petróleo** | Lima: sem contraste para texto em fundo claro e colide com o verde "normal" |
| **4 — tabelas ao abrir** | Barra superior sólida com navegação, ajuda, busca e conta; faixa de alerta sobre o mapa; cartão pequeno sobreposto ao mapa; mapa como fundo contínuo | Tudo da navegação numa barra superior; alertas como faixa no topo do mapa (erro de carga, demonstração); cartões/fichas opacos sobre o mapa | Gráficos e tabelas **abaixo** do mapa (o mapa perde o protagonismo); barra sólida (a nossa é translúcida) |

### 0.3 Crítica da interface atual

| # | Problema | Onde | Gravidade | Resposta |
|---|---|---|---|---|
| C1 | Navegação espalhada em 5 lugares: painel lateral, barra de ferramentas, legenda, canto inferior, coluna direita | `network-map-page.html` | Alta | §5.2 barra única |
| C2 | Painel lateral começa recolhido: os destinos viram ícones sem texto | `network-sidebar.html` | Alta | §6.1 menu "Mais" com títulos e subtítulos |
| C3 | A única busca está dentro da legenda (precisa abrir a legenda) e filtra o mapa, escondendo itens | `map-legend.html` | Alta | §6.2 busca global "achar e ir" |
| C4 | Impacto e rastreio são ícones sem texto (⚠, `route`) no mesmo nível de Editar e Fechar | cabeçalhos das fichas | Alta | §6.4 fileira de ações com texto |
| C5 | "Ver fusões" fica no fim de uma seção, sem destaque; exige achar a caixa, abrir e rolar | `box-sheet.html` | Alta | §6.4 |
| C6 | "Voltar" sem destino no rastreio e na confirmação de cancelar contrato | `trace-sheet.html`, `customer-sheet.ts` | Média | §6.5 |
| C7 | Provedor atual só aparece dentro do menu da conta; quem atende mais de um não sabe onde está | `map-toolbar.html` | Média | §5.2 nome ao lado do logo |
| C8 | Ajuda solta no canto inferior, some no celular com ficha aberta | `.project__help` | Média | §6.6 "Ajuda" na barra |
| C9 | Barra de ferramentas com 12 botões só de ícone (`near_me`, `polyline`, `open_with`); dica não aparece no toque | `map-toolbar.html` | Média | Entrega 2 |
| C10 | Barra de situação técnica sempre visível: cursor em decimal, centro em graus/minutos/segundos, zoom, CRS | `map-status-bar.html` | Média | Ver §0.4 |
| C11 | Coluna direita empilha ficha, camadas e legenda; podem passar da altura da tela | `.project__overlay--right` | Média | Entrega 2 |
| C12 | Verde de destaque (`#177a54`) e verde "normal" (`#1f9d6b`) quase iguais: botão ativo parece situação | `_tokens.scss` | Baixa | Etapa 2 (Petróleo resolve) |
| C13 | `DESIGN.md` descreve a "Paleta Esquema Unifilar" com fundo, texto e aba — mais largo que a fronteira de §7.1 | `DESIGN.md` | Baixa | Atualizar na Etapa 2 |

### 0.4 Decisões após o protótipo (2026-12-04)

Protótipo descartável em HTML (Leaflet + dados fictícios) aprovado pelo dono: barra, busca, fluxo do
atendente, gaveta no celular e barra de situação.

- **C10, barra de situação (entrega 1):** mostra só "Elementos" e "Cabos"; cursor, centro, zoom e CRS
  ficam atrás do botão "Detalhes técnicos" (no celular, o botão não aparece). Fundo translúcido igual ao da barra superior.
- **Para a Etapa 2:** o dono achou os botões visualmente genéricos (botão padrão do Material com borda).
  A identidade dos botões — hierarquia principal/secundário, peso, forma, cor e talvez um contador
  ("Ver clientes afetados · 4") — é definida na Etapa 2 (Impeccable). A entrega 1 mantém os botões do
  Material com os tokens atuais.
- **Barra fina (pedido do dono após a entrega 1):** a barra de 64px pareceu grande. No computador com
  mouse ela fica uma linha de 28px só com ícones (segundo pedido: "menor ainda") e cresce para 64px ao passar o mouse, com foco de teclado ou com um menu dela
  aberto. Cresce por cima do mapa; fichas e ferramentas se alinham à altura fina (no instante do hover a
  barra cobre 24px do topo delas, que começam em 28 + 12px). Celular e telas só de toque ficam como estavam (56px / 64px), porque
  não há hover.

## 1. Intenção

O GeoFiber é usado por dois públicos. O técnico documenta a rede; a **pessoa leiga** — tipicamente um
**atendente do escritório do provedor** — navega por ela. A interface atual não tem hierarquia clara:
a navegação está espalhada (painel lateral, barra de ferramentas, legenda, ajuda no rodapé) e as ações
que o leigo precisa estão escondidas em ícones sem texto.

**Tarefa principal do leigo (dita pelo dono):** receber, do cliente ou da equipe técnica, o **nome de um
cliente ou de um elemento** (caixa, cabo, OLT) e descobrir **quais clientes são afetados** por uma
manutenção ali. Essa é a operação "mais técnica" que ele faz.

**Regra de ouro:** o mapa é o protagonista. Ele ocupa a tela inteira; o resto flutua sobre ele.

## 2. Objetivos, não objetivos, antiobjetivos

**Objetivos**
- Um único lugar de navegação: **barra superior translúcida** sobre o mapa em tela cheia.
- **Busca global** como entrada principal (cliente, caixa, cabo, OLT) que leva direto à ficha.
- Ações importantes com **texto visível** nas fichas: "Ver clientes afetados", "Ver fusões", "Rastrear sinal".
- Botões com destino claro (nada de "Voltar" sozinho).
- Base de tokens pronta para a troca de paleta da Etapa 2 sem tocar no Unifilar.

**Não objetivos (agora)**
- A tela de fusões em si (só os botões que levam até ela).
- Controles flutuantes do mapa (zoom, camadas, legenda) — entrega 2.
- Telas de apoio (`/modelos`, `/importar`, `/usuarios`, `/plataforma`) — entrega 3.
- Aplicar a nova paleta e a tipografia — Etapa 2 (Impeccable). Animações — Etapa 3 (Emil).
- "Modo atendimento" por papel (abordagem C) — fica possível depois, ver §4.

**Antiobjetivos (seria falha mesmo funcionando)**
- Transparência que prejudique a leitura (texto, busca, resultados e fichas ficam opacos).
- O mapa perder área útil no computador (a barra é sobreposta, não empurra o mapa).
- Qualquer mudança visual no Unifilar aprovado (linha do topo das fichas, diagrama por emenda, bolinhas ABNT, traços por estado).
- Biblioteca nova de UI (Tailwind, Bootstrap…). Só SCSS puro + Angular Material + Leaflet.
- Código do backend na tela; termos técnicos sem "?" de ajuda.

## 3. Restrições

- Angular 22 standalone/signals/zoneless/OnPush, Angular Material, Leaflet 1.9. SCSS puro.
- Tokens `--gf-*` em `src/theme/_tokens.scss` com `light-dark()`; tema pela classe `html.dark-theme`; nunca `prefers-color-scheme` em estilo.
- Utilitários, se precisar, num arquivo leve de classes `.gf-*` ligadas aos tokens.
- TDD; documentação junto (SPECS RI-46, GUIA, README); sem Git (o dono commita).
- Celular < 900px continua com gaveta arrastável (RI-40) e regras do RI-43 revistas (§6.6).

## 4. Abordagens consideradas

| | Abordagem | Troca | Decisão |
|---|---|---|---|
| **A** | Barra superior translúcida + mapa em tela cheia; painel lateral sai; menu "Mais" | Maior mudança; resolve as três dores | **Escolhida pelo dono** |
| B | Manter trilho lateral fino (Imagem 2) + barra superior só com busca | Muda menos, mas mantém dois lugares de navegação (a confusão de hoje) | Descartada |
| C | A + "modo atendimento" que esconde ferramentas de edição por papel | Tela ainda mais limpa; depende de papéis valerem no front (`canEdit` é sempre `true` hoje) | Adiada; A não impede |

## 5. Arquitetura visual

### 5.1 Camadas (de baixo para cima)

```
z  ┌──────────────────────────────────────────────────────────────────┐
4  │ Resultados da busca / menus (opacos)                             │
3  │ Barra superior translúcida (64px)                                │
2  │ Ficha (direita, opaca) · ferramentas (esquerda) · faixas (centro)│
1  │ Mapa Leaflet em tela cheia (100dvh, atrás de tudo)               │
   └──────────────────────────────────────────────────────────────────┘
```

O mapa passa a ocupar `100dvh × 100vw` (hoje ele divide a largura com o painel lateral). A barra de
situação do rodapé continua como está.

### 5.2 Computador (≥ 900px)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ ◉ GeoFiber · Provedor X   [🔍 Buscar cliente, caixa ou cabo…    ]  ? Ajuda  ☰ Mais  ◐  (FM) │
├─┬─────────────────────────────────────────────────────────┬───────────────┤
│✥│                                                         │ CTO-12        │
│✚│                                                         │ CTO · Normal  │
│〰│                     M A P A                             │ ─chega→■→sai─ │
│ │                                                         │ [👥 Ver clientes afetados] │
│⊕│                                                         │ [⑂ Ver fusões] [⤳ Rastrear sinal] │
│⊖│                                                         │ abas …        │
└─┴─────────────────────────────────────────────────────────┴───────────────┘
```

- **Esquerda:** logo + nome do provedor atual (o provedor ajuda o atendente que atende mais de um).
- **Centro:** busca global, largura até 480px.
- **Direita:** "Ajuda" (menu: *O que estou vendo?*, *Glossário*), "Mais" (Modelos de rede, Importar
  KMZ/KML, Usuários, Provedores — cada um só para quem pode hoje), alternar tema, conta (nome, provedor ·
  papel, trocar de provedor, Sair).
- A barra de ferramentas vertical fica onde está, logo abaixo da barra (`top: 76px`), **sem o botão de
  conta** (foi para a barra). Sua reorganização é da entrega 2.
- Fichas, camadas e legenda (coluna direita) começam abaixo da barra.
- Faixas do centro (carregando, erro, "Criar …", demonstração) ficam logo abaixo da barra, centralizadas.

### 5.3 Transparência

- Barra: fundo `color-mix(in oklch, var(--gf-surface) 78%, transparent)` + `backdrop-filter: blur(12px) saturate(1.2)` + borda inferior `var(--gf-border)` a 60%.
- **Opacos:** o campo de busca, a lista de resultados, os menus, as fichas e os botões de texto. A
  transparência vale só para o "fundo" da barra (lição da Imagem 2).
- Sem suporte a `backdrop-filter` (`@supports not`) ou com `prefers-reduced-transparency: reduce`: fundo 96% opaco.
- Novos tokens: `--gf-chrome-bg`, `--gf-chrome-blur`, `--gf-chrome-border`, `--gf-topbar-height` (64px; 56px no celular).

## 6. Fluxos e componentes

### 6.1 Barra superior — `shared/shell/app-top-bar`
Componente "burro": recebe nome do provedor, conta, papel, outros provedores, tema, permissões
(`canEdit`, `isAdmin`, `isPlatformAdmin`) e emite `switchTenant`, `signOut`, `toggleTheme`,
`openViewHelp`, `openGlossary`. A busca entra como filho (`app-global-search`). Fica em
`shared/shell/` para as telas de apoio a usarem na entrega 3.

### 6.2 Busca global — `core/network/global-search.ts` + `shared/shell/app-global-search`
- Função pura `searchNetwork(term, elements, cables, limit = 5)` → grupos na ordem **Clientes, Caixas
  (CTO/CEO/DIO), OLTs, Cabos**. Comparação sem acento e sem caixa (`normalize` já existente);
  começa-com vem antes de contém. Mínimo de 2 caracteres.
- Componente usa `mat-autocomplete` (Angular Material), navegação por teclado, `/` foca a busca.
- Cada resultado: ícone/cor do grupo + nome + linha de apoio em pt-BR (ex.: "CTO · Normal", "Cliente · Ativo").
- Escolher → mesma lógica de `onLegendSelectItem` (`focusElement`/`focusCable`): centraliza e abre a ficha. O campo é limpo.
- Sem resultado: "Nenhum cliente, caixa ou cabo com esse nome."
- **Não filtra o mapa** (é "achar e ir"). A busca da legenda continua filtrando a lista e o mapa e passa
  a se chamar "Filtrar a lista" para não parecer a mesma coisa. *(decisão minha)*
- Dados: os que o mapa já carrega (`network-map-repository`). Nada novo no backend.

### 6.3 Fluxo do atendente

```
Nome do cliente ──▶ busca ──▶ ficha do cliente ──▶ [👥 Ver clientes afetados nesta caixa] ─┐
Nome da caixa   ──▶ busca ──▶ ficha da caixa   ──▶ [👥 Ver clientes afetados] ─────────────┼─▶ ficha de impacto
Nome do cabo/OLT──▶ busca ──▶ ficha            ──▶ [👥 Ver clientes afetados] ─────────────┘   (já existe, RI-37)
```

### 6.4 Fileira de ações nas fichas
Abaixo da linha Unifilar e acima das abas, botões com ícone **e texto** (`mat-stroked-button`; o
principal em `mat-flat-button`). No cabeçalho ficam só Editar, ⋮ e Fechar.

| Ficha | Principal | Outras |
|---|---|---|
| Caixa | Ver clientes afetados | Ver fusões · Rastrear sinal |
| Cabo | Ver clientes afetados | — |
| OLT | Ver clientes afetados | — |
| Cliente (com caixa, não cancelado) | Ver clientes afetados nesta caixa | Abrir a caixa (já existe; vem para a fileira) |

"Ver fusões" continua também dentro da aba Fusões. Sai o ícone ⚠ do cabeçalho (vira o botão principal).
"Ver clientes afetados nesta caixa" abre o impacto da caixa do cliente (`openImpact('boxes', boxId)`). *(decisão minha)*
No celular a fileira **quebra linha** (`flex-wrap: wrap`), nunca rola na horizontal: rolagem lateral
dentro da gaveta arrastável disputa o gesto de toque e esconderia "Ver fusões". *(decisão do dono)*

### 6.5 Rótulos claros
- Rastreio (`trace-sheet`): "Voltar" vira **"Voltar ao passo anterior"** quando `canGoBack()`, e
  **"Voltar à ficha"** quando volta à origem.
- Cancelar contrato (`customer-sheet`): `cancelLabel` "Voltar" vira **"Manter contrato"**.
- Varredura: nenhum botão só "Voltar"/"OK"/"Fechar" com texto na interface principal (ícones de fechar mantêm `aria-label` "Fechar ficha").

### 6.6 Celular (< 900px)
```
┌──────────────────────────────┐
│ ◉  [🔍 Buscar…        ] ☰ (FM)│  ← 56px; "?" e tema vão para dentro de ☰
│✥                             │
│✚        M A P A              │
│                              │
├──────── gaveta (RI-40) ──────┤
```
- Sai o ☰ flutuante do painel lateral (RI-43); o "Mais" assume. A barra de ferramentas fica em `top: 68px`.
- Busca ocupa o espaço livre; resultados em lista de largura total.
- Os botões de ajuda do canto inferior esquerdo saem (vão para "Ajuda"/"Mais"), o que também resolve
  a regra "ajuda some com ficha aberta" (RI-40) por construção.

### 6.7 O que sai
- `features/network-map/network-sidebar/` (componente, estilos, spec) — os destinos vão para "Mais".
- Botão de conta da `map-toolbar` e seu menu (vão para a barra).
- Botões de ajuda `.project__help`.

## 7. Tokens (preparação para a Etapa 2)

- **Paleta escolhida pelo dono: Petróleo**, escala de 7 tons:
  `#0B2B2E` `#11444A` `#165E66` `#1C7A83` `#4FA3A8` `#A9D6D6` `#EAF6F5`.
  Aplicação (cores finais, contraste, tema escuro) é da Etapa 2.
- Estrutura para trocar fácil: escala da marca `--gf-brand-1…7` (só valores) → tokens semânticos
  (`--gf-accent`, `--gf-accent-soft`, `--gf-chrome-*`) apontam para a escala. Trocar a paleta = trocar 7 valores.
- **Unifilar congelado:** `--gf-unifilar-*` com os valores aprovados de hoje (não fallback), e os
  componentes do Unifilar passam a usar só esses tokens (fronteira em §7.1).
- Cores de situação (`--gf-status-*`) não mudam: são significado, não marca.

### 7.1 Fronteira do Unifilar (confirmada pelo dono)

Unifilar é o **desenho da rede**, não a interface inteira:

| Camada | O quê | Muda? |
|---|---|---|
| Regras (TS) | estado → traço (`line-state-style`), hierarquia do cabo, linha "chega → elemento → sai" | **Não** |
| `--gf-fiber-*` | cores ABNT das fibras | **Nunca** (norma) |
| `--gf-unifilar-*` | linha do topo das fichas, diagrama por emenda | **Congelado** nesta refatoração |
| `--gf-map-cable-*` | cor, espessura e contorno dos cabos no mapa | Sim — entrega 2 |
| Ícones por grupo (OLT, CTO, CEO, DIO, cliente) | um registro único de ícones | Agora não; o dono vai trocar no futuro, então ficam num ponto só |
| Resto da interface (barra, botões, abas, destaques) | paleta Petróleo | Sim — Etapa 2 |

### 7.2 Cabos no mapa mais limpos (entrega 2; arquitetura definida aqui)

Inspirado na Imagem 2:
- **Cor por tipo de cabo continua** (decisão do dono): Backbone, Alimentação, Distribuição, Drop… cada
  um com sua cor; os tons são harmonizados entre si e com a paleta, sem trocar o significado.
- **Tracejado por estado continua** (planejado, reservado, desativado, rompido) — é regra do Unifilar.
  *(O dono confundiu tracejado com tipo; confirmou que fica como está.)*
- **Três espessuras** pela hierarquia: principal 5px, distribuição 4px, drop 2,5px.
- **Contorno fino** claro sob a linha (halo) para ler sobre ruas e satélite.
- Pontinhos onde o cabo passa por uma caixa, como as "paradas" da Imagem 2. *(decisão minha; tirar se poluir)*
- Selecionado engrossa e os demais esmaecem (já existe).
- O mapa desenha em canvas, que não lê variáveis CSS: um serviço pequeno (`shared/map/map-palette`) lê os
  `--gf-map-*` com `getComputedStyle` e entrega cores prontas ao Leaflet, relendo na troca de tema.

## 8. Dependência do backend (aviso ao dono)

O impacto hoje: cabo → lista + traçado do cabo; caixa e OLT → lista + marcadores, **sem traçado**; porta de
OLT → **não existe** (só "Rastrear", que mostra o caminho mas não lista clientes). Para fechar:
1. `ImpactResponse` passar a trazer os **cabos afetados** com coordenadas (desenhar o caminho até os clientes).
2. Novo `GET /api/v1/impact/olt-ports/{id}` com a mesma resposta.

**Fora da entrega 1.** Backend feito em 2026-12-04 (`cables` só com os cabos entre o alvo e os
clientes; porta PON com `kind: OLT_PORT`). Falta a tarefa curta do front: botão "Ver clientes afetados" na porta
da OLT e traçado dos cabos afetados.

## 9. Tarefas (entrega 1 — interface principal)

Cada tarefa: teste primeiro, depois código; build e suíte inteira no fim.

1. **Tokens de casca e da marca:** `--gf-chrome-*`, `--gf-topbar-height`, `--gf-brand-1…7` (por ora com os
   valores atuais do verde, sem mudar o visual) e `--gf-unifilar-*` congelados; Unifilar migrado para eles.
2. **Busca pura:** `core/network/global-search.ts` + spec (grupos, ordem, acento, limite, mínimo de 2).
3. **`app-global-search`:** autocomplete, teclado, atalho `/`, vazio; emite o item escolhido. Spec.
4. **`app-top-bar`:** layout, translucidez, Ajuda, Mais (por permissão), tema, conta (conteúdo do menu atual). Spec.
5. **Página do mapa:** mapa em tela cheia, barra no topo, remover `network-sidebar`, botão de conta da
   toolbar e `.project__help`; reposicionar toolbar, coluna direita e faixas abaixo da barra.
6. **Fileira de ações** nas fichas de caixa, cabo, OLT e cliente; tirar ⚠ do cabeçalho. Specs das fichas.
7. **Rótulos:** rastreio e cancelar contrato; renomear a busca da legenda para "Filtrar a lista". Specs.
8. **Celular:** barra de 56px, ajuda e tema dentro de "Mais", toolbar em `top: 68px`, remover regras RI-43 que sobrarem.
9. **Docs:** SPECS (RI-46; RI-34, RI-40 e RI-43 revistos), GUIA ("Como usar o mapa", "Ver clientes afetados"), README, `CLAUDE.md` (tabela "Onde está cada coisa"); plano em `docs/superpowers/plans/`.

## 10. Deixado para quem implementa
- Ícones exatos do Material para cada ação; tamanho do logo.
- Ordem dos itens dentro de "Mais".
- Verificação no navegador (a página do mapa não tem spec por causa do Leaflet).
