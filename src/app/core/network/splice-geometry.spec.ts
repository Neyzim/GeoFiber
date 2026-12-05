import { autoScrollStep, curve, fanPaths, hitRow, rowY } from './splice-geometry';

describe('splice-geometry', () => {
  it('linhas a cada 34 px a partir de 28', () => {
    expect(rowY(0)).toBe(28);
    expect(rowY(3)).toBe(130);
  });

  it('curva bézier com os controles no meio', () => {
    expect(curve(0, 0, 100, 50)).toBe('M 0 0 C 50 0, 50 50, 100 50');
  });

  it('acerta a linha pelo centro, com folga de 17 px', () => {
    expect(hitRow(28, 12)).toBe(0);
    expect(hitRow(44, 12)).toBe(0);
    expect(hitRow(46, 12)).toBe(1);
    expect(hitRow(5, 12)).toBeNull();
    expect(hitRow(rowY(12), 12)).toBeNull();
  });

  it('rola sozinho perto das bordas, proporcional, até 12 px por quadro', () => {
    expect(autoScrollStep(300, 0, 600)).toBe(0);
    expect(autoScrollStep(0, 0, 600)).toBe(-12);
    expect(autoScrollStep(600, 0, 600)).toBe(12);
    expect(autoScrollStep(20, 0, 600)).toBe(-6);
  });

  it('leque: uma curva por porta, todas a partir do bloco do splitter', () => {
    const paths = fanPaths(40, 100, 150, [20, 60, 100]);
    expect(paths).toHaveLength(3);
    for (const path of paths) expect(path.startsWith('M 40 100')).toBe(true);
  });
});
