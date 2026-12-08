import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { SplitterDialogComponent } from './splitter-dialog';

describe('SplitterDialogComponent', { timeout: 20000 }, () => {
  function render() {
    const dialogRef = { close: vi.fn() };
    TestBed.configureTestingModule({
      imports: [SplitterDialogComponent],
      providers: [{ provide: MatDialogRef, useValue: dialogRef }],
    });
    const fixture = TestBed.createComponent(SplitterDialogComponent);
    fixture.detectChanges();
    return { fixture, dialogRef, el: fixture.nativeElement as HTMLElement };
  }

  it('fecha com 1:8 e saídas para clientes por padrão, sem a palavra "conectorizado"', () => {
    const { el, dialogRef } = render();
    expect(el.textContent).toContain('Para onde vão as saídas?');
    expect(el.textContent?.toLowerCase()).not.toContain('conectorizado');
    el.querySelector<HTMLButtonElement>('[data-action="adicionar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith({ ratio: 'RATIO_1_8', connectorized: true });
  });

  it('saídas para fusões: o splitter não vira portas', () => {
    const { el, fixture, dialogRef } = render();
    const fusions = el.querySelector<HTMLInputElement>('input[value="fusoes"]')!;
    fusions.click();
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('[data-action="adicionar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith({ ratio: 'RATIO_1_8', connectorized: false });
  });

  it('a divisão escolhida vai no resultado', () => {
    const { el, fixture, dialogRef } = render();
    const select = el.querySelector<HTMLSelectElement>('select')!;
    select.value = 'RATIO_1_16';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('[data-action="adicionar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith({ ratio: 'RATIO_1_16', connectorized: true });
  });

  it('Cancelar fecha sem resultado', () => {
    const { el, dialogRef } = render();
    el.querySelector<HTMLButtonElement>('[data-action="cancelar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
