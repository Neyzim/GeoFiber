import { ChangeDetectionStrategy, Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { SEARCH_MIN_LENGTH, SearchHit, searchKey, searchNetwork } from '../../core/network/global-search';
import { MapCable, MapElement } from '../../core/network/map-element';

/**
 * Busca da barra superior (RI-46): acha cliente, caixa, OLT ou cabo pelo nome e emite o escolhido.
 * A tecla "/" foca o campo, exceto quando a pessoa já está digitando em outro campo.
 */
@Component({
  selector: 'app-global-search',
  imports: [MatAutocompleteModule, MatIconModule, MatInputModule],
  templateUrl: './global-search.html',
  styleUrl: './global-search.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown)': 'onDocumentKey($event)' },
})
export class GlobalSearchComponent {
  readonly elements = input<readonly MapElement[]>([]);
  readonly cables = input<readonly MapCable[]>([]);
  readonly picked = output<SearchHit>();

  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');
  protected readonly term = signal('');
  protected readonly groups = computed(() => searchNetwork(this.term(), this.elements(), this.cables()));
  protected readonly searched = computed(() => searchKey(this.term()).length >= SEARCH_MIN_LENGTH);

  protected onInput(event: Event): void {
    this.term.set((event.target as HTMLInputElement).value);
  }

  protected onSelected(event: MatAutocompleteSelectedEvent): void {
    const hit = event.option.value as SearchHit | null;
    this.term.set('');
    this.field().nativeElement.value = '';
    if (hit) {
      // O autocomplete devolve o foco ao campo logo depois de emitir; tirar na volta seguinte fecha o
      // teclado do celular, que ficaria por cima da gaveta.
      const field = this.field().nativeElement;
      setTimeout(() => field.blur());
      this.picked.emit(hit);
    }
  }

  /** Mostra o nome no campo enquanto navega pelas opções com o teclado. */
  protected displayHit(hit: SearchHit | string | null): string {
    return typeof hit === 'string' ? hit : (hit?.name ?? '');
  }

  protected onDocumentKey(event: KeyboardEvent): void {
    if (event.key !== '/' || event.defaultPrevented) return;
    const target = event.target as HTMLElement | null;
    if (target && (target.matches('input, textarea, select') || target.isContentEditable)) return;
    event.preventDefault();
    this.field().nativeElement.focus();
  }
}
