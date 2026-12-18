import { ChangeDetectionStrategy, Component, computed, effect, input, model, signal, untracked } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { SplitterRatio } from '../../core/api/api-types';
import { SPLITTER_RATIOS } from '../../core/network/box-interior';
import {
  SHARE_PRESETS,
  equalShares,
  outputShareText,
  presetShares,
  roundShare,
  splitRest,
  validateShares,
} from '../../core/network/splitter-shares';

const OTHER = 'outra';

/**
 * Porcentagem de cada saída do splitter desbalanceado (RI-65). No 1:2, uma lista ("10/90", a saída 1 é a
 * menor) ou "outra" (digita a saída 1; a 2 é o resto). Nas outras divisões, uma porcentagem por saída,
 * que começa em partes iguais: muda-se a que for diferente e "Dividir o resto igualmente" acerta as outras.
 * Com as saídas para clientes (`toCustomers`), sugere o 1:2 desbalanceado ligado num balanceado.
 * Mostra o erro até as porcentagens somarem 100; quem usa confere com `validateShares` antes de gravar.
 */
@Component({
  selector: 'app-splitter-shares-field',
  imports: [MatButtonModule],
  template: `
    @if (outputs() === 2) {
      <label class="field">
        <span>Proporção (saída 1 / saída 2)</span>
        <select data-share-preset [value]="presetValue()" (change)="pickPreset($any($event.target).value)">
          @for (smaller of presets; track smaller) {
            <option [value]="smaller" [selected]="presetValue() === '' + smaller">{{ smaller }}/{{ 100 - smaller }}</option>
          }
          <option [value]="other" [selected]="presetValue() === other">Outra</option>
        </select>
      </label>
      @if (presetValue() === other) {
        <label class="field">
          <span>Saída 1 (%)</span>
          <input data-share-other type="number" min="0" max="100" step="0.1" inputmode="decimal"
            [value]="shares()[0] ?? ''" (input)="typeSmaller($any($event.target).value)" />
        </label>
      }
      <p class="hint">{{ summary() }}</p>
    } @else {
      @if (toCustomers()) {
        <p class="tip" data-customers-tip>
          Numa CTO, o comum é todos os clientes receberem o mesmo sinal. Se uma parte do sinal segue para outra
          caixa, use um 1:2 desbalanceado (saídas para fusões) e ligue a saída menor na entrada de um
          {{ ratioLabel() }} balanceado (saídas para clientes).
        </p>
      }
      <div class="grid">
        @for (share of shares(); track $index) {
          <label class="field">
            <span>Saída {{ $index + 1 }} (%)</span>
            <input [attr.data-share-input]="$index" type="number" min="0" max="100" step="0.01" inputmode="decimal"
              [value]="share ?? ''" (input)="typeShare($index, $any($event.target).value)" />
          </label>
        }
      </div>
      <button mat-stroked-button type="button" data-action="dividir-resto" [disabled]="!rest()" (click)="divideRest()">
        Dividir o resto igualmente
      </button>
      @if (allEqual()) {
        <p class="hint">Todas as saídas estão iguais. Mude a que for diferente.</p>
      }
    }
    @if (error(); as message) {
      <p class="error" role="alert">{{ message }}</p>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; gap: 8px; }
    .field { display: flex; flex-direction: column; gap: 4px; }
    .field span { color: var(--gf-text-2); font-size: 13px; }
    select, input {
      min-height: 44px; padding: 0 8px; border: 1px solid var(--gf-border); border-radius: var(--gf-radius-control);
      background: var(--gf-surface); color: var(--gf-text); font: inherit;
    }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
    .hint { margin: 0; color: var(--gf-text-2); font-size: 13px; }
    .tip {
      margin: 0; padding: 8px 12px; border: 1px solid var(--gf-border); border-radius: var(--gf-radius-control);
      color: var(--gf-text-2); font-size: 13px;
    }
    button { align-self: flex-start; min-height: 44px; }
    .error { margin: 0; color: var(--gf-status-critical); font-size: 13px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterSharesFieldComponent {
  readonly ratio = input.required<SplitterRatio>();
  /** As saídas vão para clientes: mostra a sugestão (menos no 1:2). */
  readonly toCustomers = input(false);
  readonly shares = model<(number | null)[]>([]);

  protected readonly presets = SHARE_PRESETS;
  protected readonly other = OTHER;
  private readonly definition = computed(() => SPLITTER_RATIOS.find((item) => item.ratio === this.ratio()));
  protected readonly outputs = computed(() => this.definition()?.outputs ?? 2);
  protected readonly ratioLabel = computed(() => this.definition()?.label ?? '');
  protected readonly error = computed(() => validateShares(this.shares()));
  private readonly typingOther = signal(false);
  /** Saídas que a pessoa mudou; as outras são "o resto". */
  private readonly touched = signal<ReadonlySet<number>>(new Set());
  protected readonly rest = computed(() => splitRest(this.shares(), this.touched()));
  protected readonly allEqual = computed(() => {
    const [first, ...others] = this.shares();
    return first != null && others.every((share) => share === first);
  });

  /** O valor do seletor do 1:2: a saída 1 da lista ou "outra". */
  protected readonly presetValue = computed(() => {
    const [smaller, larger] = this.shares();
    const listed = smaller != null && SHARE_PRESETS.includes(smaller) && larger === 100 - smaller;
    return this.typingOther() || !listed ? OTHER : String(smaller);
  });

  protected readonly summary = computed(() =>
    this.shares()
      .map((share, index) => `Saída ${index + 1} · ${share == null ? '—' : outputShareText({ sharePercent: share })}`)
      .join(' · '),
  );

  constructor() {
    // Divisão nova (ou porcentagens que não batem com ela): recomeça. 1:2 abre em 10/90; as outras, em partes iguais.
    effect(() => {
      const count = this.outputs();
      untracked(() => {
        if (this.shares().length === count) return;
        this.typingOther.set(false);
        this.touched.set(new Set());
        this.shares.set(count === 2 ? presetShares(10) : equalShares(count));
      });
    });
  }

  protected pickPreset(value: string): void {
    if (value === OTHER) {
      this.typingOther.set(true);
      return;
    }
    this.typingOther.set(false);
    this.shares.set(presetShares(Number(value)));
  }

  protected typeSmaller(value: string): void {
    const smaller = parse(value);
    this.shares.set(smaller == null ? [null, null] : [smaller, roundShare(100 - smaller)]);
  }

  protected typeShare(index: number, value: string): void {
    const typed = parse(value);
    this.shares.update((shares) => shares.map((share, i) => (i === index ? typed : share)));
    // Saída apagada volta a fazer parte do resto.
    const touched = new Set(this.touched());
    if (typed == null) touched.delete(index);
    else touched.add(index);
    this.touched.set(touched);
  }

  protected divideRest(): void {
    const shares = this.rest();
    if (shares) this.shares.set(shares);
  }
}

function parse(value: string): number | null {
  if (value.trim() === '') return null;
  const number = Number(value.replace(',', '.'));
  return Number.isNaN(number) ? null : number;
}
