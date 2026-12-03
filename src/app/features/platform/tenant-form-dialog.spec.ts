import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { TenantAdminResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { NotificationService } from '../../core/services/notification';
import { TenantFormDialogComponent, TenantFormDialogData } from './tenant-form-dialog';

const norte: TenantAdminResponse = {
  id: 't1', name: 'Fibra Norte', kind: 'STANDARD', active: true, memberCount: 1, elementCount: 0,
};

function setup(data: TenantFormDialogData = {}) {
  const close = vi.fn();
  const api = { create: vi.fn(() => of(norte)), update: vi.fn(() => of({ ...norte, name: 'Fibra Norte Sul' })) };
  const notifications = { apiError: vi.fn((error: unknown) => parseApiError(error)), success: vi.fn() };
  TestBed.configureTestingModule({
    imports: [TenantFormDialogComponent],
    providers: [
      { provide: MatDialogRef, useValue: { close, disableClose: false } },
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: PlatformApi, useValue: api },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  const fixture = TestBed.createComponent(TenantFormDialogComponent);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, component: fixture.componentInstance, close, api, notifications, root };
}

describe('TenantFormDialogComponent', { timeout: 20000 }, () => {
  it('novo provedor exige o primeiro administrador', () => {
    const { component, api } = setup();
    component.form.patchValue({ name: 'Fibra Norte' });
    component.submit();
    expect(api.create).not.toHaveBeenCalled();
  });

  it('cria o provedor com o primeiro administrador, avisa e fecha', () => {
    const { component, api, close, notifications } = setup();
    component.form.patchValue({
      name: ' Fibra Norte ', adminName: 'Ana', adminEmail: 'ana@norte.com', adminPassword: 'senha-com-dez',
    });
    component.submit();
    expect(api.create).toHaveBeenCalledWith({
      name: 'Fibra Norte',
      admin: { name: 'Ana', email: 'ana@norte.com', password: 'senha-com-dez' },
    });
    expect(notifications.success).toHaveBeenCalledWith('Provedor Fibra Norte criado.');
    expect(close).toHaveBeenCalledWith(norte);
  });

  it('renomear mostra só o nome e envia só o nome', () => {
    const { component, api, close, root } = setup({ tenant: norte });
    expect(root.querySelector('input[type="email"]')).toBeNull();
    expect(component.form.controls.name.value).toBe('Fibra Norte');
    component.form.patchValue({ name: 'Fibra Norte Sul' });
    component.submit();
    expect(api.update).toHaveBeenCalledWith('t1', { name: 'Fibra Norte Sul' });
    expect(close).toHaveBeenCalled();
  });

  it('erro do servidor mantém o diálogo aberto', () => {
    const { component, api, close, notifications } = setup();
    api.create.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })));
    component.form.patchValue({
      name: 'Fibra Norte', adminName: 'Ana', adminEmail: 'ana@norte.com', adminPassword: 'senha-com-dez',
    });
    component.submit();
    expect(notifications.apiError).toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
  });
});
