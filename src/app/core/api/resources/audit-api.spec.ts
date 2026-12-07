import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../api-config';
import { AuditApi } from './audit-api';
import { TEST_API } from '../../../../testing/api-endpoints';

describe('AuditApi', () => {
  let api: AuditApi;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: TEST_API },
      ],
    });
    api = TestBed.inject(AuditApi);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('list → GET /audit só com os filtros preenchidos', () => {
    api.list({ page: 1, size: 30, q: 'cto', kind: 'BOX', userId: '' }).subscribe();

    const req = httpMock.expectOne((r) => r.url === `${TEST_API}/audit`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.keys().sort()).toEqual(['kind', 'page', 'q', 'size']);
    expect(req.request.params.get('page')).toBe('1');
    expect(req.request.params.get('size')).toBe('30');
    expect(req.request.params.get('q')).toBe('cto');
    expect(req.request.params.get('kind')).toBe('BOX');
    req.flush({ items: [], hasMore: false });
  });

  it('list sem filtros não manda parâmetros', () => {
    api.list({}).subscribe();
    const req = httpMock.expectOne(`${TEST_API}/audit`);
    expect(req.request.params.keys()).toEqual([]);
    req.flush({ items: [], hasMore: false });
  });

  it('get → GET /audit/{id}', () => {
    let id: string | undefined;
    api.get('42').subscribe((d) => (id = d.id));
    const req = httpMock.expectOne(`${TEST_API}/audit/42`);
    expect(req.request.method).toBe('GET');
    req.flush({ id: '42', items: [] });
    expect(id).toBe('42');
  });
});
