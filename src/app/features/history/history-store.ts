import { Injectable, inject, signal } from '@angular/core';
import { EMPTY, Observable, Subscription, expand, map, reduce } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { AuditDetail, AuditEntry, AuditFilters } from '../../core/api/audit-types';
import { AuditApi } from '../../core/api/resources/audit-api';

const PAGE_SIZE = 30;
/** Planilha do histórico: páginas de 100, até 50 (5.000 entradas). */
const EXPORT_PAGE_SIZE = 100;
const EXPORT_MAX_PAGES = 50;

/**
 * Lista do histórico de alterações (`HistoryPage`, `/historico`). Mudar filtro volta à primeira página;
 * "carregar mais" acrescenta a próxima sem repetir entradas. Só a resposta mais recente vale.
 */
@Injectable()
export class HistoryStore {
  private readonly api = inject(AuditApi);

  private readonly _entries = signal<readonly AuditEntry[]>([]);
  private readonly _hasMore = signal(false);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _filters = signal<AuditFilters>({});
  private readonly _selectedId = signal<string | null>(null);
  private readonly _detail = signal<AuditDetail | null>(null);
  private readonly _detailLoading = signal(false);
  private readonly _detailError = signal<string | null>(null);
  private page = 0;
  private request$: Subscription | null = null;
  private detail$: Subscription | null = null;

  readonly entries = this._entries.asReadonly();
  readonly hasMore = this._hasMore.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly error = this._error.asReadonly();
  /** Filtros escolhidos na tela (sem página e tamanho). */
  readonly filters = this._filters.asReadonly();
  /** Entrada aberta no detalhe. */
  readonly selectedId = this._selectedId.asReadonly();

  /** Detalhe da entrada aberta. */
  readonly detail = this._detail.asReadonly();
  readonly detailLoading = this._detailLoading.asReadonly();
  readonly detailError = this._detailError.asReadonly();

  setFilters(partial: Partial<AuditFilters>): void {
    this._filters.update((current) => ({ ...current, ...partial }));
    this.load();
  }

  /** Primeira página, substituindo a lista. */
  load(): void {
    this.fetch(0, false);
  }

  /** Próxima página, acrescentada à lista. */
  more(): void {
    if (!this._hasMore() || this._loading()) return;
    this.fetch(this.page + 1, true);
  }

  select(id: string | null): void {
    this._selectedId.set(id);
    this.detail$?.unsubscribe();
    this._detail.set(null);
    this._detailError.set(null);
    if (id === null) {
      this._detailLoading.set(false);
      return;
    }
    this._detailLoading.set(true);
    this.detail$ = this.api.get(id).subscribe({
      next: (detail) => {
        this._detail.set(detail);
        this._detailLoading.set(false);
      },
      error: (error: unknown) => {
        const { status, message } = parseApiError(error);
        this._detailError.set(status === 404 ? 'Esta alteração não foi encontrada.' : message);
        this._detailLoading.set(false);
      },
    });
  }

  /**
   * Todas as entradas com os filtros atuais, para a planilha (RI-60): pede página por página até
   * acabar ou chegar a 5.000; `truncated` diz se ficou algo de fora.
   */
  exportEntries(): Observable<{ entries: readonly AuditEntry[]; truncated: boolean }> {
    const filters = this._filters();
    const fetchPage = (page: number) =>
      this.api.list({ ...filters, page, size: EXPORT_PAGE_SIZE }).pipe(map((result) => ({ page, result })));
    return fetchPage(0).pipe(
      expand(({ page, result }) =>
        result.hasMore === true && page + 1 < EXPORT_MAX_PAGES ? fetchPage(page + 1) : EMPTY,
      ),
      reduce(
        (acc, { page, result }) => {
          const known = new Set(acc.entries.map((e) => e.id));
          const entries = [...acc.entries, ...(result.items ?? []).filter((e) => !known.has(e.id))];
          const truncated = result.hasMore === true && page + 1 >= EXPORT_MAX_PAGES;
          return { entries, truncated };
        },
        { entries: [] as AuditEntry[], truncated: false as boolean },
      ),
    );
  }

  private fetch(page: number, append: boolean): void {
    this.request$?.unsubscribe();
    this._loading.set(true);
    this._error.set(null);
    this.request$ = this.api.list({ ...this._filters(), page, size: PAGE_SIZE }).subscribe({
      next: (result) => {
        const received = result.items ?? [];
        this.page = page;
        if (append) {
          const known = new Set(this._entries().map((e) => e.id));
          this._entries.update((list) => [...list, ...received.filter((e) => !known.has(e.id))]);
        } else {
          this._entries.set(received);
        }
        this._hasMore.set(result.hasMore === true);
        this._loading.set(false);
      },
      error: (error: unknown) => {
        // Na página seguinte, o que já veio continua na tela e dá para tentar de novo.
        if (!append) {
          this._entries.set([]);
          this._hasMore.set(false);
        }
        this._error.set(parseApiError(error).message);
        this._loading.set(false);
      },
    });
  }
}
