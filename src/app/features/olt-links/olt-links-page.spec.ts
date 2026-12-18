import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, Router, convertToParamMap } from '@angular/router';
import { of } from 'rxjs';
import { AttachedCableResponse, OltPortResponse, OltResponse } from '../../core/api/api-types';
import { FiberInfo } from '../../core/network/box-interior';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { NetworkMapState } from '../../core/network/network-map-state';
import { MapReturnService } from '../../core/services/map-return';
import { SpliceBoardComponent } from '../box-splices/splice-board';
import { OltSheetStore } from '../network-map/olt-sheet/olt-sheet-store';
import { OltLinksPage } from './olt-links-page';

const OLT: OltResponse = { id: 'o1', name: 'OLT-CENTRO', usageStatus: 'ACTIVE', location: { latitude: -5.8, longitude: -35.2 } };
const PORTS: OltPortResponse[] = [
  { id: 'p1', slotNumber: 1, portNumber: 1, status: 'OCCUPIED', fiberId: 'f1', fiberEnd: 'A' },
  { id: 'p2', slotNumber: 1, portNumber: 2, status: 'FREE' },
];
const CABLES: AttachedCableResponse[] = [{ cableId: 'c1', name: 'AL-01', attachmentRole: 'START' }];
const fiber = (id: string, n: number, color: FiberInfo['color']): FiberInfo => ({
  id,
  cableId: 'c1',
  cableName: 'AL-01',
  tubeNumber: 1,
  tubeColor: 'GREEN',
  numberInTube: n,
  absoluteNumber: n,
  color,
  status: 'AVAILABLE',
  ends: [],
});

function fakeStore(ports = PORTS, cables = CABLES) {
  return {
    state: signal('ready'),
    ports: signal(ports),
    cables: signal(cables),
    fiberIndex: signal(new Map([['f1', fiber('f1', 1, 'GREEN')], ['f2', fiber('f2', 2, 'YELLOW')]])),
    saving: signal(false),
    open: vi.fn(),
    reload: vi.fn(),
    setPortFiber: vi.fn(),
  };
}

function render(options: { canEdit?: boolean; store?: ReturnType<typeof fakeStore> } = {}) {
  const store = options.store ?? fakeStore();
  const router = { navigate: vi.fn(() => Promise.resolve(true)) };
  const repository = { olts: signal([OLT]), findOlt: (id: string) => (id === 'o1' ? OLT : undefined), load: vi.fn() };
  TestBed.configureTestingModule({
    imports: [OltLinksPage],
    providers: [
      { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ oltId: 'o1' })) } },
      { provide: Router, useValue: router },
      { provide: NetworkMapState, useValue: { canEdit: signal(options.canEdit ?? true), selection: signal(null) } },
      { provide: NetworkMapRepository, useValue: repository },
    ],
  });
  TestBed.overrideComponent(OltLinksPage, { set: { providers: [{ provide: OltSheetStore, useValue: store }] } });
  const fixture = TestBed.createComponent(OltLinksPage);
  fixture.detectChanges();
  fixture.detectChanges();
  return { fixture, store, router, mapReturn: TestBed.inject(MapReturnService) };
}

type Fixture = ComponentFixture<OltLinksPage>;
const root = (fixture: Fixture) => fixture.nativeElement as HTMLElement;
const text = (fixture: Fixture) => (root(fixture).textContent ?? '').replace(/\s+/g, ' ');
const board = (fixture: Fixture): SpliceBoardComponent =>
  fixture.debugElement.query(By.directive(SpliceBoardComponent)).componentInstance;
const row = (fixture: Fixture, key: string) =>
  [...board(fixture).leftRows(), ...board(fixture).rightRows()].find((item) => item.key === key)!;

function drop(fixture: Fixture, from: string, to: string): void {
  board(fixture).dropOn.emit({ from: row(fixture, from), to: row(fixture, to) });
  fixture.detectChanges();
}

