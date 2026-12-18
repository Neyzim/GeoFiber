import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, concatMap, map, of, switchMap, tap } from 'rxjs';
import { SpliceSides, TrayChoice, trayChoiceText } from '../../../core/network/splice-plan';
import {
  BoxOverviewResponse,
  ConnectionRequest,
  CustomerResponse,
  FiberEnd,
  SpliceRequest,
  SpliceResponse,
  SplitterRequest,
  ServicePortRequest,
  ServicePortResponse,
  SplitterPortResponse,
  SplitterPortUpdateRequest,
  SplitterRatio,
  SplitterResponse,
} from '../../../core/api/api-types';
import { parseApiError } from '../../../core/api/api-error';
import { BoxApi } from '../../../core/api/resources/box-api';
import { CableApi } from '../../../core/api/resources/cable-api';
import { ConnectionApi } from '../../../core/api/resources/connection-api';
import { FiberApi } from '../../../core/api/resources/fiber-api';
import { ServicePortApi } from '../../../core/api/resources/service-port-api';
import { SpliceApi } from '../../../core/api/resources/splice-api';
import { SplitterApi } from '../../../core/api/resources/splitter-api';
import { TrayApi } from '../../../core/api/resources/tray-api';
import {
  FiberIndex,
  describeBoxSummary,
  indexFibers,
  nextNumber,
} from '../../../core/network/box-interior';
import { customerRequest } from '../../../core/network/customer-rules';
import { NetworkMapRepository } from '../../../core/network/network-map-repository';
import { NotificationService } from '../../../core/services/notification';
import { loadCableFibers } from '../sheet-support';

/** Retorno das escritas do diagrama: a frase do erro, ou `null` e o resultado. */
export type Done<T = void> = (error: string | null, result?: T) => void;

const WAIT_SAVING = 'Aguarde a gravação anterior.';

export type BoxSheetState = 'idle' | 'loading' | 'ready' | 'error';

/** Uma fibra escolhida para ligar (a ponta é opcional: o backend usa o padrão). */
export interface FiberChoice {
  fiberId: string;
  fiberEnd?: FiberEnd;
}

/** Origem do sinal de uma porta de atendimento. `null` = nada ligado. */
export type PortSource = { splitterPortId: string } | FiberChoice | null;

/**
 * Estado da ficha da caixa aberta: visão geral do backend e as fibras dos cabos da caixa (para
 * dar nome às fibras). Toda escrita recarrega a ficha. Provido pela página do mapa.
 */
@Injectable()
export class BoxSheetStore {
  private readonly boxApi = inject(BoxApi);
  private readonly cableApi = inject(CableApi);
  private readonly trayApi = inject(TrayApi);
  private readonly spliceApi = inject(SpliceApi);
  private readonly connectionApi = inject(ConnectionApi);
  private readonly splitterApi = inject(SplitterApi);
  private readonly servicePortApi = inject(ServicePortApi);
  private readonly fiberApi = inject(FiberApi);
  private readonly notifications = inject(NotificationService);
  private readonly repository = inject(NetworkMapRepository);

  private readonly _boxId = signal<string | null>(null);
  private readonly _state = signal<BoxSheetState>('idle');
  private readonly _overview = signal<BoxOverviewResponse | null>(null);
  private readonly _fiberIndex = signal<FiberIndex>(new Map());
  private readonly _saving = signal(false);

  readonly boxId = this._boxId.asReadonly();
  readonly state = this._state.asReadonly();
  readonly overview = this._overview.asReadonly();
  readonly fiberIndex = this._fiberIndex.asReadonly();
  readonly saving = this._saving.asReadonly();

  readonly summary = computed(() => {
    const overview = this._overview();
    return overview ? describeBoxSummary(overview) : '';
  });
  readonly cables = computed(() => this._overview()?.cables ?? []);
  readonly trays = computed(() =>
    [...(this._overview()?.trays ?? [])].sort((a, b) => (a.trayNumber ?? 0) - (b.trayNumber ?? 0)),
  );
  readonly splices = computed(() => this._overview()?.splices ?? []);
  readonly connectors = computed(() =>
    (this._overview()?.connections ?? []).filter((item) => item.type === 'CONNECTOR'),
  );
  readonly splitters = computed(() => this._overview()?.splitters ?? []);
  readonly servicePorts = computed(() =>
    [...(this._overview()?.servicePorts ?? [])].sort(
      (a, b) => (a.portNumber ?? 0) - (b.portNumber ?? 0),
    ),
  );
  readonly customers = computed(
    () => new Map((this._overview()?.customers ?? []).map((item) => [item.id ?? '', item])),
  );

