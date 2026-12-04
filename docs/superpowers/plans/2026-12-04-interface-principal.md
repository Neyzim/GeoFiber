# Interface principal (entrega 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o painel lateral por uma barra superior translúcida com busca global sobre o mapa em tela cheia, e dar texto às ações que o atendente precisa ("Ver clientes afetados", "Ver fusões", "Rastrear sinal").

**Architecture:** Dois componentes novos em `src/app/shared/shell/` (`app-top-bar`, `app-global-search`) e uma função pura de busca em `core/network/global-search.ts`. A página do mapa passa a ter o mapa em tela cheia com a barra sobreposta; `network-sidebar` sai. As fichas ganham uma fileira de ações com texto. Tokens novos (`--gf-chrome-*`, `--gf-brand-*`, `--gf-unifilar-*`) preparam a Etapa 2 sem mudar o visual do Unifilar.

**Tech Stack:** Angular 22 (standalone, signals, zoneless, OnPush), Angular Material (`mat-autocomplete`, `mat-menu`), Leaflet 1.9, SCSS puro, Vitest via `ng test`.

**Spec:** `docs/superpowers/specs/2026-12-03-interface-principal-design.md`

## Global Constraints

- Sem Git: nenhum `add`/`commit`. No fim de cada tarefa, listar os arquivos alterados e sugerir a mensagem de commit (o dono commita).
- SCSS puro + Angular Material + Leaflet. **Nenhuma biblioteca de UI nova.**
- Cores só por tokens `--gf-*` em `src/theme/_tokens.scss` com `light-dark()`; tema pela classe `html.dark-theme`; **nunca** `prefers-color-scheme` em estilo.
- Visual do Unifilar (linha do topo das fichas, diagrama por emenda, bolinhas ABNT, traço por estado) **não muda**.
- Textos em pt-BR simples; nenhum código do backend na tela.
- Componentes: standalone, `ChangeDetectionStrategy.OnPush`, `input()`/`output()`/signals.
- Specs com Material: `describe(..., { timeout: 20000 }, ...)`.
- Rodar um arquivo: `npx ng test --watch=false --include <caminho>.spec.ts`. Suíte: `npx ng test --watch=false` (procurar também "Unhandled"). Build: `npx ng build`.
- Breakpoint do celular: `max-width: 899.98px`.
- Altura da barra: 64px (computador) / 56px (celular).

## Review Focus

1. **Atendente digita "cto 12" e o nome é "CTO-12"** (ou "joao" para "João"): precisa achar. → teste em Task 2.
2. **Atalho `/` enquanto digita em outro campo** (filtro da legenda, formulário): não pode roubar o foco nem engolir a barra. → teste em Task 3.
3. **Cliente cancelado ou sem caixa:** não mostra "Ver clientes afetados nesta caixa". → teste em Task 6.
4. **Pessoa sem papel de administrador:** "Mais" não mostra Usuários nem Provedores. → teste em Task 4.
5. **Escolher um resultado da busca durante "Criar …":** sai da criação e abre a ficha, sem criar nada no clique seguinte. → conferência no navegador em Task 5 (a página não tem spec por causa do Leaflet).

---

### Task 1: Tokens da casca, da marca e do Unifilar congelado

**Files:**
- Modify: `src/theme/_tokens.scss`
- Modify: `src/app/shared/diagram/unifilar-summary.ts` (estilos inline: `--gf-text-2`, `--gf-font-ui`, `--gf-radius-control`)
- Modify: `src/app/shared/diagram/diagram-line.component.ts` (`--gf-surface-2`, `--gf-text-2`, `--gf-font-data`, `--gf-radius-control`)
- Modify: `src/app/shared/common/fiber-dot.ts` (`--gf-text-2`, `--gf-font-data`)

