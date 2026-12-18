import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api/api-config';
import {
  ChangePasswordRequest,
  DemoStatusResponse,
  LoginRequest,
  MeResponse,
  SwitchTenantRequest,
  TokenResponse,
} from '../api/api-types';

/** Endpoints de autenticação (`/auth/*`). O cookie de refresh vai e volta pelo interceptor. */
@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  login(body: LoginRequest): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(apiUrl(this.base, 'auth', 'login'), body);
  }

  refresh(): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(apiUrl(this.base, 'auth', 'refresh'), null);
  }

  logout(): Observable<void> {
    return this.http.post<void>(apiUrl(this.base, 'auth', 'logout'), null);
  }

  /** Quem entrou, o provedor atual e os provedores da pessoa. */
  me(): Observable<MeResponse> {
    return this.http.get<MeResponse>(apiUrl(this.base, 'auth', 'me'));
  }

  /** Novo token (e cookie) já no outro provedor; o refresh antigo deixa de valer. */
  switchTenant(tenantId: string): Observable<TokenResponse> {
    const body: SwitchTenantRequest = { tenantId };
    return this.http.post<TokenResponse>(apiUrl(this.base, 'auth', 'switch-tenant'), body);
  }

  /** Troca a própria senha: token e cookie novos; as outras sessões caem. */
  changePassword(body: ChangePasswordRequest): Observable<TokenResponse> {
    return this.http.put<TokenResponse>(apiUrl(this.base, 'auth', 'password'), body);
  }

  /** Diz se a demonstração está ligada no servidor. */
  demoStatus(): Observable<DemoStatusResponse> {
    return this.http.get<DemoStatusResponse>(apiUrl(this.base, 'demo'));
  }

  /** Abre um provedor de demonstração; a resposta é igual à do login (token + cookie). */
  startDemo(): Observable<TokenResponse> {
    return this.http.post<TokenResponse>(apiUrl(this.base, 'demo', 'sessions'), null);
  }
}
