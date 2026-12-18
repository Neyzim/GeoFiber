import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { SheetDragDirective } from '../../shared/common/sheet-drag.directive';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ImpactBox } from '../../core/api/impact-types';
import { summaryLine, totalsLine, truncatedNote } from '../../core/network/impact-view';
import { ImpactStore } from './impact-store';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { CsvDownloadService } from '../../core/reports/csv-download';
import { impactCsv } from '../../core/reports/report-csv';

/**
 * Ficha do impacto de manutenção: quem fica sem sinal se o item sair ou parar, agrupado por caixa.
 * Usa o `ImpactStore` provido pela página do mapa. Só leitura.
 */
@Component({
  selector: 'app-impact-sheet',
  imports: [SheetDragDirective, MatButtonModule, MatIconModule, MatProgressBarModule, MatTooltipModule],
  templateUrl: './impact-sheet.html',
  styleUrls: ['../network-map/sheet-frame.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImpactSheetComponent {
  readonly store = inject(ImpactStore);
  private readonly repository = inject(NetworkMapRepository);
  private readonly download = inject(CsvDownloadService);
  readonly closed = output<void>();
  /** Clicar numa caixa da lista: a página enquadra a caixa no mapa. */
  readonly focusBox = output<string>();

  protected readonly title = 'Impacto de manutenção';
  /** Qual item está sendo analisado, pelo nome do backend (ex.: "OLT-1 · placa 1 · porta 3"). */
  protected readonly targetLabel = computed(() => this.store.response()?.target?.label ?? '');
  protected readonly summary = computed(() => {
    const response = this.store.response();
    return response ? summaryLine(response) : '';
  });
  protected readonly totals = computed(() => {
    const response = this.store.response();
    return response?.totals ? totalsLine(response.totals) : '';
  });
  protected readonly truncated = computed(() => {
    const response = this.store.response();
    return response ? truncatedNote(response) : null;
  });
  protected readonly boxes = computed<readonly ImpactBox[]>(() => this.store.response()?.boxes ?? []);

  protected readonly hasCustomers = computed(() => (this.store.response()?.totals?.customers ?? 0) > 0);

  /** "Baixar planilha": os clientes afetados, com contrato e situação do cadastro (RI-60). */
  protected exportCsv(): void {
    const response = this.store.response();
    if (!response) return;
    this.download.save(
      'clientes-afetados.csv',
      impactCsv(response, (id) => this.repository.findCustomer(id)),
    );
  }

  protected customerName(name: string | null | undefined): string {
    return name || '(sem nome)';
  }
}
