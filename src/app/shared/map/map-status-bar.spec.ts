import { TestBed } from '@angular/core/testing';
import { MapStatusBarComponent } from './map-status-bar';

function render() {
  TestBed.configureTestingModule({ imports: [MapStatusBarComponent] });
  const fixture = TestBed.createComponent(MapStatusBarComponent);
  fixture.componentRef.setInput('totalElements', 18);
  fixture.componentRef.setInput('visibleElements', 12);
  fixture.componentRef.setInput('totalCables', 9);
  fixture.componentRef.setInput('visibleCables', 9);
  fixture.componentRef.setInput('pointer', { lat: -5.8, lng: -35.2 });
  fixture.componentRef.setInput('view', { center: { lat: -5.8, lng: -35.2 }, zoom: 16 });
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return { fixture, root };
}

describe('MapStatusBarComponent', { timeout: 20000 }, () => {
  it('mostra elementos e cabos e esconde os detalhes técnicos', () => {
    const { root } = render();
    expect(root.textContent).toContain('Elementos');
    expect(root.textContent).toContain('12 / 18');
    expect(root.textContent).toContain('Cabos');
    expect(root.textContent).not.toContain('CRS');
    expect(root.textContent).not.toContain('Cursor');
    expect(root.querySelector('[data-action="detalhes-tecnicos"]')?.textContent).toContain('Detalhes técnicos');
  });

  it('Detalhes técnicos mostra cursor, centro, zoom, ferramenta e CRS; clicar de novo esconde', () => {
    const { root, fixture } = render();
    const button = root.querySelector<HTMLElement>('[data-action="detalhes-tecnicos"]')!;
    button.click();
    fixture.detectChanges();
    for (const label of ['Cursor', 'Centro', 'Zoom', 'Ferramenta', 'CRS']) {
      expect(root.textContent).toContain(label);
    }
    expect(button.textContent).toContain('Ocultar detalhes');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    button.click();
    fixture.detectChanges();
    expect(root.textContent).not.toContain('CRS');
    expect(button.textContent).toContain('Detalhes técnicos');
  });
});