  open(boxId: string): void {
    if (this._boxId() === boxId && this._state() !== 'error') {
      return;
    }
    this._boxId.set(boxId);
    this._overview.set(null);
    this._fiberIndex.set(new Map());
    this.reload();
  }

  close(): void {
    this._boxId.set(null);
    this._state.set('idle');
  }

  reload(): void {
    const id = this._boxId();
    if (!id) return;
    this._state.set('loading');
    this.boxApi
      .overview(id)
      .pipe(
        switchMap((overview) =>
          loadCableFibers(this.cableApi, overview.cables ?? [], id).pipe(
            map((list) => ({ overview, list })),
          ),
        ),
      )
      .subscribe({
        next: ({ overview, list }) => {
          if (this._boxId() !== id) return;
          this._overview.set(overview);
          this._fiberIndex.set(indexFibers(list));
          this._state.set('ready');
        },
        error: () => {
          if (this._boxId() === id) this._state.set('error');
        },
      });
  }

  // --- Bandejas e fusões ----------------------------------------------------

  addTray(tray: { trayNumber: number; capacity: number }): void {
    const id = this._boxId();
    if (id) this.run(this.trayApi.create(id, tray), `Bandeja ${tray.trayNumber} criada.`);
  }

  updateTray(trayId: string, tray: { trayNumber: number; capacity: number }): void {
    const id = this._boxId();
    if (id) this.run(this.trayApi.update(id, trayId, tray), `Bandeja ${tray.trayNumber} com ${tray.capacity} posições.`);
  }

  deleteTray(trayId: string): void {
    const id = this._boxId();
    if (id) this.run(this.trayApi.delete(id, trayId), 'Bandeja excluída.');
  }

  /**
   * Emenda do diagrama, sem snackbar: cria a bandeja quando a escolha pede, depois a fusão sem
   * posição (o backend usa a próxima livre). `done` recebe a emenda inteira (para o Desfazer).
   */
  spliceFibersQuiet(choice: TrayChoice, sides: SpliceSides, done: Done<SpliceResponse>): void {
    const id = this._boxId();
    if (!id) return;
    if (choice.kind === 'full') {
      done(trayChoiceText(choice));
      return;
    }
    const tray = choice.kind === 'create' ? { trayNumber: choice.trayNumber, capacity: choice.capacity } : null;
    this.createSplice(id, tray, { trayNumber: choice.trayNumber, ...sides }, done);
  }

  /** Recria uma emenda apagada (Desfazer): mesma bandeja, posição, perda, fibras e pontas. */
  restoreSplice(splice: SpliceResponse, done: Done<SpliceResponse>): void {
    const id = this._boxId();
    if (!id) return;
    const trayNumber = splice.trayNumber ?? 1;
    const exists = this.trays().some((tray) => tray.trayNumber === trayNumber);
    const body: SpliceRequest = {
      trayNumber,
      ...(splice.positionNumber !== undefined ? { positionNumber: splice.positionNumber } : {}),
      ...(splice.attenuationDb !== undefined ? { attenuationDb: splice.attenuationDb } : {}),
      inputFiberId: splice.inputFiberId ?? '',
      ...(splice.inputFiberEnd ? { inputFiberEnd: splice.inputFiberEnd } : {}),
      outputFiberId: splice.outputFiberId ?? '',
      ...(splice.outputFiberEnd ? { outputFiberEnd: splice.outputFiberEnd } : {}),
    };
    this.createSplice(id, exists ? null : { trayNumber, capacity: 12 }, body, done);
  }

  removeSplice(splice: SpliceResponse, done: Done): void {
    const id = this._boxId();
    if (id && splice.id) this.runQuiet(this.spliceApi.delete(id, splice.id), done);
  }

  private createSplice(
    boxId: string,
    tray: { trayNumber: number; capacity: number } | null,
    body: SpliceRequest,
    done: Done<SpliceResponse>,
  ): void {
    if (this._saving()) {
      done(WAIT_SAVING);
      return;
    }
    this._saving.set(true);
    let trayCreated = false;
    const tray$: Observable<unknown> = tray
      ? this.trayApi.create(boxId, tray).pipe(tap(() => (trayCreated = true)))
      : of(null);
    tray$.pipe(concatMap(() => this.spliceApi.create(boxId, body))).subscribe({
      next: (splice) => {
        this._saving.set(false);
        done(null, splice);
        this.reload();
      },
      error: (error: unknown) => {
        this._saving.set(false);
        done(parseApiError(error).message);
        if (trayCreated) this.reload();
      },
    });
  }

