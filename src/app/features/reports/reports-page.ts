import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { Observable, shareReplay } from 'rxjs';
import { OccupancyReport } from '../../core/api/api-types';
import { ReportApi } from '../../core/api/resources/report-api';
import { AuthSession } from '../../core/auth/auth-session';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { CsvDownloadService } from '../../core/reports/csv-download';
import { GeoArea, ctoOccupancyCsv, networkSummaryCsv, ponOccupancyCsv } from '../../core/reports/report-csv';
import { MapViewportService } from '../../core/services/map-viewport';
import { NotificationService } from '../../core/services/notification';
import { PageHeaderComponent } from '../../shared/shell/page-header';

type ReportId = 'portas-pon' | 'ctos' | 'resumo';

/**
 * `/relatorios` (RI-60): planilhas CSV de ocupação (portas PON e CTOs) e do resumo da rede, da rede
 * toda ou só da última área vista no mapa. Clientes afetados e histórico baixam nas próprias telas.
 */
@Component({
  selector: 'app-reports-page',
  imports: [MatButtonModule, MatIconModule, PageHeaderComponent, RouterLink],
  templateUrl: './reports-page.html',
  styleUrl: './reports-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReportsPage {
  private readonly api = inject(ReportApi);
  private readonly repository = inject(NetworkMapRepository);
  private readonly viewport = inject(MapViewportService);
  private readonly download = inject(CsvDownloadService);
  private readonly notifications = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly session = inject(AuthSession);

  protected readonly mapArea = this.viewport.lastArea;
  protected readonly useMapArea = signal(false);
  protected readonly busy = signal<ReportId | null>(null);
  protected readonly networkReady = computed(() => this.repository.loadState() === 'ready');
  private occupancy$: Observable<OccupancyReport> | null = null;

  constructor() {
    if (this.repository.loadState() !== 'ready' && this.repository.loadState() !== 'loading') {
      this.repository.load();
    }
  }

  protected setArea(useMap: boolean): void {
    this.useMapArea.set(useMap && this.mapArea() !== null);
  }

  protected build(id: ReportId): void {
    if (this.busy()) return;
    this.busy.set(id);
    const area: GeoArea | null = this.useMapArea() ? this.mapArea() : null;
    this.occupancy()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (report) => {
          this.busy.set(null);
          if (id === 'portas-pon') this.download.save('ocupacao-portas-pon.csv', ponOccupancyCsv(report, area));
          if (id === 'ctos') this.download.save('ocupacao-ctos.csv', ctoOccupancyCsv(report, area));
          if (id === 'resumo') {
            const source = {
              cables: this.repository.cables(),
              boxes: this.repository.boxes(),
              olts: this.repository.olts(),
              customers: this.repository.customers(),
              occupancy: report,
            };
            this.download.save('resumo-da-rede.csv', networkSummaryCsv(source, area));
          }
        },
        error: (error: unknown) => {
          this.busy.set(null);
          this.occupancy$ = null;
          this.notifications.apiError(error);
        },
      });
  }

  /** A ocupação é pedida uma vez por visita à tela e serve às três planilhas (de novo após um erro). */
  private occupancy(): Observable<OccupancyReport> {
    this.occupancy$ ??= this.api.occupancy().pipe(shareReplay(1));
    return this.occupancy$;
  }
}
