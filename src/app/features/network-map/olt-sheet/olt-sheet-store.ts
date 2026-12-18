import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, concatMap, forkJoin, from, map, of, switchMap, tap, toArray } from 'rxjs';
import {
  AttachedCableResponse,
  OltPortRequest,
  OltPortResponse,
  PonModuleResponse,
  PortStatus,
} from '../../../core/api/api-types';
import { PonModuleApi } from '../../../core/api/resources/pon-module-api';
import { CableApi } from '../../../core/api/resources/cable-api';
import { OltApi } from '../../../core/api/resources/olt-api';
import { FiberIndex, indexFibers } from '../../../core/network/box-interior';
import { describeOltSummary, groupPortsBySlot, planPorts } from '../../../core/network/olt-ports';
import { NotificationService } from '../../../core/services/notification';
import { parseApiError } from '../../../core/api/api-error';
import { Done, FiberChoice } from '../box-sheet/box-sheet-store';
import { loadCableFibers } from '../sheet-support';

export type OltSheetState = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Estado da ficha da OLT aberta: portas PON, cabos que saem dela e as fibras desses cabos.
 * Toda escrita recarrega a ficha. Provido pela página do mapa.
 */
@Injectable()
export class OltSheetStore {
  private readonly oltApi = inject(OltApi);
  private readonly cableApi = inject(CableApi);
  private readonly ponModuleApi = inject(PonModuleApi);
  private readonly notifications = inject(NotificationService);

  private readonly _oltId = signal<string | null>(null);
  private readonly _state = signal<OltSheetState>('idle');
  private readonly _ports = signal<readonly OltPortResponse[]>([]);
  private readonly _cables = signal<readonly AttachedCableResponse[]>([]);
  private readonly _fiberIndex = signal<FiberIndex>(new Map());
  private readonly _modules = signal<readonly PonModuleResponse[]>([]);
  private readonly _saving = signal(false);
  private readonly _batchProgress = signal<{ done: number; total: number } | null>(null);

  readonly oltId = this._oltId.asReadonly();
  readonly state = this._state.asReadonly();
  readonly ports = this._ports.asReadonly();
  readonly cables = this._cables.asReadonly();
  readonly fiberIndex = this._fiberIndex.asReadonly();
  /** Catálogo de módulos da porta PON do provedor (RI-66); vazio se não carregou. */
  readonly modules = this._modules.asReadonly();
  readonly saving = this._saving.asReadonly();
  /** Progresso da criação em lote ("Criando porta X de N…"); `null` fora dela. */
  readonly batchProgress = this._batchProgress.asReadonly();

  readonly slots = computed(() => groupPortsBySlot(this._ports()));
  readonly summary = computed(() => describeOltSummary(this._ports(), this._cables().length));

  open(oltId: string): void {
    if (this._oltId() === oltId && this._state() !== 'error') {
      return;
    }
    this._oltId.set(oltId);
    this._ports.set([]);
    this._cables.set([]);
    this._fiberIndex.set(new Map());
    this.reload();
  }

  close(): void {
    this._oltId.set(null);
    this._state.set('idle');
  }

  reload(): void {
    const id = this._oltId();
    if (!id) return;
    this._state.set('loading');
    forkJoin({
      ports: this.oltApi.listPorts(id),
      cables: this.oltApi.listCables(id),
      // O catálogo só enfeita a aba das portas: se falhar, a ficha abre sem ele.
      modules: this.ponModuleApi.list().pipe(catchError(() => of([] as PonModuleResponse[]))),
    })
      .pipe(
        switchMap(({ ports, cables, modules }) =>
          loadCableFibers(this.cableApi, cables).pipe(map((fibers) => ({ ports, cables, modules, fibers }))),
        ),
      )
      .subscribe({
        next: ({ ports, cables, modules, fibers }) => {
          if (this._oltId() !== id) return;
          this._ports.set(ports);
          this._modules.set(modules);
          this._cables.set(cables);
          this._fiberIndex.set(indexFibers(fibers));
          this._state.set('ready');
        },
        error: () => {
          if (this._oltId() === id) this._state.set('error');
        },
      });
  }

