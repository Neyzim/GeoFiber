# Equipes por provedor e Pessoas — plano

**Design:** `docs/superpowers/specs/2026-11-25-equipes-e-pessoas-design.md`. Backend em
`geofiber-backend` (branch `feature/multi-tenant`), front aqui. TDD em cada tarefa; sem Git.

## Backend

1. **Equipe de um provedor.** `PlatformMemberController` em `/api/v1/platform/tenants/{tenantId}/members`
   usando `UserService` (`listMembers`, `addMember`, `setMemberActive(actor=dono)`, `setMemberRole`,
   `resetPassword`); `TenantService.get(id)` → 404; `GET /platform/tenants/{id}`. Remover `/admins`,
   `grantAdmin`, `TenantService.addAdmin` e os testes deles. Testes `PlatformMemberIT`: lista só o
   provedor pedido; 404 de provedor inexistente; cadastra (novo e e-mail existente); desativa e o membro
   perde o acesso; muda papel; senha 409 para quem está em outro provedor; não-dono → 403.
2. **Pessoas.** `PlatformUserController` em `/api/v1/platform/users`, `PlatformUserService`,
   `PlatformUserResponse(id, name, email, active, platformAdmin, memberships[tenantId, tenantName,
   tenantKind, role, active])`; consulta única dos vínculos com `join fetch`. Testes `PlatformUserIT`:
   lista com vínculos; bloquear → login 403 e token 401 em qualquer provedor; desbloquear volta;
   bloquear a si → 409; trocar senha de quem está em dois provedores → login com a nova; 404; 403.
3. Docs: `API.md`, `docs/SPECS.md` (RT-17), ledger.

## Front

4. **Contrato `MembersApi`** (`core/api/resources/members-api.ts`, padrão = `UserApi`); `UsersStore`,
   `UserFormDialogComponent` e `PasswordDialogComponent` passam a usá-lo; `UsersPage` abre os diálogos
   com o próprio `injector` e ganha entradas de título, texto e "Voltar". Specs atuais seguem passando.
5. **Equipe** `features/platform/tenant-team-page` (rota `plataforma/provedores/:tenantId`, `platformGuard`):
   provê `TenantMembersApi` (rota → `PlatformApi`) e mostra `UsersPage` com "Equipe de <nome>". Na lista de
   provedores, "Equipe" substitui "Adicionar administrador" (sai `tenant-admin-dialog`).
6. **Pessoas** `features/platform/people-page` + `people-store` (rota `plataforma/pessoas`): lista, busca,
   bloquear (confirma) / desbloquear, trocar senha (`PasswordDialogComponent` com `MembersApi` da
   plataforma). Botão "Pessoas" no topo de `/plataforma`.
7. Tipos regenerados; docs `SPECS.md` (RI-44), `GUIA.md` ("Provedores"), `README.md`, `CLAUDE.md`; suíte e
   build.
