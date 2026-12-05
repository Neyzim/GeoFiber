import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, ParamMap, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, of } from 'rxjs';
import { BoxResponse, CustomerResponse } from '../../core/api/api-types';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { NetworkMapState } from '../../core/network/network-map-state';
import { BoardRow } from '../../core/network/splice-columns';
import { MapReturnService } from '../../core/services/map-return';
import { BoxSheetStore } from '../network-map/box-sheet/box-sheet-store';
import { CTO_OVERVIEW, FakeBoxStore, fakeBoxStore } from '../../../testing/box-splices-fixtures';
import { BoxSplicesPage } from './box-splices-page';
import { SpliceBoardComponent } from './splice-board';

interface Setup {
  store?: FakeBoxStore;
  canEdit?: boolean;
  selection?: unknown;
  confirm?: boolean;
  aba?: string;
  boxes?: BoxResponse[];
  customers?: CustomerResponse[];
  dialogResult?: unknown;
}

const CTO_BOX: BoxResponse = { id: 'b1', name: 'CTO-42', type: 'CTO', location: { latitude: -5.8, longitude: -35.2 } };
const ANA: CustomerResponse = {
  id: 'k2',
  name: 'Ana Souza',
  contractCode: 'C-2',
  status: 'ACTIVE',
  location: { latitude: -5.8005, longitude: -35.2 },
};

let params: BehaviorSubject<ParamMap>;

function render(options: Setup = {}) {
  const store = options.store ?? fakeBoxStore();
  const router = { navigate: vi.fn(() => Promise.resolve(true)) };
  const dialog = {
    open: vi.fn(() => ({ afterClosed: () => of(options.dialogResult ?? options.confirm ?? true) })),
  };
  const mapState = {
    canEdit: signal(options.canEdit ?? true),
    selection: signal(options.selection ?? null),
  };
  const repository = {
    boxes: signal(options.boxes ?? [CTO_BOX]),
    customers: signal(options.customers ?? []),
    load: vi.fn(),
  };
  const query = options.aba ? { aba: options.aba } : {};
  params = new BehaviorSubject(convertToParamMap({ boxId: 'b1' }));
  TestBed.configureTestingModule({
    imports: [BoxSplicesPage],
    providers: [
      {
        provide: ActivatedRoute,
        useValue: {
          paramMap: params,
          queryParamMap: of(convertToParamMap(query)),
        },
      },
      { provide: Router, useValue: router },
      { provide: NetworkMapState, useValue: mapState },
      { provide: NetworkMapRepository, useValue: repository },
    ],
  });
  TestBed.overrideComponent(BoxSplicesPage, {
    set: {
      providers: [
        { provide: BoxSheetStore, useValue: store },
        { provide: MatDialog, useValue: dialog },
      ],
    },
  });
  const fixture = TestBed.createComponent(BoxSplicesPage);
  fixture.detectChanges();
  fixture.detectChanges();
  return { fixture, store, router, dialog, repository, mapReturn: TestBed.inject(MapReturnService) };
}

type Fixture = ComponentFixture<BoxSplicesPage>;

const root = (fixture: Fixture) => fixture.nativeElement as HTMLElement;
const text = (fixture: Fixture) => (root(fixture).textContent ?? '').replace(/\s+/g, ' ');

function click(fixture: Fixture, selector: string): void {
  const element = root(fixture).querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`não achei ${selector}`);
  element.click();
  fixture.detectChanges();
}

function board(fixture: Fixture): SpliceBoardComponent {
  return fixture.debugElement.query(By.directive(SpliceBoardComponent)).componentInstance;
}

function rowsOf(fixture: Fixture): { left: readonly BoardRow[]; right: readonly BoardRow[] } {
  const component = board(fixture);
  return { left: component.leftRows(), right: component.rightRows() };
}

function drop(fixture: Fixture, fromKey: string, toKey: string): void {
  const { left, right } = rowsOf(fixture);
  const all = [...left, ...right];
  board(fixture).dropOn.emit({ from: all.find((r) => r.key === fromKey)!, to: all.find((r) => r.key === toKey)! });
  fixture.detectChanges();
}

/** Chama o `done` do último pedido ao store. */
function finish(mock: { mock: { calls: unknown[][] } }, error: string | null, result?: unknown): void {
  const call = mock.mock.calls.at(-1)!;
  (call.at(-1) as (error: string | null, result?: unknown) => void)(error, result);
}

