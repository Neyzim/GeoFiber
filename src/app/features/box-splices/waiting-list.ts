import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { WaitingCustomer } from '../../core/network/port-board';

/**
 * Lista "Aguardando instalação" (RI-52): clientes ativos sem porta perto desta CTO. Arrastar pela
 * linha (`pick` no `pointerdown`) ou tocar para armar (`tapItem`). Só leitura: sem alça e sem arrasto.
 */
@Component({
  selector: 'app-waiting-list',
  template: `
    <h3 class="wait__title">Aguardando instalação</h3>
    @if (items().length === 0) {
      <p class="wait__empty">Nenhum cliente esperando perto desta CTO.</p>
    } @else {
      <ul class="wait__list">
        @for (item of items(); track item.customer.id) {
          <li>
            <button type="button" class="wait__item" [attr.data-waiting]="item.customer.id"
              [class.is-armed]="armedId() === item.customer.id"
              [attr.aria-label]="'Ligar ' + (item.customer.name ?? 'cliente') + ' a uma porta'"
              (pointerdown)="onDown($event, item)" (click)="tapItem.emit(item)">
              <span class="wait__avatar" aria-hidden="true">{{ item.initials }}</span>
              <span class="wait__text">
                <strong>{{ item.customer.name }}</strong>
                @if (item.customer.address) { <small>{{ item.customer.address }}</small> }
              </span>
              @if (canEdit()) { <span class="wait__grip" data-grip aria-hidden="true">⋮⋮</span> }
            </button>
          </li>
        }
      </ul>
    }
  `,
  styles: `
    :host { display: block; font-family: var(--gf-font-ui); }
    .wait__title { margin: 16px 0 8px; font-size: 14px; font-weight: 600; }
    .wait__empty { margin: 0; color: var(--gf-text-2); }
    .wait__list { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
    .wait__item {
      display: flex; align-items: center; gap: 10px; width: 100%; min-height: 52px; padding: 6px 10px;
      border: 1px solid var(--gf-border); border-radius: var(--gf-radius-control);
      background: var(--gf-surface); color: var(--gf-text); font: inherit; text-align: left; cursor: grab;
    }
    .wait__item.is-armed { border: 2px solid var(--gf-accent); }
    .wait__avatar {
      display: grid; place-items: center; flex: none; width: 34px; height: 34px; border-radius: 50%;
      background: var(--gf-accent-soft); color: var(--gf-on-accent-soft); font-weight: 600; font-size: 13px;
    }
    .wait__text { display: flex; flex-direction: column; flex: 1; min-width: 0; }
    .wait__text small { color: var(--gf-text-2); font-size: 12px; }
    .wait__grip { flex: none; padding: 8px; color: var(--gf-text-2); touch-action: none; letter-spacing: -2px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WaitingListComponent {
  readonly items = input<readonly WaitingCustomer[]>([]);
  readonly armedId = input<string | null>(null);
  readonly canEdit = input(false);

  readonly pick = output<{ item: WaitingCustomer; event: PointerEvent }>();
  readonly tapItem = output<WaitingCustomer>();

  protected onDown(event: PointerEvent, item: WaitingCustomer): void {
    if (this.canEdit()) this.pick.emit({ item, event });
  }
}
