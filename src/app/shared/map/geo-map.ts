import type { TraceMarker } from '../../core/network/trace-map';
import type { ImpactMarker } from '../../core/network/impact-view';
import type { HistoryMarker } from '../../core/network/audit-view';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import {
  DEFAULT_BASE_LAYER_KEY,
  DEFAULT_MAP_VIEW,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  baseLayerDefinition,
} from '../../core/constants/map.constants';
import {
  ElementMoveEvent,
  GeoPath,
  GeoPoint,
  MapClickEvent,
  MapTool,
  MapViewState,
  PathVertexMoveEvent,
} from '../../core/models/geo.model';
import { MapElement } from '../../core/network/map-element';
import { DETAIL_ZOOM, ElementGroups, groupElements, leaderPositions, shownElements } from '../../core/network/map-groups';
import { MapViewportService, ViewTarget } from '../../core/services/map-viewport';
import { NotificationService } from '../../core/services/notification';
import {
  createElementIcon,
  createGhostIcon,
  createUserLocationIcon,
  elementPopupHtml,
  elementTooltipHtml,
  plainPopup,
} from './pin-marker';
import { bindElementMarker, canDragMarker, elementChanged, pathClickIntent } from './marker-sync';
import { MAP_FOCUS_CLASS, frontOrder, pathOpacity } from './map-focus';
import { MapInsets, PixelBox, popupPan } from '../../core/network/popup-pan';

/** Distância (px) dentro da qual um clique no mapa "gruda" em um elemento. */
const SNAP_DISTANCE_PX = 15;

/** Cor e tamanho do marcador de impacto por tipo (caixa, cliente, OLT). */
const IMPACT_STYLE: Record<ImpactMarker['kind'], { fill: string; radius: number }> = {
  box: { fill: '#f9a825', radius: 8 },
  customer: { fill: '#00897b', radius: 5 },
  olt: { fill: '#3949ab', radius: 9 },
};

/**
 * Mapa Leaflet reutilizável.
 *
 * O componente cuida apenas da interação geográfica (camadas, pan/zoom,
 * marcadores, ferramentas e eventos) e não conhece as regras de negócio:
 * o estado entra por `input`s e as intenções do usuário saem por `output`s.
 * Ações imperativas (centralizar, enquadrar, localizar) ficam expostas por
 * métodos públicos para uso via `viewChild`.
 */

/** Texto do botão de editar no balão (elemento e cabo). */
export const EDIT_ACTION = 'Toque aqui para editar';
const HALO_PANE = 'gf-cable-halo';
const STOPS_PANE = 'gf-cable-stops';
/** Onde um item do histórico ficava: acima dos marcadores (600), para não sumir embaixo de um cliente. */
const HISTORY_PANE = 'gf-history-pane';
const HALO_OPACITY = 0.85;
/** Zoom a partir do qual as paradas dos cabos aparecem (RI-49). */
const STOPS_MIN_ZOOM = 16;

