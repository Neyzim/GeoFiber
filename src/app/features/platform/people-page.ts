import { ChangeDetectionStrategy, Component, Injector, OnInit, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PageHeaderComponent } from '../../shared/shell/page-header';
import { PlatformMembership, PlatformUserResponse } from '../../core/api/api-types';
import { PasswordResetApi } from '../../core/api/resources/members-api';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { AuthSession } from '../../core/auth/auth-session';
import { roleText } from '../../core/auth/roles';
import { PasswordDialogComponent, PasswordDialogData } from '../../shared/users/password-dialog';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/ui/confirm-dialog';
import { PeopleStore } from './people-store';

/**
 * `/plataforma/pessoas`: todas as contas com os provedores de cada uma. O dono da plataforma bloqueia a
 * conta inteira e troca a senha de qualquer pessoa (inclusive de quem trabalha para vários provedores).
 */
@Component({
  selector: 'app-people-page',
  imports: [MatButtonModule, MatIconModule, MatTooltipModule, PageHeaderComponent],
  providers: [
    PeopleStore,
    {
      provide: PasswordResetApi,
      useFactory: (): PasswordResetApi => {
        const platform = inject(PlatformApi);
        return { resetPassword: (id, password) => platform.resetAccountPassword(id, password) };
      },
    },
  ],
  templateUrl: './people-page.html',
  styleUrls: ['../users/users-page.scss', './people-page.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PeoplePage implements OnInit {
  protected readonly store = inject(PeopleStore);
  private readonly session = inject(AuthSession);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);

  ngOnInit(): void {
    this.store.load();
  }

  protected isMe(account: PlatformUserResponse): boolean {
    return account.id === this.session.userId();
  }

  protected tags(account: PlatformUserResponse): string {
    const tags: string[] = [];
    if (account.platformAdmin) tags.push('Dono da plataforma');
    tags.push(account.active ? 'Ativa' : 'Bloqueada');
    return tags.join(' · ');
  }

  protected membershipText(membership: PlatformMembership): string {
    const parts = [membership.tenantName ?? '', roleText(membership.role ?? null)];
    if (!membership.active) parts.push('desativado');
    if (membership.tenantKind === 'SANDBOX') parts.push('Demonstração');
    return parts.join(' · ');
  }

  protected onSearch(event: Event): void {
    this.store.query.set((event.target as HTMLInputElement).value);
  }

  protected block(account: PlatformUserResponse): void {
    const data: ConfirmDialogData = {
      title: `Bloquear a conta de ${account.name}?`,
      message: 'Ela perde o acesso a todos os provedores na hora e não consegue entrar até ser desbloqueada.',
      confirmLabel: 'Bloquear',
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
        if (confirmed === true) this.store.setActive(account, false);
      });
  }

  protected unblock(account: PlatformUserResponse): void {
    this.store.setActive(account, true);
  }

  protected changePassword(account: PlatformUserResponse): void {
    this.dialog.open<PasswordDialogComponent, PasswordDialogData, boolean>(PasswordDialogComponent, {
      data: { user: account },
      width: '440px',
      maxWidth: '92vw',
      // O diálogo usa a troca de senha da plataforma, provida por esta página.
      injector: this.injector,
    });
  }
}
