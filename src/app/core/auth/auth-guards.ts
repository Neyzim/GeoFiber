import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthSession } from './auth-session';

/** Só caminhos internos (`/…`, nunca `//…` nem `/\…`): evita mandar a pessoa para outro site. */
export function safeReturnUrl(value: string | null | undefined): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  return value;
}

/** Telas da rede: espera a sessão; quem não entrou (ou está sem conexão) vai para `/entrar`. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const session = inject(AuthSession);
  const router = inject(Router);
  if ((await session.start()) === 'signedIn') return true;
  const queryParams = state.url && state.url !== '/' ? { voltar: state.url } : {};
  return router.createUrlTree(['/entrar'], { queryParams });
};

/** `/entrar`: quem já entrou vai direto para o mapa. */
export const guestGuard: CanActivateFn = async () => {
  const session = inject(AuthSession);
  const router = inject(Router);
  return (await session.start()) === 'signedIn' ? router.createUrlTree(['/']) : true;
};

/** Tela de provedores (`/plataforma`): só o dono da plataforma. Vem depois do `authGuard`. */
export const platformGuard: CanActivateFn = async () => {
  const session = inject(AuthSession);
  const router = inject(Router);
  return (await session.start()) === 'signedIn' && session.isPlatformAdmin() ? true : router.createUrlTree(['/']);
};

/**
 * Telas da rede: o dono da plataforma fora de um provedor não tem rede para ver e vai para a lista de
 * provedores. Vem depois do `authGuard`.
 */
export const tenantGuard: CanActivateFn = async () => {
  const session = inject(AuthSession);
  const router = inject(Router);
  await session.start();
  return session.tenantId() === null && session.isPlatformAdmin() ? router.createUrlTree(['/plataforma']) : true;
};

/** Telas de administrador: quem não é ADMIN vai para o mapa. Vem depois do `authGuard` na rota. */
/** Telas só de quem edita a rede (Modelos de caixas e cabos): o Visualizador volta ao mapa (RI-53). */
export const networkEditorGuard: CanActivateFn = async () => {
  const session = inject(AuthSession);
  const router = inject(Router);
  return (await session.start()) === 'signedIn' && session.canEditNetwork() ? true : router.createUrlTree(['/']);
};

export const adminGuard: CanActivateFn = async () => {
  const session = inject(AuthSession);
  const router = inject(Router);
  return (await session.start()) === 'signedIn' && session.isAdmin() ? true : router.createUrlTree(['/']);
};
