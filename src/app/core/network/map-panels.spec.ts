import { SHEET_OPEN } from './sheet-drag';
import { escapeTarget, initialLegendOpen, mapInsets } from './map-panels';

describe('initialLegendOpen', () => {
  it('no computador segue a preferência salva', () => {
    expect(initialLegendOpen(true, false)).toBe(true);
    expect(initialLegendOpen(false, false)).toBe(false);
  });

  it('no celular começa fechada, para não cobrir o mapa', () => {
    expect(initialLegendOpen(true, true)).toBe(false);
  });
});

describe('escapeTarget', () => {
  const idle = { dialogOpen: false, picking: false, toolActive: false, legendOpen: false, layersOpen: false };

  it('fecha a legenda ou as camadas quando não há nada mais urgente', () => {
    expect(escapeTarget({ ...idle, legendOpen: true })).toBe('legend');
    expect(escapeTarget({ ...idle, layersOpen: true })).toBe('layers');
    expect(escapeTarget(idle)).toBeNull();
  });

  it('um Esc de cada vez: diálogo, "Escolher no mapa", ferramenta e só então a legenda', () => {
    const all = { dialogOpen: true, picking: true, toolActive: true, legendOpen: true, layersOpen: false };
    expect(escapeTarget(all)).toBeNull();
    expect(escapeTarget({ ...all, dialogOpen: false })).toBe('picking');
    expect(escapeTarget({ ...all, dialogOpen: false, picking: false })).toBe('tool');
    expect(escapeTarget({ ...idle, legendOpen: true })).toBe('legend');
  });
});

describe('mapInsets', () => {
  it('computador sem ficha: barra superior, ferramentas e barra de controles', () => {
    expect(mapInsets({ mobile: false, sheetOpen: false, viewportHeight: 900 })).toEqual({
      top: 76, right: 12, bottom: 56, left: 60,
    });
  });

  it('computador com ficha: a coluna da ficha (400px + margens) fica de fora', () => {
    expect(mapInsets({ mobile: false, sheetOpen: true, viewportHeight: 900 }).right).toBe(424);
  });

  it('celular com ficha: a gaveta (aberta em SHEET_OPEN da altura) fica de fora', () => {
    const insets = mapInsets({ mobile: true, sheetOpen: true, viewportHeight: 800 });
    expect(insets.bottom).toBe(Math.round(800 * SHEET_OPEN));
    expect(insets.top).toBe(68);
    expect(insets.right).toBe(12);
  });
});
