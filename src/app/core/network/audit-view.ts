import { AuditAction, AuditDetail, AuditEntry, AuditItem, AuditKind, AuditUser } from '../api/audit-types';
import type { GeoPath, GeoPoint } from '../models/geo.model';

/** Artigo, nome no singular e no plural de cada tipo de item, em português simples. */
const NOUNS: Record<AuditKind, { article: 'o' | 'a'; singular: string; plural: string }> = {
  OLT: { article: 'a', singular: 'OLT', plural: 'OLTs' },
  BOX: { article: 'a', singular: 'caixa', plural: 'caixas' },
  CABLE: { article: 'o', singular: 'cabo', plural: 'cabos' },
  CUSTOMER: { article: 'o', singular: 'cliente', plural: 'clientes' },
  MEMBERSHIP: { article: 'o', singular: 'acesso de', plural: 'acessos' },
  OLT_PORT: { article: 'a', singular: 'porta', plural: 'portas PON' },
  TRAY: { article: 'a', singular: 'bandeja', plural: 'bandejas' },
  SPLICE: { article: 'a', singular: 'fusão', plural: 'fusões' },
  SPLITTER: { article: 'o', singular: 'splitter', plural: 'splitters' },
  SERVICE_PORT: { article: 'a', singular: 'porta', plural: 'portas de atendimento' },
  CONNECTION: { article: 'a', singular: 'conexão', plural: 'conexões' },
  TUBE: { article: 'o', singular: 'tubo', plural: 'tubos' },
  FIBER: { article: 'a', singular: 'fibra', plural: 'fibras' },
  CABLE_ATTACHMENT: { article: 'a', singular: 'ligação do cabo', plural: 'ligações do cabo' },
  SPLITTER_PORT: { article: 'a', singular: 'porta do splitter', plural: 'portas do splitter' },
  FIBER_END: { article: 'a', singular: 'ponta de fibra', plural: 'pontas de fibra' },
};

const VERBS: Record<AuditAction, string> = {
  CREATE: 'criou',
  UPDATE: 'alterou',
  DELETE: 'excluiu',
};

/** Nome do tipo sem artigo: singular, ou plural quando `count` passa de 1. */
export function kindNoun(kind: AuditKind, count = 1): string {
  const noun = NOUNS[kind];
  if (!noun) return '';
  return count > 1 ? noun.plural : noun.singular;
}

