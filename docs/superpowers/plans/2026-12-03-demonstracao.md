# Demonstração ("Experimentar sem cadastro") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Visitante entra sem cadastro num provedor de demonstração só dele, com uma rede de exemplo pronta, que some em 24 h.

**Architecture:** Backend ganha `GET /demo` e `POST /demo/sessions` (públicos), que criam um provedor
`SANDBOX` com usuário visitante e montam a rede de exemplo **pelos services** (como o visitante, sob
RLS); uma tarefa agendada apaga sandboxes vencidos. O front mostra o botão em `/entrar`, uma faixa no
mapa com o tempo restante e "Começar de novo", e um aviso quando a demonstração termina.

**Tech Stack:** Spring Boot 4.1 / Hibernate 7 / PostgreSQL+PostGIS (RLS) / JUnit + Testcontainers;
Angular 22 (signals, zoneless, OnPush) / Vitest.

**Spec:** `docs/superpowers/specs/2026-11-24-varios-provedores-design.md`, seções "Demonstração
(backend)" e "Frontend" (item Demonstração), objetivo 6 e antiobjetivo "demonstração que estraga a dos
outros". O núcleo de vários provedores já está pronto (branch `feature/multi-tenant`).

## Global Constraints

- **Sem Git** (regra do dono, nos dois repositórios): nada de `add`/`commit`/`branch`. No fim de cada
  parte, listar os arquivos e sugerir a mensagem de commit. PRs são do dono, para `develop`.
- TDD: teste primeiro, ver falhar, implementar, ver passar; suíte inteira no fim de cada parte.
- Backend: código em inglês, textos ao usuário em pt-BR; schema só via Flyway (esta etapa **não**
  precisa de migração: `tenant.kind`/`expires_at` já existem); erros por `ServiceErrors`/
  `ResponseStatusException` → ProblemDetail.
- Ligado por `DEMO_ENABLED` (propriedade `geofiber.demo.enabled`, padrão `false`).
- Sandbox: provedor `kind = SANDBOX`, nome `"Demonstração"`, `expires_at` = agora + **24 h**; visitante
  `visitante-<8 hex>@demo.geofiber`, nome `"Visitante"`, senha aleatória (ninguém conhece), vínculo `ADMIN`.
- Limites: **5 sessões por IP por hora** → `429` "Muitas demonstrações abertas deste endereço. Espere
  uma hora e tente de novo."; **50 sandboxes ativos** → `503` "A demonstração está cheia agora. Tente
  de novo mais tarde.". Demonstração desligada → `404`.
- A resposta de `POST /demo/sessions` é **igual à do login** (`TokenResponse` + cookie de refresh).
- Front: textos pt-BR simples, nenhum código do backend na tela (`SANDBOX` nunca aparece); token só
  em memória.
- Textos de tela fixos: botão **"Experimentar sem cadastro"**; faixa **"Demonstração · os dados somem
  em N h"** (abaixo de 1 h: **"em menos de 1 h"**) com botão **"Começar de novo"**; aviso no login
  **"A demonstração terminou. Comece outra."**.

## Decisões deste plano (minhas, para o dono revisar)

- "Começar de novo" pede confirmação ("Os dados desta demonstração serão perdidos.") e cria um sandbox
  novo; o antigo fica até vencer (a limpeza leva). **Mudado na revisão final:** o backend apaga o antigo
  depois que o novo abre (RN-42 do backend), para cumprir a mensagem e não gastar uma das 50 vagas.
- A faixa é um aviso no topo do **mapa** (mesmo lugar e estilo da faixa "Criar …"); some enquanto a
  faixa "Criar …" está aberta. Não vai para o shell do app porque todas as páginas usam `100dvh`.
- Sessão de demonstração que cai (401 sem refresh) leva a `/entrar?demo=fim` em vez de `?expirou=1`.
- Entrar na demonstração recarrega o app em `/` (mesmo caminho da troca de provedor).
- Rede de exemplo em volta do centro padrão do mapa (`-23.5505, -46.6333`), nomes sintéticos.

