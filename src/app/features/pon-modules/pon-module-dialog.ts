import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PonBudgetClass, PonModuleRequest, PonModuleResponse, PonTechnology } from '../../core/api/api-types';
import { PonModuleApi } from '../../core/api/resources/pon-module-api';
import { PON_TECHNOLOGIES, classesOf } from '../../core/network/pon-modules';
import { NotificationService } from '../../core/services/notification';

export interface PonModuleDialogData {
  /** Módulo a editar; ausente, cadastra um novo. */
  module?: PonModuleResponse;
}

/** Valores de referência de cada classe (os mesmos do catálogo inicial do backend, RN-49). */
const REFERENCE: Readonly<Record<PonBudgetClass, { tx: number; sensitivity: number }>> = {
  B_PLUS: { tx: 1.5, sensitivity: -27 },
  C_PLUS: { tx: 3, sensitivity: -30 },
  C_PLUS_PLUS: { tx: 6, sensitivity: -30 },
  N1: { tx: 2, sensitivity: -28 },
  N2: { tx: 4, sensitivity: -28 },
  E1: { tx: 6, sensitivity: -28 },
};

/** "3,5" ou "3.5" → 3.5; vazio ou inválido → null. */
function parseNumber(text: string): number | null {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() === '' || Number.isNaN(value) ? null : value;
}

function numberText(value: number): string {
  return String(value).replace('.', ',');
}

/**
 * Cadastro e edição de um módulo da porta PON (RI-66). Escolher a classe preenche a potência e a
 * sensibilidade de referência; o técnico pode trocar pelos valores do fabricante. Grava e fecha com o
 * módulo; erro do servidor avisa e mantém aberto.
 */
@Component({
  selector: 'app-pon-module-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  template: `
    <h2 mat-dialog-title>{{ editing ? 'Editar módulo' : 'Novo módulo da porta PON' }}</h2>
    <mat-dialog-content class="pon-dialog">
      <p class="pon-dialog__hint">
        Use os valores da folha do fabricante. Na dúvida, fique com os de referência: a potência mínima da classe,
        que deixa a conta do sinal do lado seguro.
      </p>
      <mat-form-field appearance="outline">
        <mat-label>Nome</mat-label>
        <input matInput data-field="name" maxlength="80" [value]="name()" (input)="name.set($any($event.target).value)" />
      </mat-form-field>
      <div class="pon-dialog__pair">
        <mat-form-field appearance="outline">
          <mat-label>Tecnologia</mat-label>
          <mat-select data-field="technology" [value]="technology()" (selectionChange)="setTechnology($event.value)">
            @for (option of technologies; track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Classe</mat-label>
          <mat-select data-field="class" [value]="budgetClass()" (selectionChange)="setClass($event.value)">
            @for (option of classes(); track option.value) {
              <mat-option [value]="option.value">{{ option.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
      </div>
      <div class="pon-dialog__pair">
        <mat-form-field appearance="outline">
          <mat-label>Potência de saída (dBm)</mat-label>
          <input matInput data-field="tx" inputmode="decimal" [value]="tx()" (input)="tx.set($any($event.target).value)" />
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>Sensibilidade da ONU (dBm)</mat-label>
          <input matInput data-field="sensitivity" inputmode="decimal" [value]="sensitivity()"
            (input)="sensitivity.set($any($event.target).value)" />
        </mat-form-field>
      </div>
      @for (problem of problems(); track problem) {
        <p class="pon-dialog__error" role="alert">{{ problem }}</p>
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Cancelar</button>
      <button mat-flat-button type="button" data-action="gravar" [disabled]="!request() || saving()" (click)="save()">
        Gravar
      </button>
    </mat-dialog-actions>
  `,
  styles: `
    .pon-dialog { display: flex; flex-direction: column; gap: 4px; }
    .pon-dialog__hint { margin: 0 0 12px; color: var(--gf-text-2); }
    .pon-dialog__pair { display: flex; flex-wrap: wrap; gap: 12px; mat-form-field { flex: 1 1 160px; } }
    .pon-dialog__error { margin: 0; color: var(--gf-status-critical); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PonModuleDialogComponent {
  private readonly data = inject<PonModuleDialogData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<PonModuleDialogComponent, PonModuleResponse>);
  private readonly api = inject(PonModuleApi);
  private readonly notifications = inject(NotificationService);

  protected readonly editing = this.data.module;
  protected readonly technologies = PON_TECHNOLOGIES;
  protected readonly name = signal(this.data.module?.name ?? '');
  protected readonly technology = signal<PonTechnology>(this.data.module?.technology ?? 'GPON');
  protected readonly budgetClass = signal<PonBudgetClass>(this.data.module?.budgetClass ?? 'C_PLUS');
  protected readonly tx = signal(numberText(this.data.module?.txPowerDbm ?? REFERENCE.C_PLUS.tx));
  protected readonly sensitivity = signal(
    numberText(this.data.module?.onuSensitivityDbm ?? REFERENCE.C_PLUS.sensitivity),
  );
  protected readonly saving = signal(false);
  protected readonly classes = computed(() => classesOf(this.technology()));

  /** Mesmas faixas do backend (`PonModuleRequest`). */
  protected readonly problems = computed(() => {
    const problems: string[] = [];
    const tx = parseNumber(this.tx());
    const sensitivity = parseNumber(this.sensitivity());
    if (tx === null || tx < -10 || tx > 15) problems.push('Potência entre -10 e 15 dBm.');
    if (sensitivity === null || sensitivity < -40 || sensitivity > -10) problems.push('Sensibilidade entre -40 e -10 dBm.');
    return problems;
  });

  protected readonly request = computed<PonModuleRequest | null>(() => {
    const name = this.name().trim();
    if (!name || this.problems().length) return null;
    return {
      name,
      technology: this.technology(),
      budgetClass: this.budgetClass(),
      txPowerDbm: parseNumber(this.tx())!,
      onuSensitivityDbm: parseNumber(this.sensitivity())!,
    };
  });

  /** Nova tecnologia: primeira classe dela, com os valores de referência. */
  protected setTechnology(technology: PonTechnology): void {
    this.technology.set(technology);
    this.setClass(classesOf(technology)[0].value);
  }

  protected setClass(budgetClass: PonBudgetClass): void {
    this.budgetClass.set(budgetClass);
    this.tx.set(numberText(REFERENCE[budgetClass].tx));
    this.sensitivity.set(numberText(REFERENCE[budgetClass].sensitivity));
  }

  protected save(): void {
    const body = this.request();
    if (!body || this.saving()) return;
    this.saving.set(true);
    const id = this.data.module?.id;
    (id ? this.api.update(id, body) : this.api.create(body)).subscribe({
      next: (module) => this.dialogRef.close(module),
      error: (error: unknown) => {
        this.saving.set(false);
        this.notifications.apiError(error);
      },
    });
  }
}
