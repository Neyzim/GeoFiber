import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api-config';
import {
  CreateTenantRequest,
  CreateUserRequest,
  CreateUserResponse,
  PlatformUserResponse,
  ResetPasswordRequest,
  SetActiveRequest,
  SetRoleRequest,
  TenantAdminResponse,
  UpdateTenantRequest,
  UserResponse,
  UserRole,
} from '../api-types';

/**
 * Plataforma (`/platform/*`), só para o dono da plataforma: provedores, a equipe de cada um e todas as
 * contas. Nunca traz dados da rede.
 */
@Injectable({ providedIn: 'root' })
export class PlatformApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<TenantAdminResponse[]> {
    return this.http.get<TenantAdminResponse[]>(this.tenants());
  }

  get(id: string): Observable<TenantAdminResponse> {
    return this.http.get<TenantAdminResponse>(this.tenants(id));
  }

  /** Cria o provedor com o primeiro administrador (e-mail que já tem conta só ganha o vínculo). */
  create(body: CreateTenantRequest): Observable<TenantAdminResponse> {
    return this.http.post<TenantAdminResponse>(this.tenants(), body);
  }

  /** Renomeia e/ou ativa/desativa. Desativado, os membros perdem o acesso na hora. */
  update(id: string, body: UpdateTenantRequest): Observable<TenantAdminResponse> {
    return this.http.patch<TenantAdminResponse>(this.tenants(id), body);
  }

  /** Equipe de um provedor: as mesmas regras de `/users`. */
  members(tenantId: string): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(this.tenants(tenantId, 'members'));
  }

  addMember(tenantId: string, body: CreateUserRequest): Observable<CreateUserResponse> {
    return this.http.post<CreateUserResponse>(this.tenants(tenantId, 'members'), body);
  }

  setMemberRole(tenantId: string, userId: string, role: UserRole): Observable<UserResponse> {
    const body: SetRoleRequest = { role };
    return this.http.patch<UserResponse>(this.tenants(tenantId, 'members', userId, 'role'), body);
  }

  /** Desativar = remover a pessoa deste provedor (os outros dela continuam). */
  setMemberActive(tenantId: string, userId: string, active: boolean): Observable<UserResponse> {
    const body: SetActiveRequest = { active };
    return this.http.patch<UserResponse>(this.tenants(tenantId, 'members', userId, 'active'), body);
  }

  resetMemberPassword(tenantId: string, userId: string, password: string): Observable<void> {
    const body: ResetPasswordRequest = { password };
    return this.http.put<void>(this.tenants(tenantId, 'members', userId, 'password'), body);
  }

  /** Todas as contas, por nome, com os provedores de cada uma. */
  accounts(): Observable<PlatformUserResponse[]> {
    return this.http.get<PlatformUserResponse[]>(apiUrl(this.base, 'platform', 'users'));
  }

  /** Bloqueia (não entra em nenhum provedor, sessões caem na hora) ou desbloqueia a conta. */
  setAccountActive(id: string, active: boolean): Observable<PlatformUserResponse> {
    const body: SetActiveRequest = { active };
    return this.http.patch<PlatformUserResponse>(apiUrl(this.base, 'platform', 'users', id), body);
  }

  /** Troca a senha de qualquer conta e encerra as sessões dela. */
  resetAccountPassword(id: string, password: string): Observable<void> {
    const body: ResetPasswordRequest = { password };
    return this.http.put<void>(apiUrl(this.base, 'platform', 'users', id, 'password'), body);
  }

  private tenants(...segments: string[]): string {
    return apiUrl(this.base, 'platform', 'tenants', ...segments);
  }
}