## Review Focus

1. **Sandbox de um visitante visível a outro** — dois `POST /demo/sessions` seguidos: o segundo não vê
   nada do primeiro (teste em Task B4).
2. **Visitante não consegue editar a rede de exemplo** (regra "só o criador altera") — o seeder precisa
   rodar como o visitante; `PUT` numa caixa semeada responde 200 (Task B4).
3. **Seeder falha no meio** — não pode sobrar provedor vazio nem usuário órfão: o provedor e o
   visitante são apagados e o erro sobe como 500 (Task B4).
4. **Limpeza apaga provedor de verdade ou usuário que também está em outro provedor** — só `SANDBOX`
   vencido, e só usuários sem nenhum outro vínculo (Task B5).
5. **Sessão vencida no meio do uso** — o próximo pedido dá 401, o front cai em `/entrar?demo=fim` com o
   aviso, e o botão aparece de novo (Tasks F2/F3).

---

## Parte 1 — Backend (`C:\Users\Admin\Documents\geofiber-backend`)

Pacote base `com.geofiber.geofiber_backend`. Comando de teste:
`./gradlew test --tests "<classe>"`; suíte: `./gradlew test` (Docker ligado).

### Task B1: Ligar/desligar e `GET /demo`

**Files:**
- Create: `services/demo/DemoSettings.java`, `controllers/demo/DemoController.java`,
  `dto/demo/DemoStatusResponse.java`
- Modify: `src/main/resources/application.properties`, `security/SecurityConfig.java:44`,
  `src/test/.../support/IntegrationTest.java` (propriedade `geofiber.demo.enabled=true`)
- Test: `src/test/.../demo/DemoStatusIT.java`, `src/test/.../demo/DemoControllerTest.java`

**Interfaces:**
- Produces: `DemoSettings` (`@Component`, `boolean enabled()`; lê `geofiber.demo.enabled`);
  `record DemoStatusResponse(boolean enabled)`; `DemoController` em `/api/v1/demo` (`@Tag`
  "Demonstração").

- [ ] **Step 1: testes**
  - `DemoStatusIT.statusIsPublicAndEnabledInTests`: `GET /api/v1/demo` sem token → 200, `$.enabled == true`.
  - `DemoControllerTest.disabledReportsFalseAndRefusesSessions` (unitário, `new DemoController(new
    DemoSettings(false), mock(DemoService))`): `status().enabled()` é `false`; `start(...)` lança
    `ResponseStatusException` 404 e não chama o service.
- [ ] **Step 2:** rodar os dois → falham (classes não existem).
- [ ] **Step 3:** implementar. `application.properties`: `geofiber.demo.enabled=${DEMO_ENABLED:false}`.
  `SecurityConfig`: `/api/v1/demo` e `/api/v1/demo/sessions` em `permitAll`. `IntegrationTest`: adicionar
  `"geofiber.demo.enabled=true"` ao `@TestPropertySource` (mesmo contexto para todos os ITs; o caso
  desligado é coberto pelo teste unitário). O `POST` entra na Task B4; aqui o controller já recebe o
  `DemoService` (crie a classe vazia com `AuthTokens start(String remoteAddress)` lançando
  `UnsupportedOperationException`).
- [ ] **Step 4:** rodar → passam.

### Task B2: Limite por endereço

**Files:**
- Create: `services/demo/DemoSessionLimiter.java`
- Test: `src/test/.../services/demo/DemoSessionLimiterTest.java`

**Interfaces:**
- Produces: `DemoSessionLimiter` (`@Component`) com `MAX_PER_HOUR = 5`, `WINDOW = Duration.ofHours(1)`,
  `boolean tryAcquire(String remoteAddress)` (registra e devolve `true` se ainda cabe), `void clear()`;
  construtor de teste `DemoSessionLimiter(Supplier<Instant> now)` (mesmo padrão de `LoginAttemptLimiter`).

