import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { MembersApi, PasswordResetApi } from '../../core/api/resources/members-api';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { UsersPage } from '../users/users-page';
import { TenantMembersApi } from './tenant-members-api';

/**
 * `/plataforma/provedores/:tenantId`: a equipe de um provedor, cuidada pelo dono da plataforma. É a tela
 * de usuários com a `MembersApi` da plataforma; a rede do provedor não aparece.
 */
@Component({
  selector: 'app-tenant-team-page',
  imports: [UsersPage],
  providers: [
    TenantMembersApi,
    { provide: MembersApi, useExisting: TenantMembersApi },
    { provide: PasswordResetApi, useExisting: TenantMembersApi },
  ],
  template: `
    <app-users-page
      [title]="title()"
      description="Quem trabalha neste provedor. Desativar tira a pessoa só deste provedor; a rede dele você não vê."
      backLink="/plataforma"
      backLabel="Voltar aos provedores"
    />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantTeamPage implements OnInit {
  private readonly platform = inject(PlatformApi);
  private readonly members = inject(TenantMembersApi);
  private readonly tenantName = signal<string | null>(null);
  protected readonly title = computed(() => {
    const name = this.tenantName();
    return name ? `Equipe de ${name}` : 'Equipe';
  });

  ngOnInit(): void {
    // Só o título depende disto; a lista tem o próprio aviso de erro.
    this.platform.get(this.members.tenantId).subscribe({
      next: (tenant) => this.tenantName.set(tenant.name ?? null),
      error: () => this.tenantName.set(null),
    });
  }
}
