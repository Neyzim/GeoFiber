import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { SplitterRatio } from '../../core/api/api-types';
import { validateShares } from '../../core/network/splitter-shares';
import { SplitterSharesFieldComponent } from './splitter-shares-field';

const FIELD_STYLES = `
  .field { display: flex; flex-direction: column; gap: 4px; }
  .field span, .hint { color: var(--gf-text-2); font-size: 13px; }
  .hint { margin: 8px 0 0; }
  input {
    min-height: 44px; padding: 0 8px; border: 1px solid var(--gf-border); border-radius: var(--gf-radius-control);
    background: var(--gf-surface); color: var(--gf-text); font: inherit;
  }
  .error { margin: 8px 0 0; color: var(--gf-status-critical); font-size: 13px; }
`;

export interface SharesDialogData {
  /** Nome do splitter, para o título. */
  name: string;
  ratio: SplitterRatio;
  /** Porcentagens atuais; vazias no desbalanceado antigo. */
  shares: (number | null)[];
}

/** "Proporção das saídas" de um splitter desbalanceado já cadastrado (RI-65). Fecha com as porcentagens. */
@Component({
  selector: 'app-shares-dialog',
  imports: [MatButtonModule, MatDialogModule, SplitterSharesFieldComponent],
  template: `
    <h2 mat-dialog-title>Proporção das saídas</h2>
    <mat-dialog-content>
      <p class="hint">{{ data.name }}: quanto do sinal sai por cada saída.</p>
      <app-splitter-shares-field [ratio]="data.ratio" [(shares)]="shares" />
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" data-action="cancelar" (click)="dialogRef.close()">Cancelar</button>
      <button mat-flat-button type="button" data-action="gravar" [disabled]="!valid()" (click)="save()">Gravar</button>
    </mat-dialog-actions>
  `,
  styles: FIELD_STYLES + ` .hint { margin: 0 0 12px; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SharesDialogComponent {
  protected readonly data = inject<SharesDialogData>(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject(MatDialogRef<SharesDialogComponent, number[]>);
  protected readonly shares = signal<(number | null)[]>(
    this.data.shares.every((share) => share != null) ? this.data.shares : [],
  );
  protected readonly valid = computed(() => validateShares(this.shares()) === null);

  protected save(): void {
    if (this.valid()) this.dialogRef.close(this.shares() as number[]);
  }
}

export interface PortLossDialogData {
  /** "Saída 1 · 10%". */
  title: string;
  /** Perda gravada (do fabricante), se houver. */
  current: number | null;
  /** Perda padrão do backend; nula no desbalanceado sem proporção. */
  defaultLoss: number | null;
}

export interface PortLossDialogResult {
  /** Nula volta ao padrão. */
  attenuationDb: number | null;
}

const DB = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

/** "Perda da saída" do splitter (RI-65): o valor do fabricante; em branco, vale o padrão. */
@Component({
  selector: 'app-port-loss-dialog',
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>Perda da saída</h2>
    <mat-dialog-content>
      <label class="field">
        <span>{{ data.title }} · perda em dB</span>
        <input data-loss type="text" inputmode="decimal" [value]="data.current ?? ''"
          (input)="text.set($any($event.target).value)" />
      </label>
      <p class="hint">
        @if (data.defaultLoss !== null) {
          Padrão: {{ defaultText }} dB. Em branco, vale o padrão; informe o valor do fabricante, se souber.
        } @else {
          Sem padrão: informe a proporção do splitter ou o valor do fabricante.
        }
      </p>
      @if (invalid()) {
        <p class="error" role="alert">Informe um número de 0 a 40, ou deixe em branco.</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" data-action="cancelar" (click)="dialogRef.close()">Cancelar</button>
      <button mat-flat-button type="button" data-action="gravar" [disabled]="invalid()" (click)="save()">Gravar</button>
    </mat-dialog-actions>
  `,
  styles: FIELD_STYLES,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortLossDialogComponent {
  protected readonly data = inject<PortLossDialogData>(MAT_DIALOG_DATA);
  protected readonly dialogRef = inject(MatDialogRef<PortLossDialogComponent, PortLossDialogResult>);
  protected readonly defaultText = this.data.defaultLoss === null ? '' : DB.format(this.data.defaultLoss);
  protected readonly text = signal(this.data.current === null ? '' : String(this.data.current));
  private readonly value = computed(() => {
    const raw = this.text().trim().replace(',', '.');
    return raw === '' ? null : Number(raw);
  });
  protected readonly invalid = computed(() => {
    const value = this.value();
    return value !== null && (Number.isNaN(value) || value < 0 || value > 40);
  });

  protected save(): void {
    if (!this.invalid()) this.dialogRef.close({ attenuationDb: this.value() });
  }
}
