import { Injectable, signal } from '@angular/core';
import * as L from 'leaflet';
import { GeoPoint } from '../models/geo.model';
import type { GeoArea } from '../reports/report-csv';

/** Zoom aplicado ao centralizar em um único elemento. */
const FOCUS_ZOOM = 17;
/** Zoom máximo ao enquadrar vários pontos (evita exagero em traçados curtos). */
const FIT_MAX_ZOOM = 17;
/** Folga em volta ao enquadrar vários pontos. */
const FIT_PADDING = 56;
/** Sem balão para pegar o alvo da seleção nesse tempo, o mapa voa sozinho. */
const PENDING_FALLBACK_MS = 300;

/** Para onde o mapa vai ao focar uma seleção (antes de ajustar pelo balão). */
export interface ViewTarget {
  center: L.LatLng;
  zoom: number;
}

/**
 * Serviço reutilizável de navegação do mapa.
 *
 * Guarda a instância do Leaflet (registrada pelo `GeoMapComponent` via
 * `mapReady`) e oferece operações de foco independentes de quem as pede:
 * a legenda sobre o mapa, o clique em um elemento ou telas futuras. Assim a
 * regra de "centralizar/enquadrar" existe em um único lugar.
 */
@Injectable({ providedIn: 'root' })
export class MapViewportService {
  private readonly map = signal<L.Map | null>(null);
  private readonly _lastArea = signal<GeoArea | null>(null);
  /** Última área vista no mapa (fica depois que o mapa sai da tela): "região" dos relatórios. */
  readonly lastArea = this._lastArea.asReadonly();
  private pending: ViewTarget | null = null;
  private pendingTimer: ReturnType<typeof setTimeout> | null = null;

  /** Registra (ou limpa, com `null`) o mapa ativo. */
  register(map: L.Map | null): void {
    this.map.set(map);
  }

  rememberArea(area: GeoArea): void {
    this._lastArea.set(area);
  }

  /** `true` quando já existe um mapa pronto para navegar. */
  get ready(): boolean {
    return this.map() !== null;
  }

  /**
   * Centraliza em um ponto, aplicando o zoom de foco. `bottomInset` (px) é a altura da gaveta da ficha
   * no celular: o centro desce metade dela, para o ponto ficar no meio da parte visível do mapa.
   */
  focus(point: GeoPoint, zoom = FOCUS_ZOOM, bottomInset = 0): boolean {
    const map = this.map();
    if (!map) {
      return false;
    }
    let target = L.latLng(point.lat, point.lng);
    if (bottomInset > 0) {
      target = map.unproject(map.project(target, zoom).add([0, bottomInset / 2]), zoom);
    }
    map.flyTo(target, zoom, { duration: 0.6 });
    return true;
  }

  /**
   * Foco de uma seleção (clique, busca, legenda), RI-51: não voa na hora. O mapa abre o balão, pega o
   * alvo (`takePendingTarget`) e faz um movimento só, já com o balão no centro da área livre. Se nenhum
   * balão pegar o alvo em 300ms, voa até ele mesmo assim.
   */
  focusSelection(point: GeoPoint, zoom = FOCUS_ZOOM): boolean {
    if (!this.map()) {
      return false;
    }
    this.setPending({ center: L.latLng(point.lat, point.lng), zoom });
    return true;
  }

  /** Como `focusSelection`, para um cabo: o zoom em que os pontos cabem (até `maxZoom`), no meio deles. */
  fitSelection(points: readonly GeoPoint[], maxZoom = FIT_MAX_ZOOM): boolean {
    const map = this.map();
    if (!map || points.length === 0) {
      return false;
    }
    if (points.length === 1) {
      return this.focusSelection(points[0], maxZoom);
    }
    const bounds = L.latLngBounds(points.map((point) => L.latLng(point.lat, point.lng)));
    if (!bounds.isValid()) {
      return false;
    }
    const zoom = Math.min(map.getBoundsZoom(bounds, false, L.point(FIT_PADDING * 2, FIT_PADDING * 2)), maxZoom);
    this.setPending({ center: bounds.getCenter(), zoom });
    return true;
  }

  /** Alvo da seleção ainda não usado (o mapa o pega ao abrir o balão); `null` se não há. */
  takePendingTarget(): ViewTarget | null {
    const target = this.pending;
    this.clearPending();
    return target;
  }

  private setPending(target: ViewTarget): void {
    this.clearPending();
    this.pending = target;
    this.pendingTimer = setTimeout(() => {
      const fallback = this.takePendingTarget();
      if (fallback) {
        this.map()?.flyTo(fallback.center, fallback.zoom, { duration: 0.6 });
      }
    }, PENDING_FALLBACK_MS);
  }

  private clearPending(): void {
    if (this.pendingTimer) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.pending = null;
  }

  /** Enquadra um conjunto de pontos (ex.: vértices de um cabo), reservando `bottomInset` px embaixo. */
  focusAll(points: readonly GeoPoint[], maxZoom = FIT_MAX_ZOOM, bottomInset = 0): boolean {
    const map = this.map();
    if (!map || points.length === 0) {
      return false;
    }
    if (points.length === 1) {
      return this.focus(points[0], maxZoom, bottomInset);
    }
    const bounds = L.latLngBounds(points.map((point) => L.latLng(point.lat, point.lng)));
    if (!bounds.isValid()) {
      return false;
    }
    map.fitBounds(bounds, {
      paddingTopLeft: [FIT_PADDING, FIT_PADDING],
      paddingBottomRight: [FIT_PADDING, FIT_PADDING + bottomInset],
      maxZoom,
      animate: true,
    });
    return true;
  }
}
