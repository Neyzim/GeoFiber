import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BoardHelpComponent } from './board-help';

describe('BoardHelpComponent', { timeout: 20000 }, () => {
  let fixture: ComponentFixture<BoardHelpComponent>;

  function render(tab: 'fusoes' | 'portas', canEdit = true) {
    TestBed.configureTestingModule({ imports: [BoardHelpComponent] });
    fixture = TestBed.createComponent(BoardHelpComponent);
    fixture.componentRef.setInput('tab', tab);
    fixture.componentRef.setInput('canEdit', canEdit);
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;
  const text = () => (el().textContent ?? '').replace(/\s+/g, ' ');

  it('fusões: "?" com a dica e a legenda de 12 cores', () => {
    render('fusoes');
    const button = el().querySelector<HTMLButtonElement>('[data-action="ajuda"]')!;
    expect(button.getAttribute('aria-label')).toBe('Como usar esta tela');
    expect(text()).toContain('Arraste uma fibra até a outra coluna para emendar, ou toque nas duas.');
    expect(el().querySelectorAll('app-fiber-dot').length).toBe(12);
  });

  it('portas: a dica dos clientes, sem legenda', () => {
    render('portas');
    expect(text()).toContain('Arraste um cliente até uma porta livre');
    expect(el().querySelectorAll('app-fiber-dot').length).toBe(0);
  });

  it('visualizador, fusões: a dica não fala em arrastar (RI-53)', () => {
    render('fusoes', false);
    expect(text()).toContain('Toque numa emenda para ver os detalhes.');
    expect(text()).not.toContain('Arraste');
  });

  it('visualizador, portas: a dica não fala em arrastar (RI-53)', () => {
    render('portas', false);
    expect(text()).toContain('Toque numa porta para ver os detalhes.');
    expect(text()).not.toContain('Arraste');
  });

  it('tocar no "?" abre e fecha (telas de toque)', () => {
    render('fusoes');
    const button = el().querySelector<HTMLButtonElement>('[data-action="ajuda"]')!;
    const help = el().querySelector('.help')!;
    expect(button.getAttribute('aria-expanded')).toBe('false');
    button.click();
    fixture.detectChanges();
    expect(help.classList).toContain('is-open');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    button.click();
    fixture.detectChanges();
    expect(help.classList).not.toContain('is-open');
  });
});
