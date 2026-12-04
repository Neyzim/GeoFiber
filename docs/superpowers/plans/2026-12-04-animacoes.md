# Animações da interface — plano

**Spec:** `docs/superpowers/specs/2026-12-04-animacoes-design.md`

**Execução:** nativa.

## Restrições

- Só `transform`/`translate` e `opacity`.
- Respeitar `prefers-reduced-motion`.
- Nenhuma biblioteca nova.
- Não tocar no Unifilar nem no mapa.

## Tarefas

1. **Puxão para fechar (TDD)**, em `src/app/core/network/sheet-drag.ts`:
   - `dragEnd(fraction, velocity = 0)` devolve `'dismiss'` também quando `velocity > SHEET_FLICK` (0,11 px/ms
     para baixo);
   - testes em `sheet-drag.spec.ts`, vistos falhando antes da implementação.
2. **Saída deslizando (TDD)**, em `sheet-drag.directive.ts`:
   - mede a velocidade nos últimos movimentos;
   - ao fechar, aplica `translate: 0 100%` com transição de 220ms e emite `sheetDismiss` depois;
   - com "reduzir movimento", emite na hora;
   - `sheet-drag.directive.spec.ts` cobre o puxão e a espera da saída.
3. **Entradas (CSS)**:
   - tokens `--gf-ease-*` em `_tokens.scss`;
   - em `styles.scss`, uma regra `@starting-style` para as tags dos painéis e da faixa, com a versão para
     celular e a de "reduzir movimento";
   - a barra superior passa a usar `--gf-ease-out`.
4. **Verificação:**
   - build e suíte inteira;
   - captura com Playwright no meio da entrada, para conferir que anima.
5. **Documentação:**
   - `docs/SPECS.md`: RI-48;
   - `CLAUDE.md`: situação;
   - `DESIGN.md`: movimento em Componentes;
   - `.impeccable/design.json`: `motion`.
