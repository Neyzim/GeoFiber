/**
 * Geometria do quadro de fusões e do leque das portas (RI-52): onde fica cada linha, a curva entre
 * duas fibras, qual linha está sob o ponteiro e quanto rolar perto das bordas. Regra pura.
 */

/** Distância entre linhas (px). */
export const ROW_PITCH = 34;
/** Centro da primeira linha (px a partir do topo da coluna). */
export const ROW_TOP = 28;
/** Folga do acerto em volta do centro da linha. */
export const HIT_HALF = 17;

const EDGE = 40;
const MAX_STEP = 12;

export function rowY(index: number): number {
  return ROW_TOP + index * ROW_PITCH;
}

/** Curva bézier horizontal entre dois pontos, com os controles no meio. */
export function curve(x1: number, y1: number, x2: number, y2: number): string {
  const m = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${m} ${y1}, ${m} ${y2}, ${x2} ${y2}`;
}

/** A linha (0..count-1) cujo centro está a menos de `HIT_HALF` de `y`; `null` fora delas. */
export function hitRow(y: number, count: number): number | null {
  const index = Math.round((y - ROW_TOP) / ROW_PITCH);
  if (index < 0 || index >= count) return null;
  return Math.abs(y - rowY(index)) < HIT_HALF ? index : null;
}

/** Quanto rolar por quadro com o ponteiro em `pointerY`: até 12 px nos 40 px de cada borda. */
export function autoScrollStep(pointerY: number, viewTop: number, viewHeight: number): number {
  const fromTop = pointerY - viewTop;
  const fromBottom = viewTop + viewHeight - pointerY;
  if (fromTop < EDGE) return -Math.round((MAX_STEP * (EDGE - Math.max(fromTop, 0))) / EDGE);
  if (fromBottom < EDGE) return Math.round((MAX_STEP * (EDGE - Math.max(fromBottom, 0))) / EDGE);
  return 0;
}

/** Leque do splitter: uma curva do bloco (`fromX`, `fromY`) até cada porta em `toX`. */
export function fanPaths(fromX: number, fromY: number, toX: number, ys: readonly number[]): string[] {
  return ys.map((y) => curve(fromX, fromY, toX, y));
}
