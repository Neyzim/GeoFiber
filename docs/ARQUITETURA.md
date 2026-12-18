# GeoFiber Frontend — Arquitetura

Como o código está organizado e quais padrões ele segue. O que a interface faz está em
[`SPECS.md`](SPECS.md); o visual, em [`../DESIGN.md`](../DESIGN.md).

## 1. Stack

Angular 22 (standalone, signals, zoneless, OnPush), Angular Material, Leaflet 1.9
(CommonJS liberado no `angular.json`), Vitest via `ng test`, TypeScript 6.
Estilo em SCSS puro com os tokens `--gf-*` (sem Tailwind nem outra biblioteca de UI).

## 2. Onde está cada coisa

| Caminho | O quê |
|---|---|
| `src/app/core/api/` | Cliente HTTP por recurso (`resources/*-api.ts`), tipos gerados, tradução de erros (`error-messages.ts`). |
| `src/app/core/auth/` | `auth-session` (sessão, refresh único, renovação, `/auth/me`, trocar de provedor), `auth.interceptor`, `auth-guards` (`authGuard`, `guestGuard`, `adminGuard`, `tenantGuard`, `platformGuard`, `networkEditorGuard`, `safeReturnUrl`), `auth-api` (inclui `demoStatus`/`startDemo`), `demo-time`, `jwt` (`tid`, `pa`), `roles`. `core/services/app-reload` recarrega o app na troca. |
| `src/app/features/auth/` | Página `/entrar`. |
| `src/app/features/pon-modules/` | `/modulos-pon` (só administrador, RI-66): `pon-modules-store` (lista, exclusão com `busyId`), `pon-modules-page` (lista com valores e uso, Cadastrar/Editar/Excluir), `pon-module-dialog` (formulário; a classe preenche os valores de referência; grava e fecha com o módulo). API em `core/api/resources/pon-module-api`; textos em `core/network/pon-modules`. |
| `src/app/features/users/` | `/usuarios`: `users-store`, `users-page`; usa `core/api/resources/members-api` (`MembersApi`/`PasswordResetApi`). Diálogos de cadastro e troca de senha em `shared/users/`. |
| `src/app/features/platform/` | `/plataforma`: `platform-store`, `platform-page`, `tenant-form-dialog`; equipe `tenant-team-page` + `tenant-members-api`; `people-page`/`people-store` em `/plataforma/pessoas`. |
| `src/app/core/network/` | Regras puras e estado do mapa: `network-catalog` (grupos, funções, situações, estilo das linhas), `map-element`, `network-map-repository` (único ponto que fala com a API para o mapa), `network-map-state` (seleção, busca, filtros), `optical-catalog`, `cable-route`, `box-interior`, `olt-ports`, `customer-rules`, `glossary`, `view-summary`, `unifilar`, `occupancy`, `line-state-style`, `sheet-drag`, `map-panels`, `popup-pan`, `cable-stops`, `global-search`. |
| `src/app/features/network-map/` | Página do mapa e as fichas: `cable-sheet/`, `box-sheet/` (com `fiber-link-dialog`), `olt-sheet/`, `customer-sheet/`; `sheet-support.ts`; `sheet-frame.scss` (moldura comum: topo fixo, corpo rola, 400px / gaveta arrastável < 900px). |
| `src/app/features/reports/` | Relatórios `/relatorios` (RI-60): `reports-page` baixa as planilhas; regras em `core/reports/report-csv.ts` (CSV, filtro por área, montagem de cada planilha) e download em `core/reports/csv-download.ts`; dados de `core/api/resources/report-api.ts` (`GET /reports/occupancy`) e do `NetworkMapRepository`; área em `MapViewportService.lastArea` (gravada pelo `geo-map`). Histórico (`HistoryStore.exportEntries`) e impacto também usam `report-csv`. |
| `src/app/features/olt-links/` | Ligações da OLT `/olts/:oltId/ligacoes` (RI-59): `olt-links-page` reaproveita `splice-board` e `undo-toast` da tela de fusões; colunas em `core/network/olt-link-columns.ts` (`ColumnSource` `pon` e `BoardEndpoint` `olt-port` em `splice-columns`); grava por `OltSheetStore.setPortFiber` (sem aviso próprio; `done` com o erro). |
| `src/app/features/box-splices/` | Fusões e portas `/caixas/:boxId/fusoes`: `box-splices-page`, `splice-board` (duas colunas, SVG, arrasto), `port-board` (leque e portas), `waiting-list`, `board-panel`, `board-help`, `undo-toast`. Regras em `core/network/{splice-columns,splice-geometry,port-board,fiber-destinations,splice-plan,splice-board}.ts`; arrasto em `shared/common/drag-tracker`; "+ Splitter" em `shared/network/splitter-dialog`; volta ao mapa por `core/services/map-return.ts`. |
| `src/app/core/import/` | Importação de KMZ/KML: `network-file` (zip e encoding), `kml-reader`, `import-groups`, `import-match` (duplicados), `import-request` (pedido e ligação de pontas), `import-preview`. |
| `src/app/features/network-import/` | Tela `/importar`: `network-import-store`, `network-import-page`, `import-group-row`. |
| `src/app/features/trace/` | Rastreio: `trace-store` (consulta, sentido, "Voltar"), `trace-sheet`. Regras em `core/network/trace-view` e `trace-map`. |
| `src/app/features/history/` | `/historico` (só administrador): `history-store` (filtros, páginas, detalhe), `history-page` (lista por dia, filtros, `?item=`), `history-detail` (gaveta do detalhe, filhos recolhidos acima de 12). Regras em `core/network/audit-view` (frases, dia/hora, período) e `audit-fields` (rótulos e valores de cada campo, enum desconhecido vira "—"); API em `core/api/resources/audit-api` e tipos em `core/api/audit-types`. |
| `src/app/features/impact/` | Impacto: `impact-store`, `impact-sheet` (clientes por caixa). Regras em `core/network/impact-view`. |
| `src/app/features/shell/` | `support-shell`: layout das telas de apoio. |
| `src/app/shared/shell/` | `app-top-bar` (barra superior; `solid` nas telas de apoio), `app-global-search` e `app-page-header`. |
| `src/app/shared/map/` | `geo-map` (Leaflet; entrada `historyMarkers` desenha os itens do histórico como círculos cinza tracejados), marcadores, barra de ferramentas, `map-controls`, legenda, barra de status, faixa "Criar …" (`create-banner`). |
| `src/app/shared/network/` | Formulários de OLT, caixa e cliente (`form-support.ts` compartilhado). |
| `src/app/shared/cable/` | Formulário do cabo; na criação, `draftStops` transforma os encaixes do traçado em paradas e o formulário escolhe quais entram na lista e se monta os tubos. |
| `src/app/shared/help/` | Glossário, "?" nos termos, "O que estou vendo?". |
| `src/app/shared/demo/` | `app-demo-banner`: faixa da demonstração (tempo em `core/auth/demo-time`). |
| `src/app/shared/common/` | `app-fiber-dot` (bolinha ABNT), `app-occupancy-badge` ("3/12"), `app-sheet-tabs`, `appSheetDrag`. |
| `src/app/shared/diagram/` | `app-unifilar-summary` (linha do topo da ficha), `app-diagram-line` (uma emenda). |
| `src/theme/_tokens.scss` | Tokens `--gf-*` (cores `light-dark()`, raios, sombra, fontes) e ponte para `--mat-sys-*`. Nunca `prefers-color-scheme` em estilo. |
| `src/styles.scss` | Estilos globais, incluindo as animações aplicadas pela tag dos componentes. |
| `src/testing/` | Utilitários usados só pelos testes. |

