import { TestBed } from '@angular/core/testing';
import { MapControlsComponent } from './map-controls';

function render(inputs: { showLegend?: boolean; showLayerPanel?: boolean; visibleCount?: number } = {}) {
  TestBed.configureTestingModule({ imports: [MapControlsComponent] });
  const fixture = TestBed.createComponent(MapControlsComponent);
  fixture.componentRef.setInput('showLegend', inputs.showLegend ?? false);
  fixture.componentRef.setInput('showLayerPanel', inputs.showLayerPanel ?? false);
  fixture.componentRef.setInput('visibleCount', inputs.visibleCount ?? 3);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const button = (action: string) => root.querySelector<HTMLButtonElement>(`[data-action="${action}"]`)!;
  return { fixture, root, button, component: fixture.componentInstance };
}

describe('MapControlsComponent', { timeout: 20000 }, () => {
  it('tem camadas, legenda, localização, enquadrar, aproximar e afastar, com nome acessível', () => {
    const { button } = render();
    expect(button('camadas').getAttribute('aria-label')).toBe('Camadas do mapa');
    expect(button('legenda').getAttribute('aria-label')).toBe('Legenda');
    expect(button('localizacao').getAttribute('aria-label')).toBe('Minha localização');
    expect(button('enquadrar').getAttribute('aria-label')).toBe('Enquadrar todos os elementos');
    expect(button('aproximar').getAttribute('aria-label')).toBe('Aproximar');
    expect(button('afastar').getAttribute('aria-label')).toBe('Afastar');
  });

  it('é uma barra horizontal, com as dicas acima dos botões (RI-49)', () => {
    const { root } = render();
    const bar = root.querySelector('[role="toolbar"]')!;
    expect(bar.getAttribute('aria-orientation')).toBe('horizontal');
    expect(root.querySelectorAll('mat-divider[vertical]').length).toBe(2);
  });

  it('camadas e legenda mostram se estão abertas', () => {
    const { button } = render({ showLegend: true });
    expect(button('legenda').getAttribute('aria-pressed')).toBe('true');
    expect(button('camadas').getAttribute('aria-pressed')).toBe('false');
  });

  it('cada botão emite a sua ação', () => {
    const { button, component } = render();
    const calls: string[] = [];
    component.toggleLayerPanel.subscribe(() => calls.push('camadas'));
    component.toggleLegend.subscribe(() => calls.push('legenda'));
    component.locate.subscribe(() => calls.push('localizacao'));
    component.fitToPins.subscribe(() => calls.push('enquadrar'));
    component.zoomIn.subscribe(() => calls.push('aproximar'));
    component.zoomOut.subscribe(() => calls.push('afastar'));
    for (const action of ['camadas', 'legenda', 'localizacao', 'enquadrar', 'aproximar', 'afastar']) {
      button(action).click();
    }
    expect(calls).toEqual(['camadas', 'legenda', 'localizacao', 'enquadrar', 'aproximar', 'afastar']);
  });

  it('sem elementos visíveis, enquadrar fica desabilitado', () => {
    const { button } = render({ visibleCount: 0 });
    expect(button('enquadrar').disabled).toBe(true);
  });
});
