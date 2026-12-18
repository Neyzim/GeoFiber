/**
 * Módulo da porta PON (RI-66; backend RN-49): nomes de tecnologia e classe para a tela e o resumo do
 * módulo. Os números vêm do catálogo do provedor; aqui só se formata.
 */
import { OltPortResponse, PonBudgetClass, PonModuleResponse, PonTechnology } from '../api/api-types';

export interface PonClassDefinition {
  value: PonBudgetClass;
  label: string;
  technology: PonTechnology;
}

export const PON_TECHNOLOGIES: readonly { value: PonTechnology; label: string }[] = [
  { value: 'GPON', label: 'GPON' },
  { value: 'XGS_PON', label: 'XGS-PON' },
];

export const PON_CLASSES: readonly PonClassDefinition[] = [
  { value: 'B_PLUS', label: 'B+', technology: 'GPON' },
  { value: 'C_PLUS', label: 'C+', technology: 'GPON' },
  { value: 'C_PLUS_PLUS', label: 'C++', technology: 'GPON' },
  { value: 'N1', label: 'N1', technology: 'XGS_PON' },
  { value: 'N2', label: 'N2', technology: 'XGS_PON' },
  { value: 'E1', label: 'E1', technology: 'XGS_PON' },
];

export function classesOf(technology: PonTechnology | undefined): PonClassDefinition[] {
  return PON_CLASSES.filter((item) => item.technology === technology);
}

export function technologyLabel(technology: PonTechnology | undefined): string {
  return PON_TECHNOLOGIES.find((item) => item.value === technology)?.label ?? '';
}

export function classLabel(budgetClass: PonBudgetClass | undefined): string {
  return PON_CLASSES.find((item) => item.value === budgetClass)?.label ?? '';
}

const DBM = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });

/** "+3 dBm", "-30 dBm". */
export function formatDbm(value: number | undefined): string {
  return value === undefined ? '' : `${DBM.format(value).replace('−', '-')} dBm`;
}

/** "GPON classe C+ · saída +3 dBm · ONU até -30 dBm". */
export function moduleDetail(
  module: Pick<PonModuleResponse, 'technology' | 'budgetClass' | 'txPowerDbm' | 'onuSensitivityDbm'>,
): string {
  return [
    `${technologyLabel(module.technology)} classe ${classLabel(module.budgetClass)}`,
    `saída ${formatDbm(module.txPowerDbm)}`,
    `ONU até ${formatDbm(module.onuSensitivityDbm)}`,
  ].join(' · ');
}

/** "Módulo GPON C+" ou "Sem módulo". */
export function portModuleText(port: Pick<OltPortResponse, 'ponModuleName'>): string {
  return port.ponModuleName ? `Módulo ${port.ponModuleName}` : 'Sem módulo';
}
