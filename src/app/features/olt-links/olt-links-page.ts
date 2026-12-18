import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs';
import { OltPortResponse } from '../../core/api/api-types';
import { groupDefinition, statusDefinition } from '../../core/network/network-catalog';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { NetworkMapState } from '../../core/network/network-map-state';
import { initialOltSources, oltLinkOptions, oltLinkRows } from '../../core/network/olt-link-columns';
import { BoardRow, ColumnSource, sourceKey } from '../../core/network/splice-columns';
import { MapReturnService } from '../../core/services/map-return';
import { SpliceBoardComponent } from '../box-splices/splice-board';
import { ToastMessage, UndoToastComponent } from '../box-splices/undo-toast';
import { FiberChoice } from '../network-map/box-sheet/box-sheet-store';
import { OltSheetStore } from '../network-map/olt-sheet/olt-sheet-store';

type Side = 'left' | 'right';

const SHAKE_MS = 400;

/**
 * Ligações da OLT (`/olts/:oltId/ligacoes`, RI-59): as portas PON de uma placa e as fibras dos
 * cabos da OLT no mesmo quadro da tela de fusões. Arrastar (ou tocar numa e na outra) liga a fibra
 * à porta; toda mudança mostra o aviso com "Desfazer".
 */
@Component({
  selector: 'app-olt-links-page',
  imports: [MatButtonModule, MatIconModule, MatProgressBarModule, MatTooltipModule, SpliceBoardComponent, UndoToastComponent],
  templateUrl: './olt-links-page.html',
  styleUrl: '../box-splices/box-splices-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [OltSheetStore],
})
export class OltLinksPage {
  protected readonly store = inject(OltSheetStore);
  private readonly repository = inject(NetworkMapRepository);
  private readonly mapState = inject(NetworkMapState);
  private readonly mapReturn = inject(MapReturnService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly canEdit = this.mapState.canEdit;
  protected readonly group = groupDefinition('olt');

  private readonly oltId = toSignal(this.route.paramMap.pipe(map((params) => params.get('oltId') ?? '')), {
    initialValue: '',
  });

  protected readonly olt = computed(() => {
    this.repository.olts();
    return this.repository.findOlt(this.oltId()) ?? null;
  });
  protected readonly status = computed(() => {
    const status = this.olt()?.usageStatus;
    return status ? statusDefinition(status) : null;
  });

  protected readonly options = computed(() =>
    oltLinkOptions(this.store.ports(), this.store.cables(), this.store.fiberIndex()),
  );
  protected readonly hasPorts = computed(() => this.store.ports().length > 0);
  protected readonly hasFibers = computed(() => this.options().some((option) => option.source.kind === 'cable'));
  protected readonly left = signal<ColumnSource | null>(null);
  protected readonly right = signal<ColumnSource | null>(null);
  private readonly visible = computed(
    () =>
      new Set(
        [this.left(), this.right()].flatMap((source) =>
          source ? this.rows(source, new Set()).map((row) => row.key) : [],
        ),
      ),
  );
  protected readonly leftRows = computed(() => this.rowsOf(this.left()));
  protected readonly rightRows = computed(() => this.rowsOf(this.right()));

  protected readonly progress = computed(() => {
    const ports = this.store.ports();
    return { done: ports.filter((port) => !!port.fiberId).length, total: ports.length };
  });

  protected readonly armed = signal<{ row: BoardRow; side: Side } | null>(null);
  protected readonly selected = signal<BoardRow | null>(null);
  protected readonly shakeKey = signal<string | null>(null);
  protected readonly pendingKeys = signal<readonly [string, string] | null>(null);

  /** Texto do painel da ligação escolhida: "PON 1 → AL-01, Verde 1". */
  protected readonly selectedText = computed(() => {
    const row = this.selected();
    if (!row) return null;
    const port = this.portOf(row);
    if (!port?.fiberId) return null;
    const info = this.store.fiberIndex().get(port.fiberId);
    const fiber = info ? `${info.cableName}, ${this.colorName(port.fiberId)}` : 'fibra de outro cabo';
    return `PON ${port.portNumber} → ${fiber}`;
  });

  protected readonly toast = signal<ToastMessage | null>(null);
  private undoAction: (() => void) | null = null;
  private toastId = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];

  constructor() {
    effect(() => {
      const id = this.oltId();
      untracked(() => {
        if (id) this.store.open(id);
        // Aberta por link direto: nome e situação da OLT vêm do mapa.
        if (this.repository.olts().length === 0) this.repository.load();
      });
    });
    effect(() => {
      const options = this.options();
      const keys = new Set(options.map((option) => option.key));
      untracked(() => {
        const [left, right] = initialOltSources(options);
        if (!this.left() || !keys.has(sourceKey(this.left()!))) this.left.set(left);
        if (!this.right() || !keys.has(sourceKey(this.right()!))) this.right.set(right);
      });
    });
    this.destroyRef.onDestroy(() => this.timers.forEach(clearTimeout));
  }

