import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { PlatformUserResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { NotificationService } from '../../core/services/notification';
import { PeopleStore } from './people-store';

const eva: PlatformUserResponse = {
  id: 'u1', name: 'Eva Lima', email: 'eva@norte.com', active: true, platformAdmin: false, memberships: [],
};
const joao: PlatformUserResponse = {
  id: 'u2', name: 'João Araújo', email: 'joao@sul.com', active: true, platformAdmin: false, memberships: [],
};

function setup() {
  const api = {
    accounts: vi.fn(() => of([eva, joao])),
    setAccountActive: vi.fn(() => of({ ...eva, active: false })),
  };
  const notifications = { success: vi.fn(), apiError: vi.fn((error: unknown) => parseApiError(error)) };
  TestBed.configureTestingModule({
    providers: [PeopleStore, { provide: PlatformApi, useValue: api }, { provide: NotificationService, useValue: notifications }],
  });
  return { store: TestBed.inject(PeopleStore), api, notifications };
}

describe('PeopleStore', () => {
  it('carrega as contas', () => {
    const { store } = setup();
    store.load();
    expect(store.visible()).toEqual([eva, joao]);
    expect(store.loading()).toBe(false);
  });

  it('busca por nome ou e-mail, sem diferenciar maiúsculas nem acentos', () => {
    const { store } = setup();
    store.load();
    store.query.set('ARAUJO');
    expect(store.visible()).toEqual([joao]);
    store.query.set('norte.com');
    expect(store.visible()).toEqual([eva]);
  });

  it('erro ao carregar guarda a mensagem', () => {
    const { store, api } = setup();
    api.accounts.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 0 })));
    store.load();
    expect(store.visible()).toEqual([]);
    expect(store.loadError()).toContain('Não foi possível conectar');
  });

  it('bloquear avisa e recarrega; desbloquear avisa como desbloqueada', () => {
    const { store, api, notifications } = setup();
    store.setActive(eva, false);
    expect(api.setAccountActive).toHaveBeenCalledWith('u1', false);
    expect(notifications.success).toHaveBeenCalledWith('Conta de Eva Lima bloqueada.');
    expect(api.accounts).toHaveBeenCalledTimes(1);
    store.setActive({ ...eva, active: false }, true);
    expect(notifications.success).toHaveBeenCalledWith('Conta de Eva Lima desbloqueada.');
  });

  it('erro ao bloquear mostra o aviso e libera a linha', () => {
    const { store, api, notifications } = setup();
    api.setAccountActive.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 409 })));
    store.setActive(eva, false);
    expect(notifications.apiError).toHaveBeenCalled();
    expect(store.busyId()).toBeNull();
  });
});