## 3. Padrões do código

- Escritas de criar/editar/excluir são **pessimistas** (atualizam a tela após sucesso); arrastar no
  mapa é **otimista** com rollback.
- `MapElement.key` = `olt:id`, `box:id` ou `customer:id`. Grupos visuais: `olt`, `CTO`, `CEO`, `DIO`,
  `customer`.
- Fichas: um store por ficha (`CableSheetStore`, `BoxSheetStore`, `OltSheetStore`) provido pela
  página; `open(id)` / `close()` seguem a seleção; respostas de um item que já foi fechado são
  ignoradas; escritas recarregam a ficha. Só uma ficha aparece por vez.
- Diálogos de formulário salvam sozinhos e fecham com o resultado; enquanto salvam, não fecham
  (`disableClose`). Exclusões sempre pedem confirmação.
- Selects nativos (`<select>`) onde o teste direto importa (Importação, colunas das fusões).
- Login obrigatório: o interceptor põe Bearer e `withCredentials` em toda chamada à API; `canEdit` vem
  do papel (`canEditNetwork`). Token só em memória, nunca em storage.

## 4. Regras do backend que o front respeita

- Porta 1 do splitter é a entrada; saídas = portas 2..N+1 (na tela, saídas 1..N). Splitter em CTO
  cria portas de atendimento automaticamente. Só CTO tem portas de atendimento.
- Pontas padrão: porta PON A; splitter entrada B / saídas A; porta de atendimento B; fusão entrada
  B / saída A; conector exige as duas pontas.
- `PUT` de porta do splitter substitui a atenuação → reenviar a atual. Sem `fiberId` = desliga.
- Fibra só vira rompida/reservada se estiver livre; "ocupada" é automático.
- Estrutura do cabo (`POST /cables/{id}/structure`): soma das capacidades dos tubos ≤ fibras do cabo.
- Cliente cancelado não envia `servicePortId` (o backend libera a porta). Porta do cliente precisa
  estar livre e ter origem de sinal. Código de contrato é único por provedor.
- OLT: placa + porta é única por OLT.
- Histórico (`GET /audit`, RN-44): só `ADMIN` (o front esconde o item do menu e a rota usa `adminGuard`); o
  filtro `to` é exclusivo e em UTC (o dia final vira o início do dia seguinte); páginas são juntadas sem repetir
  `id`; enum que o front não conhece aparece como "—", nunca como código.
- Excluir cabo apaga tubos, fibras livres e pontas; fibra ligada ou reservada impede (409).

## 5. Camada de API e módulos

### Sessão e acesso (`core/auth`, `features/auth`)

