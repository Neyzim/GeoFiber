---
name: GeoFiber
description: Documentação de rede FTTH sobre um mapa, para o técnico de campo e para o atendente leigo.
colors:
  petroleo-abissal: "#0b2b2e"
  petroleo-profundo: "#11444a"
  petroleo: "#165e66"
  petroleo-medio: "#1c7a83"
  petroleo-claro: "#4fa3a8"
  agua-rasa: "#a9d6d6"
  nevoa-petroleo: "#eaf6f5"
  papel-frio: "oklch(97.2% 0.003 247.9)"
  folha: "oklch(100% 0 0)"
  folha-recuada: "oklch(95.7% 0.005 247.9)"
  risco-de-lapis: "oklch(88.3% 0.014 233.8)"
  grafite: "oklch(26.9% 0.023 251.3)"
  grafite-claro: "oklch(52.1% 0.027 246.3)"
  situacao-normal: "oklch(61.8% 0.13 160.7)"
  situacao-info: "oklch(53.4% 0.125 252.4)"
  situacao-alerta: "oklch(69.9% 0.146 67.7)"
  situacao-critica: "oklch(57.9% 0.187 25.2)"
  situacao-inativa: "oklch(66.8% 0.024 250.3)"
typography:
  headline:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "28px"
  title:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: "24px"
  title-small:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: "20px"
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  body-small:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: "18px"
  label:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: "16px"
    letterSpacing: "0.2px"
  data:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "13px"
    fontWeight: 500
    fontFeature: "tnum"
rounded:
  control: "4px"
  panel: "6px"
  button: "8px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  touch: "44px"
components:
  button-primary:
    backgroundColor: "{colors.petroleo}"
    textColor: "{colors.folha}"
    typography: "{typography.title-small}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.petroleo-profundo}"
  button-secondary:
    backgroundColor: "{colors.nevoa-petroleo}"
    textColor: "{colors.petroleo-profundo}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 16px"
    height: "40px"
  button-tertiary:
    textColor: "{colors.petroleo}"
    typography: "{typography.body}"
    rounded: "{rounded.button}"
    padding: "0 12px"
    height: "40px"
  input-search:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.grafite}"
    rounded: "{rounded.panel}"
    height: "40px"
  sheet:
    backgroundColor: "{colors.folha}"
    textColor: "{colors.grafite}"
    rounded: "{rounded.panel}"
    padding: "12px 16px"
    width: "400px"
  occupancy-badge:
    textColor: "{colors.grafite}"
    typography: "{typography.data}"
---

# Design System: GeoFiber

<!-- impeccable:design-schema 1 -->

## Overview

**Creative North Star: "A Prancheta de Campo"**

O GeoFiber é o caderno técnico que vai para a rua. O técnico está diante da caixa aberta, com o
celular na mão e sol na tela, registrando cabos, tubos, fibras e fusões; o atendente, no escritório,
precisa entender em segundos quais clientes uma manutenção derruba. A interface serve aos dois com a
mesma folha: precisa como um desenho técnico, legível como uma prancheta bem anotada.

O mapa é o protagonista e ocupa a tela inteira. Tudo o que não é mapa (barra superior, ferramentas,
fichas) flutua por cima, recua quando não é preciso e nunca disputa atenção com a rede. A rede é
desenhada no **Esquema Unifilar**, a linguagem dos diagramas das concessionárias de energia e telecom:
toda ficha abre com uma única linha "o que chega → o elemento → o que sai", e o estado está na
**forma** da linha, não só na cor. Esse desenho está congelado; a identidade **Petróleo** (2026-12-04)
veste a interface ao redor dele.

O tom é firme e contido: a ação principal é inequívoca, o resto recua, nada de enfeite. Cor existe para
dizer algo (situação, fibra ABNT, ação principal), nunca para decorar. O técnico reconhece o próprio
mundo (o esquema que ele desenha no papel); o leigo entende na hora (uma linha, duas pontas).

**Key Characteristics:**
- Mapa em tela cheia; casca translúcida e fina por cima.
- Petróleo para marca e ação; verde só para situação "normal".
- Cores ópticas ABNT NBR 14721 em toda fibra e tubo.
- Capacidade sempre visível ("3/12", "6/8"), em números tabulares.
- Módulo de 4px; alvo de toque de 44px.
- Claro e escuro pelos mesmos tokens (`light-dark()`, classe `html.dark-theme`).

## Colors

Uma única voz de marca, o Petróleo, sobre neutros frios de papel e grafite; as cores de situação e as
fibras ABNT carregam significado e ficam fora da marca.

