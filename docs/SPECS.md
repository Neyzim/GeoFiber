# GeoFiber Frontend — Especificação

Especificação funcional do frontend. Define **o que** a interface faz e **quais regras** segue. O
plano de evolução está no [roadmap](superpowers/specs/2026-11-19-frontend-roadmap-design.md); o
uso no dia a dia, no [guia](GUIA.md).

- **Status:** Etapas 1 a 6 do roadmap concluídas (validação no navegador pendente).
- **Stack:** Angular 22 (standalone, signals, zoneless), Angular Material, Leaflet, Vitest.
- **Backend:** GeoFiber Fase 1 (`/api/v1`, OpenAPI em `/v3/api-docs`). O backend é a fonte da
  verdade de toda a rede.

Convenção: **RI** = regra de interface.

---

## 1. Escopo

### 1.1 Já entregue
- **Etapa 0:** camada de comunicação com o backend (`src/app/core/api`): configuração, idioma,
  tipos gerados, conversão de coordenadas, tradução de erros e um serviço por recurso.
- **Etapa 1:** o mapa lê e grava no backend. Mostra OLTs, caixas (CTO, CEO, DIO), clientes e
  cabos; cria, edita, move e exclui OLTs, caixas e cabos; agrupa marcadores próximos; desenha os
  cabos com cor pela função e tracejado pela situação; mostra o início e o fim do cabo selecionado.
- **Etapa 2:** ficha do cabo ao selecioná-lo: frase simples de onde ele sai e aonde chega, lista
  de elementos editável (por seletor ou clicando no mapa), destaque das caixas/OLTs do cabo no mapa,
  criação de tubos e fibras de uma vez e situação de cada fibra.
- **Etapa 3:** ficha da caixa ao selecioná-la: resumo simples, cabos da caixa, bandejas e fusões,
  conectores, splitters (entrada e saídas) e portas de atendimento com a origem do sinal e o cliente.
- **Etapa 4:** ficha da OLT ao selecioná-la: resumo, cabos que saem dela e portas PON por placa
  (criação em lote, ligar/desligar fibra, situação manual, exclusão).
- **Etapa 5:** cadastro de clientes pelo mapa ("Adicionar elemento" → Cliente), escolha de CTO
  (mais próximas primeiro) e de porta livre com sinal, ficha do cliente com situação explicada,
  quem o atende, mudança rápida de situação e histórico.
- **Etapa 6:** ajuda para leigos: "O que estou vendo?", glossário pesquisável e "?" nos termos
  técnicos das fichas.
- Camadas base, legenda com busca e filtros, tema claro/escuro.
- Cadastro de modelos (atalhos de preenchimento de CTO, CEO e cabo) no navegador.
- **Visual "Esquema Unifilar"** ([design](superpowers/specs/2026-11-20-redesign-unifilar-app-design.md),
  [plano](superpowers/plans/2026-11-20-redesign-unifilar-app.md)): tokens `--gf-*` com tema
  claro/escuro, fichas com a linha "chega → elemento → sai" e abas, diagrama por emenda, bolinhas de
  fibra ABNT, ocupação "ocupado/total" e foco no mapa. O tema escuro muda só a interface; o mapa
  fica em ruas (OpenStreetMap) ou satélite.
- **Diagrama de fusões** (`/caixas/:boxId/fusoes`; [design](superpowers/specs/2026-11-20-diagrama-de-fusoes-design.md),
  [plano](superpowers/plans/2026-11-21-diagrama-de-fusoes.md); etapa 1): uma aba por cabo (e uma de
  splitters) com o destino de cada fibra em frase curta; tocar numa fibra abre a gaveta com o
  desenho daquela ligação; emenda por dois toques, com a bandeja escolhida ou criada sozinha.
  Substituiu a tela de bandejas ([design antigo](superpowers/specs/2026-11-20-tela-de-fusoes-design.md)).
  Etapa 2 feita como **Fusões e portas por arrastar** (RI-52, 2026-12-04;
  [design](superpowers/specs/2026-12-04-fusoes-e-portas-design.md),
  [plano](superpowers/plans/2026-12-04-fusoes-e-portas.md)): duas colunas com arrastar e soltar,
  aba Portas da CTO com clientes aguardando e Desfazer em toda mudança.
- **Gerenciar usuários** (`/usuarios`, só administrador; [design](superpowers/specs/2026-11-21-gerenciar-usuarios-design.md),
  [plano](superpowers/plans/2026-11-21-gerenciar-usuarios.md); segurança etapa 2): lista de contas,
  desativar quem saiu, reativar, trocar senha esquecida e cadastrar (RI-39).
- **Vários provedores** ([design](superpowers/specs/2026-11-24-varios-provedores-design.md),
  [plano](superpowers/plans/2026-11-24-varios-provedores-front.md); backend RT-16/RT-17): cada provedor
  tem a própria rede e equipe; uma pessoa pode estar em vários e troca pelo menu da conta. `/plataforma`
  para o dono da plataforma (RI-44).
- **Demonstração** ([plano](superpowers/plans/2026-12-03-demonstracao.md); backend `GET /demo`,
  `POST /demo/sessions`): "Experimentar sem cadastro" em `/entrar` abre uma rede de exemplo só do
  visitante, com faixa de aviso no mapa (RI-45).
- **Importação de KMZ/KML** (`/importar`; [design](superpowers/specs/2026-11-20-importar-kmz-design.md),
  [plano](superpowers/plans/2026-11-20-importar-kmz.md)): lê o arquivo no navegador, agrupa os itens
  (pontos por pasta e ícone; linhas por pasta, cor e espessura), a pessoa decide o tipo de cada
  grupo ou item, reconhece o que já existe (sem duplicar), mostra a prévia no mapa e grava tudo de
  uma vez. Depende do endpoint `POST /imports/network` no backend.

### 1.2 Ainda não entregue
- Nome de quem entrou no cabeçalho (depende de `GET /auth/me`). Mudar papel ou excluir conta (sem
  endpoint). Esconder editar/excluir de quem não é dono (depende de `createdBy` ou `ownedByMe` nas
  respostas).
- Rastreio do sinal de ponta a ponta (adiado no roadmap) e escala B (listas paginadas).
- Busca por área e cache (Etapa B). Rastreio de fibra (futuro).
- Exportar KMZ/KML e importar clientes pelo arquivo (o cliente exige contrato e porta).

---

## 2. Arquitetura da camada de API

### 2.0 Sessão e acesso (`core/auth`, `features/auth`; [design](superpowers/specs/2026-11-21-seguranca-frontend-design.md), [plano](superpowers/plans/2026-11-21-seguranca-frontend.md))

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
| `shared/users/user-form-dialog.ts` | Diálogo "Cadastrar usuário": nome, e-mail, senha (≥ 10), papel; 409 no campo e-mail, 400 de senha no campo senha. |
| `shared/users/password-dialog.ts` | Diálogo "Trocar senha de <nome>": senha nova (≥ 10, mostrar/ocultar); 400 no campo; sucesso "Senha de <nome> trocada. Passe a nova senha para ela." Na própria conta avisa antes, mostra "Sua senha foi trocada. Entre de novo com a senha nova." e sai (o backend encerra as sessões). |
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

### 2.1 Serviços e endpoints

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
| `ImpactApi` | `GET /impact/{cables|boxes|olts}/{id}` (impacto de manutenção: clientes, caixas e OLTs que ficam sem sinal; só leitura) |
| `SplitterApi` | `GET/POST /boxes/{boxId}/splitters`, `PUT/DELETE /boxes/{boxId}/splitters/{splitterId}`, `PUT /splitters/{splitterId}/ports/{portId}` |
| `ServicePortApi` | `GET/POST /boxes/{boxId}/service-ports`, `PUT/DELETE /boxes/{boxId}/service-ports/{portId}` |
| `ConnectionApi` | `GET/POST /boxes/{boxId}/connections`, `DELETE /boxes/{boxId}/connections/{connectionId}` |
| `CustomerApi` | `GET/POST /customers`, `GET/PUT/DELETE /customers/{id}`, `GET /customers/{id}/history` |

### 2.2 Camada do mapa (`core/network`)

