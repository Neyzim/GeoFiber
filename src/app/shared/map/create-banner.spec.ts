import { TestBed } from '@angular/core/testing';
import { CreateBannerComponent } from './create-banner';

function render(label: string, finish: 'none' | 'disabled' | 'ready' = 'none') {
  const fixture = TestBed.createComponent(CreateBannerComponent);
  fixture.componentRef.setInput('label', label);
  if (finish !== 'none') {
    fixture.componentRef.setInput('canFinish', finish === 'ready');
  }
  fixture.detectChanges();
  return fixture;
}

describe('CreateBannerComponent', { timeout: 20000 }, () => {
  it('mostra "Criar CTO"', () => {
    const root = render('CTO').nativeElement as HTMLElement;
    expect(root.querySelector('[data-action="reabrir"]')?.textContent).toContain('Criar CTO');
  });

  it('tocar na faixa reabre a escolha do tipo', () => {
    const fixture = render('CTO');
    let reopened = 0;
    fixture.componentInstance.reopen.subscribe(() => reopened++);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-action="reabrir"]')!.click();
    expect(reopened).toBe(1);
  });

  it('o X encerra a criação', () => {
    const fixture = render('cabo de distribuição');
    let cancelled = 0;
    fixture.componentInstance.cancel.subscribe(() => cancelled++);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Encerrar criação"]')!.click();
    expect(cancelled).toBe(1);
  });

  it('sem "Concluir" quando a criação termina com um clique só', () => {
    const root = render('CTO').nativeElement as HTMLElement;
    expect(root.querySelector('[data-action="concluir"]')).toBeNull();
  });

  it('"Concluir" desligado até haver o que concluir', () => {
    const root = render('cabo de distribuição', 'disabled').nativeElement as HTMLElement;
    expect(root.querySelector<HTMLButtonElement>('[data-action="concluir"]')?.disabled).toBe(true);
  });

  it('"Concluir" termina o traçado', () => {
    const fixture = render('cabo de distribuição', 'ready');
    let finished = 0;
    fixture.componentInstance.finish.subscribe(() => finished++);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('[data-action="concluir"]')!;
    expect(button.textContent).toContain('Concluir');
    button.click();
    expect(finished).toBe(1);
  });
});
