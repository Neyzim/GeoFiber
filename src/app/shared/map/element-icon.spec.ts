import { TestBed } from '@angular/core/testing';
import { ELEMENT_ICONS } from '../../core/network/element-icons';
import { ElementIconComponent } from './element-icon';
import { MapLegendComponent } from './map-legend';
import { MapTypePickerComponent } from './map-type-picker';

describe('ElementIconComponent', { timeout: 20000 }, () => {
  it('desenha a silhueta do tipo, sem repetir o nome para o leitor de tela', () => {
    const fixture = TestBed.createComponent(ElementIconComponent);
    fixture.componentRef.setInput('group', 'CEO');
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg')!;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('path')!.getAttribute('d')).toBe(ELEMENT_ICONS.CEO);
  });

  it('a legenda mostra o mesmo ícone do mapa ao lado do nome', () => {
    const fixture = TestBed.createComponent(MapLegendComponent);
    fixture.componentRef.setInput('sections', [
      {
        key: 'elements',
        label: 'Elementos',
        groups: [{ key: 'DIO', kind: 'element', label: 'DIO', code: 'DIO', color: '#00897b', count: 0, hidden: false, items: [] }],
      },
    ]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.map-legend__swatch path')!.getAttribute('d')).toBe(ELEMENT_ICONS.DIO);
    expect(root.querySelector('.map-legend__label-btn')!.textContent).toContain('DIO');
  });

  it('a escolha de tipo mostra o mesmo ícone do mapa', () => {
    const fixture = TestBed.createComponent(MapTypePickerComponent);
    fixture.componentRef.setInput('options', [{ key: 'olt', label: 'OLT', code: 'OLT', color: '#1e88e5', count: 1 }]);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.type-picker__badge path')!.getAttribute('d')).toBe(ELEMENT_ICONS.olt);
  });
});
