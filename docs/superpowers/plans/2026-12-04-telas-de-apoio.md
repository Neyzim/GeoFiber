# Telas de apoio — plano

**Spec:** `docs/superpowers/specs/2026-12-04-telas-de-apoio-design.md`

**Execução:** nativa, com TDD.

## Tarefas

1. **`app-top-bar`:** entradas `solid` (mantém expandida) e `mapHelp` (padrão `true`; `false` esconde
   "O que estou vendo?"); encaixe `[topBarNav]`. Testes em `top-bar.spec.ts`.
2. **`app-page-header`** (`shared/shell/page-header.ts`): entradas `title`, `description`, `backLink`
   (`null` = sem volta) e `backLabel`, mais as ações projetadas. Spec:
   - título e frase aparecem;
   - sem `backLink` não há volta;
   - com `backLink`, `a[data-action="voltar"]` tem o texto e o `href`;
   - as ações são projetadas.
3. **`SupportShell`** (`features/shell/support-shell.ts`). Spec com sessão falsa:
   - a barra é sólida;
   - "Voltar ao mapa" (`href="/"`) aparece só com provedor;
   - Sair chama `logout`;
   - tema chama `toggle`.
4. **Rotas:** o mapa passa a `pathMatch: 'full'`; o pai `''` com `SupportShell` e `authGuard` recebe
   `modelos`, `importar`, `usuarios`, `plataforma`, `plataforma/pessoas` e `plataforma/provedores/:tenantId`,
   com os mesmos guardas e títulos.
5. **Telas:**
   - Usuários, Plataforma, Pessoas e Equipe usam `app-page-header`;
   - os specs de volta e de Sair são revistos primeiro;
   - Modelos e Importar usam o cabeçalho, sem o botão de tema;
   - Importar usa botões do Material.
6. **Verificação:** build, suíte inteira, capturas antes e depois (computador e 390px).
7. **Documentação:**
   - `docs/SPECS.md`: RI-50;
   - `docs/GUIA.md`;
   - `CLAUDE.md`;
   - `DESIGN.md`: Layout.
