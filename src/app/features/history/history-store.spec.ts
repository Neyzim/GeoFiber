import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { AuditEntry, AuditPage } from '../../core/api/audit-types';
import { AuditApi } from '../../core/api/resources/audit-api';
import { HistoryStore } from './history-store';

const entry = (id: string): AuditEntry => ({
  id,
  at: '2026-12-06T10:00:00Z',
  main: { kind: 'CABLE', id: 'c1', label: 'CABO-07', action: 'DELETE' },
  itemCount: 1,
});

function setup(pages: AuditPage[] = [{ items: [entry('a'), entry('b')], hasMore: true }]) {
  let call = 0;
  const api = { list: vi.fn(() => of(pages[Math.min(call++, pages.length - 1)])), get: vi.fn() };
  TestBed.configureTestingModule({ providers: [HistoryStore, { provide: AuditApi, useValue: api }] });
  return { store: TestBed.inject(HistoryStore), api };
}

describe('HistoryStore', () => {
  it('load pede a página 0 com 30 itens e os filtros', () => {
    const { store, api } = setup();
    store.setFilters({ kind: 'CABLE' });
    expect(api.list).toHaveBeenLastCalledWith({ kind: 'CABLE', page: 0, size: 30 });
    expect(store.entries().map((e) => e.id)).toEqual(['a', 'b']);
    expect(store.hasMore()).toBe(true);
    expect(store.loading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('more pede a página seguinte e acrescenta sem repetir ids', () => {
    const { store, api } = setup([
      { items: [entry('a'), entry('b')], hasMore: true },
      { items: [entry('b'), entry('c')], hasMore: false },
    ]);
    store.load();
    store.more();
    expect(api.list).toHaveBeenLastCalledWith({ page: 1, size: 30 });
    expect(store.entries().map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(store.hasMore()).toBe(false);
  });

  it('more não faz nada sem próxima página', () => {
    const { store, api } = setup([{ items: [entry('a')], hasMore: false }]);
    store.load();
    store.more();
    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it('setFilters volta à página 0 e substitui a lista', () => {
    const { store, api } = setup([
      { items: [entry('a')], hasMore: true },
      { items: [entry('b')], hasMore: true },
      { items: [entry('z')], hasMore: false },
    ]);
    store.load();
    store.more();
    store.setFilters({ action: 'DELETE' });
    expect(api.list).toHaveBeenLastCalledWith({ action: 'DELETE', page: 0, size: 30 });
    expect(store.entries().map((e) => e.id)).toEqual(['z']);
    expect(store.filters()).toEqual({ action: 'DELETE' });
  });

  it('erro guarda a mensagem e limpa a lista', () => {
    const { store, api } = setup();
    store.load();
    const failure = new HttpErrorResponse({ status: 500 });
    api.list.mockReturnValueOnce(throwError(() => failure));
    store.load();
    expect(store.entries()).toEqual([]);
    expect(store.error()).toBe(parseApiError(failure).message);
    expect(store.loading()).toBe(false);
  });

  it('select guarda e limpa o item aberto', () => {
    const { store, api } = setup();
    api.get.mockReturnValueOnce(of({ id: 'a', items: [] }));
    store.select('a');
    expect(store.selectedId()).toBe('a');
    store.select(null);
    expect(store.selectedId()).toBeNull();
  });

  it('erro ao carregar mais mantém a lista e o hasMore', () => {
    const { store, api } = setup([{ items: [entry('a'), entry('b')], hasMore: true }]);
    store.load();
    const failure = new HttpErrorResponse({ status: 500 });
    api.list.mockReturnValueOnce(throwError(() => failure));
    store.more();
    expect(store.entries().map((e) => e.id)).toEqual(['a', 'b']);
    expect(store.hasMore()).toBe(true);
    expect(store.error()).toBe(parseApiError(failure).message);
    expect(store.loading()).toBe(false);
  });

  it('select busca o detalhe e select(null) limpa', () => {
    const { store, api } = setup();
    const detail = { id: 'a', at: '2026-12-06T10:00:00Z', items: [] };
    api.get.mockReturnValueOnce(of(detail));
    store.select('a');
    expect(api.get).toHaveBeenCalledWith('a');
    expect(store.detail()).toEqual(detail);
    expect(store.detailLoading()).toBe(false);
    expect(store.detailError()).toBeNull();
    store.select(null);
    expect(store.detail()).toBeNull();
    expect(store.selectedId()).toBeNull();
  });

  it('detalhe não encontrado mostra a mensagem própria', () => {
    const { store, api } = setup();
    api.get.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 404 })));
    store.select('x');
    expect(store.detail()).toBeNull();
    expect(store.detailError()).toBe('Esta alteração não foi encontrada.');
  });

  it('outro erro do detalhe usa a mensagem da API', () => {
    const { store, api } = setup();
    const failure = new HttpErrorResponse({ status: 500 });
    api.get.mockReturnValueOnce(throwError(() => failure));
    store.select('x');
    expect(store.detailError()).toBe(parseApiError(failure).message);
  });

  it('resposta atrasada de outra entrada não vence', () => {
    const { store, api } = setup();
    const a = new Subject<{ id: string; items: [] }>();
    api.get.mockReturnValueOnce(a).mockReturnValueOnce(of({ id: 'B', items: [] }));
    store.select('A');
    store.select('B');
    a.next({ id: 'A', items: [] });
    expect(store.detail()?.id).toBe('B');
  });

  it('exportEntries junta as páginas de 100 com os filtros até acabar', () => {
    const { store, api } = setup([
      { items: [entry('a'), entry('b')], hasMore: true },
      { items: [entry('a'), entry('b')], hasMore: true },
      { items: [entry('c')], hasMore: false },
    ]);
    store.setFilters({ kind: 'CABLE' });
    let result: { entries: readonly AuditEntry[]; truncated: boolean } | undefined;
    store.exportEntries().subscribe((value) => (result = value));
    expect(api.list).toHaveBeenCalledWith({ kind: 'CABLE', page: 0, size: 100 });
    expect(api.list).toHaveBeenLastCalledWith({ kind: 'CABLE', page: 1, size: 100 });
    expect(result?.entries.map((e) => e.id)).toEqual(['a', 'b', 'c']);
    expect(result?.truncated).toBe(false);
  });

  it('exportEntries para em 50 páginas e avisa que cortou', () => {
    const { store, api } = setup([{ items: [entry('a')], hasMore: true }]);
    let result: { entries: readonly AuditEntry[]; truncated: boolean } | undefined;
    store.exportEntries().subscribe((value) => (result = value));
    expect(api.list).toHaveBeenCalledTimes(50);
    expect(result?.truncated).toBe(true);
  });
});

