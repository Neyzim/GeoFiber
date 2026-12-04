# Vários provedores (multi-tenant) e demonstração — design

Data: 2026-11-24 · Situação: **em revisão pelo dono** (opção B e "fazer direto" aprovados na
conversa; as decisões abaixo marcadas "minha" são do Claude).

Vale para os dois repositórios: `geofiber-backend` (a maior parte) e este frontend. Cada um tem o
seu plano.

## Intenção

O GeoFiber é portfólio, mas com **escopo de produto**: um sistema (SaaS) que vários provedores usam
ao mesmo tempo, cada um vendo **só** a própria rede, os próprios clientes e os próprios usuários.
Provedores da mesma cidade são concorrentes e os clientes são dados pessoais (LGPD): **vazamento
entre provedores é a falha que mata o produto**. Para quem avalia o portfólio, deve dar para
**experimentar sem cadastro**, com uma rede de exemplo pronta.

## Objetivos

1. Toda informação de rede (OLT, caixa, cabo, cliente e tudo dentro deles) pertence a um provedor.
2. Um usuário pode estar em **vários provedores** (terceirizada que documenta a rede de vários), com
   papel próprio em cada um, e **troca** de provedor sem sair. (Opção B, do dono.)
3. Isolamento garantido em camadas: vínculo → token assinado → verificação por requisição →
   filtro nas consultas → **Row Level Security** no PostgreSQL → testes de isolamento.
4. **Dono da plataforma** cria e desativa provedores (com o primeiro administrador).
5. Administrador do provedor gerencia **só** os usuários do provedor dele.
6. **Demonstração:** "Experimentar sem cadastro" cria um provedor temporário só para o visitante,
   com rede de exemplo, apagado em 24 h.
7. Dados atuais migram para um provedor inicial sem perda.

## Não-objetivos

- Cobrança, planos, limites por plano, cadastro sozinho de provedor (signup com e-mail).
- Convite por e-mail com link (não há envio de e-mail no sistema): o administrador cadastra o
  usuário com senha, como hoje.
- Compartilhar rede entre provedores (rede neutra, aluguel de fibra).
- Banco ou schema separado por provedor.
- Mudar a regra "só o criador altera" (fica como está; ver Pendências).
- Configuração do orçamento óptico e catálogo de ONUs: entram nas etapas 2 e 3 daquele design, já
  com provedor.

## Antiobjetivos

- Provedor vindo da tela (campo, cabeçalho, parâmetro): só do token assinado.
- Isolamento só no código Java: sem a barreira do banco, uma consulta esquecida vaza.
- "Proibido" ao pedir item de outro provedor: responde **não encontrado** (nem confirma que existe).
- Estado de um provedor aparecendo depois da troca para outro (store, cache, mapa).
- Demonstração que estraga a demonstração dos outros (todos no mesmo provedor de exemplo).

## Abordagens consideradas

- **A. Tabelas compartilhadas com `tenant_id` + Row Level Security — escolhida (minha, aceita pelo
  dono na conversa).** Uma coluna em cada tabela, filtro automático do Hibernate (`@TenantId`) e
  políticas RLS no banco como segunda barreira. Uma migração, um deploy; isolamento provado por
  teste. Custo: cuidado com papel do banco e com o pool de conexões.
- **B. Um schema por provedor.** Isola mais, mas toda migração roda N vezes, o Flyway precisa de
  orquestração e o sandbox de demonstração vira criar/apagar schema. Descartada.
- **C. Um banco por provedor.** Isolamento máximo, operação cara (conexões, backups, deploy). Não
  cabe no Supabase gratuito. Descartada.

Usuário em vários provedores (do dono): **B** (vínculo usuário × provedor, com troca), em vez de
um provedor por usuário.

## Modelo de dados (backend)

- **`tenant`**: `id`, `name`, `kind` (`STANDARD` | `SANDBOX`), `active`, `created_at`,
  `expires_at` (só sandbox). Tabela global, sem RLS.
