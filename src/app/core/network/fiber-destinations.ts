/**
 * Diagrama de fusões: o destino de cada fibra de cada cabo da caixa, em frase curta, e os
 * splitters com as suas saídas. Regra pura, lida pela lista do celular e pelo desenho do computador.
 * Nenhum código do backend sai daqui para a tela.
 */
import {
  AttachmentRole,
  BoxOverviewResponse,
  FiberEnd,
  OpticalColor,
  SplitterResponse,
} from '../api/api-types';
import { FiberIndex, FiberInfo, SPLITTER_RATIOS, outputNumber } from './box-interior';
import { opticalColor } from './optical-catalog';
import { attachmentText, usedEnd } from './splice-board';
import { shareSummary } from './splitter-shares';

export type DestinationKind =
  | 'splice'
  | 'splitter-in'
  | 'splitter-out'
  | 'connector'
  | 'service-port'
  | 'pass-through'
  | 'free'
  | 'broken'
  | 'reserved'
  | 'elsewhere';

export interface FiberDestination {
  kind: DestinationKind;
  /** Texto curto da linha ("→ Splitter 1:16", "livre"). */
  text: string;
  spliceId?: string;
  splitterId?: string;
  connectionId?: string;
  servicePortId?: string;
  /** A outra fibra da fusão ou do conector. */
  otherFiberId?: string;
}

export interface FiberRow {
  fiber: FiberInfo;
  /** Ponta da fibra considerada nesta caixa. */
  end: FiberEnd;
  /** Papel da fibra nesta caixa (o do cabo, ou chega/sai num pedaço cortado aqui). */
  role?: AttachmentRole;
  destination: FiberDestination;
}

export interface TubeView {
  number: number;
  color?: OpticalColor;
  used: number;
  total: number;
  rows: FiberRow[];
}

export interface CableView {
  cableId: string;
  name: string;
  role: AttachmentRole | undefined;
  roleText: string;
  tubes: TubeView[];
  empty: boolean;
}

export interface SplitterOutput {
  number: number;
  used: boolean;
  text: string;
  customer?: string;
}

export interface SplitterView {
  id: string;
  label: string;
  inputText: string;
  outputs: SplitterOutput[];
}

const NOT_USED: ReadonlySet<DestinationKind> = new Set(['free', 'pass-through', 'broken', 'reserved']);
const ROLE_ORDER: Record<string, number> = { END: 0, PASS_THROUGH: 1, none: 2, START: 3 };

/** "Splitter 1:16"; desbalanceado: "Splitter 1:2 10/90" ou "Splitter 1:4 desbalanceado" (RI-65). */
export function splitterShort(splitter: Pick<SplitterResponse, 'ratio'> & Partial<Pick<SplitterResponse, 'balanced' | 'ports'>>): string {
  const ratio = SPLITTER_RATIOS.find((item) => item.ratio === splitter.ratio)?.label ?? '?';
  const summary = shareSummary(splitter);
  return summary ? `Splitter ${ratio} ${summary}` : `Splitter ${ratio}`;
}

/** "BACKBONE · Verde 1": cabo, cor do tubo e número da fibra no tubo. */
function shortFiber(info: FiberInfo | undefined): string {
  if (!info) return 'fibra de outro cabo';
  const tube = info.tubeColor ? opticalColor(info.tubeColor).label : `tubo ${info.tubeNumber}`;
  return `${info.cableName} · ${tube} ${info.numberInTube}`;
}

/** Índices do overview para achar o que está ligado nesta caixa. */
function boxContext(overview: BoxOverviewResponse) {
  const splices = new Map((overview.splices ?? []).map((item) => [item.id ?? '', item]));
  const connectors = new Map(
    (overview.connections ?? []).filter((item) => item.type === 'CONNECTOR').map((item) => [item.id ?? '', item]),
  );
  const servicePorts = new Map((overview.servicePorts ?? []).map((item) => [item.id ?? '', item]));
  const splitterPorts = new Map<string, { splitter: SplitterResponse; portNumber?: number; direction?: string }>();
  for (const splitter of overview.splitters ?? []) {
    for (const port of splitter.ports ?? []) {
      if (port.id) splitterPorts.set(port.id, { splitter, portNumber: port.portNumber, direction: port.direction });
    }
  }
  const customerByPort = new Map<string, string>();
  for (const customer of overview.customers ?? []) {
    if (customer.servicePortId) customerByPort.set(customer.servicePortId, customer.name ?? '(sem nome)');
  }
  return { splices, connectors, servicePorts, splitterPorts, customerByPort };
}