| Arquivo | Responsabilidade |
|---|---|
| `network-catalog.ts` | Catálogo visual: grupos de elemento (OLT, CTO, CEO, DIO, cliente), funções de cabo, situações, cores e `cableLineStyle(função, situação)`. |
| `map-element.ts` | Converte as respostas da API em `MapElement` (marcador) e `MapCable` (linha); itens sem localização ou com menos de 2 pontos ficam fora do mapa. |
| `network-map-repository.ts` | Único ponto em que o mapa fala com a API: carrega as 4 listas e aplica as escritas. |
| `network-map-state.ts` | Estado da tela: `canEdit`, seleção, busca, filtro de situação, grupos ocultos e as listas filtradas/visíveis. |
| `legend-sections.ts` | Monta a árvore da legenda ("Elementos" por tipo, "Cabos" por função). |
| `line-state-style.ts` | Forma da linha por estado (`active`, `planned`, `reserved`, `disabled`, `broken`): `lineStateOf` (situação de infra/cliente), `fiberLineState` e `lineStyleByState` (`stroke-dasharray`). |
| `unifilar.ts` | Lados da linha do topo das fichas: `boxSides`, `cableSides`, `oltSides`, `customerSides`; `splitVisible` mostra até 3 de cada lado e o "+N". |
| `occupancy.ts` | Contas de ocupação: portas de atendimento, saídas de splitter, portas PON e fibras do tubo. |
| `splice-board.ts` | Regras da emenda: `usedEnd` (ponta pelo papel do cabo), `fiberPick` (livre ou o motivo), `attachmentText`, `defaultSpliceCables`, `describeTraySummary`. |
| `fiber-destinations.ts` | Diagrama de fusões: `boxFiberMap` (cabos na ordem chega → passa → sai, tubos com ocupação, cada fibra com o destino em frase: "→ CABO · Verde 1", "→ Splitter 1:8", "→ porta 3 · Maria", "livre"…) e `boxSplitters` (entrada e saídas). |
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

### 2.2.1 Visual e peças comuns (Esquema Unifilar)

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
| `shared/map/create-banner.ts` | `app-create-banner`: faixa "Criar CTO" no topo do mapa depois de escolher o tipo; tocar reabre a escolha, X encerra a criação. |
| `core/services/map-viewport.ts` | `focus(point, zoom, bottomInset)` e `focusAll(points, maxZoom, bottomInset)`: no celular o centro desce metade da gaveta para o item ficar à vista. |
| `shared/map/map-focus.ts` | Foco no mapa: classe `gf-map--focus` e `pathOpacity` (cabos não selecionados a 0,35). |
| `core/services/map-preferences.ts` | Camada base salva; uma chave que não existe mais (CARTO "Claro"/"Escuro") volta para ruas. |

### 2.3 Ficha do cabo (`features/network-map/cable-sheet`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/optical-catalog.ts` | Cores ABNT (ordem, nome, amostra), situações de fibra e porta, rótulos de ligação, `planStructure` e `structurePreview`. |
| `core/network/cable-route.ts` | Lista de elementos ↔ itens editáveis: papéis pela posição, validação e a frase "Este cabo sai de…". |
| `cable-sheet-store.ts` | Estado da ficha aberta (provido pela página): lista, rascunho, modo "escolher no mapa", tubos e fibras. |
| `cable-sheet.ts` | Painel à direita do mapa. |

### 2.4 Ficha da caixa (`features/network-map/box-sheet`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/box-interior.ts` | Nome da fibra para leigos, fibras com ponta livre, pontas padrão, splitters (razões, saídas a partir de 1), origem do sinal da porta e o resumo da caixa. |
| `box-sheet-store.ts` | Estado da caixa aberta (ficha e tela de fusões): `GET /boxes/{id}/overview` + fibras de cada cabo; escritas de bandeja, fusão, conector, splitter e porta (sempre recarrega, sem apagar a tela). Escritas do diagrama sem snackbar, com `done(erro, resultado)`: `spliceFibersQuiet` (cria a bandeja quando preciso e a fusão sem posição; devolve a emenda), `removeSplice`, `restoreSplice` (mesma bandeja, posição e perda; recria a bandeja de 12 se sumiu), `setSplitterPortFiber`, `assignCustomer` (`PUT /customers/{id}` pelo `NetworkMapRepository`). `addSplitter(ratio, balanced, connectorized)`. |
| `fiber-link-dialog.ts` | Diálogo único para escolher fibras (conector, splitter, porta); pontas A/B no modo avançado. |
| `box-sheet.ts` | Painel à direita do mapa; seções conforme o tipo (CTO: splitters e portas; CEO/DIO: fusões, conectores e splitters). Fusões: só o resumo e "Ver fusões" (também no Resumo). |

### 2.4.1 Diagrama de fusões (`features/box-splices`)

| Arquivo | Responsabilidade |
|---|---|
| `box-splices-page.ts` | Página da rota `caixas/:boxId/fusoes` (provê o `BoxSheetStore`), RI-52: abas Fusões \| Portas (só CTO; padrão Portas; `?aba=`), progresso ("N de M fibras emendadas" / "N de M portas ocupadas"), toque e arrasto viram emenda (`spliceSides` + `trayForNewSplice` + `spliceFibersQuiet`) ou ligação de splitter (`setSplitterPortFiber`), cliente arrastado até a porta (`DragTracker` próprio, acerto por `portAt`), aviso com Desfazer, tremor no destino ocupado, rodapé das bandejas, caixa sem cabos e erro. Trocar de caixa volta às colunas padrão. Por link direto na CTO, pede `NetworkMapRepository.load()`. |
| `splice-board.ts` | Quadro de fusões: seletores nativos de cabo/splitter e tubo, duas colunas com pontos ABNT (24px em alvo 48×34, linhas a cada 34px, `touch-action: none` só nos pontos), SVG com as curvas das ligações visíveis, linha fantasma (`ants`), alvo `is-hover`, livres `is-seeking`, ocupados `is-blocked`, `is-fresh`/`is-dim`/`is-shake`; rolagem automática perto das bordas. Emite `rowTap`, `dropOn` e `dragMiss`. |
| `port-board.ts` | Portas da CTO: leque do splitter conectorizado (cheio na cor da entrada quando ocupada, tracejado quando livre), portas diretas com a bolinha da fibra, aviso e "+ Splitter" sem splitter; `portAt(x, y)`. |
| `waiting-list.ts` | "Aguardando instalação": iniciais, nome, endereço e alça; `pick` no `pointerdown`, `tapItem` no toque. |
| `board-help.ts` | "?" no canto superior direito: a dica de uso (e a legenda 1–12 na aba Fusões) abre com o mouse por cima ou o foco pelo teclado; no toque, abre e fecha. |
| `board-panel.ts` | Painel de baixo (celular) / coluna de 360px (computador), só com algo escolhido: escolhido com Cancelar, emenda (fibras, perda, lugar, Desfazer fusão, Rastrear sinal, Concluir), porta (cliente, Liberar, Abrir ficha). |
| `undo-toast.ts` | Aviso com Desfazer por 2,8s (`UNDO_MS`), `role="status"` e `aria-live="polite"`. |
| `shared/network/splitter-dialog.ts` | "+ Splitter": só a divisão (padrão 1:8); a página cria conectorizado e balanceado. |
| `core/network/splice-columns.ts` | Opções das colunas (cabos chega → passa → sai, depois splitters; conectorizado só com a entrada), linhas (`BoardRow`: livre, ligada com `linkedKey`/`spliceId`, ocupada com o motivo de `fiberPick`; `awayText` quando a outra ponta não está visível), colunas iniciais. |
| `core/network/splice-geometry.ts` | `rowY`, `curve`, `hitRow`, `autoScrollStep`, `fanPaths`. |
| `core/network/port-board.ts` | `isConnectorized` (`connectorized` do backend; se faltar: alguma saída com porta), `ctoPortGroups`, `waitingCustomers` (ACTIVE, sem porta, CTO mais próxima é esta, até 500m). |
| `shared/common/drag-tracker.ts` | Toque × arrasto (6px), sem Angular. |
| `core/services/map-return.ts` | Recado em memória para o mapa: selecionar (e centralizar) a caixa ou o cabo quando a rede carregar. |

