# GeoFiber — frontend

Documentação de rede FTTH sobre um mapa. Dois públicos: o **técnico** que documenta a rede e a
**pessoa leiga** que navega por ela. Backend: `C:\Users\Admin\Documents\geofiber-backend`
(Spring, `/api/v1`, erros em ProblemDetail, coordenadas `{longitude, latitude}`).

## Regras de trabalho (do dono do projeto)

- **Sem Git.** Nada de `add`, `commit`, `branch`, `checkout`, `stash` ou worktree; `git status` e
  `git diff` (só leitura) podem. No fim de cada tarefa: listar os arquivos alterados e sugerir a
  mensagem de commit — o dono faz os commits.
- **Documentação junto com o código.** Toda implementação atualiza `docs/SPECS.md`, `docs/GUIA.md`,
  `README.md` e tem design + plano em `docs/superpowers/specs|plans/`. Etapa sem doc não está pronta.
- **TDD:** escrever o teste, ver falhar, implementar, ver passar; rodar a suíte inteira no fim.
- Tipos, situações e enums **seguem o backend**. Se faltar algo no backend, avisar o dono (ele
  implementa lá); não contornar no front.
- Textos de tela em **pt-BR simples**; nenhum código do backend (`START`, `RATIO_1_8`…) aparece na
  tela; pontas A/B só em modo avançado.
- Login obrigatório (`core/auth`): o interceptor põe Bearer e `withCredentials` em toda chamada à API;
  `canEdit` segue `true` (o backend decide o dono). Token só em memória, nunca em storage.

## Comandos

- `npm start` — servidor de desenvolvimento.
- `npx ng build` — build (precisa passar).
- `npx ng test --watch=false` — suíte inteira (Vitest). Um arquivo:
  `npx ng test --watch=false --include caminho/arquivo.spec.ts` (vários `--include` permitidos; use
  globs `*.spec.ts`, não `**`). O builder compila tudo o que os specs alcançam, então um erro de tipo
  em qualquer lugar quebra o teste.
- `npm run api:types` — regenera `src/app/core/api/generated/schema.d.ts` a partir do backend
  rodando em `localhost:8080` com `API_DOCS_ENABLED=true` no `.env` do backend (o Swagger fica
  desligado por padrão); os apelidos ficam em `src/app/core/api/api-types.ts`.
- Ao ler a saída de teste, procurar também **"Unhandled"** (erros soltos não aparecem no resumo).
- No Bash deste ambiente, heredocs com apóstrofo falham: para edições grandes, escrever um script
  Python no scratchpad e rodar com `python -I script.py "$(pwd)"`.

## Stack

Angular 22 (standalone, signals, zoneless, OnPush), Angular Material, Leaflet 1.9 +
leaflet.markercluster (CommonJS liberado no `angular.json`), Vitest via `ng test`, TypeScript 6.

## Onde está cada coisa

