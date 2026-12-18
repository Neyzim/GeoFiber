import { BoxOverviewResponse, CableFiberResponse } from '../api/api-types';
import { indexFibers } from './box-interior';
import { columnKeys, columnOptions, columnRows, initialSources, rowKey } from './splice-columns';

type Fiber = CableFiberResponse;

const COLORS: Fiber['color'][] = [
  'GREEN', 'YELLOW', 'WHITE', 'BLUE', 'RED', 'VIOLET', 'BROWN', 'PINK', 'BLACK', 'GRAY', 'ORANGE', 'TURQUOISE',
];

function fiber(id: string, n: number, ends: Fiber['ends'] = [], status: Fiber['status'] = 'AVAILABLE'): Fiber {
  return { id, tubeNumber: 1, tubeColor: 'GREEN', numberInTube: n, absoluteNumber: n, color: COLORS[n - 1], status, ends };
}

const link = (type: 'FUSION' | 'SPLITTER_PORT' | 'SERVICE_PORT', id: string) => ({ type, id, elementId: 'box1' });

/** CABO-01 chega (12 fibras), CABO-02 sai (12), CABO-03 sai (4); splitter 1:4 não conectorizado. */
function build(connectorized?: boolean) {
  const c1 = COLORS.map((_, i) => fiber(`c1f${i + 1}`, i + 1));
  c1[0] = fiber('c1f1', 1, [{ end: 'B', status: 'CONNECTED', link: link('FUSION', 's1') }]);
  c1[1] = fiber('c1f2', 2, [{ end: 'B', status: 'CONNECTED', link: link('SERVICE_PORT', 'p1') }]);
  c1[2] = fiber('c1f3', 3, [], 'BROKEN');
  c1[3] = fiber('c1f4', 4, [{ end: 'B', status: 'CONNECTED', link: link('FUSION', 's2') }]);
  c1[4] = fiber('c1f5', 5, [{ end: 'B', status: 'CONNECTED', link: link('SPLITTER_PORT', 'sp1-in') }]);
  const c2 = COLORS.map((_, i) => fiber(`c2f${i + 1}`, i + 1));
  c2[0] = fiber('c2f1', 1, [{ end: 'A', status: 'CONNECTED', link: link('FUSION', 's1') }]);
  const c3 = [1, 2, 3, 4].map((n) => fiber(`c3f${n}`, n));
  c3[3] = fiber('c3f4', 4, [{ end: 'A', status: 'CONNECTED', link: link('FUSION', 's2') }]);

  const overview = {
    box: { id: 'box1', name: 'CEO-01', type: 'CEO' },
    cables: [
      { cableId: 'c2', name: 'CABO-02', attachmentRole: 'START', fiberCapacity: 12 },
      { cableId: 'c1', name: 'CABO-01', attachmentRole: 'END', fiberCapacity: 12 },
      { cableId: 'c3', name: 'CABO-03', attachmentRole: 'START', fiberCapacity: 4 },
    ],
    trays: [{ trayNumber: 1, capacity: 12, usedPositions: 2 }],
    splices: [
      { id: 's1', trayNumber: 1, positionNumber: 1, inputFiberId: 'c1f1', inputFiberEnd: 'B', outputFiberId: 'c2f1', outputFiberEnd: 'A' },
      { id: 's2', trayNumber: 1, positionNumber: 2, inputFiberId: 'c1f4', inputFiberEnd: 'B', outputFiberId: 'c3f4', outputFiberEnd: 'A' },
    ],
    splitters: [
      {
        id: 'sp1',
        ratio: 'RATIO_1_4',
        balanced: true,
        ...(connectorized === undefined ? {} : { connectorized }),
        ports: [
          { id: 'sp1-in', portNumber: 1, direction: 'INPUT', fiberId: 'c1f5', fiberEnd: 'B' },
          { id: 'sp1-o1', portNumber: 2, direction: 'OUTPUT' },
          { id: 'sp1-o2', portNumber: 3, direction: 'OUTPUT' },
          { id: 'sp1-o3', portNumber: 4, direction: 'OUTPUT' },
          { id: 'sp1-o4', portNumber: 5, direction: 'OUTPUT' },
        ],
      },
    ],
    servicePorts: [{ id: 'p1', portNumber: 1, fiberId: 'c1f2', status: 'FREE' }],
    connections: [],
    customers: [],
  } as unknown as BoxOverviewResponse;
  const index = indexFibers([
    { cableId: 'c1', name: 'CABO-01', fibers: c1 },
    { cableId: 'c2', name: 'CABO-02', fibers: c2 },
    { cableId: 'c3', name: 'CABO-03', fibers: c3 },
  ]);
  return { overview, index };
}

const cable = (cableId: string) => ({ kind: 'cable' as const, cableId, tube: 1 });