**Interfaces:**
- Produces (no mixin `tokens`):
  - `--gf-brand-1` … `--gf-brand-7`: **por ora** com valores do verde atual, escuro → claro, para não mudar o visual (a Etapa 2 troca pelos 7 do Petróleo: `#0B2B2E #11444A #165E66 #1C7A83 #4FA3A8 #A9D6D6 #EAF6F5`). Deixar esses 7 valores do Petróleo num comentário logo acima.
  - `--gf-accent` e `--gf-accent-soft` continuam com os valores atuais (a ligação com `--gf-brand-*` é da Etapa 2).
  - `--gf-chrome-bg: color-mix(in oklch, var(--gf-surface) 78%, transparent)`
  - `--gf-chrome-bg-solid: color-mix(in oklch, var(--gf-surface) 96%, transparent)`
  - `--gf-chrome-blur: blur(12px) saturate(1.2)`
  - `--gf-chrome-border: color-mix(in oklch, var(--gf-border) 60%, transparent)`
  - `--gf-topbar-height: 64px`
  - `--gf-unifilar-muted`, `--gf-unifilar-track`, `--gf-unifilar-font-ui`, `--gf-unifilar-font-data`, `--gf-unifilar-radius`: **valores literais copiados** de `--gf-text-2`, `--gf-surface-2`, `--gf-font-ui`, `--gf-font-data`, `--gf-radius-control` de hoje (não `var()`: congelados).

- [ ] **Step 1:** Acrescentar os tokens acima ao mixin `tokens`, com o comentário "Unifilar congelado — não trocar na mudança de paleta (spec §7.1)".
- [ ] **Step 2:** Nos três componentes do Unifilar, trocar cada `var(--gf-text-2)` → `var(--gf-unifilar-muted)`, `var(--gf-surface-2)` → `var(--gf-unifilar-track)`, `var(--gf-font-ui)` → `var(--gf-unifilar-font-ui)`, `var(--gf-font-data)` → `var(--gf-unifilar-font-data)`, `var(--gf-radius-control)` → `var(--gf-unifilar-radius)`. `--gf-ink-*` e `--gf-fiber-edge` ficam como estão (já são fixos).
- [ ] **Step 3:** Conferir que não sobrou token comum nos três arquivos.
  Run: `grep -n "var(--gf-" src/app/shared/diagram/unifilar-summary.ts src/app/shared/diagram/diagram-line.component.ts src/app/shared/common/fiber-dot.ts | grep -v "gf-unifilar-\|gf-ink-\|gf-fiber-edge"`
  Expected: nenhuma linha.
- [ ] **Step 4:** Rodar os specs dos três e o build.
  Run: `npx ng test --watch=false --include src/app/shared/diagram/*.spec.ts --include src/app/shared/common/*.spec.ts` e `npx ng build`
  Expected: PASS; build ok. Visual idêntico (conferir uma ficha de caixa no navegador, claro e escuro).
- [ ] **Step 5:** Listar arquivos; sugerir `refactor: chrome, brand and frozen unifilar tokens`.

---

### Task 2: Busca pura (`searchNetwork`)

**Files:**
- Create: `src/app/core/network/global-search.ts`
- Test: `src/app/core/network/global-search.spec.ts`

**Interfaces:**
- Consumes: `MapElement`, `MapCable` (`core/network/map-element`); `normalize` (`core/network/network-map-state`); `groupDefinition`, `roleDefinition`, `statusDefinition` (`core/network/network-catalog`).
- Produces:
```ts
export type SearchGroupKey = 'customer' | 'box' | 'olt' | 'cable';
export interface SearchHit {
  key: string;            // element.key ou `cable:${id}`
  target: { type: 'element'; key: string } | { type: 'cable'; id: string };
  name: string;
  hint: string;           // "CTO · Ativo", "Cliente · Ativo", "Drop · Planejado"
  icon: string;           // groupDefinition(...).icon ou roleDefinition(...).icon
  color: string;          // cor do grupo ou da função do cabo
}
export interface SearchGroup { key: SearchGroupKey; label: string; hits: readonly SearchHit[] }
export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_GROUP_LIMIT = 5;
export function searchKey(value: string): string; // normalize + remove tudo que não é letra/dígito
export function searchNetwork(
  term: string,
  elements: readonly MapElement[],
  cables: readonly MapCable[],
  limit?: number, // padrão SEARCH_GROUP_LIMIT
): SearchGroup[];
```
- Regras: grupos na ordem `customer` ("Clientes"), `box` ("Caixas": CTO, CEO, DIO), `olt` ("OLTs"), `cable` ("Cabos"); grupos vazios não aparecem; dentro do grupo, "começa com" antes de "contém", depois ordem alfabética (`localeCompare(..., 'pt-BR')`); termo com menos de `SEARCH_MIN_LENGTH` caracteres úteis (após `searchKey`) → `[]`.

