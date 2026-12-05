import { TestBed } from '@angular/core/testing';
import { MapCable, MapElement } from '../../core/network/map-element';
import { SearchHit } from '../../core/network/global-search';
import { GlobalSearchComponent } from './global-search';

function element(key: string, name: string, group: MapElement['group']): MapElement {
  const [kind, id] = key.split(':') as [MapElement['kind'], string];
  return { key, kind, id, group, name, status: 'ACTIVE', position: { lat: 0, lng: 0 }, details: [] };
}

const elements = [element('box:b1', 'CTO-01', 'CTO'), element('box:b2', 'CTO-12', 'CTO')];
const cables: MapCable[] = [];

async function render() {
  TestBed.configureTestingModule({ imports: [GlobalSearchComponent] });
  const fixture = TestBed.createComponent(GlobalSearchComponent);
  fixture.componentRef.setInput('elements', elements);
  fixture.componentRef.setInput('cables', cables);
  fixture.detectChanges();
  const picked: SearchHit[] = [];
  fixture.componentInstance.picked.subscribe((hit) => picked.push(hit));
  const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
  const type = async (text: string) => {
    input.focus();
    input.dispatchEvent(new Event('focusin'));
    input.value = text;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const overlay = () => document.querySelector('.cdk-overlay-container') as HTMLElement;
  return { fixture, input, type, picked, overlay };
}

describe('GlobalSearchComponent', { timeout: 20000 }, () => {
  afterEach(() => document.querySelectorAll('[data-test-extra]').forEach((el) => el.remove()));

  it('tem rótulo acessível e o texto de ajuda', async () => {
    const { input } = await render();
    expect(input.getAttribute('aria-label')).toBe('Buscar cliente, caixa ou cabo');
    expect(input.getAttribute('placeholder')).toBe('Buscar cliente, caixa ou cabo…');
  });

  it('digitar mostra os grupos e escolher emite o item e limpa', async () => {
    const { fixture, input, type, picked, overlay } = await render();
    await type('cto');
    expect(overlay().textContent).toContain('Caixas');
    overlay().querySelector<HTMLElement>('mat-option')!.click();
    fixture.detectChanges();
    expect(picked.map((hit) => hit.name)).toEqual(['CTO-01']);
    expect(input.value).toBe('');
  });

  it('depois de escolher, o campo perde o foco (no celular o teclado fecha)', async () => {
    const { fixture, input, type, overlay } = await render();
    await type('cto');
    overlay().querySelector<HTMLElement>('mat-option')!.click();
    fixture.detectChanges();
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).not.toBe(input);
  });

  it('sem resultado mostra a frase', async () => {
    const { type, overlay } = await render();
    await type('zzz');
    expect(overlay().textContent).toContain('Nenhum cliente, caixa ou cabo com esse nome.');
  });

  it('"/" foca a busca', async () => {
    const { input } = await render();
    const event = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true });
    document.body.dispatchEvent(event);
    expect(document.activeElement).toBe(input);
    expect(event.defaultPrevented).toBe(true);
  });

  it('"/" dentro de outro campo não rouba o foco', async () => {
    await render();
    const other = document.createElement('input');
    other.setAttribute('data-test-extra', '');
    document.body.appendChild(other);
    other.focus();
    const event = new KeyboardEvent('keydown', { key: '/', bubbles: true, cancelable: true });
    other.dispatchEvent(event);
    expect(document.activeElement).toBe(other);
    expect(event.defaultPrevented).toBe(false);
  });
});
