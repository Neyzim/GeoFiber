import { BoxOverviewResponse, BoxResponse, CableFiberResponse, CustomerResponse, SplitterPortResponse, SplitterResponse } from '../api/api-types';
import { indexFibers } from './box-interior';
import { WAITING_RADIUS_M, ctoPortGroups, isConnectorized, waitingCustomers } from './port-board';

function fiber(id: string, n: number, color: CableFiberResponse['color']): CableFiberResponse {
  return { id, tubeNumber: 1, tubeColor: 'GREEN', numberInTube: n, absoluteNumber: n, color, status: 'AVAILABLE', ends: [] };
}

const index = indexFibers([
  { cableId: 'c1', name: 'CABO-01', fibers: [fiber('f1', 1, 'GREEN'), fiber('f4', 4, 'BLUE')] },
]);

function splitter8(connectorized?: boolean): SplitterResponse {
  const ports: SplitterPortResponse[] = [
    { id: 'in', portNumber: 1, direction: 'INPUT' as const, fiberId: 'f1', fiberEnd: 'B' as const },
    ...Array.from({ length: 8 }, (_, i) => ({
      id: `o${i + 1}`,
      portNumber: i + 2,
      direction: 'OUTPUT' as const,
      servicePortId: `p${i + 1}`,
    })),
  ];
  return { id: 'sp1', ratio: 'RATIO_1_8' as const, balanced: true, ports, ...(connectorized === undefined ? {} : { connectorized }) };
}

function overview(extra: Partial<BoxOverviewResponse> = {}): BoxOverviewResponse {
  return {
    box: { id: 'b1', name: 'CTO-01', type: 'CTO' },
    cables: [],
    splitters: [splitter8()],
    servicePorts: Array.from({ length: 8 }, (_, i) => ({
      id: `p${i + 1}`,
      portNumber: i + 1,
      status: i === 2 ? 'OCCUPIED' : 'FREE',
      splitterPortId: `o${i + 1}`,
    })),
    customers: [{ id: 'k1', name: 'Maria da Silva', servicePortId: 'p3' }],
    ...extra,
  } as BoxOverviewResponse;
}

