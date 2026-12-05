import { searchPickAction } from './search-pick';

describe('searchPickAction', () => {
  it('sem "Escolher no mapa", vai até o item', () => {
    expect(searchPickAction(false, { type: 'element', key: 'box:b1' })).toBe('focus');
    expect(searchPickAction(false, { type: 'cable', id: 'c1' })).toBe('focus');
  });

  it('durante "Escolher no mapa", um elemento entra na lista (como o clique no mapa)', () => {
    expect(searchPickAction(true, { type: 'element', key: 'box:b1' })).toBe('addToList');
  });

  it('durante "Escolher no mapa", um cabo não troca a ficha (perderia a lista)', () => {
    expect(searchPickAction(true, { type: 'cable', id: 'c1' })).toBe('warnPicking');
  });
});
