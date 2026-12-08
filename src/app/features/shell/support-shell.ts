import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { ChangePasswordDialogComponent } from '../../shared/shell/change-password-dialog';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink, RouterOutlet } from '@angular/router';
import { AuthSession } from '../../core/auth/auth-session';
import { roleText } from '../../core/auth/roles';
import { NotificationService } from '../../core/services/notification';
import { ThemeService } from '../../core/services/theme';
import { GlossaryDialogComponent } from '../../shared/help/glossary-dialog';
import { TopBarComponent } from '../../shared/shell/top-bar';

/**
 * Layout das telas de apoio (RI-50): a mesma barra do app, sólida, com "Voltar ao mapa" (só com
 * provedor) e a tela da rota numa coluna de 960px. Pai das rotas `/modelos`, `/importar`, `/usuarios` e
 * `/plataforma/...`: a barra não pisca ao trocar de tela.
 */
@Component({
  selector: 'app-support-shell',
  imports: [MatButtonModule, MatIconModule, RouterLink, RouterOutlet, TopBarComponent],
  template: `
    <app-top-bar
      class="support-shell__bar"
      [solid]="true"
      [mapHelp]="false"
      [tenantName]="session.tenant()?.name ?? ''"
      [accountName]="session.userName() ?? ''"
      [roleLabel]="roleLabel()"
      [otherTenants]="session.otherTenants()"
      [canEdit]="session.canEditNetwork()"
      [isAdmin]="session.isAdmin()"
      [hasNetwork]="session.tenantId() !== null"
      [isPlatformAdmin]="session.isPlatformAdmin()"
      [isDark]="theme.isDark()"
      (switchTenant)="switchTenant($event)"
      (signOut)="session.logout()"
      (changePassword)="openChangePassword()"
      (toggleTheme)="theme.toggle()"
      (glossary)="openGlossary()"
    >
      @if (session.tenantId()) {
        <a topBarNav mat-button class="support-shell__map" data-action="mapa" routerLink="/"
          aria-label="Voltar ao mapa">
          <mat-icon>arrow_back</mat-icon>
          <span class="support-shell__map-long">Voltar ao mapa</span>
          <span class="support-shell__map-short">Mapa</span>
        </a>
      }
    </app-top-bar>
    <main class="support-shell__content">
      <router-outlet />
    </main>
  `,
  styleUrl: './support-shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SupportShell {
  protected readonly session = inject(AuthSession);
  protected readonly theme = inject(ThemeService);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);
  protected readonly roleLabel = computed(() => roleText(this.session.role()));

  /** Troca de provedor pelo menu da conta; com sucesso, o app recarrega do zero. */
  protected openChangePassword(): void {
    this.dialog.open(ChangePasswordDialogComponent, { width: '420px', maxWidth: '95vw' });
  }

  protected switchTenant(tenantId: string): void {
    this.session.switchTenant(tenantId).subscribe({
      error: (error: { message: string }) => this.notifications.error(error.message),
    });
  }

  protected openGlossary(): void {
    this.dialog.open(GlossaryDialogComponent, { width: '600px', maxWidth: '94vw' });
  }
}
