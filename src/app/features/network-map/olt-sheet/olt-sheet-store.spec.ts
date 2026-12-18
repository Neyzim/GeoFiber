import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { OltPortResponse } from '../../../core/api/api-types';
import { CableApi } from '../../../core/api/resources/cable-api';
import { OltApi } from '../../../core/api/resources/olt-api';
import { PonModuleApi } from '../../../core/api/resources/pon-module-api';
import { NotificationService } from '../../../core/services/notification';
import { OltSheetStore } from './olt-sheet-store';

const ports: OltPortResponse[] = [
  { id: 'p1', slotNumber: 1, portNumber: 1, status: 'FREE' },
  { id: 'p2', slotNumber: 1, portNumber: 2, status: 'OCCUPIED', fiberId: 'f1', fiberEnd: 'A' },
];

function setup() {
  const oltApi = {
    listPorts: vi.fn((_id: string) => of(ports)),
    listCables: vi.fn(() => of([{ cableId: 'c1', name: 'CABO-01' }])),
    createPort: vi.fn((_id: string, body: unknown) => of(body)),
    updatePort: vi.fn((..._args: unknown[]) => of({})),
    deletePort: vi.fn((..._args: unknown[]) => of(undefined)),
    setPortModule: vi.fn((..._args: unknown[]) => of({})),
    setModuleInBulk: vi.fn((..._args: unknown[]) => of([])),
  };
  const ponModuleApi = {
    list: vi.fn(() => of([{ id: 'm1', name: 'GPON C+', technology: 'GPON', budgetClass: 'C_PLUS', txPowerDbm: 3, onuSensitivityDbm: -30, portCount: 0 }])),
  };
  const cableApi = {
    listFibers: vi.fn(() => of([{ id: 'f1', tubeNumber: 1, numberInTube: 1, absoluteNumber: 1 }])),
  };
  const notifications = { apiError: vi.fn(), success: vi.fn(), warning: vi.fn(), info: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      OltSheetStore,
      { provide: OltApi, useValue: oltApi },
      { provide: CableApi, useValue: cableApi },
      { provide: PonModuleApi, useValue: ponModuleApi },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  return { store: TestBed.inject(OltSheetStore), oltApi, cableApi, ponModuleApi, notifications };
}

describe('OltSheetStore', () => {
  it('loads ports, cables and their fibers', () => {
    const { store } = setup();
    store.open('o1');
    expect(store.state()).toBe('ready');
    expect(store.slots()[0].ports.map((port) => port.id)).toEqual(['p1', 'p2']);
    expect(store.fiberIndex().get('f1')?.cableName).toBe('CABO-01');
    expect(store.summary()).toBe('Esta OLT tem 2 portas PON (1 em uso). 1 cabo sai dela.');
  });

  it('mostra só o pedaço de fibra cortada que chega à OLT', () => {
    const { store, oltApi, cableApi } = setup();
    oltApi.listCables.mockReturnValueOnce(of([{ cableId: 'c1', name: 'CABO-01', attachmentRole: 'START' }]));
    cableApi.listFibers.mockReturnValueOnce(
      of([
        { id: 'f1', tubeNumber: 1, numberInTube: 1, absoluteNumber: 1, endBoxId: 'x' },
        { id: 'f1b', tubeNumber: 1, numberInTube: 1, absoluteNumber: 1, startBoxId: 'x' },
      ]),
    );
    store.open('o1');
    expect([...store.fiberIndex().keys()]).toEqual(['f1']);
  });

  it('ignores the answer of an OLT that is no longer open', () => {
    const { store, oltApi } = setup();
    const late = new Subject<OltPortResponse[]>();
    oltApi.listPorts.mockReturnValueOnce(late);
    store.open('o1');
    store.open('o2');
    late.next([]);
    expect(store.ports()).toHaveLength(2);
  });

  it('creates a batch of ports one after the other, continuing the slot numbering', () => {
    const { store, oltApi } = setup();
    store.open('o1');
    store.addPorts(1, 2);
    expect(oltApi.createPort.mock.calls.map((call) => call[1])).toEqual([
      { slotNumber: 1, portNumber: 3 },
      { slotNumber: 1, portNumber: 4 },
    ]);
    expect(oltApi.listPorts).toHaveBeenCalledTimes(2);
  });

  it('stops the batch at the first failure and reloads', () => {
    const { store, oltApi, notifications } = setup();
    store.open('o1');
    oltApi.createPort.mockReturnValueOnce(throwError(() => new Error('409')));
    store.addPorts(1, 3);
    expect(oltApi.createPort).toHaveBeenCalledTimes(1);
    expect(notifications.apiError).toHaveBeenCalled();
    expect(oltApi.listPorts).toHaveBeenCalledTimes(2);
  });

  it('reports the batch progress while creating ports', () => {
    const { store, oltApi } = setup();
    store.open('o1');
    const answers = [new Subject<unknown>(), new Subject<unknown>(), new Subject<unknown>()];
    answers.forEach((answer) => oltApi.createPort.mockReturnValueOnce(answer));
    store.addPorts(1, 3);
    expect(store.batchProgress()).toEqual({ done: 0, total: 3 });
    answers[0].next({});
    answers[0].complete();
    expect(store.batchProgress()).toEqual({ done: 1, total: 3 });
    answers[1].next({});
    answers[1].complete();
    answers[2].next({});
    answers[2].complete();
    expect(store.batchProgress()).toBeNull();
  });

  it('clears the batch progress when a port fails', () => {
    const { store, oltApi } = setup();
    store.open('o1');
    oltApi.createPort.mockReturnValueOnce(throwError(() => new Error('409')));
    store.addPorts(1, 3);
    expect(store.batchProgress()).toBeNull();
  });

  it('links and unlinks a fiber keeping slot and number', () => {
    const { store, oltApi } = setup();
    store.open('o1');
    store.linkPort(ports[0], { fiberId: 'f1', fiberEnd: 'A' });
    expect(oltApi.updatePort).toHaveBeenCalledWith('o1', 'p1', {
      slotNumber: 1,
      portNumber: 1,
      fiberId: 'f1',
      fiberEnd: 'A',
    });
    store.linkPort(ports[1], null);
    expect(oltApi.updatePort).toHaveBeenLastCalledWith('o1', 'p2', { slotNumber: 1, portNumber: 2 });
  });

  it('links a fiber quietly and answers through the callback', () => {
    const { store, oltApi, notifications } = setup();
    store.open('o1');
    const done = vi.fn();
    store.setPortFiber(ports[0], { fiberId: 'f9', fiberEnd: 'A' }, done);
    expect(oltApi.updatePort).toHaveBeenCalledWith('o1', 'p1', {
      slotNumber: 1,
      portNumber: 1,
      fiberId: 'f9',
      fiberEnd: 'A',
    });
    expect(done).toHaveBeenCalledWith(null);
    expect(notifications.success).not.toHaveBeenCalled();
    expect(oltApi.listPorts).toHaveBeenCalledTimes(2);
  });

  it('gives the error text to the callback when linking fails', () => {
    const { store, oltApi, notifications } = setup();
    store.open('o1');
    oltApi.updatePort.mockReturnValueOnce(
      throwError(() => ({ status: 409, error: { detail: 'Fiber end is already connected' } })),
    );
    const done = vi.fn();
    store.setPortFiber(ports[0], null, done);
    expect(done).toHaveBeenCalledWith(expect.any(String));
    expect(done.mock.calls[0][0]).not.toBeNull();
    expect(notifications.apiError).not.toHaveBeenCalled();
  });

  it('sets the manual status of a free port', () => {
    const { store, oltApi } = setup();
    store.open('o1');
    store.setPortStatus(ports[0], 'FAULTY');
    expect(oltApi.updatePort).toHaveBeenCalledWith('o1', 'p1', {
      slotNumber: 1,
      portNumber: 1,
      status: 'FAULTY',
    });
  });

  it('carrega o catálogo de módulos junto com a ficha', () => {
    const { store } = setup();
    store.open('o1');
    expect(store.modules().map((module) => module.name)).toEqual(['GPON C+']);
  });

  it('a ficha abre mesmo se o catálogo falhar', () => {
    const { store, ponModuleApi } = setup();
    ponModuleApi.list.mockReturnValueOnce(throwError(() => new Error('falhou')));
    store.open('o1');
    expect(store.state()).toBe('ready');
    expect(store.modules()).toEqual([]);
  });

  it('põe e tira o módulo de uma porta', () => {
    const { store, oltApi, notifications } = setup();
    store.open('o1');
    store.setPortModule(ports[0], 'm1');
    expect(oltApi.setPortModule).toHaveBeenCalledWith('o1', 'p1', { ponModuleId: 'm1' });
    expect(notifications.success).toHaveBeenCalledWith('Módulo da porta gravado.');
    store.setPortModule(ports[0], null);
    expect(oltApi.setPortModule).toHaveBeenLastCalledWith('o1', 'p1', {});
  });

  it('põe o mesmo módulo numa placa ou na OLT inteira', () => {
    const { store, oltApi, notifications } = setup();
    store.open('o1');
    store.setModuleInBulk('m1', 1);
    expect(oltApi.setModuleInBulk).toHaveBeenCalledWith('o1', { ponModuleId: 'm1', slotNumber: 1 });
    expect(notifications.success).toHaveBeenCalledWith('Módulo gravado nas portas da placa 1.');
    store.setModuleInBulk('m1', null);
    expect(oltApi.setModuleInBulk).toHaveBeenLastCalledWith('o1', { ponModuleId: 'm1' });
    expect(notifications.success).toHaveBeenLastCalledWith('Módulo gravado em todas as portas.');
  });
});