| Arquivo | Responsabilidade |
|---|---|
| `core/auth/auth-api.ts` | `POST /auth/login`, `/auth/refresh`, `/auth/logout` (refresh e logout sem corpo), `GET /auth/me`, `POST /auth/switch-tenant`, `GET /demo` (`demoStatus()`) e `POST /demo/sessions` (`startDemo()`, sem corpo; resposta igual à do login). |
| `core/auth/demo-time.ts` | `demoRemainingText(expiresAt, now)`: "os dados somem em N h" (horas inteiras para cima; "menos de 1 h"). |
| `core/auth/auth-session.ts` | Sessão: `status` (`checking`/`offline`/`signedIn`/`signedOut`), token só em memória, papel lido do JWT, `start()` (refresh ao abrir, uma vez), `login`, `refresh()` único em andamento, renovação em `expiresIn − 60` s (mín. 10 s; sem conexão, de novo em 30 s), `logout()` (limpa mesmo com erro), `expire()` (login com `?expirou=1&voltar=`; em demonstração, `/entrar?demo=fim`), `startDemo()` (abre a demonstração, guarda o token e recarrega em `/`; erro já interpretado como `ApiError`) e `isDemo`. |
| `core/auth/auth.interceptor.ts` | Só na API: `withCredentials` sempre; Bearer em tudo, menos `/auth/login`, `/auth/refresh` e `/auth/logout` (`/auth/me` e `/auth/switch-tenant` precisam dele); 401 → espera o refresh da sessão e repete uma vez; repetição com 401 → `expire()`; refresh sem conexão → o erro de conexão segue para quem chamou. |
| `core/auth/auth-guards.ts` | `authGuard` (todas as telas da rede), `guestGuard` (`/entrar`), `adminGuard` (`/usuarios`; quem não é administrador vai ao mapa; vem depois do `authGuard`) e `safeReturnUrl` (só caminho interno). |
| `core/auth/jwt.ts`, `roles.ts` | `readTokenClaims` (id e papel, nunca lança) e `roleText` ("Administrador", "Técnico"). |
| `core/api/resources/user-api.ts` | `GET /users` (lista por nome), `POST /users` (cadastro), `PATCH /users/{id}/active` (`{active}`) e `PUT /users/{id}/password` (`{password}`), só administrador. |
| `features/auth/sign-in-page.ts` | Página `/entrar`: e-mail e senha, aviso de sessão expirada, erros em português, aviso de conexão com "Tentar novamente". |
| `shared/users/user-form-dialog.ts` | Diálogo "Cadastrar usuário": nome, e-mail, senha (≥ 8), papel; 409 no campo e-mail, 400 de senha no campo senha. |
| `shared/shell/change-password-dialog.ts` | "Trocar minha senha" (RI-61), aberto pelo menu da conta da `top-bar` (saída `changePassword`, tratada no mapa e no `SupportShell`): atual, nova (≥ 8) e repetição; chama `AuthSession.changePassword` (`PUT /auth/password`), que aceita o token novo sem recarregar; "A senha atual não confere." vai para o campo da atual. |
| `shared/users/password-dialog.ts` | Diálogo "Trocar senha de <nome>": senha nova (≥ 8, mostrar/ocultar); 400 no campo; sucesso "Senha de <nome> trocada. Passe a nova senha para ela." Na própria conta avisa antes, mostra "Sua senha foi trocada. Entre de novo com a senha nova." e sai (o backend encerra as sessões). |
| `features/users/users-store.ts` | Lista da página: `load()`, `setActive(user, active)` (uma troca por vez em `busyId`; sucesso avisa "Conta de <nome> desativada/reativada." e recarrega; erro só avisa). |
| `features/users/users-page.ts` | Página `/usuarios`: lista (nome, e-mail, papel · situação), "(você)" na própria linha, Trocar senha, Desativar (com confirmação) / Reativar, Cadastrar. |
| `shared/shell/top-bar` | `app-top-bar`: barra superior translúcida sobre o mapa (RI-46) — marca e provedor, busca projetada (`topBarSearch`), Ajuda, Mais (Modelos, Importar com `canEdit`, Usuários para administrador, Provedores para o dono da plataforma), tema e Conta (nome, provedor · papel, trocar de provedor, Sair). |
| `shared/shell/global-search` | `app-global-search`: busca por nome com `mat-autocomplete`, grupos Clientes/Caixas/OLTs/Cabos, "/" foca (menos dentro de outro campo), emite `picked: SearchHit`. |
| `core/network/global-search.ts` | `searchNetwork(term, elements, cables, limit = 5)` e `searchKey` (sem acento, caixa e pontuação: "cto 12" acha "CTO-12"); mínimo de 2 caracteres. |

| Arquivo | Responsabilidade |
|---|---|
| `environments/environment.ts` | `apiBaseUrl` (padrão `http://localhost:8080/api/v1`). |
| `core/api/api-config.ts` | Token `API_BASE_URL` e `apiUrl(base, ...segmentos)`, que codifica cada segmento. |
| `core/api/accept-language.interceptor.ts` | Envia `Accept-Language: pt-BR` nas chamadas à API. |
| `core/api/generated/schema.d.ts` | Tipos gerados do OpenAPI (`npm run api:types`). |
| `core/api/api-types.ts` | Aliases dos schemas e dos enums do backend. |
| `core/api/coordinates.ts` | Conversão `{longitude, latitude}` ↔ `{lat, lng}`. |
| `core/api/api-error.ts` / `error-messages.ts` | ProblemDetail → `ApiError` com mensagem em português. |
| `core/api/form-errors.ts` | Aplica os erros por campo do backend num `FormGroup`. |
| `core/api/resources/*.ts` | Um serviço Angular por recurso (tabela abaixo). |

### Serviços e endpoints

Todos os caminhos são relativos a `/api/v1`.

