# Fusões e portas da CTO com arrastar e soltar — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a lista do diagrama de fusões por duas colunas com arrastar e soltar e acrescentar a aba
Portas da CTO: splitter conectorizado em leque e portas diretas, com clientes aguardando arrastados até
as portas e "Desfazer" em toda mudança.

**Architecture:** As regras ficam puras em `core/network/`:
- geometria e acerto do alvo;
- colunas;
- portas e clientes aguardando;
- estado do arrasto.

Os componentes em `features/box-splices/` desenham com botões e SVG e emitem intenções. A página
orquestra o `BoxSheetStore`, que ganha métodos com retorno (`done`) e sem snackbar, e o aviso com
Desfazer.

**Tech Stack:** Angular 22 (standalone, signals, zoneless, OnPush), Angular Material, Vitest (`ng test`),
Pointer Events, SVG.

**Spec:** `docs/superpowers/specs/2026-12-04-fusoes-e-portas-design.md`

## Global Constraints

- **Sem Git** (CLAUDE.md). Nenhum passo faz `add` ou `commit`. Cada tarefa termina listando os
  arquivos; o dono faz os commits.
- **TDD:** escrever o teste, ver falhar, implementar, ver passar. A suíte inteira roda no fim:
  `npx ng test --watch=false` (procurar também "Unhandled").
- **Um arquivo de teste:** `npx ng test --watch=false --include src/app/<caminho>.spec.ts`.
- **Textos de tela** em pt-BR simples. Usar "emendada" e "Emendar", nunca "fundida". Nenhum código
  do backend na tela, e sem pontas A/B.
- **Orçamento de estilo** por componente: 4 kB de aviso e 8 kB de erro. Animações e SVG globais vão
  em `src/styles.scss`, pela tag do componente.
- **Cores** pelos tokens `--gf-*` e pela curva `--gf-ease-out`. As cores das fibras vêm de
  `opticalColor()`.
- **Movimento:**
  - linha nova se desenha em 550 ms (`stroke-dashoffset` de 1 a 0, `pathLength=1`);
  - alvo sob o dedo cresce em 220 ms;
  - pulso de 1,4 s;
  - tremor de ±5 px em 360 ms;
  - painel e aviso sobem 10–12 px em ~320 ms;
  - `prefers-reduced-motion: reduce` desliga as animações.
- **Alvos de toque:** pontos de 24 px em área de 48×34 px; linhas a cada 34 px. Botões principais
  de 48 px.
- **Aviso com Desfazer:** 2,8 s.
- **Aguardando instalação:** clientes ACTIVE sem `servicePortId` cuja CTO mais próxima é esta, a
  até 500 m.
- **Escritas pessimistas:** a linha ou a porta só muda depois do sucesso.

## Review Focus

1. **Coluna com muitas linhas no celular:** o dedo fora dos pontos tem de rolar a coluna, e não
   arrastar. Pinado na Task 3: tocar sem passar de 6 px é toque.
2. **Mudanças fora desta tela:** Desfazer depois que a fusão foi apagada por outro lugar, ou que a
   porta foi ocupada por outro cliente. O erro do backend aparece no aviso e a tela recarrega.
   Pinado na Task 8.
3. **Fusão com a outra ponta fora da vista** (outro cabo ou tubo): rótulo "→ Cabo 03, Azul 4", sem
   linha solta. Pinado na Task 4.
4. **Splitter sem `connectorized`** (backend antigo): segue a regra "alguma saída com porta".
   Pinado na Task 1.
5. **Cliente sem posição ou CTO sem posição:** fica fora de "Aguardando", sem erro. Pinado na
   Task 1.

---

### Task 1: Regras das portas e dos clientes aguardando

**Files:**
- Create: `src/app/core/network/port-board.ts`
- Test: `src/app/core/network/port-board.spec.ts`
- Modify: `src/app/core/api/api-types.ts`: acrescentar
  `export type SplitterKind = SplitterResponse & { connectorized?: boolean }` e
  `export type SplitterKindRequest = SplitterRequest & { connectorized?: boolean }`, com o
  comentário "até `npm run api:types` trazer o campo do backend".

