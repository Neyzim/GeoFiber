import { UserRole } from '../api/api-types';

export interface TokenClaims {
  userId: string | null;
  /** Papel no provedor do token. */
  role: UserRole | null;
  /** Provedor do token (`tid`); `null` para o dono da plataforma fora de um provedor. */
  tenantId: string | null;
  /** Dono da plataforma (`pa`). */
  platformAdmin: boolean;
}

const ROLES: readonly UserRole[] = ['ADMIN', 'MEMBER', 'VIEWER'];
const EMPTY: TokenClaims = { userId: null, role: null, tenantId: null, platformAdmin: false };

/**
 * Lê `sub`, `role`, `tid` e `pa` do payload do JWT, só para a interface (mostrar ou esconder partes
 * da tela). Não confere a assinatura: quem decide o acesso é o backend. Nunca lança.
 */
export function readTokenClaims(token: string): TokenClaims {
  try {
    const part = token.split('.')[1];
    if (!part) return EMPTY;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const payload: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (typeof payload !== 'object' || payload === null) return EMPTY;
    const { sub, role, tid, pa } = payload as Record<string, unknown>;
    return {
      userId: typeof sub === 'string' ? sub : null,
      role: ROLES.includes(role as UserRole) ? (role as UserRole) : null,
      tenantId: typeof tid === 'string' ? tid : null,
      platformAdmin: pa === true,
    };
  } catch {
    return EMPTY;
  }
}
