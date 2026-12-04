import { WritableSignal, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { TenantAdminResponse } from '../../core/api/api-types';
import { AuthSession } from '../../core/auth/auth-session';
import { PlatformPage } from './platform-page';
import { PlatformStore } from './platform-store';

const norte: TenantAdminResponse = {
  id: 't1', name: 'Fibra Norte', kind: 'STANDARD', active: true, memberCount: 1, elementCount: 5,
};
const demo: TenantAdminResponse = {
  id: 't2', name: 'Demonstração', kind: 'SANDBOX', active: false, memberCount: 2, elementCount: 1,
};

interface FakeStore {
  tenants: WritableSignal<readonly TenantAdminResponse[]>;
  loading: WritableSignal<boolean>;
  loadError: WritableSignal<string | null>;
  busyId: WritableSignal<string | null>;
  load: ReturnType<typeof vi.fn>;
  setActive: ReturnType<typeof vi.fn>;
}

function setup(options: { closeWith?: unknown; tenantId?: string | null } = {}) {
  const store: FakeStore = {
    tenants: signal([norte, demo]),
    loading: signal(false),
    loadError: signal(null),
    busyId: signal(null),
    load: vi.fn(),
    setActive: vi.fn(),
  };
  const dialog = { open: vi.fn(() => ({ afterClosed: () => of(options.closeWith) })) };
  const session = { logout: vi.fn(), tenantId: () => options.tenantId ?? null };
  TestBed.configureTestingModule({
    imports: [PlatformPage],
    providers: [provideRouter([]), { provide: AuthSession, useValue: session }],
  });
  TestBed.overrideComponent(PlatformPage, {
    set: { providers: [{ provide: PlatformStore, useValue: store }, { provide: MatDialog, useValue: dialog }] },
  });
  const fixture = TestBed.createComponent(PlatformPage);
  fixture.detectChanges();
  return { fixture, store, dialog, session };
}

type Fixture = ComponentFixture<PlatformPage>;
const root = (fixture: Fixture) => fixture.nativeElement as HTMLElement;
const text = (fixture: Fixture) => (root(fixture).textContent ?? '').replace(/\s+/g, ' ');
const row = (fixture: Fixture, id: string) => root(fixture).querySelector<HTMLElement>(`[data-tenant-id="${id}"]`)!;

describe('PlatformPage', { timeout: 20000 }, () => {
  it('carrega ao abrir e mostra as linhas em português, sem códigos', () => {
    const { fixture, store } = setup();
    expect(store.load).toHaveBeenCalledTimes(1);
    expect(text(fixture)).toContain('Fibra Norte');
    expect(row(fixture, 't1').textContent).toContain('1 membro · 5 elementos');
    expect(row(fixture, 't2').textContent).toContain('Demonstração');
    expect(row(fixture, 't2').textContent).toContain('Desativado');
    expect(text(fixture)).not.toContain('SANDBOX');
    expect(text(fixture)).not.toContain('STANDARD');
  });

  it('desativar pede confirmação', () => {
    const { fixture, store, dialog } = setup({ closeWith: true });
    row(fixture, 't1').querySelector<HTMLElement>('[data-action="desativar"]')!.click();
    expect(dialog.open).toHaveBeenCalled();
    expect(store.setActive).toHaveBeenCalledWith(norte, false);
  });

  it('reativar não pede confirmação', () => {
    const { fixture, store, dialog } = setup();
    row(fixture, 't2').querySelector<HTMLElement>('[data-action="reativar"]')!.click();
    expect(dialog.open).not.toHaveBeenCalled();
    expect(store.setActive).toHaveBeenCalledWith(demo, true);
  });

  it('novo provedor abre o formulário e recarrega quando cria', () => {
    const { fixture, store, dialog } = setup({ closeWith: norte });
    root(fixture).querySelector<HTMLElement>('[data-action="novo"]')!.click();
    expect(dialog.open).toHaveBeenCalled();
    expect(store.load).toHaveBeenCalledTimes(2);
  });

  it('cada provedor leva à sua equipe e o topo leva a Pessoas', () => {
    const { fixture } = setup();
    expect(row(fixture, 't1').querySelector('[data-action="equipe"]')!.getAttribute('href'))
      .toBe('/plataforma/provedores/t1');
    expect(row(fixture, 't1').querySelector('[data-action="administrador"]')).toBeNull();
    expect(root(fixture).querySelector('[data-action="pessoas"]')!.getAttribute('href')).toBe('/plataforma/pessoas');
  });

  it('fora de um provedor não há mapa: mostra Sair em vez de voltar', () => {
    const { fixture, session } = setup({ tenantId: null });
    expect(root(fixture).querySelector('[data-action="voltar"]')).toBeNull();
    root(fixture).querySelector<HTMLElement>('[data-action="sair"]')!.click();
    expect(session.logout).toHaveBeenCalled();
  });

  it('dentro de um provedor, volta ao mapa', () => {
    const { fixture } = setup({ tenantId: 't1' });
    expect(root(fixture).querySelector('[data-action="voltar"]')).toBeTruthy();
  });
});
