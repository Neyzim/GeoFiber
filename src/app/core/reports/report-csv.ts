/**
 * Relatórios em planilha (RI-60): montam o texto CSV a partir dos dados que a tela já tem. Separador
 * ";" e decimal com vírgula, como o Excel em português espera; começa com BOM para os acentos.
 * Regra pura; o download fica em `download-csv`.
 */
import {
  BoxResponse,
  CableResponse,
  CoordinateDto,
  CustomerResponse,
  OccupancyReport,
  OltResponse,
} from '../api/api-types';
import { AuditEntry } from '../api/audit-types';
import { ImpactResponse } from '../api/impact-types';
import { entrySentence, personName, timeLabel } from '../network/audit-view';
import { distanceMeters } from '../network/geo-distance';
import { CABLE_ROLES, INFRA_STATUSES, statusDefinition } from '../network/network-catalog';
import { portStatusDefinition } from '../network/optical-catalog';

export type CsvCell = string | number | null | undefined;

/** Retângulo do mapa (graus). `null` = a rede toda. */
export interface GeoArea {
  south: number;
  west: number;
  north: number;
  east: number;
}

const SEPARATOR = ';';

function cell(value: CsvCell): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'number' ? String(value).replace('.', ',') : value;
  return /[;"\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Linhas (a primeira é o cabeçalho) viram o texto do arquivo. */
export function toCsv(rows: readonly (readonly CsvCell[])[]): string {
  return '﻿' + rows.map((row) => row.map(cell).join(SEPARATOR)).join('\r\n');
}

/** O ponto está na área (sem área, sempre). */
export function inArea(point: CoordinateDto | undefined, area: GeoArea | null): boolean {
  if (!area) return true;
  if (!point) return false;
  return (
    point.latitude >= area.south &&
    point.latitude <= area.north &&
    point.longitude >= area.west &&
    point.longitude <= area.east
  );
}

/** Uma linha por porta PON: OLT, placa, porta, situação e clientes atendidos. */
export function ponOccupancyCsv(report: OccupancyReport, area: GeoArea | null): string {
  const rows = (report.oltPorts ?? [])
    .filter((port) => inArea(port.location, area))
    .map((port) => [
      port.oltName,
      port.slotNumber,
      port.portNumber,
      portStatusDefinition(port.status).label,
      port.customers ?? 0,
    ]);
  return toCsv([['OLT', 'Placa', 'Porta PON', 'Situação', 'Clientes'], ...rows]);
}

/** Uma linha por CTO: portas, ocupadas, livres, indisponíveis e a ocupação (%). */
export function ctoOccupancyCsv(report: OccupancyReport, area: GeoArea | null): string {
  const rows = (report.ctos ?? [])
    .filter((cto) => inArea(cto.location, area))
    .map((cto) => {
      const ports = cto.ports ?? 0;
      const occupied = cto.occupied ?? 0;
      return [
        cto.boxName,
        ports,
        occupied,
        cto.free ?? 0,
        cto.unavailable ?? 0,
        ports > 0 ? Math.round((occupied / ports) * 100) : 0,
      ];
    });
  return toCsv([['CTO', 'Portas', 'Ocupadas', 'Livres', 'Indisponíveis', 'Ocupação (%)'], ...rows]);
}

export interface SummarySource {
  cables: readonly Pick<CableResponse, 'role' | 'usageStatus' | 'coordinates'>[];
  boxes: readonly Pick<BoxResponse, 'type' | 'location'>[];
  olts: readonly Pick<OltResponse, 'location'>[];
  customers: readonly Pick<CustomerResponse, 'location'>[];
  occupancy: OccupancyReport;
}

function cableKm(coordinates: readonly CoordinateDto[]): number {
  let meters = 0;
  for (let i = 1; i < coordinates.length; i += 1) {
    const a = coordinates[i - 1];
    const b = coordinates[i];
    meters += distanceMeters({ lat: a.latitude, lng: a.longitude }, { lat: b.latitude, lng: b.longitude });
  }
  return meters / 1000;
}

function km(value: number): string {
  return value.toFixed(2).replace('.', ',');
}

/**
 * Resumo da rede: km de cabo por função e situação (o cabo conta inteiro quando algum ponto dele
 * está na área), caixas por tipo, OLTs, clientes e portas.
 */
export function networkSummaryCsv(source: SummarySource, area: GeoArea | null): string {
  const cables = source.cables.filter((cable) => (cable.coordinates ?? []).some((point) => inArea(point, area)));
  const rows: CsvCell[][] = [];
  let total = 0;
  for (const role of CABLE_ROLES) {
    for (const status of INFRA_STATUSES) {
      const length = cables
        .filter((cable) => cable.role === role.role && cable.usageStatus === status.status)
        .reduce((sum, cable) => sum + cableKm(cable.coordinates ?? []), 0);
      if (length > 0) {
        rows.push(['Cabos (km)', `${role.label} · ${status.label}`, km(length)]);
        total += length;
      }
    }
  }
  rows.push(['Cabos (km)', 'Total', km(total)]);

  const boxTypes = new Map<string, number>();
  for (const box of source.boxes.filter((item) => inArea(item.location, area))) {
    const type = box.type ?? 'Outra';
    boxTypes.set(type, (boxTypes.get(type) ?? 0) + 1);
  }
  for (const [type, count] of [...boxTypes].sort(([a], [b]) => a.localeCompare(b))) {
    rows.push(['Caixas', type, count]);
  }
  rows.push(['Elementos', 'OLTs', source.olts.filter((olt) => inArea(olt.location, area)).length]);
  rows.push(['Elementos', 'Clientes', source.customers.filter((item) => inArea(item.location, area)).length]);

  const ports = (source.occupancy.oltPorts ?? []).filter((port) => inArea(port.location, area));
  const ctos = (source.occupancy.ctos ?? []).filter((cto) => inArea(cto.location, area));
  rows.push(['Portas', 'Portas PON', ports.length]);
  rows.push(['Portas', 'Portas PON em uso', ports.filter((port) => port.status === 'OCCUPIED' || (port.customers ?? 0) > 0).length]);
  rows.push(['Portas', 'Portas de atendimento (CTO)', ctos.reduce((sum, cto) => sum + (cto.ports ?? 0), 0)]);
  rows.push(['Portas', 'Portas de atendimento ocupadas', ctos.reduce((sum, cto) => sum + (cto.occupied ?? 0), 0)]);
  return toCsv([['Grupo', 'Item', 'Valor'], ...rows]);
}

/** Clientes afetados de um impacto, por caixa; contrato e situação vêm do cadastro, quando há. */
export function impactCsv(
  impact: ImpactResponse,
  lookup: (customerId: string) => Pick<CustomerResponse, 'contractCode' | 'status'> | undefined,
): string {
  const rows = (impact.boxes ?? []).flatMap((box) =>
    (box.customers ?? []).map((customer) => {
      const extra = lookup(customer.id ?? '');
      return [
        box.label,
        customer.name,
        extra?.contractCode,
        extra?.status ? statusDefinition(extra.status).label : '',
      ];
    }),
  );
  return toCsv([['Caixa', 'Cliente', 'Contrato', 'Situação'], ...rows]);
}

const DAY = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Entradas do histórico: quando (data e hora local), quem, a frase e quantos itens. */
export function auditCsv(entries: readonly AuditEntry[]): string {
  const rows = entries.map((entry) => {
    const at = entry.at ? new Date(entry.at) : null;
    const when = at && !Number.isNaN(at.getTime()) ? `${DAY.format(at)} ${timeLabel(entry.at ?? '')}` : '';
    return [when, personName(entry.user), entrySentence(entry), entry.itemCount ?? 1];
  });
  return toCsv([['Quando', 'Quem', 'O que foi feito', 'Itens afetados'], ...rows]);
}
