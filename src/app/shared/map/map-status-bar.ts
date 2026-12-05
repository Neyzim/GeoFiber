import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { TOOL_LABELS } from '../../core/constants/map.constants';
import { GeoPoint, MapTool, MapViewState } from '../../core/models/geo.model';
import { CoordinatePipe } from '../pipes/coordinate-pipe';

/**
 * Barra inferior: contagens sempre visíveis; cursor, centro, zoom, ferramenta e CRS só em
 * "Detalhes técnicos" (RI-46). No celular o botão some e os detalhes não aparecem.
 */
@Component({
  selector: 'app-map-status-bar',
  imports: [CoordinatePipe],
  templateUrl: './map-status-bar.html',
  styleUrl: './map-status-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MapStatusBarComponent {
  readonly pointer = input<GeoPoint | null>(null);
  readonly view = input<MapViewState | null>(null);
  readonly totalElements = input(0);
  readonly visibleElements = input(0);
  readonly totalCables = input(0);
  readonly visibleCables = input(0);
  readonly activeTool = input<MapTool>('select');
  readonly crs = input('EPSG:4326 (WGS 84)');

  readonly showTechnical = signal(false);

  protected toolLabel(): string {
    return TOOL_LABELS[this.activeTool()];
  }
}