| Caminho | O quê |
|---|---|
| `src/app/core/api/` | Cliente HTTP por recurso (`resources/*-api.ts`), tipos gerados, tradução de erros (`error-messages.ts`). |
| `src/app/core/auth/` | `auth-session` (sessão, refresh único, renovação, `/auth/me`, trocar de provedor), `auth.interceptor`, `auth-guards` (`authGuard`, `guestGuard`, `adminGuard`, `tenantGuard`, `platformGuard`, `safeReturnUrl`), `auth-api` (inclui `demoStatus`/`startDemo`), `demo-time`, `jwt` (`tid`, `pa`), `roles`. `core/services/app-reload` recarrega o app na troca. `/plataforma` em `features/platform/` (`platform-store`, `platform-page`, `tenant-form-dialog`; equipe `tenant-team-page` + `tenant-members-api`; `people-page`/`people-store` em `/plataforma/pessoas`). A tela de usuários usa `core/api/resources/members-api` (`MembersApi`/`PasswordResetApi`, padrão `UserApi`). Página `/entrar` em `features/auth/`; `/usuarios` em `features/users/` (`users-store`, `users-page`); diálogos de cadastro e troca de senha em `shared/users/`. |
| `src/app/core/network/` | Regras puras e estado do mapa: `network-catalog` (grupos, funções, situações, estilo das linhas), `map-element`, `network-map-repository` (único ponto que fala com a API para o mapa), `network-map-state` (seleção, busca, filtros), `optical-catalog`, `cable-route`, `box-interior`, `olt-ports`, `customer-rules`, `glossary`, `view-summary`. |
| `src/app/features/network-map/` | Página do mapa e as fichas laterais: `cable-sheet/`, `box-sheet/` (com `fiber-link-dialog`), `olt-sheet/`, `customer-sheet/`; `sheet-support.ts`. |
| `src/app/core/import/` | Importação de KMZ/KML: `network-file` (zip e encoding), `kml-reader`, `import-groups`, `import-match` (duplicados), `import-request` (pedido e ligação de pontas), `import-preview`. |
| `src/app/features/trace/` | Rastreio da fibra: `trace-store` (consulta, sentido, "Voltar"), `trace-sheet`. Regras em `core/network/trace-view` e `trace-map`. |
| `src/app/features/impact/` | Impacto de manutenção: `impact-store` (consulta), `impact-sheet` (clientes por caixa). Regras em `core/network/impact-view`. |
| `src/app/features/network-import/` | Tela `/importar`: `network-import-store` (estado), `network-import-page`, `import-group-row`. |
| `src/app/features/box-splices/` | Fusões e portas `/caixas/:boxId/fusoes` (RI-52): `box-splices-page`, `splice-board` (duas colunas, SVG, arrasto), `port-board` (leque e portas), `waiting-list`, `board-panel` (painel, só com algo escolhido), `board-help` ("?" com a dica), `undo-toast`. Regras em `core/network/{splice-columns,splice-geometry,port-board,fiber-destinations,splice-plan,splice-board}.ts`; arrasto em `shared/common/drag-tracker`; "+ Splitter" em `shared/network/splitter-dialog`; volta ao mapa por `core/services/map-return.ts`. |
| `src/app/shared/map/` | `geo-map` (Leaflet), marcadores, barra de ferramentas, legenda, barra de status ("Detalhes técnicos"). |
| `src/app/shared/shell/` | `app-top-bar` (barra superior translúcida: provedor, busca, Ajuda, Mais, tema, conta; `solid` nas telas de apoio), `app-global-search` (busca por nome; regras em `core/network/global-search.ts`) e `app-page-header` (cabeçalho das telas de apoio). RI-46, RI-50. `features/shell/support-shell` é o layout das telas de apoio. |
| `src/app/shared/network/` | Formulários de OLT, caixa e cliente (`form-support.ts` compartilhado). |
| `src/app/shared/cable/` | Formulário do cabo. |
| `src/app/shared/help/` | Glossário, "?" nos termos, "O que estou vendo?". |
| `src/app/shared/demo/` | `app-demo-banner`: faixa da demonstração no topo do mapa (tempo restante, "Começar de novo"). Tempo em `core/auth/demo-time`. |
| `src/app/shared/common/` | `app-fiber-dot` (bolinha ABNT), `app-occupancy-badge` ("3/12"), `app-sheet-tabs`. |
| `src/app/shared/diagram/` | `app-unifilar-summary` (linha do topo da ficha), `app-diagram-line` (uma emenda). |
| `src/theme/_tokens.scss` | Tokens `--gf-*` (cores `light-dark()`, raios, sombra, fontes) e ponte para `--mat-sys-*`. Nunca `prefers-color-scheme` em estilo. |
| `features/network-map/sheet-frame.scss` | Moldura comum das fichas (topo fixo, corpo rola, 400px / gaveta arrastável < 900px: `appSheetDrag` + `core/network/sheet-drag.ts`). |
| `core/network/{unifilar,occupancy,line-state-style}.ts` | Lados da linha do topo, contas de ocupação, forma da linha por estado. |
| `docs/SPECS.md` | Especificação técnica: módulos (§2) e regras de interface RI-01…RI-25 (§3). |
| `docs/GUIA.md` | Guia de uso para quem opera o sistema. |
| `docs/superpowers/` | Roadmap, designs e planos por etapa. |