  /** Escrita sem snackbar: `done` recebe o erro traduzido ou o resultado; o sucesso recarrega. */
  private runQuiet<T>(request: Observable<T>, done: Done<T>): void {
    if (this._saving()) {
      done(WAIT_SAVING);
      return;
    }
    this._saving.set(true);
    request.subscribe({
      next: (result) => {
        this._saving.set(false);
        done(null, result);
        this.reload();
      },
      error: (error: unknown) => {
        this._saving.set(false);
        done(parseApiError(error).message);
      },
    });
  }

  // --- Clientes nas portas ------------------------------------------------------

  /** Liga o cliente à porta (ou libera, com `null`); o cliente continua com a mesma situação. */
  assignCustomer(customer: CustomerResponse, servicePortId: string | null, done: Done<CustomerResponse>): void {
    if (!customer.id) return;
    const body = customerRequest(customer, { servicePortId: servicePortId ?? undefined });
    this.runQuiet(this.repository.updateCustomer(customer.id, body), done);
  }

  // --- Conectores -------------------------------------------------------------

  addConnector(body: ConnectionRequest): void {
    const id = this._boxId();
    if (id) this.run(this.connectionApi.create(id, body), 'Conexão registrada.');
  }

  deleteConnector(connectionId: string): void {
    const id = this._boxId();
    if (id) this.run(this.connectionApi.delete(id, connectionId), 'Conexão excluída.');
  }

  // --- Splitters --------------------------------------------------------------

  /**
   * Conectorizado: cada saída vira uma porta de atendimento. Desbalanceado: `outputShares` com a
   * porcentagem de cada saída (RI-65).
   */
  addSplitter(ratio: SplitterRatio, balanced: boolean, connectorized: boolean, outputShares?: number[]): void {
    const id = this._boxId();
    if (!id) return;
    const body: SplitterRequest = { ratio, balanced, connectorized };
    if (!balanced && outputShares) body.outputShares = outputShares;
    this.run(this.splitterApi.create(id, body), 'Splitter criado.');
  }

  /** Troca para onde vão as saídas (o backend recusa se alguma saída tiver fibra ou cliente). */
  setSplitterType(splitter: Pick<SplitterResponse, 'id' | 'ratio' | 'balanced'>, connectorized: boolean): void {
    const id = this._boxId();
    if (!id || !splitter.id || !splitter.ratio) return;
    const body: SplitterRequest = { ratio: splitter.ratio, balanced: splitter.balanced ?? true, connectorized };
    this.run(
      this.splitterApi.update(id, splitter.id, body),
      connectorized ? 'Agora as saídas vão para clientes.' : 'Agora as saídas vão para fusões.',
    );
  }

  /** Informa (ou troca) a proporção de um desbalanceado, mantendo o tipo (RI-65). */
  setSplitterShares(splitter: Pick<SplitterResponse, 'id' | 'ratio' | 'connectorized'>, outputShares: number[]): void {
    const id = this._boxId();
    if (!id || !splitter.id || !splitter.ratio) return;
    const body: SplitterRequest = {
      ratio: splitter.ratio,
      balanced: false,
      connectorized: splitter.connectorized ?? false,
      outputShares,
    };
    this.run(this.splitterApi.update(id, splitter.id, body), 'Proporção gravada.');
  }

  /** Grava a perda da saída (do fabricante), mantendo a fibra; `null` volta ao padrão (RI-65). */
  setSplitterPortLoss(splitterId: string, port: SplitterPortResponse, attenuationDb: number | null): void {
    if (!port.id) return;
    const body: SplitterPortUpdateRequest = {};
    if (attenuationDb !== null) body.attenuationDb = attenuationDb;
    if (port.fiberId) {
      body.fiberId = port.fiberId;
      if (port.fiberEnd) body.fiberEnd = port.fiberEnd;
    }
    this.run(this.splitterApi.updatePort(splitterId, port.id, body), 'Perda da saída gravada.');
  }

  deleteSplitter(splitterId: string): void {
    const id = this._boxId();
    if (id) this.run(this.splitterApi.delete(id, splitterId), 'Splitter excluído.');
  }

  /** Liga (ou desliga, com `null`) uma fibra numa porta do splitter, mantendo a atenuação. */
  linkSplitterPort(splitterId: string, port: SplitterPortResponse, choice: FiberChoice | null): void {
    if (!port.id) return;
    this.run(
      this.splitterApi.updatePort(splitterId, port.id, splitterPortBody(port, choice)),
      choice ? 'Fibra ligada ao splitter.' : 'Fibra desligada do splitter.',
    );
  }

