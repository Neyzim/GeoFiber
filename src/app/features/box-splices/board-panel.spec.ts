import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PortCell } from '../../core/network/port-board';
import { BoardPanelComponent, PanelView } from './board-panel';

const OCCUPIED: PortCell = {
  id: 'p3',
  number: 3,
  state: 'occupied',
  reason: null,
  source: { kind: 'splitter', splitterId: 'sp1', output: 3 },
  customer: { id: 'k1', name: 'Maria', address: 'Rua A, 10', contractCode: 'C-77', status: 'ACTIVE', servicePortId: 'p3' },
};

describe('BoardPanelComponent', { timeout: 20000 }, () => {
  let fixture: ComponentFixture<BoardPanelComponent>;

  function render(view: PanelView, canEdit = true) {
    TestBed.configureTestingModule({ imports: [BoardPanelComponent] });
    fixture = TestBed.createComponent(BoardPanelComponent);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('canEdit', canEdit);
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => (el().textContent ?? '').replace(/\s+/g, ' ');
  const button = (action: string) => el().querySelector<HTMLButtonElement>(`[data-action="${action}"]`);

  it('escolhido mostra o título e Cancelar', () => {
    render({ kind: 'armed', title: 'Verde 1 do CABO-01 escolhida', text: 'Toque na fibra da outra coluna.' });
    expect(text()).toContain('Verde 1 do CABO-01 escolhida');
    let cancels = 0;
    fixture.componentInstance.cancel.subscribe(() => cancels++);
    button('cancelar')!.click();
    expect(cancels).toBe(1);
  });

  it('detalhe da emenda: fibras, perda, lugar, Desfazer fusão e Concluir', () => {
    render({ kind: 'splice', spliceId: 's1', from: 'CABO-01 Verde 1', to: 'CABO-02 Azul 4', loss: 'Perda não informada', place: 'Bandeja 1, posição 2' });
    expect(text()).toContain('CABO-01 Verde 1');
    expect(text()).toContain('CABO-02 Azul 4');
    expect(text()).toContain('Perda não informada');
    expect(text()).toContain('Bandeja 1, posição 2');
    const events: string[] = [];
    fixture.componentInstance.undoSplice.subscribe(() => events.push('undo'));
    fixture.componentInstance.done.subscribe(() => events.push('done'));
    fixture.componentInstance.trace.subscribe(() => events.push('trace'));
    button('desfazer-fusao')!.click();
    button('concluir')!.click();
    button('rastrear')!.click();
    expect(events).toEqual(['undo', 'done', 'trace']);
  });

  it('porta ocupada: cliente, Liberar e Abrir ficha', () => {
    render({ kind: 'port', cell: OCCUPIED });
    expect(text()).toContain('Maria');
    expect(text()).toContain('Rua A, 10');
    expect(text()).toContain('C-77');
    expect(text()).toContain('Ativo');
    const events: string[] = [];
    fixture.componentInstance.release.subscribe(() => events.push('release'));
    fixture.componentInstance.openCustomer.subscribe(() => events.push('open'));
    button('liberar')!.click();
    button('abrir-cliente')!.click();
    expect(events).toEqual(['release', 'open']);
  });

  it('só leitura esconde Desfazer fusão e Liberar', () => {
    render({ kind: 'splice', spliceId: 's1', from: 'a', to: 'b', loss: '0,05 dB', place: 'Bandeja 1' }, false);
    expect(button('desfazer-fusao')).toBeNull();
    fixture.componentRef.setInput('view', { kind: 'port', cell: OCCUPIED });
    fixture.detectChanges();
    expect(button('liberar')).toBeNull();
    expect(button('abrir-cliente')).not.toBeNull();
  });
});