## Padrões do código

- Escritas de criar/editar/excluir são **pessimistas** (atualizam a tela após sucesso); arrastar no
  mapa é **otimista** com rollback.
- `MapElement.key` = `olt:id`, `box:id` ou `customer:id`. Grupos visuais: `olt`, `CTO`, `CEO`, `DIO`,
  `customer`.
- Fichas: um store por ficha (`CableSheetStore`, `BoxSheetStore`, `OltSheetStore`) provido pela
  página; `open(id)` / `close()` seguem a seleção; respostas de um item que já foi fechado são
  ignoradas; escritas recarregam a ficha. Só uma ficha aparece por vez.
- Diálogos de formulário salvam sozinhos e fecham com o resultado; enquanto salvam, não fecham
  (`disableClose`). Exclusões sempre pedem confirmação.
- Specs de componentes pesados (Material) usam `describe(..., { timeout: 20000 }, ...)`.
- Mocks de `NotificationService.apiError` devem retornar `parseApiError(error)`.

## Regras do backend que o front respeita

- Porta 1 do splitter é a entrada; saídas = portas 2..N+1 (na tela, saídas 1..N). Splitter em CTO
  cria portas de atendimento automaticamente. Só CTO tem portas de atendimento.
- Pontas padrão: porta PON A; splitter entrada B / saídas A; porta de atendimento B; fusão entrada
  B / saída A; conector exige as duas pontas.
- `PUT` de porta do splitter substitui a atenuação → reenviar a atual. Sem `fiberId` = desliga.
- Fibra só vira rompida/reservada se estiver livre; "ocupada" é automático.
- Estrutura do cabo (`POST /cables/{id}/structure`): soma das capacidades dos tubos ≤ fibras do cabo.
- Cliente cancelado não envia `servicePortId` (o backend libera a porta). Porta do cliente precisa
  estar livre e ter origem de sinal. Código de contrato é único.
- OLT: placa + porta é única por OLT.

## Situação (2026-11-20)

Roadmap em `docs/superpowers/specs/2026-11-19-frontend-roadmap-design.md`. Decisões fixas: escala
"A" agora (canvas + cluster), "B" (busca por área + cache) quando o backend tiver; **rastreio de
fibra adiado**; modelos de rede são atalhos locais.

**Visual "Esquema Unifilar":** executado pelo plano
`docs/superpowers/plans/2026-11-20-redesign-unifilar-app.md` (Tasks 1–14; design em
`docs/superpowers/specs/2026-11-20-redesign-unifilar-app-design.md`, RI-26…RI-31 no SPECS). O plano
antigo `2026-11-20-visual-redesign-unifilar.md` foi substituído (commits dele: `77906cb`, `2407fab`,
`c6b62c9`, `93a955b`, `156a534`). Tokens `--gf-*` em `src/theme/`, tema pela
classe `html.dark-theme`, fichas com linha "chega → elemento → sai" + abas, diagrama por emenda,
ocupação "ocupado/total", foco no mapa. O tema escuro muda só a interface: o mapa fica em ruas
(OpenStreetMap) ou satélite; as camadas do CARTO saíram porque passaram a exigir chave.

- **Etapa 0–1:** fundação e mapa ligado à API ✅ (OLTs, caixas, clientes, cabos; criar, editar, mover,
  excluir; legenda, busca, filtros, tema escuro).
- **Etapa 2:** ficha do cabo ✅ (lista de elementos editável, destaque no mapa, tubos e fibras).
- **Etapa 3:** ficha da caixa ✅ (bandejas, fusões, conectores, splitters, portas de atendimento).
  - **Diagrama de fusões** ✅ etapa 1 `/caixas/:boxId/fusoes` (plano `docs/superpowers/plans/2026-11-21-diagrama-de-fusoes.md`,
    design `2026-11-20-diagrama-de-fusoes-design.md`, RI-32/33): lista por cabo, gaveta, emenda por dois
    toques; substituiu a tela de bandejas. Etapa 2 (desenho
    clássico no computador) pendente.