  /** Como `linkSplitterPort`, sem snackbar (diagrama com Desfazer). */
  setSplitterPortFiber(splitterId: string, port: SplitterPortResponse, choice: FiberChoice | null, done: Done): void {
    if (!port.id) return;
    this.runQuiet(this.splitterApi.updatePort(splitterId, port.id, splitterPortBody(port, choice)), (error) =>
      done(error),
    );
  }

  /** Liga a saída de um splitter à entrada de outro desta caixa, sem snackbar (diagrama com Desfazer). */
  feedSplitter(splitterId: string, outputPortId: string, inputPortId: string, done: Done): void {
    this.runQuiet(this.splitterApi.feed(splitterId, outputPortId, { inputPortId }), (error) => done(error));
  }

  /** Desfaz a ligação da saída com o outro splitter. */
  unfeedSplitter(splitterId: string, outputPortId: string, done: Done): void {
    this.runQuiet(this.splitterApi.unfeed(splitterId, outputPortId), (error) => done(error));
  }

  // --- Sangria (fibra cortada nesta caixa) --------------------------------------

  /** Corta a fibra nesta caixa; `done` recebe o erro traduzido ou nulo. */
  cutFiber(fiberId: string, done: Done): void {
    const id = this._boxId();
    if (id) this.runQuiet(this.fiberApi.cut(fiberId, id), (error) => done(error));
  }

  /** Junta de volta os pedaços cortados nesta caixa (`fiberId` é qualquer um dos dois). */
  uncutFiber(fiberId: string, done: Done): void {
    const id = this._boxId();
    if (id) this.runQuiet(this.fiberApi.uncut(fiberId, id), (error) => done(error));
  }

  // --- Portas de atendimento --------------------------------------------------

  /** Nova porta com o número seguinte; a origem do sinal é opcional. */
  addServicePort(input: { label?: string } & SourceFields): void {
    const id = this._boxId();
    if (!id) return;
    const portNumber = nextNumber(this.servicePorts().map((port) => port.portNumber ?? 0));
    const { label, ...source } = input;
    const body: ServicePortRequest = { portNumber, ...withLabel(label), ...sourceFields(source) };
    this.run(this.servicePortApi.create(id, body), `Porta ${portNumber} criada.`);
  }

  setServicePortSource(port: ServicePortResponse, source: PortSource): void {
    const id = this._boxId();
    if (!id || !port.id) return;
    const body: ServicePortRequest = {
      portNumber: port.portNumber ?? 0,
      ...withLabel(port.label),
      ...sourceFields(source ?? {}),
    };
    this.run(this.servicePortApi.update(id, port.id, body), 'Origem do sinal atualizada.');
  }

  deleteServicePort(portId: string): void {
    const id = this._boxId();
    if (id) this.run(this.servicePortApi.delete(id, portId), 'Porta excluída.');
  }

  private run(request: Observable<unknown>, success: string): void {
    if (this._saving()) return;
    this._saving.set(true);
    request.subscribe({
      next: () => {
        this._saving.set(false);
        this.notifications.success(success);
        this.reload();
      },
      error: (error: unknown) => {
        this._saving.set(false);
        this.notifications.apiError(error);
      },
    });
  }
}

/** `PUT` da porta do splitter substitui a atenuação: reenvia a atual. Sem fibra = desliga. */
function splitterPortBody(port: SplitterPortResponse, choice: FiberChoice | null): SplitterPortUpdateRequest {
  const body: SplitterPortUpdateRequest = {};
  if (port.attenuationDb !== undefined) body.attenuationDb = port.attenuationDb;
  if (choice) {
    body.fiberId = choice.fiberId;
    if (choice.fiberEnd) body.fiberEnd = choice.fiberEnd;
  }
  return body;
}

function withLabel(label: string | undefined): { label?: string } {
  const trimmed = label?.trim();
  return trimmed ? { label: trimmed } : {};
}

interface SourceFields {
  splitterPortId?: string;
  fiberId?: string;
  fiberEnd?: FiberEnd;
}

function sourceFields(source: SourceFields): Pick<ServicePortRequest, 'splitterPortId' | 'fiberId' | 'fiberEnd'> {
  if (source.splitterPortId) return { splitterPortId: source.splitterPortId };
  if (source.fiberId) {
    return source.fiberEnd
      ? { fiberId: source.fiberId, fiberEnd: source.fiberEnd }
      : { fiberId: source.fiberId };
  }
  return {};
}
