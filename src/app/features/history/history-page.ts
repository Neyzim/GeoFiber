import { ChangeDetectionStrategy, Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { UserResponse } from '../../core/api/api-types';
import { AuditAction, AuditEntry, AuditKind } from '../../core/api/audit-types';
import { MembersApi } from '../../core/api/resources/members-api';
import { roleText } from '../../core/auth/roles';
import { entrySentence, groupByDay, periodBounds, personName, timeLabel } from '../../core/network/audit-view';
import { PageHeaderComponent } from '../../shared/shell/page-header';
import { HistoryDetail } from './history-detail';
import { HistoryStore } from './history-store';
import { CsvDownloadService } from '../../core/reports/csv-download';
import { auditCsv } from '../../core/reports/report-csv';
import { NotificationService } from '../../core/services/notification';

const SEARCH_DELAY_MS = 300;

/**
 * `/historico`: o administrador vê quem mudou o quê na rede, por dia, com filtros. Com `?item=` mostra só
 * o histórico de um item. A coluna da lista deixa espaço ao lado para o detalhe da entrada.
 */
@Component({
  selector: 'app-history-page',
  imports: [MatButtonModule, MatIconModule, PageHeaderComponent, HistoryDetail],
  providers: [HistoryStore],
  templateUrl: './history-page.html',
  styleUrl: './history-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HistoryPage implements OnInit {
  protected readonly store = inject(HistoryStore);
  private readonly members = inject(MembersApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly download = inject(CsvDownloadService);
  private readonly notifications = inject(NotificationService);
  protected readonly exporting = signal(false);

  protected readonly kinds: readonly { value: AuditKind; label: string }[] = [
    { value: 'OLT', label: 'OLT' },
    { value: 'BOX', label: 'Caixa' },
    { value: 'CABLE', label: 'Cabo' },
    { value: 'CUSTOMER', label: 'Cliente' },
    { value: 'MEMBERSHIP', label: 'Acesso da equipe' },
  ];
  protected readonly actions: readonly { value: AuditAction; label: string }[] = [
    { value: 'CREATE', label: 'Criou' },
    { value: 'UPDATE', label: 'Alterou' },
    { value: 'DELETE', label: 'Excluiu' },
  ];

  protected readonly team = signal<readonly UserResponse[]>([]);
  protected readonly itemMode = signal(false);
  private readonly fromDay = signal<string | null>(null);
  private readonly toDay = signal<string | null>(null);
  private searchTimer: ReturnType<typeof setTimeout> | null = null;

  private readonly roles = computed(() => new Map(this.team().map((user) => [user.id, user.role ?? null])));
  protected readonly groups = computed(() => groupByDay(this.store.entries(), new Date()));

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.clearSearchTimer());
    this.members.list().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({ next: (users) => this.team.set(users), error: () => this.team.set([]) });
    const item = this.route.snapshot.queryParamMap.get('item');
    if (item) {
      this.itemMode.set(true);
      this.store.setFilters({ itemId: item });
    } else {
      this.store.load();
    }
  }

  protected time(entry: AuditEntry): string {
    return timeLabel(entry.at ?? '');
  }

  protected sentence(entry: AuditEntry): string {
    return entrySentence(entry);
  }

  /** "Maria Silva (Membro)"; sem o papel quando a pessoa não está na lista da equipe. */
  protected who(entry: AuditEntry): string {
    const name = personName(entry.user);
    const role = entry.user?.id ? this.roles().get(entry.user.id) : null;
    return role ? `${name} (${roleText(role)})` : name;
  }

  /** Abre o mapa já mostrando o que esta entrada alterou. */
  protected showOnMap(entryId: string): void {
    void this.router.navigate(['/'], { queryParams: { historico: entryId } });
  }

  protected setKind(value: string): void {
    this.store.setFilters({ kind: (value || undefined) as AuditKind | undefined });
  }

  protected setAction(value: string): void {
    this.store.setFilters({ action: (value || undefined) as AuditAction | undefined });
  }

  protected setPerson(value: string): void {
    this.store.setFilters({ userId: value || undefined });
  }

  protected setFrom(day: string): void {
    this.fromDay.set(day || null);
    this.applyPeriod();
  }

  protected setTo(day: string): void {
    this.toDay.set(day || null);
    this.applyPeriod();
  }

  /** Espera a pessoa parar de digitar antes de buscar. */
  protected search(value: string): void {
    this.clearSearchTimer();
    this.searchTimer = setTimeout(() => {
      this.searchTimer = null;
      this.store.setFilters({ q: value.trim() || undefined });
    }, SEARCH_DELAY_MS);
  }

  protected showAll(): void {
    this.itemMode.set(false);
    this.store.setFilters({ itemId: undefined });
    void this.router.navigate([], { queryParams: { item: null }, queryParamsHandling: 'merge' });
  }

  private applyPeriod(): void {
    const bounds = periodBounds(this.fromDay(), this.toDay());
    this.store.setFilters({ from: bounds.from, to: bounds.to });
  }

  private clearSearchTimer(): void {
    if (this.searchTimer !== null) clearTimeout(this.searchTimer);
    this.searchTimer = null;
  }

  /** "Baixar planilha": todas as entradas com os filtros da tela (até 5.000), em CSV (RI-60). */
  protected exportCsv(): void {
    if (this.exporting()) return;
    this.exporting.set(true);
    this.store
      .exportEntries()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ entries, truncated }) => {
          this.exporting.set(false);
          this.download.save('historico.csv', auditCsv(entries));
          if (truncated) {
            this.notifications.info('A planilha tem as 5.000 alterações mais recentes. Use os filtros para ver as outras.');
          }
        },
        error: (error: unknown) => {
          this.exporting.set(false);
          this.notifications.apiError(error);
        },
      });
  }
}