- **Etapa 4:** ficha da OLT (portas PON por placa, criação em lote, ligar fibra).
- **Etapa 5:** clientes (cadastro pelo mapa, CTO mais próxima, porta livre com sinal, situação,
  histórico).
- **Etapa 6:** ajuda para leigos (glossário, "?" nos termos, "O que estou vendo?").
- **Segurança, etapa 1** ✅ (design `docs/superpowers/specs/2026-11-21-seguranca-frontend-design.md`,
  plano `docs/superpowers/plans/2026-11-21-seguranca-frontend.md`, RI-38, GUIA "Entrar e sair"): login,
  sessão em memória, refresh único, renovação, logout, guardas, 401/403, cadastro de usuário.
  **Etapa 2** ✅ gerenciar usuários `/usuarios` (design
  `docs/superpowers/specs/2026-11-21-gerenciar-usuarios-design.md`, plano
  `docs/superpowers/plans/2026-11-21-gerenciar-usuarios.md`, RI-39, GUIA "Gerenciar usuários"): lista,
  desativar/reativar, trocar senha, cadastrar. Nome de quem
  entrou espera `GET /auth/me`.

**Importação de KMZ/KML** (design `docs/superpowers/specs/2026-11-20-importar-kmz-design.md`, plano
`docs/superpowers/plans/2026-11-20-importar-kmz.md`, RI-35, GUIA): leitura, agrupamento, duplicados,
pedido, serviço, store, tela `/importar`, prévia no mapa. Depende do endpoint
`POST /imports/network` no backend (o dono implementa; contrato no design). Backend publicado; `npm run api:types` feito e `core/api/import-types.ts` usa os tipos gerados.

**Rastreio da fibra** (design `docs/superpowers/specs/2026-11-20-rastreio-fibra-design.md`, plano
`docs/superpowers/plans/2026-11-20-rastreio-fibra.md`, RI-36, GUIA): endpoint `GET /trace/{kind}/{id}`
já publicado no backend; front implementado (ficha, store, marcadores vermelhos no mapa, entradas
na caixa, splitter, fibra, emenda e `?trace=`). Página do mapa e entradas sem spec
próprio (Leaflet não roda no jsdom); conferido no navegador.

**Impacto de manutenção** (design `docs/superpowers/specs/2026-11-20-impacto-manutencao-design.md`, plano
`docs/superpowers/plans/2026-11-20-impacto-manutencao.md`, RI-37, GUIA): endpoints
`GET /impact/{cables|boxes|olts}/{id}` publicados no backend; front implementado (ficha, store, marcadores
por tipo no mapa, traçado roxo do cabo alvo, entradas no cabo, caixa e OLT). A página do
mapa não tem spec (Leaflet não roda no jsdom); conferido no navegador.

**Ajustes do mapa no celular e excluir pela ficha** (design `docs/superpowers/specs/2026-11-22-ajustes-mapa-celular-design.md`,
plano `docs/superpowers/plans/2026-11-22-ajustes-mapa-celular.md`, RI-40, GUIA "Como usar o mapa"): ⋮ → Excluir
nas fichas de caixa/OLT/cabo, painel lateral começa recolhido, ajuda some com ficha aberta no celular,
"Toque aqui para editar" no balão, foco acima da gaveta, gaveta arrastável (`core/network/sheet-drag`,
`shared/common/sheet-drag.directive`), faixa "Criar …" (`shared/map/create-banner`).

**Conferido no navegador e aprovado pelo dono (2026-11-22):** redesign Unifilar, diagrama de fusões,
segurança (etapas 1 e 2), importação KMZ/KML, rastreio, impacto e ajustes do mapa no celular; tudo
commitado pelo dono.

