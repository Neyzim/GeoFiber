import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { SplitterRatio } from '../../core/api/api-types';
import { SPLITTER_RATIOS } from '../../core/network/box-interior';
import { validateShares } from '../../core/network/splitter-shares';
import { SplitterSharesFieldComponent } from './splitter-shares-field';

export interface SplitterDialogResult {
  ratio: SplitterRatio;
  /** Saídas para clientes (cada saída vira uma porta) ou para fusões (`connectorized` no backend). */
  connectorized: boolean;
  /** Desbalanceado: a porcentagem de cada saída vai em `outputShares` (RI-65). */
  balanced: boolean;
  outputShares?: number[];
}

/**
 * "+ Splitter" da aba Portas (RI-52, RI-58 d): a divisão e para onde vão as saídas: clientes (cada
 * saída vira uma porta desta CTO) ou fusões (cada saída liga numa fibra que segue para outra caixa).
 * Desbalanceado pede a porcentagem de cada saída (RI-65).
 */
@Component({
  selector: 'app-splitter-dialog',
  imports: [MatButtonModule, MatDialogModule, SplitterSharesFieldComponent],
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
      <fieldset class="targets">
        <legend>Sinal nas saídas</legend>
        <label class="target">
          <input type="radio" name="balance" value="balanceado" [checked]="balanced()" (change)="balanced.set(true)" />
          <span><strong>Balanceado</strong> · o mesmo sinal em todas as saídas</span>
        </label>
        <label class="target">
          <input type="radio" name="balance" value="desbalanceado" [checked]="!balanced()" (change)="balanced.set(false)" />
          <span><strong>Desbalanceado</strong> · cada saída com uma porcentagem (derivação, ex.: 10/90)</span>
        </label>
      </fieldset>
      @if (!balanced()) {
        <app-splitter-shares-field class="shares" [ratio]="ratio()" [toCustomers]="connectorized()" [(shares)]="shares" />
      }
      <fieldset class="targets">
        <legend>Para onde vão as saídas?</legend>
        <label class="target">
          <input type="radio" name="target" value="clientes" [checked]="connectorized()" (change)="connectorized.set(true)" />
          <span><strong>Clientes</strong> · cada saída vira uma porta de atendimento desta CTO</span>
        </label>
        <label class="target">
          <input type="radio" name="target" value="fusoes" [checked]="!connectorized()" (change)="connectorized.set(false)" />
          <span><strong>Fusões</strong> · cada saída emenda numa fibra que segue para outra caixa</span>
        </label>
      </fieldset>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" data-action="cancelar" (click)="cancel()">Cancelar</button>
      <button mat-flat-button type="button" data-action="adicionar" [disabled]="!valid()" (click)="add()">Adicionar</button>
    </mat-dialog-actions>
  `,
  styles: `
    .field { display: flex; flex-direction: column; gap: 4px; }
    select {
      min-height: 44px; padding: 0 8px; border: 1px solid var(--gf-border); border-radius: var(--gf-radius-control);
      background: var(--gf-surface); color: var(--gf-text); font: inherit;
    }
    .targets { margin: 16px 0 0; padding: 0; border: 0; display: flex; flex-direction: column; gap: 8px; }
    legend { margin-bottom: 4px; padding: 0; }
    .target { display: flex; align-items: flex-start; gap: 8px; min-height: 44px; cursor: pointer; }
    .target input { margin-top: 3px; accent-color: var(--gf-accent); }
    .target span { color: var(--gf-text-2); font-size: 13px; }
    .target strong { color: var(--gf-text); font-size: 14px; }
    .shares { margin-top: 8px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<SplitterDialogComponent, SplitterDialogResult>);

  protected readonly ratios = SPLITTER_RATIOS;
  protected readonly ratio = signal<SplitterRatio>('RATIO_1_8');
  protected readonly connectorized = signal(true);
  protected readonly balanced = signal(true);
  protected readonly shares = signal<(number | null)[]>([]);
  protected readonly valid = computed(() => this.balanced() || validateShares(this.shares()) === null);

  protected add(): void {
    if (!this.valid()) return;
    const result: SplitterDialogResult = {
      ratio: this.ratio(),
      connectorized: this.connectorized(),
      balanced: this.balanced(),
    };
    if (!this.balanced()) result.outputShares = this.shares() as number[];
    this.dialogRef.close(result);
  }

  protected cancel(): void {
    this.dialogRef.close();
  }
}
