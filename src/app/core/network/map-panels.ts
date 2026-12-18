import type { MapInsets } from './popup-pan';
import { SHEET_OPEN } from './sheet-drag';

/**
 * Painéis do mapa (legenda e camadas, RI-49). No celular a legenda começa fechada para não cobrir o
 * mapa; no computador vale a preferência salva.
 */
export function initialLegendOpen(saved: boolean, mobile: boolean): boolean {
  return mobile ? false : saved;
}

/**
 * O que cobre cada borda do mapa, para centralizar o balão no resto: barra superior (64px no computador,
 * 56px no celular, + 12), coluna de ferramentas (60px à esquerda), barra de controles embaixo e a ficha
 * (400px + margens à direita no computador; a gaveta, aberta em SHEET_OPEN da altura, no celular).
 */
export function mapInsets(options: { mobile: boolean; sheetOpen: boolean; viewportHeight: number }): MapInsets {
  const { mobile, sheetOpen, viewportHeight } = options;
  return {
    top: mobile ? 68 : 76,
    right: !mobile && sheetOpen ? 424 : 12,
    bottom: mobile && sheetOpen ? Math.round(viewportHeight * SHEET_OPEN) : 56,
    left: 60,
  };
}

/** O que o Esc fecha no mapa: uma coisa por vez, da mais urgente para a menos (RI-49). */
export type EscapeTarget = 'picking' | 'tool' | 'legend' | 'layers';

export function escapeTarget(state: {
  /** Os diálogos tratam o próprio Esc. */
  dialogOpen: boolean;
  /** "Escolher no mapa" na ficha do cabo. */
  picking: boolean;
  /** Ferramenta diferente de "Selecionar". */
  toolActive: boolean;
  legendOpen: boolean;
  layersOpen: boolean;
}): EscapeTarget | null {
  if (state.dialogOpen) return null;
  if (state.picking) return 'picking';
  if (state.toolActive) return 'tool';
  if (state.legendOpen) return 'legend';
  return state.layersOpen ? 'layers' : null;
}
