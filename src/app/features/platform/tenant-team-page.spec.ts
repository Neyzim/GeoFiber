import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { TenantAdminResponse, UserResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { UserApi } from '../../core/api/resources/user-api';
import { AuthSession } from '../../core/auth/auth-session';
import { NotificationService } from '../../core/services/notification';
import { TenantTeamPage } from './tenant-team-page';

const norte: TenantAdminResponse = {
  id: 't1', name: 'Fibra Norte', kind: 'STANDARD', active: true, memberCount: 1, elementCount: 0,
};
const ana: UserResponse = { id: 'u1', name: 'Ana', email: 'ana@norte.com', role: 'MEMBER', active: true };

function setup(options: { tenantFails?: boolean } = {}) {
  const platform = {
    get: vi.fn(() => (options.tenantFails ? throwError(() => new Error('x')) : of(norte))),
    members: vi.fn(() => of([ana])),
    setMemberRole: vi.fn(() => of({ ...ana, role: 'ADMIN' })),
  };
  const users = { list: vi.fn(() => of([])) };
  TestBed.configureTestingModule({
    imports: [TenantTeamPage],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ tenantId: 't1' }) } } },
      { provide: PlatformApi, useValue: platform },
      { provide: UserApi, useValue: users },
      { provide: AuthSession, useValue: { userId: () => 'dono' } },
      { provide: NotificationService, useValue: { success: vi.fn(), apiError: vi.fn((e: unknown) => parseApiError(e)) } },
    ],
  });
  const fixture = TestBed.createComponent(TenantTeamPage);
  fixture.detectChanges();
  return { fixture, platform, users, root: fixture.nativeElement as HTMLElement };
}

describe('TenantTeamPage', { timeout: 20000 }, () => {
  it('mostra a equipe do provedor da rota, não a do provedor atual', () => {
    const { root, platform, users } = setup();
    expect(platform.members).toHaveBeenCalledWith('t1');
    expect(users.list).not.toHaveBeenCalled();
    expect(root.querySelector('h1')!.textContent).toContain('Equipe de Fibra Norte');
    expect(root.querySelector('[data-user-id="u1"]')!.textContent).toContain('Ana');
    expect(root.querySelector('a[data-action="voltar"]')!.getAttribute('href')).toBe('/plataforma');
  });

  it('as ações vão para a plataforma, no provedor da rota', () => {
    const { root, platform } = setup();
    root.querySelector<HTMLElement>('[data-user-id="u1"] [data-action="papel"]')!.click();
    document.querySelector<HTMLElement>('.cdk-overlay-container [data-role="VIEWER"]')!.click();
    expect(platform.setMemberRole).toHaveBeenCalledWith('t1', 'u1', 'VIEWER');
  });

  it('sem o nome do provedor, o título fica só "Equipe"', () => {
    const { root } = setup({ tenantFails: true });
    expect(root.querySelector('h1')!.textContent!.trim()).toBe('Equipe');
  });
});