**Ajustes finais antes do teste com técnico** (design `docs/superpowers/specs/2026-11-22-ajustes-finais-teste-design.md`,
plano `docs/superpowers/plans/2026-11-22-ajustes-finais-teste.md`, RI-41): "Escolher no mapa" não perde a
lista ao clicar noutro cabo, ficha da caixa recarrega após "Editar dados", trocar a ponta limpa a fibra,
vértice a ≤ 6px conta como o mesmo, progresso do lote de portas PON, reclicar o cabo em "Mover cabo" não
busca de novo. Roteiro do teste: `docs/ROTEIRO-TESTE-USABILIDADE.md`. Commitado (`a34c007`). Próximo passo: o dono
testa com um técnico; as anotações viram a próxima rodada de ajustes.

**Revisão de vazamentos antes de publicar** (2026-11-22, RI-42, README "Publicar"): balões de impacto e de
quebra do rastreio escapam o texto (`plainPopup`); build de produção com `environment.prod.ts` (`/api/v1`
no mesmo endereço) e sem source maps; mensagem do `429` no login. No backend (a pedido do dono): Swagger
desligado por padrão (`API_DOCS_ENABLED`) e limite de 5 logins errados em 15 min (`LoginAttemptLimiter`).
Commitado (`a34c007`).

**Painel lateral no celular** (2026-11-23, design `docs/superpowers/specs/2026-11-23-painel-lateral-celular-design.md`,
plano `docs/superpowers/plans/2026-11-23-painel-lateral-celular.md`, RI-43): abaixo de 900px, recolhido é só o
☰ flutuante (a barra de ferramentas desce para `top: 60px`); aberto fica por cima do mapa e tocar fora fecha.
Commitado (`a34c007`).

**Zoom alto do mapa** (2026-11-24, RI-31): camadas com `maxZoom` 20 e `maxNativeZoom` (ruas 19, satélite 17); o fundo não some nem mostra "Map data not yet available". Commitado (`bed9af8`).

**Vários provedores** (2026-11-25, design `docs/superpowers/specs/2026-11-24-varios-provedores-design.md`,
planos `geofiber-backend/docs/superpowers/plans/2026-11-24-varios-provedores.md` e
`docs/superpowers/plans/2026-11-24-varios-provedores-front.md`, RI-44, GUIA "Provedores"; branch
`feature/multi-tenant` nos dois repositórios): backend com `tenant`/`tenant_membership`, `@TenantId` +
Row Level Security, `/auth/me`, `/auth/switch-tenant`, usuários por provedor, `/platform/tenants`.
Front: sessão com provedor, troca pelo menu da conta, mudar papel, `/plataforma` com a equipe de
cada provedor e Pessoas (todas as contas: bloquear, trocar senha) — design
`docs/superpowers/specs/2026-11-25-equipes-e-pessoas-design.md`, plano `docs/superpowers/plans/2026-11-25-equipes-e-pessoas.md`. Commitado (front `a34c007`, back
`a690b71`; enviados na branch `feature/multi-tenant`, PR para `develop` feito pelo dono).

**Demonstração** (2026-12-03, plano `docs/superpowers/plans/2026-12-03-demonstracao.md`, design
`docs/superpowers/specs/2026-11-24-varios-provedores-design.md`, RI-45, GUIA "Demonstração", README
"Publicar"): `GET /demo` e `POST /demo/sessions`; "Experimentar sem cadastro" em `/entrar` (só com
`DEMO_ENABLED=true` no backend), faixa "Demonstração · os dados somem em N h" no mapa com "Começar de
novo", sessão vencida cai em `/entrar?demo=fim`. Não commitado. Falta conferir no navegador (dono).
Próximo: orçamento óptico etapa 1.

