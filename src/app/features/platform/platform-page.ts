import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { TenantAdminResponse } from '../../core/api/api-types';
import { AuthSession } from '../../core/auth/auth-session';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/ui/confirm-dialog';
import { PlatformStore } from './platform-store';
import { TenantFormDialogComponent, TenantFormDialogData } from './tenant-form-dialog';

/**
 * `/plataforma`: o dono da plataforma cria, renomeia e desativa provedores; cada um leva à sua equipe, e o
 * topo leva a Pessoas (todas as contas). Não vê a rede dos provedores.
 */
@Component({
  selector: 'app-platform-page',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, RouterLink],
  providers: [PlatformStore],
  templateUrl: './platform-page.html',
  styleUrl: '../users/users-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlatformPage implements OnInit {
  protected readonly store = inject(PlatformStore);
  protected readonly session = inject(AuthSession);
  private readonly dialog = inject(MatDialog);

  ngOnInit(): void {
    this.store.load();
  }

  protected summary(tenant: TenantAdminResponse): string {
    const members = tenant.memberCount ?? 0;
    const elements = tenant.elementCount ?? 0;
    const parts = [
      `${members} ${members === 1 ? 'membro' : 'membros'} · ${elements} ${elements === 1 ? 'elemento' : 'elementos'}`,
    ];
    if (tenant.kind === 'SANDBOX') parts.push('Demonstração');
    if (!tenant.active) parts.push('Desativado');
    return parts.join(' · ');
  }

  protected create(): void {
    this.openForm({});
  }

  protected rename(tenant: TenantAdminResponse): void {
    this.openForm({ tenant });
  }

  protected deactivate(tenant: TenantAdminResponse): void {
    const data: ConfirmDialogData = {
      title: `Desativar ${tenant.name}?`,
      message: 'A equipe deste provedor perde o acesso na hora. A rede fica guardada e volta ao reativar.',
      confirmLabel: 'Desativar',
      danger: true,
    };
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
        data,
        width: '440px',
        maxWidth: '92vw',
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed === true) this.store.setActive(tenant, false);
      });
  }

  protected reactivate(tenant: TenantAdminResponse): void {
    this.store.setActive(tenant, true);
  }

  private openForm(data: TenantFormDialogData): void {
    this.dialog
      .open<TenantFormDialogComponent, TenantFormDialogData, TenantAdminResponse>(TenantFormDialogComponent, {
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
