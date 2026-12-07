import { TestBed } from '@angular/core/testing';
import { HistoryBannerComponent } from './history-banner';

describe('HistoryBannerComponent', { timeout: 20000 }, () => {
  function render(text: string) {
    const fixture = TestBed.createComponent(HistoryBannerComponent);
    fixture.componentRef.setInput('text', text);
    fixture.detectChanges();
    return fixture;
  }

  it('mostra o texto', () => {
    const root = render('Onde ficava CABO-07 · exclusão em 06/12 14:32').nativeElement as HTMLElement;
    expect(root.textContent).toContain('Onde ficava CABO-07 · exclusão em 06/12 14:32');
  });

  it('o botão Fechar emite closed', () => {
    const fixture = render('x');
    let closed = 0;
    fixture.componentInstance.closed.subscribe(() => closed++);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Fechar o histórico no mapa"]')!.click();
    expect(closed).toBe(1);
  });
});
