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

  it('fecha com 1:8 por padrão', () => {
    const { el, dialogRef } = render();
    expect(el.textContent).toContain('Conectorizado');
    el.querySelector<HTMLButtonElement>('[data-action="adicionar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith({ ratio: 'RATIO_1_8' });
  });

  it('a divisão escolhida vai no resultado', () => {
    const { el, fixture, dialogRef } = render();
    const select = el.querySelector<HTMLSelectElement>('select')!;
    select.value = 'RATIO_1_16';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    el.querySelector<HTMLButtonElement>('[data-action="adicionar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith({ ratio: 'RATIO_1_16' });
  });

  it('Cancelar fecha sem resultado', () => {
    const { el, dialogRef } = render();
    el.querySelector<HTMLButtonElement>('[data-action="cancelar"]')!.click();
    expect(dialogRef.close).toHaveBeenCalledWith();
  });
});
