import { TestBed } from '@angular/core/testing';
import { MapToolbarComponent } from './map-toolbar';

describe('MapToolbarComponent', { timeout: 20000 }, () => {
  it('não tem mais a conta: ela fica na barra superior (RI-46)', () => {
    TestBed.configureTestingModule({ imports: [MapToolbarComponent] });
    const fixture = TestBed.createComponent(MapToolbarComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[data-action="conta"]')).toBeNull();
    expect(root.querySelectorAll('button').length).toBeGreaterThan(0);
  });

  it('escolher uma ferramenta emite a troca', () => {
    TestBed.configureTestingModule({ imports: [MapToolbarComponent] });
    const fixture = TestBed.createComponent(MapToolbarComponent);
    fixture.detectChanges();
    const changed = vi.fn();
    fixture.componentInstance.toolChange.subscribe(changed);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[aria-pressed="false"]')!.click();
    expect(changed).toHaveBeenCalledWith('addElement');
  });

  it('fica só com as ferramentas de edição: zoom, camadas e legenda foram para a pilha do canto (RI-49)', () => {
    TestBed.configureTestingModule({ imports: [MapToolbarComponent] });
    const fixture = TestBed.createComponent(MapToolbarComponent);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('button').length).toBe(5);
    const labels = [...root.querySelectorAll('button')].map((button) => button.getAttribute('aria-label'));
    expect(labels).not.toContain('Aproximar');
    expect(labels).not.toContain('Legenda');
  });
});
