import { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { PortLossDialogComponent, PortLossDialogData, SharesDialogComponent, SharesDialogData } from './splitter-loss-dialogs';

function render<T>(component: Type<T>, data: unknown) {
  const dialogRef = { close: vi.fn() };
  TestBed.configureTestingModule({
    imports: [component],
    providers: [
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: MAT_DIALOG_DATA, useValue: data },
    ],
  });
  const fixture = TestBed.createComponent(component);
  fixture.detectChanges();
  return { fixture, dialogRef, el: fixture.nativeElement as HTMLElement };
}

function click(el: HTMLElement, selector: string): void {
  el.querySelector<HTMLButtonElement>(selector)!.click();
}

describe('SharesDialogComponent', { timeout: 20000 }, () => {
  const data: SharesDialogData = { name: 'Splitter 1:2 (desbalanceado)', ratio: 'RATIO_1_2', shares: [] };

  it('abre com a proporção atual e devolve a escolhida', () => {
    const { el, dialogRef } = render(SharesDialogComponent, { ...data, shares: [20, 80] });
    expect(el.textContent).toContain('Splitter 1:2 (desbalanceado)');
    expect(el.querySelector<HTMLSelectElement>('[data-share-preset]')!.value).toBe('20');
    click(el, '[data-action="gravar"]');
    expect(dialogRef.close).toHaveBeenCalledWith([20, 80]);
  });

  it('desbalanceado antigo, sem proporção: começa em 10/90', () => {
    const { el, dialogRef } = render(SharesDialogComponent, data);
    click(el, '[data-action="gravar"]');
    expect(dialogRef.close).toHaveBeenCalledWith([10, 90]);
  });

  it('Gravar desligado enquanto as porcentagens não somam 100', () => {
    const { el, fixture } = render(SharesDialogComponent, { ...data, ratio: 'RATIO_1_4' });
    const first = el.querySelector<HTMLInputElement>('[data-share-input="0"]')!;
    first.value = '40';
    first.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector<HTMLButtonElement>('[data-action="gravar"]')!.disabled).toBe(true);
  });
});

describe('PortLossDialogComponent', { timeout: 20000 }, () => {
  const data: PortLossDialogData = { title: 'Saída 1 · 10%', current: null, defaultLoss: 10.5 };

  it('mostra o padrão e grava o valor do fabricante', () => {
    const { el, fixture, dialogRef } = render(PortLossDialogComponent, data);
    expect(el.textContent).toContain('Padrão: 10,5 dB');
    const input = el.querySelector<HTMLInputElement>('[data-loss]')!;
    input.value = '9,8';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click(el, '[data-action="gravar"]');
    expect(dialogRef.close).toHaveBeenCalledWith({ attenuationDb: 9.8 });
  });

  it('em branco volta ao padrão', () => {
    const { el, fixture, dialogRef } = render(PortLossDialogComponent, { ...data, current: 9.8 });
    const input = el.querySelector<HTMLInputElement>('[data-loss]')!;
    expect(input.value).toBe('9.8');
    input.value = '';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click(el, '[data-action="gravar"]');
    expect(dialogRef.close).toHaveBeenCalledWith({ attenuationDb: null });
  });

  it('sem padrão (desbalanceado sem proporção) e valor inválido', () => {
    const { el, fixture } = render(PortLossDialogComponent, { ...data, defaultLoss: null });
    expect(el.textContent).toContain('Sem padrão: informe a proporção do splitter');
    const input = el.querySelector<HTMLInputElement>('[data-loss]')!;
    input.value = '-1';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.querySelector<HTMLButtonElement>('[data-action="gravar"]')!.disabled).toBe(true);
  });
});
