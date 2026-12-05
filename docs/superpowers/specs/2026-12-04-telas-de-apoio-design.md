# Telas de apoio — entrega 3 (design)

Origem: `Refactor_Interface.md`, entrega 3 ("interfaces de apoio"). Continua
`2026-12-03-interface-principal-design.md`, que deixou para cá as telas `/modelos`, `/importar`,
`/usuarios` e `/plataforma` (com Pessoas e Equipe do provedor). A tela de fusões fica de fora.

## O que estava errado (capturas de 2026-12-04)

- **Cada tela tinha a própria moldura:**
  - larguras de 848, 960 e 1032px;
  - dois tons de fundo;
  - Importar com botões próprios (`.btn`) fora do Material;
  - Modelos com um botão de tema só dela.
- **"Voltar" era só uma seta**, com o destino apenas na dica.
- **Sair do mapa tirava a barra do app** (marca, provedor, conta, tema). O dono da plataforma sem
  provedor tinha um "Sair" solto no cabeçalho.

## Decisão do dono (2026-12-04)

| | Abordagem | Situação |
|---|---|---|
| A | Página própria com a mesma barra superior em versão sólida e "Voltar ao mapa" com texto na barra | **Escolhida** |
| B | Painel grande sobre o mapa esmaecido | Carrega o mapa sem uso; o dono da plataforma sem provedor não tem mapa |
| C | Só arrumar cabeçalhos e larguras | Continua sem a barra do app |

As telas de apoio não são geográficas. Por isso o mapa não precisa ficar atrás ("o mapa é protagonista
quando a navegação é geográfica").

## Como fica

- **Layout de rota `SupportShell`** (`features/shell/support-shell`):
  - é o pai das rotas de apoio;
  - renderiza `app-top-bar` sólida e um `<router-outlet>`;
  - a barra não pisca ao trocar de tela de apoio.
  - Liga a barra à sessão do mesmo jeito que o mapa: provedor, conta, papel, trocar de provedor, Sair,
    tema e Glossário.
  - Mostra **"← Voltar ao mapa"** com texto, ao lado da marca, só quando há provedor.
- **Barra (`app-top-bar`):**
  - `solid`: não encolhe para a linha fina (fica com a classe `top-bar--expanded`);
  - na página, ela fica fixa no topo (`sticky`), com o fundo opaco `--gf-chrome-bg-solid`;
  - `mapHelp = false`: tira "O que estou vendo?", que explica o mapa; o Glossário fica;
  - novo encaixe `[topBarNav]` logo depois da marca.
- **Cabeçalho comum `app-page-header`** (`shared/shell/page-header`):
  - título (`h1`), frase e ações projetadas;
  - um link de volta com texto só quando a tela é um subnível ("← Voltar aos provedores", em Pessoas e
    na Equipe).
- **Coluna:** máx. 960px, `padding: 24px 16px`, fundo `--gf-surface-2`, igual em todas as telas.
- **Por tela:**
  - **Modelos:** perde o botão de tema, que já está na barra.
  - **Importar:** botões do Material (preenchido para a ação principal, tonal para as outras), com o
    mesmo texto.
  - **Plataforma:** perde o "Sair" próprio (fica no menu da conta) e a seta.
  - **Usuários e Equipe:** perdem a seta.

## Decisões minhas (revisar se incomodar)

- Rotas de apoio viram filhas de um pai sem caminho; a rota do mapa passa a `pathMatch: 'full'`.
- A tela de fusões não entra no layout: está fora de escopo e tem moldura própria.
- Com a sessão de um dono da plataforma sem provedor, a barra mostra só a marca, Ajuda, Mais, tema e
  conta. Os itens do "Mais" seguem as permissões, como no mapa.

## Fora de escopo

Fusões; conteúdo e fluxos das telas (só a moldura muda); novas funções.
