/**
 * Colunas do quadro de fusões (RI-52): o que cada coluna pode mostrar (cabo e tubo, ou splitter não
 * conectorizado / entrada do conectorizado), as linhas com o estado de cada ponta e para onde vai a
 * ligação. Regra pura; nenhum código do backend sai daqui para a tela.
 */
import { AttachmentRole, BoxOverviewResponse, FiberEnd, OpticalColor, SplitterResponse } from '../api/api-types';
import { FiberIndex, FiberInfo, outputNumber } from './box-interior';
import { CableView, FiberRow, boxFiberMap, splitterPortName, splitterShort } from './fiber-destinations';
import { opticalColor } from './optical-catalog';
import { isConnectorized } from './port-board';
import { defaultSpliceCables, fiberPick } from './splice-board';
import { outputShareText } from './splitter-shares';

/** Coluna do quadro: tubo de um cabo, splitter ou (na OLT) as portas PON de uma placa. */
export type ColumnSource =
  | { kind: 'cable'; cableId: string; tube: number }
  | { kind: 'splitter'; splitterId: string }
  | { kind: 'pon'; slot: number };

export interface SourceOption {
  key: string;
  label: string;
  source: ColumnSource;
  tubes: { number: number; label: string }[];
}

export type BoardEndpoint =
  | { kind: 'fiber'; fiberId: string; end: FiberEnd }
  | { kind: 'splitter-port'; splitterId: string; portId: string }
  | { kind: 'olt-port'; portId: string };

export interface BoardRow {
  key: string;
  label: string;
  /** "01".."12"; vazio na entrada do splitter. */
  number: string;
  color?: OpticalColor;
  endpoint: BoardEndpoint;
  state: 'free' | 'linked' | 'busy';
  reason: string | null;
  spliceId?: string;
  /** `key` da outra ponta da emenda ou da ligação. */
  linkedKey?: string;
  /** "→ Cabo 03, Azul 4" quando a outra ponta não está em nenhuma coluna visível. */
  awayText?: string;
  /** Fibra livre que passa direto pela caixa: pode ser cortada aqui (sangria). */
  passThrough?: true;
  /** Pedaço de fibra cortada nesta caixa: o que chega ou o que segue. */
  cut?: 'arrives' | 'leaves';
}

const ROLE_SHORT: Record<AttachmentRole, string> = { END: 'chega', PASS_THROUGH: 'passa', START: 'sai' };
const CUT_TEXT = { arrives: 'chega', leaves: 'segue' } as const;

export function rowKey(endpoint: BoardEndpoint): string {
  if (endpoint.kind === 'fiber') return `f:${endpoint.fiberId}`;
  return endpoint.kind === 'olt-port' ? `o:${endpoint.portId}` : `s:${endpoint.portId}`;
}

/** Chave da opção do seletor que mostra esta coluna. */
export function sourceKey(source: ColumnSource): string {
  if (source.kind === 'cable') return `c:${source.cableId}`;
  return source.kind === 'pon' ? `p:${source.slot}` : `s:${source.splitterId}`;
}

export function tubeLabel(number: number, color: OpticalColor | undefined): string {
  return color ? `Tubo ${opticalColor(color).label}` : `Tubo ${number}`;
}

function splitters(overview: BoxOverviewResponse): SplitterResponse[] {
  return overview.splitters ?? [];
}

/** Opções do seletor das colunas: cabos (chega → passa → sai) e depois os splitters. */
export function columnOptions(overview: BoxOverviewResponse, index: FiberIndex): SourceOption[] {
  const cables = boxFiberMap(overview, index)
    .filter((cable) => !cable.empty)
    .map((cable): SourceOption => {
      const source: ColumnSource = { kind: 'cable', cableId: cable.cableId, tube: cable.tubes[0].number };
      return {
        key: sourceKey(source),
        label: cable.role ? `${cable.name} · ${ROLE_SHORT[cable.role]}` : cable.name,
        source,
        tubes: cable.tubes.map((tube) => ({ number: tube.number, label: tubeLabel(tube.number, tube.color) })),
      };
    });
  const splitterOptions = splitters(overview).map((splitter): SourceOption => {
    const source: ColumnSource = { kind: 'splitter', splitterId: splitter.id ?? '' };
    const name = splitterShort(splitter);
    return { key: sourceKey(source), label: isConnectorized(splitter) ? `${name} · entrada` : name, source, tubes: [] };
  });
  return [...cables, ...splitterOptions];
}

/** "Saída 1 · 10%" no desbalanceado (RI-65). */
function withShare(label: string, port: { sharePercent?: number }): string {
  const share = outputShareText(port);
  return share ? `${label} · ${share}` : label;
}

function two(n: number): string {
  return String(n).padStart(2, '0');
}

/** "→ CABO-03, Azul 4". */
function fiberAway(info: FiberInfo | undefined): string {
  if (!info) return '→ fibra de outro cabo';
  const color = info.color ? opticalColor(info.color).label : 'fibra';
  return `→ ${info.cableName}, ${color} ${info.numberInTube}`;
}

/** "→ Splitter 1:4, entrada" / "→ Splitter 1:4, saída 2". */
function splitterAway(overview: BoxOverviewResponse, portId: string): string {
  const name = splitterPortName(splitters(overview), portId);
  return name ? `→ ${name.replace(' · ', ', ')}` : '→ splitter';
}

