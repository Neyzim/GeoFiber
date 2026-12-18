/**
 * O que aparece no mapa em cada zoom (RI-68). Ao afastar, cada item é absorvido pelo vizinho mais
 * importante (OLT > CEO e DIO > CTO), que fica no lugar dele e conta quantos representa. Cliente não
 * entra em grupo nem aparece por zoom: só com a CTO dele (ou ele mesmo) selecionada.
 */
import { GeoPoint } from '../models/geo.model';
import { MapElement } from './map-element';
import { ElementGroup } from './network-catalog';

/** A partir deste zoom nada é agrupado. */
export const DETAIL_ZOOM = 17;

/** Menor = mais importante; o raio (px) em que é absorvido cresce para baixo, por isso a CTO some antes. */
const LEVELS: Readonly<Record<Exclude<ElementGroup, 'customer'>, { rank: number; radius: number }>> = {
  olt: { rank: 0, radius: 32 },
  CEO: { rank: 1, radius: 48 },
  DIO: { rank: 1, radius: 48 },
  CTO: { rank: 2, radius: 72 },
};
/** Maior raio: com a célula desse tamanho, basta olhar as 9 células em volta. */
const CELL = 72;

/** Por `MapElement.key` de quem fica: os itens que ele representa. */
export type ElementGroups = ReadonlyMap<string, readonly MapElement[]>;

export interface ShownElement {
  element: MapElement;
  /** Itens próximos que este marcador representa (sem os que aparecem por conta própria). */
  absorbed: readonly MapElement[];
}

export interface ShownOptions {
  /** Área da tela (com folga): fora dela nada é desenhado. */
  bounds: { south: number; west: number; north: number; east: number };
  /** Aparecem mesmo absorvidos ou sendo clientes: selecionado, destacados e clientes da CTO selecionada. */
  always: ReadonlySet<string>;
}

/** Os grupos dependem só do zoom, não da área da tela: arrastar o mapa não troca quem representa quem. */
export function groupElements(elements: readonly MapElement[], zoom: number): ElementGroups {
  const groups = new Map<string, MapElement[]>();
  const network = elements.filter((element) => element.group !== 'customer');
  if (zoom >= DETAIL_ZOOM) {
    for (const element of network) groups.set(element.key, []);
    return groups;
  }

  const cells = new Map<string, { key: string; x: number; y: number }[]>();
  const ordered = network
    .map((element) => ({ element, level: LEVELS[element.group as keyof typeof LEVELS] }))
    .sort((a, b) => a.level.rank - b.level.rank);
  for (const { element, level } of ordered) {
    const { x, y } = project(element.position, zoom);
    const column = Math.floor(x / CELL);
    const row = Math.floor(y / CELL);
    let nearest: string | null = null;
    let best = level.radius;
    for (let c = column - 1; c <= column + 1; c++) {
      for (let r = row - 1; r <= row + 1; r++) {
        for (const leader of cells.get(`${c}:${r}`) ?? []) {
          const distance = Math.hypot(leader.x - x, leader.y - y);
          if (distance <= best) {
            best = distance;
            nearest = leader.key;
          }
        }
      }
    }
    if (nearest !== null) {
      groups.get(nearest)!.push(element);
      continue;
    }
    groups.set(element.key, []);
    const cell = `${column}:${row}`;
    const leaders = cells.get(cell);
    if (leaders) leaders.push({ key: element.key, x, y });
    else cells.set(cell, [{ key: element.key, x, y }]);
  }
  return groups;
}

/** Os marcadores a desenhar agora. */
export function shownElements(
  elements: readonly MapElement[],
  groups: ElementGroups,
  { bounds, always }: ShownOptions,
): ShownElement[] {
  const result: ShownElement[] = [];
  for (const element of elements) {
    const { lat, lng } = element.position;
    if (lat < bounds.south || lat > bounds.north || lng < bounds.west || lng > bounds.east) continue;
    const absorbed = groups.get(element.key);
    // Cliente nunca está nos grupos: só entra por `always`.
    if (absorbed === undefined && !always.has(element.key)) continue;
    result.push({ element, absorbed: (absorbed ?? []).filter((item) => !always.has(item.key)) });
  }
  return result;
}

/** Para a animação: por item absorvido, a posição de quem o representa. */
export function leaderPositions(
  elements: readonly MapElement[],
  groups: ElementGroups,
): ReadonlyMap<string, GeoPoint> {
  const positions = new Map<string, GeoPoint>();
  for (const leader of elements) {
    for (const item of groups.get(leader.key) ?? []) positions.set(item.key, leader.position);
  }
  return positions;
}

/** Caixa cujos clientes aparecem no mapa: a selecionada ou a do cliente selecionado. */
export function contextBoxId(
  selected: MapElement | null,
  customers: readonly { id?: string; boxId?: string }[],
): string | null {
  if (selected?.kind === 'box') return selected.id;
  if (selected?.kind !== 'customer') return null;
  return customers.find((customer) => customer.id === selected.id)?.boxId ?? null;
}

/** `MapElement.key` dos clientes ligados a uma caixa. */
export function customerKeysOfBox(
  customers: readonly { id?: string; boxId?: string }[],
  boxId: string | null,
): ReadonlySet<string> {
  return new Set(
    boxId ? customers.filter((customer) => customer.boxId === boxId).map((customer) => `customer:${customer.id}`) : [],
  );
}

/** Pixels do mapa (Web Mercator, o mesmo do Leaflet). */
function project({ lat, lng }: GeoPoint, zoom: number): { x: number; y: number } {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((Math.max(-85.05, Math.min(85.05, lat)) * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}
