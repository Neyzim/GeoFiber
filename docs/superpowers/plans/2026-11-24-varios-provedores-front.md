# Vários provedores — frontend — plano

> Executado inline (superpowers:executing-plans). Passos em TDD; o dono faz os commits.

**Objetivo:** o front passa a funcionar com o backend multi-provedor: sessão sabe o provedor atual,
troca de provedor pelo menu da conta, usuários do provedor (vínculo existente, mudar papel) e a tela
`/plataforma` do dono da plataforma.

**Design:** `docs/superpowers/specs/2026-11-24-varios-provedores-design.md` (seção Frontend).
Backend: `geofiber-backend` RT-16/RT-17, `API.md` (Autenticação, Usuários, Plataforma).

## Restrições

- Tipos vêm de `npm run api:types` (já regenerado); apelidos em `core/api/api-types.ts`.
- Token só em memória. Nada de códigos do backend na tela (`SANDBOX`, `ADMIN`…).
- Trocar de provedor recarrega o app (`location.assign('/')`) — nada do provedor anterior sobrevive.
- A demonstração (botão "Experimentar", faixa do sandbox) fica para o plano `2026-11-24-demonstracao.md`.

## Tarefas

### 1. Token e tipos
- `core/auth/jwt.ts`: `readTokenClaims` devolve também `tenantId` (`tid`) e `platformAdmin` (`pa === true`).
- `core/api/api-types.ts`: `MeResponse`, `TenantSummary`, `TenantKind`, `CreateUserResponse`,
  `SetRoleRequest`, `TenantAdminResponse`, `CreateTenantRequest`, `UpdateTenantRequest`.
- `core/api/api-error.ts`: frases novas do backend em português na lista `BACKEND_PT_DETAILS`.
- Testes: `jwt.spec.ts` (claims novas, valores inválidos viram null/false), `api-error.spec.ts`.

### 2. Sessão, troca e guardas
- `AuthApi.me()`, `AuthApi.switchTenant(tenantId)`.
- `AuthSession`: `me` (signal) carregado ao entrar (login e `start`), sem travar a entrada se falhar;
  `userName`, `tenant`, `tenants`, `otherTenants`, `tenantId`, `isPlatformAdmin`;
  `switchTenant(id)` → `AuthApi.switchTenant` → `AppReload.to('/')`. `core/services/app-reload.ts`
  envolve `location.assign` (testável).
- `platformGuard` (só dono da plataforma) e `tenantGuard` (telas da rede: dono da plataforma sem
  provedor vai para `/plataforma`).
- Testes: `auth-session.spec.ts`, `auth-guards.spec.ts`.

### 3. Menu da conta
- `MapToolbar`: entradas `accountName`, `tenantName`, `roleLabel`, `otherTenants`; saída
  `switchTenant(id)`. Menu: nome, provedor · papel, "Trocar de provedor" (submenu) com mais de um.
- `NetworkMapPage` liga à sessão. Teste: `map-toolbar.spec.ts`.

### 4. Usuários do provedor
- `UserApi.create` devolve `CreateUserResponse`; `UserApi.setRole`.
- `UserFormDialog`: e-mail que já existia → "Usuário já existia e foi adicionado a este provedor."
- `UsersStore.setRole`; `UsersPage`: "Tornar administrador" / "Tornar técnico" (não na própria conta).
- Testes: `user-form-dialog.spec.ts`, `users-store.spec.ts`, `users-page.spec.ts`.

### 5. Plataforma
- `core/api/resources/platform-api.ts` (`list`, `create`, `update`).
- `features/platform/`: `platform-store`, `platform-page` (`/plataforma`, `authGuard` + `platformGuard`),
  `tenant-form-dialog` (criar com o primeiro administrador; renomear). Desativar pede confirmação.
- Entrada "Provedores" no painel lateral só para o dono da plataforma.
- Testes: `platform-store.spec.ts`, `platform-page.spec.ts`, `tenant-form-dialog.spec.ts`.

### 6. Documentação
- `docs/SPECS.md` RI-44, `docs/GUIA.md` "Provedores", `README.md`, `CLAUDE.md`.
- Suíte inteira (`npx ng test --watch=false`, procurar "Unhandled") e `npx ng build`.
