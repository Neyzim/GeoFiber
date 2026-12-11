/**
 * Portas da CTO (aba Portas do diagrama, RI-52): quem alimenta cada porta (saída de splitter
 * conectorizado ou fibra direta do cabo), o estado com o motivo e os clientes que aguardam
 * instalação perto da caixa. Regra pura; nenhum código do backend sai daqui para a tela.
 */
import {
  BoxOverviewResponse,
  BoxResponse,
  CustomerResponse,
  OpticalColor,
  ServicePortResponse,
  SplitterResponse,
} from '../api/api-types';
import { FiberIndex, FiberInfo, outputNumber } from './box-interior';
import { nearestBoxes } from './customer-rules';
import { splitterPortName, splitterShort } from './fiber-destinations';
import { portStatusDefinition } from './optical-catalog';

/**
 * Conectorizado (`connectorized` do backend, RN-24): as saídas viram portas de atendimento. O campo é
 * opcional no tipo gerado; se faltar, vale a regra da migração V13: alguma saída já alimenta uma porta.
 */
export function isConnectorized(splitter: SplitterResponse): boolean {
  if (splitter.connectorized !== undefined) return splitter.connectorized;
  return (splitter.ports ?? []).some((port) => port.direction === 'OUTPUT' && !!port.servicePortId);
}

export type PortState = 'free' | 'occupied' | 'reserved' | 'faulty' | 'no-signal';

export type PortSource =
  | { kind: 'splitter'; splitterId: string; output: number }
  | { kind: 'fiber'; fiberId: string; color?: OpticalColor; number: number }
  | { kind: 'none' };

export interface PortCell {
  id: string;
  number: number;
  state: PortState;
  /** Por que a porta não recebe cliente; `null` quando está livre ou ocupada. */
  reason: string | null;
  source: PortSource;
  customer: CustomerResponse | null;
}

export interface PortGroup {
  /** Splitter conectorizado que alimenta as portas; `null` para as portas diretas. */
  splitter: SplitterResponse | null;
  label: string;
  inputFiber: FiberInfo | null;
  /** Entrada alimentada pela saída de outro splitter da caixa: "Splitter 1:2 · saída 1". */
  inputFeed?: string;
  ports: PortCell[];
}

export function ctoPortGroups(overview: BoxOverviewResponse, index: FiberIndex): PortGroup[] {
  const splitters = (overview.splitters ?? []).filter(isConnectorized);
  const customers = overview.customers ?? [];
  const ports = [...(overview.servicePorts ?? [])].sort((a, b) => (a.portNumber ?? 0) - (b.portNumber ?? 0));
  const taken = new Set<string>();

  const groups: PortGroup[] = splitters.map((splitter) => {
    const outputs = new Map(
      (splitter.ports ?? [])
        .filter((port) => port.direction === 'OUTPUT' && port.id)
        .map((port) => [port.id as string, port]),
    );
    const input = (splitter.ports ?? []).find((port) => port.direction === 'INPUT');
    const cells = ports
      .filter((port) => port.splitterPortId && outputs.has(port.splitterPortId))
      .map((port) => {
        taken.add(port.id ?? '');
        const output = outputs.get(port.splitterPortId as string);
        const source: PortSource = {
          kind: 'splitter',
          splitterId: splitter.id ?? '',
          output: output ? outputNumber(output) : 0,
        };
        return cell(port, source, customers);
      });
    const feeder = input?.linkedPortId ? splitterPortName(overview.splitters ?? [], input.linkedPortId) : null;
    return {
      splitter,
      label: splitterShort(splitter),
      inputFiber: (input?.fiberId && index.get(input.fiberId)) || null,
      ...(feeder ? { inputFeed: feeder } : {}),
      ports: cells,
    };
  });

  const rest = ports.filter((port) => !taken.has(port.id ?? ''));
  if (rest.length) {
    groups.push({
      splitter: null,
      label: 'Portas diretas',
      inputFiber: null,
      ports: rest.map((port) => cell(port, directSource(port, index), customers)),
    });
  }
  return groups;
}

function directSource(port: ServicePortResponse, index: FiberIndex): PortSource {
  if (port.fiberId) {
    const info = index.get(port.fiberId);
    return { kind: 'fiber', fiberId: port.fiberId, color: info?.color, number: info?.numberInTube ?? 0 };
  }
  // Saída de splitter não conectorizado (ou de outro grupo): ainda tem sinal.
  if (port.splitterPortId) return { kind: 'splitter', splitterId: '', output: 0 };
  return { kind: 'none' };
}

function cell(port: ServicePortResponse, source: PortSource, customers: readonly CustomerResponse[]): PortCell {
  const customer = customers.find((item) => item.servicePortId === port.id) ?? null;
  return {
    id: port.id ?? '',
    number: port.portNumber ?? 0,
    ...portState(port, source, customer),
    source,
    customer,
  };
}

function portState(
  port: ServicePortResponse,
  source: PortSource,
  customer: CustomerResponse | null,
): { state: PortState; reason: string | null } {
  if (customer || port.status === 'OCCUPIED') return { state: 'occupied', reason: null };
  if (port.status === 'RESERVED') return { state: 'reserved', reason: portStatusDefinition('RESERVED').label };
  if (port.status === 'FAULTY') return { state: 'faulty', reason: portStatusDefinition('FAULTY').label };
  if (source.kind === 'none') return { state: 'no-signal', reason: 'Sem sinal' };
  return { state: 'free', reason: null };
}

/** Raio da lista "Aguardando instalação" em volta da CTO. */
export const WAITING_RADIUS_M = 500;

export interface WaitingCustomer {
  customer: CustomerResponse;
  initials: string;
  distanceMeters: number;
}

/** Clientes ativos sem porta cuja CTO mais próxima é `boxId`, até 500 m, do mais perto ao mais longe. */
export function waitingCustomers(
  customers: readonly CustomerResponse[],
  boxes: readonly BoxResponse[],
  boxId: string,
): WaitingCustomer[] {
  const list: WaitingCustomer[] = [];
  for (const customer of customers) {
    if (customer.status !== 'ACTIVE' || customer.servicePortId || !customer.location) continue;
    const position = { lat: customer.location.latitude, lng: customer.location.longitude };
    const nearest = nearestBoxes(boxes, position)[0];
    if (!nearest || nearest.id !== boxId || nearest.distanceMeters === null) continue;
    if (nearest.distanceMeters > WAITING_RADIUS_M) continue;
    list.push({ customer, initials: initials(customer.name ?? ''), distanceMeters: nearest.distanceMeters });
  }
  return list.sort((a, b) => a.distanceMeters - b.distanceMeters);
}

function initials(name: string): string {
  const words = name.split(/\s+/).filter((word) => word.length > 2);
  const all = words.length ? words : name.split(/\s+/).filter(Boolean);
  if (all.length === 0) return '?';
  const first = all[0][0];
  const last = all.length > 1 ? all[all.length - 1][0] : '';
  return (first + last).toUpperCase();
}
