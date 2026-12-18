import { UserRole } from '../api/api-types';
import { AuditItem, AuditKind } from '../api/audit-types';
import { roleText } from '../auth/roles';
import { SPLITTER_RATIOS } from './box-interior';
import {
  CABLE_ROLES,
  CUSTOMER_STATUSES,
  ELEMENT_GROUPS,
  INFRA_STATUSES,
  roleDefinition,
  statusDefinition,
} from './network-catalog';
import {
  FIBER_STATUSES,
  OPTICAL_COLORS,
  PORT_STATUSES,
  fiberStatusDefinition,
  opticalColor,
  portStatusDefinition,
} from './optical-catalog';

/** Uma linha do detalhe de um item: o campo em português e os valores antes e depois. */
export interface FieldRow {
  key: string;
  label: string;
  before: string;
  after: string;
}

/** Item com os itens filhos (tubo dentro do cabo, fibra dentro do tubo…). */
export interface ItemNode {
  item: AuditItem;
  children: ItemNode[];
}

const EMPTY = '—';

/**
 * Limites do pedaço de fibra cortada (sangria), a porta ligada a outro splitter e o módulo da porta PON:
 * mostrados como Sim/Não, nunca com o id.
 */
const CUT_KEYS: ReadonlySet<string> = new Set(['startBoxId', 'endBoxId', 'linkedPortId', 'ponModuleId']);

/** Rótulos por chave; chaves de rótulo próprio por tipo ficam em `kindLabel`. */
const LABELS: Readonly<Record<string, string>> = {
  name: 'Nome',
  description: 'Descrição',
  usageStatus: 'Situação',
  status: 'Situação',
  manufacturer: 'Fabricante',
  model: 'Modelo',
  fiberCapacity: 'Fibras',
  lengthMeters: 'Comprimento',
  powerCapacity: 'Portas de atendimento',
  trayCapacity: 'Bandejas',
  address: 'Endereço',
  contractCode: 'Contrato',
  slotNumber: 'Placa',
  portNumber: 'Porta',
  trayNumber: 'Bandeja',
  capacity: 'Capacidade',
  tubeNumber: 'Tubo',
  numberInTube: 'Número no tubo',
  absoluteNumber: 'Número',
  startBoxId: 'Começa num corte',
  endBoxId: 'Termina num corte',
  linkedPortId: 'Ligada a outro splitter',
  linkAttenuationDb: 'Perda da ligação',
  sharePercent: 'Porcentagem da saída',
  ponModuleId: 'Módulo da porta',
  color: 'Cor',
  sequenceNumber: 'Ordem',
  ratio: 'Divisão',
  balanced: 'Balanceado',
  connectorized: 'Saídas para clientes',
  attenuationDb: 'Atenuação',
  positionNumber: 'Posição',
  label: 'Nome',
  direction: 'Direção',
  end: 'Ponta',
  active: 'Ativo',
};

function fieldLabel(kind: AuditKind | undefined, key: string): string | undefined {
  if (key === 'type') {
    if (kind === 'BOX') return 'Tipo';
    if (kind === 'CONNECTION') return 'Tipo de ligação';
    return undefined;
  }
  if (key === 'role') {
    if (kind === 'CABLE') return 'Função';
    if (kind === 'MEMBERSHIP') return 'Papel';
    if (kind === 'CABLE_ATTACHMENT') return 'Posição no cabo';
    return undefined;
  }
  return LABELS[key];
}

const FIBER_END_STATUS: Readonly<Record<string, string>> = {
  AVAILABLE: 'Livre',
  CONNECTED: 'Ligada',
  BROKEN: 'Rompida',
  RESERVED: 'Reservada',
};

const DIRECTION: Readonly<Record<string, string>> = { INPUT: 'Entrada', OUTPUT: 'Saída' };

const ATTACHMENT_ROLE: Readonly<Record<string, string>> = {
  START: 'Início',
  END: 'Fim',
  PASS_THROUGH: 'Passagem',
};

/** Valores de `type` de uma conexão (fusão ou conector). */
const CONNECTION_TYPE: Readonly<Record<string, string>> = {
  FUSION: 'Fusão',
  CONNECTOR: 'Conector',
};

const numberFormat = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

function lengthText(meters: number): string {
  if (meters >= 1000) return `${numberFormat.format(meters / 1000)} km`;
  return `${numberFormat.format(meters)} m`;
}

/** Rótulo do valor, ou travessão quando o valor não é conhecido (nunca o código do backend). */
function known<T extends string>(
  list: readonly T[],
  text: string,
  label: (value: T) => string,
): string {
  return (list as readonly string[]).includes(text) ? label(text as T) : EMPTY;
}

function fromMap(map: Readonly<Record<string, string>>, text: string): string {
  return Object.hasOwn(map, text) ? map[text] : EMPTY;
}

