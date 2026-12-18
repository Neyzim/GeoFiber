import { computed, signal } from '@angular/core';
import {
  AttachedCableResponse,
  CableFiberResponse,
  SpliceResponse,
  SplitterResponse,
  TrayResponse,
} from '../app/core/api/api-types';
import { indexFibers } from '../app/core/network/box-interior';

/** Fibra de teste: tubo 1 verde / tubo 2 amarelo; cores das fibras na ordem padrão. */
export function testFiber(
  id: string,
  tubeNumber: number,
  numberInTube: number,
  extra: Partial<CableFiberResponse> = {},
): CableFiberResponse {
  const colors = ['GREEN', 'YELLOW', 'WHITE', 'BLUE'] as const;
  return {
    id,
    tubeNumber,
    tubeColor: tubeNumber === 1 ? 'GREEN' : 'YELLOW',
    numberInTube,
    absoluteNumber: (tubeNumber - 1) * 4 + numberInTube,
    color: colors[numberInTube - 1],
    status: 'AVAILABLE',
    ends: [
      { end: 'A', status: 'AVAILABLE' },
      { end: 'B', status: 'AVAILABLE' },
    ],
    ...extra,
  };
}

/** Ponta B emendada pela fusão `spliceId` desta caixa. */
export function splicedAtB(spliceId: string, boxId = 'b1'): CableFiberResponse['ends'] {
  return [
    { end: 'A', status: 'AVAILABLE' },
    { end: 'B', status: 'CONNECTED', link: { type: 'FUSION', id: spliceId, elementId: boxId } },
  ];
}

/** Ponta A emendada pela fusão `spliceId` desta caixa. */
export function splicedAtA(spliceId: string, boxId = 'b1'): CableFiberResponse['ends'] {
  return [
    { end: 'A', status: 'CONNECTED', link: { type: 'FUSION', id: spliceId, elementId: boxId } },
    { end: 'B', status: 'AVAILABLE' },
  ];
}

export interface FakeBoxData {
  cables?: AttachedCableResponse[];
  fibers?: Record<string, CableFiberResponse[]>;
  trays?: TrayResponse[];
  splices?: SpliceResponse[];
  /** Campos a mais (ou trocados) do overview: `box`, `splitters`, `servicePorts`, `customers`. */
  overview?: Record<string, unknown>;
}

/** CTO com splitter 1:2 conectorizado: P1 com a Maria, P2 livre. */
export const CTO_OVERVIEW: Record<string, unknown> = {
  box: { id: 'b1', name: 'CTO-42', type: 'CTO', usageStatus: 'ACTIVE', location: { latitude: -5.8, longitude: -35.2 } },
  splitters: [
    {
      id: 'sp1',
      ratio: 'RATIO_1_2',
      connectorized: true,
      ports: [
        { id: 'in', portNumber: 1, direction: 'INPUT', fiberId: 'a4', fiberEnd: 'B' },
        { id: 'o1', portNumber: 2, direction: 'OUTPUT', servicePortId: 'p1' },
        { id: 'o2', portNumber: 3, direction: 'OUTPUT', servicePortId: 'p2' },
      ],
    },
  ],
  servicePorts: [
    { id: 'p1', portNumber: 1, splitterPortId: 'o1', status: 'OCCUPIED', customerId: 'k1' },
    { id: 'p2', portNumber: 2, splitterPortId: 'o2', status: 'FREE' },
  ],
  customers: [
    {
      id: 'k1',
      name: 'Maria',
      contractCode: 'C-1',
      status: 'ACTIVE',
      servicePortId: 'p1',
      location: { latitude: -5.8, longitude: -35.2 },
    },
  ],
};

export const DEFAULT_CABLES: AttachedCableResponse[] = [
  { cableId: 'c2', name: 'CABO-02', attachmentRole: 'START', fiberCapacity: 8 },
  { cableId: 'c1', name: 'CABO-01', attachmentRole: 'END', fiberCapacity: 8 },
];

export const DEFAULT_SPLICES: SpliceResponse[] = [
  {
    id: 's1',
    trayNumber: 1,
    positionNumber: 2,
    inputFiberId: 'a2',
    inputFiberEnd: 'B',
    outputFiberId: 'b3',
    outputFiberEnd: 'A',
    attenuationDb: 0.05,
  },
];

export function defaultFibers(): Record<string, CableFiberResponse[]> {
  return {
    c1: [
      testFiber('a1', 1, 1),
      testFiber('a2', 1, 2, { ends: splicedAtB('s1') }),
      testFiber('a3', 1, 3, { status: 'BROKEN' }),
      testFiber('a4', 1, 4),
      testFiber('a5', 2, 1),
    ],
    c2: [testFiber('b1', 1, 1), testFiber('b3', 1, 3, { ends: splicedAtA('s1') })],
  };
}

/** Store falso com a mesma forma de leitura do `BoxSheetStore`. */
export function fakeBoxStore(data: FakeBoxData = {}) {
  const cables = data.cables ?? DEFAULT_CABLES;
  const fibers = data.fibers ?? defaultFibers();
  const trayList = data.trays ?? [
    { id: 't1', trayNumber: 1, capacity: 6, usedPositions: 1 },
    { id: 't2', trayNumber: 2, capacity: 12, usedPositions: 0 },
  ];
  const spliceList = data.splices ?? DEFAULT_SPLICES;
  const overview = signal<Record<string, unknown> | null>({
    box: { id: 'b1', name: 'CEO-07', type: 'CEO', usageStatus: 'ACTIVE' },
    cables,
    trays: trayList,
    splices: spliceList,
    splitters: [],
    servicePorts: [],
    connections: [],
    customers: [],
    ...data.overview,
  });
  const trays = signal<TrayResponse[]>(trayList);
  const splices = signal<SpliceResponse[]>(spliceList);
  return {
    boxId: signal('b1'),
    state: signal('ready'),
    overview,
    saving: signal(false),
    cables: signal(cables),
    trays,
    splitters: computed(() => (overview()?.['splitters'] as SplitterResponse[] | undefined) ?? []),
    splices,
    fiberIndex: signal(
      indexFibers(
        cables.map((cable) => ({
          cableId: cable.cableId ?? '',
          name: cable.name ?? '',
          fibers: fibers[cable.cableId ?? ''] ?? [],
        })),
      ),
    ),
    summary: computed(() => ''),
    open: vi.fn(),
    close: vi.fn(),
    reload: vi.fn(),
    deleteTray: vi.fn(),
    addTray: vi.fn(),
    updateTray: vi.fn(),
    spliceFibersQuiet: vi.fn(),
    removeSplice: vi.fn(),
    restoreSplice: vi.fn(),
    setSplitterPortFiber: vi.fn(),
    assignCustomer: vi.fn(),
    addSplitter: vi.fn(),
    cutFiber: vi.fn(),
    uncutFiber: vi.fn(),
    feedSplitter: vi.fn(),
    unfeedSplitter: vi.fn(),
  };
}

export type FakeBoxStore = ReturnType<typeof fakeBoxStore>;
