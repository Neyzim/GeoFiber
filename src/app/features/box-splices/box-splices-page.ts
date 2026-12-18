import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { CustomerResponse, SpliceResponse, SplitterPortResponse, TrayResponse } from '../../core/api/api-types';
import { formatAttenuation, isEndFree, outputNumber } from '../../core/network/box-interior';
import { fiberRoleAt, splitterShort } from '../../core/network/fiber-destinations';
import { groupDefinition, statusDefinition } from '../../core/network/network-catalog';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { NetworkMapState } from '../../core/network/network-map-state';
import { PortCell, WaitingCustomer, ctoPortGroups, waitingCustomers } from '../../core/network/port-board';
import {
  BoardRow,
  ColumnSource,
  columnKeys,
  columnOptions,
  columnRows,
  initialSources,
  sourceKey,
} from '../../core/network/splice-columns';
import { newTray, spliceSides, trayForNewSplice, traySizes } from '../../core/network/splice-plan';
import { MapReturnService } from '../../core/services/map-return';
import { DragTracker } from '../../shared/common/drag-tracker';
import { SheetTab, SheetTabsComponent } from '../../shared/common/sheet-tabs';
import { SplitterDialogComponent, SplitterDialogResult } from '../../shared/network/splitter-dialog';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/ui/confirm-dialog';
import { BoxSheetStore } from '../network-map/box-sheet/box-sheet-store';
import { BoardHelpComponent } from './board-help';
import { BoardPanelComponent, PanelView } from './board-panel';
import { PortBoardComponent } from './port-board';
import { SpliceBoardComponent } from './splice-board';
import { ToastMessage, UndoToastComponent } from './undo-toast';
import { WaitingListComponent } from './waiting-list';

type Tab = 'fusoes' | 'portas';

const SHAKE_MS = 400;
const TABS: readonly SheetTab[] = [
  { id: 'fusoes', label: 'Fusões' },
  { id: 'portas', label: 'Portas' },
];

/**
 * Fusões e portas da caixa (`/caixas/:boxId/fusoes`, RI-52): duas colunas de fibras com arrastar e
 * soltar para emendar e, na CTO, as portas com os clientes aguardando instalação. Toda mudança
 * mostra um aviso com "Desfazer", que faz a operação inversa no backend.
 */
@Component({
  selector: 'app-box-splices-page',
  imports: [
    BoardHelpComponent,
    BoardPanelComponent,
    MatButtonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTooltipModule,
    PortBoardComponent,
    SheetTabsComponent,
    SpliceBoardComponent,
    UndoToastComponent,
    WaitingListComponent,
  ],
  templateUrl: './box-splices-page.html',
  styleUrl: './box-splices-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [BoxSheetStore],
})
export class BoxSplicesPage {
  protected readonly store = inject(BoxSheetStore);
  private readonly repository = inject(NetworkMapRepository);
  private readonly mapState = inject(NetworkMapState);
  private readonly mapReturn = inject(MapReturnService);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly canEdit = this.mapState.canEdit;
  protected readonly tabs = TABS;

  private readonly boxId = toSignal(this.route.paramMap.pipe(map((params) => params.get('boxId') ?? '')), {
    initialValue: '',
  });
  private readonly abaParam = toSignal(this.route.queryParamMap.pipe(map((params) => params.get('aba'))), {
    initialValue: null,
  });

  protected readonly box = computed(() => this.store.overview()?.box ?? null);
  protected readonly isCto = computed(() => this.box()?.type === 'CTO');
  protected readonly group = computed(() => {
    const type = this.box()?.type;
    return type ? groupDefinition(type) : null;
  });
  protected readonly status = computed(() => {
    const status = this.box()?.usageStatus;
    return status ? statusDefinition(status) : null;
  });

  private readonly chosenTab = signal<Tab | null>(null);
  protected readonly tab = computed<Tab>(() => {
    if (!this.isCto()) return 'fusoes';
    const tab = this.chosenTab() ?? this.abaParam();
    return tab === 'fusoes' ? 'fusoes' : 'portas';
  });

