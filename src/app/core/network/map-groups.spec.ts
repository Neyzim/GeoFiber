import { MapElement } from './map-element';
import { ElementGroup } from './network-catalog';
import { DETAIL_ZOOM, contextBoxId, customerKeysOfBox, groupElements, leaderPositions, shownElements } from './map-groups';

const WORLD = { south: -90, west: -180, north: 90, east: 180 };

function at(group: ElementGroup, id: string, lng: number, lat = 0): MapElement {
  const kind = group === 'olt' || group === 'customer' ? group : 'box';
  return { key: `${kind}:${id}`, kind, id, group, name: id, status: 'ACTIVE', position: { lat, lng }, details: [] };
}

/** Graus de longitude que dão `px` pixels no zoom. */
const px = (pixels: number, zoom: number) => (pixels * 360) / (256 * 2 ** zoom);

function shown(elements: MapElement[], zoom: number, always: string[] = [], bounds = WORLD) {
  return shownElements(elements, groupElements(elements, zoom), { bounds, always: new Set(always) });
}
const keys = (items: ReturnType<typeof shown>) => items.map((item) => item.element.key);

describe('map-groups', () => {
  it('ao afastar, somem nesta ordem: CTO, CEO; a OLT fica', () => {
    const gap = px(60, 15);
    const elements = [at('CEO', 'ceo', gap), at('CTO', 'cto', -gap), at('olt', 'olt', 0)];
    expect(keys(shown(elements, DETAIL_ZOOM))).toHaveLength(3);
    const order: string[] = [];
    for (let zoom = DETAIL_ZOOM - 1; zoom >= 10; zoom--) {
      const visible = keys(shown(elements, zoom));
      for (const element of elements) {
        if (!visible.includes(element.key) && !order.includes(element.key)) order.push(element.key);
      }
      expect(visible).toContain('olt:olt');
    }
    expect(order).toEqual(['box:cto', 'box:ceo']);
  });

  it('a CTO é absorvida antes da CEO à mesma distância da OLT', () => {
    const gap = px(60, 14);
    const result = shown([at('CTO', 'cto', -gap), at('CEO', 'ceo', gap), at('olt', 'olt', 0)], 14);
    expect(keys(result).sort()).toEqual(['box:ceo', 'olt:olt']);
    expect(result.find((item) => item.element.key === 'olt:olt')!.absorbed.map((e) => e.key)).toEqual(['box:cto']);
  });

  it('o mais importante fica, no lugar dele, seja qual for a ordem da lista', () => {
    const result = shown([at('CTO', 'a', 0), at('DIO', 'd', px(5, 14)), at('olt', 'o', px(10, 14))], 14);
    expect(keys(result)).toEqual(['olt:o']);
    expect(result[0].absorbed).toHaveLength(2);
  });

  it('rede só de CTOs: uma fica por todas, o mapa nunca parece vazio', () => {
    const result = shown([at('CTO', 'a', 0), at('CTO', 'b', px(5, 12)), at('CTO', 'c', px(8, 12))], 12);
    expect(keys(result)).toEqual(['box:a']);
    expect(result[0].absorbed).toHaveLength(2);
  });

  it('cliente não aparece só por aproximar o mapa, nem entra na conta do grupo', () => {
    const elements = [at('CTO', 'a', 0), at('customer', 'c', px(5, 16))];
    expect(keys(shown(elements, 17))).toEqual(['box:a']);
    expect(keys(shown(elements, 21))).toEqual(['box:a']);
    const far = shown(elements, 16);
    expect(keys(far)).toEqual(['box:a']);
    expect(far[0].absorbed).toEqual([]);
  });

  it('cliente da CTO selecionada aparece em qualquer zoom', () => {
    const elements = [at('CTO', 'a', 0), at('customer', 'c', 1), at('customer', 'x', 2)];
    expect(keys(shown(elements, 12, ['box:a', 'customer:c']))).toEqual(['box:a', 'customer:c']);
  });

  it('selecionado que estava absorvido aparece e sai da conta', () => {
    const elements = [at('olt', 'o', 0), at('CTO', 'a', px(5, 13)), at('CTO', 'b', px(9, 13))];
    const result = shown(elements, 13, ['box:a']);
    expect(keys(result)).toEqual(['olt:o', 'box:a']);
    expect(result[0].absorbed.map((e) => e.key)).toEqual(['box:b']);
  });

  it('só o que está na área da tela, sem mudar os grupos', () => {
    const elements = [at('CTO', 'a', 0), at('CTO', 'b', 10), at('customer', 'c', 0), at('customer', 'd', 10)];
    const always = ['customer:c', 'customer:d'];
    const bounds = { south: -1, west: -1, north: 1, east: 1 };
    expect(keys(shown(elements, 17, always, bounds))).toEqual(['box:a', 'customer:c']);
  });

  it('para a animação: onde fica quem representa cada item absorvido', () => {
    const elements = [at('CTO', 'a', px(5, 14)), at('olt', 'o', 0), at('CTO', 'longe', 5)];
    const leaders = leaderPositions(elements, groupElements(elements, 14));
    expect([...leaders]).toEqual([['box:a', { lat: 0, lng: 0 }]]);
  });

  it('caixa cujos clientes aparecem: a selecionada ou a do cliente selecionado', () => {
    const customers = [{ id: 'c', boxId: 'b1' }, { id: 'solto' }];
    expect(contextBoxId(at('CTO', 'b1', 0), customers)).toBe('b1');
    expect(contextBoxId(at('customer', 'c', 0), customers)).toBe('b1');
    expect(contextBoxId(at('customer', 'solto', 0), customers)).toBeNull();
    expect(contextBoxId(at('olt', 'o', 0), customers)).toBeNull();
    expect(contextBoxId(null, customers)).toBeNull();
  });

  it('clientes ligados a uma caixa', () => {
    const customers = [{ id: '1', boxId: 'b1' }, { id: '2', boxId: 'b2' }, { id: '3' }];
    expect([...customerKeysOfBox(customers, 'b1')]).toEqual(['customer:1']);
    expect(customerKeysOfBox(customers, null).size).toBe(0);
  });
});
