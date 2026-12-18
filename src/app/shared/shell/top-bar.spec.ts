import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TopBarComponent } from './top-bar';

interface Inputs {
  roleLabel?: string;
  accountName?: string;
  tenantName?: string;
  otherTenants?: { id: string; name: string }[];
  canEdit?: boolean | null;
  isAdmin?: boolean;
  isPlatformAdmin?: boolean;
  isDark?: boolean;
  solid?: boolean;
  mapHelp?: boolean;
  hasNetwork?: boolean;
}

function render(inputs: Inputs = {}) {
  TestBed.configureTestingModule({ imports: [TopBarComponent], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(TopBarComponent);
  const ref = fixture.componentRef;
  ref.setInput('roleLabel', inputs.roleLabel ?? 'Técnico');
  ref.setInput('accountName', inputs.accountName ?? '');
  ref.setInput('tenantName', inputs.tenantName ?? '');
  ref.setInput('otherTenants', inputs.otherTenants ?? []);
  if (inputs.canEdit !== null) ref.setInput('canEdit', inputs.canEdit ?? true);
  ref.setInput('isAdmin', inputs.isAdmin ?? false);
  ref.setInput('isPlatformAdmin', inputs.isPlatformAdmin ?? false);
  ref.setInput('isDark', inputs.isDark ?? false);
  if (inputs.solid !== undefined) ref.setInput('solid', inputs.solid);
  if (inputs.mapHelp !== undefined) ref.setInput('mapHelp', inputs.mapHelp);
  if (inputs.hasNetwork !== undefined) ref.setInput('hasNetwork', inputs.hasNetwork);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const component = fixture.componentInstance;
  const open = (action: string) => {
    root.querySelector<HTMLElement>(`[data-action="${action}"]`)!.click();
    fixture.detectChanges();
  };
  const overlay = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
  return { fixture, root, component, open, overlay };
}

describe('TopBarComponent — marca', () => {
  it('mostra o mesmo ícone da aba, sem repetir o nome para leitor de tela', () => {
    const { root } = render();
    const logo = root.querySelector('.top-bar__logo');
    expect(logo?.getAttribute('src')).toBe('favicon.svg');
    expect(logo?.getAttribute('alt')).toBe('');
    expect(root.querySelector('.top-bar__brand')?.textContent?.trim()).toBe('Geo Fiber');
  });
});

describe('TopBarComponent — conta', { timeout: 20000 }, () => {
  it('mostra o papel e Sair', () => {
    const { open, overlay } = render();
    open('conta');
    expect(overlay().textContent).toContain('Técnico');
    expect(overlay().querySelector('[data-action="sair"]')).toBeTruthy();
  });

  it('Sair emite', () => {
    const { component, open, overlay } = render({ roleLabel: 'Administrador' });
    const signedOut = vi.fn();
    component.signOut.subscribe(signedOut);
    open('conta');
    expect(overlay().textContent).toContain('Administrador');
    overlay().querySelector<HTMLElement>('[data-action="sair"]')!.click();
    expect(signedOut).toHaveBeenCalled();
  });

  it('mostra o nome e o provedor atual com o papel', () => {
    const { open, overlay } = render({ accountName: 'Ana Souza', tenantName: 'Fibra Norte' });
    open('conta');
    expect(overlay().textContent).toContain('Ana Souza');
    expect(overlay().textContent).toContain('Fibra Norte · Técnico');
  });

  it('com um provedor só, não oferece troca', () => {
    const { open, overlay } = render({ tenantName: 'Fibra Norte' });
    open('conta');
    expect(overlay().textContent).not.toContain('Trocar de provedor');
    expect(overlay().querySelector('[data-action="trocar"]')).toBeNull();
  });

  it('lista os outros provedores e emite a troca', () => {
    const { component, open, overlay } = render({
      tenantName: 'Fibra Norte',
      otherTenants: [
        { id: 't2', name: 'Fibra Sul' },
        { id: 't3', name: 'Rede Leste' },
      ],
    });
    const switched = vi.fn();
    component.switchTenant.subscribe(switched);
    open('conta');
    expect(overlay().textContent).toContain('Trocar de provedor');
    const options = overlay().querySelectorAll<HTMLElement>('[data-action="trocar"]');
    expect([...options].map((option) => option.querySelector('span')?.textContent?.trim())).toEqual(['Fibra Sul', 'Rede Leste']);
    options[1].click();
    expect(switched).toHaveBeenCalledWith('t3');
  });
});

describe('TopBarComponent — barra', { timeout: 20000 }, () => {
  it('mostra o nome do site separado: Geo Fiber', () => {
    const { root } = render();
    expect(root.querySelector('.top-bar__brand-text strong')?.textContent?.trim()).toBe('Geo Fiber');
  });

  it('mostra o nome do provedor ao lado do logo', () => {
    const { root } = render({ tenantName: 'Fibra Norte' });
    expect(root.querySelector('.top-bar__brand')?.textContent).toContain('Fibra Norte');
  });

  it('Mais mostra Modelos e Importar; sem administrador não mostra Usuários nem Provedores', () => {
    const { open, overlay } = render();
    open('mais');
    expect(overlay().querySelector('[data-link="modelos"]')).toBeTruthy();
    expect(overlay().querySelector('[data-link="importar"]')).toBeTruthy();
    expect(overlay().querySelector('[data-link="usuarios"]')).toBeNull();
    expect(overlay().querySelector('[data-link="historico"]')).toBeNull();
    expect(overlay().querySelector('[data-link="modulos-pon"]')).toBeNull();
    expect(overlay().querySelector('[data-link="plataforma"]')).toBeNull();
  });

  it('administrador vê Usuários; dono da plataforma vê Provedores', () => {
    const { open, overlay } = render({ isAdmin: true, isPlatformAdmin: true });
    open('mais');
    expect(overlay().querySelector('[data-link="usuarios"]')?.getAttribute('href')).toBe('/usuarios');
    expect(overlay().querySelector('[data-link="plataforma"]')?.getAttribute('href')).toBe('/plataforma');
    expect(overlay().querySelector('[data-link="historico"]')?.getAttribute('href')).toBe('/historico');
    expect(overlay().querySelector('[data-link="modulos-pon"]')?.getAttribute('href')).toBe('/modulos-pon');
    expect(overlay().textContent).toContain('Quem mudou o quê na rede');
    expect(overlay().textContent).toContain('Contas, senhas e acesso da equipe');
  });

  it('menu da conta tem Trocar senha, que emite', () => {
    const { component, open, overlay, fixture } = render();
    const asked = vi.fn();
    component.changePassword.subscribe(asked);
    open('conta');
    overlay().querySelector<HTMLElement>('[data-action="trocar-senha"]')!.click();
    fixture.detectChanges();
    expect(asked).toHaveBeenCalled();
  });

  it('Relatórios aparece para qualquer papel dentro de um provedor', () => {
    const { open, overlay } = render({ canEdit: false, hasNetwork: true });
    open('mais');
    expect(overlay().querySelector('[data-link="relatorios"]')?.getAttribute('href')).toBe('/relatorios');
    expect(overlay().textContent).toContain('Planilhas de ocupação e resumo da rede');
  });

  it('fora de um provedor (sem rede) não oferece Relatórios', () => {
    const { open, overlay } = render({ hasNetwork: false });
    open('mais');
    expect(overlay().querySelector('[data-link="relatorios"]')).toBeNull();
  });

  it('sem canEdit informado, não oferece Importar (padrão seguro, RI-53)', () => {
    const { open, overlay } = render({ canEdit: null });
    open('mais');
    expect(overlay().querySelector('[data-link="importar"]')).toBeNull();
  });

  it('quem edita vê "Modelos de caixas e cabos" no menu Mais', () => {
    const { open, overlay } = render({ canEdit: true });
    open('mais');
    const link = overlay().querySelector('[data-link="modelos"]')!;
    expect(link.getAttribute('href')).toBe('/modelos');
    expect(link.textContent).toContain('Modelos de caixas e cabos');
    expect(link.textContent).toContain('Atalhos para preencher o cadastro');
  });

  it('sem edição não oferece Importar nem Modelos de caixas e cabos', () => {
    const { open, overlay } = render({ canEdit: false });
    open('mais');
    expect(overlay().querySelector('[data-link="importar"]')).toBeNull();
    expect(overlay().querySelector('[data-link="modelos"]')).toBeNull();
  });

  it('Ajuda emite O que estou vendo e Glossário', () => {
    const { component, open, overlay, fixture } = render();
    const help = vi.fn();
    const glossary = vi.fn();
    component.viewHelp.subscribe(help);
    component.glossary.subscribe(glossary);
    open('ajuda');
    overlay().querySelector<HTMLElement>('[data-action="o-que-estou-vendo"]')!.click();
    fixture.detectChanges();
    open('ajuda');
    overlay().querySelector<HTMLElement>('[data-action="glossario"]')!.click();
    expect(help).toHaveBeenCalledTimes(1);
    expect(glossary).toHaveBeenCalledTimes(1);
  });

  it('apertar um botão da barra já a deixa expandida (o menu abre por cima e tira o hover)', () => {
    vi.useFakeTimers();
    try {
      const { root, fixture } = render();
      root.querySelector('[data-action="conta"]')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      fixture.detectChanges();
      expect(root.classList.contains('top-bar--expanded')).toBe(true);
      vi.advanceTimersByTime(600);
      fixture.detectChanges();
      expect(root.classList.contains('top-bar--expanded')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('com um menu aberto a barra fica expandida; ao fechar, volta a ser fina', async () => {
    const { root, open, fixture } = render();
    expect(root.classList.contains('top-bar--expanded')).toBe(false);
    open('mais');
    expect(root.classList.contains('top-bar--expanded')).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    (document.querySelector('.cdk-overlay-backdrop') as HTMLElement | null)?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(root.classList.contains('top-bar--expanded')).toBe(false);
  });

  it('tema emite toggleTheme e o rótulo segue isDark', () => {
    const { component, root, fixture } = render();
    const toggled = vi.fn();
    component.toggleTheme.subscribe(toggled);
    const button = root.querySelector<HTMLElement>('[data-action="tema"]')!;
    expect(button.getAttribute('aria-label')).toBe('Modo escuro');
    button.click();
    expect(toggled).toHaveBeenCalled();
    fixture.componentRef.setInput('isDark', true);
    fixture.detectChanges();
    expect(button.getAttribute('aria-label')).toBe('Modo claro');
  });

  it('sólida (telas de apoio) fica sempre no tamanho cheio, sem a linha fina (RI-50)', () => {
    const { root } = render({ solid: true });
    expect(root.classList.contains('top-bar--expanded')).toBe(true);
    expect(root.classList.contains('top-bar--solid')).toBe(true);
  });

  it('fora do mapa a Ajuda não oferece "O que estou vendo?", só o Glossário (RI-50)', () => {
    const { open, overlay } = render({ mapHelp: false });
    open('ajuda');
    expect(overlay().querySelector('[data-action="o-que-estou-vendo"]')).toBeNull();
    expect(overlay().querySelector('[data-action="glossario"]')).toBeTruthy();
  });
});