| Serviço | Endpoints |
|---|---|
| `OltApi` | `GET/POST /olts`, `GET/PUT/DELETE /olts/{id}`, `GET /olts/{oltId}/cables`, `GET/POST /olts/{oltId}/ports`, `PUT/DELETE /olts/{oltId}/ports/{portId}` |
| `BoxApi` | `GET/POST /boxes`, `GET/PUT/DELETE /boxes/{id}`, `GET /boxes/{boxId}/cables`, `GET /boxes/{boxId}/overview` |
| `CableApi` | `GET/POST /cables`, `GET/PUT/DELETE /cables/{id}`, `GET/POST /cables/{cableId}/tubes`, `PUT/DELETE /cables/{cableId}/tubes/{tubeId}`, `GET/PUT /cables/{cableId}/attachments`, `POST /cables/{cableId}/structure`, `GET /cables/{cableId}/fibers` |
| `FiberApi` | `GET/POST /tubes/{tubeId}/fibers`, `PUT/DELETE /tubes/{tubeId}/fibers/{fiberId}`, `PUT /tubes/{tubeId}/fibers/{fiberId}/status` |
| `TrayApi` | `GET/POST /boxes/{boxId}/trays`, `PUT/DELETE /boxes/{boxId}/trays/{trayId}` |
| `SpliceApi` | `GET/POST /boxes/{boxId}/splices`, `DELETE /boxes/{boxId}/splices/{spliceId}` |
| `ImportApi` | `POST /imports/network` (importação de KMZ/KML: lista pronta, gravada numa transação) |
| `TraceApi` | `GET /trace/{kind}/{id}?direction=` (rastreio da fibra: só leitura, o backend calcula o caminho) |
| `ImpactApi` | `GET /impact/{cables|boxes|olts|olt-ports}/{id}` (impacto de manutenção: clientes, caixas e OLTs que ficam sem sinal; só leitura) |
| `SplitterApi` | `GET/POST /boxes/{boxId}/splitters`, `PUT/DELETE /boxes/{boxId}/splitters/{splitterId}`, `PUT /splitters/{splitterId}/ports/{portId}` |
| `ServicePortApi` | `GET/POST /boxes/{boxId}/service-ports`, `PUT/DELETE /boxes/{boxId}/service-ports/{portId}` |
| `ConnectionApi` | `GET/POST /boxes/{boxId}/connections`, `DELETE /boxes/{boxId}/connections/{connectionId}` |
| `AuditApi` | `GET /audit` (filtros, paginação), `GET /audit/{id}` (histórico de alterações; só leitura, só administrador) |
| `CustomerApi` | `GET/POST /customers`, `GET/PUT/DELETE /customers/{id}`, `GET /customers/{id}/history` |

### Camada do mapa (`core/network`)

| Arquivo | Responsabilidade |
|---|---|
| `network-catalog.ts` | Catálogo visual: grupos de elemento (OLT, CTO, CEO, DIO, cliente), funções de cabo, situações, cores e `cableLineStyle(função, situação)`. |
| `map-element.ts` | Converte as respostas da API em `MapElement` (marcador) e `MapCable` (linha); itens sem localização ou com menos de 2 pontos ficam fora do mapa. |
| `network-map-repository.ts` | Único ponto em que o mapa fala com a API: carrega as 4 listas e aplica as escritas. `createCable(body, { stops, tubes })` cria o cabo, grava a lista (início, passagens, fim; só com duas paradas ou mais) e monta os tubos; devolve `attachmentsSaved` e `structureSaved` (`true`, `false` ou `null` = não tentou), sem desfazer o cabo quando uma parte falha. |
| `network-map-state.ts` | Estado da tela: `canEdit`, seleção, busca, filtro de situação, grupos ocultos e as listas filtradas/visíveis. |
| `legend-sections.ts` | Monta a árvore da legenda ("Elementos" por tipo, "Cabos" por função). |
| `line-state-style.ts` | Forma da linha por estado (`active`, `planned`, `reserved`, `disabled`, `broken`): `lineStateOf` (situação de infra/cliente), `fiberLineState` e `lineStyleByState` (`stroke-dasharray`). |
| `unifilar.ts` | Lados da linha do topo das fichas: `boxSides`, `cableSides`, `oltSides`, `customerSides`; `splitVisible` mostra até 3 de cada lado e o "+N". |
| `occupancy.ts` | Contas de ocupação: portas de atendimento, saídas de splitter, portas PON e fibras do tubo. |
| `splice-board.ts` | Regras da emenda: `usedEnd` (ponta pelo papel do cabo), `fiberPick` (livre ou o motivo), `attachmentText`, `defaultSpliceCables`, `describeTraySummary`. |
| `element-icons.ts` | Silhueta de cada tipo (RI-67): um `path` 24×24 por `ElementGroup` (`evenodd`), usado pelo marcador (`pin-marker`) e por `app-element-icon` (`shared/map/element-icon.ts`: Legenda, escolha de tipo e "O que estou vendo?"). |
| `map-groups.ts` | O que aparece em cada zoom (RI-68): `groupElements` (quem representa quem; depende só do zoom), `shownElements` (o que desenhar na área da tela), `leaderPositions` (para onde cada item desliza), `contextBoxId` e `customerKeysOfBox` (de qual caixa mostrar os clientes). O `geo-map` chama a cada `moveend` (`refreshMarkers`) e só troca o ícone do que mudou. |
| `map-panels.ts` | Painéis do mapa: `initialLegendOpen`, `mapInsets` e `escapeTarget` (o que o Esc fecha, uma coisa por vez). |
| `splitter-shares.ts` | Splitter desbalanceado (RI-65): `SHARE_PRESETS` do 1:2, `shareSummary` ("10/90" ou "desbalanceado", usado por `splitterShort` e `splitterLabel`), `outputShareText` ("10%"), `missingShares`, `validateShares` (mesma tolerância do backend), `equalShares` (partes iguais), `splitRest` (divide o resto entre as saídas não mudadas) e `lossText` (gravada ou "(padrão)", que vem pronto do backend). |
| `fiber-destinations.ts` | Diagrama de fusões: `boxFiberMap` (cabos na ordem chega → passa → sai, tubos com ocupação, cada fibra com o destino em frase: "→ CABO · Verde 1", "→ Splitter 1:8", "→ porta 3 · Maria", "livre"…) e `boxSplitters` (entrada e saídas). `fiberRoleAt`: papel da fibra na caixa — pedaço de fibra cortada ali (sangria, RI-62) chega (`endBoxId`) ou sai (`startBoxId`); senão, o do cabo. `splice-columns` marca `passThrough` (pode cortar) e `cut` ("· chega" / "· segue"). `splitterPortName`: "Splitter 1:2 · saída 1"; splitter ligado em splitter (RI-63) vem em `linkedPortId` nas duas portas: a saída fica "→ Splitter 1:8" e a entrada "← Splitter 1:2 · saída 1". |
| `splice-plan.ts` | `trayForNewSplice` (primeira bandeja com espaço, senão criar a próxima com 12 posições, ou caixa cheia pelo `trayCapacity`), `spliceSides` (quem é entrada: chega antes de passa antes de sai; pontas explícitas) e `trayChoiceText`. |

