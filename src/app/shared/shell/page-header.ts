import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';

/**
 * Cabeçalho comum das telas de apoio (RI-50): volta com texto (só em subníveis, ex.: "Voltar aos
 * provedores"; a volta ao mapa fica na barra), título, frase e as ações projetadas.
 */
@Component({
  selector: 'app-page-header',
  imports: [MatButtonModule, MatIconModule, RouterLink],
  template: `
    @if (backLink(); as link) {
      <a mat-button class="page-header__back" data-action="voltar" [routerLink]="link">
        <mat-icon>arrow_back</mat-icon>
        {{ backLabel() }}
      </a>
    }
    <div class="page-header__row">
      <div class="page-header__titles">
        <h1>{{ title() }}</h1>
        @if (description()) {
          <p>{{ description() }}</p>
        }
      </div>
      <div class="page-header__actions">
        <ng-content />
      </div>
    </div>
  `,
  styleUrl: './page-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly description = input('');
  /** Destino da volta; `null` = sem volta (tela de primeiro nível: o mapa está na barra). */
  readonly backLink = input<string | null>(null);
  readonly backLabel = input('Voltar');
}