describe('BoxSplicesPage', { timeout: 30000 }, () => {
  afterEach(() => vi.useRealTimers());

  it('abre a caixa do endereço e mostra nome, tipo e situação', () => {
    const { fixture, store } = render();
    expect(store.open).toHaveBeenCalledWith('b1');
    const header = root(fixture).querySelector('header')!.textContent ?? '';
    expect(header).toContain('CEO-07');
    expect(header).toContain('Ativo');
  });

  it('CEO: sem abas, colunas do cabo que chega e do que sai, e o progresso', () => {
    const { fixture } = render();
    expect(root(fixture).querySelector('[role="tab"]')).toBeNull();
    const { left, right } = rowsOf(fixture);
    expect(left.map((r) => r.key)).toEqual(['f:a1', 'f:a2', 'f:a3', 'f:a4']);
    expect(right.map((r) => r.key)).toEqual(['f:b1', 'f:b3']);
    expect(text(fixture)).toContain('2 de 6 fibras emendadas');
    expect(root(fixture).querySelector('path[data-splice="s1"]')).not.toBeNull();
  });

  it('sem nada escolhido não há painel: a dica fica no "?" e o quadro usa a tela inteira', () => {
    const { fixture } = render();
    expect(root(fixture).querySelector('app-board-panel')).toBeNull();
    expect(root(fixture).querySelector('.page__main')!.classList).not.toContain('has-panel');
    expect(root(fixture).querySelector('header app-board-help')).not.toBeNull();
    click(fixture, '[data-row="f:a2"]');
    expect(root(fixture).querySelector('app-board-panel')).not.toBeNull();
    expect(root(fixture).querySelector('.page__main')!.classList).toContain('has-panel');
    click(fixture, '[data-action="concluir"]');
    expect(root(fixture).querySelector('app-board-panel')).toBeNull();
  });

  it('CTO abre na aba Portas; ?aba=fusoes abre Fusões e trocar de aba grava no endereço', () => {
    const store = fakeBoxStore({ overview: CTO_OVERVIEW });
    const { fixture, router } = render({ store });
    expect(root(fixture).querySelector('[data-tab="portas"]')?.getAttribute('aria-selected')).toBe('true');
    expect(root(fixture).querySelector('app-port-board')).not.toBeNull();
    expect(text(fixture)).toContain('1 de 2 portas ocupadas');
    click(fixture, '[data-tab="fusoes"]');
    expect(router.navigate).toHaveBeenCalledWith([], expect.objectContaining({ queryParams: { aba: 'fusoes' }, replaceUrl: true }));
    expect(root(fixture).querySelector('app-splice-board')).not.toBeNull();
  });

  it('CTO com ?aba=fusoes abre Fusões', () => {
    const { fixture } = render({ store: fakeBoxStore({ overview: CTO_OVERVIEW }), aba: 'fusoes' });
    expect(root(fixture).querySelector('app-splice-board')).not.toBeNull();
  });

  it('soltar entre duas fibras livres emenda com as pontas pelo papel do cabo', () => {
    const { fixture, store } = render();
    drop(fixture, 'f:b1', 'f:a1');
    expect(store.spliceFibersQuiet).toHaveBeenCalledWith(
      { kind: 'existing', trayNumber: 1 },
      { inputFiberId: 'a1', inputFiberEnd: 'B', outputFiberId: 'b1', outputFiberEnd: 'A' },
      expect.any(Function),
    );
    expect(board(fixture).pendingKeys()).toEqual(['f:b1', 'f:a1']);
  });

  it('soltar numa fibra emendada não grava e treme', () => {
    vi.useFakeTimers();
    const { fixture, store } = render();
    drop(fixture, 'f:a1', 'f:b3');
    expect(store.spliceFibersQuiet).not.toHaveBeenCalled();
    expect(board(fixture).shakeKey()).toBe('f:b3');
    expect(text(fixture)).toContain('já está emendada');
    vi.advanceTimersByTime(500);
    fixture.detectChanges();
    expect(board(fixture).shakeKey()).toBeNull();
  });

  it('sucesso mostra o aviso com Desfazer, que apaga a emenda devolvida', () => {
    const { fixture, store } = render();
    drop(fixture, 'f:a1', 'f:b1');
    const created = { id: 's9', trayNumber: 1, positionNumber: 3, inputFiberId: 'a1', outputFiberId: 'b1' };
    finish(store.spliceFibersQuiet, null, created);
    fixture.detectChanges();
    expect(text(fixture)).toContain('Emenda Verde 1 → Verde 1 registrada');
    expect(board(fixture).freshSpliceId()).toBe('s9');
    click(fixture, '[data-action="desfazer"]');
    expect(store.removeSplice).toHaveBeenCalledWith(created, expect.any(Function));
  });

  it('erro do Desfazer aparece no aviso e recarrega a caixa', () => {
    const { fixture, store } = render();
    drop(fixture, 'f:a1', 'f:b1');
    finish(store.spliceFibersQuiet, null, { id: 's9' });
    fixture.detectChanges();
    click(fixture, '[data-action="desfazer"]');
    finish(store.removeSplice, 'Esta emenda já foi excluída.');
    fixture.detectChanges();
    expect(text(fixture)).toContain('Esta emenda já foi excluída.');
    expect(store.reload).toHaveBeenCalled();
  });

  it('erro ao emendar aparece no aviso', () => {
    const { fixture, store } = render();
    drop(fixture, 'f:a1', 'f:b1');
    finish(store.spliceFibersQuiet, 'A bandeja 1 está cheia.');
    fixture.detectChanges();
    expect(text(fixture)).toContain('A bandeja 1 está cheia.');
    expect(board(fixture).pendingKeys()).toBeNull();
  });

  it('tocar numa fibra livre arma; tocar noutra da outra coluna emenda', () => {
    const { fixture, store } = render();
    click(fixture, '[data-row="f:a1"]');
    expect(text(fixture)).toContain('Verde 1 do CABO-01 escolhida');
    click(fixture, '[data-row="f:b1"]');
    expect(store.spliceFibersQuiet).toHaveBeenCalled();
  });

  it('tocar na fibra emendada mostra a emenda; Desfazer fusão com Desfazer que recria', () => {
    const { fixture, store } = render();
    click(fixture, '[data-row="f:a2"]');
    expect(text(fixture)).toContain('CABO-01 Amarelo 2');
    expect(text(fixture)).toContain('0,05 dB');
    expect(text(fixture)).toContain('Bandeja 1, posição 2');
    expect(board(fixture).selectedSpliceId()).toBe('s1');
    click(fixture, '[data-action="desfazer-fusao"]');
    const removed = store.removeSplice.mock.calls[0][0];
    expect(removed).toMatchObject({ id: 's1' });
    finish(store.removeSplice, null);
    fixture.detectChanges();
    expect(text(fixture)).toContain('Fusão desfeita');
    click(fixture, '[data-action="desfazer"]');
    expect(store.restoreSplice).toHaveBeenCalledWith(removed, expect.any(Function));
  });

  it('fibra ocupada mostra o motivo', () => {
    const { fixture, store } = render();
    click(fixture, '[data-row="f:a3"]');
    expect(text(fixture)).toContain('rompida');
    expect(store.spliceFibersQuiet).not.toHaveBeenCalled();
  });

  it('porta ocupada: Liberar e o Desfazer religa a mesma porta', () => {
    const store = fakeBoxStore({ overview: CTO_OVERVIEW });
    const { fixture } = render({ store });
    click(fixture, '[data-port="p1"]');
    expect(text(fixture)).toContain('Maria');
    click(fixture, '[data-action="liberar"]');
    const customer = store.assignCustomer.mock.calls[0][0];
    expect(customer).toMatchObject({ id: 'k1' });
    expect(store.assignCustomer.mock.calls[0][1]).toBeNull();
    finish(store.assignCustomer, null, { ...customer, servicePortId: undefined });
    fixture.detectChanges();
    expect(text(fixture)).toContain('P1 liberada');
    click(fixture, '[data-action="desfazer"]');
    expect(store.assignCustomer).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'k1' }), 'p1', expect.any(Function));
  });

  it('cliente aguardando: tocar no cliente e na porta livre liga', () => {
    const store = fakeBoxStore({ overview: CTO_OVERVIEW });
    const { fixture } = render({ store, customers: [ANA] });
    expect(text(fixture)).toContain('Ana Souza');
    click(fixture, '[data-waiting="k2"]');
    click(fixture, '[data-port="p2"]');
    expect(store.assignCustomer).toHaveBeenCalledWith(ANA, 'p2', expect.any(Function));
    finish(store.assignCustomer, null, { ...ANA, servicePortId: 'p2' });
    fixture.detectChanges();
    expect(text(fixture)).toContain('Ana Souza agora está na P2.');
    click(fixture, '[data-action="desfazer"]');
    expect(store.assignCustomer).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'k2' }), null, expect.any(Function));
  });

  it('arrastar o cliente até a porta ocupada treme e não grava', () => {
    const store = fakeBoxStore({ overview: CTO_OVERVIEW });
    const { fixture } = render({ store, customers: [ANA] });
    const p1 = root(fixture).querySelector<HTMLElement>('[data-port="p1"]')!;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this === p1
        ? { left: 100, top: 100, right: 300, bottom: 140, width: 200, height: 40 }
        : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
    });
    const item = root(fixture).querySelector<HTMLElement>('[data-waiting="k2"]')!;
    item.dispatchEvent(new MouseEvent('pointerdown', { clientX: 10, clientY: 10, bubbles: true }));
    document.dispatchEvent(new MouseEvent('pointermove', { clientX: 150, clientY: 120, bubbles: true }));
    fixture.detectChanges();
    expect(root(fixture).querySelector('.page__ghost')).not.toBeNull();
    document.dispatchEvent(new MouseEvent('pointerup', { clientX: 150, clientY: 120, bubbles: true }));
    fixture.detectChanges();
    expect(store.assignCustomer).not.toHaveBeenCalled();
    expect(text(fixture)).toContain('A P1 já está ocupada');
    vi.restoreAllMocks();
  });

  it('+ Splitter na CTO sem splitter cria conectorizado', () => {
    const store = fakeBoxStore({
      overview: {
        ...CTO_OVERVIEW,
        splitters: [],
        servicePorts: [{ id: 'p1', portNumber: 1, status: 'FREE', fiberId: 'a1' }],
        customers: [],
      },
    });
    const { fixture, dialog } = render({ store, dialogResult: { ratio: 'RATIO_1_16' } });
    click(fixture, '[data-action="add-splitter"]');
    expect(dialog.open).toHaveBeenCalled();
    expect(store.addSplitter).toHaveBeenCalledWith('RATIO_1_16', true, true);
  });

  it('trocar de caixa volta às colunas padrão da caixa nova', () => {
    const { fixture } = render();
    const component = board(fixture);
    component.left.set({ kind: 'cable', cableId: 'c2', tube: 1 });
    fixture.detectChanges();
    expect(rowsOf(fixture).left.map((r) => r.key)).toEqual(['f:b1', 'f:b3']);
    params.next(convertToParamMap({ boxId: 'b2' }));
    fixture.detectChanges();
    expect(rowsOf(fixture).left.map((r) => r.key)).toEqual(['f:a1', 'f:a2', 'f:a3', 'f:a4']);
  });

  it('carrega a rede quando abre por link direto', () => {
    const { repository } = render({ store: fakeBoxStore({ overview: CTO_OVERVIEW }), boxes: [] });
    expect(repository.load).toHaveBeenCalled();
  });

  it('rodapé das bandejas: ocupação e Excluir só na bandeja vazia', () => {
    const { fixture, store } = render();
    expect(text(fixture)).toContain('Bandeja 1 · 1/6');
    expect(root(fixture).querySelector('[data-tray-delete="1"]')).toBeNull();
    click(fixture, '[data-tray-delete="2"]');
    expect(store.deleteTray).toHaveBeenCalledWith('t2');
  });

  it('caixa sem cabos mostra a frase e Voltar ao mapa', () => {
    const { fixture } = render({ store: fakeBoxStore({ cables: [], fibers: {} }) });
    expect(text(fixture)).toContain('Nenhum cabo chega aqui ainda.');
    expect(root(fixture).querySelector('[data-action="voltar-ao-mapa"]')).toBeTruthy();
  });

  it('sem permissão: sem Desfazer fusão nem Excluir bandeja', () => {
    const { fixture } = render({ canEdit: false });
    expect(root(fixture).querySelector('[data-tray-delete]')).toBeNull();
    click(fixture, '[data-row="f:a2"]');
    expect(root(fixture).querySelector('[data-action="desfazer-fusao"]')).toBeNull();
  });

  it('volta ao mapa com a caixa selecionada', () => {
    const { fixture, router, mapReturn } = render();
    click(fixture, '[data-action="voltar"]');
    expect(mapReturn.take()).toEqual({ selection: { type: 'element', key: 'box:b1' }, focus: true });
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });

  it('Rastrear sinal da emenda abre o rastreio no mapa', () => {
    const { fixture, router } = render();
    click(fixture, '[data-row="f:a2"]');
    click(fixture, '[data-action="rastrear"]');
    expect(router.navigate).toHaveBeenCalledWith(['/'], { queryParams: { trace: 'SPLICE:s1' } });
  });

  it('erro ao carregar oferece tentar de novo', () => {
    const store = fakeBoxStore();
    store.state.set('error');
    store.overview.set(null);
    const { fixture } = render({ store });
    expect(text(fixture)).toContain('Não foi possível carregar a caixa.');
    click(fixture, '[data-action="tentar-de-novo"]');
    expect(store.reload).toHaveBeenCalled();
  });
});