/** Agrupar e separar marcadores (RI-68): deslizam até quem os representa, ou saem dele. */
const GROUP_ANIMATION: KeyframeAnimationOptions = { duration: 220, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' };
/** Acima disto a troca é direta: animar centenas de uma vez engasga no celular. */
const MAX_ANIMATED = 150;

@Component({
  selector: 'app-geo-map',
  templateUrl: './geo-map.html',
  styleUrl: './geo-map.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GeoMapComponent implements OnDestroy {
  private readonly mapHost = viewChild.required<ElementRef<HTMLDivElement>>('mapHost');
  private readonly notifications = inject(NotificationService);
  private readonly viewport = inject(MapViewportService);

  /** Visão inicial — aplicada apenas na criação do mapa. */
  readonly initialCenter = input<GeoPoint>(DEFAULT_MAP_VIEW.center);
  readonly initialZoom = input<number>(DEFAULT_MAP_VIEW.zoom);
  readonly minZoom = input<number>(MAP_MIN_ZOOM);
  readonly maxZoom = input<number>(MAP_MAX_ZOOM);

  /** Elementos (OLTs, caixas, clientes) a exibir. */
  readonly elements = input<readonly MapElement[]>([]);
  /** Elemento destacado (`MapElement.key`). */
  readonly selectedElementKey = input<string | null>(null);
  /** Elementos com anel de destaque (ex.: os do cabo aberto na ficha), por `MapElement.key`. */
  readonly highlightedKeys = input<ReadonlySet<string>>(new Set());
  /** A CTO selecionada e os clientes dela: aparecem em qualquer zoom e não esmaecem (RI-68). */
  readonly relatedKeys = input<ReadonlySet<string>>(new Set());
  /** De onde esses clientes saem (a CTO), para a animação. */
  readonly relatedAnchor = input<GeoPoint | null>(null);
  /** Libera o arrasto de elementos e vértices (permissão de edição). */
  readonly editable = input(true);
  /** Ferramenta ativa, define o cursor e o arrasto dos marcadores. */
  readonly activeTool = input<MapTool>('select');
  /** Chave da camada base (ver `BASE_LAYERS`). */
  readonly baseLayerKey = input<string>(DEFAULT_BASE_LAYER_KEY);
  /** Opacidade da camada base (0.2 a 1). */
  readonly baseLayerOpacity = input<number>(1);

  /** Cabos (polilinhas) a exibir sobre o mapa. */
  readonly paths = input<readonly GeoPath[]>([]);

  /** Marcadores vermelhos de quebra do rastreio: só leitura, não arrastam. */
  readonly breakMarkers = input<readonly TraceMarker[]>([]);

  /** Rastreio aberto: o resto do mapa esmaece e os traçados em destaque ficam inteiros. */
  readonly traceFocus = input(false);

  /** Caixas, clientes e OLTs afetados por uma manutenção: marcadores só de leitura. */
  readonly impactMarkers = input<readonly ImpactMarker[]>([]);
  /** Onde um item do histórico ficava: círculos cinza tracejados. */
  readonly historyMarkers = input<readonly HistoryMarker[]>([]);
  /** Cabo destacado. */
  readonly selectedPathId = input<string | null>(null);
  /** O que cobre o mapa (barra superior, ferramentas, ficha): o balão é centralizado no resto. */
  readonly popupInsets = input<MapInsets>({ top: 0, right: 0, bottom: 0, left: 0 });
  /** Âncora do traçado em construção: liga o último vértice ao cursor. */
  readonly draftOrigin = input<GeoPoint | null>(null);
  /** Cor do elemento em criação (usada no marcador fantasma e na linha-guia). */
  readonly previewColor = input<string | null>(null);

  /** Instância do mapa, para consumidores avançados. */
  readonly mapReady = output<L.Map>();
  /** Clique no mapa. */
  readonly mapClick = output<MapClickEvent>();
  /** Clique em um elemento. */
  readonly elementClick = output<MapElement>();
  /** Botão "Toque aqui para editar" do balão: a página edita o que está selecionado. */
  readonly popupEdit = output<void>();
  /** Elemento arrastado para uma nova posição. */
  readonly elementMoved = output<ElementMoveEvent>();
  /** Posição do cursor (`null` quando sai do mapa). */
  readonly pointerMove = output<GeoPoint | null>();
  /** Mudança de centro/zoom. */
  readonly viewChanged = output<MapViewState>();
  /** Localização do usuário obtida com sucesso. */
  readonly located = output<GeoPoint>();
  /** Clique em um cabo. */
  readonly pathClick = output<GeoPath>();
  /** Duplo clique em um elemento (conclui o traçado de cabo). */
  readonly elementDoubleClick = output<MapElement>();
  /** Duplo clique no mapa (conclui o traçado de cabo). */
  readonly mapDoubleClick = output<GeoPoint>();
  /** Vértice de um cabo arrastado (ferramenta "Editar cabo"). */
  readonly pathVertexMoved = output<PathVertexMoveEvent>();

  private map: L.Map | null = null;
  private tileLayer: L.TileLayer | null = null;
  private ghostMarker: L.Marker | null = null;
  private userMarker: L.Marker | null = null;
  private accuracyCircle: L.Circle | null = null;
  private rubberBand: L.Polyline | null = null;
  private snapMarker: L.CircleMarker | null = null;
  private popup: L.Popup | null = null;
  /** Seleção cujo balão já foi centralizado (só centraliza ao trocar de item). */
  private centeredFor: string | null = null;
  /** O mapa está andando (voo da busca/legenda): o balão espera o fim para centralizar. */
  private moving = false;
  private popupActionBound: HTMLElement | null = null;
  private cursorPoint: GeoPoint | null = null;
  private resizeObserver: ResizeObserver | null = null;
  /** Marcadores por `MapElement.key`. */
  private readonly markers = new Map<string, L.Marker>();
  /** Último elemento desenhado em cada marcador (evita redesenhar o que não mudou). */
  private readonly markerElements = new Map<string, MapElement>();
  /** Estado desenhado em cada marcador (seleção, destaque, contagem): só troca o ícone quando muda. */
  private readonly markerStates = new Map<string, string>();
  /** Itens que cada marcador representa, para aproximar ao tocar no "+N". */
  private readonly absorbed = new Map<string, readonly MapElement[]>();
  private markerLayer: L.LayerGroup | null = null;
  /** Grupos do último zoom: arrastar o mapa não os recalcula. */
  private groupCache: { elements: readonly MapElement[]; zoom: number; groups: ElementGroups; leaders: ReadonlyMap<string, GeoPoint> } | null = null;
  /** Última CTO selecionada: é para ela que os clientes voltam quando a seleção muda. */
  private lastAnchor: GeoPoint | null = null;
  /** Arrastando um marcador: redesenhar no meio o tiraria da mão de quem arrasta. */
  private draggingMarker = false;
  /** Renderizador canvas compartilhado pelas linhas dos cabos. */
  private readonly cableRenderer = L.canvas({ tolerance: 6 });
  private readonly pathLines = new Map<string, L.Polyline>();
  /** Contorno claro sob cada cabo (RI-49), num painel abaixo das linhas, sem clique. */
  private haloRenderer: L.Canvas | null = null;
  private readonly pathHalos = new Map<string, L.Polyline>();
  /** "Paradas" (pontinhos onde o cabo passa por uma caixa), num painel acima das linhas; zoom >= STOPS_MIN_ZOOM. */
  private stopsRenderer: L.Canvas | null = null;
  private stopsLayer: L.LayerGroup | null = null;
  private lastPaths: readonly GeoPath[] = [];
  private breakLayer: L.LayerGroup | null = null;
  private impactLayer: L.LayerGroup | null = null;
  private historyLayer: L.LayerGroup | null = null;
  private readonly vertexMarkers: L.Marker[] = [];

  constructor() {
    afterNextRender(() => this.createMap());

    effect(() => {
      this.elements();
      this.selectedElementKey();
      this.highlightedKeys();
      this.relatedKeys();
      this.relatedAnchor();
      if (this.map) {
        untracked(() => this.refreshMarkers());
      }
    });

    // Foco: com elemento ou cabo selecionado, o resto do mapa esmaece.
    effect(() => {
      const key = this.selectedElementKey();
      const pathId = this.selectedPathId();
      const traceFocus = this.traceFocus();
      if (this.map) {
        this.applyFocus(!!key || !!pathId || traceFocus);
      }
    });

    effect(() => {
      const tool = this.activeTool();
      this.editable();
      if (this.map) {
        this.applyTool(tool);
      }
    });

    effect(() => {
      const key = this.baseLayerKey();
      const opacity = this.baseLayerOpacity();
      if (this.map) {
        this.applyBaseLayer(key, opacity);
      }
    });

    effect(() => {
      const paths = this.paths();
      const selectedPathId = this.selectedPathId();
      const elementKey = this.selectedElementKey();
      const tool = this.activeTool();
      const traceFocus = this.traceFocus();
      if (this.map) {
        this.syncPaths(paths, selectedPathId, !!selectedPathId || !!elementKey || traceFocus);
        this.syncVertexHandles(paths, selectedPathId, tool);
      }
    });

    effect(() => {
      const history = this.historyMarkers();
      if (this.map) {
        this.syncHistoryMarkers(history);
      }
    });

    effect(() => {
      const impact = this.impactMarkers();
      if (this.map) {
        this.syncImpactMarkers(impact);
      }
    });

    effect(() => {
      const markers = this.breakMarkers();
      if (this.map) {
        this.syncBreakMarkers(markers);
      }
    });

    // Balão do elemento selecionado: reage à seleção e aos dados do elemento.
    effect(() => {
      const elementKey = this.selectedElementKey();
      const pathId = this.selectedPathId();
      const elements = this.elements();
      const paths = this.paths();
      this.editable();
      if (this.map) {
        this.refreshPopup(elementKey, pathId, elements, paths);
      }
    });

    effect(() => {
      const tool = this.activeTool();
      const origin = this.draftOrigin();
      const color = this.previewColor();
      if (this.map) {
        this.applyRubberBand(tool, origin, color);
      }
    });

    effect(() => {
      const color = this.previewColor();
      if (this.ghostMarker) {
        this.ghostMarker.setIcon(createGhostIcon(color ?? undefined));
      }
    });
  }

  ngOnDestroy(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.map?.remove();
    this.map = null;
    this.popup = null;
    this.viewport.register(null);
    this.markers.clear();
    this.markerElements.clear();
    this.markerStates.clear();
    this.absorbed.clear();
    this.markerLayer = null;
    this.groupCache = null;
    this.pathLines.clear();
    this.pathHalos.clear();
    this.stopsLayer = null;
    this.vertexMarkers.length = 0;
    this.rubberBand = null;
    this.snapMarker = null;
  }

  // --- API pública ---------------------------------------------------------

  getMap(): L.Map | null {
    return this.map;
  }

  /** Centro atual do mapa, usado por exemplo para posicionar um novo elemento. */
  getCenter(): GeoPoint | null {
    const center = this.map?.getCenter();
    return center ? { lat: center.lat, lng: center.lng } : null;
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  /** Centraliza na posição do usuário usando a Geolocation API. */
  locate(): void {
    const map = this.map;
    if (!map) {
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.notifications.warning('Geolocalização não é suportada neste navegador.');
      return;
    }

    this.notifications.info('Obtendo sua localização...');
    navigator.geolocation.getCurrentPosition(
      (result) => {
        const position: GeoPoint = { lat: result.coords.latitude, lng: result.coords.longitude };
        this.showUserLocation(position, result.coords.accuracy);
        map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
        this.located.emit(position);
      },
      () => this.notifications.error('Não foi possível obter sua localização.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  // --- Inicialização -------------------------------------------------------

  private createMap(): void {
    if (this.map) {
      return;
    }

    const container = this.mapHost().nativeElement;
    const map = L.map(container, {
      center: [this.initialCenter().lat, this.initialCenter().lng],
      zoom: this.initialZoom(),
      minZoom: this.minZoom(),
      maxZoom: this.maxZoom(),
      zoomControl: false,
      attributionControl: true,
      worldCopyJump: true,
    });
    this.map = map;

    // Escala à direita: o canto inferior esquerdo é da barra de controles (RI-49).
    L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);

    // Cabos limpos (RI-49): contorno claro abaixo das linhas (overlayPane = 400) e paradas acima delas.
    // Os dois painéis só desenham: o canvas de cada um cobre o mapa inteiro e, com clique, o das paradas
    // (acima das linhas) roubaria o clique dos cabos.
    for (const [name, zIndex] of [[HALO_PANE, '395'], [STOPS_PANE, '405'], [HISTORY_PANE, '610']]) {
      const pane = map.createPane(name);
      pane.style.zIndex = zIndex;
      pane.style.pointerEvents = 'none';
    }
    this.haloRenderer = L.canvas({ pane: HALO_PANE });
    this.stopsRenderer = L.canvas({ pane: STOPS_PANE });
    this.stopsLayer = L.layerGroup().addTo(map);
    map.on('zoomend', () => this.syncStops());

    this.applyBaseLayer(this.baseLayerKey(), this.baseLayerOpacity());
    this.markerLayer = L.layerGroup().addTo(map);
    this.refreshMarkers();
    this.applyTool(this.activeTool());
    this.syncPaths(
      this.paths(),
      this.selectedPathId(),
      !!this.selectedPathId() || !!this.selectedElementKey() || this.traceFocus(),
    );
    this.applyFocus(!!this.selectedPathId() || !!this.selectedElementKey() || this.traceFocus());
    this.breakLayer = L.layerGroup().addTo(map);
    this.syncBreakMarkers(this.breakMarkers());
    this.impactLayer = L.layerGroup().addTo(map);
    this.syncImpactMarkers(this.impactMarkers());
    this.historyLayer = L.layerGroup().addTo(map);
    this.syncHistoryMarkers(this.historyMarkers());

    map.on('click', (event: L.LeafletMouseEvent) => this.emitMapClick(event.latlng));

    map.on('dblclick', (event: L.LeafletMouseEvent) => {
      this.mapDoubleClick.emit({ lat: event.latlng.lat, lng: event.latlng.lng });
    });

    map.on('mousemove', (event: L.LeafletMouseEvent) => {
      const position: GeoPoint = { lat: event.latlng.lat, lng: event.latlng.lng };
      const tool = this.activeTool();
      if (tool === 'addElement') {
        this.updateGhost(position);
      } else if (tool === 'addCable') {
        const snapped = this.snapToElement(position)?.position ?? null;
        this.cursorPoint = snapped ?? position;
        this.updateSnapIndicator(snapped);
        this.applyRubberBand(tool, this.draftOrigin(), this.previewColor());
      }
      this.pointerMove.emit(position);
    });

    map.on('mouseout', () => {
      this.cursorPoint = null;
      this.removeGhost();
      this.updateSnapIndicator(null);
      this.applyRubberBand(this.activeTool(), null, this.previewColor());
      this.pointerMove.emit(null);
    });

    map.on('moveend zoomend', () => this.emitView());
    // Todo zoom termina em `moveend`.
    map.on('moveend', () => this.refreshMarkers());
    map.on('movestart', () => (this.moving = true));
    map.on('moveend', () => (this.moving = false));

    this.observeResize(container);
    this.viewport.register(map);
    this.mapReady.emit(map);
    this.emitView();
  }

  /** Clique no mapa (ou numa linha, nas ferramentas de criação), com o ímã do traçado. */
  private emitMapClick(latlng: L.LatLng): void {
    const tool = this.activeTool();
    const raw: GeoPoint = { lat: latlng.lat, lng: latlng.lng };
    // No traçado de cabo o clique "gruda" em um elemento próximo (ímã).
    const snapped = tool === 'addCable' ? this.snapToElement(raw) : null;
    this.mapClick.emit(
      snapped ? { position: snapped.position, tool, snappedKey: snapped.key } : { position: raw, tool },
    );
  }

  /** Mantém o mapa íntegro quando o container muda de tamanho (sidenav, janela). */
  private observeResize(container: HTMLElement): void {
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    this.resizeObserver = new ResizeObserver(() => this.map?.invalidateSize({ animate: false }));
    this.resizeObserver.observe(container);
  }

  private emitView(): void {
    const map = this.map;
    if (!map) {
      return;
    }
    const center = map.getCenter();
    const bounds = map.getBounds();
    this.viewport.rememberArea({
      south: bounds.getSouth(),
      west: bounds.getWest(),
      north: bounds.getNorth(),
      east: bounds.getEast(),
    });
    this.viewChanged.emit({ center: { lat: center.lat, lng: center.lng }, zoom: map.getZoom() });
  }

  // --- Camada base ---------------------------------------------------------

  private applyBaseLayer(key: string, opacity: number): void {
    const map = this.map;
    if (!map) {
      return;
    }
    const definition = baseLayerDefinition(key);
    this.tileLayer?.remove();

    this.tileLayer = L.tileLayer(definition.url, {
      attribution: definition.attribution,
      maxZoom: definition.maxZoom,
      maxNativeZoom: definition.maxNativeZoom,
      opacity,
      crossOrigin: true,
    }).addTo(map);
    this.tileLayer.bringToBack();
  }

  // --- Marcadores ----------------------------------------------------------

  /**
   * Desenha só o que cabe na tela neste zoom (RI-68, `map-groups`), de forma incremental por
   * `MapElement.key`.
   */
  private refreshMarkers(): void {
    const map = this.map;
    const layer = this.markerLayer;
    if (!map || !layer || this.draggingMarker) {
      return;
    }
    const elements = this.elements();
    const zoom = map.getZoom();
    const previousLeaders = this.groupCache?.leaders;
    if (this.groupCache?.elements !== elements || this.groupCache.zoom !== zoom) {
      const groups = groupElements(elements, zoom);
      this.groupCache = { elements, zoom, groups, leaders: leaderPositions(elements, groups) };
    }
    const { groups, leaders } = this.groupCache;
    const selectedKey = this.selectedElementKey();
    const always = new Set([...this.highlightedKeys(), ...this.relatedKeys()]);
    if (selectedKey) {
      always.add(selectedKey);
    }
    const area = map.getBounds().pad(0.25);
    const shown = shownElements(elements, groups, {
      always,
      bounds: { south: area.getSouth(), west: area.getWest(), north: area.getNorth(), east: area.getEast() },
    });

    const incoming = new Set(shown.map((item) => item.element.key));
    const leaving = [...this.markers].filter(([key]) => !incoming.has(key));
    const entering = shown.filter((item) => !this.markers.has(item.element.key));
    const animate = leaving.length + entering.length <= MAX_ANIMATED;
    for (const [key, marker] of leaving) {
      const target = leaders.get(key) ?? (key.startsWith('customer:') ? this.lastAnchor : null);
      this.removeMarker(layer, marker, animate ? target : null);
      this.markers.delete(key);
      this.markerElements.delete(key);
      this.markerStates.delete(key);
      this.absorbed.delete(key);
    }
    const anchor = this.relatedAnchor();
    this.lastAnchor = anchor;

    for (const { element, absorbed } of shown) {
      const { key } = element;
      const previous = this.markerElements.get(key);
      this.markerElements.set(key, element);
      this.absorbed.set(key, absorbed);
      const state = [selectedKey === key, this.highlightedKeys().has(key), this.relatedKeys().has(key), absorbed.length].join();
      const sameState = this.markerStates.get(key) === state;
      this.markerStates.set(key, state);

      const existing = this.markers.get(key);
      if (!existing) {
        const marker = this.createMarker(element);
        this.markers.set(key, marker);
        this.applyMarkerDraggable(key, marker);
        layer.addLayer(marker);
        const origin = previousLeaders?.get(key) ?? (element.kind === 'customer' ? anchor : null);
        if (animate && origin) {
          this.pinOf(marker)?.animate([{ offset: 0, ...this.gatheredAt(marker, origin) }], GROUP_ANIMATION);
        }
        continue;
      }
      const changed = elementChanged(previous, element);
      if (changed) {
        existing.setLatLng([element.position.lat, element.position.lng]);
      }
      if (changed || !sameState) {
        existing.setIcon(this.iconFor(element));
        existing.setTooltipContent(elementTooltipHtml(element, absorbed.length));
        existing.setZIndexOffset(selectedKey === key ? 1000 : 0);
        this.applyMarkerDraggable(key, existing);
      }
    }
  }

  /** Tira o marcador do mapa; com `target`, ele antes desliza até lá (quem passa a representá-lo). */
  private removeMarker(layer: L.LayerGroup, marker: L.Marker, target: GeoPoint | null): void {
    const pin = target ? this.pinOf(marker) : null;
    if (!target || !pin) {
      layer.removeLayer(marker);
      return;
    }
    marker.closeTooltip();
    marker.getElement()!.style.pointerEvents = 'none';
    const animation = pin.animate([{ offset: 1, ...this.gatheredAt(marker, target) }], {
      ...GROUP_ANIMATION,
      fill: 'forwards',
    });
    animation.onfinish = animation.oncancel = () => {
      if (this.map) {
        layer.removeLayer(marker);
      }
    };
  }

  private pinOf(marker: L.Marker): HTMLElement | null {
    return marker.getElement()?.querySelector<HTMLElement>('.gf-pin') ?? null;
  }

  /** Marcador recolhido em `point`; com "reduzir movimento", só esmaece no lugar. */
  private gatheredAt(marker: L.Marker, point: GeoPoint): Keyframe {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return { opacity: 0 };
    }
    const offset = this.map!.latLngToLayerPoint([point.lat, point.lng]).subtract(
      this.map!.latLngToLayerPoint(marker.getLatLng()),
    );
    return { opacity: 0, transform: `translate(${offset.x}px, ${offset.y}px) scale(0.5)` };
  }

  /** Toque no "+N": aproxima até o grupo se separar. */
  private zoomToGroup(element: MapElement): void {
    const points = [element, ...(this.absorbed.get(element.key) ?? [])].map(({ position }) => position);
    this.map?.fitBounds(L.latLngBounds(points.map(({ lat, lng }) => L.latLng(lat, lng))), {
      padding: [60, 60],
      maxZoom: DETAIL_ZOOM,
    });
  }

  private createMarker(element: MapElement): L.Marker {
    const marker = L.marker([element.position.lat, element.position.lng], {
      icon: this.iconFor(element),
      // O Leaflet recria o arrasto a cada inclusão no mapa a partir desta opção,
      // por isso ela acompanha a ferramenta (ver `applyMarkerDraggable`).
      draggable: false,
      autoPan: true,
      riseOnHover: true,
      keyboard: false,
      title: element.name,
      zIndexOffset: this.selectedElementKey() === element.key ? 1000 : 0,
    });

    marker.bindTooltip(elementTooltipHtml(element, this.absorbed.get(element.key)?.length), {
      direction: 'top',
      offset: L.point(0, -8),
      opacity: 0.95,
      className: 'gf-pin-tooltip',
    });

    bindElementMarker(marker, () => this.markerElements.get(element.key) ?? element, {
      click: (current, event) => {
        const target = event.originalEvent?.target;
        if (target instanceof Element && target.closest('.gf-pin__count')) {
          this.zoomToGroup(current);
        } else {
          this.elementClick.emit(current);
        }
      },
      dblclick: (current) => this.elementDoubleClick.emit(current),
      dragend: (current, dragged) => {
        this.draggingMarker = false;
        const position = dragged.getLatLng();
        dragged.setIcon(this.iconFor(current));
        this.elementMoved.emit({
          key: current.key,
          position: { lat: position.lat, lng: position.lng },
        });
      },
    });
    marker.on('dragstart', () => (this.draggingMarker = true));
    return marker;
  }

  /** Arrasto só na ferramenta "Mover", com permissão de edição e nunca em clientes. */
  private applyMarkerDraggable(key: string, marker: L.Marker): void {
    const allowed = canDragMarker(this.activeTool(), this.editable(), key);
    // A opção vale quando o marcador volta ao mapa; o handler, para o atual.
    marker.options.draggable = allowed;
    if (allowed) {
      marker.dragging?.enable();
    } else {
      marker.dragging?.disable();
    }
  }

  /** Ícone do elemento com a seleção e o destaque atuais. */
  private iconFor(element: MapElement): L.DivIcon {
    return createElementIcon(
      element,
      this.selectedElementKey() === element.key,
      this.highlightedKeys().has(element.key),
      { related: this.relatedKeys().has(element.key), count: this.absorbed.get(element.key)?.length },
    );
  }

  // --- Balão de informações do elemento selecionado ------------------------

  /**
   * Mostra o balão do elemento atualmente selecionado (elemento tem prioridade sobre
   * o cabo) e o fecha quando não há seleção. A seleção em si é decidida pela
   * página: o primeiro clique seleciona; o segundo abre a edição.
   */
  private refreshPopup(
    elementKey: string | null,
    pathId: string | null,
    elements: readonly MapElement[],
    paths: readonly GeoPath[],
  ): void {
    const element = elementKey ? elements.find((item) => item.key === elementKey) : undefined;
    if (element) {
      const canEditIt = this.editable() && element.kind !== 'customer';
      this.showPopup(
        [element.position.lat, element.position.lng],
        elementPopupHtml(element, null, null, canEditIt ? EDIT_ACTION : null),
        -40,
      );
      this.centerPopupOnce(element.key);
      return;
    }

    const line = pathId ? this.pathLines.get(pathId) : undefined;
    const path = pathId ? paths.find((item) => item.id === pathId) : undefined;
    if (line && path?.popupHtml) {
      const center = line.getCenter();
      this.showPopup([center.lat, center.lng], path.popupHtml, -14);
      this.centerPopupOnce(`path:${path.id}`);
      return;
    }

    this.centeredFor = null;
    this.hidePopup();
  }

  /**
   * Leva o balão ao centro da área livre do mapa quando a seleção muda (um balão grande perto da
   * borda ficava fora da tela), RI-51. Se a página pediu foco (`focusSelection`/`fitSelection`), é um
   * voo só até o alvo já corrigido pelo balão; sem pedido, só desliza o que falta.
   */
  private centerPopupOnce(target: string): void {
    const map = this.map;
    if (!map || this.centeredFor === target) {
      return;
    }
    this.centeredFor = target;
    const pending = this.viewport.takePendingTarget();
    requestAnimationFrame(() => {
      if (pending) {
        this.flyToWithPopup(pending);
      } else if (this.moving) {
        map.once('moveend', () => this.panToPopup());
      } else {
        this.panToPopup();
      }
    });
  }

  /** Balão (e área livre) em pixels do contêiner; `null` se o balão não está aberto. */
  private popupLayout(): { box: PixelBox; view: PixelBox } | null {
    const map = this.map;
    const element = this.popup?.getElement();
    if (!map || !element || !this.popup || !map.hasLayer(this.popup)) {
      return null;
    }
    const container = map.getContainer().getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const insets = this.popupInsets();
    return {
      box: { left: rect.left - container.left, top: rect.top - container.top, width: rect.width, height: rect.height },
      view: {
        left: insets.left,
        top: insets.top,
        width: container.width - insets.left - insets.right,
        height: container.height - insets.top - insets.bottom,
      },
    };
  }

  private panToPopup(): void {
    const layout = this.popupLayout();
    if (!this.map || !layout) {
      return;
    }
    const shift = popupPan(layout.box, layout.view);
    if (shift.x || shift.y) {
      this.map.panBy([shift.x, shift.y], { duration: 0.35 });
    }
  }

  /**
   * Um voo só: onde o balão ficaria com o mapa em `target` (a posição dele em relação à ponta não muda
   * com o zoom) e quanto corrigir para ele cair no centro da área livre.
   */
  private flyToWithPopup(target: ViewTarget): void {
    const map = this.map;
    const layout = this.popupLayout();
    const anchor = this.popup?.getLatLng();
    if (!map || !layout || !anchor) {
      map?.flyTo(target.center, target.zoom, { duration: 0.6 });
      return;
    }
    const now = map.latLngToContainerPoint(anchor);
    const size = map.getSize();
    const centerPx = map.project(target.center, target.zoom);
    const anchorAt = map.project(anchor, target.zoom).subtract(centerPx).add(size.divideBy(2));
    const shift = popupPan(
      {
        left: anchorAt.x + layout.box.left - now.x,
        top: anchorAt.y + layout.box.top - now.y,
        width: layout.box.width,
        height: layout.box.height,
      },
      layout.view,
    );
    map.flyTo(map.unproject(centerPx.add([shift.x, shift.y]), target.zoom), target.zoom, { duration: 0.6 });
  }

  private showPopup(latlng: L.LatLngExpression, content: string, offsetY: number): void {
    const map = this.map;
    if (!map) {
      return;
    }

    if (!this.popup) {
      // Popup próprio: o Leaflet não o fecha ao clicar e não o alterna no
      // segundo clique — quem controla isso é a seleção da página.
      this.popup = L.popup({
        className: 'gf-popup-wrapper',
        closeButton: false,
        closeOnClick: false,
        autoPan: false,
        minWidth: 168,
        maxWidth: 260,
      });
    }

    this.popup.options.offset = L.point(0, offsetY);
    this.popup.setLatLng(latlng).setContent(content);
    if (!map.hasLayer(this.popup)) {
      this.popup.openOn(map);
    }
    this.listenPopupAction();
  }

  /** O Leaflet já impede que o clique no balão chegue ao mapa; aqui só lemos o botão. */
  private listenPopupAction(): void {
    const element = this.popup?.getElement();
    if (!element || this.popupActionBound === element) {
      return;
    }
    this.popupActionBound = element;
    element.addEventListener('click', (event) => {
      if ((event.target as Element | null)?.closest('[data-popup-action="edit"]')) {
        this.popupEdit.emit();
      }
    });
  }

  private hidePopup(): void {
    const map = this.map;
    if (map && this.popup && map.hasLayer(this.popup)) {
      map.closePopup(this.popup);
    }
  }

  private applyTool(tool: MapTool): void {
    const map = this.map;
    if (!map) {
      return;
    }

    const container = map.getContainer();
    container.classList.toggle('gf-map--add-pin', tool === 'addElement');
    container.classList.toggle('gf-map--add-cable', tool === 'addCable');
    container.classList.toggle('gf-map--move-pin', tool === 'move');
    container.classList.toggle('gf-map--edit-cable', tool === 'editCable');

    // O duplo clique finaliza o traçado, portanto não pode dar zoom.
    if (tool === 'addCable') {
      map.doubleClickZoom.disable();
    } else {
      map.doubleClickZoom.enable();
    }

    for (const [key, marker] of this.markers) {
      this.applyMarkerDraggable(key, marker);
    }

    if (tool !== 'addElement') {
      this.removeGhost();
    }
    if (tool !== 'addCable') {
      this.updateSnapIndicator(null);
    }
  }

  /** Elemento mais próximo dentro do raio do ímã, ou `null`. */
  private snapToElement(position: GeoPoint): MapElement | null {
    const map = this.map;
    if (!map) {
      return null;
    }
    const point = map.latLngToContainerPoint([position.lat, position.lng]);
    let best: MapElement | null = null;
    let bestDistance = SNAP_DISTANCE_PX;

    // Só o que está desenhado: grudar num item escondido pelo zoom surpreenderia.
    for (const element of this.markerElements.values()) {
      const target = map.latLngToContainerPoint([element.position.lat, element.position.lng]);
      const distance = point.distanceTo(target);
      if (distance <= bestDistance) {
        bestDistance = distance;
        best = element;
      }
    }

    return best;
  }

  /** Realça visualmente o ponto magnético sob o cursor. */
  private updateSnapIndicator(position: GeoPoint | null): void {
    const map = this.map;
    if (!map || !position) {
      this.snapMarker?.remove();
      this.snapMarker = null;
      return;
    }

    if (!this.snapMarker) {
      this.snapMarker = L.circleMarker([position.lat, position.lng], {
        radius: 9,
        color: '#1e88e5',
        weight: 2,
        fillColor: '#1e88e5',
        fillOpacity: 0.25,
        interactive: false,
      }).addTo(map);
      return;
    }

    this.snapMarker.setLatLng([position.lat, position.lng]);
  }

  // --- Pré-visualização do novo elemento ----------------------------------

  private updateGhost(position: GeoPoint): void {
    const map = this.map;
    if (!map) {
      return;
    }
    if (!this.ghostMarker) {
      this.ghostMarker = L.marker([position.lat, position.lng], {
        icon: createGhostIcon(this.previewColor() ?? undefined),
        interactive: false,
        keyboard: false,
        zIndexOffset: 500,
      }).addTo(map);
      return;
    }
    this.ghostMarker.setLatLng([position.lat, position.lng]);
  }

  private removeGhost(): void {
    this.ghostMarker?.remove();
    this.ghostMarker = null;
  }

  // --- Cabos (polilinhas) --------------------------------------------------

  /** Liga ou desliga o esmaecimento dos outros marcadores (CSS em `styles.scss`). */
  private applyFocus(hasFocus: boolean): void {
    this.map?.getContainer().classList.toggle(MAP_FOCUS_CLASS, hasFocus);
  }

  /** Redesenha os marcadores de quebra; cada um abre a frase do motivo ao ser tocado. */
  private syncBreakMarkers(markers: readonly TraceMarker[]): void {
    if (!this.breakLayer) {
      return;
    }
    this.breakLayer.clearLayers();
    for (const item of markers) {
      L.circleMarker([item.point.lat, item.point.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: '#d32f2f',
        fillOpacity: 1,
        interactive: true,
      })
        .bindPopup(plainPopup(item.message))
        .addTo(this.breakLayer);
    }
  }

  /** Desenha os marcadores de impacto por tipo: caixa, cliente e OLT. Cada um mostra o nome ao ser tocado. */
  private syncImpactMarkers(markers: readonly ImpactMarker[]): void {
    if (!this.impactLayer) {
      return;
    }
    this.impactLayer.clearLayers();
    for (const item of markers) {
      const style = IMPACT_STYLE[item.kind];
      L.circleMarker([item.point.lat, item.point.lng], {
        radius: style.radius,
        color: '#ffffff',
        weight: 2,
        fillColor: style.fill,
        fillOpacity: 1,
        interactive: true,
      })
        .bindPopup(plainPopup(item.label))
        .addTo(this.impactLayer);
    }
  }

  /** Desenha onde um item do histórico ficava: círculo cinza tracejado, sem clique. */
  private syncHistoryMarkers(markers: readonly HistoryMarker[]): void {
    if (!this.historyLayer) {
      return;
    }
    this.historyLayer.clearLayers();
    for (const item of markers) {
      L.circleMarker([item.point.lat, item.point.lng], {
        pane: HISTORY_PANE,
        radius: 14,
        color: '#757575',
        weight: 3,
        dashArray: '6 4',
        fillColor: '#757575',
        fillOpacity: 0.25,
        interactive: false,
      }).addTo(this.historyLayer);
    }
  }

  private syncPaths(
    paths: readonly GeoPath[],
    selectedPathId: string | null,
    hasFocus: boolean,
  ): void {
    const map = this.map;
    if (!map) {
      return;
    }

    const incoming = new Set(paths.map((path) => path.id));
    for (const [id, line] of this.pathLines) {
      if (!incoming.has(id)) {
        line.remove();
        this.pathLines.delete(id);
        this.pathHalos.get(id)?.remove();
        this.pathHalos.delete(id);
      }
    }
    this.lastPaths = paths;

    for (const path of paths) {
      // Destaque (rastreio) conta como selecionado: fica inteiro e um pouco mais grosso.
      const selected = path.id === selectedPathId || !!path.emphasis;
      const latlngs = path.points.map((point) => L.latLng(point.lat, point.lng));
      const style: L.PolylineOptions = {
        color: path.color,
        weight: selected ? path.weight + 3 : path.weight,
        dashArray: path.dashArray,
        opacity: pathOpacity(selected, hasFocus, path.opacity ?? 0.9),
        lineCap: 'round',
        lineJoin: 'round',
      };

      this.syncHalo(path.id, latlngs, style);

      const existing = this.pathLines.get(path.id);
      if (existing) {
        existing.setLatLngs(latlngs);
        existing.setStyle(style);
        continue;
      }

      const line = L.polyline(latlngs, {
        ...style,
        // Sobreposto a um cabo (impacto): sem clique próprio, o canvas entrega o clique ao cabo de baixo.
        interactive: path.interactive ?? true,
        bubblingMouseEvents: false,
        renderer: this.cableRenderer,
      });
      // A linha não repassa o clique ao mapa; nas ferramentas de criação ele vale como
      // clique no mapa (criar sobre o cabo, marcar vértice, concluir o traçado).
      line.on('click', (event: L.LeafletMouseEvent) => {
        const intent = pathClickIntent(this.activeTool());
        if (intent === 'map') {
          this.emitMapClick(event.latlng);
        } else if (intent === 'cable') {
          this.pathClick.emit(path);
        }
      });
      line.on('dblclick', (event: L.LeafletMouseEvent) => {
        if (pathClickIntent(this.activeTool()) === 'map') {
          this.mapDoubleClick.emit({ lat: event.latlng.lat, lng: event.latlng.lng });
        }
      });
      line.addTo(map);
      this.pathLines.set(path.id, line);
    }

    for (const id of frontOrder(paths, selectedPathId)) {
      this.pathLines.get(id)?.bringToFront();
    }
    this.syncStops();
  }

  /** Contorno branco, 3px mais largo que o cabo, que acompanha o esmaecimento do foco. */
  private syncHalo(id: string, latlngs: L.LatLng[], style: L.PolylineOptions): void {
    const map = this.map;
    if (!map || !this.haloRenderer) {
      return;
    }
    const halo: L.PolylineOptions = {
      color: '#ffffff',
      weight: (style.weight ?? 3) + 3,
      opacity: Math.min(HALO_OPACITY, style.opacity ?? HALO_OPACITY),
      lineCap: 'round',
      lineJoin: 'round',
    };
    const existing = this.pathHalos.get(id);
    if (existing) {
      existing.setLatLngs(latlngs);
      existing.setStyle(halo);
      return;
    }
    const line = L.polyline(latlngs, { ...halo, interactive: false, renderer: this.haloRenderer });
    line.addTo(map);
    this.pathHalos.set(id, line);
  }

  /** Pontinhos nas caixas: só de perto, para não poluir a vista de longe. */
  private syncStops(): void {
    const map = this.map;
    const layer = this.stopsLayer;
    if (!map || !layer || !this.stopsRenderer) {
      return;
    }
    layer.clearLayers();
    if (map.getZoom() < STOPS_MIN_ZOOM) {
      return;
    }
    for (const path of this.lastPaths) {
      for (const stop of path.stops ?? []) {
        L.circleMarker([stop.lat, stop.lng], {
          radius: 3,
          color: path.color,
          weight: 1.5,
          fillColor: '#ffffff',
          fillOpacity: 1,
          interactive: false,
          renderer: this.stopsRenderer,
        }).addTo(layer);
      }
    }
  }

  /** Mostra os vértices arrastáveis do cabo em edição ("Editar cabo"). */
  private syncVertexHandles(
    paths: readonly GeoPath[],
    selectedPathId: string | null,
    tool: MapTool,
  ): void {
    const map = this.map;
    const activePath =
      map && this.editable() && tool === 'editCable' && selectedPathId
        ? paths.find((path) => path.id === selectedPathId)
        : undefined;

    this.clearVertexHandles();
    if (!map || !activePath) {
      return;
    }

    activePath.points.forEach((point, index) => {
      const marker = this.createVertexMarker(activePath.id, index, point);
      marker.addTo(map);
      this.vertexMarkers.push(marker);
    });
  }

  private createVertexMarker(pathId: string, index: number, position: GeoPoint): L.Marker {
    const marker = L.marker([position.lat, position.lng], {
      icon: L.divIcon({
        className: 'gf-vertex',
        html: '<span class="gf-vertex__dot"></span>',
        iconSize: [16, 16],
        iconAnchor: [8, 8],
      }),
      draggable: true,
      keyboard: false,
      riseOnHover: true,
      zIndexOffset: 1200,
    });

    marker.on('drag', () => {
      const latlng = marker.getLatLng();
      this.updatePathVertex(pathId, index, { lat: latlng.lat, lng: latlng.lng }, false);
    });

    marker.on('dragend', () => {
      const latlng = marker.getLatLng();
      this.updatePathVertex(pathId, index, { lat: latlng.lat, lng: latlng.lng }, true);
    });

    return marker;
  }

  /** Atualiza o vértice na polilinha em tempo real e confirma ao soltar. */
  private updatePathVertex(
    pathId: string,
    index: number,
    position: GeoPoint,
    commit: boolean,
  ): void {
    const line = this.pathLines.get(pathId);
    if (line) {
      const latlngs = line.getLatLngs() as L.LatLng[];
      if (latlngs[index]) {
        latlngs[index] = L.latLng(position.lat, position.lng);
        line.setLatLngs(latlngs);
      }
    }

    if (commit) {
      this.pathVertexMoved.emit({ pathId, index, position });
    }
  }

  private clearVertexHandles(): void {
    for (const marker of this.vertexMarkers) {
      marker.remove();
    }
    this.vertexMarkers.length = 0;
  }

  /** Linha-guia tracejada entre a última âncora do traçado e o cursor. */
  private applyRubberBand(tool: MapTool, origin: GeoPoint | null, color: string | null): void {
    const map = this.map;
    if (!map || tool !== 'addCable' || !origin) {
      this.removeRubberBand();
      return;
    }

    const start = L.latLng(origin.lat, origin.lng);
    const end = this.cursorPoint ? L.latLng(this.cursorPoint.lat, this.cursorPoint.lng) : start;
    const stroke = color ?? '#1e88e5';

    if (!this.rubberBand) {
      this.rubberBand = L.polyline([start, end], {
        color: stroke,
        weight: 3,
        dashArray: '6 6',
        opacity: 0.9,
        interactive: false,
      }).addTo(map);
      return;
    }

    this.rubberBand.setStyle({ color: stroke });
    this.rubberBand.setLatLngs([start, end]);
  }

  private removeRubberBand(): void {
    this.rubberBand?.remove();
    this.rubberBand = null;
  }

  // --- Localização do usuário ---------------------------------------------

  private showUserLocation(position: GeoPoint, accuracy: number): void {
    const map = this.map;
    if (!map) {
      return;
    }

    this.userMarker?.remove();
    this.accuracyCircle?.remove();

    this.userMarker = L.marker([position.lat, position.lng], {
      icon: createUserLocationIcon(),
      interactive: false,
      keyboard: false,
    }).addTo(map);

    if (Number.isFinite(accuracy) && accuracy > 0) {
      this.accuracyCircle = L.circle([position.lat, position.lng], {
        radius: accuracy,
        color: '#1e88e5',
        weight: 1,
        fillColor: '#1e88e5',
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);
    }
  }
}
