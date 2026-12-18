import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { AuthSession } from '../../core/auth/auth-session';
import { ThemeService } from '../../core/services/theme';
import { SupportShell } from './support-shell';

function setup(tenantId: string | null, canEditNetwork = true) {
  const session = {
    tenant: signal(tenantId ? { id: tenantId, name: 'Fibra Norte' } : null),
    tenantId: signal(tenantId),
    userName: signal('Maria Silva'),
    role: signal('ADMIN'),
    otherTenants: signal([]),
    isAdmin: signal(true),
    canEditNetwork: signal(canEditNetwork),
    isPlatformAdmin: signal(false),
    switchTenant: vi.fn(),
    logout: vi.fn(),
  };
  const theme = { isDark: signal(false), toggle: vi.fn() };
  TestBed.configureTestingModule({
    imports: [SupportShell],
    providers: [
      provideRouter([]),
      { provide: AuthSession, useValue: session },
      { provide: ThemeService, useValue: theme },
      { provide: MatDialog, useValue: { open: vi.fn() } },
    ],
  });
  const fixture = TestBed.createComponent(SupportShell);
  fixture.detectChanges();
  return { root: fixture.nativeElement as HTMLElement, session, theme };
}

describe('SupportShell', { timeout: 20000 }, () => {
  it('as telas de apoio têm a barra do app, sólida, com o provedor (RI-50)', () => {
    const { root } = setup('t1');
    const bar = root.querySelector('app-top-bar')!;
    expect(bar.classList.contains('top-bar--solid')).toBe(true);
    expect(bar.textContent).toContain('Fibra Norte');
  });

  it('com provedor, "Voltar ao mapa" com texto leva ao mapa', () => {
    const back = setup('t1').root.querySelector('a[data-action="mapa"]')!;
    expect(back.getAttribute('href')).toBe('/');
    expect(back.textContent).toContain('Voltar ao mapa');
  });

  it('sem provedor (dono da plataforma) não há mapa para voltar', () => {
    expect(setup(null).root.querySelector('[data-action="mapa"]')).toBeNull();
  });

  it('visualizador não vê "Importar KMZ/KML" nem "Modelos de caixas e cabos" no menu Mais (RI-53)', () => {
    setup('t1', false).root.querySelector<HTMLElement>('[data-action="mais"]')!.click();
    expect(document.querySelector('.cdk-overlay-container [data-link="modelos"]')).toBeNull();
    expect(document.querySelector('.cdk-overlay-container [data-link="importar"]')).toBeNull();
  });

  it('técnico vê "Importar KMZ/KML" no menu Mais', () => {
    setup('t1').root.querySelector<HTMLElement>('[data-action="mais"]')!.click();
    expect(document.querySelector('.cdk-overlay-container [data-link="importar"]')).not.toBeNull();
  });

  it('tema e Sair seguem para os serviços', () => {
    const { root, session, theme } = setup('t1');
    root.querySelector<HTMLElement>('[data-action="tema"]')!.click();
    expect(theme.toggle).toHaveBeenCalled();
    root.querySelector<HTMLElement>('[data-action="conta"]')!.click();
    document.querySelector<HTMLElement>('.cdk-overlay-container [data-action="sair"]')!.click();
    expect(session.logout).toHaveBeenCalled();
  });
});