**Interface principal, entrega 1** (2026-12-04, origem `Refactor_Interface.md`; design
`docs/superpowers/specs/2026-12-03-interface-principal-design.md`, plano
`docs/superpowers/plans/2026-12-04-interface-principal.md`, RI-46, GUIA "Como usar o mapa" e
"Atendimento"): painel lateral saiu; barra superior translúcida com busca global, Ajuda, Mais e conta;
mapa em tela cheia; fileira de ações com texto nas fichas ("Ver clientes afetados", "Ver fusões",
"Rastrear sinal"); "Voltar ao passo anterior"/"Voltar à ficha", "Manter contrato", "Filtrar a lista";
barra de situação com "Detalhes técnicos"; tokens `--gf-chrome-*`, `--gf-brand-*`, `--gf-unifilar-*`
(congelados). Paleta escolhida para a Etapa 2: **Petróleo**. Não commitado; falta conferir no navegador
(dono). Backend com cabos afetados no impacto (`cables`, `totals.cables`) e `GET /impact/olt-ports/{id}`
(`OLT_PORT`) feito a pedido do dono em 2026-12-04 (RT-13 lá; tipos gerados); **falta no front**: "Ver clientes
afetados" na porta da OLT e desenhar os cabos afetados (design §8).
Próximas: entrega 2 (controles do mapa, cabos mais limpos, §7.2 do design), entrega 3 (telas de apoio),
Etapa 2 (Impeccable: paleta, tipografia, identidade dos botões) e Etapa 3 (animações).

**Identidade visual Petróleo — Etapa 2** (2026-12-04, design
`docs/superpowers/specs/2026-12-04-identidade-visual-petroleo-design.md`, plano
`docs/superpowers/plans/2026-12-04-identidade-visual-petroleo.md`, RI-47, `DESIGN.md` "Paleta da interface"):
escala `--gf-brand-*` em Petróleo, botões "Tonal" (escolha do dono entre 3 opções), Plex mantida com
títulos 600 e dicas de 13px, barra com tom petróleo, `gf-danger`. Não commitado; falta conferir no
navegador (dono). Próximas: entrega 2, entrega 3 e Etapa 3 (animações).

**Animações — Etapa 3** (2026-12-04, design `docs/superpowers/specs/2026-12-04-animacoes-design.md`, plano
`docs/superpowers/plans/2026-12-04-animacoes.md`, RI-48): entradas de fichas e painéis por `@starting-style`
em `styles.scss`, gaveta que desliza ao fechar e fecha com puxão rápido (`SHEET_FLICK`), faixa "Criar …";
tokens `--gf-ease-*`. `DESIGN.md` reescrito no formato do Impeccable (`/impeccable document`, mesclado) com
`.impeccable/design.json`. Não commitado; falta conferir no navegador (dono), principalmente no celular.

**Controles do mapa e cabos limpos — entrega 2** (2026-12-04, design
`docs/superpowers/specs/2026-12-04-controles-e-cabos-design.md`, plano
`docs/superpowers/plans/2026-12-04-controles-e-cabos.md`, RI-49, GUIA "Como usar o mapa"): ferramentas de
edição à esquerda; `shared/map/map-controls` (camadas, legenda, localização, enquadrar, zoom) no canto
inferior direito com legenda/camadas ao lado (uma de cada vez, `core/network/map-panels`); legenda fechada no
celular; cabos com 3 espessuras, contorno branco e pontinhos nas caixas (`core/network/cable-stops`, zoom ≥ 16).
Não commitado; falta conferir no navegador (dono), e a captura do celular depois da última correção de altura
(o limite de demonstrações por hora barrou). Próxima: entrega 3 (telas de apoio).

**Telas de apoio — entrega 3** (2026-12-04, design `docs/superpowers/specs/2026-12-04-telas-de-apoio-design.md`,
plano `docs/superpowers/plans/2026-12-04-telas-de-apoio.md`, RI-50, GUIA "Como usar o mapa"): layout de rota
`features/shell/support-shell` (barra `solid`, "Voltar ao mapa", coluna de 960px) como pai de `/modelos`,
`/importar`, `/usuarios` e `/plataforma/...`; cabeçalho `shared/shell/page-header`. Não commitado; falta
conferir no navegador (dono), incluindo o dono da plataforma sem provedor (não dá para entrar assim pela
demonstração).

**Ajustes pedidos depois das entregas** (2026-12-04): barra de controles horizontal no canto inferior
esquerdo (não se move com a ficha), cliques nos cabos de volta (painéis dos pontinhos e do contorno sem
`pointer-events`) e balão centralizado na área livre ao selecionar (RI-51, `core/network/popup-pan`,
`mapInsets`). Não commitado.

