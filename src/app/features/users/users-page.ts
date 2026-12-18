import { ChangeDetectionStrategy, Component, Injector, OnInit, inject, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PageHeaderComponent } from '../../shared/shell/page-header';
import { UserResponse, UserRole } from '../../core/api/api-types';
import { AuthSession } from '../../core/auth/auth-session';
import { roleText } from '../../core/auth/roles';
import { PasswordDialogComponent, PasswordDialogData } from '../../shared/users/password-dialog';
import { UserFormDialogComponent } from '../../shared/users/user-form-dialog';
import { ConfirmDialogComponent, ConfirmDialogData } from '../../shared/ui/confirm-dialog';
import { UsersStore } from './users-store';

/**
 * `/usuarios`: o administrador vê as contas, desativa quem saiu e troca senhas esquecidas. A mesma tela
 * mostra a equipe de um provedor na plataforma: quem a usa fornece a `MembersApi` e muda título e volta.
 */
@Component({
  selector: 'app-users-page',
  imports: [MatButtonModule, MatIconModule, MatMenuModule, MatTooltipModule, PageHeaderComponent],
  providers: [UsersStore],
  templateUrl: './users-page.html',
  styleUrl: './users-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UsersPage implements OnInit {
  protected readonly store = inject(UsersStore);
  /** Papéis em "Mudar papel" (RI-53). */
  protected readonly roles: readonly UserRole[] = ['ADMIN', 'MEMBER', 'VIEWER'];
  protected readonly roleText = roleText;
  private readonly session = inject(AuthSession);
  private readonly dialog = inject(MatDialog);
  /** Os diálogos usam este injetor para enxergar a `MembersApi` de quem mostra a página. */
  private readonly injector = inject(Injector);

  readonly title = input('Usuários');
  readonly description = input('Desative a conta de quem saiu da equipe e troque a senha de quem esqueceu.');
  /** Volta de subnível (Equipe → "Voltar aos provedores"); a volta ao mapa fica na barra (RI-50). */
  readonly backLink = input<string | null>(null);
  readonly backLabel = input('Voltar');

  ngOnInit(): void {
    this.store.load();
  }

  protected isMe(user: UserResponse): boolean {
    return user.id === this.session.userId();
  }

  protected summary(user: UserResponse): string {
    return `${roleText(user.role ?? null)} · ${user.active ? 'Ativa' : 'Desativada'}`;
  }

  protected deactivate(user: UserResponse): void {
    const data: ConfirmDialogData = {
      title: `Desativar ${user.name}?`,
      message: 'Ela perde o acesso a este provedor na hora. Se trabalha para outro provedor, lá continua normal.',
      confirmLabel: 'Desativar',
      danger: true,
    };
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
        data,
        width: '440px',
        maxWidth: '92vw',
        injector: this.injector,
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed === true) this.store.setActive(user, false);
      });
  }

  protected reactivate(user: UserResponse): void {
    this.store.setActive(user, true);
  }

  protected changePassword(user: UserResponse): void {
    this.dialog.open<PasswordDialogComponent, PasswordDialogData, boolean>(PasswordDialogComponent, {
      data: { user },
      width: '440px',
      maxWidth: '92vw',
      injector: this.injector,
    });
  }

  protected create(): void {
    this.dialog
      .open<UserFormDialogComponent, unknown, UserResponse>(UserFormDialogComponent, {
        width: '440px',
        maxWidth: '92vw',
        injector: this.injector,
      })
      .afterClosed()
      .subscribe((created) => {
        if (created) this.store.load();
      });
  }
}
