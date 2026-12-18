import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { PonModuleResponse } from '../../core/api/api-types';
import { PonModuleApi } from '../../core/api/resources/pon-module-api';
import { NotificationService } from '../../core/services/notification';
import { PonModuleDialogComponent } from './pon-module-dialog';

const cPlus: PonModuleResponse = {
  id: 'm1', name: 'GPON C+', technology: 'GPON', budgetClass: 'C_PLUS', txPowerDbm: 3, onuSensitivityDbm: -30, portCount: 0,
};

function render(data: { module?: PonModuleResponse } = {}) {
  const api = { create: vi.fn((body: unknown) => of({ id: 'novo', ...(body as object) })), update: vi.fn((_id: string, body: unknown) => of(body)) };
  const ref = { close: vi.fn() };
  const notifications = { apiError: vi.fn() };
  TestBed.configureTestingModule({
    imports: [PonModuleDialogComponent],
    providers: [
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: ref },
      { provide: PonModuleApi, useValue: api },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  const fixture = TestBed.createComponent(PonModuleDialogComponent);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const type = (selector: string, value: string) => {
    const input = root.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  return { fixture, root, api, ref, notifications, type };
}

describe('PonModuleDialogComponent', { timeout: 20000 }, () => {
  it('cadastra com GPON C+ já escolhido e os valores informados', () => {
    const { root, api, ref, type } = render();
    type('[data-field="name"]', 'Huawei C+ 4 dBm');
    type('[data-field="tx"]', '4');
    root.querySelector<HTMLElement>('[data-action="gravar"]')!.click();
    expect(api.create).toHaveBeenCalledWith({
      name: 'Huawei C+ 4 dBm', technology: 'GPON', budgetClass: 'C_PLUS', txPowerDbm: 4, onuSensitivityDbm: -30,
    });
    expect(ref.close).toHaveBeenCalled();
  });

  it('trocar a tecnologia troca as classes e os valores de referência', () => {
    const { fixture, root } = render();
    fixture.componentInstance['setTechnology']('XGS_PON');
    fixture.detectChanges();
    expect(fixture.componentInstance['classes']().map((item: { label: string }) => item.label)).toEqual(['N1', 'N2', 'E1']);
    expect(root.querySelector<HTMLInputElement>('[data-field="tx"]')!.value).toBe('2');
    expect(root.querySelector<HTMLInputElement>('[data-field="sensitivity"]')!.value).toBe('-28');
  });

  it('edita o módulo recebido', () => {
    const { root, api, type } = render({ module: cPlus });
    expect(root.querySelector<HTMLInputElement>('[data-field="name"]')!.value).toBe('GPON C+');
    type('[data-field="tx"]', '3,5');
    root.querySelector<HTMLElement>('[data-action="gravar"]')!.click();
    expect(api.update).toHaveBeenCalledWith('m1', expect.objectContaining({ txPowerDbm: 3.5 }));
  });

  it('valores fora da faixa não deixam gravar', () => {
    const { root, api, type } = render();
    type('[data-field="name"]', 'Errado');
    type('[data-field="sensitivity"]', '-5');
    expect(root.textContent).toContain('Sensibilidade entre -40 e -10 dBm.');
    expect(root.querySelector<HTMLButtonElement>('[data-action="gravar"]')!.disabled).toBe(true);
    expect(api.create).not.toHaveBeenCalled();
  });

  it('erro do servidor avisa e mantém aberto', () => {
    const { root, api, ref, notifications, type } = render();
    api.create.mockReturnValueOnce(throwError(() => new Error('nome repetido')));
    type('[data-field="name"]', 'GPON C+');
    root.querySelector<HTMLElement>('[data-action="gravar"]')!.click();
    expect(notifications.apiError).toHaveBeenCalled();
    expect(ref.close).not.toHaveBeenCalled();
  });
});
