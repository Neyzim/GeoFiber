import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { OPTICAL_COLORS } from '../../core/network/optical-catalog';
import { FiberDotComponent } from '../../shared/common/fiber-dot';

/**
 * "?" no canto superior direito da tela de fusões (RI-52): a dica de uso (e a legenda ABNT na aba
 * Fusões) abre ao passar o mouse ou com o foco; em tela de toque, tocar abre e fecha. Assim o
 * quadro fica com a tela inteira quando nada está escolhido.
 */
@Component({
  selector: 'app-board-help',
  imports: [FiberDotComponent, MatIconModule],
  template: `
    <div class="help" [class.is-open]="open()" (mouseleave)="open.set(false)">
      <button type="button" class="help__button" data-action="ajuda" aria-label="Como usar esta tela"
        [attr.aria-expanded]="open()" aria-controls="board-help-pop" (click)="open.set(!open())">
        <mat-icon>help_outline</mat-icon>
      </button>
      <div class="help__pop" id="board-help-pop" role="note">
        @if (tab() === 'fusoes') {
          @if (canEdit()) {
            <p>Arraste uma fibra até a outra coluna para emendar, ou toque nas duas.</p>
          } @else {
            <p>Toque numa emenda para ver os detalhes.</p>
          }
          <div class="help__legend" aria-label="Cores das fibras de 1 a 12">
            @for (item of legend; track item.number) {
              <app-fiber-dot [color]="item.color" [number]="item.number" />
            }
          </div>
        } @else if (canEdit()) {
          <p>Arraste um cliente até uma porta livre, ou toque no cliente e depois na porta.</p>
        } @else {
          <p>Toque numa porta para ver os detalhes.</p>
        }
      </div>
    </div>
  `,
  styles: `
    :host { display: block; font-family: var(--gf-font-ui); }
    .help { position: relative; }
    .help__button {
      display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%;
      background: transparent; color: var(--gf-text-2); cursor: help;
    }
    .help__button:hover, .help.is-open .help__button { background: var(--gf-surface-2); color: var(--gf-text); }
    .help__button:focus-visible { outline: 2px solid var(--gf-accent); }
    .help__pop {
      position: absolute; top: calc(100% + 4px); right: 0; z-index: 5; width: min(320px, calc(100vw - 32px));
      box-sizing: border-box; padding: 12px 14px; border: 1px solid var(--gf-border);
      border-radius: var(--gf-radius-panel); background: var(--gf-surface); color: var(--gf-text);
      box-shadow: var(--gf-shadow-float); transform-origin: top right;
      opacity: 0; visibility: hidden; scale: 0.96;
      transition: opacity 160ms var(--gf-ease-out), scale 160ms var(--gf-ease-out), visibility 0s 160ms;
    }
    .help:hover .help__pop, .help:has(.help__button:focus-visible) .help__pop, .help.is-open .help__pop {
      opacity: 1; visibility: visible; scale: 1; transition-delay: 0s;
    }
    p { margin: 0 0 10px; font-size: 14px; }
    p:last-child { margin: 0; }
    .help__legend { display: flex; flex-wrap: wrap; gap: 6px; }
    @media (prefers-reduced-motion: reduce) { .help__pop { transition: none; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardHelpComponent {
  readonly tab = input<'fusoes' | 'portas'>('fusoes');
  /** Sem edição (Visualizador), a dica não fala em arrastar (RI-53). */
  readonly canEdit = input(false);
  protected readonly open = signal(false);
  protected readonly legend = OPTICAL_COLORS.slice(0, 12).map((item, index) => ({ color: item.color, number: index + 1 }));
}