**Interfaces:**
- Produces:
  - `isConnectorized(splitter: SplitterKind): boolean`
  - `type PortState = 'free' | 'occupied' | 'reserved' | 'faulty' | 'no-signal'`
  - `interface PortSource { kind: 'splitter'; splitterId: string; output: number } | { kind: 'fiber'; fiberId: string; color?: OpticalColor; number: number } | { kind: 'none' }`
  - `interface PortCell { id: string; number: number; state: PortState; reason: string | null; source: PortSource; customer: CustomerResponse | null }`
  - `interface PortGroup { splitter: SplitterKind | null; label: string; inputFiber: FiberInfo | null; ports: PortCell[] }`.
    `splitter` é `null` para as portas diretas e as que não têm origem.
  - `ctoPortGroups(overview: BoxOverviewResponse, index: FiberIndex): PortGroup[]`: um grupo por
    splitter conectorizado, na ordem dos splitters, e depois um grupo "Portas diretas" se sobrar
    porta. Portas em ordem de `portNumber`.
  - `WAITING_RADIUS_M = 500`
  - `interface WaitingCustomer { customer: CustomerResponse; initials: string; distanceMeters: number }`
  - `waitingCustomers(customers: readonly CustomerResponse[], boxes: readonly BoxResponse[], boxId: string): WaitingCustomer[]`

- [ ] **Step 1: Escrever os testes**, em `describe('port-board')`:
  - `isConnectorized`:
    - `{connectorized: false}` dá false mesmo com saída ligada a porta;
    - sem o campo e com alguma porta de saída com `servicePortId` dá true;
    - sem o campo e sem `servicePortId` dá false.
  - `ctoPortGroups`:
    - CTO com splitter 1:8 conectorizado e 8 portas (`splitterPortId` das saídas): um grupo com
      `label` "Splitter 1:8" (`splitterShort`) e 8 portas.
    - A porta com cliente em `overview.customers` (`servicePortId`) fica `occupied` com
      `customer.name`.
    - Porta `FREE` sem `splitterPortId` nem `fiberId` fica `no-signal`, com `reason` "Sem sinal".
    - `RESERVED` fica `reserved` ("Reservada") e `FAULTY` fica `faulty` ("Com defeito").
    - Porta com `fiberId` da fibra Azul 4 entra no grupo `splitter: null`, com
      `source.kind === 'fiber'`, `color: 'BLUE'` e `number: 4`.
    - O grupo do splitter traz `inputFiber` igual à fibra da porta `INPUT` (`fiberId`), ou `null`.
  - `waitingCustomers`:
    - entra o cliente ACTIVE sem porta a 120 m da CTO `b1`, com outra CTO a 400 m;
    - fica fora: o cliente cuja CTO mais próxima é outra, o que está a 600 m, o BLOCKED, o
      CANCELLED, o que já tem `servicePortId` e o que não tem `location`;
    - ordem por distância crescente;
    - `initials` de "Maria da Silva" é "MS" e de "Ana" é "A".
- [ ] **Step 2: Rodar e ver falhar.** `npx ng test --watch=false --include src/app/core/network/port-board.spec.ts`.
  Expected: erro de import (`port-board` não existe).
- [ ] **Step 3: Implementar.**
  - Distância por `nearestBoxes()` de `customer-rules`: a primeira posição precisa ser `boxId` e
    `distanceMeters ≤ WAITING_RADIUS_M`.
  - Iniciais: primeira letra da primeira e da última palavra com mais de 2 letras, em maiúsculas.
  - O motivo de cada estado vem de `portStatusDefinition()` quando existir; "Sem sinal" é fixo.
- [ ] **Step 4: Rodar e ver passar.** Mesmo comando. Expected: todos passam.
- [ ] **Step 5: Listar arquivos alterados.**

### Task 2: Geometria das linhas e acerto do alvo

**Files:**
- Create: `src/app/core/network/splice-geometry.ts`
- Test: `src/app/core/network/splice-geometry.spec.ts`

