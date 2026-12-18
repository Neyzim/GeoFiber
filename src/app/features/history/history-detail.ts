import { ChangeDetectionStrategy, Component, ElementRef, afterNextRender, computed, inject, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuditAction, AuditDetail, AuditItem } from '../../core/api/audit-types';
import { FieldRow, ItemNode, fieldRows, itemColor, itemTree } from '../../core/network/audit-fields';
import { historyFocusPoints, kindNoun, personName } from '../../core/network/audit-view';

const ACTION_WORD: Record<AuditAction, string> = { CREATE: 'Criado', UPDATE: 'Alterado', DELETE: 'Excluído' };
/** Acima disso, os itens de dentro ficam escondidos até a pessoa pedir. */
const COLLAPSE_ABOVE = 12;
const pad = (n: number) => String(n).padStart(2, '0');

/** Item pronto para a tela: campos já montados e os itens de dentro. */
interface ViewNode {
  item: AuditItem;
  rows: FieldRow[];
  children: ViewNode[];
}

function toView(node: ItemNode): ViewNode {
  return { item: node.item, rows: fieldRows(node.item), children: node.children.map(toView) };
}

/**
 * Gaveta com o detalhe de uma entrada do histórico: cada item alterado com seus campos (antes e depois
 * na alteração) e os itens de dentro dele aninhados. Só leitura.
 */
@Component({
  selector: 'app-history-detail',
  imports: [MatButtonModule, MatIconModule, NgTemplateOutlet],
  templateUrl: './history-detail.html',
  styleUrl: './history-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'closed.emit()' },
})
export class HistoryDetail {
  readonly detail = input.required<AuditDetail>();
  readonly closed = output<void>();
  /** Id da entrada a mostrar no mapa. */
  readonly showOnMap = output<string>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly expanded = signal<ReadonlySet<string>>(new Set());

  constructor() {
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('[data-action="fechar"]')?.focus());
  }

  protected readonly tree = computed(() => itemTree(this.detail().items ?? []).map(toView));
  protected readonly hasGeometry = computed(() => historyFocusPoints(this.detail()).length > 0);
  protected readonly when = computed(() => {
    const date = new Date(this.detail().at ?? '');
    if (Number.isNaN(date.getTime())) return '';
    return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  });
  protected readonly who = computed(() => personName(this.detail().user));

  protected action(item: AuditItem): string {
    return item.action ? ACTION_WORD[item.action] : '';
  }

  protected noun(item: AuditItem): string {
    return item.kind ? kindNoun(item.kind) : '';
  }

  protected collapsible(node: ViewNode): boolean {
    return node.children.length > COLLAPSE_ABOVE;
  }

  protected open(node: ViewNode): boolean {
    return !this.collapsible(node) || this.expanded().has(node.item.id ?? '');
  }

  protected toggle(node: ViewNode): void {
    const id = node.item.id ?? '';
    this.expanded.update((set) => {
      const next = new Set(set);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  protected color(item: AuditItem): string | null {
    return itemColor(item);
  }

  protected show(): void {
    const id = this.detail().id;
    if (id) this.showOnMap.emit(id);
  }
}