  // --- Toque e arrasto ---------------------------------------------------------------

  protected onRowTap(row: BoardRow): void {
    if (row.state === 'linked') {
      this.armed.set(null);
      this.selected.set(row);
      return;
    }
    this.selected.set(null);
    if (row.state === 'busy') {
      this.notify(`${this.rowName(row)}: ${row.reason ?? 'em uso'}.`, 'error');
      return;
    }
    const side = this.sideOf(row);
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

  protected closePanel(): void {
    this.selected.set(null);
  }

  /** Desliga a fibra da porta escolhida, com "Desfazer" que liga de novo. */
  protected unlinkSelected(): void {
    const row = this.selected();
    const port = row ? this.portOf(row) : undefined;
    if (!port?.fiberId || !this.canEdit()) return;
    const previous: FiberChoice = { fiberId: port.fiberId, ...(port.fiberEnd ? { fiberEnd: port.fiberEnd } : {}) };
    this.store.setPortFiber(port, null, (error) => {
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.selected.set(null);
      this.notify(`PON ${port.portNumber} desligada.`, 'ok', () =>
        this.store.setPortFiber(port, previous, (undoError) => this.afterUndo(undoError, 'Ligação refeita.')),
      );
    });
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

  protected retry(): void {
    this.store.reload();
  }

  /** Volta ao mapa com a OLT selecionada; centraliza se ela não estava selecionada. */
  protected back(): void {
    const key = `olt:${this.oltId()}`;
    const selection = this.mapState.selection();
    const wasSelected = selection?.type === 'element' && selection.key === key;
    this.mapReturn.request({ type: 'element', key }, !wasSelected);
    void this.router.navigate(['/']);
  }

  // --- Internos ----------------------------------------------------------------------

  private connect(from: BoardRow, to: BoardRow): void {
    if (!this.canEdit()) return;
    for (const row of [to, from]) {
      if (row.state !== 'free') {
        this.shake(row.key);
        const why = row.state === 'linked' ? 'já está ligada' : (row.reason ?? 'está em uso');
        this.notify(`${this.rowName(row)} ${why}.`, 'error');
        return;
      }
    }
    const fiber = [from, to].find((row) => row.endpoint.kind === 'fiber');
    const portRow = [from, to].find((row) => row.endpoint.kind === 'olt-port');
    const port = portRow ? this.portOf(portRow) : undefined;
    if (!fiber || fiber.endpoint.kind !== 'fiber' || !portRow || !port) {
      this.shake(to.key);
      this.notify('Ligue uma porta PON a uma fibra de cabo.', 'error');
      return;
    }
    const choice: FiberChoice = { fiberId: fiber.endpoint.fiberId, fiberEnd: fiber.endpoint.end };
    this.pendingKeys.set([fiber.key, portRow.key]);
    this.store.setPortFiber(port, choice, (error) => {
      this.pendingKeys.set(null);
      if (error) {
        this.notify(error, 'error');
        return;
      }
      this.notify(`${this.rowName(fiber)} ligada à PON ${port.portNumber}.`, 'ok', () =>
        this.store.setPortFiber(port, null, (undoError) => this.afterUndo(undoError, 'Ligação desfeita.')),
      );
    });
  }

  private rows(source: ColumnSource, visible: ReadonlySet<string>): BoardRow[] {
    return oltLinkRows(source, this.store.ports(), this.store.cables(), this.store.fiberIndex(), visible);
  }

  private rowsOf(source: ColumnSource | null): BoardRow[] {
    return source ? this.rows(source, this.visible()) : [];
  }

  private sideOf(row: BoardRow): Side {
    return this.leftRows().some((item) => item.key === row.key) ? 'left' : 'right';
  }

  private portOf(row: BoardRow): OltPortResponse | undefined {
    const portId = row.endpoint.kind === 'olt-port' ? row.endpoint.portId : row.linkedKey?.replace('o:', '');
    return this.store.ports().find((port) => port.id === portId);
  }

  /** "Verde 1", "PON 2". */
  private rowName(row: BoardRow): string {
    return row.endpoint.kind === 'fiber' && row.number ? `${row.label} ${Number(row.number)}` : row.label;
  }

  private colorName(fiberId: string): string {
    const row = [...this.leftRows(), ...this.rightRows()].find((item) => item.key === `f:${fiberId}`);
    const info = this.store.fiberIndex().get(fiberId);
    return row ? this.rowName(row) : `fibra ${info?.numberInTube ?? ''}`.trim();
  }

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

  private shake(key: string): void {
    this.shakeKey.set(key);
    const timer = setTimeout(() => {
      if (this.shakeKey() === key) this.shakeKey.set(null);
    }, SHAKE_MS);
    this.timers.push(timer);
  }
}
