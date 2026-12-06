import { UserRole } from '../api/api-types';

const ROLE_TEXT: Record<UserRole, string> = {
  ADMIN: 'Administrador',
  MEMBER: 'Técnico',
  VIEWER: 'Visualizador',
};

/** Papel em português para a tela ("Administrador", "Técnico"). */
export function roleText(role: UserRole | null): string {
  return role ? ROLE_TEXT[role] : '';
}

/** Administrador e Técnico criam, alteram e excluem na rede; Visualizador só consulta (RI-53). */
export function canEditNetwork(role: UserRole | null): boolean {
  return role === 'ADMIN' || role === 'MEMBER';
}
