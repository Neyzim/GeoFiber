import { DOCUMENT, Injectable, inject } from '@angular/core';

/**
 * Carrega um endereço do zero (`location.assign`). Usado ao trocar de provedor: nenhum store, cache
 * ou mapa do provedor anterior sobrevive; o cookie de refresh mantém a sessão.
 */
@Injectable({ providedIn: 'root' })
export class AppReload {
  private location: Location | null = inject(DOCUMENT).defaultView?.location ?? null;

  to(url: string): void {
    this.location?.assign(url);
  }

  /** Só para testes. */
  useLocation(location: Location): void {
    this.location = location;
  }
}
