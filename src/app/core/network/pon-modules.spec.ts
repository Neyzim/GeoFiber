import { PON_CLASSES, classesOf, formatDbm, moduleDetail, portModuleText, technologyLabel } from './pon-modules';

describe('pon-modules', () => {
  it('classes de cada tecnologia, sem código do backend na tela', () => {
    expect(classesOf('GPON').map((c) => c.label)).toEqual(['B+', 'C+', 'C++']);
    expect(classesOf('XGS_PON').map((c) => c.label)).toEqual(['N1', 'N2', 'E1']);
    expect(PON_CLASSES).toHaveLength(6);
    expect(technologyLabel('XGS_PON')).toBe('XGS-PON');
  });

  it('potência com sinal e uma casa', () => {
    expect(formatDbm(3)).toBe('+3 dBm');
    expect(formatDbm(1.5)).toBe('+1,5 dBm');
    expect(formatDbm(-30)).toBe('-30 dBm');
    expect(formatDbm(0)).toBe('0 dBm');
  });

  it('resumo do módulo', () => {
    expect(
      moduleDetail({ technology: 'GPON', budgetClass: 'C_PLUS', txPowerDbm: 3, onuSensitivityDbm: -30 }),
    ).toBe('GPON classe C+ · saída +3 dBm · ONU até -30 dBm');
  });

  it('módulo da porta', () => {
    expect(portModuleText({ ponModuleName: 'GPON C+' })).toBe('Módulo GPON C+');
    expect(portModuleText({})).toBe('Sem módulo');
  });
});