- [ ] **Step 1: Escrever os testes**

```ts
describe('searchNetwork', () => {
  it('termo curto não busca', () => expect(searchNetwork('c', elements, cables)).toEqual([]));
  it('ignora acento, caixa e pontuação', () => {
    expect(names(searchNetwork('joao', elements, cables))).toContain('João Silva');
    expect(names(searchNetwork('cto 12', elements, cables))).toContain('CTO-12');
  });
  it('agrupa na ordem Clientes, Caixas, OLTs, Cabos e omite vazios', () => {
    expect(searchNetwork('12', elements, cables).map((g) => g.label))
      .toEqual(['Clientes', 'Caixas', 'Cabos']); // fixture sem OLT com "12"
  });
  it('começa-com vem antes de contém', () => {
    expect(searchNetwork('cto', elements, cables)[0].hits.map((h) => h.name)[0]).toBe('CTO-01');
  });
  it('limita por grupo', () => {
    expect(searchNetwork('cto', manyBoxes, [], 5)[0].hits.length).toBe(5);
  });
  it('monta a dica em pt-BR sem código do backend', () => {
    const hit = searchNetwork('cto-12', elements, cables)[0].hits[0];
    expect(hit.hint).toBe('CTO · Ativo');
    expect(hit.target).toEqual({ type: 'element', key: 'box:b12' });
  });
  it('cabo vira alvo de cabo', () => {
    const cable = searchNetwork('drop rua', elements, cables).find((g) => g.key === 'cable')!.hits[0];
    expect(cable.target).toEqual({ type: 'cable', id: 'c1' });
  });
});
```
(Fixtures: `MapElement`/`MapCable` literais com `details: []`; `names()` achata `hits.map(h => h.name)`.)

- [ ] **Step 2:** `npx ng test --watch=false --include src/app/core/network/global-search.spec.ts` → FAIL (módulo inexistente).
- [ ] **Step 3:** Implementar `searchKey` e `searchNetwork` conforme as Interfaces.
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** Listar arquivos; sugerir `feat: network search by name for the top bar`.

---

### Task 3: Componente `app-global-search`

**Files:**
- Create: `src/app/shared/shell/global-search.ts`, `global-search.html`, `global-search.scss`
- Test: `src/app/shared/shell/global-search.spec.ts`

**Interfaces:**
- Consumes: `searchNetwork`, `SearchHit`, `SearchGroup` (Task 2).
- Produces: `GlobalSearchComponent`, selector `app-global-search`:
  - `elements = input<readonly MapElement[]>([])`, `cables = input<readonly MapCable[]>([])`
  - `picked = output<SearchHit>()`
  - host: `'(document:keydown)': 'onDocumentKey($event)'`

- Comportamento: `mat-form-field` (appearance `outline`, **fundo opaco** `var(--gf-surface)`) com `matInput`, `aria-label="Buscar cliente, caixa ou cabo"`, placeholder "Buscar cliente, caixa ou cabo…"; `mat-autocomplete` com um `mat-optgroup` por grupo; cada opção mostra ícone colorido, nome e dica. Escolher → emite `picked` e limpa o campo. Termo com ≥ 2 caracteres e sem resultado → opção desabilitada "Nenhum cliente, caixa ou cabo com esse nome.". Tecla `/` foca o campo **só se** o alvo do evento não for `input`, `textarea`, `select` nem `[contenteditable]`; aí chama `preventDefault()`.

