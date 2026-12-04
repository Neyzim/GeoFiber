import { GeoPoint } from '../models/geo.model';
import { distanceMeters } from './geo-distance';

/**
 * "Paradas" do cabo no mapa (RI-49): vértices do traçado que caem numa caixa ou OLT (até
 * `toleranceMeters`), cada âncora no máximo uma vez. O cabo do mapa não traz a lista de elementos do
 * traçado; por isso a parada é deduzida pela posição.
 */
export function cableStops(
  points: readonly GeoPoint[],
  anchors: readonly GeoPoint[],
  toleranceMeters = 1,
): GeoPoint[] {
  const used = new Set<number>();
  const stops: GeoPoint[] = [];
  for (const point of points) {
    const index = anchors.findIndex(
      (anchor, i) => !used.has(i) && distanceMeters(point, anchor) <= toleranceMeters,
    );
    if (index >= 0) {
      used.add(index);
      stops.push(point);
    }
  }
  return stops;
}
