import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

/** Faixa no topo do mapa enquanto se vê onde um item do histórico ficava. O X volta ao mapa normal. */
@Component({
  selector: 'app-history-banner',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <div class="history-banner" role="status">
      <mat-icon aria-hidden="true">history</mat-icon>
      <span class="history-banner__text">{{ text() }}</span>
      <button mat-icon-button type="button" aria-label="Fechar o histórico no mapa" (click)="closed.emit()">
        <mat-icon>close</mat-icon>
      </button>
    </div>
  `,
  styles: `
    :host { display: block; }
    .history-banner {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 2px 2px 2px 14px;
      border: 1px solid var(--gf-border);
      border-radius: 999px;
      background: var(--gf-surface);
      color: var(--gf-text);
      box-shadow: var(--gf-shadow-float);
      font: 600 14px/1.3 var(--gf-font-ui);
    }
    .history-banner mat-icon { flex: none; color: var(--gf-text-2); }
    .history-banner__text { min-width: 0; overflow-wrap: anywhere; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryBannerComponent {
  readonly text = input.required<string>();
  readonly closed = output<void>();
}