function fiberRow(
  overview: BoxOverviewResponse,
  index: FiberIndex,
  row: FiberRow,
  visible: ReadonlySet<string>,
): BoardRow {
  const info = row.fiber;
  const endpoint: BoardEndpoint = { kind: 'fiber', fiberId: info.id, end: row.end };
  const boxId = overview.box?.id ?? '';
  const cut: BoardRow['cut'] = !boxId
    ? undefined
    : info.endBoxId === boxId
      ? 'arrives'
      : info.startBoxId === boxId
        ? 'leaves'
        : undefined;
  const color = info.color ? opticalColor(info.color).label : 'Fibra';
  const base = {
    key: rowKey(endpoint),
    label: cut ? `${color} · ${CUT_TEXT[cut]}` : color,
    number: two(info.numberInTube),
    color: info.color,
    endpoint,
    ...(cut ? { cut } : {}),
  };
  const destination = row.destination;
  if (destination.kind === 'splice') {
    const linkedKey = `f:${destination.otherFiberId}`;
    return {
      ...base,
      state: 'linked',
      reason: null,
      spliceId: destination.spliceId,
      linkedKey,
      awayText: visible.has(linkedKey) ? undefined : fiberAway(index.get(destination.otherFiberId ?? '')),
    };
  }
  if (destination.kind === 'splitter-in' || destination.kind === 'splitter-out') {
    const portId = info.ends.find((item) => item.end === row.end)?.link?.id ?? '';
    const linkedKey = `s:${portId}`;
    return {
      ...base,
      state: 'linked',
      reason: null,
      linkedKey,
      awayText: visible.has(linkedKey) ? undefined : splitterAway(overview, portId),
    };
  }
  if (destination.kind === 'pass-through') {
    return { ...base, state: 'free', reason: null, passThrough: true };
  }
  if (destination.kind === 'free') {
    return { ...base, state: 'free', reason: null };
  }
  const pick = fiberPick(info, row.end, { boxId: overview.box?.id ?? '', splices: overview.splices ?? [] });
  return { ...base, state: 'busy', reason: pick.reason ?? destination.text };
}

function splitterRows(
  overview: BoxOverviewResponse,
  index: FiberIndex,
  splitterId: string,
  visible: ReadonlySet<string>,
): BoardRow[] {
  const splitter = splitters(overview).find((item) => item.id === splitterId);
  if (!splitter) return [];
  const connectorized = isConnectorized(splitter);
  const ports = [...(splitter.ports ?? [])]
    .filter((port) => port.direction === 'INPUT' || !connectorized)
    .sort((a, b) => (a.direction === 'INPUT' ? -1 : b.direction === 'INPUT' ? 1 : (a.portNumber ?? 0) - (b.portNumber ?? 0)));
  return ports.map((port): BoardRow => {
    const endpoint: BoardEndpoint = { kind: 'splitter-port', splitterId, portId: port.id ?? '' };
    const input = port.direction === 'INPUT';
    const base = {
      key: rowKey(endpoint),
      label: input ? 'Entrada' : withShare(`Saída ${outputNumber(port)}`, port),
      number: input ? '' : two(outputNumber(port)),
      endpoint,
    };
    if (port.fiberId) {
      const linkedKey = `f:${port.fiberId}`;
      const info = index.get(port.fiberId);
      return {
        ...base,
        color: info?.color,
        state: 'linked',
        reason: null,
        linkedKey,
        awayText: visible.has(linkedKey) ? undefined : fiberAway(info),
      };
    }
    if (port.linkedPortId) {
      // Splitter ligado em splitter (RN-47): a outra ponta é a porta do outro splitter.
      const linkedKey = `s:${port.linkedPortId}`;
      return {
        ...base,
        state: 'linked',
        reason: null,
        linkedKey,
        awayText: visible.has(linkedKey) ? undefined : splitterAway(overview, port.linkedPortId),
      };
    }
    if (port.servicePortId) return { ...base, state: 'busy', reason: 'ligada a uma porta de atendimento' };
    return { ...base, state: 'free', reason: null };
  });
}

function cableTube(cables: readonly CableView[], source: { cableId: string; tube: number }) {
  return cables.find((cable) => cable.cableId === source.cableId)?.tubes.find((tube) => tube.number === source.tube);
}

/** Linhas de uma coluna; `visible` são as keys das duas colunas (para decidir o `awayText`). */
export function columnRows(
  overview: BoxOverviewResponse,
  index: FiberIndex,
  source: ColumnSource,
  visible: ReadonlySet<string>,
): BoardRow[] {
  if (source.kind === 'splitter') return splitterRows(overview, index, source.splitterId, visible);
  if (source.kind === 'pon') return [];
  const tube = cableTube(boxFiberMap(overview, index), source);
  return (tube?.rows ?? []).map((row) => fiberRow(overview, index, row, visible));
}

/** Keys das linhas de uma coluna (para montar o `visible` antes das linhas). */
export function columnKeys(overview: BoxOverviewResponse, index: FiberIndex, source: ColumnSource): string[] {
  return columnRows(overview, index, source, new Set()).map((row) => row.key);
}

/** Colunas iniciais: o cabo que chega à esquerda e outro cabo à direita, no primeiro tubo. */
export function initialSources(
  overview: BoxOverviewResponse,
  index: FiberIndex,
): [ColumnSource | null, ColumnSource | null] {
  const cables = boxFiberMap(overview, index).filter((cable) => !cable.empty);
  const [left, right] = defaultSpliceCables(cables.map((cable) => ({ cableId: cable.cableId, attachmentRole: cable.role })));
  const toSource = (cableId: string | null): ColumnSource | null => {
    const cable = cables.find((item) => item.cableId === cableId);
    return cable ? { kind: 'cable', cableId: cable.cableId, tube: cable.tubes[0].number } : null;
  };
  return [toSource(left), toSource(right)];
}
