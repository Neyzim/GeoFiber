import { SplitterResponse } from '../api/api-types';
import {
  SHARE_PRESETS,
  lossText,
  missingShares,
  outputShareText,
  equalShares,
  presetShares,
  splitRest,
  shareSummary,
  validateShares,
} from './splitter-shares';

function splitter(balanced: boolean, ratio: SplitterResponse['ratio'], shares: (number | undefined)[]): SplitterResponse {
  return {
    id: 's1',
    ratio,
    balanced,
    ports: [
      { id: 'in', portNumber: 1, direction: 'INPUT' },
      ...shares.map((share, index) => ({
        id: `o${index + 1}`,
        portNumber: index + 2,
        direction: 'OUTPUT' as const,
        sharePercent: share,
      })),
    ],
  };
}

describe('splitter-shares', () => {
  it('lista do 1:2: a saída 1 é a menor', () => {
    expect(SHARE_PRESETS).toEqual([1, 2, 5, 10, 15, 20, 25, 30, 35, 40, 45]);
    expect(presetShares(10)).toEqual([10, 90]);
  });

  it('partes iguais: a soma passa na conferência em todas as divisões', () => {
    expect(equalShares(4)).toEqual([25, 25, 25, 25]);
    expect(equalShares(8)).toEqual(Array(8).fill(12.5));
    for (const count of [4, 8, 16, 32, 64]) expect(validateShares(equalShares(count))).toBeNull();
  });

  it('divide o resto entre as saídas que não foram mudadas', () => {
    expect(splitRest([40, 25, 25, 25], new Set([0]))).toEqual([40, 20, 20, 20]);
    expect(splitRest([40, 25, 25, 10], new Set([0, 3]))).toEqual([40, 25, 25, 10]);
    expect(validateShares(splitRest([50, ...equalShares(64).slice(1)], new Set([0]))!)).toBeNull();
  });

  it('sem resto para dividir: nada mudado, tudo mudado ou já passou de 100', () => {
    expect(splitRest([25, 25, 25, 25], new Set())).toBeNull();
    expect(splitRest([10, 20, 30, 30], new Set([0, 1, 2, 3]))).toBeNull();
    expect(splitRest([100, 25, 25, 25], new Set([0]))).toBeNull();
    expect(splitRest([60, 50, 25, 25], new Set([0, 1]))).toBeNull();
  });

  it('resumo da proporção: 1:2 com porcentagens, outros e sem porcentagens', () => {
    expect(shareSummary(splitter(false, 'RATIO_1_2', [10, 90]))).toBe('10/90');
    expect(shareSummary(splitter(false, 'RATIO_1_2', [2.5, 97.5]))).toBe('2,5/97,5');
    expect(shareSummary(splitter(false, 'RATIO_1_4', [10, 20, 30, 40]))).toBe('desbalanceado');
    expect(shareSummary(splitter(false, 'RATIO_1_2', [undefined, undefined]))).toBe('desbalanceado');
    expect(shareSummary(splitter(true, 'RATIO_1_8', []))).toBeNull();
  });

  it('porcentagem da saída', () => {
    expect(outputShareText({ sharePercent: 10 })).toBe('10%');
    expect(outputShareText({ sharePercent: 15.3 })).toBe('15,3%');
    expect(outputShareText({})).toBe('');
  });

  it('desbalanceado antigo, sem porcentagens', () => {
    expect(missingShares(splitter(false, 'RATIO_1_2', [undefined, undefined]))).toBe(true);
    expect(missingShares(splitter(false, 'RATIO_1_2', [10, 90]))).toBe(false);
    expect(missingShares(splitter(true, 'RATIO_1_8', [undefined]))).toBe(false);
  });

  it('confere as porcentagens antes de enviar', () => {
    expect(validateShares([10, 90])).toBeNull();
    expect(validateShares([10, 89.6])).toBeNull();
    expect(validateShares([10, null])).toBe('Preencha a porcentagem de cada saída.');
    expect(validateShares([0, 100])).toBe('Cada porcentagem fica entre 0 e 100.');
    expect(validateShares([10, 80])).toBe('As porcentagens somam 90%; precisam somar 100%.');
  });

  it('perda da saída: a gravada vence o padrão', () => {
    expect(lossText({ direction: 'OUTPUT', attenuationDb: 9.8, defaultAttenuationDb: 10.5 })).toBe('Perda 9,8 dB');
    expect(lossText({ direction: 'OUTPUT', defaultAttenuationDb: 10.5 })).toBe('Perda 10,5 dB (padrão)');
    expect(lossText({ direction: 'OUTPUT', defaultAttenuationDb: 0.96 })).toBe('Perda 0,96 dB (padrão)');
    expect(lossText({ direction: 'OUTPUT' })).toBe('Perda sem padrão: informe a proporção');
    expect(lossText({ direction: 'INPUT' })).toBe('');
  });
});
