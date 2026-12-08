import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { MeResponse, TokenResponse } from '../api/api-types';
import { AppReload } from '../services/app-reload';
import { fakeJwt } from '../../../testing/auth-fixtures';
import { AuthApi } from './auth-api';
import { AuthSession } from './auth-session';

const T1 = fakeJwt({ sub: 'u1', role: 'MEMBER' });
const T2 = fakeJwt({ sub: 'u1', role: 'ADMIN' });
const T_TENANT = fakeJwt({ sub: 'u1', role: 'ADMIN', tid: 't1' });
const T_OTHER = fakeJwt({ sub: 'u1', role: 'MEMBER', tid: 't2' });
const T_PLATFORM = fakeJwt({ sub: 'u1', pa: true });
const ME: MeResponse = {
  id: 'u1',
  name: 'Ana Souza',
  email: 'ana@teste.com',
  platformAdmin: false,
  tenant: { id: 't1', name: 'Fibra Norte', kind: 'STANDARD', role: 'ADMIN' },
  tenants: [
    { id: 't1', name: 'Fibra Norte', kind: 'STANDARD', role: 'ADMIN' },
    { id: 't2', name: 'Fibra Sul', kind: 'STANDARD', role: 'MEMBER' },
  ],
};

function http(status: number, detail?: string) {
  return new HttpErrorResponse({ status, error: detail ? { status, detail } : null });
}

function setup() {
  const refreshes: Subject<TokenResponse>[] = [];
  const api = {
    login: vi.fn(() => of<TokenResponse>({ accessToken: T1, expiresIn: 900 })),
    refresh: vi.fn(() => {
      const subject = new Subject<TokenResponse>();
      refreshes.push(subject);
      return subject;
    }),
    logout: vi.fn(() => of(undefined as void)),
    me: vi.fn(() => of<MeResponse>(ME)),
    switchTenant: vi.fn(() => of<TokenResponse>({ accessToken: T_OTHER, expiresIn: 900 })),
    startDemo: vi.fn(() => of<TokenResponse>({ accessToken: T_TENANT, expiresIn: 900 })),
    changePassword: vi.fn(() => of<TokenResponse>({ accessToken: T2, expiresIn: 900 })),
  };
  const router = { url: '/caixas/b1/fusoes', navigate: vi.fn(() => Promise.resolve(true)) };
  const reload = { to: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthApi, useValue: api },
      { provide: Router, useValue: router },
      { provide: AppReload, useValue: reload },
    ],
  });
  const answer = (index: number, token: string, expiresIn = 900) => {
    refreshes[index].next({ accessToken: token, expiresIn });
    refreshes[index].complete();
  };
  const fail = (index: number, error: HttpErrorResponse) => refreshes[index].error(error);
  return { session: TestBed.inject(AuthSession), api, router, reload, answer, fail };
}

