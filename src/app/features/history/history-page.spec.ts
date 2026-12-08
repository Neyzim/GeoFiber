import { WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuditDetail, AuditEntry, AuditFilters } from '../../core/api/audit-types';
import { UserResponse } from '../../core/api/api-types';
import { MembersApi } from '../../core/api/resources/members-api';
import { HistoryPage } from './history-page';
import { HistoryStore } from './history-store';
import { CsvDownloadService } from '../../core/reports/csv-download';
import { NotificationService } from '../../core/services/notification';
import { auditCsv } from '../../core/reports/report-csv';

const maria: UserResponse = { id: 'u1', name: 'Maria Silva', email: 'm@x.com', role: 'MEMBER', active: true };

const pad = (n: number) => String(n).padStart(2, '0');
/** Instante local de hoje (ou de alguns dias atrás) às hh:mm. */
function localAt(daysAgo: number, hour: number, minute: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:${pad(minute)}:00`;
}

const entry = (id: string, at: string, userId = 'u1', userName = 'Maria Silva'): AuditEntry => ({
  id,
  at,
  user: { id: userId, name: userName },
  main: { kind: 'CABLE', id: 'c1', label: 'CABO-07', action: 'DELETE' },
  itemCount: 1,
});

interface FakeStore {
  entries: WritableSignal<readonly AuditEntry[]>;
  hasMore: WritableSignal<boolean>;
  loading: WritableSignal<boolean>;
  error: WritableSignal<string | null>;
  filters: WritableSignal<AuditFilters>;
  selectedId: WritableSignal<string | null>;
  setFilters: ReturnType<typeof vi.fn>;
  load: ReturnType<typeof vi.fn>;
  more: ReturnType<typeof vi.fn>;
  select: ReturnType<typeof vi.fn>;
  exportEntries: ReturnType<typeof vi.fn>;
  detail: WritableSignal<AuditDetail | null>;
  detailLoading: WritableSignal<boolean>;
  detailError: WritableSignal<string | null>;
}

function setup(options: { item?: string; entries?: AuditEntry[]; members?: UserResponse[]; truncated?: boolean } = {}) {
  const download = { save: vi.fn() };
  const notifications = { info: vi.fn(), apiError: vi.fn(), success: vi.fn(), warning: vi.fn() };
  const store: FakeStore = {
    entries: signal(
      options.entries ?? [entry('e1', localAt(0, 10, 30)), entry('e2', localAt(1, 9, 5), 'u9', 'Pedro')],
    ),
    hasMore: signal(false),
    loading: signal(false),
    error: signal(null),
    filters: signal({}),
    selectedId: signal(null),
    setFilters: vi.fn((partial: Partial<AuditFilters>) => store.filters.update((f) => ({ ...f, ...partial }))),
    load: vi.fn(),
    more: vi.fn(),
    select: vi.fn(),
    exportEntries: vi.fn(() => of({ entries: [entry('e1', '2026-12-06T10:00:00Z')], truncated: options.truncated ?? false })),
    detail: signal(null),
    detailLoading: signal(false),
    detailError: signal(null),
  };
  TestBed.configureTestingModule({
    imports: [HistoryPage],
    providers: [
      provideRouter([]),
      { provide: MembersApi, useValue: { list: () => of(options.members ?? [maria]) } },
      { provide: CsvDownloadService, useValue: download },
      { provide: NotificationService, useValue: notifications },
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(options.item ? { item: options.item } : {}) } },
      },
    ],
  });
  TestBed.overrideComponent(HistoryPage, { set: { providers: [{ provide: HistoryStore, useValue: store }] } });
  const fixture = TestBed.createComponent(HistoryPage);
  fixture.detectChanges();
  return { fixture, store, download, notifications };
}

type Fixture = ComponentFixture<HistoryPage>;
const root = (f: Fixture) => f.nativeElement as HTMLElement;
const text = (f: Fixture) => (root(f).textContent ?? '').replace(/\s+/g, ' ');
const q = (f: Fixture, selector: string) => root(f).querySelector<HTMLElement>(selector)!;

function change(f: Fixture, selector: string, value: string) {
  const el = q(f, selector) as HTMLInputElement | HTMLSelectElement;
  el.value = value;
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? 'change' : 'input'));
}

describe('HistoryPage', { timeout: 20000 }, () => {
  afterEach(() => vi.useRealTimers());

  it('pessoa sem nome aparece pelo e-mail no filtro', () => {
    const { fixture } = setup({ members: [maria, { ...maria, id: 'u2', name: '', email: 'sem@nome.com' }] });
    const options = [...root(fixture).querySelectorAll('[data-filter="pessoa"] option')].map((o) => o.textContent!.trim());
    expect(options).toContain('sem@nome.com');
  });

  it('sem item na rota, carrega tudo', () => {
    const { store } = setup();
    expect(store.load).toHaveBeenCalledTimes(1);
    expect(store.setFilters).not.toHaveBeenCalled();
  });

  it('agrupa por dia e mostra hora, pessoa com papel e frase', () => {
    const { fixture } = setup();
    const days = [...root(fixture).querySelectorAll('[data-day]')].map((d) => d.getAttribute('data-day'));
    expect(days).toEqual(['Hoje', 'Ontem']);
    const first = q(fixture, '[data-entry="e1"]').textContent!.replace(/\s+/g, ' ');
    expect(first).toContain('10:30');
    expect(first).toContain('Maria Silva (Técnico)');
    expect(first).toContain('excluiu o cabo CABO-07');
  });

  it('pessoa fora da lista de membros aparece sem papel', () => {
    const { fixture } = setup();
    const second = q(fixture, '[data-entry="e2"]').textContent!.replace(/\s+/g, ' ');
    expect(second).toContain('Pedro');
    expect(second).not.toContain('Pedro (');
  });

  it('clicar numa linha seleciona a entrada', () => {
    const { fixture, store } = setup();
    q(fixture, '[data-entry="e1"]').click();
    expect(store.select).toHaveBeenCalledWith('e1');
  });

  it('lista vazia mostra a mensagem', () => {
    const { fixture } = setup({ entries: [] });
    expect(text(fixture)).toContain('Nenhuma alteração encontrada.');
  });

  it('erro mostra a mensagem e tenta de novo', () => {
    const { fixture, store } = setup();
    store.entries.set([]);
    store.error.set('Falhou.');
    fixture.detectChanges();
    expect(text(fixture)).toContain('Falhou.');
    q(fixture, '[data-action="tentar-novamente"]').click();
    expect(store.load).toHaveBeenCalledTimes(2);
  });

  it('carregar mais só aparece com hasMore', () => {
    const { fixture, store } = setup();
    expect(root(fixture).querySelector('[data-action="carregar-mais"]')).toBeNull();
    store.hasMore.set(true);
    fixture.detectChanges();
    q(fixture, '[data-action="carregar-mais"]').click();
    expect(store.more).toHaveBeenCalled();
  });

  it('com ?item=X filtra por itemId e mostra a faixa; Ver tudo limpa', () => {
    const { fixture, store } = setup({ item: 'X' });
    expect(store.setFilters).toHaveBeenCalledWith({ itemId: 'X' });
    expect(store.load).not.toHaveBeenCalled();
    expect(text(fixture)).toContain('Mostrando o histórico de um item');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    q(fixture, '[data-action="ver-tudo"]').click();
    expect(store.setFilters).toHaveBeenLastCalledWith({ itemId: undefined });
    expect(navigate).toHaveBeenCalledWith([], expect.objectContaining({ queryParams: { item: null } }));
    fixture.detectChanges();
    expect(text(fixture)).not.toContain('Mostrando o histórico de um item');
  });

  it('filtros de tipo, ação e pessoa', () => {
    const { fixture, store } = setup();
    const kinds = [...q(fixture, '[data-filter="tipo"]').querySelectorAll('option')].map((o) => o.textContent!.trim());
    expect(kinds).toEqual(['Todos', 'OLT', 'Caixa', 'Cabo', 'Cliente', 'Acesso da equipe']);
    const actions = [...q(fixture, '[data-filter="acao"]').querySelectorAll('option')].map((o) => o.textContent!.trim());
    expect(actions).toEqual(['Todas', 'Criou', 'Alterou', 'Excluiu']);
    change(fixture, '[data-filter="tipo"]', 'CABLE');
    expect(store.setFilters).toHaveBeenLastCalledWith({ kind: 'CABLE' });
    change(fixture, '[data-filter="acao"]', 'DELETE');
    expect(store.setFilters).toHaveBeenLastCalledWith({ action: 'DELETE' });
    change(fixture, '[data-filter="pessoa"]', 'u1');
    expect(store.setFilters).toHaveBeenLastCalledWith({ userId: 'u1' });
    change(fixture, '[data-filter="pessoa"]', '');
    expect(store.setFilters).toHaveBeenLastCalledWith({ userId: undefined });
  });

  it('período usa os dois campos de data', () => {
    const { fixture, store } = setup();
    change(fixture, '[data-filter="de"]', '2026-12-01');
    expect(store.setFilters.mock.calls.at(-1)![0].from).toBe(new Date(2026, 11, 1).toISOString());
    change(fixture, '[data-filter="ate"]', '2026-12-02');
    expect(store.setFilters.mock.calls.at(-1)![0].to).toBe(new Date(2026, 11, 3).toISOString());
  });

  it('busca espera 300 ms', () => {
    vi.useFakeTimers();
    const { fixture, store } = setup();
    change(fixture, '[data-filter="busca"]', 'cabo');
    change(fixture, '[data-filter="busca"]', 'cabo 7');
    vi.advanceTimersByTime(299);
    expect(store.setFilters).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(store.setFilters).toHaveBeenCalledTimes(1);
    expect(store.setFilters).toHaveBeenCalledWith({ q: 'cabo 7' });
  });

  it('erro ao carregar mais fica como faixa e a lista continua', () => {
    const { fixture, store } = setup();
    store.hasMore.set(true);
    store.error.set('Falhou ao carregar mais.');
    fixture.detectChanges();
    expect(q(fixture, '[data-banner="erro"]').textContent).toContain('Falhou ao carregar mais.');
    expect(root(fixture).querySelector('[data-entry="e1"]')).toBeTruthy();
    q(fixture, '[data-banner="erro"] [data-action="tentar-novamente"]').click();
    expect(store.more).toHaveBeenCalled();
    expect(store.load).toHaveBeenCalledTimes(1);
  });

  it('sem entrada selecionada não há gaveta', () => {
    const { fixture } = setup();
    expect(root(fixture).querySelector('aside')).toBeNull();
  });

  it('com detalhe mostra a gaveta; Ver no mapa vai ao mapa com a entrada', () => {
    const { fixture, store } = setup();
    store.selectedId.set('e1');
    store.detail.set({
      id: 'e1',
      at: localAt(0, 10, 30),
      items: [{ kind: 'BOX', id: 'b1', label: 'CTO-1', action: 'CREATE', geometry: { type: 'Point', coordinates: [1, 2] } }],
    });
    fixture.detectChanges();
    expect(q(fixture, 'aside').getAttribute('aria-label')).toBe('Detalhe da alteração');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    q(fixture, '[data-action="ver-no-mapa"]').click();
    expect(navigate).toHaveBeenCalledWith(['/'], { queryParams: { historico: 'e1' } });
    q(fixture, '[data-action="fechar"]').click();
    expect(store.select).toHaveBeenCalledWith(null);
  });

  it('detalhe não encontrado mostra a mensagem', () => {
    const { fixture, store } = setup();
    store.selectedId.set('x');
    store.detailError.set('Esta alteração não foi encontrada.');
    fixture.detectChanges();
    expect(text(fixture)).toContain('Esta alteração não foi encontrada.');
  });

  it('com a faixa de erro, o botão Carregar mais some', () => {
    const { fixture, store } = setup();
    store.hasMore.set(true);
    store.error.set('Falhou.');
    fixture.detectChanges();
    expect(root(fixture).querySelector('[data-action="carregar-mais"]')).toBeNull();
  });

  it('Baixar planilha leva as entradas com os filtros da tela', () => {
    const { fixture, store, download, notifications } = setup();
    q(fixture, '[data-action="planilha"]').click();
    expect(store.exportEntries).toHaveBeenCalled();
    expect(download.save).toHaveBeenCalledWith('historico.csv', auditCsv([entry('e1', '2026-12-06T10:00:00Z')]));
    expect(notifications.info).not.toHaveBeenCalled();
  });

  it('planilha cortada em 5.000 avisa', () => {
    const { fixture, notifications } = setup({ truncated: true });
    q(fixture, '[data-action="planilha"]').click();
    expect(notifications.info).toHaveBeenCalledWith('A planilha tem as 5.000 alterações mais recentes. Use os filtros para ver as outras.');
  });
});

