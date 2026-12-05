import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

/**
 * Barra de controles do mapa, horizontal no canto inferior esquerdo (RI-49): camadas e legenda, minha
 * localização e enquadrar, aproximar e afastar. As ferramentas de edição ficam na barra da esquerda.
 */
@Component({
  selector: 'app-map-controls',
  imports: [MatButtonModule, MatDividerModule, MatIconModule, MatTooltipModule],
  templateUrl: './map-controls.html',
  styleUrl: './map-controls.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapControlsComponent {
  readonly showLayerPanel = input(false);
  readonly showLegend = input(false);
  /** Sem elementos visíveis não há o que enquadrar. */
  readonly visibleCount = input(0);

  readonly toggleLayerPanel = output<void>();
  readonly toggleLegend = output<void>();
  readonly locate = output<void>();
  readonly fitToPins = output<void>();
  readonly zoomIn = output<void>();
  readonly zoomOut = output<void>();
}
