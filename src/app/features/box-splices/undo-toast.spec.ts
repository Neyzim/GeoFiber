import { ComponentFixture, TestBed } from '@angular/core/testing';
import { UNDO_MS, UndoToastComponent } from './undo-toast';

describe('UndoToastComponent', { timeout: 20000 }, () => {
  let fixture: ComponentFixture<UndoToastComponent>;

  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  function render(message: { id: number; text: string; kind: 'ok' | 'error'; canUndo: boolean } | null) {
    TestBed.configureTestingModule({ imports: [UndoToastComponent] });
    fixture = TestBed.createComponent(UndoToastComponent);
    fixture.componentRef.setInput('message', message);
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;

  it('mostra o texto num status educado e o Desfazer emite undo', () => {
    render({ id: 1, text: 'Emenda registrada', kind: 'ok', canUndo: true });
    const status = el().querySelector('[role="status"]')!;
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.textContent).toContain('Emenda registrada');
    let undos = 0;
    fixture.componentInstance.undo.subscribe(() => undos++);
    el().querySelector<HTMLButtonElement>('[data-action="desfazer"]')!.click();
    expect(undos).toBe(1);
  });

  it('some depois de 2,8 s', () => {
    render({ id: 1, text: 'Emenda registrada', kind: 'ok', canUndo: true });
    let expired = 0;
    fixture.componentInstance.expired.subscribe(() => expired++);
    vi.advanceTimersByTime(UNDO_MS - 10);
    expect(expired).toBe(0);
    vi.advanceTimersByTime(20);
    expect(expired).toBe(1);
    expect(UNDO_MS).toBe(2800);
  });

  it('erro sem Desfazer', () => {
    render({ id: 2, text: 'A porta já está ocupada.', kind: 'error', canUndo: false });
    expect(el().querySelector('[data-action="desfazer"]')).toBeNull();
    expect(el().querySelector('.toast')!.classList).toContain('toast--error');
  });

  it('sem mensagem não mostra nada', () => {
    render(null);
    expect(el().querySelector('.toast')).toBeNull();
  });
});