**Interfaces:**
- Produces:
  - `ROW_PITCH = 34`, `ROW_TOP = 28`, `HIT_HALF = 17`
  - `rowY(index: number): number`, que é `ROW_TOP + index * ROW_PITCH`
  - `curve(x1: number, y1: number, x2: number, y2: number): string`: bézier `M x1 y1 C m y1, m y2, x2 y2`
    com `m = (x1+x2)/2`
  - `hitRow(y: number, count: number): number | null`: a linha cujo centro está a menos de
    `HIT_HALF` de `y`, ou `null` fora de `0..count-1`
  - `autoScrollStep(pointerY: number, viewTop: number, viewHeight: number): number`: −12 a 12 px
    por quadro nos 40 px das bordas, 0 no meio
  - `fanPaths(fromX: number, fromY: number, toX: number, ys: readonly number[]): string[]`: um
    `curve` do bloco do splitter até cada porta

- [ ] **Step 1: Escrever os testes:**
  - `rowY(0) === 28` e `rowY(3) === 130`;
  - `curve(0,0,100,50) === 'M 0 0 C 50 0, 50 50, 100 50'`;
  - `hitRow(28, 12) === 0`, `hitRow(44, 12) === 0`, `hitRow(46, 12) === 1`, `hitRow(5, 12) === null`
    e `hitRow(rowY(12), 12) === null`;
  - `autoScrollStep`: no meio dá 0, colado no topo dá −12, colado embaixo dá 12, e a 20 px do topo
    dá −6;
  - `fanPaths` devolve tantas strings quanto `ys`, e cada uma começa com `M fromX fromY`.
- [ ] **Step 2: Rodar e ver falhar.** `--include src/app/core/network/splice-geometry.spec.ts`.
  Expected: import falha.
- [ ] **Step 3: Implementar.** `autoScrollStep` é proporcional dentro da faixa de 40 px e arredonda.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Listar arquivos.**

### Task 3: Estado do arrasto

**Files:**
- Create: `src/app/shared/common/drag-tracker.ts`
- Test: `src/app/shared/common/drag-tracker.spec.ts`

**Interfaces:**
- Produces: `class DragTracker<T>` sem Angular:
  - `start(payload: T, x: number, y: number): void`
  - `move(x: number, y: number): void`
  - `end(): { kind: 'tap' | 'drop'; payload: T; x: number; y: number } | null`
  - `cancel(): void`
  - `readonly active: T | null`
  - `readonly dragging: boolean`: verdadeiro depois de passar de `DRAG_THRESHOLD = 6` px
  - `readonly x: number`, `readonly y: number`

  A página e os quadros usam junto com `setPointerCapture`.

- [ ] **Step 1: Escrever os testes:**
  - start e end sem mexer dão `tap`;
  - mexer 5 px e soltar ainda é `tap`;
  - mexer 7 px dá `dragging === true` e, ao soltar, `drop` com a última posição;
  - `cancel()` faz `end()` devolver `null`;
  - `end()` sem start devolve `null`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** Distância por `Math.hypot`; `dragging` não volta a false até `end`.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Listar arquivos.**

### Task 4: Colunas do quadro de fusões

**Files:**
- Create: `src/app/core/network/splice-columns.ts`
- Test: `src/app/core/network/splice-columns.spec.ts`

**Interfaces:**
- Consumes:
  - `boxFiberMap`, `CableView`, `FiberRow` (de `fiber-destinations`);
  - `fiberPick`, `usedEnd`, `defaultSpliceCables` (de `splice-board`);
  - `isConnectorized` (Task 1).
