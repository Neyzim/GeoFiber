import { TestBed } from '@angular/core/testing';
import * as L from 'leaflet';
import { MapViewportService } from './map-viewport';

function fakeMap() {
  const crs = L.CRS.EPSG3857;
  return {
    flyTo: vi.fn(),
    fitBounds: vi.fn(),
    getBoundsZoom: vi.fn(() => 15),
    getZoom: () => 12,
    project: (latlng: L.LatLngExpression, zoom: number) => crs.latLngToPoint(L.latLng(latlng), zoom),
    unproject: (point: L.Point, zoom: number) => crs.pointToLatLng(point, zoom),
  };
}

describe('MapViewportService', () => {
  function setup() {
    const map = fakeMap();
    const service = TestBed.inject(MapViewportService);
    service.register(map as unknown as L.Map);
    return { map, service };
  }

  it('sem gaveta, centraliza no próprio ponto', () => {
    const { map, service } = setup();
    service.focus({ lat: -5.8, lng: -35.2 });
    const [target, zoom] = map.flyTo.mock.calls[0];
    expect(zoom).toBe(17);
    expect(L.latLng(target).lat).toBeCloseTo(-5.8, 6);
  });

  it('com gaveta embaixo, desloca o centro para o ponto ficar no meio da parte visível', () => {
    const { map, service } = setup();
    service.focus({ lat: -5.8, lng: -35.2 }, 17, 400);
    const [target] = map.flyTo.mock.calls[0];
    const point = map.project({ lat: -5.8, lng: -35.2 }, 17);
    const center = map.project(target, 17);
    expect(center.y - point.y).toBeCloseTo(200, 3);
    expect(center.x).toBeCloseTo(point.x, 3);
  });

  it('ao enquadrar vários pontos, reserva a altura da gaveta embaixo', () => {
    const { map, service } = setup();
    service.focusAll(
      [
        { lat: 0, lng: 0 },
        { lat: 1, lng: 1 },
      ],
      17,
      300,
    );
    const options = map.fitBounds.mock.calls[0][1];
    expect(options.paddingTopLeft).toEqual([56, 56]);
    expect(options.paddingBottomRight).toEqual([56, 356]);
  });

  describe('foco de uma seleção (um movimento só, com o balão já centralizado, RI-51)', () => {
    afterEach(() => vi.useRealTimers());

    it('não voa na hora: deixa o alvo para o mapa, que voa uma vez já com o balão no centro', () => {
      const { map, service } = setup();
      service.focusSelection({ lat: -5.8, lng: -35.2 });
      expect(map.flyTo).not.toHaveBeenCalled();
      const target = service.takePendingTarget()!;
      expect(target.zoom).toBe(17);
      expect(target.center.lat).toBeCloseTo(-5.8, 6);
      expect(service.takePendingTarget()).toBeNull();
    });

    it('se nenhum balão pegar o alvo, voa sozinho depois de 300ms', () => {
      vi.useFakeTimers();
      const { map, service } = setup();
      service.focusSelection({ lat: -5.8, lng: -35.2 });
      vi.advanceTimersByTime(300);
      expect(map.flyTo).toHaveBeenCalledTimes(1);
      expect(service.takePendingTarget()).toBeNull();
    });

    it('alvo pego a tempo: o voo de reserva não acontece', () => {
      vi.useFakeTimers();
      const { map, service } = setup();
      service.focusSelection({ lat: -5.8, lng: -35.2 });
      service.takePendingTarget();
      vi.advanceTimersByTime(1000);
      expect(map.flyTo).not.toHaveBeenCalled();
    });

    it('cabo: enquadra pelo zoom que cabe (até 17) com centro no meio dos pontos', () => {
      const { service } = setup();
      expect(
        service.fitSelection([
          { lat: 0, lng: 0 },
          { lat: 0.01, lng: 0.02 },
        ]),
      ).toBe(true);
      const target = service.takePendingTarget()!;
      expect(target.zoom).toBe(15);
      expect(target.center.lat).toBeCloseTo(0.005, 4);
      expect(target.center.lng).toBeCloseTo(0.01, 4);
    });
  });

  it('guarda a última área vista, mesmo depois que o mapa sai da tela (relatórios, RI-60)', () => {
    const { service } = setup();
    expect(service.lastArea()).toBeNull();
    service.rememberArea({ south: -6, west: -36, north: -5, east: -35 });
    service.register(null);
    expect(service.lastArea()).toEqual({ south: -6, west: -36, north: -5, east: -35 });
  });
});