- **`tenant_membership`**: `id`, `user_id`, `tenant_id`, `role` (`ADMIN` | `MEMBER`), `active`,
  `created_at`; único (`user_id`, `tenant_id`). Global, sem RLS.
- **`app_user`**: o papel sai daqui e vai para o vínculo; ganha `platform_admin` (booleano) e
  `last_tenant_id` (provedor usado por último). E-mail continua único no sistema (um login para
  vários provedores).
- **`refresh_token`**: ganha `tenant_id` (o provedor da sessão). Global, sem RLS.
- **Tabelas de rede ganham `tenant_id NOT NULL`** com índice: `network_box`, `network_cable`,
  `network_olt`, `olt_port`, `loose_tube`, `fiber`, `cable_attachment`, `tray`, `splitter`,
  `splitter_port`, `service_port`, `fiber_termination`, `optical_connection`, `splice`,
  `customer`, `customer_status_history` (e qualquer outra tabela de rede que existir na hora da
  migração). FK para `tenant(id) ON DELETE CASCADE`. Padrão da coluna:
  `current_setting('app.tenant_id', true)::uuid`.
- **Único por provedor:** `customer.contract_code` → (`tenant_id`, `contract_code`). Os outros
  únicos já são por pai (cabo, caixa, OLT) e o pai é do mesmo provedor.
- **Migração:** cria o provedor inicial (nome `"Provedor principal"`, minha), move todas as linhas
  para ele e transforma cada `app_user.role` em vínculo com esse provedor.

## Como o isolamento funciona (backend)

1. **Vínculo:** só o administrador do provedor (ou o dono da plataforma ao criar o provedor) cria
   vínculo.
2. **Token:** o access token leva `sub` (usuário), `tid` (provedor), `role` (papel **no
   provedor**) e `pa` (dono da plataforma). Assinado, como hoje.
3. **Por requisição:** o filtro JWT confere que o vínculo (`sub`, `tid`) está ativo e o provedor
   ativo (e não expirado, se sandbox); senão 401. Tirar alguém do provedor corta o acesso na hora.
   O provedor vai para um `TenantContext` (ThreadLocal), limpo no fim da requisição.
4. **Hibernate `@TenantId`:** as entidades de rede mapeiam `tenantId` com `@TenantId`; um
   `CurrentTenantIdentifierResolver` lê o `TenantContext`. O Hibernate filtra JPQL/Criteria e
   preenche na gravação. Sem provedor no contexto, falha (nunca "todos").
5. **RLS:** papel `geofiber_tenant` (NOLOGIN, NOBYPASSRLS) com acesso às tabelas; tabelas de rede com
   `ENABLE` + `FORCE ROW LEVEL SECURITY` e política
   `tenant_id = current_setting('app.tenant_id', true)::uuid` (USING e WITH CHECK). No começo de
   **cada transação** com provedor no contexto, a aplicação roda
   `select set_config('app.tenant_id', :tid, true)` e `SET LOCAL ROLE geofiber_tenant` (gancho no
   `JpaTransactionManager`, minha). Local à transação: não vaza entre requisições no pool (Session
   pooler do Supabase). Sem provedor, a política não devolve nada (o valor é nulo). Isso pega as
   consultas nativas (fusões, terminações) e qualquer filtro esquecido.
6. **Referências de outro provedor:** os services buscam cada id recebido antes de usar; sob RLS a
   busca não acha → 404. (FK do PostgreSQL ignora RLS; a garantia é a busca no service. FKs
   compostas com `tenant_id` ficam como reforço futuro.)
7. **Testes de isolamento** (abaixo).

## Login, troca e sessão (backend)

- `POST /auth/login` `{email, password, tenantId?}`: sem `tenantId`, usa `last_tenant_id` se ainda
  houver vínculo ativo, senão o primeiro provedor ativo por nome. Usuário sem nenhum vínculo ativo
  (e que não é dono da plataforma) → 403 "Seu usuário não está em nenhum provedor ativo". O dono da
  plataforma sem vínculo recebe token sem `tid`, que só serve para `/platform/**`.