- Produces:
  - `type ColumnSource = { kind: 'cable'; cableId: string; tube: number } | { kind: 'splitter'; splitterId: string }`
  - `interface SourceOption { key: string; label: string; source: ColumnSource; tubes: { number: number; label: string }[] }`
  - `columnOptions(overview: BoxOverviewResponse, index: FiberIndex): SourceOption[]`. A ordem é a
    dos cabos (de `boxFiberMap`), seguida dos splitters. Splitter conectorizado entra só com a
    entrada, com o rótulo "Splitter 1:8 · entrada".
  - `type BoardEndpoint = { kind: 'fiber'; fiberId: string; end: FiberEnd } | { kind: 'splitter-port'; splitterId: string; portId: string }`
  - `interface BoardRow { key: string; label: string; number: string; color?: OpticalColor; endpoint: BoardEndpoint; state: 'free' | 'linked' | 'busy'; reason: string | null; spliceId?: string; linkedKey?: string; awayText?: string }`
    - `number` é "01".."12".
    - `linkedKey` é a `key` da outra ponta da emenda ou da ligação.
    - `awayText` é "→ Cabo 03, Azul 4" quando a outra ponta não está em nenhuma das duas colunas
      visíveis.
  - `columnRows(overview: BoxOverviewResponse, index: FiberIndex, source: ColumnSource, visible: ReadonlySet<string>): BoardRow[]`.
    `visible` são as keys das duas colunas, e a page chama duas vezes.
  - `rowKey(endpoint: BoardEndpoint): string`, que dá `f:<fiberId>` ou `s:<portId>`
  - `initialSources(overview, index): [ColumnSource | null, ColumnSource | null]`, por
    `defaultSpliceCables`, no primeiro tubo.

- [ ] **Step 1: Escrever os testes**, com o overview de exemplo dos specs de `fiber-destinations`
  (reaproveitar as funções de montagem de lá):
  - **`columnOptions`:**
    - dois cabos e um splitter não conectorizado dão 3 opções, e o splitter vem por último;
    - o splitter conectorizado tem o rótulo "… · entrada".
  - **`columnRows` de um cabo de 12 fibras:**
    - devolve 12 linhas, com `number` de "01" a "12";
    - a fibra emendada nesta caixa fica `linked`, com `spliceId` e `linkedKey` da outra fibra;
    - a fibra ligada a uma porta de atendimento fica `busy`, com o motivo "ligada a uma porta de
      atendimento";
    - a fibra `BROKEN` fica `busy`, com o motivo "rompida".
  - **`awayText`:** quando a outra fibra da emenda está noutro cabo fora de `visible`, vale
    "→ Cabo 03, Azul 4"; quando está em `visible`, fica `undefined`.
  - **`columnRows` de um splitter não conectorizado 1:4:** devolve 5 linhas ("Entrada" e as saídas
    1–4), com `endpoint.kind === 'splitter-port'`.
  - **`initialSources`:** com um cabo que chega e outro que sai, devolve os dois, no tubo 1.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
  - A ponta usada de cada fibra é `usedEnd(role, 'in')` para o cabo que chega ou passa e
    `usedEnd(role, 'out')` para o que sai. É a mesma regra de `boxFiberMap`, então use `row.end`
    de lá.
  - O estado vem do `destination.kind`:
    - `splice` dá `linked`;
    - `free` e `pass-through` dão `free`;
    - os demais dão `busy`, com o motivo de `fiberPick`.
  - O rótulo vem de `opticalColor(color).label`.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Listar arquivos.**

### Task 5: Store com retorno e sem snackbar

**Files:**
- Modify: `src/app/features/network-map/box-sheet/box-sheet-store.ts`
- Test: `src/app/features/network-map/box-sheet/box-sheet-store.spec.ts`

**Interfaces:**
- Produces, todos sem `notifications.success` e com `reload()` no sucesso:
  - `type Done<T = void> = (error: string | null, result?: T) => void`
  - `spliceFibersQuiet(choice: TrayChoice, sides: SpliceSides, done: Done<SpliceResponse>): void`:
    o mesmo fluxo de `spliceFibers`, devolvendo a emenda inteira.
  - `removeSplice(splice: SpliceResponse, done: Done): void`
  - `restoreSplice(splice: SpliceResponse, done: Done<SpliceResponse>): void`: recria com
    `trayNumber`, `positionNumber`, `attenuationDb`, as fibras e as pontas. Se a bandeja não existir
    mais, cria antes com 12 posições.
  - `setSplitterPortFiber(splitterId: string, port: SplitterPortResponse, choice: FiberChoice | null, done: Done): void`
  - `assignCustomer(customer: CustomerResponse, servicePortId: string | null, done: Done<CustomerResponse>): void`:
    usa `NetworkMapRepository.updateCustomer(id, customerRequest(customer, { servicePortId: servicePortId ?? undefined }))`.
  - `addSplitter(ratio, balanced, connectorized: boolean)`: o parâmetro muda de nome e o corpo
    envia `{ ratio, balanced, connectorized, createServicePorts: connectorized }`, tipado
    `SplitterKindRequest`.
  - Erros passam `parseApiError(error).message` para `done`. Com `saving()` verdadeiro, `done`
    recebe "Aguarde a gravação anterior.".

