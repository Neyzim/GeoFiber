import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { SplitterRatio } from '../../core/api/api-types';
import { SPLITTER_RATIOS } from '../../core/network/box-interior';

export interface SplitterDialogResult {
  ratio: SplitterRatio;
}

/**
 * "+ Splitter" da aba Portas (RI-52): só a divisão; o splitter nasce conectorizado (cada saída vira
 * uma porta). Balanceado e não conectorizado ficam na ficha da caixa.
 */
@Component({
  selector: 'app-splitter-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Novo splitter</h2>
    <mat-dialog-content>
      <label class="field">
        <span>Divisão</span>
        <select [value]="ratio()" (change)="ratio.set($any($event.target).value)">
          @for (item of ratios; track item.ratio) {
            <option [value]="item.ratio" [selected]="item.ratio === ratio()">{{ item.label }}</option>
          }
        </select>
      </label>
      <p class="hint">Conectorizado: cada saída vira uma porta de atendimento desta CTO.</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" data-action="cancelar" (click)="cancel()">Cancelar</button>
      <button mat-flat-button type="button" data-action="adicionar" (click)="add()">Adicionar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .field { display: flex; flex-direction: column; gap: 4px; }
    select {
      min-height: 44px; padding: 0 8px; border: 1px solid var(--gf-border); border-radius: var(--gf-radius-control);
      background: var(--gf-surface); color: var(--gf-text); font: inherit;
    }
    .hint { margin: 12px 0 0; color: var(--gf-text-2); font-size: 13px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<SplitterDialogComponent, SplitterDialogResult>);

  protected readonly ratios = SPLITTER_RATIOS;
  protected readonly ratio = signal<SplitterRatio>('RATIO_1_8');

  protected add(): void {
    this.dialogRef.close({ ratio: this.ratio() });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }
}
