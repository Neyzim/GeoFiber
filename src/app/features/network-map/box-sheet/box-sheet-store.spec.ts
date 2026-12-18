import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { BoxOverviewResponse } from '../../../core/api/api-types';
import { BoxApi } from '../../../core/api/resources/box-api';
import { CableApi } from '../../../core/api/resources/cable-api';
import { FiberApi } from '../../../core/api/resources/fiber-api';
import { ConnectionApi } from '../../../core/api/resources/connection-api';
import { ServicePortApi } from '../../../core/api/resources/service-port-api';
import { SpliceApi } from '../../../core/api/resources/splice-api';
import { SplitterApi } from '../../../core/api/resources/splitter-api';
import { TrayApi } from '../../../core/api/resources/tray-api';
import { NotificationService } from '../../../core/services/notification';
import { NetworkMapRepository } from '../../../core/network/network-map-repository';
import { parseApiError } from '../../../core/api/api-error';
import { BoxSheetStore } from './box-sheet-store';

const overview: BoxOverviewResponse = {
  box: { id: 'b1', name: 'CTO-01', type: 'CTO' },
  cables: [{ cableId: 'c1', name: 'CABO-01' }],
  trays: [{ id: 't1', trayNumber: 1, capacity: 12 }],
  splitters: [
    {
      id: 'sp1',
      ratio: 'RATIO_1_2',
      ports: [
        { id: 'in', portNumber: 1, direction: 'INPUT', attenuationDb: 0.3 },
        { id: 'o1', portNumber: 2, direction: 'OUTPUT' },
      ],
    },
  ],
  servicePorts: [{ id: 'sv1', portNumber: 3, label: 'P3' }],
};

function setup() {
  const boxApi = { overview: vi.fn((_id: string) => of(overview)) };
  const cableApi = {
    listFibers: vi.fn(() => of([{ id: 'f1', tubeNumber: 1, numberInTube: 1, absoluteNumber: 1 }])),
  };
  const ok = () => vi.fn((..._args: unknown[]) => of({}));
  const trayApi = { create: ok(), delete: ok() };
  const spliceApi = { create: ok(), delete: ok() };
  const connectionApi = { create: ok(), delete: ok() };
  const splitterApi = { create: ok(), update: ok(), delete: ok(), updatePort: ok(), feed: ok(), unfeed: ok() };
  const servicePortApi = { create: ok(), update: ok(), delete: ok() };
  const fiberApi = { cut: ok(), uncut: ok() };
  const notifications = {
    apiError: vi.fn((error: unknown) => parseApiError(error)),
    success: vi.fn(),
    warning: vi.fn(),
    info: vi.fn(),
  };
  const repository = { updateCustomer: vi.fn((_id: string, body: object) => of({ id: 'k1', ...body })) };
  TestBed.configureTestingModule({
    providers: [
      BoxSheetStore,
      { provide: BoxApi, useValue: boxApi },
      { provide: CableApi, useValue: cableApi },
      { provide: TrayApi, useValue: trayApi },
      { provide: SpliceApi, useValue: spliceApi },
      { provide: ConnectionApi, useValue: connectionApi },
      { provide: SplitterApi, useValue: splitterApi },
      { provide: ServicePortApi, useValue: servicePortApi },
      { provide: FiberApi, useValue: fiberApi },
      { provide: NotificationService, useValue: notifications },
      { provide: NetworkMapRepository, useValue: repository },
    ],
  });
  return {
    store: TestBed.inject(BoxSheetStore),
    boxApi,
    cableApi,
    trayApi,
    spliceApi,
    splitterApi,
    servicePortApi,
    fiberApi,
    notifications,
    repository,
  };
}

