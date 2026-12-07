import { frontOrder, MAP_FOCUS_CLASS, pathOpacity } from './map-focus';

describe('map-focus', () => {
  it('expõe a classe de foco do mapa', () => expect(MAP_FOCUS_CLASS).toBe('gf-map--focus'));

  it('pathOpacity returns 1 for selected', () => expect(pathOpacity(true, true)).toBe(1));

  it('pathOpacity returns 0.35 for unselected with focus', () =>
    expect(pathOpacity(false, true)).toBe(0.35));

  it('pathOpacity returns 0.9 for unselected without focus', () =>
    expect(pathOpacity(false, false)).toBe(0.9));

  it('pathOpacity uses custom base opacity', () => expect(pathOpacity(false, false, 0.5)).toBe(0.5));
});

describe('frontOrder', () => {
  const path = (id: string, emphasis = false) => ({ id, points: [], color: '#000', weight: 4, emphasis });

  it('traz para a frente os destaques, na ordem da lista, e o cabo selecionado por último', () => {
    const paths = [path('c1'), path('impact-cable-c2', true), path('c3'), path('impact-target', true)];
    expect(frontOrder(paths, null)).toEqual(['impact-cable-c2', 'impact-target']);
    expect(frontOrder(paths, 'c3')).toEqual(['impact-cable-c2', 'impact-target', 'c3']);
  });

  it('o selecionado que já é destaque não se repete', () => {
    expect(frontOrder([path('a', true), path('b', true)], 'a')).toEqual(['b', 'a']);
  });
});
