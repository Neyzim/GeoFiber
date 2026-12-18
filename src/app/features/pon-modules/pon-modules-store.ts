import { Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { PonModuleResponse } from '../../core/api/api-types';
import { PonModuleApi } from '../../core/api/resources/pon-module-api';
import { NotificationService } from '../../core/services/notification';

/** Catálogo de módulos da porta PON da `PonModulesPage` (RI-66). Escritas pessimistas: recarrega tudo. */
@Injectable()
export class PonModulesStore {
  private readonly api = inject(PonModuleApi);
  private readonly notifications = inject(NotificationService);

  private readonly _modules = signal<readonly PonModuleResponse[]>([]);
  private readonly _loading = signal(false);
  private readonly _loadError = signal<string | null>(null);
  private readonly _busyId = signal<string | null>(null);
  private loading$: Subscription | null = null;

  readonly modules = this._modules.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly loadError = this._loadError.asReadonly();
  /** Módulo sendo excluído agora. */
  readonly busyId = this._busyId.asReadonly();

  load(): void {
    this.loading$?.unsubscribe();
    this._loading.set(true);
    this._loadError.set(null);
    this.loading$ = this.api.list().subscribe({
      next: (modules) => {
        this._modules.set(modules);
        this._loading.set(false);
      },
      error: (error: unknown) => {
        this._modules.set([]);
        this._loadError.set(parseApiError(error).message);
        this._loading.set(false);
      },
    });
  }

  remove(module: PonModuleResponse): void {
    if (this._busyId() !== null || !module.id) return;
    this._busyId.set(module.id);
    this.api.delete(module.id).subscribe({
      next: () => {
        this._busyId.set(null);
        this.notifications.success(`Módulo ${module.name} excluído.`);
        this.load();
      },
      error: (error: unknown) => {
        this._busyId.set(null);
        this.notifications.apiError(error);
      },
    });
  }
}