- `POST /auth/switch-tenant` `{tenantId}`: confere o vínculo, revoga o refresh atual e devolve
  tokens novos do outro provedor; grava `last_tenant_id`.
- Refresh: o refresh token é do provedor; renovar confere o vínculo de novo.
- **`GET /auth/me`** (o front já espera): usuário (id, nome, e-mail), dono da plataforma, provedor
  atual (id, nome, tipo, expira em), papel no provedor e lista de provedores do usuário (id, nome,
  papel).

## Usuários do provedor (backend)

- `/users` passa a listar **os vínculos do provedor atual** (nome, e-mail, papel, ativo).
- Cadastrar com e-mail novo: cria usuário + vínculo. Com e-mail que já existe: só cria o vínculo
  (nome e senha não mudam) e a resposta diz que o usuário já existia. Em provedor sandbox, e-mail
  existente é recusado (409), para não pendurar usuário real num sandbox.
- Desativar/reativar: muda o **vínculo**, não o usuário.
- Trocar a senha de outro: só se **todos** os vínculos dele são do provedor atual; senão 409
  "Este usuário também trabalha para outro provedor; só ele pode trocar a própria senha" (minha).
- Papel: o administrador muda o papel do vínculo.

## Dono da plataforma (backend)

- `platform_admin` é dado pelo `BootstrapAdminRunner` ao `ADMIN_EMAIL` na subida (idempotente).
- `GET /platform/tenants` (nome, tipo, ativo, quantos usuários e elementos), `POST /platform/tenants`
  `{name, admin: {name, email, password}}` (e-mail existente vira vínculo), `PATCH
  /platform/tenants/{id}` `{name?, active?}`. Provedor desativado: login e requisições recusados.
- O dono da plataforma **não lê a rede** de um provedor sem vínculo com ele.

## Demonstração (backend)

- `GET /demo` (público): `{enabled}`. Ligado por `DEMO_ENABLED` (padrão `false`; no deploy do
  portfólio, `true`).
- `POST /demo/sessions` (público): cria provedor `SANDBOX` "Demonstração" com `expires_at` = agora +
  24 h, usuário visitante (e-mail gerado `visitante-xxxx@demo.geofiber`, sem senha utilizável),
  vínculo `ADMIN`, monta a **rede de exemplo** e devolve os tokens (mesma resposta do login).
  Limite: 5 por IP por hora e 50 sandboxes ativos (minha); acima disso 429/503 com mensagem.
- **Rede de exemplo** (`DemoNetworkSeeder`, montada pelos services, perto da visão inicial do mapa):
  1 OLT com 2 portas PON; um cabo tronco até uma CEO com splitter balanceado 1x8; um cabo de
  distribuição passando por 3 CTOs com splitter e portas de atendimento; ~15 clientes em situações
  variadas (ativo, bloqueado, cancelado); uma fibra rompida para o rastreio mostrar quebra. Quando
  a etapa 1 do orçamento óptico existir, a cascata passa a usar derivação desbalanceada.
- Limpeza: tarefa agendada a cada hora apaga sandboxes vencidos (o `ON DELETE CASCADE` leva a rede,
  os vínculos e os refresh tokens; o usuário visitante também é apagado).

## Frontend

- **Sessão** (`core/auth/auth-session`): guarda o resultado de `/auth/me` (provedor atual, papel,
  lista de provedores, dono da plataforma). O nome de quem entrou finalmente aparece.
- **Menu da conta:** mostra o provedor atual; com mais de um, "Trocar de provedor" lista os outros.
  Trocar chama `/auth/switch-tenant` e **recarrega o aplicativo** (`location.assign('/')`): nenhum
  store, cache ou mapa do provedor anterior sobrevive (minha; o refresh token no cookie mantém a
  sessão).
- **Login:** sem tela de escolha; entra no provedor usado por último e troca pelo menu (minha).
- **Erros novos** com texto simples: sem provedor ativo, provedor desativado, sandbox vencido
  ("A demonstração terminou. Comece outra.").
