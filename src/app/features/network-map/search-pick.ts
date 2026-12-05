import { SearchHit } from '../../core/network/global-search';

/** O que fazer com um resultado escolhido na busca da barra superior. */
export type SearchPickAction = 'focus' | 'addToList' | 'warnPicking';

/**
 * Durante "Escolher no mapa" (lista de elementos do cabo em edição), a busca age como o clique no
 * mapa: um elemento entra na lista e um cabo não troca a ficha, para não perder a lista (RI-41).
 */
export function searchPickAction(picking: boolean, target: SearchHit['target']): SearchPickAction {
  if (!picking) {
    return 'focus';
  }
  return target.type === 'element' ? 'addToList' : 'warnPicking';
}
