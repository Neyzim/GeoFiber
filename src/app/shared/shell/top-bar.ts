import { ChangeDetectionStrategy, Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import { NgTemplateOutlet } from '@angular/common';

/** Quanto tempo a barra segura o tamanho cheio depois de um toque: o menu abre bem antes disso. */
const PRESS_HOLD_MS = 500;

/**
 * Barra superior translúcida sobre o mapa (RI-46): marca e provedor, busca (projetada com o atributo
 * `topBarSearch`), Ajuda, Mais, tema e conta. Componente sem estado: a página liga as entradas e saídas.
 * No celular (< 900px) a Ajuda e o tema vão para dentro do "Mais" (só CSS decide qual variante aparece).
 * No computador com mouse a barra fica fina e cresce ao passar o mouse, com foco de teclado ou com um
 * menu aberto (`top-bar--expanded`): o menu sai da barra para a camada do CDK, então o hover não basta.
 * Nas telas de apoio (`solid`) ela é opaca e fica no topo da página; o encaixe `[topBarNav]` (ao lado
 * da marca) recebe o "Voltar ao mapa".
 */
@Component({
  selector: 'app-top-bar',
  imports: [MatButtonModule, MatDividerModule, MatIconModule, MatMenuModule, MatTooltipModule, NgTemplateOutlet, RouterLink],
  templateUrl: './top-bar.html',
  styleUrl: './top-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'banner',
    '[class.top-bar--expanded]': 'solid() || menusOpen() > 0 || pressed()',
    '(pointerdown)': 'press()',
    '[class.top-bar--solid]': 'solid()',
  },
})
export class TopBarComponent {
  readonly tenantName = input('');
  readonly accountName = input('');
  /** Papel de quem entrou, em português ("Técnico", "Administrador"). */
  readonly roleLabel = input('');
  /** Outros provedores da pessoa; com algum, a conta oferece "Trocar de provedor". */
  readonly otherTenants = input<readonly { id?: string; name?: string }[]>([]);
  readonly canEdit = input(false);
  /** Só esconde os atalhos: as rotas têm guarda e o backend confere o papel. */
  readonly isAdmin = input(false);
  /** Dentro de um provedor (há rede): mostra Relatórios. O dono da plataforma fora de um provedor não tem. */
  readonly hasNetwork = input(false);
  readonly isPlatformAdmin = input(false);
  readonly isDark = input(false);
  /** Telas de apoio (RI-50): barra opaca no fluxo da página, sempre no tamanho cheio (sem a linha fina). */
  readonly solid = input(false);
  /** "O que estou vendo?" explica o mapa: fora dele (`false`) a Ajuda fica só com o Glossário. */
  readonly mapHelp = input(true);

  readonly switchTenant = output<string>();
  readonly signOut = output<void>();
  /** Trocar a própria senha (RI-61). */
  readonly changePassword = output<void>();
  readonly toggleTheme = output<void>();
  readonly viewHelp = output<void>();
  readonly glossary = output<void>();

  /** Quantos menus da barra estão abertos (Ajuda, Mais, Conta). */
  protected readonly menusOpen = signal(0);
  /**
   * Botão da barra apertado há pouco. O menu abre uma camada por cima da página, que tira o hover da barra
   * um quadro antes de `menuOpened` chegar; sem isto a barra encolhia nesse quadro (os botões "davam um
   * tilt" para a direita e voltavam).
   */
  protected readonly pressed = signal(false);
  private pressTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.pressTimer));
  }

  protected press(): void {
    this.pressed.set(true);
    clearTimeout(this.pressTimer);
    this.pressTimer = setTimeout(() => this.pressed.set(false), PRESS_HOLD_MS);
  }

  protected menuOpened(): void {
    this.menusOpen.update((count) => count + 1);
  }

  protected menuClosed(): void {
    this.menusOpen.update((count) => Math.max(0, count - 1));
  }

  protected initials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '';
    const first = parts[0][0];
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return (first + last).toUpperCase();
  }
}