- [ ] **Step 1: Escrever os testes** (mocks das APIs como os testes atuais do arquivo):
  - `restoreSplice` chama `spliceApi.create` com `positionNumber` e `attenuationDb` da emenda
    original. Sem a bandeja no overview, chama `trayApi.create` antes, com capacidade 12.
  - `assignCustomer(c, 'p1')` chama `updateCustomer` com `servicePortId: 'p1'`.
    `assignCustomer(c, null)` manda um corpo sem `servicePortId`.
  - `removeSplice` com erro 409 chama `done` com a frase do erro e não chama
    `notifications.success`.
  - `addSplitter('RATIO_1_8', true, true)` envia `connectorized: true` e `createServicePorts: true`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
  - `spliceFibers` antigo e `deleteSplice` saem quando a Task 8 tirar a lista. Mantê-los até lá.
  - Trocar a chamada em `box-sheet.ts:268` para o novo nome do parâmetro.
- [ ] **Step 4: Rodar e ver passar** este spec e `box-sheet.spec.ts`.
- [ ] **Step 5: Listar arquivos.**

### Task 6: Quadro de fusões (componente)

**Files:**
- Create: `src/app/features/box-splices/splice-board.ts`, `.html`, `.scss`, `.spec.ts`

**Interfaces:**
- Consumes: `BoardRow`, `SourceOption`, `ColumnSource` (Task 4); `rowY`, `curve`, `hitRow`,
  `autoScrollStep` (Task 2); `DragTracker` (Task 3).
- Produces: `<app-splice-board>`.
  - **Inputs:**
    - `options: SourceOption[]`
    - `left: ColumnSource | null`, `right: ColumnSource | null` (model, two-way)
    - `leftRows: BoardRow[]`, `rightRows: BoardRow[]`
    - `armedKey: string | null`
    - `selectedSpliceId: string | null`
    - `shakeKey: string | null`
    - `freshSpliceId: string | null` (linha que se desenha)
    - `pendingKeys: [string, string] | null` (linha pontilhada enquanto grava)
    - `canEdit: boolean`
  - **Outputs:**
    - `rowTap: BoardRow`
    - `dropOn: { from: BoardRow; to: BoardRow }`: só quando a origem e o alvo estão em colunas
      diferentes.
    - `dragMiss: void`

  Coluna esquerda com rótulos à esquerda dos pontos e a direita espelhada. Seletores
  `mat-select`: cabo e tubo, este só com mais de um tubo. Um SVG por baixo, do tamanho do
  conteúdo, que rola junto.

