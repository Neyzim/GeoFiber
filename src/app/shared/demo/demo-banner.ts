import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { demoRemainingText } from '../../core/auth/demo-time';
import { AuthSession } from '../../core/auth/auth-session';
import { NotificationService } from '../../core/services/notification';
import { ConfirmDialogComponent, ConfirmDialogData } from '../ui/confirm-dialog';

const REFRESH_MS = 60_000;

/**
 * Faixa no topo do mapa avisando que a pessoa está numa demonstração: "Demonstração · os dados
 * somem em N h", com "Começar de novo" (cria outra demonstração, depois de confirmar).
 */
@Component({
  selector: 'app-demo-banner',
  imports: [MatButtonModule],
  templateUrl: './demo-banner.html',
  styleUrl: './demo-banner.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DemoBannerComponent {
  private readonly session = inject(AuthSession);
  private readonly dialog = inject(MatDialog);
  private readonly notifications = inject(NotificationService);

  protected readonly isDemo = this.session.isDemo;
  protected readonly restarting = signal(false);
  private readonly now = signal(Date.now());

  protected readonly text = computed(() => {
    const remaining = demoRemainingText(this.session.tenant()?.expiresAt, this.now());
    return remaining ? `Demonstração · ${remaining}` : 'Demonstração';
  });

  constructor() {
    const timer = setInterval(() => this.now.set(Date.now()), REFRESH_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected restart(): void {
    this.dialog
      .open<ConfirmDialogComponent, ConfirmDialogData, boolean>(ConfirmDialogComponent, {
        data: {
          title: 'Começar de novo?',
          message: 'Os dados desta demonstração serão perdidos.',
          confirmLabel: 'Começar de novo',
          danger: true,
        },
        width: '440px',
        maxWidth: '92vw',
      })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed !== true) return;
        this.restarting.set(true);
        this.session.startDemo().subscribe({
          // startDemo() já entrega o erro interpretado (ApiError): basta mostrar a mensagem.
          error: (error: { message: string }) => {
            this.restarting.set(false);
            this.notifications.error(error.message);
          },
        });
      });
  }
}