- [ ] **Step 1: Escrever os testes** (`describe('GlobalSearchComponent', { timeout: 20000 }, ...)`)
  - `'digitar mostra os grupos e escolher emite o item e limpa'` — digitar "cto", clicar a 1ª `mat-option`; esperar `picked` com `name === 'CTO-01'` e `input.value === ''`.
  - `'sem resultado mostra a frase'` — digitar "zzz"; overlay contém "Nenhum cliente, caixa ou cabo com esse nome.".
  - `'"/" foca a busca'` — `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/' }))`; `document.activeElement` é o input.
  - `'"/" dentro de outro campo não rouba o foco'` — criar um `<input>` no body, focar, despachar `/` nele; foco continua nele e `defaultPrevented === false`.
- [ ] **Step 2:** Rodar o spec → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar o spec → PASS.
- [ ] **Step 5:** Listar arquivos; sugerir `feat: global search box`.

---

### Task 4: Componente `app-top-bar`

**Files:**
- Create: `src/app/shared/shell/top-bar.ts`, `top-bar.html`, `top-bar.scss`
- Test: `src/app/shared/shell/top-bar.spec.ts` (traz os casos de conta de `map-toolbar.spec.ts`)

**Interfaces:**
- Produces: `TopBarComponent`, selector `app-top-bar`:
  - inputs: `tenantName = input('')`, `accountName = input('')`, `roleLabel = input('')`, `otherTenants = input<readonly { id?: string; name?: string }[]>([])`, `canEdit = input(true)`, `isAdmin = input(false)`, `isPlatformAdmin = input(false)`, `isDark = input(false)`
  - outputs: `switchTenant = output<string>()`, `signOut = output<void>()`, `toggleTheme = output<void>()`, `viewHelp = output<void>()`, `glossary = output<void>()`
  - conteúdo projetado: `<ng-content select="[topBarSearch]" />` no centro.
- Marcadores para teste: botões `data-action="ajuda" | "mais" | "tema" | "conta"`; itens `data-action="o-que-estou-vendo" | "glossario" | "sair" | "trocar"`; links do "Mais" com `data-link="modelos" | "importar" | "usuarios" | "plataforma"` e `routerLink` `/modelos`, `/importar`, `/usuarios`, `/plataforma`.
- Layout (computador): `[logo GF + "GeoFiber" + tenantName]` · busca (até 480px, centro) · `[? Ajuda] [☰ Mais] [◐] [conta]`. "Ajuda" e "Mais" são botões com texto. Itens do "Mais" com título e subtítulo (os mesmos textos do painel lateral de hoje: "Tipos de cabo, CTO e CEO", "Traga a rede de outro sistema", "Contas, senhas e acesso da equipe", "Criar e desativar provedores").
- Estilo: `position: absolute; inset: 0 0 auto 0; height: var(--gf-topbar-height); z-index: 1300;` fundo `var(--gf-chrome-bg)` + `backdrop-filter: var(--gf-chrome-blur)`; borda inferior `var(--gf-chrome-border)`; `@supports not (backdrop-filter: blur(1px))` e `@media (prefers-reduced-transparency: reduce)` → `var(--gf-chrome-bg-solid)`. Nome do provedor com reticências.
- Celular (< 900px): altura 56px (`--gf-topbar-height: 56px` no host); some o texto "GeoFiber" e o nome do provedor; "Ajuda" e o tema vão para dentro de "Mais" (itens `data-action="o-que-estou-vendo"`, `"glossario"`, `"tema"` no menu). Controlar com duas variantes no template e CSS de visibilidade — sem `BreakpointObserver`.

- [ ] **Step 1: Escrever os testes** (`{ timeout: 20000 }`)
  - Os 5 casos de conta de `map-toolbar.spec.ts` (papel e Sair; Sair emite; nome e provedor com papel; um provedor só não oferece troca; lista os outros e emite a troca), agora abrindo `[data-action="conta"]` do top bar.
  - `'Mais mostra Modelos e Importar; sem administrador não mostra Usuários nem Provedores'` — `isAdmin=false`, `isPlatformAdmin=false`: `[data-link="usuarios"]` e `[data-link="plataforma"]` ausentes; `modelos` e `importar` presentes.
  - `'administrador vê Usuários; dono da plataforma vê Provedores'`.
  - `'sem edição não oferece Importar'` — `canEdit=false`.
  - `'Ajuda emite O que estou vendo e Glossário'`.
  - `'tema emite toggleTheme e o rótulo segue isDark'` — `aria-label` "Modo escuro" / "Modo claro".
  - `'mostra o nome do provedor ao lado do logo'`.
