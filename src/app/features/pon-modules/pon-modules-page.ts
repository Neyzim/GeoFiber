import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PonModuleResponse } from '../../core/api/api-types';
import { moduleDetail } from '../../core/network/pon-modules';
import { PageHeaderComponent } from '../../shared/shell/page-header';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/ui/confirm-dialog';
import { PonModuleDialogComponent, PonModuleDialogData } from './pon-module-dialog';
import { PonModulesStore } from './pon-modules-store';

/**
 * `/modulos-pon` (RI-66): o administrador mantém o catálogo de módulos (SFP) que as portas PON usam. O
 * catálogo nasce com as classes genéricas; módulo em uso não se exclui.
 */
@Component({
  selector: 'app-pon-modules-page',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, PageHeaderComponent],
  providers: [PonModulesStore],
  templateUrl: './pon-modules-page.html',
  styleUrl: './pon-modules-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PonModulesPage implements OnInit {
  protected readonly store = inject(PonModulesStore);
  private readonly dialog = inject(MatDialog);
  protected readonly detail = moduleDetail;

  ngOnInit(): void {
    this.store.load();
  }

  protected usage(module: PonModuleResponse): string {
    const count = module.portCount ?? 0;
    if (count === 0) return 'Nenhuma porta usa';
    return count === 1 ? 'Usado em 1 porta' : `Usado em ${count} portas`;
  }

  protected create(): void {
    this.openForm({});
  }

  protected edit(module: PonModuleResponse): void {
    this.openForm({ module });
  }

  protected remove(module: PonModuleResponse): void {
    const data: ConfirmDialogData = {
      title: `Excluir o módulo ${module.name}?`,
      message: 'Ele some da lista de módulos das portas PON. Nenhuma porta usa este módulo.',
      confirmLabel: 'Excluir',
      danger: true,
    };
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, { data, width: '440px', maxWidth: '92vw' })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed === true) this.store.remove(module);
      });
  }

  private openForm(data: PonModuleDialogData): void {
    this.dialog
      .open<PonModuleDialogComponent, PonModuleDialogData, PonModuleResponse>(PonModuleDialogComponent, {
        data,
        width: '480px',
        maxWidth: '92vw',
      })
      .afterClosed()
      .subscribe((saved) => {
        if (saved) this.store.load();
      });
  }
}