- [ ] **Step 1: Escrever os testes** (`describe(..., { timeout: 20000 })`, jsdom):
  - **Desenho:**
    - 12 + 12 linhas dão 24 botões `[data-row]`, com `aria-label` "Cabo 01, Verde 1, livre",
      "…, emendada" ou "…, ocupada: rompida";
    - uma emenda com as duas pontas visíveis desenha um `path[data-splice]` com `d` igual a
      `curve(...)`;
    - uma linha com `awayText` mostra o texto e não desenha path.
  - **Toque:** `pointerdown` e `pointerup` sem mover emitem `rowTap`.
  - **Arrasto:**
    - `pointerdown` na esquerda, `pointermove` de 40 px na direção da linha 2 da direita e
      `pointerup` emitem `dropOn` com `to` igual à linha 2;
    - soltar na mesma coluna emite `dragMiss`.
    - (Fixar `getBoundingClientRect` do quadro e das colunas no teste.)
  - **Leitura:** com `canEdit=false`, `pointerdown` não começa arrasto, mas o toque emite `rowTap`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
  - **Posições:**
    - o ponto da linha `i` fica em `rowY(i)` dentro da coluna;
    - a coordenada de cada coluna para o SVG vem do `getBoundingClientRect` do quadro, medido
      no `pointerdown` e a cada mudança de tamanho (`ResizeObserver`);
    - com `x` dos pontos fixos pelo CSS (esquerda 56 px, direita `largura − 56 px`), a conta é só
      em `y`.
  - **Rolagem:** colunas num único contêiner que rola (`overflow-y: auto`). A rolagem automática
    no arrasto vai por `requestAnimationFrame` com `autoScrollStep`.
  - **Toque nos pontos:** `touch-action: none` só nos botões dos pontos.
  - **Durante o arrasto:**
    - a linha fantasma é um `path` com a classe `ants`;
    - o alvo sob o ponteiro ganha a classe `is-hover` (escala 1,35);
    - os livres da outra coluna ganham `is-seeking` (pulso) e os ocupados ficam com 35%.
  - **Classes:**
    - `is-fresh` na linha da emenda nova (desenho de 550 ms);
    - `is-dim` nas linhas não selecionadas quando há `selectedSpliceId`;
    - `is-shake` no ponto `shakeKey`.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Listar arquivos.**

### Task 7: Quadro de portas e lista de aguardando

**Files:**
- Create: `src/app/features/box-splices/port-board.ts`, `.html`, `.scss`, `.spec.ts`
- Create: `src/app/features/box-splices/waiting-list.ts`, `.spec.ts` (template inline)

**Interfaces:**
- Consumes:
  - `PortGroup`, `PortCell`, `WaitingCustomer` (Task 1);
  - `fanPaths`, `hitRow` (Task 2);
  - `DragTracker` (Task 3).
- Produces:
  - **`<app-port-board>`:**
    - inputs: `groups: PortGroup[]`, `seeking: boolean`, `hoverPortId: string | null`,
      `selectedPortId: string | null`, `shakePortId: string | null`, `freshPortId: string | null`;
    - output: `portTap: PortCell`;
    - método público `portAt(clientX: number, clientY: number): PortCell | null`, que a página usa
      para o acerto do cliente arrastado;
    - mostra "+ Splitter" (output `addSplitter`) quando nenhum grupo tem splitter;
    - mostra o aviso "Esta CTO atende direto pelas fibras do cabo." quando há o grupo de portas
      diretas e nenhum splitter.
  - **`<app-waiting-list>`:**
    - inputs: `items: WaitingCustomer[]`, `armedId: string | null`, `canEdit: boolean`;
    - outputs: `pick: { item: WaitingCustomer; event: PointerEvent }` (no `pointerdown`) e
      `tapItem: WaitingCustomer`;
    - vazio: "Nenhum cliente esperando perto desta CTO.".

- [ ] **Step 1: Escrever os testes:**
  - **Portas:**
    - grupo com splitter 1:8: 8 botões `[data-port]` "P1".."P8" e 8 `path[data-fan]`;
    - porta ocupada mostra o nome do cliente;
    - porta `no-signal` mostra "Sem sinal" e `aria-disabled="true"`;
    - grupo direto mostra a bolinha ABNT (`app-fiber-dot`) com o número;
    - sem splitter, mostra o aviso e o botão "+ Splitter";
    - `portAt` com o retângulo da P3 fixado devolve P3.
  - **Lista:**
    - 2 itens mostram as iniciais e o nome;
    - `pointerdown` emite `pick`;
    - vazia mostra a frase;
    - com `canEdit=false`, não há alça de arrastar.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
  - **Leque:**
    - vai do bloco "1:N" (à esquerda) até a borda esquerda de cada porta;
    - a linha é cheia, na cor da fibra de entrada, quando a porta está ocupada;
    - é tracejada (`stroke-dasharray: 4 5`) e cinza quando está livre.
  - **Entrada:** a linha vertical da entrada usa a cor de `inputFiber`. Sem entrada, é tracejada,
    com "Sem fibra na entrada".
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Listar arquivos.**

### Task 8: Painel de baixo, aviso com Desfazer e a página