Os formulários ficam em `shared/network/` (OLT e caixa) e `shared/cable/` (cabo); cada um salva
pelo repositório e só fecha depois da resposta do servidor. O início e o fim do cabo selecionado
são descritos por `features/network-map/cable-ends.ts`.

| Função do cabo | Cor | Espessura |
|---|---|---|
| Backbone | azul-escuro `#3949ab` | 6 |
| Alimentação | vermelho `#e53935` | 5 |
| Distribuição | verde-azulado `#00897b` | 4 |
| Drop | amarelo `#f9a825` | 3 |
| Interconexão | marrom `#6d4c41` | 4 |

| Situação | Linha |
|---|---|
| Planejado | tracejada (`10 8`) |
| Instalado / Ativo | contínua |
| Danificado | vermelha `#d23c3c`, pontilhada (`4 6`) |
| Desativado | cinza `#8a96a3`, opacidade 0,5 |

As linhas do mapa são desenhadas em canvas e não leem variáveis CSS, por isso usam hex fixo. As
linhas das fichas (topo e diagramas) usam a forma de `line-state-style.ts` (RI-29).

### Visual e peças comuns (Esquema Unifilar)

| Arquivo | Responsabilidade |
|---|---|
| `src/theme/_tokens.scss` | Fonte única dos tokens `--gf-*` (cores com `light-dark()`, situação, tinta das fibras, raios, sombra, fontes, toque 44px) e ponte para os `--mat-sys-*` do Material. |
| `shared/common/fiber-dot.ts` | `app-fiber-dot`: bolinha ABNT com borda, número com tinta legível, `aria-label` e `title` ("Fibra 3 · Branco"). |
| `shared/common/occupancy-badge.component.ts` | `app-occupancy-badge`: "ocupado/total unidade" em `.gf-data`; não aparece com total 0. |
| `shared/common/sheet-tabs.ts` | `app-sheet-tabs`: abas das fichas com sublinhado de 2px. |
| `shared/diagram/unifilar-summary.ts` | `app-unifilar-summary`: linha "chega → elemento → sai" do topo da ficha, com a forma pela situação. |
| `shared/diagram/diagram-line.component.ts` | `app-diagram-line`: uma linha por fusão/conector (entrada ─ posição/atenuação ─ saída) com `aria-label` da frase completa. |
| `features/network-map/sheet-frame.scss` | Moldura comum das fichas: topo fixo, corpo rolável, 400px no computador, gaveta arrastável no celular (< 900px; altura `--gf-sheet-height`, 35dvh ao abrir). |
| `core/network/sheet-drag.ts` | Gaveta do celular: `SHEET_OPEN` 0,35, `SHEET_MAX` 0,9, `SHEET_DISMISS` 0,2; `dragHeight` e `dragEnd` (RI-40). |
| `shared/common/sheet-drag.directive.ts` | `appSheetDrag`: alça `[data-sheet-grip]` muda a altura da ficha no celular; soltar abaixo de 20% emite `sheetDismiss` (a ficha fecha). |
| `shared/map/create-banner.ts` | `app-create-banner`: faixa "Criar CTO" no topo do mapa depois de escolher o tipo; tocar reabre a escolha, X encerra a criação; com `canFinish` (traçado do cabo) mostra "Concluir". |
| `core/services/map-viewport.ts` | `focus(point, zoom, bottomInset)` e `focusAll(points, maxZoom, bottomInset)`: no celular o centro desce metade da gaveta para o item ficar à vista. |
| `shared/map/map-focus.ts` | Foco no mapa: classe `gf-map--focus`, `pathOpacity` (cabos não selecionados a 0,35) e `frontOrder` (destaques na ordem da lista e o selecionado por cima). |
| `core/services/map-preferences.ts` | Camada base salva; uma chave que não existe mais (CARTO "Claro"/"Escuro") volta para ruas. |

