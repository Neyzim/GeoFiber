import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PageHeaderComponent } from './page-header';

@Component({
  imports: [PageHeaderComponent],
  template: `
    <app-page-header [title]="'Pessoas'" [description]="'Todas as contas.'" [backLink]="backLink"
      [backLabel]="'Voltar aos provedores'">
      <button type="button" data-action="novo">Novo</button>
    </app-page-header>
  `,
})
class Host {
  backLink: string | null = '/plataforma';
}

function render(backLink: string | null) {
  TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.backLink = backLink;
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('PageHeaderComponent', { timeout: 20000 }, () => {
  it('mostra o título, a frase e as ações da tela', () => {
    const root = render(null);
    expect(root.querySelector('h1')!.textContent).toContain('Pessoas');
    expect(root.textContent).toContain('Todas as contas.');
    expect(root.querySelector('[data-action="novo"]')).toBeTruthy();
  });

  it('sem backLink não há volta (o mapa fica na barra)', () => {
    expect(render(null).querySelector('[data-action="voltar"]')).toBeNull();
  });

  it('a volta diz para onde leva, com texto', () => {
    const back = render('/plataforma').querySelector('a[data-action="voltar"]')!;
    expect(back.getAttribute('href')).toBe('/plataforma');
    expect(back.textContent).toContain('Voltar aos provedores');
  });
});