  // --- Fusões --------------------------------------------------------------------

  protected readonly options = computed(() => {
    const overview = this.store.overview();
    return overview ? columnOptions(overview, this.store.fiberIndex()) : [];
  });
  protected readonly left = signal<ColumnSource | null>(null);
  protected readonly right = signal<ColumnSource | null>(null);
  private readonly visible = computed(() => {
    const overview = this.store.overview();
    if (!overview) return new Set<string>();
    const index = this.store.fiberIndex();
    return new Set(
      [this.left(), this.right()].flatMap((source) => (source ? columnKeys(overview, index, source) : [])),
    );
  });
  protected readonly leftRows = computed(() => this.rowsOf(this.left()));
  protected readonly rightRows = computed(() => this.rowsOf(this.right()));

  protected readonly armed = signal<{ row: BoardRow; side: 'left' | 'right' } | null>(null);
  protected readonly selectedSpliceId = signal<string | null>(null);
  /** Ligação entre splitters escolhida (a saída de cima e a entrada de baixo). */
  private readonly selectedFeed = signal<{ splitterId: string; outputPortId: string; inputPortId: string } | null>(
    null,
  );
  protected readonly shakeKey = signal<string | null>(null);
  protected readonly freshSpliceId = signal<string | null>(null);
  protected readonly pendingKeys = signal<readonly [string, string] | null>(null);

  protected readonly spliceProgress = computed(() => {
    const rows = new Map([...this.leftRows(), ...this.rightRows()].map((row) => [row.key, row]));
    const linked = [...rows.values()].filter((row) => row.state === 'linked').length;
    return { done: linked, total: rows.size };
  });
  protected readonly trayRows = computed(() =>
    this.store.trays().map((tray) => ({ tray, used: this.usedOf(tray), sizes: traySizes(tray.capacity ?? 12) })),
  );
  /** A próxima bandeja do "+ Bandeja" (ou `full`, quando a caixa não comporta mais). */
  protected readonly nextTray = computed(() => newTray(this.store.trays(), this.box()?.trayCapacity));
  protected readonly hasCables = computed(() => (this.store.overview()?.cables ?? []).length > 0);

  // --- Portas ----------------------------------------------------------------------

  private readonly portBoard = viewChild(PortBoardComponent);
  protected readonly portGroups = computed(() => {
    const overview = this.store.overview();
    return overview && this.isCto() ? ctoPortGroups(overview, this.store.fiberIndex()) : [];
  });
  protected readonly waiting = computed(() =>
    this.isCto() ? waitingCustomers(this.repository.customers(), this.repository.boxes(), this.boxId()) : [],
  );
  protected readonly portProgress = computed(() => {
    const ports = this.portGroups().flatMap((group) => group.ports);
    return { done: ports.filter((port) => port.state === 'occupied').length, total: ports.length };
  });
  protected readonly armedCustomer = signal<WaitingCustomer | null>(null);
  protected readonly selectedPortId = signal<string | null>(null);
  protected readonly shakePortId = signal<string | null>(null);
  protected readonly freshPortId = signal<string | null>(null);
  protected readonly hoverPortId = signal<string | null>(null);
  /** Cliente sendo arrastado: o fantasma segue o ponteiro. */
  protected readonly ghost = signal<{ item: WaitingCustomer; x: number; y: number } | null>(null);
  private readonly customerDrag = new DragTracker<WaitingCustomer>();

  // --- Painel e aviso ----------------------------------------------------------------