**Fusões e portas por arrastar** (2026-12-04, design `docs/superpowers/specs/2026-12-04-fusoes-e-portas-design.md`,
plano `docs/superpowers/plans/2026-12-04-fusoes-e-portas.md`, RI-52, GUIA "Fusões e portas da CTO"): etapa 2 do
diagrama de fusões. Duas colunas com arrastar e soltar (ou dois toques), aba Portas da CTO com o leque do splitter
conectorizado, "Aguardando instalação" e "+ Splitter", aviso com Desfazer em toda mudança; ficha da caixa com
"Conectorizado". Saíram `fiber-list`, `fiber-drawer`, `splice-detail` e `spliceFibers`/`deleteSplice` do store.
Backend com `connectorized` no splitter (RN-24/RN-25, migração V13; feito a pedido do dono em 2026-12-04, não
commitado no backend); `npm run api:types` feito, `SplitterKind` saiu. Conferido no navegador (Edge, demonstração, 390×844 e 1440×900, tema escuro):
emendar arrastando, Desfazer, leque. Não deu para conferir: arrastar cliente (a demonstração não tem cliente sem
porta) e rolar a coluna com o dedo (12 fibras cabem sem rolar). Não commitado.

Testes: 135 arquivos / 848 passando; build ok.

### Decisões tomadas sem o dono (revisar se algo incomodar)

- Nome na tela (pedido do dono, 2026-12-04): **"Geo Fiber"**, separado — títulos das abas, barra superior, tela de entrada,
  mensagem de servidor fora do ar e `docs/GUIA.md`. Código, pacotes, repositórios, README e o Swagger do backend seguem "GeoFiber".

- Erro do servidor ao salvar a lista do cabo mantém o rascunho aberto.
- Um único diálogo de fibras serve fusão, conector, splitter e porta; sempre envia a ponta explícita.
- Posição do cliente vem do clique no mapa e não é editável no formulário.
- O balão do cabo usa a lista carregada pela ficha (uma requisição só).
- Unifilar: painel lateral de 400px no computador; gaveta embaixo só no celular.
- Unifilar: gaveta do celular arrastável: abre com 35%, vai livremente até 90%, soltar abaixo de 20% fecha (pedido do dono em 2026-11-22; antes era 60dvh fixo).
- Unifilar: destaque verde mais escuro (`#177a54`) para botões/aba ativa no claro; `#1f9d6b` fica como situação "normal".
- Unifilar: duas cores novas de situação, `info` (azul, instalado/ocupado) e `inactive` (cinza).
- Unifilar: fontes IBM Plex Sans + IBM Plex Mono.
- Unifilar: traços distintos para planejado, reservado, desativado e rompido.
- Unifilar: situação numa linha abaixo do nome; "Editar dados" vira botão de ícone no cabeçalho.
- Fusões: fibra de cabo que passa pela caixa, no "abrir cabo", mostra a ponta B (chega) e, se livre, a A.
- Fusões: o nome curto da emenda é "CABO-01 Verde·2" = cabo, cor do tubo, número da fibra no tubo.
- Fusões: a consulta usa o nome completo já existente ("CABO-01, tubo 1 (Verde), fibra 2 (Amarelo)").
- Fusões: "Abrir ficha do cabo" (cabo sem fibras) volta ao mapa com o cabo selecionado.
- Fusões: "+ bandeja" mostra as capacidades em botões (6/12/24/36/48), sem menu.
- Mapa: barra de ferramentas em coluna fina (40px, botões de 34px) e painel lateral expandido com 232px (RI-34).
- Mapa: listras com zoom do navegador ≠ 100% vinham do `plus-lighter` do Leaflet 1.9.4; `styles.scss` usa blocos de 257px com mistura normal (conferido em 50%, 67%, 100% e 125%).
- Mapa: escolha de tipo vira popup de 216px ao lado da barra. Escala do Leaflet no canto inferior direito; a barra de controles (horizontal, pedido do dono para não se mover com a ficha aberta) fica no canto inferior esquerdo (RI-49).
- Entrega 2 (2026-12-04): sem o serviço `map-palette` (cores dos cabos não mudam com o tema; seguem em `CABLE_ROLES`); cores dos tipos mantidas; pontinhos deduzidos pela posição (vértice a ≤ 1 m de caixa/OLT).
- Fusões e portas (2026-12-04): seletores das colunas com `<select>` nativo (como na Importação); com o ponto a
  56px da borda só o número cabe por fora: o nome da cor vai no `aria-label`/`title` e "→ Cabo 03…" do lado de
  dentro; "Rastrear sinal" mantido no painel da emenda; toque em fibra ligada a splitter só mostra o aviso com o
  destino; a rede só é carregada por link direto na CTO.
