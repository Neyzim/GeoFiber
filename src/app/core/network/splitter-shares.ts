/**
 * Splitter desbalanceado (RI-65; backend RN-48): a porcentagem de cada saída e a perda de cada saída.
 * A perda padrão vem pronta do backend (`defaultAttenuationDb`); a tela só a mostra.
 */
import { SplitterPortResponse, SplitterResponse } from '../api/api-types';

/** Lista do 1:2: a porcentagem da saída 1, a menor ("10" = 10/90). */
export const SHARE_PRESETS: readonly number[] = [1, 2, 5, 10, 15, 20, 25, 30, 35, 40, 45];

/** Diferença aceita entre a soma e 100 (a mesma do backend). */
const SUM_TOLERANCE = 0.5;

const PERCENT = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const LOSS = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });

/** 10 → [10, 90]. */
export function presetShares(smaller: number): number[] {
  return [smaller, 100 - smaller];
}

/** Todas as saídas com a mesma parte: 4 → [25, 25, 25, 25]. */
export function equalShares(count: number): number[] {
  return Array.from({ length: count }, () => roundShare(100 / count));
}

/**
 * Mantém as saídas mudadas (`fixed`, por índice) e divide o que falta para 100 igualmente entre as
 * outras. `null` quando não há o que dividir: nenhuma mudada, todas mudadas ou nada sobrando.
 */
export function splitRest(shares: readonly (number | null)[], fixed: ReadonlySet<number>): (number | null)[] | null {
  const others = shares.filter((_, index) => !fixed.has(index)).length;
  if (others === 0 || others === shares.length) return null;
  const used = shares.reduce<number>((total, share, index) => total + (fixed.has(index) ? (share ?? 0) : 0), 0);
  const each = roundShare((100 - used) / others);
  if (each <= 0) return null;
  return shares.map((share, index) => (fixed.has(index) ? share : each));
}

/** Duas casas: evita 92.49999. */
export function roundShare(value: number): number {
  return Math.round(value * 100) / 100;
}

function outputs(splitter: Pick<SplitterResponse, 'ports'>): SplitterPortResponse[] {
  return (splitter.ports ?? [])
    .filter((port) => port.direction === 'OUTPUT')
    .sort((a, b) => (a.portNumber ?? 0) - (b.portNumber ?? 0));
}

/** Desbalanceado com alguma saída sem porcentagem (cadastrado antes da regra). */
export function missingShares(splitter: Pick<SplitterResponse, 'balanced' | 'ports'>): boolean {
  return splitter.balanced === false && outputs(splitter).some((port) => port.sharePercent == null);
}

/**
 * O que vai depois de "Splitter 1:2" no nome: "10/90" no 1:2 com porcentagens; "desbalanceado" nos
 * outros desbalanceados (ou sem porcentagens); nada no balanceado.
 */
export function shareSummary(splitter: Pick<SplitterResponse, 'ratio' | 'balanced' | 'ports'>): string | null {
  if (splitter.balanced !== false) return null;
  if (splitter.ratio !== 'RATIO_1_2' || missingShares(splitter)) return 'desbalanceado';
  return outputs(splitter)
    .map((port) => PERCENT.format(port.sharePercent ?? 0))
    .join('/');
}

/** "10%", ou vazio quando a saída não tem porcentagem. */
export function outputShareText(port: Pick<SplitterPortResponse, 'sharePercent'>): string {
  return port.sharePercent == null ? '' : `${PERCENT.format(port.sharePercent)}%`;
}

/** Confere as porcentagens digitadas; devolve a frase do erro ou `null`. */
export function validateShares(shares: readonly (number | null | undefined)[]): string | null {
  if (shares.some((share) => share == null || Number.isNaN(share))) {
    return 'Preencha a porcentagem de cada saída.';
  }
  const values = shares as number[];
  if (values.some((share) => share <= 0 || share >= 100)) {
    return 'Cada porcentagem fica entre 0 e 100.';
  }
  const sum = values.reduce((total, share) => total + share, 0);
  if (Math.abs(sum - 100) > SUM_TOLERANCE) {
    return `As porcentagens somam ${PERCENT.format(sum)}%; precisam somar 100%.`;
  }
  return null;
}

/** "Perda 9,8 dB" (a do fabricante, gravada) ou "Perda 10,5 dB (padrão)"; a entrada não tem. */
export function lossText(
  port: Pick<SplitterPortResponse, 'direction' | 'attenuationDb' | 'defaultAttenuationDb'>,
): string {
  if (port.direction !== 'OUTPUT') return '';
  if (port.attenuationDb != null) return `Perda ${LOSS.format(port.attenuationDb)} dB`;
  if (port.defaultAttenuationDb != null) return `Perda ${LOSS.format(port.defaultAttenuationDb)} dB (padrão)`;
  return 'Perda sem padrão: informe a proporção';
}
