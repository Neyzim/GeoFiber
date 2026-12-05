const HOUR_MS = 3_600_000;

/** Quanto falta para a demonstração acabar, em horas inteiras (arredondado para cima). */
export function demoRemainingText(expiresAt: string | null | undefined, now: number): string | null {
  if (!expiresAt) return null;
  const end = Date.parse(expiresAt);
  if (Number.isNaN(end)) return null;
  const hours = Math.ceil((end - now) / HOUR_MS);
  return hours <= 1 ? 'os dados somem em menos de 1 h' : `os dados somem em ${hours} h`;
}
