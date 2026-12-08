/**
 * Quadro de ligações da OLT (RI-59): as portas PON de uma placa numa coluna e as fibras dos cabos
 * da OLT na outra, no mesmo formato do quadro de fusões (`BoardRow`). Regra pura.
 */
import { AttachedCableResponse, AttachmentRole, FiberEnd, OltPortResponse } from '../api/api-types';
import { FiberIndex, FiberInfo } from './box-interior';
import { opticalColor } from './optical-catalog';
import { BoardEndpoint, BoardRow, ColumnSource, SourceOption, rowKey, sourceKey, tubeLabel } from './splice-columns';

const ROLE_SHORT: Record<AttachmentRole, string> = { END: 'chega', PASS_THROUGH: 'passa', START: 'sai' };

function two(n: number): string {
  return String(n).padStart(2, '0');
}

/** Ponta da fibra que fica na OLT: A quando o cabo sai dela, B quando chega. */
export function oltEnd(role: AttachmentRole | undefined): FiberEnd {
  return role === 'END' ? 'B' : 'A';
}

function slotsOf(ports: readonly OltPortResponse[]): number[] {
  return [...new Set(ports.map((port) => port.slotNumber ?? 0))].sort((a, b) => a - b);
}

function fibersOf(index: FiberIndex, cableId: string): FiberInfo[] {
  return [...index.values()]
    .filter((info) => info.cableId === cableId)
    .sort((a, b) => a.tubeNumber - b.tubeNumber || a.numberInTube - b.numberInTube);
}

/** Opções do seletor: cada placa (portas PON) e cada cabo da OLT que já tem fibras. */
export function oltLinkOptions(
  ports: readonly OltPortResponse[],
  cables: readonly AttachedCableResponse[],
  index: FiberIndex,
): SourceOption[] {
  const slots = slotsOf(ports).map((slot): SourceOption => {
    const source: ColumnSource = { kind: 'pon', slot };
    return { key: sourceKey(source), label: `Placa ${slot} · portas PON`, source, tubes: [] };
  });
  const cableOptions = cables.flatMap((cable): SourceOption[] => {
    const fibers = fibersOf(index, cable.cableId ?? '');
    if (fibers.length === 0) return [];
    const tubes = new Map<number, FiberInfo>();
    for (const info of fibers) if (!tubes.has(info.tubeNumber)) tubes.set(info.tubeNumber, info);
    const source: ColumnSource = { kind: 'cable', cableId: cable.cableId ?? '', tube: fibers[0].tubeNumber };
    const name = cable.name ?? 'Cabo sem nome';
    return [
      {
        key: sourceKey(source),
        label: cable.attachmentRole ? `${name} · ${ROLE_SHORT[cable.attachmentRole]}` : name,
        source,
        tubes: [...tubes.values()].map((info) => ({
          number: info.tubeNumber,
          label: tubeLabel(info.tubeNumber, info.tubeColor),
        })),
      },
    ];
  });
  return [...slots, ...cableOptions];
}

/** Colunas iniciais: a primeira placa à esquerda e o primeiro cabo à direita. */
export function initialOltSources(options: readonly SourceOption[]): [ColumnSource | null, ColumnSource | null] {
  const pon = options.find((option) => option.source.kind === 'pon')?.source ?? null;
  const cable = options.find((option) => option.source.kind === 'cable')?.source ?? null;
  return [pon, cable];
}

/** "→ AL-01, Verde 1". */
function fiberAway(info: FiberInfo | undefined): string {
  if (!info) return '→ fibra de outro cabo';
  const color = info.color ? opticalColor(info.color).label : 'fibra';
  return `→ ${info.cableName}, ${color} ${info.numberInTube}`;
}

function ponRows(
  ports: readonly OltPortResponse[],
  slot: number,
  index: FiberIndex,
  visible: ReadonlySet<string>,
): BoardRow[] {
  return ports
    .filter((port) => (port.slotNumber ?? 0) === slot)
    .sort((a, b) => (a.portNumber ?? 0) - (b.portNumber ?? 0))
    .map((port): BoardRow => {
      const endpoint: BoardEndpoint = { kind: 'olt-port', portId: port.id ?? '' };
      const base = { key: rowKey(endpoint), label: `PON ${port.portNumber}`, number: two(port.portNumber ?? 0), endpoint };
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
      if (port.status === 'RESERVED') return { ...base, state: 'busy', reason: 'reservada' };
      if (port.status === 'FAULTY') return { ...base, state: 'busy', reason: 'com defeito' };
      return { ...base, state: 'free', reason: null };
    });
}

function cableRows(
  ports: readonly OltPortResponse[],
  cables: readonly AttachedCableResponse[],
  index: FiberIndex,
  source: { cableId: string; tube: number },
  visible: ReadonlySet<string>,
): BoardRow[] {
  const end = oltEnd(cables.find((cable) => cable.cableId === source.cableId)?.attachmentRole);
  const portByFiber = new Map(ports.filter((port) => port.fiberId).map((port) => [port.fiberId ?? '', port]));
  return fibersOf(index, source.cableId)
    .filter((info) => info.tubeNumber === source.tube)
    .map((info): BoardRow => {
      const endpoint: BoardEndpoint = { kind: 'fiber', fiberId: info.id, end };
      const base = {
        key: rowKey(endpoint),
        label: info.color ? opticalColor(info.color).label : 'Fibra',
        number: two(info.numberInTube),
        color: info.color,
        endpoint,
      };
      const port = portByFiber.get(info.id);
      if (port?.id) {
        const linkedKey = `o:${port.id}`;
        return {
          ...base,
          state: 'linked',
          reason: null,
          linkedKey,
          awayText: visible.has(linkedKey) ? undefined : `→ Placa ${port.slotNumber}, PON ${port.portNumber}`,
        };
      }
      if (info.status === 'BROKEN') return { ...base, state: 'busy', reason: 'rompida' };
      if (info.status === 'RESERVED') return { ...base, state: 'busy', reason: 'reservada' };
      if (info.ends.find((item) => item.end === end)?.link?.id) {
        return { ...base, state: 'busy', reason: 'ligada em outro lugar' };
      }
      return { ...base, state: 'free', reason: null };
    });
}

/** Linhas de uma coluna; `visible` são as keys das duas colunas (para decidir o `awayText`). */
export function oltLinkRows(
  source: ColumnSource,
  ports: readonly OltPortResponse[],
  cables: readonly AttachedCableResponse[],
  index: FiberIndex,
  visible: ReadonlySet<string>,
): BoardRow[] {
  if (source.kind === 'pon') return ponRows(ports, source.slot, index, visible);
  if (source.kind === 'cable') return cableRows(ports, cables, index, source, visible);
  return [];
}