- Fusões e portas (pedido do dono, 2026-12-04): a dica foi para um "?" no canto superior direito que abre no
  hover (no toque, ao tocar); sem nada escolhido não há painel e o quadro usa a tela inteira (sem largura
  máxima; a coluna cresce até a altura da tela). Aviso com Desfazer fixo embaixo, no meio.
- Unifilar: `.impecable.md` não foi renomeado nem apagado (regras consolidadas no spec e no `DESIGN.md`).

- Interface (2026-12-04): barra superior fina (28px, só ícones) no computador com mouse, cresce para 64px no hover/foco/menu aberto, por cima do mapa (fichas alinhadas à altura fina). Telas de toque sem mudança.
- Etapa 2 (2026-12-04): secundário tonal feito por CSS global sobre `mat-stroked-button` (sem trocar templates); dicas (`body-small`) subiram para 13px; logo da barra em `brand-2`.
- Etapa 3 (2026-12-04): animações pela tag do componente em `styles.scss` (sem editar templates nem estourar o orçamento de 4 kB das fichas); saída das fichas instantânea; legenda também anima ao abrir a página.
- Barra superior e menus (pedido do dono, 2026-12-04, RI-48 e/f): o conteúdo da barra cresce junto com ela e
  os menus abrem crescendo a partir do botão (animação própria, pois o Material desliga a dele com "reduzir
  movimento"). O Windows do dono está com "Efeitos de animação" desligado (liga "reduzir movimento" no
  navegador): a barra anima igual nesse modo (antes mudava na hora e piscava ao abrir um menu); os menus só
  esmaecem. Apertar a barra a segura cheia por 500ms (`pressed`) e os botões dela ignoram o
  `_mat-animation-noopable` do Material, senão davam um "tilt" ao abrir um menu.
- Usuários: entrada só no painel lateral (como Importar KMZ/KML); saiu do menu de conta para não duplicar. Como o painel agora começa recolhido, Importar e Usuários também aparecem como ícones no painel recolhido.
- Mapa (2026-11-22): a ajuda ("O que estou vendo?", "Glossário") some com ficha aberta só no celular; no computador fica.
- Mapa (2026-11-22): menu ⋮ das fichas só com "Excluir"; a faixa "Criar …" vale para elemento e cabo ("Criar cabo de distribuição").
- Mapa (2026-11-22): entrar na criação (elemento ou cabo) tira a seleção; rastreio e impacto abertos continuam.
- Mapa (2026-11-22): o X da janela de escolha do tipo só fecha a janela (a faixa "Criar …" fica); o X da faixa ou ESC encerra a criação.
- Importação: selects nativos (`<select>`) em vez de `mat-select`: testes diretos e acessível; visual igual.
- Importação: a prévia mostra só itens novos e movidos escolhidos (iguais e ignorados ficam de fora).
- Importação: pedido sem nada a importar é bloqueado com mensagem, não enviado.
- Importação: só erro 409 recarrega a rede; outros erros mantêm o rascunho.
- Importação: no jsdom o mapa é substituído por um stub nos testes da página (o Leaflet não roda ali).

### Pendências conhecidas (menores)

- Legenda não edita/exclui clientes (isso é feito na ficha do cliente).
- Rollback de arrasto compara só a posição; arrastos do mesmo elemento podem chegar fora de ordem.
- Modelos "CEO 24 emendas" migrados não têm `trayCapacity`.