type BoxContext = ReturnType<typeof boxContext>;

/** A ponta tem ligação que existe neste overview. */
function linkedHere(info: FiberInfo, end: FiberEnd, context: BoxContext): boolean {
  const link = info.ends.find((item) => item.end === end)?.link;
  if (!link?.id) return false;
  switch (link.type) {
    case 'FUSION':
      return context.splices.has(link.id);
    case 'CONNECTOR':
      return context.connectors.has(link.id);
    case 'SPLITTER_PORT':
      return context.splitterPorts.has(link.id);
    case 'SERVICE_PORT':
      return context.servicePorts.has(link.id);
    default:
      return false;
  }
}

function rowEnd(info: FiberInfo, role: AttachmentRole | undefined, context: BoxContext): FiberEnd {
  if (role === 'END') return usedEnd(role, 'in');
  if (role === 'START') return usedEnd(role, 'out');
  if (linkedHere(info, 'B', context)) return 'B';
  if (linkedHere(info, 'A', context)) return 'A';
  return 'B';
}

function destination(
  info: FiberInfo,
  end: FiberEnd,
  role: AttachmentRole | undefined,
  index: FiberIndex,
  context: BoxContext,
): FiberDestination {
  if (info.status === 'BROKEN') return { kind: 'broken', text: 'rompida' };
  if (info.status === 'RESERVED') return { kind: 'reserved', text: 'reservada' };
  const link = info.ends.find((item) => item.end === end)?.link;
  if (!link?.id) {
    return role === 'PASS_THROUGH' ? { kind: 'pass-through', text: 'passa direto' } : { kind: 'free', text: 'livre' };
  }
  const id = link.id;
  if (link.type === 'FUSION' && context.splices.has(id)) {
    const splice = context.splices.get(id)!;
    const other = splice.inputFiberId === info.id ? splice.outputFiberId : splice.inputFiberId;
    return { kind: 'splice', spliceId: id, otherFiberId: other, text: `→ ${shortFiber(index.get(other ?? ''))}` };
  }
  if (link.type === 'CONNECTOR' && context.connectors.has(id)) {
    const connection = context.connectors.get(id)!;
    const other = connection.fiberAId === info.id ? connection.fiberBId : connection.fiberAId;
    return { kind: 'connector', connectionId: id, otherFiberId: other, text: '→ conector' };
  }
  if (link.type === 'SPLITTER_PORT' && context.splitterPorts.has(id)) {
    const { splitter, portNumber, direction } = context.splitterPorts.get(id)!;
    const name = splitterShort(splitter);
    if (direction === 'INPUT') return { kind: 'splitter-in', splitterId: splitter.id, text: `→ ${name}` };
    return {
      kind: 'splitter-out',
      splitterId: splitter.id,
      text: `← ${name} · saída ${outputNumber({ portNumber })}`,
    };
  }
  if (link.type === 'SERVICE_PORT' && context.servicePorts.has(id)) {
    const port = context.servicePorts.get(id)!;
    const customer = context.customerByPort.get(id);
    return {
      kind: 'service-port',
      servicePortId: id,
      text: `→ porta ${port.portNumber}${customer ? ` · ${customer}` : ''}`,
    };
  }
  if (link.type === 'OLT_PORT') return { kind: 'elsewhere', text: 'ligada à OLT' };
  return { kind: 'elsewhere', text: 'em outra caixa' };
}

/**
 * Papel da fibra nesta caixa. Fibra cortada aqui (sangria): o pedaço que termina na caixa chega
 * (`END`) e o que começa nela sai (`START`); senão, vale o papel do cabo.
 */
export function fiberRoleAt(
  info: Pick<FiberInfo, 'startBoxId' | 'endBoxId'>,
  boxId: string,
  cableRole: AttachmentRole | undefined,
): AttachmentRole | undefined {
  if (boxId && info.endBoxId === boxId) return 'END';
  if (boxId && info.startBoxId === boxId) return 'START';
  return cableRole;
}

