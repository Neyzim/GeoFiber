import { Injectable, computed, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { PlatformUserResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { NotificationService } from '../../core/services/notification';

/** Sem maiúsculas nem acentos, para a busca. */
function fold(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Contas da página Pessoas (`/plataforma/pessoas`). Escritas pessimistas (recarrega depois da resposta);
 * uma troca por vez. A busca filtra na tela, por nome ou e-mail.
 */
@Injectable()
export class PeopleStore {
  private readonly api = inject(PlatformApi);
  private readonly notifications = inject(NotificationService);

  private readonly _accounts = signal<readonly PlatformUserResponse[]>([]);
  private readonly _loading = signal(false);
  private readonly _loadError = signal<string | null>(null);
  private readonly _busyId = signal<string | null>(null);
  private loading$: Subscription | null = null;

  readonly query = signal('');
  readonly loading = this._loading.asReadonly();
  readonly loadError = this._loadError.asReadonly();
  readonly busyId = this._busyId.asReadonly();
  readonly visible = computed(() => {
    const query = fold(this.query().trim());
    const accounts = this._accounts();
    if (!query) return accounts;
    return accounts.filter((account) => fold(`${account.name ?? ''} ${account.email ?? ''}`).includes(query));
  });

  load(): void {
    this.loading$?.unsubscribe();
    this._loading.set(true);
    this._loadError.set(null);
    this.loading$ = this.api.accounts().subscribe({
      next: (accounts) => {
        this._accounts.set(accounts);
        this._loading.set(false);
      },
      error: (error: unknown) => {
        this._accounts.set([]);
        this._loadError.set(parseApiError(error).message);
        this._loading.set(false);
      },
    });
  }

  /** Bloquear: a pessoa não entra em nenhum provedor. Desbloquear devolve o acesso. */
  setActive(account: PlatformUserResponse, active: boolean): void {
    if (this._busyId() !== null || !account.id) return;
    this._busyId.set(account.id);
    this.api.setAccountActive(account.id, active).subscribe({
      next: () => {
        this._busyId.set(null);
        this.notifications.success(`Conta de ${account.name} ${active ? 'desbloqueada' : 'bloqueada'}.`);
        this.load();
      },
      error: (error: unknown) => {
        this._busyId.set(null);
        this.notifications.apiError(error);
      },
    });
  }
}
