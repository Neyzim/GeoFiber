import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { PonModuleResponse } from '../../core/api/api-types';
import { PonModuleApi } from '../../core/api/resources/pon-module-api';
import { NotificationService } from '../../core/services/notification';
import { PonModulesStore } from './pon-modules-store';

const cPlus: PonModuleResponse = {
  id: 'm1', name: 'GPON C+', technology: 'GPON', budgetClass: 'C_PLUS', txPowerDbm: 3, onuSensitivityDbm: -30, portCount: 2,
};

function setup() {
  const api = { list: vi.fn(() => of([cPlus])), delete: vi.fn(() => of(undefined)) };
  const notifications = { success: vi.fn(), apiError: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      PonModulesStore,
      { provide: PonModuleApi, useValue: api },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  return { store: TestBed.inject(PonModulesStore), api, notifications };
}

describe('PonModulesStore', () => {
  it('carrega o catálogo', () => {
    const { store } = setup();
    store.load();
    expect(store.modules()).toEqual([cPlus]);
    expect(store.loading()).toBe(false);
  });

  it('erro ao carregar vira mensagem', () => {
    const { store, api } = setup();
    api.list.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })));
    store.load();
    expect(store.loadError()).toBeTruthy();
    expect(store.modules()).toEqual([]);
  });

  it('exclui e recarrega', () => {
    const { store, api, notifications } = setup();
    store.load();
    store.remove(cPlus);
    expect(api.delete).toHaveBeenCalledWith('m1');
    expect(notifications.success).toHaveBeenCalledWith('Módulo GPON C+ excluído.');
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it('falha ao excluir avisa e não recarrega', () => {
    const { store, api, notifications } = setup();
    api.delete.mockReturnValueOnce(throwError(() => new Error('em uso')));
    store.load();
    store.remove(cPlus);
    expect(notifications.apiError).toHaveBeenCalled();
    expect(api.list).toHaveBeenCalledTimes(1);
    expect(store.busyId()).toBeNull();
  });
});
