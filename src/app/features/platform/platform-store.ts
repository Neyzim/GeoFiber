import { Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { TenantAdminResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { NotificationService } from '../../core/services/notification';

/** Lista de provedores de `/plataforma`. Escritas pessimistas: recarrega depois que o backend confirma. */
@Injectable()
export class PlatformStore {
  private readonly api = inject(PlatformApi);
  private readonly notifications = inject(NotificationService);

  private readonly _tenants = signal<readonly TenantAdminResponse[]>([]);
  private readonly _loading = signal(false);
  private readonly _loadError = signal<string | null>(null);
  private readonly _busyId = signal<string | null>(null);
  private loading$: Subscription | null = null;

  readonly tenants = this._tenants.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly loadError = this._loadError.asReadonly();
  /** Provedor cuja situação está sendo trocada agora. */
  readonly busyId = this._busyId.asReadonly();

  load(): void {
    this.loading$?.unsubscribe();
    this._loading.set(true);
    this._loadError.set(null);
    this.loading$ = this.api.list().subscribe({
      next: (tenants) => {
        this._tenants.set(tenants);
        this._loading.set(false);
      },
      error: (error: unknown) => {
        this._tenants.set([]);
        this._loadError.set(parseApiError(error).message);
        this._loading.set(false);
      },
    });
  }

  setActive(tenant: TenantAdminResponse, active: boolean): void {
    if (this._busyId() !== null || !tenant.id) return;
    this._busyId.set(tenant.id);
    this.api.update(tenant.id, { active }).subscribe({
      next: () => {
        this._busyId.set(null);
        this.notifications.success(`${tenant.name} ${active ? 'reativado' : 'desativado'}.`);
        this.load();
      },
      error: (error: unknown) => {
        this._busyId.set(null);
        this.notifications.apiError(error);
      },
    });
  }
}