### Ficha do cabo (`features/network-map/cable-sheet`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/optical-catalog.ts` | Cores ABNT (ordem, nome, amostra), situações de fibra e porta, rótulos de ligação, `planStructure` e `structurePreview`. |
| `core/network/cable-route.ts` | Lista de elementos ↔ itens editáveis: papéis pela posição, validação e a frase "Este cabo sai de…". |
| `cable-sheet-store.ts` | Estado da ficha aberta (provido pela página): lista, rascunho, modo "escolher no mapa", tubos e fibras. |
| `cable-sheet.ts` | Painel à direita do mapa. |

### Ficha da caixa (`features/network-map/box-sheet`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/box-interior.ts` | Nome da fibra para leigos, fibras com ponta livre, pontas padrão, splitters (razões, saídas a partir de 1), origem do sinal da porta e o resumo da caixa. |
| `box-sheet-store.ts` | Estado da caixa aberta (ficha e tela de fusões): `GET /boxes/{id}/overview` + fibras de cada cabo; escritas de bandeja, fusão, conector, splitter e porta (sempre recarrega, sem apagar a tela). Escritas do diagrama sem snackbar, com `done(erro, resultado)`: `spliceFibersQuiet` (cria a bandeja quando preciso e a fusão sem posição; devolve a emenda), `removeSplice`, `restoreSplice` (mesma bandeja, posição e perda; recria a bandeja de 12 se sumiu), `setSplitterPortFiber`, `assignCustomer` (`PUT /customers/{id}` pelo `NetworkMapRepository`). `addSplitter(ratio, balanced, connectorized, outputShares?)`, `setSplitterShares` (`PUT` do splitter com `outputShares`, mantendo o tipo) e `setSplitterPortLoss` (`PUT` da porta com a perda, mantendo a fibra; RI-65). |
| `fiber-link-dialog.ts` | Diálogo único para escolher fibras (conector, splitter, porta); pontas A/B no modo avançado. |
| `box-sheet.ts` | Painel à direita do mapa; seções conforme o tipo (CTO: splitters e portas; CEO/DIO: fusões, conectores e splitters). Fusões: só o resumo e "Ver fusões" (também no Resumo). |

### Diagrama de fusões (`features/box-splices`)

| Arquivo | Responsabilidade |
|---|---|
| `box-splices-page.ts` | Página da rota `caixas/:boxId/fusoes` (provê o `BoxSheetStore`), RI-52: abas Fusões \| Portas (só CTO; padrão Portas; `?aba=`), progresso ("N de M fibras emendadas" / "N de M portas ocupadas"), toque e arrasto viram emenda (`spliceSides` + `trayForNewSplice` + `spliceFibersQuiet`) ou ligação de splitter (`setSplitterPortFiber`), cliente arrastado até a porta (`DragTracker` próprio, acerto por `portAt`), aviso com Desfazer, tremor no destino ocupado, rodapé das bandejas ("+ Bandeja" por `newTray`, troca de posições por `traySizes` e `BoxSheetStore.addTray`/`updateTray`; fora do quadro, aparece também com a caixa sem cabos ou sem fibras, RI-64), caixa sem cabos ou com cabos sem fibras e erro. Trocar de caixa volta às colunas padrão. Por link direto na CTO, pede `NetworkMapRepository.load()`. |
| `splice-board.ts` | Quadro de fusões: seletores nativos de cabo/splitter e tubo, duas colunas com pontos ABNT (24px em alvo 48×34, linhas a cada 34px, `touch-action: none` só nos pontos), SVG com as curvas das ligações visíveis, linha fantasma (`ants`), alvo `is-hover`, livres `is-seeking`, ocupados `is-blocked`, `is-fresh`/`is-dim`/`is-shake`; rolagem automática perto das bordas. Emite `rowTap`, `dropOn` e `dragMiss`. |
| `port-board.ts` | Portas da CTO: leque do splitter conectorizado (cheio na cor da entrada quando ocupada, tracejado quando livre), portas diretas com a bolinha da fibra, aviso e "+ Splitter" sem splitter; `portAt(x, y)`. |
| `waiting-list.ts` | "Aguardando instalação": iniciais, nome, endereço e alça; `pick` no `pointerdown`, `tapItem` no toque. |
| `board-help.ts` | "?" no canto superior direito: a dica de uso (e a legenda 1–12 na aba Fusões) abre com o mouse por cima ou o foco pelo teclado; no toque, abre e fecha. |
| `board-panel.ts` | Painel de baixo (celular) / coluna de 360px (computador), só com algo escolhido: escolhido com Cancelar, emenda (fibras, perda, lugar, Desfazer fusão, Rastrear sinal, Concluir), ligação entre splitters (`feed`: Desfazer ligação, Concluir), porta (cliente, Liberar, Abrir ficha). |
| `undo-toast.ts` | Aviso com Desfazer por 2,8s (`UNDO_MS`), `role="status"` e `aria-live="polite"`. |
| `shared/network/splitter-dialog.ts` | "+ Splitter": a divisão (padrão 1:8), balanceado ou desbalanceado (com `splitter-shares-field`, RI-65) e para onde vão as saídas. |
| `shared/network/splitter-shares-field.ts` | Porcentagem de cada saída do desbalanceado (RI-65): no 1:2, lista `SHARE_PRESETS` ou "Outra"; nas outras divisões, um campo por saída, já em partes iguais, e "Dividir o resto igualmente"; com `toCustomers`, o aviso que sugere 1:2 + balanceado; mostra o erro de `validateShares`. Trocar a divisão recomeça (1:2 em 10/90). |
| `shared/network/splitter-loss-dialogs.ts` | Ficha da caixa (RI-65): `SharesDialogComponent` ("Proporção das saídas" / "Informar proporção") e `PortLossDialogComponent` ("Perda da saída", o padrão como dica; em branco, `null`). |
| `core/network/splice-columns.ts` | Opções das colunas (cabos chega → passa → sai, depois splitters; conectorizado só com a entrada), linhas (`BoardRow`: livre, ligada com `linkedKey`/`spliceId` (porta de splitter ligada a outro splitter: `linkedKey` `s:`), ocupada com o motivo de `fiberPick`; `awayText` quando a outra ponta não está visível), colunas iniciais. |
| `core/network/splice-geometry.ts` | `rowY`, `curve`, `hitRow`, `autoScrollStep`, `fanPaths`. |
| `core/network/port-board.ts` | `isConnectorized` (`connectorized` do backend; se faltar: alguma saída com porta), `ctoPortGroups` (`inputFeed` quando a entrada vem de outro splitter), `waitingCustomers` (ACTIVE, sem porta, CTO mais próxima é esta, até 500m). |
| `shared/common/drag-tracker.ts` | Toque × arrasto (6px), sem Angular. |
| `core/services/map-return.ts` | Recado em memória para o mapa: selecionar (e centralizar) a caixa ou o cabo quando a rede carregar. |