- [ ] **Step 2:** Rodar o spec → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Rodar o spec → PASS.
- [ ] **Step 5:** Listar arquivos; sugerir `feat: translucent top bar with help, more and account`.

---

### Task 5: Página do mapa com a barra superior

**Files:**
- Modify: `src/app/features/network-map/network-map-page.ts`, `.html`, `.scss`
- Modify: `src/app/shared/map/map-toolbar.ts`, `.html`, `.spec.ts` (sai o botão de conta, o `mat-menu` e as entradas `roleLabel`, `accountName`, `tenantName`, `otherTenants`, `signOut`, `switchTenant`; sai o `describe('… — conta')`)
- Delete: `src/app/features/network-map/network-sidebar/` (4 arquivos)

**Interfaces:**
- Consumes: `TopBarComponent` (Task 4), `GlobalSearchComponent` + `SearchHit` (Tasks 2–3), `ThemeService` (`isDark`, `toggle()`), `AuthSession` (`isAdmin`, `isPlatformAdmin`, `userName`, `tenant`, `otherTenants`, `logout`), `NetworkMapState.canEdit`.
- Produces: `protected onSearchPicked(hit: SearchHit): void` na página — chama `setTool('select')` se a ferramenta ativa não for `select`; depois `focusElement`/`focusCable` (os `private` existentes) pelo `hit.target`; se o item não estiver mais na rede, `notifications.warning('Esse item não está mais no mapa.')`.

- [ ] **Step 1:** No template, trocar `<app-network-sidebar>` por `<app-top-bar>` com as entradas acima, `(viewHelp)="openViewHelp()"`, `(glossary)="openGlossary()"`, `(toggleTheme)="theme.toggle()"`, e `<app-global-search topBarSearch [elements]="…" [cables]="…" (picked)="onSearchPicked($event)" />` usando as listas do repositório (`repository.elements()`, `repository.mapCables()` expostas como `computed`).
- [ ] **Step 2:** Remover do template o bloco `.project__help` e as entradas de conta de `app-map-toolbar`; ajustar `map-toolbar` e o spec dele conforme Files.
- [ ] **Step 3:** SCSS da página: `.project` deixa de ser flex com painel; `.project__map-area` ocupa tudo. Os `top` de `.project__overlay`, `.project__banner`, `.project__create`, `.project__demo` passam a `calc(var(--gf-topbar-height) + 12px)`. Apagar a regra de `top: 60px` do celular (RI-43) e `.project__help*`. A altura da ficha/legenda na coluna direita desconta a barra.
- [ ] **Step 4:** Rodar os specs afetados e o build.
  Run: `npx ng test --watch=false --include src/app/shared/map/map-toolbar.spec.ts --include src/app/shared/shell/*.spec.ts` e `npx ng build`
  Expected: PASS; build ok; `grep -rn "network-sidebar\|NetworkSidebar" src` sem linhas.
- [ ] **Step 5: Conferir no navegador** (`npm start`), computador e celular (DevTools 390px), claro e escuro:
  - mapa ocupa a tela inteira por baixo da barra; ruas e satélite visíveis através da barra; texto da barra legível;
  - busca "cto" → escolher → mapa centraliza e abre a ficha;
  - com "Criar elemento" ativo, escolher um resultado sai da criação e abre a ficha; clicar no mapa depois **não** cria nada;
  - faixas (carregando, "Criar …", demonstração) e a ficha começam abaixo da barra; gaveta do celular (RI-40) intacta.
- [ ] **Step 6:** Listar arquivos; sugerir `feat: full-screen map under the top bar, sidebar removed`.

---

### Task 6: Fileira de ações nas fichas

