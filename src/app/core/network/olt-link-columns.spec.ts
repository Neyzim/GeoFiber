import { AttachedCableResponse, OltPortResponse } from '../api/api-types';
import { FiberInfo } from './box-interior';
import { initialOltSources, oltLinkOptions, oltLinkRows } from './olt-link-columns';

const fiber = (id: string, tube: number, n: number, extra: Partial<FiberInfo> = {}): FiberInfo => ({
  id,
  cableId: 'c1',
  cableName: 'AL-01',
  tubeNumber: tube,
  tubeColor: tube === 1 ? 'GREEN' : 'YELLOW',
  numberInTube: n,
  absoluteNumber: (tube - 1) * 2 + n,
  color: n === 1 ? 'GREEN' : 'YELLOW',
  status: 'AVAILABLE',
  ends: [],
  ...extra,
});

const index = new Map<string, FiberInfo>([
  ['f1', fiber('f1', 1, 1)],
  ['f2', fiber('f2', 1, 2)],
  ['f3', fiber('f3', 2, 1, { status: 'BROKEN' })],
  ['f4', fiber('f4', 2, 2, { ends: [{ end: 'A', link: { type: 'FUSION', id: 's9' } }] })],
]);
const cables: AttachedCableResponse[] = [
  { cableId: 'c1', name: 'AL-01', attachmentRole: 'START' },
  { cableId: 'c2', name: 'SEM-FIBRAS', attachmentRole: 'START' },
];
const ports: OltPortResponse[] = [
  { id: 'p2', slotNumber: 1, portNumber: 2, status: 'FREE' },
  { id: 'p1', slotNumber: 1, portNumber: 1, status: 'OCCUPIED', fiberId: 'f1', fiberEnd: 'A' },
  { id: 'p3', slotNumber: 1, portNumber: 3, status: 'RESERVED' },
  { id: 'p9', slotNumber: 2, portNumber: 1, status: 'FREE' },
];

describe('olt-link-columns', () => {
  it('options: uma por placa e uma por cabo com fibras, com os tubos', () => {
    const options = oltLinkOptions(ports, cables, index);
    expect(options.map((option) => option.label)).toEqual(['Placa 1 · portas PON', 'Placa 2 · portas PON', 'AL-01 · sai']);
    expect(options[0].source).toEqual({ kind: 'pon', slot: 1 });
    expect(options[2].source).toEqual({ kind: 'cable', cableId: 'c1', tube: 1 });
    expect(options[2].tubes.map((tube) => tube.label)).toEqual(['Tubo Verde', 'Tubo Amarelo']);
  });

  it('colunas iniciais: primeira placa à esquerda e o primeiro cabo à direita', () => {
    expect(initialOltSources(oltLinkOptions(ports, cables, index))).toEqual([
      { kind: 'pon', slot: 1 },
      { kind: 'cable', cableId: 'c1', tube: 1 },
    ]);
    expect(initialOltSources([])).toEqual([null, null]);
  });

  it('portas da placa em ordem: ligada, livre e reservada', () => {
    const rows = oltLinkRows({ kind: 'pon', slot: 1 }, ports, cables, index, new Set());
    expect(rows.map((row) => [row.label, row.number, row.state])).toEqual([
      ['PON 1', '01', 'linked'],
      ['PON 2', '02', 'free'],
      ['PON 3', '03', 'busy'],
    ]);
    expect(rows[0]).toEqual(
      expect.objectContaining({
        key: 'o:p1',
        endpoint: { kind: 'olt-port', portId: 'p1' },
        color: 'GREEN',
        linkedKey: 'f:f1',
        awayText: '→ AL-01, Verde 1',
      }),
    );
    expect(rows[2].reason).toBe('reservada');
  });

  it('fibras do tubo: a ligada aponta para a porta; ponta A quando o cabo sai da OLT', () => {
    const visible = new Set(['o:p1']);
    const rows = oltLinkRows({ kind: 'cable', cableId: 'c1', tube: 1 }, ports, cables, index, visible);
    expect(rows.map((row) => [row.label, row.number, row.state])).toEqual([
      ['Verde', '01', 'linked'],
      ['Amarelo', '02', 'free'],
    ]);
    expect(rows[0].linkedKey).toBe('o:p1');
    expect(rows[0].awayText).toBeUndefined();
    expect(rows[1].endpoint).toEqual({ kind: 'fiber', fiberId: 'f2', end: 'A' });
  });

  it('fibra rompida ou com a ponta ligada em outra coisa fica ocupada', () => {
    const rows = oltLinkRows({ kind: 'cable', cableId: 'c1', tube: 2 }, ports, cables, index, new Set());
    expect(rows.map((row) => [row.state, row.reason])).toEqual([
      ['busy', 'rompida'],
      ['busy', 'ligada em outro lugar'],
    ]);
  });

  it('cabo que chega na OLT usa a ponta B', () => {
    const rows = oltLinkRows(
      { kind: 'cable', cableId: 'c1', tube: 1 },
      [],
      [{ cableId: 'c1', name: 'AL-01', attachmentRole: 'END' }],
      index,
      new Set(),
    );
    expect(rows[1].endpoint).toEqual({ kind: 'fiber', fiberId: 'f2', end: 'B' });
  });
});
