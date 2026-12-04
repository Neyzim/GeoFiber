# Identidade visual Petróleo — plano

**Spec:** `docs/superpowers/specs/2026-12-04-identidade-visual-petroleo-design.md`

**Execução:** nativa.

**Testes:** só CSS e tokens, sem comportamento novo. Por isso não há teste novo; a suíte inteira e o
build provam que nada quebrou, e o visual é conferido por captura e no navegador.

## Restrições

- Unifilar congelado (`--gf-unifilar-*`, `--gf-fiber-*`).
- `--gf-status-*` não mudam.
- Sem Tailwind ou Bootstrap.
- Nunca `prefers-color-scheme` em estilo.
- Orçamento de 4 kB por arquivo de estilo de componente.

## Tarefas

1. **Tokens** (`src/theme/_tokens.scss`):
   - escala `--gf-brand-*` com os hex;
   - `--gf-accent`, `--gf-on-accent`, `--gf-accent-soft` e `--gf-on-accent-soft` apontando para a escala;
   - `--gf-chrome-tint`;
   - sobrescritas dos botões (forma 8px, pesos e cores do tonal) e da tipografia (tabela do spec);
   - `styles.scss`: `primary: mat.$cyan-palette`.
2. **Botões globais** (`styles.scss`): o `mat-stroked-button` vira tonal (fundo, sem borda, estado
   desabilitado).
3. **Superfícies do navegador** (`styles.scss`): `::selection`, `caret-color`, `scrollbar-color`.
4. **Barra superior:** fundo com tom petróleo e logo em `brand-2`.
5. **Verificação:** build, suíte inteira, captura da tela `/entrar` e do protótipo, e o detector do
   Impeccable nos arquivos mudados.
6. **Documentação:**
   - `DESIGN.md`: a seção de paleta vira "Petróleo" (C13), mais botões e tipografia;
   - `docs/SPECS.md`: RI-47;
   - `CLAUDE.md`: situação;
   - `GUIA.md` e `README.md` não mudam, porque nenhum fluxo muda.