**Files:**
- Create: `src/app/features/box-splices/board-panel.ts`, `.html`, `.scss`, `.spec.ts`
- Create: `src/app/features/box-splices/undo-toast.ts`, `.spec.ts`
- Modify: `src/app/features/box-splices/box-splices-page.ts`, `.html`, `.scss`, `.spec.ts`
- Delete: `fiber-list.*`, `fiber-drawer.*`, `splice-detail.*` (com os specs)
- Create: `src/app/shared/network/splitter-dialog.ts`, `.spec.ts` (para "+ Splitter")

**Interfaces:**
- Consumes: Tasks 1–7.
- Produces:
  - **`<app-board-panel>`:**
    - input `view` com o tipo
      `{ kind: 'hint-splices' } | { kind: 'hint-ports' } | { kind: 'armed'; title: string; text: string } | { kind: 'splice'; a: BoardRow; b: BoardRow; loss: string; place: string } | { kind: 'port'; cell: PortCell }`;
    - outputs: `cancel`, `undoSplice`, `release`, `openCustomer`, `done`;
    - input `canEdit`.
  - **`<app-undo-toast>`:**
    - inputs: `message: { id: number; text: string; kind: 'ok' | 'error'; canUndo: boolean } | null`;
    - output: `undo`;
    - some sozinho depois de `UNDO_MS = 2800`, pelo output `expired`;
    - `role="status"` e `aria-live="polite"`.
  - **`SplitterDialog`:**
    - divisões de `SPLITTER_RATIOS`, padrão 1:8;
    - fecha com `{ ratio }`;
    - a página chama `store.addSplitter(ratio, true, true)`.

**Página:**
- **Aba:**
  - `tab = 'fusoes' | 'portas'`, lida de `?aba=` e gravada com
    `router.navigate([], { queryParams: { aba }, replaceUrl: true })`;
  - na CTO, o padrão é `portas`; fora da CTO, a aba não aparece e vale `fusoes`.
- **Barra:**
  - abas segmentadas (`app-sheet-tabs` se servir, senão botões `role="tab"`);
  - a linha de progresso: "N de M fibras emendadas" (linhas `linked` das duas colunas) ou "N de M
    portas ocupadas".
- **Fusões:**
  - `rowTap`:
    - em linha `linked`, seleciona a emenda e mostra o painel `splice`, com a perda por
      `formatAttenuation` ou "Perda não informada" e o lugar "Bandeja N, posição P";
    - em linha `free`, arma ou desarma;
    - com uma linha armada e toque em linha da outra coluna, emenda;
    - em linha `busy`, mostra o aviso de erro com o motivo.
  - Para emendar (`dropOn` ou o segundo toque):
    - com as duas pontas fibras: `spliceSides` + `trayForNewSplice` + `store.spliceFibersQuiet`;
    - se uma das pontas é saída ou entrada de splitter: `store.setSplitterPortFiber`;
    - alvo `linked` ou `busy`: `shakeKey` por 400 ms e aviso "… já está emendada" ou com o motivo,
      sem gravar.
  - Sucesso: aviso "Emenda Verde 1 → Azul 4 registrada" com Desfazer (`removeSplice`) e
    `freshSpliceId`. "Desfazer fusão" no painel chama `removeSplice`, com aviso e Desfazer
    (`restoreSplice`).
- **Portas:**
  - `pick` do cliente:
    - inicia um `DragTracker` próprio da página;
    - o fantasma (iniciais e nome) segue o ponteiro;
    - os eventos `pointermove` e `pointerup` vêm do contêiner da página, com captura;
    - o acerto é por `portBoard.portAt`.
  - Soltar em porta `free`: `assignCustomer`, com aviso "Maria ligada à P3" e Desfazer
    (`assignCustomer(c, null)`).
  - Soltar em outra porta: tremor e o motivo.
  - Toque no cliente arma; o toque na porta liga.
  - Toque em porta ocupada mostra o painel `port`:
    - "Liberar porta" faz `assignCustomer(c, null)`, com Desfazer que religa;
    - "Abrir ficha do cliente" volta ao mapa com o cliente selecionado (`MapReturnService` ou
      `NetworkMapState`, como `back()`).