**Files:**
- Modify: `src/app/features/network-map/box-sheet/box-sheet.html` (+ `.spec.ts`)
- Modify: `src/app/features/network-map/cable-sheet/cable-sheet.html` (+ `.spec.ts`)
- Modify: `src/app/features/network-map/olt-sheet/olt-sheet.html` (+ `.spec.ts`)
- Modify: `src/app/features/network-map/customer-sheet/customer-sheet.ts`, `.html` (+ `.spec.ts`)
- Modify: `src/app/features/network-map/sheet-frame.scss` (classe `.sheet__quick-actions`)
- Modify: `src/app/features/network-map/network-map-page.html` (ligar a saída nova do cliente)

**Interfaces:**
- Consumes: saídas existentes `impact`, `openSplices`, `trace` (caixa), `impact` (cabo, OLT), `openBox` (cliente).
- Produces: `CustomerSheetComponent.impactBox = output<string>()` (emite o `boxId`); na página: `(impactBox)="openImpact('boxes', $event)"`.
- Fileira `<div class="sheet__quick-actions">` entre `app-unifilar-summary` e `app-sheet-tabs`; principal `mat-flat-button`, demais `mat-stroked-button`, todos com ícone **e** texto. CSS: `display: flex; flex-wrap: wrap; gap: 8px;` — **nunca** rolagem horizontal (spec §6.4).

| Ficha | Botões (ordem) e marcadores |
|---|---|
| Caixa | "Ver clientes afetados" `data-impact` · "Ver fusões" `data-action="ver-fusoes-topo"` · "Rastrear sinal" `data-trace-box` |
| Cabo | "Ver clientes afetados" `data-impact` |
| OLT | "Ver clientes afetados" `data-impact` |
| Cliente (com `boxId` e não `CANCELLED`) | "Ver clientes afetados nesta caixa" `data-impact-box` · "Abrir a caixa" (botão existente, movido) |

- O ícone ⚠ (`data-impact`) e o de rastrear (`data-trace-box`) **saem do cabeçalho**; o cabeçalho fica com Editar, ⋮ e Fechar. "Ver fusões" dentro da aba Fusões (`data-action="ver-fusoes"`) continua.

- [ ] **Step 1: Escrever/ajustar os testes**
  - Box: `'Ver clientes afetados tem texto e emite impact'` (`[data-impact]` com `textContent` contendo "Ver clientes afetados"); `'Ver fusões no topo emite openSplices'`; `'Rastrear sinal emite trace'`; `'o cabeçalho não tem mais o ícone de impacto'` (`.sheet__header [data-impact]` nulo).
  - Cabo e OLT: `'Ver clientes afetados tem texto e emite impact'`.
  - Cliente: `'com caixa e ativo, emite impactBox com o id da caixa'`; `'cancelado não mostra Ver clientes afetados nesta caixa'`; `'sem caixa não mostra'`.
- [ ] **Step 2:** Rodar os 4 specs → FAIL.
  Run: `npx ng test --watch=false --include src/app/features/network-map/box-sheet/box-sheet.spec.ts --include src/app/features/network-map/cable-sheet/cable-sheet.spec.ts --include src/app/features/network-map/olt-sheet/olt-sheet.spec.ts --include src/app/features/network-map/customer-sheet/customer-sheet.spec.ts`
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Mesmo comando → PASS. Conferir no navegador (390px) que a fileira da caixa quebra linha e a gaveta ainda arrasta pelo topo.
- [ ] **Step 5:** Listar arquivos; sugerir `feat: labeled quick actions on sheets`.

---

### Task 7: Rótulos claros

**Files:**
- Modify: `src/app/features/trace/trace-sheet.ts`, `.html`, `.spec.ts`
- Modify: `src/app/features/network-map/customer-sheet/customer-sheet.ts`, `.spec.ts`
- Modify: `src/app/shared/map/map-legend.html` (+ spec se houver texto testado)

**Interfaces:**
- Produces: `TraceSheetComponent.backLabel = computed(() => store.canGoBack() ? 'Voltar ao passo anterior' : 'Voltar à ficha')`.

- [ ] **Step 1: Testes**
  - Trace: `'com saída aberta, o botão diz Voltar ao passo anterior'`; `'sem saída, com origem, diz Voltar à ficha'` (ajustar os casos existentes das linhas 92–106 do spec para o texto novo).
  - Cliente: `'cancelar contrato pede confirmação com Manter contrato'` — espiar `MatDialog.open` e esperar `data.cancelLabel === 'Manter contrato'`.
