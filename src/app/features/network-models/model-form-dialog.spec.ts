import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ModelFormDialogComponent, ModelFormDialogData } from './model-form-dialog';

function setup(data: ModelFormDialogData) {
  const close = vi.fn();
  TestBed.configureTestingModule({
    imports: [ModelFormDialogComponent],
    providers: [
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: { close } },
    ],
  });
  const fixture = TestBed.createComponent(ModelFormDialogComponent);
  fixture.detectChanges();
  return { fixture, close };
}

function submit(fixture: ReturnType<typeof setup>['fixture']): void {
  (fixture.nativeElement as HTMLElement).querySelector('form')!.dispatchEvent(new Event('submit'));
}

describe('ModelFormDialogComponent', () => {
  it('modelo de CTO pode dizer quantas bandejas cabem', () => {
    const { fixture, close } = setup({ kind: 'cto' });
    const text = ((fixture.nativeElement as HTMLElement).textContent ?? '').replace(/\s+/g, ' ');
    expect(text).toContain('Quantas bandejas cabem (opcional)');
    fixture.componentInstance.form.patchValue({ name: 'CTO 1x8', trayCapacity: 1 });
    submit(fixture);
    expect(close).toHaveBeenCalledWith(expect.objectContaining({ kind: 'cto', trayCapacity: 1 }));
  });

  it('modelo de CTO sem bandejas não guarda o campo', () => {
    const { fixture, close } = setup({ kind: 'cto' });
    fixture.componentInstance.form.patchValue({ name: 'CTO 1x8' });
    submit(fixture);
    expect(close.mock.calls[0][0]).not.toHaveProperty('trayCapacity');
  });
});
