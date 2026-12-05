import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WaitingCustomer } from '../../core/network/port-board';
import { WaitingListComponent } from './waiting-list';

const ITEMS: WaitingCustomer[] = [
  {
    customer: { id: 'k1', name: 'Maria da Silva', address: 'Rua A, 10', status: 'ACTIVE' },
    initials: 'MS',
    distanceMeters: 80,
  },
  { customer: { id: 'k2', name: 'Ana', status: 'ACTIVE' }, initials: 'A', distanceMeters: 200 },
];

describe('WaitingListComponent', { timeout: 20000 }, () => {
  let fixture: ComponentFixture<WaitingListComponent>;

  function render(items: WaitingCustomer[], canEdit = true) {
    TestBed.configureTestingModule({ imports: [WaitingListComponent] });
    fixture = TestBed.createComponent(WaitingListComponent);
    fixture.componentRef.setInput('items', items);
    fixture.componentRef.setInput('canEdit', canEdit);
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;
  const items = () => Array.from(el().querySelectorAll<HTMLElement>('[data-waiting]'));

  it('mostra as iniciais, o nome e o endereço', () => {
    render(ITEMS);
    expect(items().length).toBe(2);
    expect(items()[0].textContent).toContain('MS');
    expect(items()[0].textContent).toContain('Maria da Silva');
    expect(items()[0].textContent).toContain('Rua A, 10');
    expect(items()[1].textContent).toContain('Ana');
  });

  it('pointerdown emite pick e o clique emite tapItem', () => {
    render(ITEMS);
    const picks: string[] = [];
    const taps: string[] = [];
    fixture.componentInstance.pick.subscribe(({ item }) => picks.push(item.customer.id ?? ''));
    fixture.componentInstance.tapItem.subscribe((item) => taps.push(item.customer.id ?? ''));
    items()[0].dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    items()[1].click();
    expect(picks).toEqual(['k1']);
    expect(taps).toEqual(['k2']);
  });

  it('lista vazia mostra a frase', () => {
    render([]);
    expect(el().textContent).toContain('Nenhum cliente esperando perto desta CTO.');
  });

  it('só leitura: sem alça de arrastar e sem pick', () => {
    render(ITEMS, false);
    expect(el().querySelector('[data-grip]')).toBeNull();
    const picks: unknown[] = [];
    fixture.componentInstance.pick.subscribe((value) => picks.push(value));
    items()[0].dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    expect(picks).toEqual([]);
  });

  it('item armado ganha a classe', () => {
    render(ITEMS);
    fixture.componentRef.setInput('armedId', 'k2');
    fixture.detectChanges();
    expect(items()[1].classList).toContain('is-armed');
  });
});