/** Frase da entrada, sem o autor: "excluiu o cabo CABO-07", "criou 312 caixas". */
export function entrySentence(entry: AuditEntry): string {
  const main = entry.main;
  if (!main?.kind || !main.action) return '';
  const verb = VERBS[main.action];
  if (!verb || !NOUNS[main.kind]) return 'fez uma alteração';
  const count = entry.itemCount ?? 1;
  if (count > 1) return `${verb} ${count} ${kindNoun(main.kind, count)}`;

  const { article, singular } = NOUNS[main.kind];
  const label = (main.label ?? '').trim();
  if (!label) return `${verb} ${article} ${singular} (sem nome)`;

  const lowerLabel = label.toLowerCase();
  if (lowerLabel === singular.toLowerCase()) return `${verb} ${article} ${singular}`;
  // Rótulo que já começa pelo nome do tipo ("Tubo 2"): usa só o rótulo.
  // Se a primeira palavra é sigla (todo em maiúsculas, como "OLT 2"), não mexe: segue noun + rótulo.
  const firstWord = label.split(' ')[0];
  const isAcronym = firstWord === firstWord.toUpperCase() && /[A-Z]/.test(firstWord);
  if (!isAcronym && lowerLabel.startsWith(`${singular.toLowerCase()} `)) {
    return `${verb} ${article} ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
  }
  return `${verb} ${article} ${singular} ${label}`;
}

/** Quem fez: sem usuário = sistema; usuário sem nome = conta já removida. */
export function personName(user: AuditUser | undefined | null): string {
  if (!user) return 'Sistema';
  return user.name?.trim() ? user.name : 'Conta removida';
}

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});
const TIME_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** "Hoje", "Ontem" ou dd/MM/aaaa, no horário local. */
export function dayLabel(at: string, now: Date): string {
  const date = new Date(at);
  if (!at || Number.isNaN(date.getTime())) return '';
  const day = startOfDay(date);
  const today = startOfDay(now);
  if (day.getTime() === today.getTime()) return 'Hoje';
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (day.getTime() === yesterday.getTime()) return 'Ontem';
  return DATE_FORMAT.format(day);
}

/** HH:mm no horário local. */
export function timeLabel(at: string): string {
  const date = new Date(at);
  if (!at || Number.isNaN(date.getTime())) return '';
  return TIME_FORMAT.format(date);
}

/** Agrupa por dia na ordem de chegada; dias consecutivos iguais ficam juntos. */
export function groupByDay(
  entries: readonly AuditEntry[],
  now: Date,
): { label: string; entries: AuditEntry[] }[] {
  const groups: { label: string; entries: AuditEntry[] }[] = [];
  for (const entry of entries) {
    const label = dayLabel(entry.at ?? '', now);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.entries.push(entry);
    else groups.push({ label, entries: [entry] });
  }
  return groups;
}

/** Dias locais yyyy-MM-dd viram instantes ISO UTC; `to` é o início do dia seguinte. */
export function periodBounds(
  fromDay: string | null,
  toDay: string | null,
): { from?: string; to?: string } {
  const bounds: { from?: string; to?: string } = {};
  const parse = (day: string, plus: number): string | undefined => {
    const [y, m, d] = day.split('-').map(Number);
    if (!y || !m || !d) return undefined;
    return new Date(y, m - 1, d + plus).toISOString();
  };
  const from = fromDay ? parse(fromDay, 0) : undefined;
  const to = toDay ? parse(toDay, 1) : undefined;
  if (from) bounds.from = from;
  if (to) bounds.to = to;
  return bounds;
}

/** Marcador de onde um item ficava: cinza, tracejado. */
export interface HistoryMarker {
  key: string;
  label: string;
  point: GeoPoint;
}

const HISTORY_COLOR = '#757575';

function lngLat(value: unknown): GeoPoint | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const [lng, lat] = value as unknown[];
  return typeof lng === 'number' && typeof lat === 'number' ? { lat, lng } : null;
}

/** Linha ou ponto do item; outros tipos de geometria não são desenhados. */
/** Item movido numa alteração: o backend manda também a posição de antes. */
function wasMoved(item: AuditItem): boolean {
  return item.action === 'UPDATE' && !!item.geometryBefore;
}

/** Forma no mapa: num item movido, a posição de antes (onde ficava); nos outros casos, a da entrada. */
function itemShape(item: AuditItem): { line?: GeoPoint[]; point?: GeoPoint } {
  const geometry = (wasMoved(item) ? item.geometryBefore : item.geometry) as
    | { type?: string; coordinates?: unknown }
    | undefined;
  if (!geometry || !Array.isArray(geometry.coordinates)) return {};
  if (geometry.type === 'LineString') {
    const line = geometry.coordinates.map(lngLat).filter((p): p is GeoPoint => !!p);
    return line.length >= 2 ? { line } : {};
  }
  if (geometry.type === 'Point') {
    const point = lngLat(geometry.coordinates);
    return point ? { point } : {};
  }
  return {};
}

/** Onde os itens da entrada ficavam: cabos viram linhas tracejadas e o resto vira marcador. */
export function historyShapes(detail: AuditDetail): { paths: GeoPath[]; markers: HistoryMarker[] } {
  const paths: GeoPath[] = [];
  const markers: HistoryMarker[] = [];
  for (const item of detail.items ?? []) {
    const { line, point } = itemShape(item);
    if (line) {
      paths.push({
        id: `history-${item.id}`,
        points: line,
        color: HISTORY_COLOR,
        weight: 4,
        dashArray: '8 6',
        emphasis: true,
        interactive: false,
      });
    } else if (point) {
      markers.push({ key: `history-${item.id}`, label: item.label ?? '', point });
    }
  }
  return { paths, markers };
}

/** Pontos para enquadrar o que a entrada mostra no mapa. */
export function historyFocusPoints(detail: AuditDetail): GeoPoint[] {
  const { paths, markers } = historyShapes(detail);
  return [...paths.flatMap((path) => path.points), ...markers.map((marker) => marker.point)];
}

const BANNER_DATE = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Texto da faixa: onde o item ficava (exclusão ou item movido) ou a posição dele (criação e outras alterações). */
export function historyBannerText(detail: AuditDetail): string {
  const main = (detail.items ?? []).find((item) => {
    const { line, point } = itemShape(item);
    return !!line || !!point;
  });
  const label = (main?.label ?? '').trim() || 'item';
  const date = detail.at ? new Date(detail.at) : null;
  const when =
    date && !Number.isNaN(date.getTime())
      ? BANNER_DATE.format(date).replace(',', '').replace(/\s+/g, ' ')
      : '';
  const suffix = when ? ` em ${when}` : '';
  switch (main?.action) {
    case 'DELETE':
      return `Onde ficava ${label} · exclusão${suffix}`;
    case 'CREATE':
      return `Posição de ${label} · criação${suffix}`;
    case 'UPDATE':
      return wasMoved(main)
        ? `Onde ficava ${label} antes da alteração${suffix}`
        : `Posição de ${label} depois da alteração${suffix}`;
    default:
      return `Posição de ${label} · alteração${suffix}`;
  }
}

/** O que fazer ao abrir uma entrada no mapa: mostrar a posição ou avisar que não há. */
export function historyOpenOutcome(detail: AuditDetail): 'show' | 'no-position' {
  return historyFocusPoints(detail).length > 0 ? 'show' : 'no-position';
}