- **Dados:** os clientes e as caixas vêm do `NetworkMapRepository`. Se `boxes()` estiver vazio ao
  abrir, a página chama `repository.load()`.
- **Mantém:** carregar, erro, "Nenhum cabo chega aqui ainda" (só na aba Fusões), rodapé das
  bandejas, Voltar e `canEdit`.

- [ ] **Step 1: Escrever os testes:**
  - **Painel:** cada `kind` mostra os seus textos e botões, e `canEdit=false` esconde Desfazer e
    Liberar.
  - **Aviso:** some depois de 2800 ms (fake timers), e o clique em Desfazer emite `undo`.
  - **Página** (com o quadro real e o store mockado):
    - CTO abre na aba Portas e `?aba=fusoes` abre Fusões;
    - CEO não mostra abas;
    - `dropOn` entre duas fibras livres chama `spliceFibersQuiet` com os lados de `spliceSides`;
    - `dropOn` em alvo `linked` não grava e define `shakeKey`;
    - o sucesso mostra o aviso com Desfazer, e Desfazer chama `removeSplice` com a emenda devolvida;
    - **Review Focus 2:** se `removeSplice` responder com erro, o aviso mostra a frase do erro e o
      store recarrega;
    - Liberar chama `assignCustomer(c, null)`, e o Desfazer dele chama `assignCustomer(c, portId)`.
  - **Diálogo de splitter:** fecha com `{ ratio: 'RATIO_1_8' }` por padrão.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
  - Apagar `fiber-list`, `fiber-drawer` e `splice-detail`.
  - Apagar `spliceFibers` e `deleteSplice` do store se não houver outro uso (conferir com grep).
- [ ] **Step 4: Rodar e ver passar.** Rodar os specs da pasta `features/box-splices` e do store.
- [ ] **Step 5: Listar arquivos.**

### Task 9: Ficha da caixa, movimento, conferência e documentação

**Files:**
- Modify: `src/app/features/network-map/box-sheet/box-sheet.html:287` e `box-sheet.ts`:
  - o toggle vira "Conectorizado (cada saída vira uma porta)";
  - o nome do splitter ganha " · conectorizado" quando `isConnectorized`.
- Modify: `src/styles.scss`, com um bloco "Fusões e portas" sob as tags `app-splice-board`,
  `app-port-board`, `app-board-panel` e `app-undo-toast`:
  - keyframes `gf-draw` (dashoffset 1 → 0), `gf-ants` (−12), `gf-pulse` (1,4 s), `gf-shake`
    (±5 px, 360 ms) e `gf-rise` (10 px, 320 ms);
  - `prefers-reduced-motion`.
- Modify: `docs/SPECS.md`, com a RI-52 "Fusões e portas por arrastar" (resumo da spec) e as notas
  nas RI-32 e RI-33 ("substituída pela RI-52").
- Modify: `docs/GUIA.md`, seção "Fusões e portas da CTO".
- Modify: `CLAUDE.md` (situação, onde está cada coisa, decisões), `README.md` se citar a tela, e
  o design de fusões de 2026-11-20 ("etapa 2 feita").
- Test: `box-sheet.spec.ts` ("Conectorizado" envia `connectorized: true`).

- [ ] **Step 1: Escrever o teste** da ficha: o toggle "Conectorizado" ligado e "Adicionar"
  chamam `store.addSplitter(ratio, balanced, true)`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** a ficha, os estilos e as animações.
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Conferir no navegador** (playwright do scratchpad, perfil da demonstração), em
  390×844 e 1440×900:
  - arrastar uma fibra emenda, e a linha se desenha;
  - Desfazer apaga;
  - o destino ocupado treme;
  - a coluna rola com o dedo fora dos pontos;
  - na aba Portas, arrastar um cliente liga, e Liberar com Desfazer religa;
  - o tema escuro.
- [ ] **Step 6: Suíte inteira e build.** `npx ng test --watch=false` e `npx ng build`, os dois
  verdes, sem "Unhandled". Também conferir o orçamento de estilo no build.
- [ ] **Step 7: Listar os arquivos e sugerir a mensagem de commit.**