### Importação de rede (`core/import`, `features/network-import`)

| Arquivo | Responsabilidade |
|---|---|
| `core/import/network-file.ts` | Abre o KMZ (zip: `doc.kml` ou o primeiro `.kml`; imagens guardadas por caminho) ou o KML; decodifica pelo `encoding` do XML. |
| `core/import/kml-reader.ts` | Lê pontos e linhas com pasta, nome, descrição em texto e estilo (cores `aabbggrr` viram `#rrggbb`); casa tags pelo nome local; pula geometria ruim e avisa. |
| `core/import/import-groups.ts` | Agrupa (pontos: pasta + ícone; linhas: pasta + cor + espessura) e sugere o tipo pela pasta ou pela maioria dos nomes. |
| `core/import/import-match.ts` | Reconhece o que já existe (regra em RI-35). |
| `core/import/import-request.ts` | Monta o corpo do `POST`, o resumo da tela e liga as pontas dos cabos à caixa/OLT mais próxima (15 m). |
| `core/import/import-preview.ts` | Prévia no mapa: itens novos e movidos escolhidos. |
| `core/network/geo-distance.ts` | Distância em metros (haversine), usada por clientes e pela importação. |
| `core/api/import-types.ts` | Apelidos dos tipos gerados de `POST /imports/network` (`npm run api:types`). |
| `features/network-import/network-import-store.ts` | Estado da tela, provido pela página: arquivo, grupos, escolhas, resumo e envio. Só recarrega a rede depois de 409. |
| `features/network-import/network-import-page.ts` | Página `/importar`: soltar ou escolher o arquivo, grupos, situação, ligação das pontas, prévia, importar e resultado. |
| `features/network-import/import-group-row.ts` | Uma linha de grupo: tipo, fibras (cabos), abrir para ver e trocar item a item (200 por vez), "Atualizar posição". |

### Rastreio da fibra (`features/trace`, `core/network/trace-view.ts`, `trace-map.ts`)

| Arquivo | Responsabilidade |
|---|---|
| `core/api/trace-types.ts` | Apelidos dos tipos gerados do rastreio (`npm run api:types`). |
| `core/api/resources/trace-api.ts` | `TraceApi.trace(kind, id, direction)`. |
| `core/network/trace-view.ts` | Frases pt-BR (quebras, títulos, saídas do splitter, tipo de passo, fibra), `traceTrunk` (passos antes do primeiro ramo), `trunkBreaks` (quebras do tronco) e leitura de `?trace=KIND:ID`. |
| `core/network/trace-map.ts` | `tracePaths` (traçado de todos os trechos de cabo da árvore; o backend já manda só o pedaço percorrido) e `traceMarkers` (marcadores vermelhos). |
| `features/trace/trace-store.ts` | Consulta atual, sentido, saída aberta e "Voltar". Provido pela página do mapa. |
| `features/trace/trace-sheet.ts` | Ficha: tronco do caminho, quebras, saídas do primeiro splitter (em qualquer ponto de partida, descendo) e clientes. |

Entradas: "Rastrear" no cabeçalho da caixa e em cada splitter, em cada fibra da ficha do cabo e em cada
emenda da tela de fusões (que volta ao mapa com `?trace=SPLICE:<id>`).

### Impacto de manutenção (`features/impact`, `core/network/impact-view.ts`)

| Arquivo | Responsabilidade |
|---|---|
| `core/api/impact-types.ts` | Apelidos dos tipos gerados do impacto (`npm run api:types`). |
| `core/api/resources/impact-api.ts` | `ImpactApi.impact(kind, id)`, com `kind` = `cables`, `boxes`, `olts` ou `olt-ports`. |
| `core/network/impact-view.ts` | Frases de resumo e de totais, aviso de corte, marcadores (caixa, cliente, OLT), traçado do cabo alvo, traçados dos cabos afetados (`impactCablePaths`; `impactOverlayPaths` junta cabos e alvo, alvo por último) e pontos para enquadrar (`impactFocusPoints`: o próprio item, os cabos e os afetados). |
| `features/impact/impact-store.ts` | Consulta atual; uma consulta nova cancela a anterior. Provido pela página do mapa. |
| `features/impact/impact-sheet.ts` | Ficha: nome do alvo (`target.label`), resumo, totais, aviso de corte e lista de clientes por caixa. Clicar numa caixa enquadra no mapa. |