/** Cabos da caixa (chegam, passam, saem) com tubos e fibras e o destino de cada fibra. */
export function boxFiberMap(overview: BoxOverviewResponse, index: FiberIndex): CableView[] {
  const context = boxContext(overview);
  const boxId = overview.box?.id ?? '';
  const cables = [...(overview.cables ?? [])].sort(
    (a, b) => ROLE_ORDER[a.attachmentRole ?? 'none'] - ROLE_ORDER[b.attachmentRole ?? 'none'],
  );
  return cables.map((cable) => {
    const cableId = cable.cableId ?? '';
    const role = cable.attachmentRole;
    const tubes = new Map<number, TubeView>();
    for (const info of index.values()) {
      if (info.cableId !== cableId) continue;
      let tube = tubes.get(info.tubeNumber);
      if (!tube) {
        tube = { number: info.tubeNumber, color: info.tubeColor, used: 0, total: 0, rows: [] };
        tubes.set(info.tubeNumber, tube);
      }
      const fiberRole = fiberRoleAt(info, boxId, role);
      const end = rowEnd(info, fiberRole, context);
      const row = { fiber: info, end, role: fiberRole, destination: destination(info, end, fiberRole, index, context) };
      tube.rows.push(row);
      tube.total += 1;
      if (!NOT_USED.has(row.destination.kind)) tube.used += 1;
    }
    const sorted = [...tubes.values()]
      .sort((a, b) => a.number - b.number)
      .map((tube) => ({ ...tube, rows: tube.rows.sort(byNumberThenArrival) }));
    return {
      cableId,
      name: cable.name ?? '',
      role,
      roleText: attachmentText(role),
      tubes: sorted,
      empty: sorted.length === 0,
    };
  });
}

/** Pelo número no tubo; os dois pedaços de uma fibra cortada aqui: primeiro o que chega, depois o que segue. */
function byNumberThenArrival(a: FiberRow, b: FiberRow): number {
  const order = (row: FiberRow) => (row.role === 'END' ? 0 : row.role === 'START' ? 2 : 1);
  return a.fiber.numberInTube - b.fiber.numberInTube || order(a) - order(b);
}

/** "Splitter 1:2 · saída 2" / "Splitter 1:8 · entrada"; `null` se a porta não é de um desses splitters. */
export function splitterPortName(splitters: readonly SplitterResponse[], portId: string): string | null {
  for (const splitter of splitters) {
    const port = (splitter.ports ?? []).find((item) => item.id === portId);
    if (!port) continue;
    const place = port.direction === 'INPUT' ? 'entrada' : `saída ${outputNumber(port)}`;
    return `${splitterShort(splitter)} · ${place}`;
  }
  return null;
}

/**
 * Splitters da caixa: entrada e saídas (porta de atendimento com cliente, fibra, outro splitter ou livre).
 * A ligação entre splitters vem em `linkedPortId` nas duas portas.
 */
export function boxSplitters(overview: BoxOverviewResponse, index: FiberIndex): SplitterView[] {
  const context = boxContext(overview);
  const splitterOf = (portId: string) => context.splitterPorts.get(portId)?.splitter;
  return (overview.splitters ?? []).map((splitter) => {
    const ports = splitter.ports ?? [];
    const input = ports.find((port) => port.direction === 'INPUT');
    const outputs = ports
      .filter((port) => port.direction === 'OUTPUT')
      .sort((a, b) => (a.portNumber ?? 0) - (b.portNumber ?? 0))
      .map((port): SplitterOutput => {
        const number = outputNumber(port);
        if (port.servicePortId) {
          const servicePort = context.servicePorts.get(port.servicePortId);
          const customer = context.customerByPort.get(port.servicePortId);
          const text = `porta ${servicePort?.portNumber ?? number}`;
          return customer ? { number, used: true, text, customer } : { number, used: false, text };
        }
        if (port.fiberId) return { number, used: true, text: shortFiber(index.get(port.fiberId)) };
        if (port.linkedPortId) {
          const fed = splitterOf(port.linkedPortId);
          return { number, used: true, text: `→ ${fed ? splitterShort(fed) : 'splitter'}` };
        }
        return { number, used: false, text: 'livre' };
      });
    const feeder = input?.linkedPortId ? splitterPortName(overview.splitters ?? [], input.linkedPortId) : null;
    return {
      id: splitter.id ?? '',
      label: splitterShort(splitter),
      inputText: input?.fiberId ? shortFiber(index.get(input.fiberId)) : feeder ? `← ${feeder}` : 'sem entrada',
      outputs,
    };
  });
}
