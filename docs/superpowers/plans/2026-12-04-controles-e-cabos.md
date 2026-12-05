# Controles do mapa e cabos limpos — plano

**Spec:** `docs/superpowers/specs/2026-12-04-controles-e-cabos-design.md`

**Execução:** nativa, com TDD.

**Testes:** a página do mapa e o `geo-map` não têm spec, porque o Leaflet não roda no jsdom. Eles são
conferidos com capturas do Playwright.

## Tarefas

1. **Espessuras** (`core/network/network-catalog.ts`):
   - `CABLE_ROLES` com Backbone 5, Alimentação 5, Distribuição 4, Interconexão 4 e Drop 2,5;
   - teste em `network-catalog.spec.ts`, visto falhando antes.
2. **`cableStops`** (`core/network/cable-stops.ts`, novo): `cableStops(points, anchors, toleranceMeters = 1): GeoPoint[]`.
   Devolve os vértices que coincidem com uma âncora, sem repetir. Spec:
   - sem âncoras → vazio;
   - vértice a 0,5 m entra;
   - vértice a 5 m não entra;
   - dois vértices na mesma âncora contam uma vez.
3. **`app-map-controls`** (novo), com spec:
   - Camadas e Legenda emitem e refletem `aria-pressed`;
   - zoom, localização e enquadrar emitem;
   - Enquadrar fica desabilitado com `visibleCount` 0.
4. **Barra de ferramentas:** fica só com as ferramentas; o spec cobre que zoom e legenda saíram.
5. **`initialLegendOpen(saved, mobile)`** (pura, em `core/network/map-panels.ts`): no celular, fechada.
   Spec.
6. **Página do mapa:**
   - liga a pilha;
   - contêiner `.project__controls` com o painel aberto ao lado;
   - um painel de cada vez;
   - classe `project--sheet-open` para afastar a pilha;
   - `GeoPath.stops` a partir de `cableStops` com as posições de caixas e OLTs.
7. **`geo-map`:**
   - painel `gf-cable-halo` com renderizador canvas próprio e contorno por cabo;
   - pontinhos com zoom ≥ 16;
   - escala no canto inferior esquerdo.
8. **Legenda:** campo denso de 40px.
9. **Verificação:** build, suíte inteira, capturas no computador e no celular (390px), detector do Impeccable.
10. **Documentação:**
    - `docs/SPECS.md`: RI-49, com a RI-34 revista;
    - `docs/GUIA.md`: controles no canto;
    - `CLAUDE.md`;
    - `DESIGN.md`: Layout e Components.
