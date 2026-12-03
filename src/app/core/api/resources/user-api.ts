import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api-config';
import {
  CreateUserRequest,
  CreateUserResponse,
  ResetPasswordRequest,
  SetActiveRequest,
  SetRoleRequest,
  UserResponse,
  UserRole,
} from '../api-types';

/** Membros do provedor atual (`/users`), só para administradores dele. */
@Injectable({ providedIn: 'root' })
export class UserApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  /** Membros do provedor, ativos e desativados, por nome. */
  list(): Observable<UserResponse[]> {
    return this.http.get<UserResponse[]>(apiUrl(this.base, 'users'));
  }

  /** E-mail que já tem conta (de outro provedor) só ganha o vínculo: `existingUser` = true. */
  create(body: CreateUserRequest): Observable<CreateUserResponse> {
    return this.http.post<CreateUserResponse>(apiUrl(this.base, 'users'), body);
  }

  /** Papel neste provedor. O backend recusa na própria conta. */
  setRole(id: string, role: UserRole): Observable<UserResponse> {
    const body: SetRoleRequest = { role };
    return this.http.patch<UserResponse>(apiUrl(this.base, 'users', id, 'role'), body);
  }

  /** Desativa o vínculo com este provedor; o acesso dela aqui cai na hora. */
  setActive(id: string, active: boolean): Observable<UserResponse> {
    const body: SetActiveRequest = { active };
    return this.http.patch<UserResponse>(apiUrl(this.base, 'users', id, 'active'), body);
  }

  /** Troca a senha e encerra as sessões abertas com a antiga. */
  resetPassword(id: string, password: string): Observable<void> {
    const body: ResetPasswordRequest = { password };
    return this.http.put<void>(apiUrl(this.base, 'users', id, 'password'), body);
  }
}
