import { ChangeDetectionStrategy, Component, effect, input, output } from '@angular/core';

/** Tempo do aviso na tela (ms). */
export const UNDO_MS = 2800;

export interface ToastMessage {
  /** Muda a cada aviso, para o tempo recomeçar. */
  id: number;
  text: string;
  kind: 'ok' | 'error';
  canUndo: boolean;
}

/**
 * Aviso do diagrama com "Desfazer" (RI-52): fica acima do painel de baixo por 2,8 s. É da própria
 * página (não o snackbar) para ficar no lugar certo e animar como a referência.
 */
@Component({
  selector: 'app-undo-toast',
  template: `
    <div role="status" aria-live="polite">
      @if (message(); as m) {
        <div class="toast" [class.toast--error]="m.kind === 'error'">
          <span class="toast__text">{{ m.text }}</span>
          @if (m.canUndo) {
            <button type="button" class="toast__undo" data-action="desfazer" (click)="undo.emit()">Desfazer</button>
          }
        </div>
      }
    </div>
  `,
  styles: `
    :host { display: block; font-family: var(--gf-font-ui); pointer-events: none; }
    .toast {
      display: flex; align-items: center; gap: 12px; min-height: 48px; padding: 6px 8px 6px 16px;
      border-radius: var(--gf-radius-control); background: var(--gf-text); color: var(--gf-surface);
      box-shadow: var(--gf-shadow-float); pointer-events: auto;
    }
    .toast--error { background: var(--gf-critical-soft); color: var(--gf-on-critical-soft); }
    .toast__text { flex: 1; }
    .toast__undo {
      min-height: 40px; padding: 0 12px; border: 0; border-radius: var(--gf-radius-control);
      background: transparent; color: inherit; font: 600 14px var(--gf-font-ui); text-decoration: underline; cursor: pointer;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UndoToastComponent {
  readonly message = input<ToastMessage | null>(null);
  readonly undo = output<void>();
  readonly expired = output<void>();

  constructor() {
    effect((onCleanup) => {
      if (!this.message()) return;
      const timer = setTimeout(() => this.expired.emit(), UNDO_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }
}