- [ ] **Step 1: testes** — `fiveAllowedSixthRefused` (6 chamadas no mesmo instante: 5×`true`, 1×`false`);
  `windowSlides` (5 às 10:00, a 6ª às 11:00:01 → `true`); `addressesAreIndependent`; `nullAddressCountsAsOneKey`.
- [ ] **Step 2:** rodar → falham.
- [ ] **Step 3:** implementar com `ConcurrentHashMap<String, Deque<Instant>>` (janela deslizante),
  descartando instantes mais velhos que `WINDOW` a cada chamada; mesma poda acima de 10 000 chaves do
  `LoginAttemptLimiter`. Em memória, por instância (documentar como no login).
- [ ] **Step 4:** rodar → passam. Adicionar `demoSessionLimiter.clear()` ao `@BeforeEach` do `IntegrationTest`.

### Task B3: Rede de exemplo (`DemoNetworkSeeder`)

**Files:**
- Create: `services/demo/DemoNetworkSeeder.java`
- Test: `src/test/.../demo/DemoNetworkSeederIT.java`

**Interfaces:**
- Consumes: os services de rede existentes (`OltService`, `OltPortService`, `BoxService`,
  `CableService`, `CableAttachmentService`, `CableStructureService`, `FiberService`, `TrayService`,
  `SpliceService`, `SplitterService`, `ServicePortService`, `CustomerService`).
- Produces: `@Component DemoNetworkSeeder` com `@Transactional void seed()`. **Pré-condição:** chamado
  com `TenantContext` e `SecurityContextHolder` já preenchidos (provedor e usuário visitante); quem
  preenche é o `DemoService` (Task B4).

Rede (coordenadas `longitude, latitude`; todas as fibras pelos services, nada direto no banco):

| Elemento | Dados |
|---|---|
| OLT "OLT Central" | `(-46.6340, -23.5500)`, `usageStatus ACTIVE`; portas PON placa 1 porta 1 e placa 1 porta 2 |
| CEO "CEO-01" | `(-46.6320, -23.5490)`; bandeja 1 com 12 posições; splitter 1x8 balanceado, `createServicePorts=false` |
| CTO "CTO-01", "CTO-02", "CTO-03" | `(-46.6305, -23.5480)`, `(-46.6290, -23.5472)`, `(-46.6275, -23.5465)`; splitter 1x8 balanceado em cada (portas de atendimento automáticas) |
| Cabo "Tronco 01" | `FEEDER`, 12 fibras (estrutura: 1 tubo de 12), traçado OLT→CEO-01, START OLT / END CEO-01 |
| Cabo "Distribuição 01" | `DISTRIBUTION`, 12 fibras (1 tubo de 12), traçado CEO-01→CTO-01→CTO-02→CTO-03, START CEO-01 / PASS_THROUGH CTO-01, CTO-02 / END CTO-03 |

Ligações (fibra *n* = número absoluto no cabo):
- PON 1 ← Tronco fibra 1 (A); entrada do splitter da CEO ← Tronco fibra 1 (B).
- Saídas 1, 2, 3 do splitter da CEO ← Distribuição fibras 1, 2, 3 (A); entrada do splitter da CTO-0*n* ←
  Distribuição fibra *n* (B).
- PON 2 ← Tronco fibra 2 (A); **fusão** na CEO-01, bandeja 1: Tronco fibra 2 (B) → Distribuição fibra 5 (A).
  A ponta B da fibra 5 fica solta: o rastreio a partir dela mostra quebra.
- Distribuição fibra 6 marcada `BROKEN` (`FiberService.updateStatus`).
- 15 clientes "Cliente 01".."Cliente 15", contrato `DEMO-001`..`DEMO-015`, perto da sua CTO (±0.0004):
  CTO-01 portas 1–6 (porta 5 `BLOCKED`), CTO-02 portas 1–5 (porta 4 `BLOCKED`), CTO-03 portas 1–2
  `ACTIVE` + 2 `CANCELLED` **sem** `servicePortId`.