  /** Painel com o que está escolhido; sem nada, não aparece (a dica fica no "?"). */
  protected readonly panel = computed<PanelView | null>(() => {
    if (this.tab() === 'portas') {
      const port = this.portGroups().flatMap((group) => group.ports).find((item) => item.id === this.selectedPortId());
      if (port) return { kind: 'port', cell: port };
      const armed = this.armedCustomer();
      if (armed) {
        return { kind: 'armed', title: `${armed.customer.name ?? 'Cliente'} escolhido`, text: 'Toque numa porta livre.' };
      }
      return null;
    }
    const splice = this.store.splices().find((item) => item.id === this.selectedSpliceId());
    if (splice) return this.spliceView(splice);
    const feed = this.selectedFeed();
    if (feed) return this.feedView(feed);
    const armed = this.armed();
    if (armed) {
      return {
        kind: 'armed',
        title: `${this.rowName(armed.row)} do ${this.sourceName(armed.side)} escolhida`,
        text: 'Toque na fibra da outra coluna, ou arraste até ela.',
        ...this.cutAction(armed.row),
      };
    }
    return null;
  });

  protected readonly toast = signal<ToastMessage | null>(null);
  private undoAction: (() => void) | null = null;
  private toastId = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    effect(() => {
      const id = this.boxId();
      untracked(() => {
        if (id) this.store.open(id);
      });
    });
    // Abre por link direto: os clientes e as caixas vêm do mapa.
    effect(() => {
      if (this.isCto() && untracked(() => this.repository.boxes().length === 0)) {
        untracked(() => this.repository.load());
      }
    });
    // Colunas iniciais, colunas que deixaram de existir e outra caixa aberta (a página é reaproveitada).
    let columnsBox: string | null = null;
    effect(() => {
      const boxId = this.boxId();
      const overview = this.store.overview();
      if (!overview) return;
      const keys = new Set(this.options().map((option) => option.key));
      untracked(() => {
        const [left, right] = initialSources(overview, this.store.fiberIndex());
        const otherBox = columnsBox !== boxId;
        columnsBox = boxId;
        if (otherBox) {
          this.clearSelection();
          this.chosenTab.set(null);
        }
        if (otherBox || !this.left() || !keys.has(sourceKey(this.left()!))) this.left.set(left);
        if (otherBox || !this.right() || !keys.has(sourceKey(this.right()!))) this.right.set(right);
      });
    });
    this.destroyRef.onDestroy(() => {
      this.timers.forEach(clearTimeout);
      this.stopCustomerDrag();
    });
  }

  protected setTab(id: string): void {
    const tab: Tab = id === 'fusoes' ? 'fusoes' : 'portas';
    this.chosenTab.set(tab);
    this.clearSelection();
    void this.router.navigate([], { relativeTo: this.route, queryParams: { aba: tab }, replaceUrl: true });
  }

  // --- Fusões: toque e arrasto ------------------------------------------------------

  protected onRowTap(row: BoardRow): void {
    const side = this.sideOf(row);
    if (row.state === 'linked') {
      this.armed.set(null);
      if (row.spliceId) this.selectedSpliceId.set(row.spliceId);
      else if (row.endpoint.kind === 'splitter-port' && row.linkedKey?.startsWith('s:')) this.openFeed(row);
      else this.notify(`${this.rowName(row)} está ligada ${row.awayText?.replace('→ ', 'ao ') ?? 'a um splitter'}.`, 'ok');
      return;
    }
    if (row.state === 'busy') {
      this.notify(`${this.rowName(row)}: ${row.reason ?? 'em uso'}.`, 'error');
      return;
    }
    this.selectedSpliceId.set(null);
    const armed = this.armed();
    if (armed && armed.row.key === row.key) {
      this.armed.set(null);
    } else if (armed && armed.side !== side) {
      this.armed.set(null);
      this.connect(armed.row, row);
    } else if (this.canEdit()) {
      this.armed.set({ row, side });
    }
  }

  protected onDrop(drop: { from: BoardRow; to: BoardRow }): void {
    this.armed.set(null);
    this.connect(drop.from, drop.to);
  }

  protected cancelArmed(): void {
    this.armed.set(null);
    this.armedCustomer.set(null);
  }

  // --- Sangria: cortar a fibra que passa e desfazer o corte ------------------------

  /** "Cortar aqui" na fibra livre que passa direto; "Desfazer corte" no pedaço com o outro também livre. */
  private cutAction(row: BoardRow): { cut?: 'cut' | 'uncut' } {
    if (!this.canEdit() || row.endpoint.kind !== 'fiber') return {};
    if (row.passThrough) return { cut: 'cut' };
    if (row.cut && this.cutSiblingFree(row)) return { cut: 'uncut' };
    return {};
  }

  /** O outro pedaço da fibra cortada nesta caixa está com a ponta do corte livre. */
  private cutSiblingFree(row: BoardRow): boolean {
    if (row.endpoint.kind !== 'fiber') return false;
    const index = this.store.fiberIndex();
    const info = index.get(row.endpoint.fiberId);
    const boxId = this.boxId();
    if (!info || !boxId) return false;
    const arrives = row.cut === 'arrives';
    for (const other of index.values()) {
      if (other.id === info.id || other.cableId !== info.cableId || other.absoluteNumber !== info.absoluteNumber) continue;
      if (arrives ? other.startBoxId === boxId : other.endBoxId === boxId) return isEndFree(other, arrives ? 'A' : 'B');
    }
    return false;
  }

  protected cutArmedFiber(): void {
    const row = this.armed()?.row;
    if (!row || row.endpoint.kind !== 'fiber') return;
    const fiberId = row.endpoint.fiberId;
    const name = this.rowName(row);
    this.armed.set(null);
    this.store.cutFiber(fiberId, (error) => {
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.notify(`Fibra ${name} cortada aqui. As duas partes podem ser emendadas.`, 'ok', () =>
        this.store.uncutFiber(fiberId, (undoError) => this.afterUndo(undoError, 'Corte desfeito.')),
      );
    });
  }

  protected uncutArmedFiber(): void {
    const row = this.armed()?.row;
    if (!row || row.endpoint.kind !== 'fiber') return;
    this.armed.set(null);
    this.store.uncutFiber(row.endpoint.fiberId, (error) => this.notify(error ?? 'Corte desfeito.', error ? 'error' : 'ok'));
  }

  private connect(from: BoardRow, to: BoardRow): void {
    if (!this.canEdit()) return;
    for (const row of [to, from]) {
      if (row.state !== 'free') {
        this.shake(row.key);
        const why = row.state === 'linked' ? 'já está emendada' : (row.reason ?? 'está em uso');
        this.notify(`${this.rowName(row)} ${why}.`, 'error');
        return;
      }
    }
    if (from.endpoint.kind === 'fiber' && to.endpoint.kind === 'fiber') {
      this.spliceFibers(from, to);
    } else if (from.endpoint.kind === 'fiber' || to.endpoint.kind === 'fiber') {
      const [fiber, port] = from.endpoint.kind === 'fiber' ? [from, to] : [to, from];
      this.linkSplitter(fiber, port);
    } else {
      this.feedSplitters(from, to);
    }
  }

  // --- Splitter ligado em splitter (derivação) -------------------------------------

  /** Saída sobre entrada (em qualquer ordem) liga os dois splitters; outras portas, aviso. */
  private feedSplitters(from: BoardRow, to: BoardRow): void {
    const ends = this.feedEnds(from, to);
    if (!ends) {
      this.shake(to.key);
      this.notify('Ligue a saída de um splitter à entrada de outro.', 'error');
      return;
    }
    const { output, input } = ends;
    this.pendingKeys.set([from.key, to.key]);
    this.store.feedSplitter(output.splitterId, output.portId, input.portId, (error) => {
      this.pendingKeys.set(null);
      if (error) {
        this.notify(error, 'error');
        return;
      }
      const upper = this.feedName(output.splitterId);
      this.notify(`Saída ${this.outputOf(output)} do ${upper} ligada à entrada do ${this.feedName(input.splitterId)}.`, 'ok', () =>
        this.store.unfeedSplitter(output.splitterId, output.portId, (undoError) =>
          this.afterUndo(undoError, 'Ligação desfeita.'),
        ),
      );
    });
  }

  /** A saída e a entrada entre as duas portas de splitter; `null` se não forem uma de cada. */
  private feedEnds(a: BoardRow, b: BoardRow) {
    if (a.endpoint.kind !== 'splitter-port' || b.endpoint.kind !== 'splitter-port') return null;
    const direction = (row: { splitterId: string; portId: string }) =>
      this.splitterPort(row.splitterId, row.portId)?.direction;
    const [x, y] = [a.endpoint, b.endpoint];
    if (direction(x) === 'OUTPUT' && direction(y) === 'INPUT') return { output: x, input: y };
    if (direction(x) === 'INPUT' && direction(y) === 'OUTPUT') return { output: y, input: x };
    return null;
  }

  /** Toque numa porta ligada a outro splitter: abre a ligação, vista pela saída de cima. */
  private openFeed(row: BoardRow): void {
    if (row.endpoint.kind !== 'splitter-port') return;
    const port = this.splitterPort(row.endpoint.splitterId, row.endpoint.portId);
    const other = row.linkedKey?.slice(2) ?? '';
    const otherSplitter = this.store.splitters().find((item) => (item.ports ?? []).some((p) => p.id === other));
    if (!port || !otherSplitter) return;
    this.armed.set(null);
    this.selectedFeed.set(
      port.direction === 'OUTPUT'
        ? { splitterId: row.endpoint.splitterId, outputPortId: row.endpoint.portId, inputPortId: other }
        : { splitterId: otherSplitter.id ?? '', outputPortId: other, inputPortId: row.endpoint.portId },
    );
  }

  private feedView(feed: { splitterId: string; outputPortId: string; inputPortId: string }): PanelView {
    const input = this.store.splitters().find((item) => (item.ports ?? []).some((p) => p.id === feed.inputPortId));
    return {
      kind: 'feed',
      from: `Saída ${this.outputOf({ splitterId: feed.splitterId, portId: feed.outputPortId })} do ${this.feedName(feed.splitterId)}`,
      to: this.feedName(input?.id ?? ''),
      splitterId: feed.splitterId,
      outputPortId: feed.outputPortId,
    };
  }

  protected undoSelectedFeed(): void {
    const feed = this.selectedFeed();
    if (!feed || !this.canEdit()) return;
    this.selectedFeed.set(null);
    this.store.unfeedSplitter(feed.splitterId, feed.outputPortId, (error) => {
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.notify('Ligação desfeita.', 'ok', () =>
        this.store.feedSplitter(feed.splitterId, feed.outputPortId, feed.inputPortId, (undoError) =>
          this.afterUndo(undoError, 'Ligação refeita.'),
        ),
      );
    });
  }

  /** "Splitter 1:2". */
  private feedName(splitterId: string): string {
    const splitter = this.store.splitters().find((item) => item.id === splitterId);
    return splitter ? splitterShort(splitter) : 'splitter';
  }

  private outputOf(end: { splitterId: string; portId: string }): number {
    const port = this.splitterPort(end.splitterId, end.portId);
    return port ? outputNumber(port) : 0;
  }

  private spliceFibers(from: BoardRow, to: BoardRow): void {
    if (from.endpoint.kind !== 'fiber' || to.endpoint.kind !== 'fiber') return;
    const sides = spliceSides(
      { fiberId: from.endpoint.fiberId, role: this.roleOf(from.endpoint.fiberId) },
      { fiberId: to.endpoint.fiberId, role: this.roleOf(to.endpoint.fiberId) },
    );
    const choice = trayForNewSplice(this.store.trays(), this.store.splices(), this.box()?.trayCapacity);
    this.pendingKeys.set([from.key, to.key]);
    this.store.spliceFibersQuiet(choice, sides, (error, splice) => {
      this.pendingKeys.set(null);
      if (error || !splice) {
        this.notify(error ?? 'Não foi possível registrar a emenda.', 'error');
        return;
      }
      this.flash(this.freshSpliceId, splice.id ?? null, 700);
      this.notify(`Emenda ${this.rowName(from)} → ${this.rowName(to)} registrada.`, 'ok', () =>
        this.store.removeSplice(splice, (undoError) => this.afterUndo(undoError, 'Emenda desfeita.')),
      );
    });
  }

  private linkSplitter(fiber: BoardRow, portRow: BoardRow): void {
    if (fiber.endpoint.kind !== 'fiber' || portRow.endpoint.kind !== 'splitter-port') return;
    const { splitterId, portId } = portRow.endpoint;
    const port = this.splitterPort(splitterId, portId);
    if (!port) return;
    const choice = { fiberId: fiber.endpoint.fiberId, fiberEnd: fiber.endpoint.end };
    this.pendingKeys.set([fiber.key, portRow.key]);
    this.store.setSplitterPortFiber(splitterId, port, choice, (error) => {
      this.pendingKeys.set(null);
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.notify(`${this.rowName(fiber)} ligada ao splitter (${portRow.label.toLowerCase()}).`, 'ok', () =>
        this.store.setSplitterPortFiber(splitterId, port, null, (undoError) =>
          this.afterUndo(undoError, 'Ligação desfeita.'),
        ),
      );
    });
  }

  protected undoSelectedSplice(): void {
    const splice = this.store.splices().find((item) => item.id === this.selectedSpliceId());
    if (!splice) return;
    this.store.removeSplice(splice, (error) => {
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.selectedSpliceId.set(null);
      this.notify('Fusão desfeita.', 'ok', () =>
        this.store.restoreSplice(splice, (undoError, restored) => {
          this.afterUndo(undoError, 'Fusão refeita.');
          if (!undoError && restored?.id) this.flash(this.freshSpliceId, restored.id, 700);
        }),
      );
    });
  }

  protected traceSelectedSplice(): void {
    const id = this.selectedSpliceId();
    if (id) void this.router.navigate(['/'], { queryParams: { trace: `SPLICE:${id}` } });
  }

  // --- Portas ---------------------------------------------------------------------------

  protected onPortTap(port: PortCell): void {
    const armed = this.armedCustomer();
    if (armed && port.state === 'free') {
      this.armedCustomer.set(null);
      this.assign(armed.customer, port);
      return;
    }
    if (armed) {
      this.refuse(port);
      return;
    }
    this.selectedPortId.set(port.id);
  }

  protected onWaitingTap(item: WaitingCustomer): void {
    if (!this.canEdit()) return;
    this.selectedPortId.set(null);
    this.armedCustomer.set(this.armedCustomer()?.customer.id === item.customer.id ? null : item);
  }

  protected onPick(pick: { item: WaitingCustomer; event: PointerEvent }): void {
    this.customerDrag.start(pick.item, pick.event.clientX, pick.event.clientY);
    document.addEventListener('pointermove', this.onCustomerMove);
    document.addEventListener('pointerup', this.onCustomerUp);
    document.addEventListener('pointercancel', this.onCustomerCancel);
  }

  private readonly onCustomerMove = (event: PointerEvent): void => {
    const item = this.customerDrag.active;
    if (!item) return;
    this.customerDrag.move(event.clientX, event.clientY);
    if (!this.customerDrag.dragging) return;
    this.ghost.set({ item, x: event.clientX, y: event.clientY });
    this.hoverPortId.set(this.portBoard()?.portAt(event.clientX, event.clientY)?.id ?? null);
  };

  private readonly onCustomerUp = (event: PointerEvent): void => {
    const result = this.customerDrag.end();
    this.stopCustomerDrag();
    if (!result || result.kind === 'tap') return; // o toque vira `tapItem` pelo click
    const port = this.portBoard()?.portAt(event.clientX, event.clientY);
    if (!port) return;
    if (port.state === 'free') this.assign(result.payload.customer, port);
    else this.refuse(port);
  };

  private readonly onCustomerCancel = (): void => {
    this.customerDrag.cancel();
    this.stopCustomerDrag();
  };

  private stopCustomerDrag(): void {
    this.ghost.set(null);
    this.hoverPortId.set(null);
    document.removeEventListener('pointermove', this.onCustomerMove);
    document.removeEventListener('pointerup', this.onCustomerUp);
    document.removeEventListener('pointercancel', this.onCustomerCancel);
  }

  private assign(customer: CustomerResponse, port: PortCell): void {
    if (!this.canEdit()) return;
    this.store.assignCustomer(customer, port.id, (error, saved) => {
      if (error) {
        this.shake(port.id, true);
        this.notify(error, 'error');
        return;
      }
      const linked = saved ?? { ...customer, servicePortId: port.id };
      this.flash(this.freshPortId, port.id, 700);
      this.notify(`${customer.name ?? 'O cliente'} agora está na P${port.number}.`, 'ok', () =>
        this.store.assignCustomer(linked, null, (undoError) => this.afterUndo(undoError, 'Ligação desfeita.')),
      );
    });
  }

  protected releaseSelectedPort(): void {
    const port = this.portGroups().flatMap((group) => group.ports).find((item) => item.id === this.selectedPortId());
    const customer = port?.customer;
    if (!port || !customer) return;
    this.store.assignCustomer(customer, null, (error, saved) => {
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.selectedPortId.set(null);
      const released = saved ?? { ...customer, servicePortId: undefined };
      this.notify(`P${port.number} liberada.`, 'ok', () =>
        this.store.assignCustomer(released, port.id, (undoError) => this.afterUndo(undoError, 'Porta religada.')),
      );
    });
  }

  protected openSelectedCustomer(): void {
    const port = this.portGroups().flatMap((group) => group.ports).find((item) => item.id === this.selectedPortId());
    if (!port?.customer?.id) return;
    this.mapReturn.request({ type: 'element', key: `customer:${port.customer.id}` }, true);
    void this.router.navigate(['/']);
  }

  protected addSplitter(): void {
    if (!this.canEdit()) return;
    this.dialog
      .open<SplitterDialogComponent, void, SplitterDialogResult>(SplitterDialogComponent, {
        width: '400px',
        maxWidth: '92vw',
      })
      .afterClosed()
      .subscribe((result) => {
        if (result?.ratio) this.store.addSplitter(result.ratio, result.balanced, result.connectorized, result.outputShares);
      });
  }

  private refuse(port: PortCell): void {
    this.shake(port.id, true);
    const why = port.state === 'occupied' ? 'já está ocupada' : `não recebe cliente: ${(port.reason ?? '').toLowerCase()}`;
    this.notify(`A P${port.number} ${why}.`, 'error');
  }

  // --- Comum ---------------------------------------------------------------------------

  protected clearSelection(): void {
    this.armed.set(null);
    this.armedCustomer.set(null);
    this.selectedSpliceId.set(null);
    this.selectedPortId.set(null);
    this.selectedFeed.set(null);
  }

  protected onUndo(): void {
    const action = this.undoAction;
    this.undoAction = null;
    this.toast.set(null);
    action?.();
  }

  protected onToastExpired(): void {
    this.toast.set(null);
    this.undoAction = null;
  }

  /** Desfazer que falhou (algo mudou fora desta tela): mostra o erro e recarrega. */
  private afterUndo(error: string | null, success: string): void {
    if (error) {
      this.notify(error, 'error');
      this.store.reload();
      return;
    }
    this.notify(success, 'ok');
  }

  private notify(text: string, kind: 'ok' | 'error', undo?: () => void): void {
    this.undoAction = this.canEdit() ? (undo ?? null) : null;
    this.toast.set({ id: ++this.toastId, text, kind, canUndo: !!this.undoAction });
  }

  private shake(key: string, port = false): void {
    this.flash(port ? this.shakePortId : this.shakeKey, key, SHAKE_MS);
  }

  private flash(target: ReturnType<typeof signal<string | null>>, value: string | null, ms: number): void {
    target.set(value);
    const timer = setTimeout(() => {
      if (target() === value) target.set(null);
    }, ms);
    this.timers.push(timer);
  }

  protected addTray(): void {
    const choice = this.nextTray();
    if (choice.kind === 'create') this.store.addTray({ trayNumber: choice.trayNumber, capacity: choice.capacity });
  }

  protected resizeTray(tray: TrayResponse, value: string): void {
    const capacity = Number(value);
    if (!tray.id || !capacity || capacity === tray.capacity) return;
    this.store.updateTray(tray.id, { trayNumber: tray.trayNumber ?? 0, capacity });
  }

  protected deleteTray(tray: TrayResponse): void {
    if (!tray.id) return;
    const id = tray.id;
    this.confirm(`a bandeja ${tray.trayNumber}`, () => this.store.deleteTray(id));
  }

  protected retry(): void {
    this.store.reload();
  }

  /** Volta ao mapa com a caixa selecionada; centraliza se ela não estava selecionada. */
  protected back(): void {
    const key = `box:${this.boxId()}`;
    const selection = this.mapState.selection();
    const wasSelected = selection?.type === 'element' && selection.key === key;
    this.mapReturn.request({ type: 'element', key }, !wasSelected);
    void this.router.navigate(['/']);
  }

  // --- Internos ----------------------------------------------------------------------------

  private rowsOf(source: ColumnSource | null): BoardRow[] {
    const overview = this.store.overview();
    return overview && source ? columnRows(overview, this.store.fiberIndex(), source, this.visible()) : [];
  }

  private sideOf(row: BoardRow): 'left' | 'right' {
    return this.leftRows().some((item) => item.key === row.key) ? 'left' : 'right';
  }

  private sourceName(side: 'left' | 'right'): string {
    const source = side === 'left' ? this.left() : this.right();
    const option = source ? this.options().find((item) => item.key === sourceKey(source)) : undefined;
    return option?.label.split(' · ')[0] ?? '';
  }

  /** "Verde 1", "Saída 2", "Entrada". */
  /** "Verde 3"; pedaço cortado aqui: "Verde 3 · chega". */
  private rowName(row: BoardRow): string {
    if (row.endpoint.kind !== 'fiber' || !row.number) return row.label;
    const [name, ...rest] = row.label.split(' · ');
    return [`${name} ${Number(row.number)}`, ...rest].join(' · ');
  }

  /** Papel da fibra nesta caixa: o do cabo, ou chega/sai no pedaço cortado aqui. */
  private roleOf(fiberId: string) {
    const info = this.store.fiberIndex().get(fiberId);
    const cableRole = this.store.cables().find((cable) => cable.cableId === info?.cableId)?.attachmentRole;
    return info ? fiberRoleAt(info, this.boxId() ?? '', cableRole) : cableRole;
  }

  private splitterPort(splitterId: string, portId: string): SplitterPortResponse | undefined {
    return this.store
      .splitters()
      .find((item) => item.id === splitterId)
      ?.ports?.find((port) => port.id === portId);
  }

  private spliceView(splice: SpliceResponse): PanelView {
    const index = this.store.fiberIndex();
    const name = (fiberId: string | undefined) => {
      const info = index.get(fiberId ?? '');
      if (!info) return 'Fibra de outro cabo';
      const row = [...this.leftRows(), ...this.rightRows()].find((item) => item.key === `f:${info.id}`);
      return `${info.cableName} ${row ? this.rowName(row) : info.numberInTube}`;
    };
    const place =
      splice.positionNumber !== undefined
        ? `Bandeja ${splice.trayNumber}, posição ${splice.positionNumber}`
        : `Bandeja ${splice.trayNumber}`;
    return {
      kind: 'splice',
      spliceId: splice.id ?? '',
      from: name(splice.inputFiberId),
      to: name(splice.outputFiberId),
      loss: formatAttenuation(splice.attenuationDb) ?? 'Perda não informada',
      place,
    };
  }

  private usedOf(tray: TrayResponse): number {
    return tray.usedPositions ?? this.store.splices().filter((splice) => splice.trayNumber === tray.trayNumber).length;
  }

  private confirm(what: string, action: () => void): void {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
        data: {
          title: 'Confirmar exclusão',
          message: `Excluir ${what}? A ação não pode ser desfeita.`,
          confirmLabel: 'Excluir',
          danger: true,
        },
        width: '440px',
        maxWidth: '92vw',
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed === true) action();
      });
  }
}