Entradas: "Ver clientes afetados" na fileira de ações da ficha do cabo, da caixa e da OLT; na ficha do cliente,
"Ver clientes afetados nesta caixa"; na aba Portas PON da OLT, o ícone de pessoas de cada porta com fibra
(`impactPort` → `openImpact('olt-ports', id)`, RI-54).
O mapa destaca o traçado do cabo alvo (roxo) e mostra caixas (amarelo), clientes (verde-azulado) e
OLTs (azul-índigo) afetados como marcadores. Resto do mapa esmaece, com o mesmo foco do rastreio.

### Histórico no mapa (`features/network-map`)

`network-map-page` lê `?historico=<id>` (`GET /audit/{id}`), monta os itens com posição em `historyMarkers` (pontos) e
no traçado do cabo (`audit-view`), esmaece o mapa como o rastreio (`traceFocus`) e mostra `history-banner` (texto
"Onde ficava X · exclusão em dd/MM HH:mm"; item movido (`UPDATE` com `geometryBefore`) desenha a posição de antes e diz "Onde ficava X antes da alteração em …"; criação e as outras alterações dizem "Posição de X …"; `historyOpenOutcome` decide mostrar ou avisar "sem posição"; só o Administrador busca; X fecha e limpa o parâmetro). A faixa some enquanto a faixa "Criar …"
está aberta. O overlay continua quando uma ficha, rastreio ou impacto abre (tem o próprio X). `openItemHistory`
(a página) leva do menu ⋮ das fichas (e do botão da ficha do cliente) a `/historico?item=<id>`; `sheet-support`
tem `cableDeleteMessage` (confirmação com tubos e fibras; os tubos vêm de `CableApi.listTubes`).

### Ficha da OLT (`features/network-map/olt-sheet`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/olt-ports.ts` | Portas por placa, numeração de novas portas por placa e o resumo da OLT. |
| `core/network/pon-modules.ts` | Módulo da porta PON (RI-66): tecnologias e classes sem código do backend (`PON_CLASSES`, `classesOf`), `formatDbm` ("+3 dBm"), `moduleDetail` e `portModuleText` ("Módulo GPON C+" / "Sem módulo"). |
| `olt-sheet-store.ts` | Portas (`GET /olts/{id}/ports`), cabos (`GET /olts/{id}/cables`) e fibras deles; criação em lote sequencial, ligar/desligar fibra, situação manual e exclusão. Carrega também o catálogo de módulos (`modules`; se falhar, vazio) e troca o módulo: `setPortModule` (sem `ponModuleId` tira) e `setModuleInBulk(moduleId, placa ou null)` (RI-66). |
| `olt-sheet.ts` | Painel à direita do mapa (reaproveita o diálogo de fibras da Etapa 3). |
| `../sheet-support.ts` | `loadCableFibers`: fibras de cada cabo ligado (usado pelas fichas de caixa e OLT); na caixa pede `?boxId=` (o backend manda só os pedaços de fibra cortada que passam por ela), na OLT fica com o pedaço que encosta nela; `boxTabs`: abas da ficha da caixa conforme o tipo (RI-29). |

### Clientes

| Arquivo | Responsabilidade |
|---|---|
| `core/network/customer-rules.ts` | Explicação das situações, pedido completo (cancelado nunca leva porta), portas escolhíveis com motivo, CTOs por distância, frases da ficha e do histórico. |
| `shared/network/customer-form-dialog.ts` | Cadastro/edição: contrato, situação, CTO e porta (`GET /boxes/{id}/service-ports`). |
| `features/network-map/customer-sheet/customer-sheet.ts` | Ficha do cliente: situação, quem atende, ações rápidas, histórico (`GET /customers/{id}/history`) e exclusão. |
| `NetworkMapRepository` | `createCustomer`, `updateCustomer`, `deleteCustomer`, `findCustomer` (lista do mapa atualizada após sucesso). |

### Ajuda (`shared/help`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/glossary.ts` | Termos da rede com dica curta e explicação; busca sem acento, nome do termo primeiro. |
| `core/network/view-summary.ts` | `describeView`: frase do que está visível e do que filtros escondem. |
| `glossary-dialog.ts` | Glossário pesquisável. |
| `term-hint.ts` | "?" com a dica curta; clique abre o glossário no termo. |
| `view-help-dialog.ts` | "O que estou vendo?": frase, cores dos pontos e das linhas, dicas. |

## 6. Testes

`npm test` (Vitest). Os serviços da API são testados contra a URL, o método e o corpo exatos de
cada endpoint (`src/testing/api-endpoints.ts`); a tradução de erros cobre servidor desligado,
corpo inválido, valores variáveis e textos desconhecidos.

- Specs de componentes pesados (Material) usam `describe(..., { timeout: 20000 }, ...)`.
- Mocks de `NotificationService.apiError` devem retornar `parseApiError(error)`.
- Ao ler a saída de teste, procurar também **"Unhandled"** (erros soltos não aparecem no resumo).
- O Leaflet não roda no jsdom: a página do mapa usa um stub nos testes e é conferida no navegador.