- [ ] **Step 1: testes** (`DemoNetworkSeederIT`, rodando `seed()` dentro de `TenantContext.runAs(tenantId, …)`
  com o admin do `IntegrationTest` no `SecurityContextHolder`; limpar o contexto no `finally`):
  - `seedsWholeNetwork`: via API com `token`: `GET /olts` 1 item; `/boxes` 4 (1 CEO, 3 CTO); `/cables` 2;
    `/customers` 15, com 2 `BLOCKED` e 2 `CANCELLED`.
  - `ponTwoTraceShowsBreak`: `GET /api/v1/trace/FIBER/{Tronco fibra 2}?direction=DOWNSTREAM` →
    `$.status == "BROKEN"`.
  - `ponOneReachesCustomers`: `GET /api/v1/trace/FIBER/{Tronco fibra 1}?direction=DOWNSTREAM` →
    `$.status == "REACHED_CUSTOMERS"`.
  - `brokenFiberIsMarked`: fibra 6 da Distribuição com `status == "BROKEN"`.
- [ ] **Step 2:** rodar → falham.
- [ ] **Step 3:** implementar `seed()` só com chamadas aos services (DTOs de request existentes); métodos
  privados por bloco (`olt()`, `boxes()`, `cables()`, `wiring()`, `customers()`).
- [ ] **Step 4:** rodar → passam.

### Task B4: `POST /demo/sessions`

**Files:**
- Modify: `services/demo/DemoService.java` (da B1), `controllers/demo/DemoController.java`,
  `services/auth/AuthService.java`, `repositories/tenant/TenantRepository.java`,
  `controllers/errors/ApiExceptionHandler.java` só se o 503 não sair como ProblemDetail
- Test: `src/test/.../demo/DemoSessionIT.java`

**Interfaces:**
- Consumes: `TenantService.create(name, SANDBOX, expiresAt, new NewAdmin(...))`, `DemoNetworkSeeder.seed()`,
  `DemoSessionLimiter.tryAcquire`, `DemoSettings.enabled()`.
- Produces:
  - `AuthService`: `public AuthTokens issueFor(UUID userId, UUID tenantId)` — `findActive` (senão 401) e `issue(...)`.
  - `TenantRepository`: `long countByKindAndExpiresAtAfter(TenantKindEnum kind, Instant now)`.
  - `DemoService`: `public AuthTokens start(String remoteAddress)`; constantes `TTL = Duration.ofHours(24)`,
    `MAX_ACTIVE = 50`, e as duas mensagens da seção Global Constraints.
  - `DemoController.POST /api/v1/demo/sessions` → mesma resposta do login (reusar o `withCookie` do
    `AuthController`: tornar `static` package-private num helper `controllers/auth/AuthCookies` usado
    pelos dois).

Ordem em `start` (sem `@Transactional` na classe; cada passo na sua transação, porque o RLS liga no
começo da transação conforme o `TenantContext`):
1. desligado → 404; `tryAcquire` falso → 429; `countByKindAndExpiresAtAfter(SANDBOX, now) >= 50` → 503.
2. `tenantService.create("Demonstração", SANDBOX, now + TTL, admin visitante)`.
3. Com `TenantContext.runAs(tenant)` e `SecurityContextHolder` = `AuthenticatedUser(visitante, tenant,
   ADMIN, false)` → `seeder.seed()`; restaurar o contexto de segurança no `finally`.
4. Falha no passo 3 → apagar o provedor e o visitante (mesma rotina da Task B5, extraída para
   `DemoCleanup.remove(UUID tenantId)`; se a B5 ainda não existir, criar aqui) e relançar.
5. `authService.issueFor(visitante, tenant)`.

