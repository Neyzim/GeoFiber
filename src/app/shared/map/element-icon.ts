import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ELEMENT_ICONS } from '../../core/network/element-icons';
import { ElementGroup } from '../../core/network/network-catalog';

/**
 * Silhueta do tipo (RI-67), a mesma do marcador do mapa, na cor do texto. Sempre ao lado do nome, por
 * isso fica escondida do leitor de tela.
 */
@Component({
  selector: 'app-element-icon',
  template: `<svg viewBox="0 0 24 24" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path [attr.d]="path()" /></svg>`,
  styles: `
    :host { display: inline-flex; width: 18px; height: 18px; }
    svg { width: 100%; height: 100%; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ElementIconComponent {
  /** `ElementGroup`; a legenda e a escolha de tipo só têm a chave em texto. */
  readonly group = input.required<string>();
  protected readonly path = computed(() => ELEMENT_ICONS[this.group() as ElementGroup] ?? '');
}
