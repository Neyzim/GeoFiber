import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { statusDefinition } from '../../core/network/network-catalog';
import { PortCell } from '../../core/network/port-board';

/** O que o painel de baixo mostra (um estado por vez). */
export type PanelView =
  | { kind: 'armed'; title: string; text: string; cut?: 'cut' | 'uncut' }
  | { kind: 'splice'; spliceId: string; from: string; to: string; loss: string; place: string }
  | { kind: 'feed'; from: string; to: string; splitterId: string; outputPortId: string }
  | { kind: 'port'; cell: PortCell };

/**
 * Painel de baixo do diagrama (RI-52): fibra ou cliente escolhido, detalhe
 * da emenda e detalhe da porta. No celular fica fixo embaixo; no computador, coluna à direita.
 */
@Component({
  selector: 'app-board-panel',
  imports: [MatButtonModule],
  templateUrl: './board-panel.html',
  styleUrl: './board-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardPanelComponent {
  readonly view = input.required<PanelView>();
  readonly canEdit = input(false);

  readonly cancel = output<void>();
  readonly cutFiber = output<void>();
  readonly uncutFiber = output<void>();
  readonly undoSplice = output<void>();
  readonly undoFeed = output<void>();
  readonly trace = output<void>();
  readonly release = output<void>();
  readonly openCustomer = output<void>();
  readonly done = output<void>();

  protected readonly customerStatus = computed(() => {
    const view = this.view();
    const status = view.kind === 'port' ? view.cell.customer?.status : undefined;
    return status ? statusDefinition(status).label : null;
  });
}