describe('port-board', () => {
  describe('isConnectorized', () => {
    it('respeita o campo do backend', () => {
      expect(isConnectorized(splitter8(false))).toBe(false);
      expect(isConnectorized(splitter8(true))).toBe(true);
    });

    it('sem o campo: conectorizado quando alguma saída alimenta uma porta', () => {
      expect(isConnectorized(splitter8())).toBe(true);
      const bare = splitter8();
      bare.ports = (bare.ports ?? []).map(({ servicePortId: _drop, ...port }) => port);
      expect(isConnectorized(bare)).toBe(false);
    });
  });

  describe('ctoPortGroups', () => {
    it('um grupo por splitter conectorizado, com as portas em ordem e a fibra de entrada', () => {
      const groups = ctoPortGroups(overview(), index);
      expect(groups).toHaveLength(1);
      expect(groups[0].label).toBe('Splitter 1:8');
      expect(groups[0].inputFiber?.id).toBe('f1');
      expect(groups[0].ports.map((port) => port.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
      expect(groups[0].ports[0].source).toEqual({ kind: 'splitter', splitterId: 'sp1', output: 1 });
    });

    it('1:8 alimentado pela saída de outro splitter da caixa: a entrada diz de onde vem e nada fica sem sinal', () => {
      const fed = splitter8(true);
      fed.ports = (fed.ports ?? []).map(({ fiberId: _f, fiberEnd: _e, ...port }) =>
        port.direction === 'INPUT' ? { ...port, linkedPortId: 'u-o1' } : port,
      );
      const upper: SplitterResponse = {
        id: 'u',
        ratio: 'RATIO_1_2',
        balanced: false,
        connectorized: false,
        ports: [
          { id: 'u-in', portNumber: 1, direction: 'INPUT', fiberId: 'f4', fiberEnd: 'B' },
          { id: 'u-o1', portNumber: 2, direction: 'OUTPUT', linkedPortId: 'in' },
          { id: 'u-o2', portNumber: 3, direction: 'OUTPUT' },
        ],
      };
      const [group] = ctoPortGroups(overview({ splitters: [upper, fed] }), index);
      expect(group.inputFiber).toBeNull();
      expect(group.inputFeed).toBe('Splitter 1:2 desbalanceado · saída 1');
      expect(group.ports.some((port) => port.state === 'no-signal')).toBe(false);
    });

    it('porta com cliente fica ocupada com o cliente', () => {
      const port = ctoPortGroups(overview(), index)[0].ports[2];
      expect(port.state).toBe('occupied');
      expect(port.customer?.name).toBe('Maria da Silva');
    });

    it('portas diretas, sem sinal, reservadas e com defeito', () => {
      const groups = ctoPortGroups(
        overview({
          splitters: [],
          servicePorts: [
            { id: 'd1', portNumber: 1, status: 'FREE', fiberId: 'f4', fiberEnd: 'B' },
            { id: 'd2', portNumber: 2, status: 'FREE' },
            { id: 'd3', portNumber: 3, status: 'RESERVED', fiberId: 'f4' },
            { id: 'd4', portNumber: 4, status: 'FAULTY', fiberId: 'f4' },
          ],
          customers: [],
        }),
        index,
      );
      expect(groups).toHaveLength(1);
      expect(groups[0].splitter).toBeNull();
      const [direct, none, reserved, faulty] = groups[0].ports;
      expect(direct.state).toBe('free');
      expect(direct.source).toEqual({ kind: 'fiber', fiberId: 'f4', color: 'BLUE', number: 4 });
      expect(none).toMatchObject({ state: 'no-signal', reason: 'Sem sinal' });
      expect(reserved).toMatchObject({ state: 'reserved', reason: 'Reservada' });
      expect(faulty).toMatchObject({ state: 'faulty', reason: 'Com defeito' });
    });

    it('splitter não conectorizado não vira grupo; entrada sem fibra fica nula', () => {
      const loose = { ...splitter8(false) };
      const plugged = splitter8(true);
      plugged.ports = (plugged.ports ?? []).map((port) =>
        port.direction === 'INPUT' ? { id: 'in', portNumber: 1, direction: 'INPUT' as const } : port,
      );
      const groups = ctoPortGroups(overview({ splitters: [loose, { ...plugged, id: 'sp2' }] }), index);
      expect(groups.map((group) => group.splitter?.id)).toEqual(['sp2']);
      expect(groups[0].inputFiber).toBeNull();
    });
  });

  describe('waitingCustomers', () => {
    // ~0,0009° de latitude ≈ 100 m.
    const boxes: BoxResponse[] = [
      { id: 'b1', type: 'CTO', location: { latitude: 0, longitude: 0 } },
      { id: 'b2', type: 'CTO', location: { latitude: 0.0072, longitude: 0 } },
    ];
    const at = (lat: number) => ({ latitude: lat, longitude: 0 });
    const customers: CustomerResponse[] = [
      { id: 'near', name: 'Maria da Silva', status: 'ACTIVE', location: at(0.00108) },
      { id: 'nearer', name: 'Ana', status: 'ACTIVE', location: at(0.00045) },
      { id: 'other', name: 'Outra', status: 'ACTIVE', location: at(0.0068) },
      { id: 'far', name: 'Longe', status: 'ACTIVE', location: at(-0.0054) },
      { id: 'blocked', name: 'B', status: 'BLOCKED', location: at(0.0001) },
      { id: 'cancelled', name: 'C', status: 'CANCELLED', location: at(0.0001) },
      { id: 'served', name: 'S', status: 'ACTIVE', location: at(0.0001), servicePortId: 'p1' },
      { id: 'nowhere', name: 'N', status: 'ACTIVE' },
    ];

    it('só ativos sem porta cuja CTO mais próxima é esta, até 500 m, pela distância', () => {
      expect(WAITING_RADIUS_M).toBe(500);
      const list = waitingCustomers(customers, boxes, 'b1');
      expect(list.map((item) => item.customer.id)).toEqual(['nearer', 'near']);
      expect(list[1].distanceMeters).toBeGreaterThan(100);
      expect(list[1].distanceMeters).toBeLessThan(140);
    });

    it('iniciais da primeira e da última palavra', () => {
      const list = waitingCustomers(customers, boxes, 'b1');
      expect(list.find((item) => item.customer.id === 'near')?.initials).toBe('MS');
      expect(list.find((item) => item.customer.id === 'nearer')?.initials).toBe('A');
    });
  });
});