- [ ] **Step 1: testes** (`DemoSessionIT`):
  - `startsSandboxWithNetwork`: `POST /api/v1/demo/sessions` → 200, `accessToken` presente, `Set-Cookie`
    `geofiber_refresh`; com o token: `GET /auth/me` → `tenant.kind == "SANDBOX"`, `tenant.name ==
    "Demonstração"`, `expiresAt` entre agora+23h59 e agora+24h01, `role == "ADMIN"`; `GET /customers` 15 itens.
  - `visitorCanEditSeededNetwork`: `PUT /api/v1/boxes/{CTO-01}` com o token do visitante → 200.
  - `sandboxesAreIsolated`: duas sessões; com o token da 2ª, `GET /boxes/{id de caixa da 1ª}` → 404 e
    `GET /customers` só os 15 dela.
  - `sixthSessionFromSameAddressIs429`: 5 × 200 e a 6ª → 429 com a mensagem exata.
  - `fullIs503`: inserir 50 `tenant` SANDBOX com `expires_at` futuro via `jdbc` → 503 com a mensagem exata.
  - `seederFailureLeavesNothing`: `@MockitoSpyBean DemoNetworkSeeder` lançando → 500; `tenant` e `app_user`
    com e-mail `visitante-%` ficam vazios.
- [ ] **Step 2:** rodar → falham.
- [ ] **Step 3:** implementar conforme acima. Endereço: `HttpServletRequest.getRemoteAddr()` (mesmo
  comentário do login sobre proxy).
- [ ] **Step 4:** rodar → passam.

### Task B5: Limpeza dos sandboxes vencidos

**Files:**
- Create: `services/demo/DemoCleanup.java`, `config/SchedulingConfig.java` (`@EnableScheduling`)
- Modify: `repositories/tenant/TenantRepository.java`
- Test: `src/test/.../demo/DemoCleanupIT.java`

**Interfaces:**
- Produces: `DemoCleanup` (`@Component`): `@Scheduled(fixedDelayString = "PT1H", initialDelayString =
  "PT5M") int purgeExpired()` (devolve quantos provedores apagou) e `@Transactional void remove(UUID
  tenantId)`; `TenantRepository.List<TenantEntity> findByKindAndExpiresAtLessThanEqual(TenantKindEnum,
  Instant)`.

`remove`: guardar os ids dos usuários do provedor que **não têm outro vínculo**; apagar o provedor
(o `ON DELETE CASCADE` leva rede, vínculos e refresh tokens; `created_by` sai junto com as linhas); depois
apagar esses usuários. Recusar (`IllegalStateException`) se o provedor não for `SANDBOX`.

- [ ] **Step 1: testes** (`DemoCleanupIT`):
  - `purgesOnlyExpiredSandboxes`: sessão de demonstração criada pelo endpoint, `expires_at` movido para o
    passado via `jdbc`; outra sessão válida; o provedor STANDARD do teste → `purgeExpired() == 1`; sobra a
    válida e o STANDARD; nenhuma linha de rede com o `tenant_id` apagado (`SELECT count(*)` como dono do
    banco); o visitante apagado sumiu de `app_user`.
  - `keepsUserWithOtherMembership`: visitante do sandbox vencido também vinculado ao provedor do teste →
    o usuário continua.
  - `refusesStandardTenant`: `remove(tenantId)` do STANDARD → `IllegalStateException`.
  - `expiredSessionIs401`: token de sandbox vencido (sem purgar) → `GET /boxes` 401 (já coberto pelo
    filtro; o teste prova para a demonstração).
- [ ] **Step 2:** rodar → falham.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** rodar → passam.

### Task B6: Documentação do backend e fechamento

**Files:** `docs/SPECS.md` (RN da demonstração: 24 h, limites, limpeza; RT: seeder pelos services sob
RLS, `DemoSessionLimiter` em memória), `API.md` (`GET /demo`, `POST /demo/sessions`, 404/429/503,
"Para o frontend"), `docs/PUBLICAR.md` e `docs/PUBLICAR-GRATUITO.md` (`DEMO_ENABLED=true` no deploy do
portfólio), `CLAUDE.md` (pacote `services/demo`, propriedade de teste).

