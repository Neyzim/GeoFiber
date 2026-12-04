/**
 * Busca global da barra superior (RI-46): acha clientes, caixas, OLTs e cabos pelo nome e leva até
 * eles. Não filtra o mapa — isso é papel do "Filtrar a lista" da legenda.
 */
import { MapCable, MapElement } from './map-element';
import { groupDefinition, roleDefinition, statusDefinition } from './network-catalog';
import { normalize } from './network-map-state';

export type SearchGroupKey = 'customer' | 'box' | 'olt' | 'cable';

export interface SearchHit {
  key: string;
  target: { type: 'element'; key: string } | { type: 'cable'; id: string };
  name: string;
  hint: string;
  icon: string;
  color: string;
}

export interface SearchGroup {
  key: SearchGroupKey;
  label: string;
  hits: readonly SearchHit[];
}

export const SEARCH_MIN_LENGTH = 2;
export const SEARCH_GROUP_LIMIT = 5;

const GROUP_ORDER: readonly { key: SearchGroupKey; label: string }[] = [
  { key: 'customer', label: 'Clientes' },
  { key: 'box', label: 'Caixas' },
  { key: 'olt', label: 'OLTs' },
  { key: 'cable', label: 'Cabos' },
];

/** Forma de comparação: sem acento, sem caixa e só letras e dígitos ("CTO-12" → "cto12"). */
export function searchKey(value: string): string {
  return normalize(value).replace(/[^a-z0-9]/g, '');
}

function elementGroupKey(element: MapElement): SearchGroupKey {
  return element.kind === 'customer' ? 'customer' : element.kind === 'olt' ? 'olt' : 'box';
}

export function searchNetwork(
  term: string,
  elements: readonly MapElement[],
  cables: readonly MapCable[],
  limit: number = SEARCH_GROUP_LIMIT,
): SearchGroup[] {
  const wanted = searchKey(term);
  if (wanted.length < SEARCH_MIN_LENGTH) return [];

  const found = new Map<SearchGroupKey, { hit: SearchHit; starts: boolean }[]>();
  const add = (group: SearchGroupKey, hit: SearchHit) => {
    const key = searchKey(hit.name);
    if (!key.includes(wanted)) return;
    const list = found.get(group) ?? [];
    list.push({ hit, starts: key.startsWith(wanted) });
    found.set(group, list);
  };

  for (const element of elements) {
    const group = groupDefinition(element.group);
    add(elementGroupKey(element), {
      key: element.key,
      target: { type: 'element', key: element.key },
      name: element.name,
      hint: `${group.label} · ${statusDefinition(element.status).label}`,
      icon: group.icon,
      color: group.color,
    });
  }
  for (const cable of cables) {
    const role = roleDefinition(cable.role);
    add('cable', {
      key: `cable:${cable.id}`,
      target: { type: 'cable', id: cable.id },
      name: cable.name,
      hint: `${role.label} · ${statusDefinition(cable.status).label}`,
      icon: role.icon,
      color: role.color,
    });
  }

  return GROUP_ORDER.filter((group) => found.has(group.key)).map((group) => ({
    key: group.key,
    label: group.label,
    hits: found
      .get(group.key)!
      .sort((a, b) => Number(b.starts) - Number(a.starts) || a.hit.name.localeCompare(b.hit.name, 'pt-BR'))
      .slice(0, limit)
      .map((item) => item.hit),
  }));
}