### 2.4.2 Importação de rede (`core/import`, `features/network-import`)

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

### 2.4.3 Rastreio da fibra (`features/trace`, `core/network/trace-view.ts`, `trace-map.ts`)

| Arquivo | Responsabilidade |
|---|---|
| `core/api/trace-types.ts` | Apelidos dos tipos gerados do rastreio (`npm run api:types`). |
| `core/api/resources/trace-api.ts` | `TraceApi.trace(kind, id, direction)`. |
| `core/network/trace-view.ts` | Frases pt-BR (quebras, títulos, saídas do splitter, tipo de passo, fibra) e leitura de `?trace=KIND:ID`. |
| `core/network/trace-map.ts` | `tracePaths` (traçado dos trechos de cabo) e `traceMarkers` (marcadores vermelhos). |
| `features/trace/trace-store.ts` | Consulta atual, sentido, saída aberta e "Voltar". Provido pela página do mapa. |
| `features/trace/trace-sheet.ts` | Ficha: caminho em ordem, quebras, saídas do splitter e clientes. |

Entradas: "Rastrear" no cabeçalho da caixa e em cada splitter, em cada fibra da ficha do cabo e em cada
emenda da tela de fusões (que volta ao mapa com `?trace=SPLICE:<id>`).

### 2.4.4 Impacto de manutenção (`features/impact`, `core/network/impact-view.ts`)

| Arquivo | Responsabilidade |
|---|---|
| `core/api/impact-types.ts` | Apelidos dos tipos gerados do impacto (`npm run api:types`). |
| `core/api/resources/impact-api.ts` | `ImpactApi.impact(kind, id)`, com `kind` = `cables`, `boxes` ou `olts`. |
| `core/network/impact-view.ts` | Frases de resumo e de totais, aviso de corte, marcadores (caixa, cliente, OLT) e traçado do cabo alvo. |
| `features/impact/impact-store.ts` | Consulta atual; uma consulta nova cancela a anterior. Provido pela página do mapa. |
| `features/impact/impact-sheet.ts` | Ficha: resumo, totais, aviso de corte e lista de clientes por caixa. Clicar numa caixa enquadra no mapa. |

Entradas: "Ver impacto de manutenção" (ícone de alerta) no cabeçalho da ficha do cabo, da caixa e da OLT.
O mapa destaca o traçado do cabo alvo (roxo) e mostra caixas (amarelo), clientes (verde-azulado) e
OLTs (azul-índigo) afetados como marcadores. Resto do mapa esmaece, com o mesmo foco do rastreio.

### 2.5 Ficha da OLT (`features/network-map/olt-sheet`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/olt-ports.ts` | Portas por placa, numeração de novas portas por placa e o resumo da OLT. |
| `olt-sheet-store.ts` | Portas (`GET /olts/{id}/ports`), cabos (`GET /olts/{id}/cables`) e fibras deles; criação em lote sequencial, ligar/desligar fibra, situação manual e exclusão. |
| `olt-sheet.ts` | Painel à direita do mapa (reaproveita o diálogo de fibras da Etapa 3). |
| `../sheet-support.ts` | `loadCableFibers`: fibras de cada cabo ligado (usado pelas fichas de caixa e OLT); `boxTabs`: abas da ficha da caixa conforme o tipo (RI-29). |

### 2.6 Clientes

| Arquivo | Responsabilidade |
|---|---|
| `core/network/customer-rules.ts` | Explicação das situações, pedido completo (cancelado nunca leva porta), portas escolhíveis com motivo, CTOs por distância, frases da ficha e do histórico. |
| `shared/network/customer-form-dialog.ts` | Cadastro/edição: contrato, situação, CTO e porta (`GET /boxes/{id}/service-ports`). |
| `features/network-map/customer-sheet/customer-sheet.ts` | Ficha do cliente: situação, quem atende, ações rápidas, histórico (`GET /customers/{id}/history`) e exclusão. |
| `NetworkMapRepository` | `createCustomer`, `updateCustomer`, `deleteCustomer`, `findCustomer` (lista do mapa atualizada após sucesso). |

### 2.7 Ajuda (`shared/help`)

| Arquivo | Responsabilidade |
|---|---|
| `core/network/glossary.ts` | Termos da rede com dica curta e explicação; busca sem acento, nome do termo primeiro. |
| `core/network/view-summary.ts` | `describeView`: frase do que está visível e do que filtros escondem. |
| `glossary-dialog.ts` | Glossário pesquisável. |
| `term-hint.ts` | "?" com a dica curta; clique abre o glossário no termo. |
| `view-help-dialog.ts` | "O que estou vendo?": frase, cores dos pontos e das linhas, dicas. |

---

## 3. Regras de interface

- **RI-01 Idioma.** Toda requisição para `apiBaseUrl` envia `Accept-Language: pt-BR`. Requisições
  para outros hosts (tiles do mapa) não são alteradas.
- **RI-02 Coordenadas.** A API usa `{longitude, latitude}` (longitude primeiro) e o app usa
  `{lat, lng}`. A conversão acontece **só** em `core/api/coordinates.ts`.
