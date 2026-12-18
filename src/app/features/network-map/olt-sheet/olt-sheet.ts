import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { SheetDragDirective } from '../../../shared/common/sheet-drag.directive';
import { TermHintComponent } from '../../../shared/help/term-hint';
import { OccupancyBadgeComponent } from '../../../shared/common/occupancy-badge.component';
import { SheetTab, SheetTabsComponent } from '../../../shared/common/sheet-tabs';
import { UnifilarSummaryComponent } from '../../../shared/diagram/unifilar-summary';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AttachedCableResponse, OltPortResponse, PortStatus } from '../../../core/api/api-types';
import { fiberLabel, nextNumber } from '../../../core/network/box-interior';
import { lineStateOf } from '../../../core/network/line-state-style';
import { MapElement } from '../../../core/network/map-element';
import { Occupancy, oltPortOccupancy } from '../../../core/network/occupancy';
import { SlotGroup } from '../../../core/network/olt-ports';
import { moduleDetail, portModuleText } from '../../../core/network/pon-modules';
import { oltSides } from '../../../core/network/unifilar';
import {
  groupDefinition,
  roleDefinition,
  statusDefinition,
} from '../../../core/network/network-catalog';
import { PORT_STATUSES, portStatusDefinition } from '../../../core/network/optical-catalog';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../../shared/ui/confirm-dialog';
import { OltSheetStore } from './olt-sheet-store';

/** Ficha da OLT selecionada: abas Resumo (cabos que saem) e Portas PON (por placa). */
@Component({
  selector: 'app-olt-sheet',
  imports: [SheetDragDirective, 
    TermHintComponent,
    OccupancyBadgeComponent,
    SheetTabsComponent,
    UnifilarSummaryComponent,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatProgressBarModule,
    MatSelectModule,
    MatTooltipModule,
  ],
  templateUrl: './olt-sheet.html',
  styleUrls: ['../sheet-frame.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OltSheetComponent {
  protected readonly store = inject(OltSheetStore);
  private readonly dialog = inject(MatDialog);

  readonly olt = input.required<MapElement>();
  readonly canEdit = input(false);
  /** Só administradores veem o histórico de alterações. */
  readonly canSeeHistory = input(false);

  readonly closed = output<void>();
  /** "Mais ações" → "Excluir": a página confirma e exclui. */
  readonly remove = output<void>();
  readonly editData = output<void>();
  readonly history = output<void>();
  readonly openCable = output<string>();
  /** "Ver impacto": pede a ficha de impacto deste item. */
  readonly impact = output<void>();
  /** Pede a ficha de impacto de uma porta PON: id da porta. */
  readonly impactPort = output<string>();
  /** Pede o caminho do sinal de uma porta PON: id da fibra ligada a ela. */
  readonly tracePort = output<string>();
  /** Abre o quadro de ligações das portas PON (`/olts/:id/ligacoes`, RI-59). */
  readonly openLinks = output<void>();

  protected readonly countOptions = [1, 4, 8, 16];
  protected readonly newCount = signal(16);
  private readonly chosenSlot = signal<number | null>(null);
  protected readonly manualStatuses = PORT_STATUSES.filter((item) => item.status !== 'OCCUPIED');

  protected readonly group = computed(() => groupDefinition(this.olt().group));
  protected readonly status = computed(() => statusDefinition(this.olt().status));

  /** Aba aberta; volta para o Resumo sempre que outra OLT é selecionada. */
  protected readonly tab = linkedSignal<string, string>({
    source: () => this.olt().id,
    computation: () => 'resumo',
  });
  protected readonly tabs: readonly SheetTab[] = [
    { id: 'resumo', label: 'Resumo' },
    { id: 'portas', label: 'Portas PON' },
  ];
  protected readonly sides = computed(() => oltSides(this.store.cables()));
  protected readonly lineState = computed(() => lineStateOf(this.olt().status));
  /** Placa sugerida: a última existente (ou 1). */
  protected readonly newSlot = computed(
    () =>
      this.chosenSlot() ??
      Math.max(1, nextNumber(this.store.slots().map((group) => group.slot)) - 1),
  );

  protected setSlot(value: string): void {
    const slot = Number(value);
    this.chosenSlot.set(Number.isInteger(slot) && slot > 0 ? slot : null);
  }

  protected slotUse(group: SlotGroup): Occupancy {
    return oltPortOccupancy(group.ports);
  }

  protected roleLabel(cable: AttachedCableResponse): string {
    return cable.role ? roleDefinition(cable.role).label : '';
  }

  protected portTarget(port: OltPortResponse): string {
    if (!port.fiberId) return 'Nada ligado';
    return `Envia sinal por ${fiberLabel(this.store.fiberIndex().get(port.fiberId))}`;
  }

  protected moduleText(port: OltPortResponse): string {
    return portModuleText(port);
  }

  /** Valores do módulo da porta, para a dica ("GPON classe C+ · saída +3 dBm · ONU até -30 dBm"). */
  protected moduleHint(port: OltPortResponse): string {
    const module = this.store.modules().find((item) => item.id === port.ponModuleId);
    return module ? moduleDetail(module) : '';
  }

  protected setPortModule(port: OltPortResponse, moduleId: string | null): void {
    this.store.setPortModule(port, moduleId);
  }

  /** O mesmo módulo na placa `slot` ou, com `null`, em todas as portas. */
  protected setModuleInBulk(moduleId: string, slot: number | null): void {
    this.store.setModuleInBulk(moduleId, slot);
  }

  protected portStatus(port: OltPortResponse) {
    return portStatusDefinition(port.status);
  }

  protected addPorts(): void {
    this.store.addPorts(this.newSlot(), this.newCount());
  }

  protected unlinkFiber(port: OltPortResponse): void {
    this.store.linkPort(port, null);
  }

  protected setStatus(port: OltPortResponse, status: PortStatus): void {
    if (status !== 'OCCUPIED') this.store.setPortStatus(port, status);
  }

  protected deletePort(port: OltPortResponse): void {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
        data: {
          title: 'Excluir porta PON',
          message: `Excluir a porta PON ${port.portNumber} da placa ${port.slotNumber}?`,
          confirmLabel: 'Excluir',
          danger: true,
        },
        width: '440px',
        maxWidth: '92vw',
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed === true) this.store.deletePort(port);
      });
  }
}
