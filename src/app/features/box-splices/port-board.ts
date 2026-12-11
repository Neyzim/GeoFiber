import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { fiberLabel } from '../../core/network/box-interior';
import { opticalColor } from '../../core/network/optical-catalog';
import { PortCell, PortGroup } from '../../core/network/port-board';
import { fanPaths } from '../../core/network/splice-geometry';
import { FiberDotComponent } from '../../shared/common/fiber-dot';

/** Altura de cada porta com o espaço (px). */
const PORT_PITCH = 48;
const PORT_HALF = 22;
/** Bloco "1:8" e começo das portas no leque (px). */
const BLOCK_RIGHT = 52;
const FAN_RIGHT = 96;

interface GroupView {
  group: PortGroup;
  ratio: string;
  height: number;
  blockY: number;
  inputColor: string | null;
  inputText: string;
  fan: { d: string; port: PortCell }[];
}

/**
 * Portas da CTO (RI-52): o splitter conectorizado abre em leque até as portas, ou as portas
 * diretas com a bolinha da fibra que as alimenta. Toque na porta emite `portTap`; a página acha a
 * porta sob o cliente arrastado por `portAt`.
 */
@Component({
  selector: 'app-port-board',
  imports: [FiberDotComponent, MatButtonModule],
  templateUrl: './port-board.html',
  styleUrl: './port-board.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PortBoardComponent {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly groups = input<readonly PortGroup[]>([]);
  /** Um cliente está sendo arrastado: as livres pulsam. */
  readonly seeking = input(false);
  /** Sem edição (Visualizador), "+ Splitter" não aparece (RI-53). */
  readonly canEdit = input(false);
  readonly hoverPortId = input<string | null>(null);
  readonly selectedPortId = input<string | null>(null);
  readonly shakePortId = input<string | null>(null);
  readonly freshPortId = input<string | null>(null);

  readonly portTap = output<PortCell>();
  readonly addSplitter = output<void>();

  protected readonly views = computed<GroupView[]>(() =>
    this.groups().map((group) => {
      const height = group.ports.length * PORT_PITCH - (PORT_PITCH - PORT_HALF * 2);
      const blockY = height / 2;
      const ys = group.ports.map((_, index) => index * PORT_PITCH + PORT_HALF);
      const input = group.inputFiber;
      return {
        group,
        ratio: group.label.replace('Splitter ', ''),
        height,
        blockY,
        inputColor: input?.color ? opticalColor(input.color).hex : null,
        inputText: input
          ? `Entrada: ${fiberLabel(input)}`
          : group.inputFeed
            ? `Entrada: ${group.inputFeed}`
            : 'Sem fibra na entrada',
        fan: group.splitter
          ? fanPaths(BLOCK_RIGHT, blockY, FAN_RIGHT, ys).map((d, index) => ({ d, port: group.ports[index] }))
          : [],
      };
    }),
  );
  protected readonly direct = computed(
    () => this.groups().length > 0 && this.groups().every((group) => group.splitter === null),
  );

  /** A porta sob o ponto da tela, ou `null`. */
  portAt(clientX: number, clientY: number): PortCell | null {
    const cells = new Map(this.groups().flatMap((group) => group.ports.map((port) => [port.id, port] as const)));
    for (const element of Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('[data-port]'))) {
      const rect = element.getBoundingClientRect();
      if (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom) {
        return cells.get(element.dataset['port'] ?? '') ?? null;
      }
    }
    return null;
  }

  protected off(port: PortCell): boolean {
    return port.state !== 'free' && port.state !== 'occupied';
  }

  protected text(port: PortCell): string {
    if (port.customer) return port.customer.name ?? '(sem nome)';
    return port.reason ?? 'Livre';
  }

  protected ariaLabel(port: PortCell): string {
    return `Porta ${port.number}, ${port.customer ? `ocupada por ${port.customer.name ?? 'cliente'}` : this.text(port).toLowerCase()}`;
  }
}