- [ ] **Step 2:** Rodar os dois specs → FAIL.
- [ ] **Step 3:** Implementar; na legenda, `<mat-label>` "Buscar" → **"Filtrar a lista"** e placeholder "Nome do item".
- [ ] **Step 4:** Rodar os dois specs + `src/app/shared/map/*.spec.ts` → PASS. Varredura: `grep -rn ">\s*Voltar\s*<\|'Voltar'" src/app --include=*.html --include=*.ts | grep -v spec` só pode mostrar `box-splices` ("Voltar ao mapa").
- [ ] **Step 5:** Listar arquivos; sugerir `fix: back buttons say where they go`.

---

### Task 8: Barra de situação simplificada

**Files:**
- Modify: `src/app/shared/map/map-status-bar.ts`, `.html`, `.scss`
- Test: `src/app/shared/map/map-status-bar.spec.ts` (criar se não existir)

**Interfaces:**
- Produces: `MapStatusBarComponent.showTechnical = signal(false)`; botão `data-action="detalhes-tecnicos"` com texto "Detalhes técnicos" / "Ocultar detalhes".
- Entradas atuais (`pointer`, `view`, `totalElements`, `visibleElements`, `totalCables`, `visibleCables`, `activeTool`) não mudam.
- Sempre visíveis: "Elementos N / T" e "Cabos N / T". Atrás do botão: Cursor, Centro, Zoom, Ferramenta, CRS.
- Estilo: fundo `var(--gf-chrome-bg)` + `backdrop-filter: var(--gf-chrome-blur)`, borda superior `var(--gf-chrome-border)`. Celular (< 900px): o botão some e os detalhes nunca aparecem.

- [ ] **Step 1: Testes** (`{ timeout: 20000 }`)
  - `'mostra elementos e cabos e esconde os detalhes técnicos'` — texto contém "Elementos" e "Cabos"; não contém "CRS" nem "Cursor".
  - `'Detalhes técnicos mostra cursor, centro, zoom, ferramenta e CRS; clicar de novo esconde'` — e o rótulo vira "Ocultar detalhes".
- [ ] **Step 2:** `npx ng test --watch=false --include src/app/shared/map/map-status-bar.spec.ts` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** Listar arquivos; sugerir `feat: simpler status bar with technical details on demand`.

---

### Task 9: Documentação e fechamento

**Files:**
- Modify: `docs/SPECS.md` — nova **RI-46 Interface principal** (barra superior, busca global, menu Mais, fileira de ações, rótulos, barra de situação com "Detalhes técnicos", tokens `--gf-chrome-*`/`--gf-brand-*`/`--gf-unifilar-*`); revisar RI-34 (barra de ferramentas sem conta), RI-40 (ajuda saiu do canto) e RI-43 (painel lateral saiu); §2: módulo `shared/shell`.
- Modify: `docs/GUIA.md` — "Como usar o mapa" (barra, busca, Ajuda, Mais) e nova seção "Ver clientes afetados" com o caminho do atendente (nome do cliente ou do elemento → busca → ficha → botão).
- Modify: `README.md` — telas/estrutura se citar o painel lateral.
- Modify: `CLAUDE.md` — tabela "Onde está cada coisa": linha `src/app/shared/shell/`; tirar `network-sidebar`; em "Situação", item desta entrega e a dependência do backend (spec §8).

- [ ] **Step 1:** Escrever as mudanças acima.
- [ ] **Step 2:** Suíte inteira e build.
  Run: `npx ng test --watch=false` e `npx ng build`
  Expected: todos passando, nenhum "Unhandled"; build ok. Anotar o novo total em `CLAUDE.md` ("Testes: N arquivos / M passando").
- [ ] **Step 3:** Listar todos os arquivos da entrega; sugerir `docs: main interface (RI-46)` e lembrar o dono da dependência do backend (cabos afetados no impacto; `GET /impact/olt-ports/{id}`).
