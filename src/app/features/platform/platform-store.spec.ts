import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { TenantAdminResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { NotificationService } from '../../core/services/notification';
import { PlatformStore } from './platform-store';

const norte: TenantAdminResponse = {
  id: 't1', name: 'Fibra Norte', kind: 'STANDARD', active: true, memberCount: 3, elementCount: 40,
};

function setup() {
  const api = {
    list: vi.fn(() => of([norte])),
    update: vi.fn(() => of({ ...norte, active: false })),
  };
  const notifications = { success: vi.fn(), apiError: vi.fn((error: unknown) => parseApiError(error)) };
  TestBed.configureTestingModule({
    providers: [
      PlatformStore,
      { provide: PlatformApi, useValue: api },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  return { store: TestBed.inject(PlatformStore), api, notifications };
}

describe('PlatformStore', () => {
  it('carrega os provedores', () => {
    const { store } = setup();
    store.load();
    expect(store.tenants()).toEqual([norte]);
    expect(store.loading()).toBe(false);
  });

  it('erro ao carregar limpa a lista e guarda a mensagem', () => {
    const { store, api } = setup();
    api.list.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })));
    store.load();
    expect(store.tenants()).toEqual([]);
    expect(store.loadError()).toContain('Não foi possível conectar');
  });

  it('desativa com aviso e recarrega', () => {
    const { store, api, notifications } = setup();
    store.setActive(norte, false);
    expect(api.update).toHaveBeenCalledWith('t1', { active: false });
    expect(notifications.success).toHaveBeenCalledWith('Fibra Norte desativado.');
    expect(api.list).toHaveBeenCalledTimes(1);
  });

  it('reativar avisa como reativado', () => {
    const { store, notifications } = setup();
    store.setActive({ ...norte, active: false }, true);
    expect(notifications.success).toHaveBeenCalledWith('Fibra Norte reativado.');
  });

  it('erro na troca mostra o aviso e libera a linha', () => {
    const { store, api, notifications } = setup();
    api.update.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 404 })));
    store.setActive(norte, false);
    expect(notifications.apiError).toHaveBeenCalled();
    expect(store.busyId()).toBeNull();
  });
});
