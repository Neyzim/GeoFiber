import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { OpticalColor } from '../../core/api/api-types';
import { opticalColor } from '../../core/network/optical-catalog';
import { BoardRow, ColumnSource, SourceOption } from '../../core/network/splice-columns';
import { ROW_PITCH, ROW_TOP, autoScrollStep, curve, hitRow, rowY } from '../../core/network/splice-geometry';
import { DragTracker } from '../../shared/common/drag-tracker';

type Side = 'left' | 'right';

/** Distância dos pontos até a borda do quadro (px). */
const DOT_INSET = 56;

interface Line {
  id: string;
  d: string;
  color: string;
}

/**
 * Quadro de fusões (RI-52): duas colunas de fibras com pontos ABNT, linhas curvas entre as pontas
 * emendadas e arrastar (ou tocar na origem e no destino) para emendar. Só emite intenções; quem
 * grava é a página. Fora dos pontos o dedo rola a coluna (`touch-action: none` só nos pontos).
 */
@Component({
  selector: 'app-splice-board',
  templateUrl: './splice-board.html',
  styleUrl: './splice-board.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpliceBoardComponent {
  readonly options = input<readonly SourceOption[]>([]);
  readonly left = model<ColumnSource | null>(null);
  readonly right = model<ColumnSource | null>(null);
  readonly leftRows = input<readonly BoardRow[]>([]);
  readonly rightRows = input<readonly BoardRow[]>([]);
  readonly armedKey = input<string | null>(null);
  readonly selectedSpliceId = input<string | null>(null);
  readonly shakeKey = input<string | null>(null);
  readonly freshSpliceId = input<string | null>(null);
  /** Linha pontilhada enquanto a emenda grava. */
  readonly pendingKeys = input<readonly [string, string] | null>(null);
  readonly canEdit = input(false);

  readonly rowTap = output<BoardRow>();
  readonly dropOn = output<{ from: BoardRow; to: BoardRow }>();
  readonly dragMiss = output<void>();

  private readonly canvas = viewChild<ElementRef<HTMLElement>>('canvas');
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  private readonly width = signal(0);
  private readonly tracker = new DragTracker<{ row: BoardRow; side: Side }>();
  /** Arrasto em curso: origem, ponteiro (no quadro) e a linha sob ele. */
  protected readonly drag = signal<{ side: Side; key: string; x: number; y: number; hover: string | null } | null>(null);
  private pointerY = 0;
  private frame = 0;

  protected readonly leftOption = computed(() => this.optionOf(this.left()));
  protected readonly rightOption = computed(() => this.optionOf(this.right()));
  protected readonly height = computed(
    () => ROW_TOP * 2 + Math.max(this.leftRows().length, this.rightRows().length, 1) * ROW_PITCH - ROW_PITCH,
  );
  protected readonly rightX = computed(() => Math.max(this.width() - DOT_INSET, DOT_INSET));

  /** Linhas das ligações com as duas pontas visíveis, desenhadas a partir da coluna esquerda. */
  protected readonly lines = computed<Line[]>(() => {
    const right = new Map(this.rightRows().map((row, index) => [row.key, { row, index }]));
    const lines: Line[] = [];
    this.leftRows().forEach((row, index) => {
      if (row.state !== 'linked' || !row.linkedKey) return;
      const other = right.get(row.linkedKey);
      if (!other) return;
      lines.push({
        id: row.spliceId ?? row.key,
        d: curve(DOT_INSET, rowY(index), this.rightX(), rowY(other.index)),
        color: hex(row.color ?? other.row.color),
      });
    });
    return lines;
  });

  protected readonly ghost = computed(() => {
    const drag = this.drag();
    if (!drag) return null;
    const rows = drag.side === 'left' ? this.leftRows() : this.rightRows();
    const index = rows.findIndex((row) => row.key === drag.key);
    const x = drag.side === 'left' ? DOT_INSET : this.rightX();
    return { d: curve(x, rowY(index), drag.x, drag.y), color: hex(rows[index]?.color) };
  });

  protected readonly pendingLine = computed(() => {
    const keys = this.pendingKeys();
    if (!keys) return null;
    const find = (key: string) => {
      const l = this.leftRows().findIndex((row) => row.key === key);
      if (l >= 0) return { x: DOT_INSET, y: rowY(l) };
      const r = this.rightRows().findIndex((row) => row.key === key);
      return r >= 0 ? { x: this.rightX(), y: rowY(r) } : null;
    };
    const a = find(keys[0]);
    const b = find(keys[1]);
    return a && b ? curve(a.x, a.y, b.x, b.y) : null;
  });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const canvas = this.canvas()?.nativeElement;
      if (!canvas || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.measure());
      observer.observe(canvas);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => cancelAnimationFrame(this.frame));
  }

  // --- Seletores -------------------------------------------------------------

  protected chooseSource(side: Side, key: string): void {
    const option = this.options().find((item) => item.key === key);
    if (option) this.sideModel(side).set(option.source);
  }

  protected chooseTube(side: Side, value: string): void {
    const source = this.sideModel(side)();
    if (source?.kind === 'cable') this.sideModel(side).set({ ...source, tube: Number(value) });
  }

  // --- Ponteiro --------------------------------------------------------------

  protected onDown(event: PointerEvent, row: BoardRow, side: Side): void {
    if (event.button > 0) return;
    this.measure();
    (event.target as Element).setPointerCapture?.(event.pointerId);
    this.tracker.start({ row, side }, event.clientX, event.clientY);
  }

  protected onMove(event: PointerEvent): void {
    const active = this.tracker.active;
    if (!active || !this.canEdit()) return;
    this.tracker.move(event.clientX, event.clientY);
    if (!this.tracker.dragging) return;
    event.preventDefault();
    const point = this.local(event.clientX, event.clientY);
    const target = this.rowAt(point.x, point.y);
    this.pointerY = event.clientY;
    this.drag.set({
      side: active.side,
      key: active.row.key,
      ...point,
      hover: target && target.side !== active.side ? target.row.key : null,
    });
    this.autoScroll();
  }

  protected onUp(event: PointerEvent): void {
    const result = this.tracker.end();
    this.stopDrag();
    if (!result) return;
    if (result.kind === 'tap') {
      this.rowTap.emit(result.payload.row);
      return;
    }
    const point = this.local(event.clientX, event.clientY);
    const target = this.rowAt(point.x, point.y);
    if (target && target.side !== result.payload.side) {
      this.dropOn.emit({ from: result.payload.row, to: target.row });
    } else {
      this.dragMiss.emit();
    }
  }

  protected onCancel(): void {
    this.tracker.cancel();
    this.stopDrag();
  }

  /** Teclado (Enter/Espaço): `click` sem ponteiro vale como toque. */
  protected onKey(event: MouseEvent, row: BoardRow): void {
    if (event.detail === 0) this.rowTap.emit(row);
  }

  // --- Classes e textos --------------------------------------------------------

  protected seeking(side: Side, row: BoardRow): boolean {
    const drag = this.drag();
    return !!drag && drag.side !== side && row.state === 'free';
  }

  protected blocked(side: Side, row: BoardRow): boolean {
    const drag = this.drag();
    return !!drag && drag.side !== side && row.state !== 'free';
  }

  protected ariaLabel(side: Side, row: BoardRow): string {
    const option = side === 'left' ? this.leftOption() : this.rightOption();
    const source = option?.label.split(' · ')[0] ?? '';
    const name = row.number ? `${row.label} ${Number(row.number)}` : row.label;
    const state =
      row.state === 'free' ? 'livre' : row.state === 'linked' ? 'emendada' : `ocupada: ${row.reason ?? 'em uso'}`;
    return `${source}, ${name}, ${state}`;
  }

  protected dotColor(color: OpticalColor | undefined): string | null {
    return color ? opticalColor(color).hex : null;
  }

  protected top(index: number): number {
    return rowY(index) - ROW_PITCH / 2;
  }

  // --- Internos ------------------------------------------------------------------

  private sideModel(side: Side) {
    return side === 'left' ? this.left : this.right;
  }

  private optionOf(source: ColumnSource | null): SourceOption | null {
    if (!source) return null;
    const key = source.kind === 'cable' ? `c:${source.cableId}` : `s:${source.splitterId}`;
    return this.options().find((item) => item.key === key) ?? null;
  }

  private measure(): void {
    const rect = this.canvas()?.nativeElement.getBoundingClientRect();
    if (rect && rect.width !== this.width()) this.width.set(rect.width);
  }

  private local(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas()?.nativeElement.getBoundingClientRect();
    return { x: clientX - (rect?.left ?? 0), y: clientY - (rect?.top ?? 0) };
  }

  private rowAt(x: number, y: number): { side: Side; row: BoardRow } | null {
    const side: Side = x < this.width() / 2 ? 'left' : 'right';
    const rows = side === 'left' ? this.leftRows() : this.rightRows();
    const index = hitRow(y, rows.length);
    return index === null ? null : { side, row: rows[index] };
  }

  /** Rola a coluna sozinho com o ponteiro perto da borda, um passo por quadro. */
  private autoScroll(): void {
    if (this.frame || typeof requestAnimationFrame === 'undefined') return;
    const step = () => {
      this.frame = 0;
      const scroller = this.scroller()?.nativeElement;
      if (!scroller || !this.drag()) return;
      const rect = scroller.getBoundingClientRect();
      const delta = autoScrollStep(this.pointerY, rect.top, rect.height);
      if (delta === 0) return;
      scroller.scrollTop += delta;
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  private stopDrag(): void {
    this.drag.set(null);
    if (this.frame) cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}

function hex(color: OpticalColor | undefined): string {
  return color ? opticalColor(color).hex : 'var(--gf-text-2)';
}
