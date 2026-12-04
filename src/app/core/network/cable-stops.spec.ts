import { cableStops } from './cable-stops';

const box = { lat: -5.8, lng: -35.2 };
// ~0,5 m e ~5 m a leste da caixa (1 grau de longitude ≈ 110,7 km nessa latitude).
const near = { lat: -5.8, lng: -35.2 + 0.5 / 110_700 };
const far = { lat: -5.8, lng: -35.2 + 5 / 110_700 };

describe('cableStops', () => {
  it('sem caixas não há paradas', () => {
    expect(cableStops([box, far], [])).toEqual([]);
  });

  it('vértice a menos de 1 m de uma caixa vira parada', () => {
    expect(cableStops([{ lat: -5.79, lng: -35.19 }, near], [box])).toEqual([near]);
  });

  it('vértice a 5 m não conta', () => {
    expect(cableStops([far], [box])).toEqual([]);
  });

  it('dois vértices na mesma caixa contam uma vez', () => {
    expect(cableStops([box, near], [box])).toEqual([box]);
  });
});
