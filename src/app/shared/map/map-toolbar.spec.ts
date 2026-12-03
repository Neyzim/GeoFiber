import { TestBed } from '@angular/core/testing';
import { MapToolbarComponent } from './map-toolbar';

interface Inputs {
  roleLabel?: string;
  accountName?: string;
  tenantName?: string;
  otherTenants?: { id: string; name: string }[];
}

function render(inputs: Inputs = {}) {
  TestBed.configureTestingModule({ imports: [MapToolbarComponent] });
  const fixture = TestBed.createComponent(MapToolbarComponent);
  fixture.componentRef.setInput('roleLabel', inputs.roleLabel ?? 'Técnico');
  fixture.componentRef.setInput('accountName', inputs.accountName ?? '');
  fixture.componentRef.setInput('tenantName', inputs.tenantName ?? '');
  fixture.componentRef.setInput('otherTenants', inputs.otherTenants ?? []);
  fixture.detectChanges();
  const component = fixture.componentInstance;
  const openMenu = () => {
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-action="conta"]')!.click();
    fixture.detectChanges();
  };
  const overlay = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
  return { fixture, component, openMenu, overlay };
}

describe('MapToolbarComponent — conta', { timeout: 20000 }, () => {
  it('mostra o papel e Sair', () => {
    const { openMenu, overlay } = render();
    openMenu();
    expect(overlay().textContent).toContain('Técnico');
    expect(overlay().querySelector('[data-action="sair"]')).toBeTruthy();
  });

  it('Sair emite; usuários ficam no painel lateral, não no menu', () => {
    const { component, openMenu, overlay } = render({ roleLabel: 'Administrador' });
    const signedOut = vi.fn();
    component.signOut.subscribe(signedOut);
    openMenu();
    expect(overlay().textContent).toContain('Administrador');
    expect(overlay().textContent).not.toContain('usuários');
    overlay().querySelector<HTMLElement>('[data-action="sair"]')!.click();
    expect(signedOut).toHaveBeenCalled();
  });

  it('mostra o nome e o provedor atual com o papel', () => {
    const { openMenu, overlay } = render({ accountName: 'Ana Souza', tenantName: 'Fibra Norte' });
    openMenu();
    expect(overlay().textContent).toContain('Ana Souza');
    expect(overlay().textContent).toContain('Fibra Norte · Técnico');
  });

  it('com um provedor só, não oferece troca', () => {
    const { openMenu, overlay } = render({ tenantName: 'Fibra Norte' });
    openMenu();
    expect(overlay().textContent).not.toContain('Trocar de provedor');
    expect(overlay().querySelector('[data-action="trocar"]')).toBeNull();
  });

  it('lista os outros provedores e emite a troca', () => {
    const { component, openMenu, overlay } = render({
      tenantName: 'Fibra Norte',
      otherTenants: [
        { id: 't2', name: 'Fibra Sul' },
        { id: 't3', name: 'Rede Leste' },
      ],
    });
    const switched = vi.fn();
    component.switchTenant.subscribe(switched);
    openMenu();
    expect(overlay().textContent).toContain('Trocar de provedor');
    const options = overlay().querySelectorAll<HTMLElement>('[data-action="trocar"]');
    expect([...options].map((option) => option.querySelector('span')?.textContent?.trim())).toEqual(['Fibra Sul', 'Rede Leste']);
    options[1].click();
    expect(switched).toHaveBeenCalledWith('t3');
  });
});
