/**
 * Gaveta das fichas no celular (< 900px): altura em fração da tela.
 * Spec: docs/superpowers/specs/2026-11-22-ajustes-mapa-celular-design.md, item 6.
 */

/** Altura com que a ficha abre. */
export const SHEET_OPEN = 0.35;
/** Altura máxima ao puxar para cima: expande livremente, deixando só uma faixa do mapa à vista. */
export const SHEET_MAX = 0.9;
/** Soltar abaixo disso fecha a ficha (tira a seleção). */
export const SHEET_DISMISS = 0.2;

/** Altura nova depois de arrastar `deltaY` pixels (negativo = para cima), limitada a [0, SHEET_MAX]. */
export function dragHeight(startFraction: number, deltaY: number, viewport: number): number {
  if (viewport <= 0) return startFraction;
  return Math.min(SHEET_MAX, Math.max(0, startFraction - deltaY / viewport));
}

/** Velocidade para baixo (px/ms) a partir da qual um puxão rápido fecha, em qualquer altura (Etapa 3). */
export const SHEET_FLICK = 0.11;

/**
 * O que fazer ao soltar a alça: fechar (abaixo do mínimo ou num puxão rápido para baixo) ou ficar na
 * altura em que parou. `velocity` em px/ms, positiva para baixo.
 */
export function dragEnd(fraction: number, velocity = 0): 'dismiss' | number {
  return fraction < SHEET_DISMISS || velocity > SHEET_FLICK ? 'dismiss' : fraction;
}