- **Usuários (`/usuarios`):** mesma tela, agora do provedor; aviso quando o e-mail já existia
  ("Usuário já existia e foi adicionado a este provedor"); mudar papel; mensagem do 409 de senha.
- **Plataforma (`/plataforma`, só dono da plataforma, guarda própria):** lista de provedores, criar
  provedor com o primeiro administrador, ativar/desativar, renomear. Entrada no painel lateral como
  Usuários.
- **Demonstração:** em `/entrar`, se `GET /demo` diz ligado, botão "Experimentar sem cadastro" →
  cria a sessão e entra. Dentro de um sandbox, faixa fixa "Demonstração · os dados somem em
  23 h" com "Começar de novo".
- `adminGuard` passa a usar o papel **no provedor**; `platformGuard` novo.

## Testes de isolamento (backend)

- `TenantIsolationIT`: monta a mesma rede em A e B (`NetworkFixtures`); um usuário de B, para cada
  recurso de A (OLT, porta, caixa, bandeja, cabo, tubo, fibra, anexo, splitter, porta de
  atendimento, fusão, conexão, cliente, histórico, leituras agregadas, rastreio, impacto):
  `GET` → 404; listas sem nada de A; `PUT`/`DELETE` → 404; ligar algo de B a um id de A → 404;
  importação não enxerga duplicados de A.
- `RowLevelSecurityIT`: com o papel `geofiber_tenant` e o provedor B na transação, `SELECT` direto
  (SQL nativo) nas tabelas de rede não devolve linha de A; sem provedor, não devolve nada; `INSERT`
  com `tenant_id` de A é recusado.
- Vínculo desativado / provedor desativado / sandbox vencido → 401 na requisição seguinte.
- Troca de provedor: token de A não serve depois de revogado; o novo só vê B.
- Usuários: administrador de A não lista, não desativa e não troca senha de vínculo de B.
- Teste-guarda: toda entidade de rede tem `@TenantId` e toda tabela de rede tem política RLS (falha
  se alguém criar tabela nova sem).

## Pendências e decisões para o dono revisar

- (Minha) Regra "só o criador altera" continua; num provedor com equipe ela atrapalha (técnico que
  sai trava o que cadastrou). Proposta futura: qualquer membro ativo edita, administrador apaga.
- (Minha) Provedor inicial da migração chama "Provedor principal" (renomeável na plataforma).
- (Minha) Sem tela de escolha de provedor no login; troca pelo menu.
- (Minha) Troca de provedor recarrega o app.
- (Minha) Senha de usuário que está em outro provedor só ele troca.
- (Minha) Demonstração: visitante é administrador do próprio sandbox; 24 h; 5 por IP/hora; 50
  ativos.
- (Minha) Ordem: backend (núcleo) → frontend → demonstração (backend e front).
- (Minha, plano da demonstração) "Começar de novo" pede confirmação ("Os dados desta demonstração serão
  perdidos.") e cria um sandbox novo; o antigo fica até vencer (a limpeza leva).
- (Minha) A faixa é um aviso no topo do **mapa** (mesmo lugar e estilo da faixa "Criar …"); some enquanto
  a faixa "Criar …" está aberta. Não vai para o shell do app porque todas as páginas usam `100dvh`.
- (Minha) Sessão de demonstração que cai (401 sem refresh) leva a `/entrar?demo=fim` em vez de `?expirou=1`.
- (Minha) Entrar na demonstração recarrega o app em `/` (mesmo caminho da troca de provedor).
- (Minha) Rede de exemplo em volta do centro padrão do mapa (`-23.5505, -46.6333`), nomes sintéticos.

## Documentação

Backend: `docs/SPECS.md` (RN/RT novos), `API.md`, `docs/PUBLICAR*.md` (`DEMO_ENABLED`, papel
`geofiber_tenant`), `CLAUDE.md`. Frontend: `docs/SPECS.md` (RI-44), `docs/GUIA.md` ("Provedores",
"Demonstração"), `README.md`, `CLAUDE.md`. Planos: `geofiber-backend/docs/superpowers/plans/` e
`docs/superpowers/plans/` deste repositório.
