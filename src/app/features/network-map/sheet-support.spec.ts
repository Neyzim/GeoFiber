import { boxTabs, cableDeleteMessage } from './sheet-support';

describe('boxTabs', () => {
  it('returns Resumo and Portas for CTO without splice content', () => {
    const tabs = boxTabs('CTO', false);
    expect(tabs.map((t) => t.label)).toEqual(['Resumo', 'Portas']);
  });

  it('returns Resumo, Portas, and Fusões for CTO with splice content', () => {
    const tabs = boxTabs('CTO', true);
    expect(tabs.map((t) => t.label)).toEqual(['Resumo', 'Portas', 'Fusões']);
  });

  it('returns Resumo, Fusões, and Splitters for CEO', () => {
    const tabs = boxTabs('CEO', false);
    expect(tabs.map((t) => t.label)).toEqual(['Resumo', 'Fusões', 'Splitters']);
  });

  it('returns Resumo, Fusões, and Splitters for DIO', () => {
    const tabs = boxTabs('DIO', true);
    expect(tabs.map((t) => t.label)).toEqual(['Resumo', 'Fusões', 'Splitters']);
  });
});

describe('cableDeleteMessage', () => {
  it('sem tubos, pede a confirmação simples', () => {
    expect(cableDeleteMessage('CABO-07', 0, 0)).toBe(
      'Tem certeza que deseja excluir "CABO-07"? A ação não pode ser desfeita.',
    );
  });

  it('com tubos, diz quantos tubos e fibras saem junto', () => {
    expect(cableDeleteMessage('CABO-07', 2, 24)).toBe(
      'Excluir o cabo "CABO-07" e os 2 tubos e 24 fibras dele? A ação não pode ser desfeita.',
    );
  });

  it('usa o singular de tubo e de fibra', () => {
    expect(cableDeleteMessage('CABO-07', 1, 12)).toBe(
      'Excluir o cabo "CABO-07" e o 1 tubo e 12 fibras dele? A ação não pode ser desfeita.',
    );
    expect(cableDeleteMessage('CABO-07', 1, 1)).toContain('o 1 tubo e 1 fibra dele');
  });
});
