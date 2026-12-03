import { Injector, WritableSignal, computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PlatformUserResponse } from '../../core/api/api-types';
import { PasswordResetApi } from '../../core/api/resources/members-api';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { AuthSession } from '../../core/auth/auth-session';
import { PasswordDialogComponent } from '../../shared/users/password-dialog';
import { PeoplePage } from './people-page';
import { PeopleStore } from './people-store';

const dono: PlatformUserResponse = {
  id: 'u0', name: 'Dono', email: 'dono@x.com', active: true, platformAdmin: true,
  memberships: [{ tenantId: 't1', tenantName: 'Provedor principal', tenantKind: 'STANDARD', role: 'ADMIN', active: true }],
};
const eva: PlatformUserResponse = {
  id: 'u1', name: 'Eva', email: 'eva@x.com', active: true, platformAdmin: false,
  memberships: [
    { tenantId: 't2', tenantName: 'Fibra Norte', tenantKind: 'STANDARD', role: 'MEMBER', active: false },
    { tenantId: 't3', tenantName: 'Teste', tenantKind: 'SANDBOX', role: 'ADMIN', active: true },
  ],
};
const bia: PlatformUserResponse = {
  id: 'u2', name: 'Bia', email: 'bia@x.com', active: false, platformAdmin: false, memberships: [],
};

interface FakeStore {
  accounts: WritableSignal<readonly PlatformUserResponse[]>;
  visible: () => readonly PlatformUserResponse[];
  query: WritableSignal<string>;
  loading: WritableSignal<boolean>;
  loadError: WritableSignal<string | null>;
  busyId: WritableSignal<string | null>;
  load: ReturnType<typeof vi.fn>;
  setActive: ReturnType<typeof vi.fn>;
}

function setup(options: { closeWith?: unknown } = {}) {
  const accounts = signal<readonly PlatformUserResponse[]>([dono, eva, bia]);
  const store: FakeStore = {
    accounts,
    visible: computed(() => accounts()),
    query: signal(''),
    loading: signal(false),
    loadError: signal(null),
    busyId: signal(null),
    load: vi.fn(),
    setActive: vi.fn(),
  };
  const dialog = { open: vi.fn(() => ({ afterClosed: () => of(options.closeWith) })) };
  const platform = { resetAccountPassword: vi.fn(() => of(undefined)) };
  TestBed.configureTestingModule({
    imports: [PeoplePage],
    providers: [
      provideRouter([]),
      { provide: AuthSession, useValue: { userId: () => 'u0' } },
      { provide: PlatformApi, useValue: platform },
    ],
  });
  TestBed.overrideComponent(PeoplePage, {
    add: { providers: [{ provide: PeopleStore, useValue: store }, { provide: MatDialog, useValue: dialog }] },
  });
  const fixture = TestBed.createComponent(PeoplePage);
  fixture.detectChanges();
  return { fixture, store, dialog, platform };
}

type Fixture = ComponentFixture<PeoplePage>;
const root = (fixture: Fixture) => fixture.nativeElement as HTMLElement;
const row = (fixture: Fixture, id: string) => root(fixture).querySelector<HTMLElement>(`[data-user-id="${id}"]`)!;
const rowText = (fixture: Fixture, id: string) => row(fixture, id).textContent!.replace(/\s+/g, ' ');

describe('PeoplePage', { timeout: 20000 }, () => {
  it('carrega e mostra as contas com os provedores, em português', () => {
    const { fixture, store } = setup();
    expect(store.load).toHaveBeenCalledTimes(1);
    expect(rowText(fixture, 'u0')).toContain('(você)');
    expect(rowText(fixture, 'u0')).toContain('Dono da plataforma');
    expect(rowText(fixture, 'u0')).toContain('Provedor principal · Administrador');
    expect(rowText(fixture, 'u1')).toContain('Fibra Norte · Técnico · desativado');
    expect(rowText(fixture, 'u1')).toContain('Teste · Administrador · Demonstração');
    expect(rowText(fixture, 'u2')).toContain('Bloqueada');
    expect(rowText(fixture, 'u2')).toContain('Sem provedor');
    expect(root(fixture).textContent).not.toMatch(/ADMIN|MEMBER|SANDBOX|STANDARD/);
  });

  it('digitar na busca filtra pela store', () => {
    const { fixture, store } = setup();
    const input = root(fixture).querySelector<HTMLInputElement>('input[type="search"]')!;
    input.value = 'eva';
    input.dispatchEvent(new Event('input'));
    expect(store.query()).toBe('eva');
  });

  it('bloquear pede confirmação; a própria conta não tem o botão', () => {
    const { fixture, store, dialog } = setup({ closeWith: true });
    expect(row(fixture, 'u0').querySelector('[data-action="bloquear"]')).toBeNull();
    row(fixture, 'u1').querySelector<HTMLElement>('[data-action="bloquear"]')!.click();
    expect(dialog.open).toHaveBeenCalled();
    expect(store.setActive).toHaveBeenCalledWith(eva, false);
  });

  it('desbloquear não pede confirmação', () => {
    const { fixture, store, dialog } = setup();
    row(fixture, 'u2').querySelector<HTMLElement>('[data-action="desbloquear"]')!.click();
    expect(dialog.open).not.toHaveBeenCalled();
    expect(store.setActive).toHaveBeenCalledWith(bia, true);
  });

  it('trocar senha abre o diálogo com a troca de senha da plataforma', () => {
    const { fixture, dialog, platform } = setup();
    row(fixture, 'u1').querySelector<HTMLElement>('[data-action="trocar-senha"]')!.click();
    const [component, config] = dialog.open.mock.calls[0] as unknown as [unknown, { data: unknown; injector: Injector }];
    expect(component).toBe(PasswordDialogComponent);
    expect(config.data).toEqual({ user: eva });
    config.injector.get(PasswordResetApi).resetPassword('u1', 'senha-nova-123');
    expect(platform.resetAccountPassword).toHaveBeenCalledWith('u1', 'senha-nova-123');
  });
});
