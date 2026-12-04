import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CreateUserRequest, CreateUserResponse, UserResponse, UserRole } from '../api-types';
import { UserApi } from './user-api';

/**
 * Troca de senha usada pelo `PasswordDialogComponent`. Por padrão, `/users` (provedor atual); a equipe de
 * um provedor e a tela Pessoas, na plataforma, fornecem a delas.
 */
@Injectable({ providedIn: 'root', useFactory: () => inject(UserApi) })
export abstract class PasswordResetApi {
  abstract resetPassword(id: string, password: string): Observable<void>;
}

/**
 * Equipe mostrada pela tela de usuários (`UsersPage`, `UsersStore`, diálogos). Por padrão, `/users` (o
 * provedor atual); a equipe de um provedor na plataforma fornece `/platform/tenants/{id}/members`.
 */
@Injectable({ providedIn: 'root', useFactory: () => inject(UserApi) })
export abstract class MembersApi extends PasswordResetApi {
  abstract list(): Observable<UserResponse[]>;
  abstract create(body: CreateUserRequest): Observable<CreateUserResponse>;
  abstract setRole(id: string, role: UserRole): Observable<UserResponse>;
  abstract setActive(id: string, active: boolean): Observable<UserResponse>;
}