describe('splice-columns', () => {
  it('columnOptions: cabos na ordem chega → sai e o splitter por último', () => {
    const { overview, index } = build(false);
    const options = columnOptions(overview, index);
    expect(options.map((o) => o.label)).toEqual([
      'CABO-01 · chega',
      'CABO-02 · sai',
      'CABO-03 · sai',
      'Splitter 1:4',
    ]);
    expect(options[3].source).toEqual({ kind: 'splitter', splitterId: 'sp1' });
    expect(options[0].tubes).toEqual([{ number: 1, label: 'Tubo Verde' }]);
  });

  it('columnOptions: splitter conectorizado aparece só com a entrada', () => {
    const { overview, index } = build(true);
    expect(columnOptions(overview, index).at(-1)?.label).toBe('Splitter 1:4 · entrada');
  });

  it('columnRows: 12 linhas de "01" a "12" com cor e rótulo', () => {
    const { overview, index } = build();
    const rows = columnRows(overview, index, cable('c1'), new Set());
    expect(rows.length).toBe(12);
    expect(rows.map((r) => r.number)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12']);
    expect(rows[0]).toMatchObject({ label: 'Verde', color: 'GREEN', key: 'f:c1f1' });
    expect(rows[0].endpoint).toEqual({ kind: 'fiber', fiberId: 'c1f1', end: 'B' });
  });

  it('columnRows: emendada, ligada a porta, rompida e livre', () => {
    const { overview, index } = build();
    const visible = new Set([...columnKeys(overview, index, cable('c1')), ...columnKeys(overview, index, cable('c2'))]);
    const rows = columnRows(overview, index, cable('c1'), visible);
    expect(rows[0]).toMatchObject({ state: 'linked', spliceId: 's1', linkedKey: 'f:c2f1', reason: null });
    expect(rows[0].awayText).toBeUndefined();
    expect(rows[1]).toMatchObject({ state: 'busy', reason: 'ligada a uma porta de atendimento' });
    expect(rows[2]).toMatchObject({ state: 'busy', reason: 'rompida' });
    expect(rows[5]).toMatchObject({ state: 'free', reason: null });
  });

  it('awayText quando a outra ponta não está em nenhuma coluna visível', () => {
    const { overview, index } = build();
    const visible = new Set([...columnKeys(overview, index, cable('c1')), ...columnKeys(overview, index, cable('c2'))]);
    const rows = columnRows(overview, index, cable('c1'), visible);
    expect(rows[3]).toMatchObject({ state: 'linked', spliceId: 's2', linkedKey: 'f:c3f4', awayText: '→ CABO-03, Azul 4' });
  });

  it('fibra ligada ao splitter fica ligada à linha da porta do splitter', () => {
    const { overview, index } = build(false);
    const rows = columnRows(overview, index, cable('c1'), new Set(['s:sp1-in']));
    expect(rows[4]).toMatchObject({ state: 'linked', linkedKey: 's:sp1-in' });
    expect(rows[4].awayText).toBeUndefined();
    expect(columnRows(overview, index, cable('c1'), new Set())[4].awayText).toBe('→ Splitter 1:4, entrada');
  });

  it('columnRows de um splitter 1:4 não conectorizado: entrada e saídas 1–4', () => {
    const { overview, index } = build(false);
    const rows = columnRows(overview, index, { kind: 'splitter', splitterId: 'sp1' }, new Set());
    expect(rows.map((r) => r.label)).toEqual(['Entrada', 'Saída 1', 'Saída 2', 'Saída 3', 'Saída 4']);
    expect(rows.every((r) => r.endpoint.kind === 'splitter-port')).toBe(true);
    expect(rows[0]).toMatchObject({ state: 'linked', linkedKey: 'f:c1f5', awayText: '→ CABO-01, Vermelho 5' });
    expect(rows[1]).toMatchObject({ state: 'free', key: 's:sp1-o1', number: '01' });
  });

  it('splitter desbalanceado: a porcentagem de cada saída e a proporção no nome', () => {
    const { overview, index } = build(false);
    const shares = [10, 20, 30, 40];
    overview.splitters = (overview.splitters ?? []).map((splitter) => ({
      ...splitter,
      balanced: false,
      ports: (splitter.ports ?? []).map((port) =>
        port.direction === 'OUTPUT' ? { ...port, sharePercent: shares[(port.portNumber ?? 2) - 2] } : port,
      ),
    }));
    const rows = columnRows(overview, index, { kind: 'splitter', splitterId: 'sp1' }, new Set());
    expect(rows.map((r) => r.label)).toEqual(['Entrada', 'Saída 1 · 10%', 'Saída 2 · 20%', 'Saída 3 · 30%', 'Saída 4 · 40%']);
    expect(columnOptions(overview, index).find((o) => o.source.kind === 'splitter')?.label).toBe('Splitter 1:4 desbalanceado');
  });

  it('splitter conectorizado: só a entrada', () => {
    const { overview, index } = build(true);
    const rows = columnRows(overview, index, { kind: 'splitter', splitterId: 'sp1' }, new Set());
    expect(rows.map((r) => r.label)).toEqual(['Entrada']);
  });

  it('rowKey', () => {
    expect(rowKey({ kind: 'fiber', fiberId: 'x', end: 'A' })).toBe('f:x');
    expect(rowKey({ kind: 'splitter-port', splitterId: 's', portId: 'p' })).toBe('s:p');
  });

  it('initialSources: o cabo que chega à esquerda e outro à direita, no tubo 1', () => {
    const { overview, index } = build();
    expect(initialSources(overview, index)).toEqual([cable('c1'), cable('c2')]);
  });

  it('initialSources sem cabos', () => {
    const { overview, index } = build();
    overview.cables = [];
    expect(initialSources(overview, index)).toEqual([null, null]);
  });
});

/** Sangria: cabo que passa pela caixa com a fibra 1 cortada em `cutBox` (dois pedaços) e a 2 inteira. */
function buildCut(cutBox: string, both = true) {
  const pieces: Fiber[] = [
    { ...fiber('c4f1', 1), endBoxId: cutBox },
    { ...fiber('c4f1b', 1), startBoxId: cutBox },
    fiber('c4f2', 2),
  ];
  const overview = {
    box: { id: 'box1', name: 'CEO-01', type: 'CEO' },
    cables: [{ cableId: 'c4', name: 'CABO-04', attachmentRole: 'PASS_THROUGH', fiberCapacity: 12 }],
    trays: [],
    splices: [],
    splitters: [],
    servicePorts: [],
    connections: [],
    customers: [],
  } as unknown as BoxOverviewResponse;
  const index = indexFibers([{ cableId: 'c4', name: 'CABO-04', fibers: both ? pieces : pieces.slice(1) }]);
  return { overview, index };
}

describe('splice-columns: fibra cortada (sangria)', () => {
  it('na caixa do corte, a fibra aparece em duas linhas: a que chega (ponta B) e a que segue (ponta A)', () => {
    const { overview, index } = buildCut('box1');
    const rows = columnRows(overview, index, cable('c4'), new Set());
    expect(rows.map((r) => r.label)).toEqual(['Verde · chega', 'Verde · segue', 'Amarelo']);
    expect(rows.map((r) => r.endpoint)).toEqual([
      { kind: 'fiber', fiberId: 'c4f1', end: 'B' },
      { kind: 'fiber', fiberId: 'c4f1b', end: 'A' },
      { kind: 'fiber', fiberId: 'c4f2', end: 'B' },
    ]);
    expect(rows.map((r) => r.cut)).toEqual(['arrives', 'leaves', undefined]);
    expect(rows.map((r) => r.state)).toEqual(['free', 'free', 'free']);
  });

  it('fibra que passa direto e está livre é marcada para poder ser cortada', () => {
    const { overview, index } = buildCut('box1');
    const rows = columnRows(overview, index, cable('c4'), new Set());
    expect(rows.map((r) => r.passThrough)).toEqual([undefined, undefined, true]);
  });

  it('em outra caixa, o pedaço que passa ali é uma fibra comum em passagem', () => {
    const { overview, index } = buildCut('boxX', false);
    const rows = columnRows(overview, index, cable('c4'), new Set());
    expect(rows.map((r) => r.label)).toEqual(['Verde', 'Amarelo']);
    expect(rows.map((r) => r.cut)).toEqual([undefined, undefined]);
    expect(rows.map((r) => r.passThrough)).toEqual([true, true]);
  });
});

describe('splice-columns: splitter ligado em splitter', () => {
  /** A saída 1 do 1:4 alimenta a entrada de um 1:8 na mesma caixa. */
  function buildFeed() {
    const { overview, index } = build(false);
    const [sp1] = overview.splitters ?? [];
    const ports = (sp1.ports ?? []).map((port) => (port.id === 'sp1-o1' ? { ...port, linkedPortId: 'sp2-in' } : port));
    const sp2 = {
      id: 'sp2',
      ratio: 'RATIO_1_8',
      balanced: true,
      connectorized: false,
      ports: [
        { id: 'sp2-in', portNumber: 1, direction: 'INPUT', linkedPortId: 'sp1-o1' },
        { id: 'sp2-o1', portNumber: 2, direction: 'OUTPUT' },
      ],
    };
    return { overview: { ...overview, splitters: [{ ...sp1, ports }, sp2] } as BoxOverviewResponse, index };
  }
  const splitter = (splitterId: string) => ({ kind: 'splitter' as const, splitterId });

  it('a saída ligada aponta para a entrada do outro splitter', () => {
    const { overview, index } = buildFeed();
    const out1 = columnRows(overview, index, splitter('sp1'), new Set()).find((r) => r.key === 's:sp1-o1');
    expect(out1).toMatchObject({ state: 'linked', linkedKey: 's:sp2-in', awayText: '→ Splitter 1:8, entrada' });
  });

  it('a entrada alimentada aponta para a saída que a alimenta; sem awayText se ela está visível', () => {
    const { overview, index } = buildFeed();
    const away = columnRows(overview, index, splitter('sp2'), new Set())[0];
    expect(away).toMatchObject({ state: 'linked', linkedKey: 's:sp1-o1', awayText: '→ Splitter 1:4, saída 1' });
    const near = columnRows(overview, index, splitter('sp2'), new Set(['s:sp1-o1']))[0];
    expect(near.awayText).toBeUndefined();
  });
});