- **RI-03 Erros em português.** Todo erro da API passa por `parseApiError`, que nunca lança:
  - sem resposta do servidor (status 0): "Não foi possível conectar ao servidor do GeoFiber.
    Verifique se o backend está rodando.";
  - `detail` conhecido do backend: tradução em português (ex.: `Tray 3 is full` → "A bandeja 3
    está cheia."), preservando números e valores;
  - `detail` desconhecido: mensagem pelo status (400 dados inválidos, 404 item não encontrado,
    409 conflito; qualquer outro status mostra "Erro inesperado no servidor"). O texto original
    fica em `ApiError.original`;
  - conflitos de unicidade do backend (código de contrato, número de fibra, porta PON, posição da
    bandeja, elemento repetido no cabo) têm mensagens próprias;
  - corpo que não é ProblemDetail (HTML, vazio): mensagem pelo status.
- **RI-04 Erros por campo.** Erros de validação (`errors[]` do ProblemDetail) viram o erro `api`
  no campo correspondente do formulário (`applyFieldErrors`); campos que o formulário não tem são
  devolvidos e **a tela deve exibi-los** (senão o usuário vê "Verifique os campos destacados." sem
  nenhum campo destacado).
- **RI-05 Armazenamento local.** Ficam no navegador só o tema, as preferências do mapa e os modelos
  de rede. A rede (elementos e cabos) vive só no backend; as chaves antigas (`geofiber.pins.v1`,
  `geofiber.cables.v1`) são apagadas na inicialização, mesmo que o armazenamento esteja bloqueado.
- **RI-06 Exibição de erro.** `NotificationService.apiError(erro)` mostra a mensagem traduzida e
  devolve o `ApiError` (para aplicar os erros por campo).
- **RI-07 Carga da rede.** Ao abrir o mapa, OLTs, caixas, clientes e cabos são carregados juntos.
  Se qualquer lista falhar, aparece a faixa "Não foi possível carregar a rede." com o botão
  "Tentar novamente"; as ferramentas de edição ficam desligadas até a rede carregar.
- **RI-08 Escritas pessimistas.** Criar, editar e excluir só mudam o mapa depois que o servidor
  confirma. O formulário fica aberto (botão "Salvando..."; ESC, clique fora e Cancelar desligados) até a
  resposta; em erro, os campos
  recusados são destacados, a mensagem aparece e nada do que foi digitado se perde.
- **RI-09 Arrasto otimista.** Mover uma OLT/caixa ou um vértice de cabo muda o mapa na hora e envia
  ao servidor; se o servidor recusar, volta à posição anterior e mostra o erro. A resposta de um
  arrasto antigo nunca desfaz um arrasto mais novo do mesmo item.
- **RI-10 Início e fim do cabo.** Só na criação: se o traçado começa ou termina clicando numa OLT
  ou caixa, o formulário oferece "Começa em …" / "Termina em …". A lista de início/fim só é gravada
  quando os dois estão marcados; com só um, o cabo é salvo e o usuário é avisado para completar na
  ficha do cabo (Etapa 2). Editar um cabo nunca altera essa lista.
- **RI-11 Permissão de edição.** `NetworkMapState.canEdit` (sempre `true` até existir
  autenticação) controla as ferramentas, o arrasto, as ações da legenda e a abertura de
  formulários. Arrastar só acontece com a ferramenta "Mover elemento" ou "Mover cabo". Clientes
  são sempre só leitura no mapa.
- **RI-12 Estilo e agrupamento.** Cor e espessura da linha vêm da função do cabo; tracejado e cor
  de alerta vêm da situação (tabelas da seção 2.2). Marcadores próximos são agrupados até o zoom 16; a partir do
  zoom 17 aparecem separados (OLT/caixas e clientes em grupos separados); os cabos são desenhados em canvas.
- **RI-13 Ficha do cabo.** Abre ao selecionar um cabo e fecha quando a seleção muda. Carrega a
  lista de elementos, os tubos e as fibras juntos; respostas de um cabo que não está mais aberto
  são ignoradas. Falha na carga mostra "Tentar novamente" na própria ficha. O balão do cabo usa a
  mesma lista (e se atualiza depois de salvar).
- **RI-14 Lista de elementos.** Os papéis saem da posição (primeiro `START`, último `END`, meio
  `PASS_THROUGH`). Salvar exige pelo menos 2 elementos e nenhum repetido (lista vazia limpa a lista)
  e envia a lista inteira. "Escolher no mapa" põe o próximo clique numa OLT/caixa no fim da lista;
  clientes e repetidos são recusados com aviso; ESC sai do modo. Em erro do servidor o rascunho
  continua aberto. Os elementos da lista ficam com um anel no mapa.
- **RI-15 Estrutura do cabo.** Só é oferecida quando o cabo não tem tubos. Tubos =
  `ceil(capacidade / fibras por tubo)`, o último com o resto, cores ABNT em sequência; tudo numa
  chamada (`POST /cables/{id}/structure`). A situação da fibra (disponível, rompida, reservada) só
  muda com a fibra livre; fibra ocupada não mostra o menu.
- **RI-16 Ficha da caixa.** Abre ao selecionar uma caixa (mesmo lugar da ficha do cabo; só uma por
  vez). Carrega a visão geral e as fibras de cada cabo da caixa; respostas de caixa já fechada são
  ignoradas; toda escrita recarrega a ficha. CTO mostra splitters e portas de atendimento (bandejas
  e conectores só se existirem); CEO/DIO mostram bandejas, fusões, conectores e splitters, sem portas.
- **RI-17 Escolha de fibras.** Só aparecem fibras dos cabos ligados à caixa, que não estão rompidas
  ou reservadas e com a ponta escolhida livre (a fibra já ligada continua na lista). Pontas padrão:
  fusão entrada B / saída A; conector B / A; splitter entrada B, saídas A; porta B. Duas fibras
  iguais são recusadas. Caixa sem fibras: o diálogo explica como ligar um cabo.
- **RI-18 Splitter e portas.** A porta 1 do splitter é a entrada; as saídas aparecem como 1..N.
  Ligar/desligar uma porta do splitter reenvia a atenuação atual. Saída que alimenta porta de
  atendimento não aceita fibra. Nova porta recebe o número seguinte; a origem pode ser uma saída
  livre de splitter, uma fibra ou nenhuma. Porta com cliente não pode ser excluída.
- **RI-19 Ficha da OLT.** Abre ao selecionar uma OLT (mesmo lugar das outras fichas). Respostas de
  OLT já fechada são ignoradas; escritas recarregam. "Adicionar portas" cria N portas na placa
  escolhida, numeradas a partir da maior porta dessa placa, uma de cada vez; na primeira falha as
  demais não são enviadas e a ficha recarrega.
- **RI-20 Porta PON.** Ligar fibra usa as fibras dos cabos da OLT com ponta padrão A; ligar e
  desligar reenviam placa e número. Situação manual (livre, reservada, com defeito) e exclusão só
  aparecem com a porta sem fibra; "Em uso" é automático.
- **RI-21 Cadastro do cliente.** Criado pelo mapa na posição clicada. A CTO é escolhida numa lista
  ordenada pela distância até o cliente (caixas sem posição no fim); a porta só pode ser escolhida
  se estiver livre, sem cliente e com origem de sinal (saída de splitter ou fibra) — as demais
  aparecem desabilitadas com o motivo; a porta atual do cliente sempre pode ser mantida.
- **RI-22 Situação do cliente.** Cada situação tem explicação em linguagem simples. Cancelar pede
  confirmação e nunca envia `servicePortId` (o backend libera a porta). Reativar um cancelado abre
  o formulário já como "Ativo" para escolher a porta. Mudança rápida reenvia todos os dados atuais.
- **RI-23 Histórico.** Mais recente primeiro; recarrega sozinho quando a situação, a porta ou a CTO
  do cliente mudam. Excluir o cadastro é só para erro de cadastro (o texto orienta a cancelar).
- **RI-24 Ajuda contextual.** "O que estou vendo?" e "Glossário" ficam no menu **Ajuda** da barra superior (dentro de "Mais" no celular; RI-46). *(Antes: botões no canto inferior esquerdo.)* A
  frase conta OLTs, DIOs, CEOs, CTOs e clientes visíveis e os cabos, com singular/plural, e avisa
  quantos pontos e cabos estão escondidos por filtros, busca ou camadas ocultas.
- **RI-25 Linguagem.** Nenhum código do backend aparece na tela (papéis, razões, situações e pontas
  são sempre traduzidos); pontas A/B só no modo avançado; títulos técnicos das fichas têm "?".
- **RI-26 Tokens.** Cores, raios, sombra e fontes só por `--gf-*` (`src/theme/_tokens.scss`); o tema
  é decidido pela classe `html.dark-theme` via `light-dark()`; nenhum estilo usa
  `prefers-color-scheme`. Raios: 4px em controles, 6px em painéis (botão de ícone continua redondo).
  Fontes: IBM Plex Sans (interface) e IBM Plex Mono (dados, classe `.gf-data`).
- **RI-27 Situação.** A cor de situação nunca é cor de texto; aparece como bolinha, traço ou borda,
  sempre ao lado de um texto em `--gf-text`.
- **RI-28 Fibras.** A bolinha ABNT sempre tem borda, o número usa tinta legível sobre a cor e a
  bolinha tem nome acessível (`app-fiber-dot`).
- **RI-29 Ficha.** Topo fixo com a linha "chega → elemento → sai" e as abas; só o corpo rola; ao
  trocar de elemento a ficha volta ao Resumo. Painel de 400px à direita no computador; gaveta
  embaixo, arrastável, no celular (< 900px; RI-40). Abas: caixa CEO/DIO Resumo · Fusões · Splitters; CTO
  Resumo · Portas · Fusões (só com bandeja ou conector); cabo Resumo · Fibras; OLT Resumo · Portas
  PON; cliente Resumo · Histórico.
- **RI-30 Ocupação.** Sempre `ocupado/total unidade` (`app-occupancy-badge`); some quando o total
  é 0 (a seção mostra o texto de vazio).
- **RI-31 Foco no mapa.** Com um elemento ou cabo selecionado, os outros marcadores ficam a 45% e
  os outros cabos a 35% (selecionados e destacados ficam normais). O tema não troca a camada base:
  só há ruas (OpenStreetMap) e satélite (Esri); camada salva que não existe mais volta para ruas.
  As duas camadas vão até o zoom máximo do mapa (20); acima do último zoom com tiles reais
  (`maxNativeZoom`: ruas 19, satélite 17) o Leaflet amplia o último tile, para o fundo não sumir
  nem mostrar "Map data not yet available".
- **RI-32 Diagrama de fusões.** *(Lista e gaveta substituídas pela RI-52 em 2026-12-04; endereço, voltar, rodapé das bandejas e `canEdit` continuam.)* Endereço próprio `/caixas/:boxId/fusoes` ("Ver fusões" na ficha da
  caixa, também em CTO sem bandeja). Uma aba por cabo, na ordem chega → passa → sai, e "Splitters"
  se houver; abre no primeiro cabo que chega. Cada fibra mostra o destino em frase curta, sem código
  do backend. Tocar numa fibra ou splitter abre a gaveta com o desenho só daquela ligação. O rodapé
  lista as bandejas ("Bandeja 1 · 3/12"); Excluir só na vazia. Caixa sem cabos: frase e "Voltar ao
  mapa". Voltar leva ao mapa com a caixa selecionada na mesma posição/zoom; se a caixa não estava
  selecionada (link direto), o mapa centraliza nela. Sem `canEdit`: sem Emendar e sem exclusões.
- **RI-33 Emendar por dois toques.** *(Substituída pela RI-52: o toque na origem e no destino continua, sem a confirmação "Nova emenda".)* "Emendar" na gaveta de uma fibra livre (ou que passa) entra no
  modo escolher: aviso fixo "Escolha a fibra que vai emendar com …" com Cancelar, a lista abre no
  cabo do outro lado e as fibras em uso ficam desabilitadas com o motivo (`fiberPick`). Escolhida a
  segunda, a gaveta mostra "Nova emenda", o desenho e onde ela vai ("Vai para a bandeja N, na
  próxima posição livre." / "Vou criar a bandeja N (12 posições)." / "Esta caixa não comporta mais
  bandejas.", que desabilita Emendar). A entrada é a fibra do cabo que chega (chega antes de passa
  antes de sai; empate = a primeira tocada); as pontas vão explícitas. A bandeja nova é criada antes
  da fusão, que vai sem posição (o backend usa a próxima livre). Erro aparece na gaveta e mantém a
  escolha; sucesso mostra a emenda nova na gaveta e a tela recarrega sem sumir.
- **RI-34 Espaço do mapa.** A barra de ferramentas é uma coluna fina de 40px sobre o mapa (botões
  de 34px, ícones de 20px, dicas à direita), logo abaixo da barra superior e sem o botão de conta;
  desde a RI-49 ela tem só as 5 ferramentas de edição. O
  painel lateral saiu (RI-46): o mapa ocupa a tela inteira. A escolha do tipo (elemento ou
  função do cabo) é um popup de 216px ao lado da barra, em grade de 2 colunas com rolagem própria.
- **RI-40 Mapa no celular e excluir pela ficha.** (a) *(Substituído pela RI-46: o painel lateral saiu.)* O painel lateral começa sempre recolhido; recolhido
  ele mostra também os ícones de Importar (com `canEdit`) e Usuários (administrador). (b) Fichas da
  caixa, da OLT e do cabo têm "Mais ações" (⋮, só com `canEdit`) → "Excluir", com a mesma confirmação
  da Legenda. (c) O balão do elemento e do cabo tem o botão "Toque aqui para editar"
  (`data-popup-action="edit"`, `popupEdit`); tocar de novo no item também edita. (d) Abaixo de 900px:
  com qualquer ficha aberta, "O que estou vendo?" e "Glossário" somem *(obsoleto: a ajuda foi para a barra superior, RI-46)*; a ficha abre com 35% da
  altura, a alça leva livremente até 90% e soltar abaixo de 20% fecha a ficha (tira a seleção); ao focar um item,
  o mapa o centraliza na parte visível acima da gaveta. (e) Ao escolher o tipo (elemento ou função do
  cabo), a escolha fecha e aparece a faixa "Criar CTO" / "Criar cabo de distribuição" no topo; tocar
  nela reabre a escolha, o X encerra a criação. Entrar na criação (elemento ou cabo) tira a seleção: a
  ficha aberta fecha.
- **RI-41 Ajustes antes do teste de usabilidade.** (a) Durante "Escolher no mapa", clicar num cabo não
  troca a ficha: aparece "Salve ou cancele a lista antes de abrir outro cabo." (`features/network-map/path-click.ts`).
  (b) Em "Mover cabo", clicar de novo no cabo selecionado não faz nada. (c) Salvar "Editar dados" de
  uma caixa recarrega a ficha dela, se aberta. (d) No diálogo de fibras, trocar a ponta (modo avançado)
  limpa a fibra que deixou de estar livre nessa ponta; a fibra já ligada continua. (e) Ao traçar o cabo,
  um clique a até 6px de tela do vértice anterior conta como o mesmo vértice (`isSameVertex` em
  `core/network/cable-route.ts`; sem zoom conhecido, só pontos idênticos). (f) A criação de portas PON
  em lote mostra "Criando porta X de N…" (`OltSheetStore.batchProgress`).

---

- **RI-35 Importar KMZ/KML.** Só com permissão de edição. Nada é apagado por ter sumido do arquivo.
  Cada grupo precisa de um tipo antes de importar (sem escolha, o botão fica desligado); a pessoa
  troca item a item. Já existe = mesmo tipo e nome normalizado (sem acento, maiúsculas, hífen ou
  espaço). Sem nome ou com nome repetido no arquivo, vale a posição: mesmo tipo a até 5 m. Cabo: as
  duas pontas a até 5 m, em qualquer ordem. Mesmo nome com tipo diferente não é duplicado: cria com
  o aviso "já existe uma CTO com este nome". Movido (mesmo nome, outra posição): padrão manter;
  atualiza só se escolhido. Cabo com fibra ligada não tem o traçado trocado (o backend recusa). Pontas
  de cabo novo ligam à caixa ou OLT mais próxima a até 15 m, sem passagem automática. Situação padrão
  dos itens novos: Instalado; fibras por grupo de cabo: 12. Item sem nome recebe o próximo número livre
  do tipo ("CTO importada N", "Cabo importado N"), pulando nomes já usados na rede e no arquivo. Tudo ou nada: uma requisição; acima de
  10.000 itens não envia. Erros do servidor são traduzidos em `error-messages.ts`.

- **RI-36 Rastreio da fibra.** Só leitura: nada é gravado. Uma ficha por vez: abrir o rastreio fecha
  a ficha do cabo, da caixa ou da OLT, e selecionar um desses fecha o rastreio. O traçado usa a
  cor da própria fibra com contorno escuro; o resto do mapa esmaece (mesmo foco da seleção, RI-31). Sentido "Até a OLT"
  ou "Até os clientes" (muda o caminho, não a cor). Só a última consulta chega à tela: resposta de uma consulta
  anterior é descartada. Splitter descendo mostra o resumo ("8 saídas: 5 com cliente, 3 livres");
  "Ver clientes desta saída" abre a saída (`SPLITTER_PORT`) e "Voltar" retorna. Sem saída aberta, "Voltar"
  fecha o rastreio e reabre o item de origem (cabo, caixa ou OLT), guardado ao abrir. A porta PON
  ligada a uma fibra abre o rastreio dessa fibra no sentido descendo (`FIBER`, `DOWNSTREAM`). Saída livre não abre.
  Quebras viram marcador vermelho no mapa, na posição do item ou, sem posição, na última caixa do
  caminho; sem nenhuma posição ficam só na lista. 404 mostra "Não encontramos este item na rede.".

- **RI-37 Impacto de manutenção.** Só leitura. Um cliente depende de um item quando o caminho dele até
  a OLT passa por esse item (cabo, caixa ou OLT); vale só o caminho gravado, sem rota alternativa. A
  ficha agrupa os clientes por caixa de atendimento. A lista corta em 2000 clientes e avisa; os totais
  continuam exatos. Abrir o impacto fecha o rastreio e as outras fichas, e o contrário também vale.
  Item sem clientes mostra "Nenhum cliente depende deste item."; cliente ou caixa sem posição fica só
  na lista. 404 mostra "Não encontramos este item na rede.".

- **RI-38 Sessão e acesso.** O token de acesso fica só em memória (nunca `localStorage` nem
  `sessionStorage`); o refresh só existe no cookie httpOnly. Só um `POST /auth/refresh` fica em
  andamento por vez (o backend encerra todas as sessões se dois chegarem juntos). Ao abrir, o app
  tenta o refresh: deu certo, entra; 401, vai para `/entrar`; sem conexão, `/entrar` mostra "Não foi
  possível conectar ao servidor do GeoFiber." com "Tentar novamente". Só 401 do refresh encerra a
  sessão, com "Sua sessão expirou. Entre novamente." e volta ao endereço de antes (`voltar` só aceita
  caminho interno). Erros 401/403 usam o texto em português do backend; 403 de dono ("Só o criador
  pode alterar este elemento.") vira aviso e o formulário continua aberto. Editar e excluir aparecem
  para todos que entraram (`canEdit` segue `true`): o backend decide o dono. Papéis na tela como
  "Administrador" e "Técnico"; só o administrador vê "Usuários" no menu "Mais" da barra superior (RI-46). Login bloqueado
  pelo backend (`429`, 5 erros em 15 min) mostra "Muitas tentativas de entrar. Espere 15 minutos e
  tente de novo."; sem `detail`, "Muitas tentativas. Espere alguns minutos e tente de novo.".
- **RI-42 Publicação segura.** Todo texto que entra em HTML do Leaflet (balões, dicas, ícones)
  passa por `escapeHtml` (`shared/map/pin-marker.ts`); os balões de texto simples (impacto e quebras
  do rastreio) usam `plainPopup`. Nomes vêm de quem cadastra ou de um KMZ importado: nunca vão crus
  para `innerHTML`. O build de produção usa `environment.prod.ts` (`/api/v1` no mesmo endereço) e
  não gera source maps.
- **RI-43 Painel lateral no celular.** *(Substituída pela RI-46: o painel lateral saiu; no celular a
  barra superior tem 56px e o menu "Mais" faz o papel do ☰.)* Texto original: Abaixo de 900px o painel lateral não ocupa largura do mapa:
  recolhido, é só o botão ☰ (`menu`) flutuando no canto de cima à esquerda, e a barra de ferramentas
  do mapa desce para baixo dele. Aberto, fica por cima do mapa (até 260px / 82% da tela) com um fundo
  escurecido, e tocar no fundo recolhe. No computador, nada muda: coluna de ícones de 56px.
- **RI-44 Vários provedores.** O token traz o provedor (`tid`), o papel nele (`role`) e o dono da
  plataforma (`pa`); `readTokenClaims` os lê só para a tela. Ao entrar (login ou recuperar a sessão)
  a `AuthSession` busca `GET /auth/me` uma vez (renovar o token não busca de novo); se falhar, entra
  assim mesmo, sem nome. O menu da conta mostra o nome, "Provedor · Papel" e, com mais de um provedor,
  "Trocar de provedor" com os outros. Trocar chama `POST /auth/switch-tenant` e recarrega o app do
  zero (`AppReload.to('/')`, `location.assign`): nenhum store, cache ou mapa do provedor anterior
  sobrevive; com erro, fica onde está e mostra a mensagem. Sem tela de escolha no login (o backend
  entra no último provedor usado). Guardas: `tenantGuard` nas telas da rede (o dono da plataforma sem
  provedor vai para `/plataforma`); `platformGuard` em `/plataforma`; `adminGuard` usa o papel **no
  provedor**. `/usuarios` lista os membros do provedor; cadastrar e-mail que já tinha conta avisa
  "Usuário já existia e foi adicionado a este provedor."; "Tornar administrador"/"Tornar técnico" nas
  linhas ativas que não são a própria (sem confirmação; reversível). `/plataforma`: lista com
  "N membros · M elementos", "Demonstração" e "Desativado"; "Novo provedor" (nome + primeiro
  administrador: nome, e-mail, senha inicial ≥ 10); "Equipe" por linha; "Renomear" (só o nome);
  "Desativar" pede confirmação, "Reativar" não; "Pessoas" no topo. Fora de um provedor a página não tem
  "Voltar ao mapa", e sim "Sair". **Equipe** (`/plataforma/provedores/:tenantId`, `TenantTeamPage`): a
  própria `UsersPage` com título "Equipe de <nome>" (só "Equipe" se o nome não carregar), volta a
  `/plataforma` e a `MembersApi` da plataforma (`TenantMembersApi`, `/platform/tenants/{id}/members`);
  desativar = remover a pessoa deste provedor. A `UsersPage` recebe `title`, `description`, `backLink`,
  `backLabel` e abre os diálogos com o próprio `injector`, para que `UsersStore`, `UserFormDialogComponent`
  e `PasswordDialogComponent` usem a `MembersApi`/`PasswordResetApi` de quem a mostra (padrão: `/users`).
  **Pessoas** (`/plataforma/pessoas`, `PeoplePage`, `PeopleStore`): todas as contas por nome, com "(você)",
  "Dono da plataforma", "Ativa"/"Bloqueada" e os provedores ("Fibra Norte · Técnico · desativado",
  "· Demonstração"; "Sem provedor"); busca na tela por nome ou e-mail sem maiúsculas/acentos; "Bloquear"
  (confirma; não aparece na própria linha) tira o acesso a todos os provedores; "Desbloquear" sem
  confirmação; "Trocar senha" de qualquer conta (`/platform/users/{id}/password`).
  Entrada "Provedores" no menu "Mais" da barra superior só para o dono da plataforma (RI-46). As frases novas do backend em
  português passam direto (`BACKEND_PT_DETAILS`).
- **RI-45 Demonstração.** `GET /demo` (público, `AuthApi.demoStatus()`) diz se a demonstração está
  ligada; em `/entrar` o botão "Experimentar sem cadastro" só aparece quando `enabled` é verdadeiro (erro
  na consulta = sem botão). Ao tocar, `AuthSession.startDemo()` chama `POST /demo/sessions`, guarda o
  token em memória e recarrega o app em `/` (`AppReload.to('/')`, como na troca de provedor); durante o
  pedido o botão mostra "Preparando a demonstração…" e fica desligado. `AuthSession.isDemo` é verdadeiro
  quando o provedor atual é do tipo demonstração. `app-demo-banner` (`shared/demo/`) mostra no topo do
  **mapa** "Demonstração · os dados somem em N h" (`demoRemainingText`, atualizada a cada minuto) e
  "Começar de novo": confirma ("Os dados desta demonstração serão perdidos.") e cria outro sandbox; o
  pedido leva o Bearer do visitante e o backend apaga o sandbox antigo depois que o novo abre. Erro ao
  começar de novo: `startDemo()` já entrega o `ApiError`, então a faixa mostra `error.message` com
  `notifications.error` (não `apiError`, que trataria o erro de novo como "Erro inesperado"). A faixa usa o mesmo lugar e estilo da faixa "Criar …", some enquanto ela está
  aberta e quebra em duas linhas em tela estreita; não fica no shell do app porque as páginas usam
  `100dvh`. Sessão de demonstração que cai (401 sem refresh) vai para `/entrar?demo=fim`, com o aviso
  "A demonstração terminou. Comece outra." (as outras sessões seguem para `?expirou=1`). Mensagens: 429
  "Muitas demonstrações abertas deste endereço. Espere uma hora e tente de novo."; 503 "A demonstração
  está cheia agora. Tente de novo mais tarde."; cadastrar usuário no sandbox: "Na demonstração só dá para
  cadastrar e-mails novos."; cadastrar num provedor de verdade um e-mail que só existe em demonstrações:
  "Este e-mail é de uma conta de demonstração. Use outro e-mail." (as duas na lista `BACKEND_PT_DETAILS`). Limites e limpeza são do backend (24 h, 5 por endereço por hora, 50 ativas,
  limpeza de hora em hora).

- **RI-39 Gerenciar usuários.** `/usuarios` só abre para administrador (`authGuard` e depois
  `adminGuard`; técnico vai ao mapa, sem sessão vai a `/entrar?voltar=%2Fusuarios`). A lista vem de
  `GET /users` e mostra nome, e-mail e "Administrador"/"Técnico" · "Ativa"/"Desativada"; erro ao
  carregar mostra a mensagem e "Tentar novamente". A própria linha tem "(você)" e não tem
  "Desativar" (o backend também recusa com 409). "Desativar" pede confirmação ("Ela sai do sistema
  em até 15 minutos e não consegue entrar de novo até ser reativada."); "Reativar" não. Uma troca
  por vez; a lista só muda depois do sucesso, recarregando. "Trocar senha" aparece em todas as
  linhas e encerra as sessões da pessoa no backend; na própria conta o administrador sai em seguida
  e entra com a senha nova. Só a recarga mais recente da lista vale. "Cadastrar" recarrega a lista quando alguém foi
  criado.

- **RI-46 Interface principal.** (design `docs/superpowers/specs/2026-12-03-interface-principal-design.md`)
  (a) **Barra superior** `app-top-bar` translúcida sobre o mapa em tela cheia: 64px (56px abaixo de
  900px). Com mouse e ≥ 900px (`hover: hover`) fica **fina, 28px**: uma linha só com ícones (logo, lupa no
  lugar da busca, ajuda, menu, tema, conta; sem textos; a busca fica invisível, mas focável pelo "/") e cresce para `--gf-topbar-expanded` (64px) com o mouse em cima (espera 80ms
  para crescer e 250ms para encolher), com foco de teclado (`:focus-visible`, inclusive a busca) ou
  com um menu dela aberto (classe `top-bar--expanded`); cresce por cima do mapa, sem empurrar fichas e
  ferramentas, que se alinham à altura fina. Sem animação com `prefers-reduced-motion`. Fundo `--gf-chrome-bg` com `backdrop-filter: --gf-chrome-blur`; sem suporte ou com
  `prefers-reduced-transparency`, `--gf-chrome-bg-solid`. Busca, menus, fichas e botões são opacos.
  Esquerda: logo e nome do provedor; centro: busca; direita: **Ajuda** (O que estou vendo?, Glossário),
  **Mais** (Modelos de rede; Importar KMZ/KML com `canEdit`; Usuários para administrador; Provedores para
  o dono da plataforma), tema e conta. No celular, Ajuda e tema ficam dentro de "Mais". Os botões de
  ajuda do canto inferior esquerdo saíram. Faixas, ferramentas e fichas começam em
  `--gf-topbar-height + 12px`.
  (b) **Busca global** (`searchNetwork`): pelo nome, sem acento, caixa ou pontuação; a partir de 2
  caracteres; grupos Clientes, Caixas, OLTs, Cabos (vazios somem); começa-com antes de contém; até 5 por
  grupo. Escolher sai da criação (`setTool('select')`), centraliza e abre a ficha; se o item sumiu:
  "Esse item não está mais no mapa." Durante "Escolher no mapa", um elemento escolhido entra na lista e
  um cabo mostra "Salve ou cancele a lista antes de abrir outro cabo." (`search-pick.ts`). Ao escolher,
  o campo perde o foco (fecha o teclado do celular); no celular, o campo em foco cobre a barra. Não filtra o mapa; a busca da legenda virou **"Filtrar a lista"**.
  Tecla "/" foca a busca, menos quando já se digita noutro campo.
  (c) **Fileira de ações** (`.sheet__quick-actions`) entre a linha Unifilar e as abas, com ícone e texto,
  quebrando linha (nunca rola na horizontal): caixa **Ver clientes afetados** · **Ver fusões** ·
  **Rastrear sinal**; cabo e OLT **Ver clientes afetados**; cliente com caixa e não cancelado **Ver
  clientes afetados nesta caixa** (`impactBox` → impacto da caixa) · **Ver a CTO**. O cabeçalho das
  fichas ficou com Editar, ⋮ e Fechar.
  (d) **Rótulos:** no rastreio, "Voltar ao passo anterior" (com saída aberta) ou "Voltar à ficha"; ao
  cancelar contrato, o botão que desiste diz "Manter contrato".
  (e) **Barra de situação:** sempre "Elementos" e "Cabos"; cursor, centro, zoom, ferramenta e CRS só
  com **Detalhes técnicos** (no celular o botão não aparece).
  (f) **Tokens:** `--gf-chrome-*`, `--gf-topbar-height`, escala `--gf-brand-1…7` (por ora o verde atual;
  a Etapa 2 troca pelo Petróleo) e `--gf-unifilar-*` congelados (linha do topo das fichas, diagrama por
  emenda, bolinhas ABNT) — a troca de paleta não mexe no Unifilar.
  Backend pronto (2026-12-04): `cables` (cabos entre o alvo e os clientes, com traçado) e
  `GET /impact/olt-ports/{id}` (`OLT_PORT`); o front ainda não usa (botão na porta da OLT e traçado).

- **RI-47 Identidade visual Petróleo.** (design `docs/superpowers/specs/2026-12-04-identidade-visual-petroleo-design.md`)
  (a) Escala `--gf-brand-1…7` com os 7 tons do Petróleo; `--gf-accent` = `brand-3` (claro) / `brand-5`
  (escuro), `--gf-on-accent`, `--gf-accent-soft`, `--gf-on-accent-soft` apontam para a escala; o tema
  Material usa `mat.$cyan-palette`. `--gf-status-*`, `--gf-fiber-*` e `--gf-unifilar-*` não mudam.
  (b) Botões: cantos de 8px; `mat-flat-button` = principal (peso 600); `mat-stroked-button` = secundário
  tonal (fundo `--gf-accent-soft`, sem borda; desabilitado neutro); `mat-button` = terciário. Classe
  global `gf-danger` dá tom de alerta ao secundário perigoso (Desativar, Bloquear).
  (c) Tipografia: sobrescreve `--mat-sys-headline-small` e `title-large` (20/28 600), `title-medium`
  (17/24 600), `title-small` (14/20 600), `body-small` (13/18) e o espaçamento de `label-medium` (0.2px).
  (d) Seleção de texto, cursor e barra de rolagem com as cores da interface; casca com `--gf-chrome-tint`.

- **RI-48 Animações (Etapa 3).** (design `docs/superpowers/specs/2026-12-04-animacoes-design.md`)
  (a) Tokens `--gf-ease-out` e `--gf-ease-drawer`. (b) Fichas (caixa, cabo, OLT, cliente, rastreio,
  impacto), legenda e painel de camadas entram com `@starting-style` (regra pela tag em `styles.scss`):
  opacidade 0 e `translate: 12px 0` → no lugar em 200ms; abaixo de 900px `translate: 0 32px`, 260ms,
  curva de gaveta; saída instantânea. Faixa "Criar …": `translate: 0 -8px`, 180ms. (c) Gaveta
  (`appSheetDrag`): `dragEnd(fraction, velocity)` fecha também com puxão para baixo acima de
  `SHEET_FLICK` (0,11 px/ms, medido nos últimos 100ms); ao fechar, `translate: 0 100%` em 220ms e só
  então `sheetDismiss`. (d) Com `prefers-reduced-motion`: só opacidade; a gaveta fecha na hora. Não animam:
  busca, marcadores e cabos, listas de impacto e rastreio. (e) Barra superior fina (computador com mouse,
  pedido do dono em 2026-12-04): ao crescer de 28px para 64px, logo, ícones e botões mudam de tamanho junto,
  "Ajuda"/"Mais" e o nome do provedor deslizam (`max-width` + opacidade, em vez de `display: none`) e a busca
  desce e aparece; 200ms, atraso de 80ms para crescer e 250ms para encolher, tudo pela tag em `styles.scss`
  (orçamento de 4 kB do componente). (f) Menus (`mat-menu`: Ajuda, Mais, conta, ⋮ das fichas): entrada
  própria `gf-menu-in` (opacidade, `scale` 0,92 e 6px, 180ms, a partir do canto do botão); o fechamento é o
  do Material. O Material desliga a animação dele com `prefers-reduced-motion`; a nossa vale nos dois casos
  (no reduzido só esmaece, `gf-menu-fade`). A barra anima igual com `prefers-reduced-motion` (pedido do dono):
  sem a transição de tamanho, a espera de 250ms também sumia e a barra encolhia por um quadro ao abrir um menu
  (a camada do menu tira o hover antes de `top-bar--expanded` chegar). Por isso apertar a barra
  (`pointerdown`) a segura cheia por 500ms, e os botões do Material na barra recuperam a transição que o
  `_mat-animation-noopable` tira no modo reduzido (sem isso os botões "davam um tilt" ao abrir um menu).

- **RI-49 Controles do mapa e cabos limpos (entrega 2).** (design
  `docs/superpowers/specs/2026-12-04-controles-e-cabos-design.md`) (a) `app-map-toolbar` (esquerda) só
  com Selecionar, Novo elemento, Traçar cabo, Mover e Editar traçado. (b) `app-map-controls`: barra
  horizontal de 40px no canto inferior esquerdo, acima da barra de situação (`aria-orientation`
  horizontal): Camadas, Legenda | Minha localização, Enquadrar | Aproximar, Afastar; dicas acima;
  `aria-pressed` em Camadas e Legenda; Enquadrar desabilitado sem elementos. Como a ficha fica à direita,
  a barra não se move quando uma ficha abre (pedido do dono, 2026-12-04). (c) Legenda e camadas abrem
  acima da barra, alinhadas à esquerda, uma de cada vez, com altura limitada para não passar da coluna de
  ferramentas (`--gf-panel-max`); a barra fica abaixo das fichas (z-index 1050), então no celular a
  gaveta passa por cima. (d) No celular a legenda começa fechada
  (`initialLegendOpen`); no computador vale a preferência salva. "Filtrar a lista" com 40px. (e) Escala
  do Leaflet no canto inferior direito. (f) Cabos: espessuras 5 (Backbone, Alimentação), 4
  (Distribuição, Interconexão) e 2,5 (Drop); contorno branco +3px, opacidade 0,85, no painel
  `gf-cable-halo` (abaixo das linhas, sem clique); pontinhos (raio 3, fundo branco, borda na cor do
  cabo) onde um vértice cai a ≤ 1 m de uma caixa ou OLT (`cableStops`), só com zoom ≥ 16, no painel
  `gf-cable-stops`. Os dois painéis têm `pointer-events: none`: o canvas deles cobre o mapa inteiro e,
  acima das linhas, tomaria o clique dos cabos. Cores por tipo, tracejado por situação e foco do selecionado não mudam.

- **RI-52 Fusões e portas por arrastar.** (design `docs/superpowers/specs/2026-12-04-fusoes-e-portas-design.md`,
  plano `docs/superpowers/plans/2026-12-04-fusoes-e-portas.md`) (a) `/caixas/:boxId/fusoes` tem abas
  Fusões | Portas só na CTO (padrão Portas, `?aba=fusoes`); nas outras caixas, só Fusões. (b) **Fusões:** duas
  colunas, cada uma com um cabo (e tubo) ou splitter; arrastar de uma coluna para a outra, em qualquer sentido,
  ou tocar na origem e no destino, emenda. Entrada e saída seguem o papel do cabo (`spliceSides`), a bandeja
  segue `trayForNewSplice`. Fibra com splitter usa `setSplitterPortFiber`; splitter conectorizado aparece só
  com a entrada. Destino emendado ou ocupado treme (±5px, 360ms) e o aviso diz o motivo, sem gravar.
  Emendas com as duas pontas visíveis viram curvas na cor da fibra de origem; a ponta fora da vista vira
  "→ Cabo 03, Azul 4" ao lado do ponto. Tocar numa emendada mostra fibras, perda ("Perda não informada"),
  "Bandeja N, posição P", Desfazer fusão, Rastrear sinal e Concluir. (c) **Portas:** splitter conectorizado
  em leque até P1…PN; sem splitter, cada porta com a bolinha da fibra direta, o aviso "Esta CTO atende direto
  pelas fibras do cabo." e "+ Splitter" (conectorizado). Porta sem origem: "Sem sinal". "Aguardando
  instalação": clientes ativos sem porta cuja CTO mais próxima é esta, até 500m, por distância. Arrastar o
  cliente (ou tocar nele e na porta) liga pelo `PUT /customers/{id}`; porta ocupada mostra o cliente com
  Liberar e Abrir ficha. (d) Toda mudança mostra o aviso com **Desfazer** por 2,8s (inverso no backend:
  apagar/recriar a emenda com bandeja, posição e perda; liberar/religar). Desfazer que falha mostra o erro e
  recarrega. (e) Escritas pessimistas: linha pontilhada enquanto grava. (f) Movimento em `styles.scss` pela
  tag: desenho 550ms, formigas, alvo 1,35×, pulso 1,4s, tremor 360ms, painel e aviso sobem 10px em 320ms;
  `prefers-reduced-motion` desliga. (h) A dica de uso fica num "?" no canto superior direito (abre com o
  mouse por cima; no toque, ao tocar); sem nada escolhido não há painel e o quadro ocupa a tela inteira (pedido
  do dono, 2026-12-04). O aviso com Desfazer fica embaixo, no meio. (g) Ficha da caixa: "Conectorizado (cada saída vira uma porta)" (só CTO)
  envia `connectorized`; o nome do splitter ganha "· conectorizado". O campo `connectorized` vem do backend
  (RN-24/RN-25 lá; saída de splitter conectorizado não recebe fibra: "Este splitter é conectorizado…").

- **RI-51 Balão centralizado.** Ao selecionar um elemento ou cabo, o mapa desliza (`panBy`, 0,35s) até o
  balão ficar no centro da área livre: o mapa menos `mapInsets` (`core/network/map-panels`): barra superior
  (76px no computador, 68px no celular), ferramentas (60px à esquerda), controles (56px embaixo) e a ficha
  (424px à direita no computador; a gaveta, `SHEET_OPEN` da altura, no celular). Balão maior que a área:
  alinha pelo topo. Só ao trocar de item (atualizações do mesmo item não mexem o mapa). **Um movimento
  só:** a página pede o foco (`MapViewportService.focusSelection`/`fitSelection`) sem voar; o mapa abre o
  balão, mede e voa uma vez até o alvo já corrigido (`takePendingTarget`). Sem balão em 300ms, o serviço
  voa sozinho. Sem pedido de foco, o mapa só desliza o que falta. Conta em `popupPan` (`core/network/popup-pan`).
  Pedido do dono (2026-12-04): balões grandes perto da borda ficavam fora da tela.

- **RI-50 Telas de apoio (entrega 3).** (design `docs/superpowers/specs/2026-12-04-telas-de-apoio-design.md`)
  (a) `/modelos`, `/importar`, `/usuarios`, `/plataforma`, `/plataforma/pessoas` e
  `/plataforma/provedores/:tenantId` são filhas do layout `SupportShell` (`features/shell/`): a mesma
  `app-top-bar` com `solid` (opaca, `sticky`, sem a linha fina) e `mapHelp = false` (Ajuda só com o
  Glossário), e a tela numa coluna de 960px sobre `--gf-surface-2`. A rota do mapa usa `pathMatch: 'full'`;
  fusões fica fora. (b) "Voltar ao mapa" com texto ao lado da marca (no celular, "Mapa"), só com provedor.
  (c) `app-page-header` (`shared/shell/`): título, frase, ações projetadas e volta com texto só em
  subníveis ("Voltar aos provedores" em Pessoas e na Equipe). (d) Modelos sem botão de tema próprio;
  Importar com botões do Material; Provedores sem "Sair" próprio (fica no menu da conta).

## 4. Testes

`npm test` (Vitest). Os serviços da API são testados contra a URL, o método e o corpo exatos de
cada endpoint (`src/testing/api-endpoints.ts`); a tradução de erros cobre servidor desligado,
corpo inválido, valores variáveis e textos desconhecidos.

## 5. Limitações conhecidas

- Sem paginação nem busca por área: o mapa carrega a rede inteira (a Etapa B traz a busca por
  área e o cache).
- Clientes aparecem no mapa, mas o cadastro deles chega na Etapa 5.
- Importação de KMZ/KML depende do endpoint `POST /imports/network` no backend; sem ele, o envio falha. Não há exportação nem importação de clientes.
- A lista completa de elementos do cabo (passagens) é editada na ficha do cabo (Etapa 2).
- Os modelos não ficam vinculados aos elementos: só preenchem o formulário.
- Os tipos gerados marcam quase todos os campos de resposta como opcionais, porque o OpenAPI do
  backend não declara campos obrigatórios nas respostas.
- `npm run api:types` baixa o `openapi-typescript@7.13.0` via `npx` na primeira execução (ele ainda
  não declara suporte ao TypeScript 6 usado no projeto, por isso não está nas dependências).