- [ ] **Step 1:** atualizar os documentos.
- [ ] **Step 2:** `./gradlew test --rerun-tasks` → tudo verde (225 + os novos).
- [ ] **Step 3:** subir com `API_DOCS_ENABLED=true` e `DEMO_ENABLED=true` (`./gradlew bootRun`) para a Parte 2.
- [ ] **Step 4:** listar arquivos e sugerir: `feat: demo sandbox with sample network and hourly cleanup`.

---

## Parte 2 — Frontend (`C:\Users\Admin\Documents\GeoFiber`)

Comandos: `npx ng test --watch=false --include <spec>`; suíte `npx ng test --watch=false` (procurar
"Unhandled"); `npx ng build`.

### Task F1: Tipos e API

**Files:**
- Modify: `src/app/core/api/generated/schema.d.ts` (gerado), `src/app/core/api/api-types.ts`,
  `src/app/core/auth/auth-api.ts`, `src/app/core/api/api-error.ts`
- Test: `src/app/core/auth/auth-api.spec.ts`, `src/app/core/api/api-error.spec.ts`

**Interfaces:**
- Produces: `type DemoStatusResponse = Schemas['DemoStatusResponse']`; `AuthApi.demoStatus():
  Observable<DemoStatusResponse>` (`GET demo`); `AuthApi.startDemo(): Observable<TokenResponse>`
  (`POST demo/sessions`, corpo `null`).

- [ ] **Step 1:** `npm run api:types` (backend da B6 rodando).
- [ ] **Step 2: testes** — `auth-api.spec`: `demoStatus` faz `GET …/demo`; `startDemo` faz `POST
  …/demo/sessions` com corpo `null`. `api-error.spec`: as mensagens de 429 e 503 da demonstração passam
  como vieram.
- [ ] **Step 3:** rodar → falham. **Step 4:** implementar (as duas frases entram em `BACKEND_PT_DETAILS`).
  **Step 5:** rodar → passam.

### Task F2: Sessão de demonstração

**Files:**
- Create: `src/app/core/auth/demo-time.ts`
- Modify: `src/app/core/auth/auth-session.ts`
- Test: `src/app/core/auth/demo-time.spec.ts`, `src/app/core/auth/auth-session.spec.ts`

**Interfaces:**
- Produces:
  - `demoRemainingText(expiresAt: string | null | undefined, now: number): string | null` —
    `null` sem data; horas = `Math.ceil((expira − now) / 3 600 000)`; `≤ 1` (ou já vencido) →
    `"os dados somem em menos de 1 h"`; senão `"os dados somem em N h"`.
  - `AuthSession.isDemo: Signal<boolean>` (`tenant()?.kind === 'SANDBOX'`);
    `AuthSession.startDemo(): Observable<void>` (aceita o token e `reload.to('/')`, erros por `parseApiError`);
    `expire()` com `isDemo()` → `/entrar` com `queryParams { demo: 'fim' }` (sem `voltar`).

- [ ] **Step 1: testes** — `demo-time.spec`: `null`; 24 h exatas → "em 24 h"; 23h01 → "em 24 h";
  59 min → "menos de 1 h"; vencido → "menos de 1 h". `auth-session.spec`: `startDemo` chama a API,
  fica `signedIn` e recarrega em `/`; erro 429 devolve `ApiError` com a mensagem; `expire()` com `/auth/me`
  SANDBOX navega para `['/entrar'], { queryParams: { demo: 'fim' } }`; com STANDARD continua `expirou`.
- [ ] **Step 2:** rodar → falham. **Step 3:** implementar. **Step 4:** rodar → passam.

### Task F3: Botão e aviso em `/entrar`

**Files:**
- Modify: `src/app/features/auth/sign-in-page.{ts,html,scss}`
- Test: `src/app/features/auth/sign-in-page.spec.ts`

