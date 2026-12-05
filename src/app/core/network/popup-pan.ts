/** Retângulo em pixels, relativo ao contêiner do mapa. */
export interface PixelBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Quanto cada borda do mapa está coberta por barras e fichas, em pixels. */
export interface MapInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Abaixo disso o deslocamento é ignorado (só tremeria o mapa). */
const MIN_SHIFT = 4;

/**
 * Quanto o mapa deve andar (`map.panBy`) para o balão ficar no centro da área livre (`view`: o mapa
 * menos barra superior, ferramentas e ficha). Balão maior que a área num eixo: alinha pelo início
 * (topo/esquerda), para o começo dele ficar à vista.
 */
export function popupPan(popup: PixelBox, view: PixelBox): { x: number; y: number } {
  return {
    x: axisShift(popup.left, popup.width, view.left, view.width),
    y: axisShift(popup.top, popup.height, view.top, view.height),
  };
}

function axisShift(start: number, size: number, viewStart: number, viewSize: number): number {
  const shift = size > viewSize ? start - viewStart : start + size / 2 - (viewStart + viewSize / 2);
  return Math.abs(shift) < MIN_SHIFT ? 0 : Math.round(shift);
}
