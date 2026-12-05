import { MapCable, MapElement } from './map-element';
import { SearchGroup, searchKey, searchNetwork } from './global-search';

function element(key: string, name: string, group: MapElement['group'], status: MapElement['status'] = 'ACTIVE'): MapElement {
  const [kind, id] = key.split(':') as [MapElement['kind'], string];
  return { key, kind, id, group, name, status, position: { lat: 0, lng: 0 }, details: [] };
}

function cable(id: string, name: string): MapCable {
  return {
    id,
    name,
    role: 'DROP',
    status: 'PLANNED',
    points: [],
    fiberCapacity: 1,
    lengthMeters: null,
    details: [],
  };
}

const elements: MapElement[] = [
  element('customer:u1', 'João Silva', 'customer'),
  element('customer:u2', 'Cliente 12 da praça', 'customer'),
  element('box:b12', 'CTO-12', 'CTO'),
  element('box:b01', 'CTO-01', 'CTO'),
  element('box:b02', 'Rua CTO norte', 'CEO'),
  element('olt:o1', 'OLT Central', 'olt'),
];
const cables: MapCable[] = [cable('c1', 'Drop Rua 12'), cable('c2', 'Drop Rua das Flores')];

const names = (groups: SearchGroup[]) => groups.flatMap((g) => g.hits.map((h) => h.name));

describe('searchKey', () => {
  it('tira acento, caixa e pontuação', () => {
    expect(searchKey('CTO-12 São')).toBe('cto12sao');
  });
});

describe('searchNetwork', () => {
  it('termo curto não busca', () => {
    expect(searchNetwork('c', elements, cables)).toEqual([]);
    expect(searchNetwork(' - ', elements, cables)).toEqual([]);
  });

  it('ignora acento, caixa e pontuação', () => {
    expect(names(searchNetwork('joao', elements, cables))).toContain('João Silva');
    expect(names(searchNetwork('cto 12', elements, cables))).toContain('CTO-12');
  });

  it('agrupa na ordem Clientes, Caixas, OLTs, Cabos e omite vazios', () => {
    expect(searchNetwork('12', elements, cables).map((g) => g.label)).toEqual(['Clientes', 'Caixas', 'Cabos']);
    expect(searchNetwork('12', elements, cables).map((g) => g.key)).toEqual(['customer', 'box', 'cable']);
  });

  it('começa-com vem antes de contém, depois ordem alfabética', () => {
    const boxes = searchNetwork('cto', elements, cables).find((g) => g.key === 'box')!;
    expect(boxes.hits.map((h) => h.name)).toEqual(['CTO-01', 'CTO-12', 'Rua CTO norte']);
  });

  it('limita por grupo', () => {
    const many = Array.from({ length: 8 }, (_, i) => element(`box:m${i}`, `CTO-${i}`, 'CTO'));
    expect(searchNetwork('cto', many, [], 5)[0].hits.length).toBe(5);
    expect(searchNetwork('cto', many, [])[0].hits.length).toBe(5);
  });

  it('monta a dica em pt-BR sem código do backend', () => {
    const hit = searchNetwork('cto-12', elements, cables)[0].hits[0];
    expect(hit.hint).toBe('CTO · Ativo');
    expect(hit.key).toBe('box:b12');
    expect(hit.target).toEqual({ type: 'element', key: 'box:b12' });
  });

  it('cabo vira alvo de cabo com a função e a situação', () => {
    const hit = searchNetwork('drop rua', elements, cables).find((g) => g.key === 'cable')!.hits[0];
    expect(hit.target).toEqual({ type: 'cable', id: 'c1' });
    expect(hit.key).toBe('cable:c1');
    expect(hit.hint).toBe('Drop · Planejado');
  });
});
