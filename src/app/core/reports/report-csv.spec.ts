import { AuditEntry } from '../api/audit-types';
import { ImpactResponse } from '../api/impact-types';
import { OccupancyReport } from '../api/api-types';
import {
  GeoArea,
  auditCsv,
  ctoOccupancyCsv,
  impactCsv,
  networkSummaryCsv,
  ponOccupancyCsv,
  toCsv,
} from './report-csv';

const AREA: GeoArea = { south: -6, west: -36, north: -5, east: -35 };
const INSIDE = { longitude: -35.5, latitude: -5.5 };
const OUTSIDE = { longitude: -40, latitude: -5.5 };

const REPORT: OccupancyReport = {
  oltPorts: [
    { oltName: 'OLT-CENTRO', location: INSIDE, slotNumber: 1, portNumber: 1, status: 'OCCUPIED', customers: 12 },
    { oltName: 'OLT-LONGE', location: OUTSIDE, slotNumber: 1, portNumber: 2, status: 'FREE', customers: 0 },
  ],
  ctos: [
    { boxName: 'CTO-01', location: INSIDE, ports: 8, occupied: 6, free: 1, unavailable: 1 },
    { boxName: 'CTO-02', location: OUTSIDE, ports: 16, occupied: 0, free: 16, unavailable: 0 },
  ],
};

const lines = (csv: string) => csv.replace('\uFEFF', '').split('\r\n');

describe('report-csv', () => {
  it('toCsv: BOM, ponto e vírgula, aspas só quando precisa e decimal com vírgula', () => {
    const csv = toCsv([
      ['Nome', 'Valor'],
      ['CTO; "A"', 1.5],
      ['linha\nquebrada', null],
    ]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(lines(csv)).toEqual(['Nome;Valor', '"CTO; ""A""";1,5', '"linha\nquebrada";']);
  });

  it('portas PON: uma linha por porta, com situação em português; a área filtra pela OLT', () => {
    expect(lines(ponOccupancyCsv(REPORT, null))).toEqual([
      'OLT;Placa;Porta PON;Situação;Clientes',
      'OLT-CENTRO;1;1;Ocupada;12',
      'OLT-LONGE;1;2;Livre;0',
    ]);
    expect(lines(ponOccupancyCsv(REPORT, AREA))).toHaveLength(2);
  });

  it('CTOs: portas, ocupadas, livres, indisponíveis e a ocupação em porcentagem', () => {
    expect(lines(ctoOccupancyCsv(REPORT, AREA))).toEqual([
      'CTO;Portas;Ocupadas;Livres;Indisponíveis;Ocupação (%)',
      'CTO-01;8;6;1;1;75',
    ]);
  });

  it('resumo: km de cabo por função e situação, contagens e portas', () => {
    const csv = networkSummaryCsv(
      {
        cables: [
          {
            role: 'FEEDER',
            usageStatus: 'PLANNED',
            coordinates: [
              { longitude: -35.5, latitude: -5.5 },
              { longitude: -35.5, latitude: -5.509 },
            ],
          },
          { role: 'DROP', usageStatus: 'ACTIVE', coordinates: [OUTSIDE, { longitude: -40, latitude: -5.6 }] },
        ],
        boxes: [{ type: 'CTO', location: INSIDE }, { type: 'CEO', location: INSIDE }, { type: 'CTO', location: OUTSIDE }],
        olts: [{ location: INSIDE }],
        customers: [{ location: INSIDE }, { location: OUTSIDE }],
        occupancy: REPORT,
      },
      AREA,
    );
    expect(lines(csv)).toEqual([
      'Grupo;Item;Valor',
      'Cabos (km);Alimentação · Planejado;1,00',
      'Cabos (km);Total;1,00',
      'Caixas;CEO;1',
      'Caixas;CTO;1',
      'Elementos;OLTs;1',
      'Elementos;Clientes;1',
      'Portas;Portas PON;1',
      'Portas;Portas PON em uso;1',
      'Portas;Portas de atendimento (CTO);8',
      'Portas;Portas de atendimento ocupadas;6',
    ]);
  });

  it('clientes afetados: caixa, cliente, contrato e situação', () => {
    const impact: ImpactResponse = {
      boxes: [{ label: 'CTO-01', customers: [{ id: 'k1', name: 'Ana' }, { id: 'k2', name: 'Bia' }] }],
    };
    const lookup = (id: string) => (id === 'k1' ? { contractCode: 'C-1', status: 'ACTIVE' as const } : undefined);
    expect(lines(impactCsv(impact, lookup))).toEqual([
      'Caixa;Cliente;Contrato;Situação',
      'CTO-01;Ana;C-1;Ativo',
      'CTO-01;Bia;;',
    ]);
  });

  it('histórico: quando, quem, o que foi feito e quantos itens', () => {
    const entries: AuditEntry[] = [
      {
        id: '1',
        at: '2026-12-06T15:24:11Z',
        user: { id: 'u1', name: 'Administradora' },
        main: { kind: 'CABLE', id: 'c1', label: 'CABO-1', action: 'DELETE' },
        itemCount: 4,
      },
    ];
    const rows = lines(auditCsv(entries));
    expect(rows[0]).toBe('Quando;Quem;O que foi feito;Itens afetados');
    expect(rows[1]).toMatch(/^06\/12\/2026 \d\d:\d\d;Administradora;excluiu 4 /);
    expect(rows[1].endsWith(';4')).toBe(true);
  });
});
