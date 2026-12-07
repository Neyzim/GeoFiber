import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api-config';
import { AuditDetail, AuditFilters, AuditPage } from '../audit-types';

/** Histórico de alterações da rede. Só leitura. */
@Injectable({ providedIn: 'root' })
export class AuditApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(filters: AuditFilters): Observable<AuditPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return this.http.get<AuditPage>(apiUrl(this.base, 'audit'), { params });
  }

  get(id: string): Observable<AuditDetail> {
    return this.http.get<AuditDetail>(apiUrl(this.base, 'audit', id));
  }
}