describe('AuthSession', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('start com refresh 200 entra, guarda o token e lê o papel; um só pedido', async () => {
    const { session, api, answer } = setup();
    const first = session.start();
    const second = session.start();
    answer(0, T1);
    expect(await first).toBe('signedIn');
    expect(await second).toBe('signedIn');
    expect(api.refresh).toHaveBeenCalledTimes(1);
    expect(session.token()).toBe(T1);
    expect(session.role()).toBe('MEMBER');
    expect(session.isAdmin()).toBe(false);
    expect(await session.start()).toBe('signedIn');
    expect(api.refresh).toHaveBeenCalledTimes(1);
  });

  it('ao entrar busca quem é: nome, provedor atual e os outros provedores', async () => {
    const { session, api, answer } = setup();
    const started = session.start();
    answer(0, T_TENANT);
    await started;
    expect(api.me).toHaveBeenCalledTimes(1);
    expect(session.userName()).toBe('Ana Souza');
    expect(session.tenant()?.name).toBe('Fibra Norte');
    expect(session.tenantId()).toBe('t1');
    expect(session.otherTenants().map((tenant) => tenant.name)).toEqual(['Fibra Sul']);
  });

  it('renovar o token não busca quem é de novo', async () => {
    const { session, api, answer } = setup();
    const started = session.start();
    answer(0, T_TENANT);
    await started;
    session.refresh().subscribe();
    answer(1, T_TENANT);
    expect(api.me).toHaveBeenCalledTimes(1);
  });

  it('a permissão de editar a rede segue o papel do token renovado', async () => {
    const { session, answer } = setup();
    const started = session.start();
    answer(0, T_OTHER);
    await started;
    expect(session.canEditNetwork()).toBe(true);
    session.refresh().subscribe();
    answer(1, fakeJwt({ sub: 'u1', role: 'VIEWER', tid: 't2' }));
    expect(session.canEditNetwork()).toBe(false);
  });

  it('falha em /auth/me não impede de entrar', async () => {
    const { session, api, answer } = setup();
    api.me.mockReturnValueOnce(throwError(() => http(500)));
    const started = session.start();
    answer(0, T_TENANT);
    expect(await started).toBe('signedIn');
    expect(session.userName()).toBeNull();
    expect(session.otherTenants()).toEqual([]);
  });

  it('login também busca quem é', () => {
    const { session, api } = setup();
    session.login('ana@teste.com', 'senha-da-ana').subscribe();
    expect(api.me).toHaveBeenCalledTimes(1);
    expect(session.userName()).toBe('Ana Souza');
  });

  it('dono da plataforma sem provedor vem do token', async () => {
    const { session, answer } = setup();
    const started = session.start();
    answer(0, T_PLATFORM);
    await started;
    expect(session.isPlatformAdmin()).toBe(true);
    expect(session.tenantId()).toBeNull();
  });

  it('trocar de provedor pede o novo token e recarrega o app do zero', async () => {
    const { session, api, reload, answer } = setup();
    const started = session.start();
    answer(0, T_TENANT);
    await started;
    session.switchTenant('t2').subscribe();
    expect(api.switchTenant).toHaveBeenCalledWith('t2');
    expect(session.token()).toBe(T_OTHER);
    expect(reload.to).toHaveBeenCalledWith('/');
  });

  it('trocar a senha guarda o token novo e continua na mesma tela', async () => {
    const { session, api, reload, answer } = setup();
    const started = session.start();
    answer(0, T1);
    await started;
    let done = false;
    session.changePassword('antiga-123', 'nova-12345').subscribe(() => (done = true));
    expect(api.changePassword).toHaveBeenCalledWith({ currentPassword: 'antiga-123', newPassword: 'nova-12345' });
    expect(done).toBe(true);
    expect(session.token()).toBe(T2);
    expect(reload.to).not.toHaveBeenCalled();
  });

  it('senha atual errada devolve a mensagem do servidor', () => {
    const { session, api } = setup();
    api.changePassword.mockReturnValueOnce(throwError(() => http(400, 'A senha atual não confere.')));
    let message = '';
    session.changePassword('x', 'nova-12345').subscribe({ error: (error: { message: string }) => (message = error.message) });
    expect(message).toBe('A senha atual não confere.');
  });

  it('troca com erro devolve a mensagem e não recarrega', async () => {
    const { session, api, reload } = setup();
    api.switchTenant.mockReturnValueOnce(throwError(() => http(404)));
    let message = '';
    session.switchTenant('t9').subscribe({ error: (error: { message: string }) => (message = error.message) });
    expect(message).toContain('não foi encontrado');
    expect(reload.to).not.toHaveBeenCalled();
  });

  it('começar a demonstração pede o token, fica entrado e recarrega em /', () => {
    const { session, api, reload } = setup();
    session.startDemo().subscribe();
    expect(api.startDemo).toHaveBeenCalledTimes(1);
    expect(session.status()).toBe('signedIn');
    expect(session.token()).toBe(T_TENANT);
    expect(reload.to).toHaveBeenCalledWith('/');
  });

  it('demonstração com 429 devolve a mensagem e não recarrega', () => {
    const { session, api, reload } = setup();
    api.startDemo.mockReturnValueOnce(throwError(() => http(429, 'Muitas demonstrações abertas deste endereço. Espere uma hora e tente de novo.')));
    let error: { message: string } | null = null;
    session.startDemo().subscribe({ error: (e: { message: string }) => (error = e) });
    expect(error!.message).toContain('Muitas demonstrações');
    expect(reload.to).not.toHaveBeenCalled();
  });

  it('isDemo vale para provedor de demonstração; expirar vai a /entrar?demo=fim', async () => {
    const { session, api, router, answer } = setup();
    api.me.mockReturnValue(
      of<MeResponse>({
        ...ME,
        tenant: { id: 't9', name: 'Demonstração', kind: 'SANDBOX', role: 'ADMIN', expiresAt: '2026-12-04T10:00:00Z' },
      }),
    );
    const started = session.start();
    answer(0, T_TENANT);
    await started;
    expect(session.isDemo()).toBe(true);
    session.expire();
    expect(router.navigate).toHaveBeenCalledWith(['/entrar'], { queryParams: { demo: 'fim' } });
  });

  it('provedor comum não é demonstração e expira com o aviso de sempre', async () => {
    const { session, router, answer } = setup();
    const started = session.start();
    answer(0, T_TENANT);
    await started;
    expect(session.isDemo()).toBe(false);
    session.expire();
    expect(router.navigate).toHaveBeenCalledWith(['/entrar'], {
      queryParams: { expirou: 1, voltar: '/caixas/b1/fusoes' },
    });
  });

  it('sair esquece quem era', async () => {
    const { session, answer } = setup();
    const started = session.start();
    answer(0, T_TENANT);
    await started;
    session.logout();
    expect(session.userName()).toBeNull();
    expect(session.tenant()).toBeNull();
  });

  it('start com 401 fica fora, sem navegar', async () => {
    const { session, router, fail } = setup();
    const result = session.start();
    fail(0, http(401, 'Credenciais inválidas ou sessão expirada.'));
    expect(await result).toBe('signedOut');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('start sem conexão fica offline e tenta de novo na próxima chamada', async () => {
    const { session, api, fail, answer } = setup();
    const first = session.start();
    fail(0, http(0));
    expect(await first).toBe('offline');
    const second = session.start();
    expect(api.refresh).toHaveBeenCalledTimes(2);
    answer(1, T1);
    expect(await second).toBe('signedIn');
  });

  it('refresh duas vezes antes da resposta faz um pedido só e entrega o mesmo token', () => {
    const { session, api, answer } = setup();
    const got: string[] = [];
    session.refresh().subscribe((token) => got.push(token));
    session.refresh().subscribe((token) => got.push(token));
    expect(api.refresh).toHaveBeenCalledTimes(1);
    answer(0, T2);
    expect(got).toEqual([T2, T2]);
    session.refresh().subscribe();
    expect(api.refresh).toHaveBeenCalledTimes(2);
  });

  it('refresh 401 encerra e manda ao login com a volta', () => {
    const { session, router, fail } = setup();
    session.login('a@x.com', 'senha-com-dez').subscribe();
    session.refresh().subscribe({ error: () => undefined });
    fail(0, http(401));
    expect(session.status()).toBe('signedOut');
    expect(session.token()).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/entrar'], {
      queryParams: { expirou: 1, voltar: '/caixas/b1/fusoes' },
    });
  });

  it('refresh sem conexão mantém a sessão e o token', () => {
    const { session, fail } = setup();
    session.login('a@x.com', 'senha-com-dez').subscribe();
    let failed = false;
    session.refresh().subscribe({ error: () => (failed = true) });
    fail(0, http(0));
    expect(failed).toBe(true);
    expect(session.status()).toBe('signedIn');
    expect(session.token()).toBe(T1);
  });

  it('renova 60 s antes do fim, no mínimo 10 s, e tenta de novo em 30 s sem conexão', () => {
    const { session, api, fail, answer } = setup();
    session.login('a@x.com', 'senha-com-dez').subscribe();
    vi.advanceTimersByTime(839_999);
    expect(api.refresh).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(api.refresh).toHaveBeenCalledTimes(1);
    fail(0, http(0));
    vi.advanceTimersByTime(30_000);
    expect(api.refresh).toHaveBeenCalledTimes(2);
    answer(1, T2, 30);
    vi.advanceTimersByTime(10_000);
    expect(api.refresh).toHaveBeenCalledTimes(3);
  });

  it('logout com erro ainda limpa, vai ao login e para o timer', () => {
    const { session, api, router } = setup();
    session.login('a@x.com', 'senha-com-dez').subscribe();
    api.logout.mockReturnValueOnce(throwError(() => http(500)));
    session.logout();
    expect(session.token()).toBeNull();
    expect(session.status()).toBe('signedOut');
    expect(router.navigate).toHaveBeenCalledWith(['/entrar']);
    vi.advanceTimersByTime(900_000);
    expect(api.refresh).not.toHaveBeenCalled();
  });

  it('login 401 devolve o erro em português', () => {
    const { session, api } = setup();
    api.login.mockReturnValueOnce(throwError(() => http(401, 'Credenciais inválidas ou sessão expirada.')));
    let message = '';
    session.login('a@x.com', 'errada').subscribe({ error: (error) => (message = error.message) });
    expect(message).toBe('Credenciais inválidas ou sessão expirada.');
    expect(session.status()).not.toBe('signedIn');
  });

  it('nunca grava o token no armazenamento do navegador', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem');
    const { session, answer } = setup();
    session.login('a@x.com', 'senha-com-dez').subscribe();
    session.refresh().subscribe();
    answer(0, T2);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
