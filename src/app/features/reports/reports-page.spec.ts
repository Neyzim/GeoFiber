import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { OccupancyReport } from '../../core/api/api-types';
import { ReportApi } from '../../core/api/resources/report-api';
import { AuthSession } from '../../core/auth/auth-session';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { CsvDownloadService } from '../../core/reports/csv-download';
import { GeoArea, ctoOccupancyCsv, networkSummaryCsv, ponOccupancyCsv } from '../../core/reports/report-csv';
import { MapViewportService } from '../../core/services/map-viewport';
import { NotificationService } from '../../core/services/notification';
import { ReportsPage } from './reports-page';

const REPORT: OccupancyReport = {
  oltPorts: [{ oltName: 'OLT-1', location: { longitude: -35.5, latitude: -5.5 }, slotNumber: 1, portNumber: 1, status: 'FREE', customers: 0 }],
  ctos: [{ boxName: 'CTO-1', location: { longitude: -35.5, latitude: -5.5 }, ports: 8, occupied: 2, free: 6, unavailable: 0 }],
};
const AREA: GeoArea = { south: -6, west: -36, north: -5, east: -35 };

function setup(options: { area?: GeoArea | null; loadState?: string; admin?: boolean; fail?: boolean } = {}) {
  const api = { occupancy: vi.fn(() => (options.fail ? throwError(() => new Error('x')) : of(REPORT))) };
  const download = { save: vi.fn() };
  const notifications = { apiError: vi.fn(), info: vi.fn(), success: vi.fn(), warning: vi.fn() };
  const repository = {
    loadState: signal(options.loadState ?? 'ready'),
    cables: signal([]),
    boxes: signal([{ type: 'CTO' as const, location: { longitude: -35.5, latitude: -5.5 } }]),
    olts: signal([]),
    customers: signal([]),
    load: vi.fn(),
  };
  TestBed.configureTestingModule({
    imports: [ReportsPage],
    providers: [
      provideRouter([]),
      { provide: ReportApi, useValue: api },
      { provide: CsvDownloadService, useValue: download },
      { provide: NotificationService, useValue: notifications },
      { provide: NetworkMapRepository, useValue: repository },
      { provide: MapViewportService, useValue: { lastArea: signal(options.area ?? null) } },
      { provide: AuthSession, useValue: { isAdmin: signal(options.admin ?? false) } },
    ],
  });
  const fixture = TestBed.createComponent(ReportsPage);
  fixture.detectChanges();
  return { fixture, api, download, notifications, repository };
}

type Fixture = ComponentFixture<ReportsPage>;
const root = (fixture: Fixture) => fixture.nativeElement as HTMLElement;
const text = (fixture: Fixture) => (root(fixture).textContent ?? '').replace(/\s+/g, ' ');
function click(fixture: Fixture, selector: string): void {
  root(fixture).querySelector<HTMLElement>(selector)!.click();
  fixture.detectChanges();
}

describe('ReportsPage', { timeout: 20000 }, () => {
  it('baixa a ocupação das portas PON da rede toda', () => {
    const { fixture, api, download } = setup();
    click(fixture, '[data-report="portas-pon"]');
    expect(api.occupancy).toHaveBeenCalledTimes(1);
    expect(download.save).toHaveBeenCalledWith('ocupacao-portas-pon.csv', ponOccupancyCsv(REPORT, null));
  });

  it('pede a ocupação uma vez só para as duas planilhas', () => {
    const { fixture, api, download } = setup();
    click(fixture, '[data-report="portas-pon"]');
    click(fixture, '[data-report="ctos"]');
    expect(api.occupancy).toHaveBeenCalledTimes(1);
    expect(download.save).toHaveBeenLastCalledWith('ocupacao-ctos.csv', ctoOccupancyCsv(REPORT, null));
  });

  it('com a área do mapa escolhida, filtra por ela', () => {
    const { fixture, download } = setup({ area: AREA });
    click(fixture, '[data-area="mapa"]');
    click(fixture, '[data-report="ctos"]');
    expect(download.save).toHaveBeenCalledWith('ocupacao-ctos.csv', ctoOccupancyCsv(REPORT, AREA));
  });

  it('sem área guardada, a opção do mapa fica desligada e explica', () => {
    const { fixture } = setup();
    expect(root(fixture).querySelector<HTMLInputElement>('[data-area="mapa"]')!.disabled).toBe(true);
    expect(text(fixture)).toContain('Abra o mapa e deixe na tela a região que quer');
  });

  it('resumo usa a rede carregada e a ocupação', () => {
    const { fixture, download, repository } = setup();
    click(fixture, '[data-report="resumo"]');
    expect(download.save).toHaveBeenCalledWith(
      'resumo-da-rede.csv',
      networkSummaryCsv(
        { cables: [], boxes: repository.boxes(), olts: [], customers: [], occupancy: REPORT },
        null,
      ),
    );
  });

  it('rede ainda não carregada: carrega e deixa o resumo esperando', () => {
    const { fixture, repository } = setup({ loadState: 'idle' });
    expect(repository.load).toHaveBeenCalled();
    expect(root(fixture).querySelector<HTMLButtonElement>('[data-report="resumo"]')!.disabled).toBe(true);
  });

  it('falha no servidor mostra o erro e não baixa nada', () => {
    const { fixture, download, notifications } = setup({ fail: true });
    click(fixture, '[data-report="portas-pon"]');
    expect(notifications.apiError).toHaveBeenCalled();
    expect(download.save).not.toHaveBeenCalled();
  });

  it('diz onde ficam as planilhas de impacto e, para o administrador, a do histórico', () => {
    expect(text(setup({ admin: true }).fixture)).toContain('Histórico');
    TestBed.resetTestingModule();
    const viewer = text(setup().fixture);
    expect(viewer).toContain('ficha de impacto');
    expect(viewer).not.toContain('tela Histórico');
  });
});
