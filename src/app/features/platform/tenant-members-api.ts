import { Injectable, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Observable } from 'rxjs';
import { CreateUserRequest, CreateUserResponse, UserResponse, UserRole } from '../../core/api/api-types';
import { MembersApi } from '../../core/api/resources/members-api';
import { PlatformApi } from '../../core/api/resources/platform-api';

/** A `MembersApi` da equipe de um provedor na plataforma: o provedor vem da rota (`:tenantId`). */
@Injectable()
export class TenantMembersApi implements MembersApi {
  private readonly platform = inject(PlatformApi);
  readonly tenantId = inject(ActivatedRoute).snapshot.paramMap.get('tenantId') ?? '';

  list(): Observable<UserResponse[]> {
    return this.platform.members(this.tenantId);
  }

  create(body: CreateUserRequest): Observable<CreateUserResponse> {
    return this.platform.addMember(this.tenantId, body);
  }

  setRole(id: string, role: UserRole): Observable<UserResponse> {
    return this.platform.setMemberRole(this.tenantId, id, role);
  }

  setActive(id: string, active: boolean): Observable<UserResponse> {
    return this.platform.setMemberActive(this.tenantId, id, active);
  }

  resetPassword(id: string, password: string): Observable<void> {
    return this.platform.resetMemberPassword(this.tenantId, id, password);
  }
}