describe('BoxSheetStore', () => {
  it('loads the overview and the fibers of each cable', () => {
    const { store, cableApi } = setup();
    store.open('b1');
    expect(store.state()).toBe('ready');
    expect(cableApi.listFibers).toHaveBeenCalledWith('c1', 'b1');
    expect(store.fiberIndex().get('f1')?.cableName).toBe('CABO-01');
    expect(store.summary()).toContain('Esta caixa recebe 1 cabo.');
  });

  it('corta a fibra nesta caixa, avisa pelo done e recarrega', () => {
    const { store, fiberApi, boxApi } = setup();
    store.open('b1');
    const done = vi.fn();
    store.cutFiber('f1', done);
    expect(fiberApi.cut).toHaveBeenCalledWith('f1', 'b1');
    expect(done).toHaveBeenCalledWith(null);
    expect(boxApi.overview).toHaveBeenCalledTimes(2);
  });

  it('liga a saída de um splitter à entrada de outro e desfaz', () => {
    const { store, splitterApi, boxApi } = setup();
    store.open('b1');
    const done = vi.fn();
    store.feedSplitter('sp1', 'o1', 'in2', done);
    expect(splitterApi.feed).toHaveBeenCalledWith('sp1', 'o1', { inputPortId: 'in2' });
    expect(done).toHaveBeenCalledWith(null);
    expect(boxApi.overview).toHaveBeenCalledTimes(2);
    store.unfeedSplitter('sp1', 'o1', done);
    expect(splitterApi.unfeed).toHaveBeenCalledWith('sp1', 'o1');
  });

  it('desfaz o corte da fibra nesta caixa', () => {
    const { store, fiberApi } = setup();
    store.open('b1');
    const done = vi.fn();
    store.uncutFiber('f1', done);
    expect(fiberApi.uncut).toHaveBeenCalledWith('f1', 'b1');
    expect(done).toHaveBeenCalledWith(null);
  });

  it('ignores the answer of a box that is no longer open', () => {
    const { store, boxApi } = setup();
    const late = new Subject<BoxOverviewResponse>();
    boxApi.overview.mockReturnValueOnce(late);
    store.open('b1');
    store.open('b2');
    late.next({ box: { id: 'b1', name: 'ANTIGA' } });
    expect(store.overview()?.box?.name).toBe('CTO-01');
  });

  it('keeps the overview on screen while it reloads', () => {
    const { store, boxApi } = setup();
    store.open('b1');
    boxApi.overview.mockReturnValueOnce(new Subject<BoxOverviewResponse>());
    store.reload();
    expect(store.state()).toBe('loading');
    expect(store.overview()?.box?.name).toBe('CTO-01');
  });

  describe('spliceFibersQuiet', () => {
    const sides = { inputFiberId: 'f1', inputFiberEnd: 'B' as const, outputFiberId: 'f2', outputFiberEnd: 'A' as const };

    it('cria a bandeja e depois a fusão, sem posição, e devolve o id', () => {
      const { store, trayApi, spliceApi, boxApi } = setup();
      store.open('b1');
      spliceApi.create.mockReturnValueOnce(of({ id: 's9' }));
      const done = vi.fn();
      store.spliceFibersQuiet({ kind: 'create', trayNumber: 2, capacity: 12 }, sides, done);
      expect(trayApi.create).toHaveBeenCalledWith('b1', { trayNumber: 2, capacity: 12 });
      expect(spliceApi.create).toHaveBeenCalledWith('b1', { trayNumber: 2, ...sides });
      expect(done).toHaveBeenCalledWith(null, { id: 's9' });
      expect(boxApi.overview).toHaveBeenCalledTimes(2);
      expect(store.saving()).toBe(false);
    });

    it('bandeja existente: só a fusão', () => {
      const { store, trayApi, spliceApi } = setup();
      store.open('b1');
      store.spliceFibersQuiet({ kind: 'existing', trayNumber: 1 }, sides, vi.fn());
      expect(trayApi.create).not.toHaveBeenCalled();
      expect(spliceApi.create).toHaveBeenCalledWith('b1', { trayNumber: 1, ...sides });
    });

    it('caixa cheia: nenhuma chamada e a frase', () => {
      const { store, trayApi, spliceApi } = setup();
      store.open('b1');
      const done = vi.fn();
      store.spliceFibersQuiet({ kind: 'full' }, sides, done);
      expect(trayApi.create).not.toHaveBeenCalled();
      expect(spliceApi.create).not.toHaveBeenCalled();
      expect(done).toHaveBeenCalledWith('Esta caixa não comporta mais bandejas.');
    });

    it('erro devolve a frase traduzida, libera o salvar e recarrega se a bandeja foi criada', () => {
      const { store, spliceApi, boxApi } = setup();
      store.open('b1');
      spliceApi.create.mockReturnValueOnce(
        throwError(
          () => new HttpErrorResponse({ status: 409, error: { detail: 'Position 6 is already occupied in this tray' } }),
        ),
      );
      const done = vi.fn();
      store.spliceFibersQuiet({ kind: 'create', trayNumber: 2, capacity: 12 }, sides, done);
      expect(done).toHaveBeenCalledWith('A posição 6 desta bandeja já está ocupada.');
      expect(store.saving()).toBe(false);
      expect(boxApi.overview).toHaveBeenCalledTimes(2);
    });

    it('ignora um segundo pedido enquanto salva', () => {
      const { store, spliceApi } = setup();
      store.open('b1');
      spliceApi.create.mockReturnValueOnce(new Subject());
      store.spliceFibersQuiet({ kind: 'existing', trayNumber: 1 }, sides, vi.fn());
      store.spliceFibersQuiet({ kind: 'existing', trayNumber: 1 }, sides, vi.fn());
      expect(spliceApi.create).toHaveBeenCalledTimes(1);
    });
  });

  it('links a splitter port keeping its attenuation, and unlinks it', () => {
    const { store, splitterApi } = setup();
    store.open('b1');
    const input = store.overview()!.splitters![0].ports![0];
    store.linkSplitterPort('sp1', input, { fiberId: 'f1', fiberEnd: 'B' });
    expect(splitterApi.updatePort).toHaveBeenCalledWith('sp1', 'in', {
      attenuationDb: 0.3,
      fiberId: 'f1',
      fiberEnd: 'B',
    });
    store.linkSplitterPort('sp1', input, null);
    expect(splitterApi.updatePort).toHaveBeenLastCalledWith('sp1', 'in', { attenuationDb: 0.3 });
  });

  it('gives a new service port the next number', () => {
    const { store, servicePortApi } = setup();
    store.open('b1');
    store.addServicePort({ label: 'Casa', splitterPortId: 'o1' });
    expect(servicePortApi.create).toHaveBeenCalledWith('b1', {
      portNumber: 4,
      label: 'Casa',
      splitterPortId: 'o1',
    });
  });

  it('changes the source of a service port keeping number and label', () => {
    const { store, servicePortApi } = setup();
    store.open('b1');
    store.setServicePortSource(store.overview()!.servicePorts![0], { fiberId: 'f1', fiberEnd: 'B' });
    expect(servicePortApi.update).toHaveBeenCalledWith('b1', 'sv1', {
      portNumber: 3,
      label: 'P3',
      fiberId: 'f1',
      fiberEnd: 'B',
    });
  });

  describe('escritas do diagrama (com retorno, sem snackbar)', () => {
    const splice = {
      id: 's1',
      trayNumber: 1,
      positionNumber: 5,
      attenuationDb: 0.05,
      inputFiberId: 'f1',
      inputFiberEnd: 'B' as const,
      outputFiberId: 'f2',
      outputFiberEnd: 'A' as const,
    };

    it('restoreSplice recria na mesma bandeja, posição e perda', () => {
      const { store, spliceApi, trayApi, notifications } = setup();
      store.open('b1');
      spliceApi.create.mockReturnValueOnce(of({ ...splice, id: 's2' }));
      const done = vi.fn();
      store.restoreSplice(splice, done);
      expect(trayApi.create).not.toHaveBeenCalled();
      expect(spliceApi.create).toHaveBeenCalledWith('b1', {
        trayNumber: 1,
        positionNumber: 5,
        attenuationDb: 0.05,
        inputFiberId: 'f1',
        inputFiberEnd: 'B',
        outputFiberId: 'f2',
        outputFiberEnd: 'A',
      });
      expect(done).toHaveBeenCalledWith(null, expect.objectContaining({ id: 's2' }));
      expect(notifications.success).not.toHaveBeenCalled();
    });

    it('restoreSplice cria a bandeja antes quando ela sumiu', () => {
      const { store, spliceApi, trayApi } = setup();
      store.open('b1');
      store.restoreSplice({ ...splice, trayNumber: 4 }, vi.fn());
      expect(trayApi.create).toHaveBeenCalledWith('b1', { trayNumber: 4, capacity: 12 });
      expect(spliceApi.create).toHaveBeenCalledWith('b1', expect.objectContaining({ trayNumber: 4 }));
    });

    it('assignCustomer liga e libera a porta pelo repositório', () => {
      const { store, repository, boxApi } = setup();
      store.open('b1');
      const customer = {
        id: 'k1',
        name: 'Maria',
        contractCode: 'C1',
        status: 'ACTIVE' as const,
        location: { longitude: 1, latitude: 2 },
      };
      const done = vi.fn();
      store.assignCustomer(customer, 'p1', done);
      expect(repository.updateCustomer).toHaveBeenCalledWith('k1', expect.objectContaining({ servicePortId: 'p1' }));
      expect(done).toHaveBeenCalledWith(null, expect.objectContaining({ id: 'k1' }));
      expect(boxApi.overview).toHaveBeenCalledTimes(2);

      store.assignCustomer({ ...customer, servicePortId: 'p1' }, null, vi.fn());
      const body = repository.updateCustomer.mock.calls[1][1] as Record<string, unknown>;
      expect('servicePortId' in body).toBe(false);
      expect(body['name']).toBe('Maria');
    });

    it('removeSplice com erro 409 devolve a frase e não avisa sucesso', () => {
      const { store, spliceApi, notifications } = setup();
      store.open('b1');
      spliceApi.delete.mockReturnValueOnce(
        throwError(() => new HttpErrorResponse({ status: 409, error: { detail: 'qualquer' } })),
      );
      const done = vi.fn();
      store.removeSplice(splice, done);
      expect(done).toHaveBeenCalledTimes(1);
      expect(done.mock.calls[0][0]).toEqual(expect.any(String));
      expect(notifications.success).not.toHaveBeenCalled();
      expect(store.saving()).toBe(false);
    });

    it('com gravação em andamento, done recebe o pedido de espera', () => {
      const { store, spliceApi } = setup();
      store.open('b1');
      spliceApi.delete.mockReturnValueOnce(new Subject());
      store.removeSplice(splice, vi.fn());
      const done = vi.fn();
      store.removeSplice(splice, done);
      expect(done).toHaveBeenCalledWith('Aguarde a gravação anterior.');
    });

    it('spliceFibersQuiet devolve a emenda inteira sem snackbar', () => {
      const { store, spliceApi, notifications } = setup();
      store.open('b1');
      spliceApi.create.mockReturnValueOnce(of(splice));
      const done = vi.fn();
      store.spliceFibersQuiet(
        { kind: 'existing', trayNumber: 1 },
        { inputFiberId: 'f1', inputFiberEnd: 'B', outputFiberId: 'f2', outputFiberEnd: 'A' },
        done,
      );
      expect(done).toHaveBeenCalledWith(null, splice);
      expect(notifications.success).not.toHaveBeenCalled();
    });

    it('setSplitterPortFiber liga a fibra mantendo a atenuação e avisa pelo done', () => {
      const { store, splitterApi, notifications } = setup();
      store.open('b1');
      const input = store.overview()!.splitters![0].ports![0];
      const done = vi.fn();
      store.setSplitterPortFiber('sp1', input, { fiberId: 'f1', fiberEnd: 'B' }, done);
      expect(splitterApi.updatePort).toHaveBeenCalledWith('sp1', 'in', { attenuationDb: 0.3, fiberId: 'f1', fiberEnd: 'B' });
      expect(done).toHaveBeenCalledWith(null);
      expect(notifications.success).not.toHaveBeenCalled();
    });

    it('setSplitterType manda a razão, o balanceado e o tipo novo', () => {
      const { store, splitterApi, notifications } = setup();
      store.open('b1');
      store.setSplitterType({ id: 'sp1', ratio: 'RATIO_1_2', balanced: false }, false);
      expect(splitterApi.update).toHaveBeenCalledWith('b1', 'sp1', {
        ratio: 'RATIO_1_2',
        balanced: false,
        connectorized: false,
      });
      expect(notifications.success).toHaveBeenCalledWith('Agora as saídas vão para fusões.');
    });

    it('addSplitter envia connectorized (o backend já não precisa de createServicePorts)', () => {
      const { store, splitterApi } = setup();
      store.open('b1');
      store.addSplitter('RATIO_1_8', true, false);
      expect(splitterApi.create).toHaveBeenCalledWith('b1', {
        ratio: 'RATIO_1_8',
        balanced: true,
        connectorized: false,
      });
    });

    it('addSplitter desbalanceado envia a porcentagem de cada saída', () => {
      const { store, splitterApi } = setup();
      store.open('b1');
      store.addSplitter('RATIO_1_2', false, false, [10, 90]);
      expect(splitterApi.create).toHaveBeenCalledWith('b1', {
        ratio: 'RATIO_1_2',
        balanced: false,
        connectorized: false,
        outputShares: [10, 90],
      });
    });

    it('setSplitterShares informa a proporção mantendo o tipo', () => {
      const { store, splitterApi, notifications } = setup();
      store.open('b1');
      store.setSplitterShares({ id: 'sp1', ratio: 'RATIO_1_2', connectorized: false }, [20, 80]);
      expect(splitterApi.update).toHaveBeenCalledWith('b1', 'sp1', {
        ratio: 'RATIO_1_2',
        balanced: false,
        connectorized: false,
        outputShares: [20, 80],
      });
      expect(notifications.success).toHaveBeenCalledWith('Proporção gravada.');
    });

    it('setSplitterPortLoss grava a perda e mantém a fibra; vazio volta ao padrão', () => {
      const { store, splitterApi, notifications } = setup();
      store.open('b1');
      const port = { id: 'o1', direction: 'OUTPUT' as const, fiberId: 'f9', fiberEnd: 'A' as const, attenuationDb: 10 };
      store.setSplitterPortLoss('sp1', port, 9.8);
      expect(splitterApi.updatePort).toHaveBeenCalledWith('sp1', 'o1', { attenuationDb: 9.8, fiberId: 'f9', fiberEnd: 'A' });
      expect(notifications.success).toHaveBeenCalledWith('Perda da saída gravada.');
      store.setSplitterPortLoss('sp1', { id: 'o2', direction: 'OUTPUT' }, null);
      expect(splitterApi.updatePort).toHaveBeenLastCalledWith('sp1', 'o2', {});
    });
  });
});