/** Texto do valor em português; códigos do backend nunca chegam à tela. */
function valueText(kind: AuditKind | undefined, key: string, value: unknown): string {
  if (CUT_KEYS.has(key)) return value ? 'Sim' : 'Não';
  if (value === null || value === undefined || value === '') return EMPTY;
  if (typeof value === 'boolean') return value ? 'Sim' : 'Não';
  const text = String(value);

  switch (key) {
    case 'usageStatus':
      return known(
        INFRA_STATUSES.map((s) => s.status),
        text,
        (v) => statusDefinition(v).label,
      );
    case 'status':
      if (kind === 'CUSTOMER') {
        return known(
          CUSTOMER_STATUSES.map((s) => s.status),
          text,
          (v) => statusDefinition(v).label,
        );
      }
      if (kind === 'FIBER') {
        return known(
          FIBER_STATUSES.map((s) => s.status),
          text,
          (v) => fiberStatusDefinition(v).label,
        );
      }
      if (kind === 'FIBER_END') return fromMap(FIBER_END_STATUS, text);
      if (kind === 'OLT_PORT' || kind === 'SERVICE_PORT' || kind === 'SPLITTER_PORT') {
        return known(
          PORT_STATUSES.map((s) => s.status),
          text,
          (v) => portStatusDefinition(v).label,
        );
      }
      return EMPTY;
    case 'type':
      if (kind === 'BOX') {
        return known(
          ELEMENT_GROUPS.filter((g) => g.group === 'CTO' || g.group === 'CEO' || g.group === 'DIO').map(
            (g) => g.group as string,
          ),
          text,
          (v) => ELEMENT_GROUPS.find((g) => g.group === v)?.label ?? EMPTY,
        );
      }
      if (kind === 'CONNECTION') return fromMap(CONNECTION_TYPE, text);
      return EMPTY;
    case 'role':
      if (kind === 'CABLE') {
        return known(
          CABLE_ROLES.map((r) => r.role),
          text,
          (v) => roleDefinition(v).label,
        );
      }
      if (kind === 'MEMBERSHIP') return roleText(text as UserRole) || EMPTY;
      if (kind === 'CABLE_ATTACHMENT') return fromMap(ATTACHMENT_ROLE, text);
      return EMPTY;
    case 'color':
      return known(
        OPTICAL_COLORS.map((c) => c.color),
        text,
        (v) => opticalColor(v).label,
      );
    case 'ratio':
      return SPLITTER_RATIOS.find((r) => r.ratio === text)?.label ?? EMPTY;
    case 'direction':
      return fromMap(DIRECTION, text);
    case 'end':
      return text === 'A' || text === 'B' ? text : EMPTY;
    case 'lengthMeters':
      return typeof value === 'number' ? lengthText(value) : text;
    case 'sharePercent':
      return typeof value === 'number' ? `${value.toLocaleString('pt-BR')}%` : text;
    case 'attenuationDb':
    case 'linkAttenuationDb':
      return typeof value === 'number' ? `${value.toLocaleString('pt-BR')} dB` : text;
    default:
      return typeof value === 'number' ? value.toLocaleString('pt-BR') : text;
  }
}

function hasValue(value: unknown): boolean {
  return value !== null && value !== undefined && value !== '';
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}

/** Chaves que nunca aparecem: identificadores e carimbos internos. */
function hidden(key: string): boolean {
  if (CUT_KEYS.has(key)) return false;
  return key === 'id' || key.endsWith('Id') || key === 'createdBy' || key === 'createdAt';
}

/**
 * Campos do item em português. Alteração: só o que mudou; criação e exclusão: o que tem valor.
 * Chaves sem rótulo conhecido ficam de fora.
 */
export function fieldRows(item: AuditItem): FieldRow[] {
  const before = (item.before ?? null) as Record<string, unknown> | null;
  const after = (item.after ?? null) as Record<string, unknown> | null;
  const action = item.action;
  if (action === 'CREATE' ? !after : action === 'DELETE' ? !before : !before || !after) return [];

  const keys: string[] = [];
  for (const source of [after, before]) {
    for (const key of Object.keys(source ?? {})) if (!keys.includes(key)) keys.push(key);
  }

  const rows: FieldRow[] = [];
  for (const key of keys) {
    if (hidden(key)) continue;
    const label = fieldLabel(item.kind, key);
    if (!label) continue;
    const b = before?.[key];
    const a = after?.[key];
    if (action === 'UPDATE') {
      if (same(b, a)) continue;
      rows.push({ key, label, before: valueText(item.kind, key, b), after: valueText(item.kind, key, a) });
    } else if (action === 'CREATE') {
      if (!hasValue(a)) continue;
      rows.push({ key, label, before: '', after: valueText(item.kind, key, a) });
    } else {
      if (!hasValue(b)) continue;
      rows.push({ key, label, before: valueText(item.kind, key, b), after: '' });
    }
  }
  return rows;
}

/** Cor hex do tubo ou da fibra; outros itens não têm. */
export function itemColor(item: AuditItem): string | null {
  if (item.kind !== 'TUBE' && item.kind !== 'FIBER') return null;
  const color = (item.after ?? item.before)?.['color'];
  if (typeof color !== 'string') return null;
  const found = OPTICAL_COLORS.find((c) => c.color === color);
  return found ? found.hex : null;
}

/** Árvore pelos `parentId`; item cujo pai não veio na lista vira raiz. Ordem de chegada. */
export function itemTree(items: readonly AuditItem[]): ItemNode[] {
  const nodes = new Map<string, ItemNode>();
  const all = items.map((item) => {
    const node: ItemNode = { item, children: [] };
    if (item.id) nodes.set(item.id, node);
    return node;
  });
  const roots: ItemNode[] = [];
  for (const node of all) {
    const parent = node.item.parentId ? nodes.get(node.item.parentId) : undefined;
    if (parent && parent !== node) parent.children.push(node);
    else roots.push(node);
  }
  return roots;
}
