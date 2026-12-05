import { Directive, ElementRef, inject, output } from '@angular/core';
import { SHEET_OPEN, dragEnd, dragHeight } from '../../core/network/sheet-drag';

/** Mesmo corte de `sheet-frame.scss`: abaixo disso a ficha é gaveta. */
const MOBILE_QUERY = '(max-width: 899.98px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** Janela usada para medir a velocidade do puxão (só os últimos movimentos contam). */
const VELOCITY_WINDOW_MS = 100;
/** Duração da saída deslizando (spec 2026-12-04-animacoes, item 2). */
const EXIT_MS = 220;

/**
 * Gaveta arrastável no celular: a alça (`[data-sheet-grip]`, dentro do host) muda a altura entre 0 e
 * 90% da tela (`--gf-sheet-height`); soltar abaixo de 20% ou num puxão rápido para baixo fecha: a gaveta
 * desliza para fora e só então emite `sheetDismiss` (na hora, com "reduzir movimento"). No computador não faz nada.
 */
@Directive({
  selector: '[appSheetDrag]',
  host: {
    '(pointerdown)': 'start($event)',
    '(document:pointermove)': 'move($event)',
    '(document:pointerup)': 'end()',
    '(document:pointercancel)': 'end()',
  },
})
export class SheetDragDirective {
  readonly sheetDismiss = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private fraction = SHEET_OPEN;
  private drag: { startY: number; startFraction: number; samples: { y: number; t: number }[] } | null = null;

  protected start(event: PointerEvent): void {
    const target = event.target as Element | null;
    if (!target?.closest('[data-sheet-grip]') || !isMobile()) return;
    this.drag = { startY: event.clientY, startFraction: this.fraction, samples: [{ y: event.clientY, t: Date.now() }] };
    event.preventDefault();
  }

  protected move(event: PointerEvent): void {
    if (!this.drag) return;
    const now = Date.now();
    const samples = [...this.drag.samples, { y: event.clientY, t: now }];
    this.drag.samples = samples.filter((sample) => now - sample.t <= VELOCITY_WINDOW_MS);
    this.setFraction(dragHeight(this.drag.startFraction, event.clientY - this.drag.startY, window.innerHeight));
  }

  protected end(): void {
    if (!this.drag) return;
    const velocity = velocityOf(this.drag.samples);
    this.drag = null;
    if (dragEnd(this.fraction, velocity) !== 'dismiss') return;
    if (matchesMedia(REDUCED_MOTION_QUERY)) {
      this.dismiss();
      return;
    }
    this.host.style.transition = `translate ${EXIT_MS}ms var(--gf-ease-drawer)`;
    this.host.style.translate = '0 100%';
    setTimeout(() => {
      this.host.style.transition = '';
      this.host.style.translate = '';
      this.dismiss();
    }, EXIT_MS);
  }

  private dismiss(): void {
    this.setFraction(SHEET_OPEN);
    this.sheetDismiss.emit();
  }

  private setFraction(fraction: number): void {
    this.fraction = fraction;
    this.host.style.setProperty('--gf-sheet-height', `${Math.round(fraction * 100)}dvh`);
  }
}

function isMobile(): boolean {
  return matchesMedia(MOBILE_QUERY);
}

function matchesMedia(query: string): boolean {
  return typeof matchMedia === 'function' && matchMedia(query).matches;
}

/** Velocidade (px/ms, positiva para baixo) entre a amostra mais antiga e a mais nova da janela. */
function velocityOf(samples: readonly { y: number; t: number }[]): number {
  if (samples.length < 2) return 0;
  const first = samples[0];
  const last = samples[samples.length - 1];
  const elapsed = last.t - first.t;
  return elapsed > 0 ? (last.y - first.y) / elapsed : 0;
}