**Interfaces:**
- Consumes: `AuthApi.demoStatus()`, `AuthSession.startDemo()`.

Comportamento: ao abrir, pede `demoStatus()` (erro = desligado). Ligado → abaixo do "Entrar", um divisor
"ou" e o botão `mat-stroked-button` `data-action="experimentar"` **"Experimentar sem cadastro"**, com
"Preparando a demonstração…" e desabilitado enquanto `startDemo()` roda; erro vai para o mesmo
`sign-in__error`. `?demo=fim` → `sign-in__notice` "A demonstração terminou. Comece outra." (no lugar do
aviso de sessão expirada). Fora do ar (`offline`) o botão não aparece.

- [ ] **Step 1: testes** — botão some com `enabled:false` e com erro do `GET`; aparece com `enabled:true`;
  clicar chama `startDemo` uma vez e desabilita; erro 503 mostra a mensagem; `?demo=fim` mostra o aviso.
- [ ] **Step 2:** rodar → falham. **Step 3:** implementar. **Step 4:** rodar → passam.

### Task F4: Faixa da demonstração no mapa

**Files:**
- Create: `src/app/shared/demo/demo-banner.{ts,html,scss}`
- Modify: `src/app/features/network-map/network-map-page.html` (perto de `app-create-banner`, linha ~48),
  `network-map-page.scss`
- Test: `src/app/shared/demo/demo-banner.spec.ts` (`describe(..., { timeout: 20000 }, ...)`)

**Interfaces:**
- Consumes: `AuthSession.isDemo`, `AuthSession.tenant`, `AuthSession.startDemo`, `demoRemainingText`,
  `ConfirmDialogComponent` (`shared/ui/confirm-dialog`).
- Produces: `<app-demo-banner />` (sem inputs); só renderiza com `isDemo()`.

Texto "Demonstração · {{ demoRemainingText(...) }}" atualizado a cada minuto (`setInterval` limpo no
`DestroyRef`); botão "Começar de novo" → confirmação (título "Começar de novo?", mensagem "Os dados desta
demonstração serão perdidos.", confirmar "Começar de novo", `danger: true`) → `startDemo()`; erro por
`NotificationService.apiError`. Na página: `@if (!createLabel()) { <app-demo-banner class="project__demo" /> }`,
mesma posição/estilo da `project__create`; tokens `--gf-*`, nada de `prefers-color-scheme`.

- [ ] **Step 1: testes** — não renderiza fora de sandbox; mostra "os dados somem em 23 h" com `expiresAt`
  = agora+22h30; cancelar a confirmação não chama `startDemo`; confirmar chama uma vez.
- [ ] **Step 2:** rodar → falham. **Step 3:** implementar. **Step 4:** rodar → passam.

### Task F5: Documentação, suíte e navegador

**Files:** `docs/SPECS.md` (RI-45 Demonstração), `docs/GUIA.md` (seção "Demonstração"), `README.md`
(`DEMO_ENABLED` em "Publicar"), `CLAUDE.md` (situação + onde está), design
`2026-11-24-varios-provedores-design.md` (as "Decisões deste plano" em Pendências), e trocar a referência
`2026-11-24-demonstracao.md` por este arquivo no `CLAUDE.md` e no plano do backend
`docs/superpowers/plans/2026-11-24-varios-provedores.md`.

- [ ] **Step 1:** atualizar os documentos.
- [ ] **Step 2:** `npx ng test --watch=false` → tudo verde, sem "Unhandled"; `npx ng build` ok.
- [ ] **Step 3:** no navegador (backend com `DEMO_ENABLED=true`): entrar pela demonstração, ver a rede, o
  rastreio quebrado a partir da fibra 2 do Tronco, a faixa no claro/escuro e no celular (< 900px), "Começar
  de novo"; forçar `expires_at` no passado e ver `/entrar?demo=fim`.
- [ ] **Step 4:** listar arquivos e sugerir: `feat: try without sign-up (demo sandbox banner and entry)`.
