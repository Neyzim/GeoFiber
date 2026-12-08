import type {
  TraceBranch,
  TraceBreak,
  TraceBreakReason,
  TraceKind,
  TraceResponse,
  TraceStatus,
  TraceStep,
} from '../api/trace-types';
import { opticalColor } from './optical-catalog';

const BREAK_MESSAGES: Record<TraceBreakReason, string> = {
  NO_CONNECTION: 'Esta ponta não está ligada a nada.',
  NO_SIGNAL: 'Esta porta não recebe sinal.',
  NO_CUSTOMER: 'Esta porta não atende nenhum cliente.',
  LOOP: 'Este caminho volta sobre si mesmo.',
  DEPTH_LIMIT: 'A rede a partir daqui é grande demais para mostrar tudo de uma vez. Abra uma saída para ver o resto.',
};

const HEADLINES: Record<TraceStatus, string> = {
  REACHED_OLT: 'Chega à OLT',
  REACHED_CUSTOMERS: 'Chega aos clientes',
  BROKEN: 'Caminho interrompido',
  EMPTY: 'Nada ligado a este ponto',
};

/** Frase pt-BR para o motivo em que o caminho para. */
export function breakMessage(reason: TraceBreakReason): string {
  return BREAK_MESSAGES[reason];
}

/** Título da ficha conforme a situação do caminho. */
export function headline(response: Pick<TraceResponse, 'status'>): string {
  return response.status ? HEADLINES[response.status] : '';
}

/** Uma linha por saída do splitter. */
export function branchLine(branch: TraceBranch): string {
  const output = `Saída ${branch.outputNumber}`;
  switch (branch.status) {
    case 'CUSTOMERS': {
      const n = branch.customerCount ?? 0;
      return `${output}: ${n} ${n === 1 ? 'cliente' : 'clientes'}`;
    }
    case 'BROKEN':
      return `${output}: interrompida`;
    case 'CONNECTED':
      return `${output}: ligada, sem clientes`;
    case 'TRUNCATED':
      return `${output}: abra para ver os clientes`;
    default:
      return `${output}: livre`;
  }
}

/**
 * Resumo do splitter: "8 saídas: 5 com cliente, 3 livres", com "N ligadas sem clientes" e
 * "N interrompidas" quando houver.
 */
export function splitterSummary(branches: readonly TraceBranch[]): string {
  if (branches.length === 0) {
    return 'Nenhuma saída ligada ainda';
  }
  const withCustomer = branches.filter((b) => b.status === 'CUSTOMERS').length;
  const free = branches.filter((b) => b.status === 'FREE').length;
  const connected = branches.filter((b) => b.status === 'CONNECTED').length;
  const broken = branches.filter((b) => b.status === 'BROKEN').length;
  const truncated = branches.filter((b) => b.status === 'TRUNCATED').length;
  const total = `${branches.length} ${branches.length === 1 ? 'saída' : 'saídas'}`;
  const parts = [`${withCustomer} com cliente`, `${free} livres`];
  if (connected > 0) {
    parts.push(`${connected} ligadas sem clientes`);
  }
  if (broken > 0) {
    parts.push(`${broken} interrompidas`);
  }
  if (truncated > 0) {
    parts.push(`${truncated} para abrir à parte`);
  }
  return `${total}: ${parts.join(', ')}`;
}

const STEP_KIND_LABELS: Record<string, string> = {
  CABLE: 'Cabo',
  FIBER: 'Fibra',
  FIBER_END: 'Ponta de fibra',
  BOX: 'Caixa',
  SPLITTER: 'Splitter',
  SPLITTER_PORT: 'Saída do splitter',
  SPLICE: 'Fusão',
  OLT_PORT: 'Porta da OLT',
  SERVICE_PORT: 'Porta de atendimento',
};

const START_KINDS: readonly TraceKind[] = ['FIBER_END', 'FIBER', 'BOX', 'SPLITTER', 'SPLICE', 'SPLITTER_PORT'];

/** Lê `?trace=KIND:ID` da URL; `null` quando o parâmetro não é um ponto de rastreio válido. */
export function parseTraceQuery(raw: string | null): { kind: TraceKind; id: string } | null {
  if (!raw) return null;
  const separator = raw.indexOf(':');
  if (separator <= 0) return null;
  const kind = raw.slice(0, separator) as TraceKind;
  const id = raw.slice(separator + 1);
  if (!id || !START_KINDS.includes(kind)) return null;
  return { kind, id };
}

/** Nome do tipo de passo para a lista (ex.: "Caixa"). */
export function stepKindLabel(kind: string): string {
  return STEP_KIND_LABELS[kind] ?? kind;
}

/** Texto da fibra com cor e tubo em pt-BR; `undefined` quando o passo não é uma fibra. */
export function fiberText(fiber: TraceStep['fiber']): string | undefined {
  if (!fiber) return undefined;
  const color = opticalColor(fiber.color).label;
  const tube = opticalColor(fiber.tube).label;
  return `Fibra ${fiber.number} (${color}) do tubo ${tube}`;
}

/**
 * Tronco do caminho: os passos antes do primeiro ramo de splitter (o primeiro com `outputNumber`).
 * Os passos vêm em pré-ordem; sem ramo (subida, caminho sem splitter), é o caminho inteiro.
 */
export function traceTrunk(steps: readonly TraceStep[]): TraceStep[] {
  const firstBranch = steps.findIndex((step) => step.outputNumber !== undefined);
  return firstBranch < 0 ? [...steps] : steps.slice(0, firstBranch);
}

/**
 * Quebras do tronco: as de dentro das saídas do splitter (`branchOutput`) já aparecem no resumo de
 * cada saída. O aviso de limite fica sempre, porque diz que a árvore não veio inteira.
 */
export function trunkBreaks(breaks: readonly TraceBreak[]): TraceBreak[] {
  return breaks.filter((item) => item.branchOutput === undefined || item.reason === 'DEPTH_LIMIT');
}
