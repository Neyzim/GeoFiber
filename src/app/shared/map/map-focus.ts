/**
 * Foco no elemento selecionado: com algo selecionado, o resto do mapa esmaece
 * (marcadores a 45% via CSS em `styles.scss`, cabos a 35% via `pathOpacity`).
 */

/** Classe posta no contêiner do Leaflet enquanto há elemento ou cabo selecionado. */
export const MAP_FOCUS_CLASS = 'gf-map--focus';

/** Opacidade dos cabos que não estão selecionados enquanto há foco. */
const DIMMED_PATH_OPACITY = 0.35;

/** Opacidade de um cabo: selecionado → 1; outro com foco → 0.35; sem foco → `base`. */
export function pathOpacity(selected: boolean, hasFocus: boolean, base = 0.9): number {
  if (selected) {
    return 1;
  }
  return hasFocus ? DIMMED_PATH_OPACITY : base;
}

/**
 * Ordem de "trazer para a frente" depois de desenhar os cabos: os destaques (rastreio, impacto) na ordem
 * da lista, para o último ficar por cima, e o cabo selecionado no fim. Sem isso, a ordem dependeria de
 * quando cada linha foi criada (um cabo novo ficaria por cima do destaque).
 */
export function frontOrder(paths: readonly { id: string; emphasis?: boolean }[], selectedId: string | null): string[] {
  const ids = paths.filter((path) => path.emphasis && path.id !== selectedId).map((path) => path.id);
  return selectedId ? [...ids, selectedId] : ids;
}