### Primary
- **Petróleo** (#165e66): destaque da interface no tema claro — botão principal, aba ativa, links,
  cursor de texto. Contraste 7,4:1 sobre branco.
- **Petróleo Claro** (#4fa3a8): o mesmo papel no tema escuro, com texto Petróleo Abissal por cima
  (~5:1).
- **Petróleo Profundo** (#11444a): texto sobre fundos petróleo suaves no claro; fundo do secundário no
  escuro.
- **Névoa Petróleo** (#eaf6f5) com um toque de **Água Rasa** (#a9d6d6): fundo do botão secundário no
  claro (`--gf-accent-soft`). Água Rasa também pinta a seleção de texto e o texto do secundário no
  escuro.
- **Petróleo Abissal** (#0b2b2e) e **Petróleo Médio** (#1c7a83): extremos da escala, reservados.

### Neutral
- **Papel Frio** (oklch 97.2% 0.003 247.9 · escuro #141b22): fundo do app.
- **Folha** (branco · escuro #1e2731): fichas, menus, campos.
- **Folha Recuada** (oklch 95.7% 0.005 247.9 · escuro #26323e): blocos de destaque dentro da ficha.
- **Risco de Lápis** (oklch 88.3% 0.014 233.8 · escuro #3a4a5a): bordas e divisórias.
- **Grafite** (oklch 26.9% 0.023 251.3 · escuro #f4f6f8): texto principal.
- **Grafite Claro** (oklch 52.1% 0.027 246.3 · escuro #9fb4c8): texto secundário, rótulos, dicas.

### Situação (semântica, não marca)
- **Normal** (#1f9d6b), **Info** (#2f6fb3, instalado/ocupado), **Alerta** (#d98a1d), **Crítica**
  (#d23c3c), **Inativa** (#8a96a3). Valores exatos e os do escuro em `src/theme/_tokens.scss`.
- **Fibras:** as 12 cores ABNT NBR 14721 (`src/app/core/network/optical-catalog.ts`), nunca alteradas.

### Named Rules
**The One Brand Voice Rule.** Petróleo é a única cor de marca. Verde significa "funcionando" e nada
mais; botão, aba ou destaque verde está errado.

**The Seven Values Rule.** Trocar a paleta = trocar só `--gf-brand-1…7`. Nenhum componente declara cor
de marca própria; todos passam por `--gf-accent`, `--gf-accent-soft` e `--gf-on-accent-soft`.

**The Frozen Drawing Rule.** `--gf-unifilar-*` e `--gf-fiber-*` não mudam com a paleta: o desenho da
rede é norma, não tema.

## Typography

**Body Font:** IBM Plex Sans (com system-ui)
**Label/Mono Font:** IBM Plex Mono (com ui-monospace)

**Character:** uma sans de engenharia com desenho humanista, que lê bem em tela pequena e ao sol; a
Mono só aparece onde há medida: coordenadas, dB, números de fibra e porta, ocupação.

### Hierarchy
- **Headline** (600, 20px, 28px): título de janela de diálogo e de página de apoio.
- **Title** (600, 17px, 24px): nome do elemento no topo da ficha ("CTO-01").
- **Title Small** (600, 14px, 20px): seções da ficha ("Cabos nesta caixa", "Fusões").
- **Body** (400, 14px, 20px): texto corrido, itens de lista, campos.
- **Body Small** (400, 13px, 18px): situação, dicas, vazios — 13px e não 12px, pela leitura na rua.
- **Label** (500, 12px, 0.2px): abas, contadores, rótulos de legenda.
- **Data** (Mono 500, 13px, `tnum`): números e medidas, sempre tabulares (classe `.gf-data`).

### Named Rules
**The Measure Rule.** Mono só para o que se mede ou se conta. Nunca como fantasia de "técnico".

**The Occupancy Rule.** Capacidade é sempre "ocupado/total" ("3/12 posições"), nunca o número sozinho.

## Layout

- **Mapa em tela cheia.** A barra superior (64px; 56px no celular) flutua sobre o mapa. No computador
  com mouse, repousa como uma linha de 28px só com ícones e cresce para 64px com hover, foco de
  teclado ou menu aberto, por cima do mapa, sem empurrar nada.
- **Fichas:** painel de 400px à direita no computador; abaixo de 900px, gaveta arrastável que abre em
  35%, vai até 90% e fecha abaixo de 20%. Topo fixo, corpo rola; tudo cabe na gaveta, sem rolagem
  infinita.
- **Ferramentas:** coluna fina de 40px à esquerda (botões de 34px), logo abaixo da barra, só com as
  ferramentas de edição.
- **Telas de apoio:** a mesma barra, opaca e fixa no topo, com "Voltar ao mapa"; conteúdo numa coluna
  de 960px sobre `surface-2`, aberta por um cabeçalho único (título, frase, ações à direita).
- **Controles do mapa:** barra horizontal de 40px no canto inferior esquerdo (camadas, legenda,
  localização, enquadrar, zoom); legenda e camadas abrem acima dela, uma de cada vez. A coluna direita é
  só da ficha, então a barra nunca se move.
- **Cabos:** cor = tipo, espessura = hierarquia (5 / 4 / 2,5px), tracejado = situação; contorno branco
  sob cada linha e pontinho branco nas caixas a partir do zoom 16.
- **Barra de situação** no pé: "Elementos" e "Cabos"; o resto atrás de "Detalhes técnicos".
- **Ritmo (Grade de 4px):** paddings de 12px e 16px; grupos apertados (8px), separação generosa entre
  seções (12px + divisória); alvo de toque mínimo de 44px.
- **Ponto de quebra único:** 900px (`max-width: 899.98px` = celular).
- Fileiras de ações **quebram linha**; nada rola na horizontal dentro da gaveta.
- **Marcadores:** silhueta branca do equipamento num círculo de 34px com a cor do tipo e a situação num ponto
  de 11px (RI-67). Desenho cheio em 24×24, com recortes no lugar de linhas finas.
- **Foco no mapa:** o elemento selecionado cresce e o resto esmaece (cabo, cliente).

### Named Rules
**The Single Module Rule.** Um único módulo rígido, 4px, para toda a interface (herança da grade de
Crouwel).

## Elevation & Depth

Sistema plano com uma única elevação de flutuação. Tudo que fica sobre o mapa (fichas, menus, faixa de
demonstração, busca) usa a mesma sombra suave com deslocamento; dentro das fichas não há sombra, só
superfícies tonais (Folha / Folha Recuada) e divisórias.

### Shadow Vocabulary
- **Flutuação** (`box-shadow: 0 1px 2px oklch(0% 0 0 / 0.16), 0 2px 8px oklch(0% 0 0 / 0.1)`):
  qualquer painel que flutua sobre o mapa.

### Named Rules
**The Glass Is The Chrome Rule.** Translucidez com desfoque (`backdrop-filter: blur(12px)`) só na
casca (barra superior), com leve tom petróleo; sem suporte ou com `prefers-reduced-transparency`, fundo
quase sólido. Fichas, menus e campos são sempre opacos.

## Shapes

Cantos discretos, no espírito do desenho técnico: 4px em controles (campos, chips, menus), 6px em
painéis (fichas, diálogos, cartões), 8px nos botões — o único lugar em que a forma se suaviza, para os
botões lerem como ação e não como campo. Círculos só para fibras ABNT, situação e avatar.

## Components

### Buttons
Firmes e contidos: a ação principal é inequívoca, as outras recuam.
- **Shape:** cantos suaves (8px), altura de 40px.
- **Primary** (`mat-flat-button`): sólido Petróleo (Petróleo Claro no escuro), texto branco (Petróleo
  Abissal no escuro), peso 600. Uma por contexto: "Ver clientes afetados", "Salvar".
- **Secondary** (`mat-stroked-button`, estilo "Tonal"): fundo Névoa Petróleo (Petróleo Profundo no
  escuro), **sem borda**, texto Petróleo Profundo (Água Rasa no escuro), peso 500. Desabilitado:
  fundo neutro, sem cor.
- **Tertiary** (`mat-button`): só texto petróleo — cancelar, voltar, "Manter contrato".
- **Danger secondary** (`gf-danger`): fundo e texto em tom crítico suave (Desativar, Bloquear).
- **Hover / Focus:** camada de estado do Material; foco visível sempre.

### Inputs / Fields
- **Style:** campo contornado do Material, cantos de 4px; a busca da barra tem cantos de 6px, fundo
  Folha, sombra de flutuação e 40px de altura.
- **Focus:** contorno no destaque; cursor de texto Petróleo.

### Navigation
- **Ícone do site:** pino do mapa com o sinal se dividindo dentro (`public/favicon.svg`, `#1b7f89`). O `favicon.ico`
  e o `apple-touch-icon.png` são gerados dele: ao mudar o desenho, refazer os três.
- **Barra superior:** o mesmo pino do ícone do site, provedor, busca central com atalho "/", Ajuda, Mais
  (Modelos, Importar, Usuários, Provedores), tema e conta. No celular, Ajuda e tema entram no "Mais".
- **Abas da ficha** (Resumo / Fusões / Portas): 12px, peso 500; ativa no destaque com sublinhado de
  2px; inativa em Grafite Claro.

### Ficha (sheet)
- Folha com cantos de 6px, borda Risco de Lápis e sombra de flutuação; topo fixo com selo do tipo,
  nome (Title) e situação numa linha abaixo (Body Small com ponto de cor); fileira de ações com texto;
  abas; corpo rola. "Editar dados" é botão de ícone no cabeçalho.

### Linha Unifilar (signature)
- Três colunas fixas: **Chega** | **Elemento** | **Sai**; entrada sempre à esquerda, saída à direita
  (simetria, não flexibilidade).
- Fibras em círculos de 6–8px nas cores ABNT; traço de 1px ligando as pontas.
- Estado na forma: cheia = instalado; tracejada = planejado; pontilhada = desativado; traços distintos
  para reservado e rompido.
- Uma linha por emenda; usa só `--gf-unifilar-*` (congelado). Componentes: `app-unifilar-summary`,
  `app-diagram-line`, `app-fiber-dot`; regras em `src/app/core/network/unifilar.ts` e `src/app/core/network/line-state-style.ts`.

### Painéis e gaveta (movimento)
Contenção: só anima o que evitaria uma troca brusca. Curvas `--gf-ease-out` (cubic-bezier(0.23, 1, 0.32, 1))
e `--gf-ease-drawer` (cubic-bezier(0.32, 0.72, 0, 1)).
- **Entrada de fichas, legenda e painel de camadas:** de 12px à direita e opacidade 0 até o lugar, 200ms
  (celular: 32px de baixo, 260ms, curva de gaveta). Saída instantânea.
- **Gaveta do celular:** soltar abaixo de 20% ou um puxão rápido para baixo (> 0,11 px/ms) faz a gaveta
  deslizar para fora (220ms) antes de fechar.
- **Faixa "Criar …":** desce 8px com opacidade, 180ms. **Barra fina:** altura em 180ms.
- **Marcadores ao agrupar:** deslizam até quem os representa, ou saem dele, 220ms (RI-68).
- **Não anima:** busca e atalho "/", cabos do mapa, listas de dados (impacto, rastreio).
- **Reduzir movimento:** só esmaecimento; a gaveta fecha na hora.

### Ocupação
- "Bandeja 1 · **3/12 posições**", "Portas PON · **6/8 ocupadas**", em Data (Mono tabular);
  componente `app-occupancy-badge`.

## Do's and Don'ts

### Do:
- **Do** usar `mat-flat-button` para a única ação principal de cada contexto e `mat-stroked-button` para
  as demais; a hierarquia está no tipo de botão, não em classes soltas.
- **Do** passar toda cor de marca por `--gf-accent*`; trocar a paleta mexe só em `--gf-brand-1…7`.
- **Do** mostrar capacidade como "ocupado/total" em números tabulares.
- **Do** manter alvos de toque de 44px e fileiras de ação que quebram linha.
- **Do** codificar estado na forma da linha além da cor (o estado se lê mesmo sem cor).
- **Do** escrever em pt-BR simples; nomes de ação dizem o que fazem ("Ver clientes afetados").
- **Do** animar só `opacity` e `translate`/`transform`, com `--gf-ease-*`, e respeitar "reduzir movimento".

### Don't:
- **Don't** usar verde como cor de botão, aba ou destaque: verde é situação.
- **Don't** alterar `--gf-unifilar-*`, `--gf-fiber-*` ou as cores ABNT.
- **Don't** mostrar códigos do backend (`START`, `RATIO_1_8`, pontas A/B fora do modo avançado).
- **Don't** usar tabelas ou listas para escolher fibra; o esquema mostra a fibra pela cor.
- **Don't** deixar o esquema crescer para um diagrama completo: uma linha por emenda.
- **Don't** pôr translucidez em fichas, menus ou campos; só na casca.
- **Don't** usar `prefers-color-scheme` em estilo; o tema vem da classe `html.dark-theme`.
- **Don't** animar o que se usa pelo teclado ou o que é dado para ler (mapa, listas de impacto e rastreio).

## Referências

- **Regras de interface:** `docs/SPECS.md` — Esquema Unifilar (RI-26…RI-31), interface principal
  (RI-46), identidade Petróleo (RI-47), animações (RI-48), controles do mapa (RI-49).
- **Decisões de visual tomadas sem o dono:** `docs/DECISOES.md`.
- **Tokens:** `src/theme/_tokens.scss`; estilos globais em `src/styles.scss`.
- **Decisões emprestadas de outros mundos:** linha de emissão (estado redundante na forma da linha),
  parede de streaming (foco cresce, resto esmaece), J-card de fita cassete (capacidade nunca
  escondida), notação Laban (entrada à esquerda, saída à direita), grade de Crouwel (módulo único).
- **Fora de escopo por ora:** 3D; edição de emendas (corrigir = excluir + registrar); mais de um
  elemento por vez.