  /** Cria `count` portas na placa `slot`, uma de cada vez; para na primeira falha. */
  addPorts(slot: number, count: number): void {
    const id = this._oltId();
    const planned = planPorts(this._ports(), slot, count);
    if (!id || planned.length === 0 || this._saving()) return;
    this._saving.set(true);
    this._batchProgress.set({ done: 0, total: planned.length });
    from(planned)
      .pipe(
        concatMap((body) => this.oltApi.createPort(id, body)),
        tap(() =>
          this._batchProgress.update((progress) =>
            progress ? { ...progress, done: progress.done + 1 } : progress,
          ),
        ),
        toArray(),
      )
      .subscribe({
        next: (created) => {
          this._saving.set(false);
          this._batchProgress.set(null);
          this.notifications.success(
            created.length === 1 ? 'Porta PON criada.' : `${created.length} portas PON criadas.`,
          );
          this.reload();
        },
        error: (error: unknown) => {
          this._saving.set(false);
          this._batchProgress.set(null);
          this.notifications.apiError(error);
          this.reload();
        },
      });
  }

  /** Liga (ou desliga, com `null`) uma fibra na porta, mantendo placa e número. */
  linkPort(port: OltPortResponse, choice: FiberChoice | null): void {
    const body = this.positionOf(port);
    if (choice) {
      body.fiberId = choice.fiberId;
      if (choice.fiberEnd) body.fiberEnd = choice.fiberEnd;
    }
    this.update(port, body, choice ? 'Fibra ligada à porta PON.' : 'Fibra desligada da porta PON.');
  }

  /**
   * Liga (ou desliga, com `null`) sem aviso próprio: quem chama (o quadro de ligações) mostra o
   * resultado com "Desfazer". `done` recebe o texto do erro, ou `null` quando gravou.
   */
  setPortFiber(port: OltPortResponse, choice: FiberChoice | null, done: Done): void {
    const id = this._oltId();
    if (!id || !port.id) return;
    if (this._saving()) {
      done('Aguarde a gravação anterior.');
      return;
    }
    const body = this.positionOf(port);
    if (choice) {
      body.fiberId = choice.fiberId;
      if (choice.fiberEnd) body.fiberEnd = choice.fiberEnd;
    }
    this._saving.set(true);
    this.oltApi.updatePort(id, port.id, body).subscribe({
      next: () => {
        this._saving.set(false);
        done(null);
        this.reload();
      },
      error: (error: unknown) => {
        this._saving.set(false);
        done(parseApiError(error).message);
      },
    });
  }

  /** Situação manual (livre, reservada, com defeito) de uma porta sem fibra. */
  setPortStatus(port: OltPortResponse, status: Exclude<PortStatus, 'OCCUPIED'>): void {
    this.update(port, { ...this.positionOf(port), status }, 'Situação da porta atualizada.');
  }

  /** Módulo (SFP) de uma porta; `null` tira. A fibra e a situação não mudam (RI-66). */
  setPortModule(port: OltPortResponse, moduleId: string | null): void {
    const id = this._oltId();
    if (!id || !port.id) return;
    // Sem `ponModuleId` no corpo, o backend tira o módulo.
    const body = moduleId ? { ponModuleId: moduleId } : {};
    this.run(this.oltApi.setPortModule(id, port.id, body), 'Módulo da porta gravado.');
  }

  /** O mesmo módulo nas portas da placa `slot` ou, com `null`, em todas as portas da OLT. */
  setModuleInBulk(moduleId: string, slot: number | null): void {
    const id = this._oltId();
    if (!id) return;
    const body = slot === null ? { ponModuleId: moduleId } : { ponModuleId: moduleId, slotNumber: slot };
    const success = slot === null ? 'Módulo gravado em todas as portas.' : `Módulo gravado nas portas da placa ${slot}.`;
    this.run(this.oltApi.setModuleInBulk(id, body), success);
  }

  deletePort(port: OltPortResponse): void {
    const id = this._oltId();
    if (!id || !port.id || this._saving()) return;
    this.run(this.oltApi.deletePort(id, port.id), 'Porta PON excluída.');
  }

  private positionOf(port: OltPortResponse): OltPortRequest {
    return { slotNumber: port.slotNumber ?? 0, portNumber: port.portNumber ?? 0 };
  }

  private update(port: OltPortResponse, body: OltPortRequest, success: string): void {
    const id = this._oltId();
    if (!id || !port.id) return;
    this.run(this.oltApi.updatePort(id, port.id, body), success);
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
