import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_BASE_URL } from '../api-config';
import { PlatformApi } from './platform-api';

const BASE = 'http://api/v1';

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: BASE }],
  });
  return { api: TestBed.inject(PlatformApi), mock: TestBed.inject(HttpTestingController) };
}

describe('PlatformApi', () => {
  it('equipe de um provedor em /platform/tenants/{id}/members', () => {
    const { api, mock } = setup();
    api.get('t1').subscribe();
    mock.expectOne({ method: 'GET', url: `${BASE}/platform/tenants/t1` }).flush({});
    api.members('t1').subscribe();
    mock.expectOne({ method: 'GET', url: `${BASE}/platform/tenants/t1/members` }).flush([]);
    api.addMember('t1', { name: 'Ana', email: 'a@x.com', password: 'senha-com-dez', role: 'ADMIN' }).subscribe();
    expect(mock.expectOne({ method: 'POST', url: `${BASE}/platform/tenants/t1/members` }).request.body.role).toBe('ADMIN');
    api.setMemberRole('t1', 'u1', 'MEMBER').subscribe();
    expect(mock.expectOne({ method: 'PATCH', url: `${BASE}/platform/tenants/t1/members/u1/role` }).request.body)
      .toEqual({ role: 'MEMBER' });
    api.setMemberActive('t1', 'u1', false).subscribe();
    expect(mock.expectOne({ method: 'PATCH', url: `${BASE}/platform/tenants/t1/members/u1/active` }).request.body)
      .toEqual({ active: false });
    api.resetMemberPassword('t1', 'u1', 'senha-nova-123').subscribe();
    expect(mock.expectOne({ method: 'PUT', url: `${BASE}/platform/tenants/t1/members/u1/password` }).request.body)
      .toEqual({ password: 'senha-nova-123' });
    mock.verify();
  });

  it('pessoas em /platform/users', () => {
    const { api, mock } = setup();
    api.accounts().subscribe();
    mock.expectOne({ method: 'GET', url: `${BASE}/platform/users` }).flush([]);
    api.setAccountActive('u1', false).subscribe();
    expect(mock.expectOne({ method: 'PATCH', url: `${BASE}/platform/users/u1` }).request.body).toEqual({ active: false });
    api.resetAccountPassword('u1', 'senha-nova-123').subscribe();
    expect(mock.expectOne({ method: 'PUT', url: `${BASE}/platform/users/u1/password` }).request.body)
      .toEqual({ password: 'senha-nova-123' });
    mock.verify();
  });
});