function finish(store: ReturnType<typeof fakeStore>, error: string | null): void {
  (store.setPortFiber.mock.calls.at(-1)!.at(-1) as (error: string | null) => void)(error);
}

describe('OltLinksPage', { timeout: 30000 }, () => {
  it('abre a OLT do endereço com as portas da placa 1 e o primeiro cabo', () => {
    const { fixture, store } = render();
    expect(store.open).toHaveBeenCalledWith('o1');
    expect(root(fixture).querySelector('header')?.textContent).toContain('OLT-CENTRO');
    expect(board(fixture).leftRows().map((item) => item.label)).toEqual(['PON 1', 'PON 2']);
    expect(board(fixture).rightRows().map((item) => item.label)).toEqual(['Verde', 'Amarelo']);
    expect(text(fixture)).toContain('1 de 2 portas ligadas');
  });

  it('arrastar uma fibra livre até uma porta livre liga, com Desfazer', () => {
    const { fixture, store } = render();
    drop(fixture, 'f:f2', 'o:p2');
    expect(store.setPortFiber).toHaveBeenCalledWith(PORTS[1], { fiberId: 'f2', fiberEnd: 'A' }, expect.any(Function));
    finish(store, null);
    fixture.detectChanges();
    expect(text(fixture)).toContain('Amarelo 2 ligada à PON 2.');
    (root(fixture).querySelector('[data-action="desfazer"]') as HTMLElement).click();
    expect(store.setPortFiber).toHaveBeenLastCalledWith(PORTS[1], null, expect.any(Function));
  });

  it('recusa soltar numa porta que já tem fibra', () => {
    const { fixture, store } = render();
    drop(fixture, 'f:f2', 'o:p1');
    expect(store.setPortFiber).not.toHaveBeenCalled();
    expect(text(fixture)).toContain('PON 1 já está ligada.');
  });

  it('mostra o erro do servidor', () => {
    const { fixture, store } = render();
    drop(fixture, 'o:p2', 'f:f2');
    finish(store, 'Esta ponta da fibra já está ligada.');
    fixture.detectChanges();
    expect(text(fixture)).toContain('Esta ponta da fibra já está ligada.');
  });

  it('tocar numa porta ligada oferece Desligar', () => {
    const { fixture, store } = render();
    board(fixture).rowTap.emit(row(fixture, 'o:p1'));
    fixture.detectChanges();
    expect(text(fixture)).toContain('PON 1 → AL-01, Verde 1');
    (root(fixture).querySelector('[data-action="desligar"]') as HTMLElement).click();
    expect(store.setPortFiber).toHaveBeenCalledWith(PORTS[0], null, expect.any(Function));
    finish(store, null);
    fixture.detectChanges();
    expect(text(fixture)).toContain('PON 1 desligada.');
  });

  it('quem só vê não liga nem desliga', () => {
    const { fixture, store } = render({ canEdit: false });
    drop(fixture, 'f:f2', 'o:p2');
    board(fixture).rowTap.emit(row(fixture, 'o:p1'));
    fixture.detectChanges();
    expect(store.setPortFiber).not.toHaveBeenCalled();
    expect(root(fixture).querySelector('[data-action="desligar"]')).toBeNull();
  });

  it('sem portas ou sem cabo com fibras explica o que falta', () => {
    const { fixture } = render({ store: fakeStore([], []) });
    expect(text(fixture)).toContain('Esta OLT ainda não tem portas PON.');
    expect(text(fixture)).toContain('Nenhum cabo com fibras sai desta OLT.');
  });

  it('voltar leva ao mapa com a OLT selecionada', () => {
    const { fixture, router, mapReturn } = render();
    const request = vi.spyOn(mapReturn, 'request');
    (root(fixture).querySelector('[data-action="voltar"]') as HTMLElement).click();
    expect(request).toHaveBeenCalledWith({ type: 'element', key: 'olt:o1' }, true);
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});
