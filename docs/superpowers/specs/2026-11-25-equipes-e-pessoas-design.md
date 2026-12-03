# Equipes por provedor e Pessoas (dono da plataforma) — design

**Data:** 2026-11-25 · **Pedido do dono:** "não é mais sensato ter uma tela de administração de usuários?
para o admin global uma para cada provedor?" → "pode manter desativar como remover e substituir o botão,
faz a tela global".

## Por quê

O dono da plataforma só conseguia criar provedores e (no último ajuste) acrescentar um administrador.
Não tinha como ver quem está em cada provedor, tirar alguém, mudar papéis ou ajudar quem trabalha
para vários provedores e esqueceu a senha (o administrador do provedor não pode trocar essa senha).

## Decisões do dono

- **Remover alguém de um provedor = Desativar** o vínculo (como já é em `/usuarios`). A pessoa fica na
  lista como "Desativada"; nada é apagado.
- **Equipe por provedor** em `/plataforma`, substituindo o botão "Adicionar administrador".
- **Tela global "Pessoas"** com todas as contas.

## O que muda

### Equipe de um provedor (`/plataforma/provedores/:tenantId`)

A mesma tela de `/usuarios` (mesma lista, mesmas ações e diálogos), com o título "Equipe de <provedor>"
e "Voltar" para `/plataforma`: cadastrar (técnico ou administrador; e-mail com conta só ganha o vínculo),
tornar administrador/técnico, desativar/reativar, trocar senha (só de quem trabalha apenas para esse
provedor — a mesma regra; para os outros, a tela Pessoas). Sem acesso à rede.

Backend `/api/v1/platform/tenants/{id}/members` (`GET`, `POST`, `PATCH /{userId}/active`,
`PATCH /{userId}/role`, `PUT /{userId}/password`) com as mesmas regras de `/users`; provedor inexistente
→ 404. `GET /api/v1/platform/tenants/{id}` devolve o resumo (para o título). Sai
`POST /platform/tenants/{id}/admins` (ainda não publicado).

### Pessoas (`/plataforma/pessoas`)

Todas as contas por nome: nome, e-mail, "(você)", "Dono da plataforma", "Bloqueada", e os provedores de
cada uma ("Fibra Norte · Administrador", "Provedor X · Técnico · desativado", "Demonstração"). Busca por
nome ou e-mail (na tela). Ações:

- **Bloquear conta** (com confirmação): a pessoa não entra em nenhum provedor e as sessões caem na hora.
  **Desbloquear** sem confirmação. Não vale para a própria conta (409).
- **Trocar senha** de qualquer conta (encerra as sessões); é aqui que se resolve quem trabalha para
  vários provedores.

Backend `/api/v1/platform/users`: `GET` (com os vínculos, sem N+1), `PATCH /{id}` `{active}`,
`PUT /{id}/password`.

## Abordagens consideradas

1. **Reaproveitar a tela de usuários com outra fonte de dados (escolhida):** um contrato `MembersApi`
   (listar, cadastrar, papel, situação, senha) que `/usuarios` atende com `/users` e a equipe atende com
   `/platform/tenants/{id}/members`. Uma tela, dois usos; regras iguais.
2. Página própria para a equipe: duplicaria lista, diálogos e testes.
3. Só a tela global, editando vínculos por pessoa: mais cliques para o caso comum (cuidar de um provedor).

## Fora do escopo

Apagar contas ou vínculos; mudar nome/e-mail de uma conta; dar ou tirar "dono da plataforma"; paginação
(a lista é pequena enquanto houver poucos provedores).
