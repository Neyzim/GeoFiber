import { demoRemainingText } from './demo-time';

const HOUR = 3_600_000;
const NOW = Date.parse('2026-12-03T10:00:00Z');
const at = (ms: number) => new Date(NOW + ms).toISOString();

describe('demoRemainingText', () => {
  it('sem data não há texto', () => {
    expect(demoRemainingText(null, NOW)).toBeNull();
    expect(demoRemainingText(undefined, NOW)).toBeNull();
  });

  it('24 h exatas e 23h01 viram "em 24 h"', () => {
    expect(demoRemainingText(at(24 * HOUR), NOW)).toBe('os dados somem em 24 h');
    expect(demoRemainingText(at(23 * HOUR + 60_000), NOW)).toBe('os dados somem em 24 h');
  });

  it('menos de 1 h ou vencido vira "menos de 1 h"', () => {
    expect(demoRemainingText(at(59 * 60_000), NOW)).toBe('os dados somem em menos de 1 h');
    expect(demoRemainingText(at(-5 * 60_000), NOW)).toBe('os dados somem em menos de 1 h');
  });

  it('data ilegível não vira "NaN h"', () => {
    expect(demoRemainingText('amanhã', NOW)).toBeNull();
  });

  it('limite: 1 h exata é "menos de 1 h"; 1 h + 1 ms é "em 2 h"', () => {
    expect(demoRemainingText(at(HOUR), NOW)).toBe('os dados somem em menos de 1 h');
    expect(demoRemainingText(at(HOUR + 1), NOW)).toBe('os dados somem em 2 h');
  });
});
