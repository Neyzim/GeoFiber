import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api-config';
import { PonModuleRequest, PonModuleResponse } from '../api-types';

/**
 * Catálogo de módulos da porta PON do provedor (`/pon-modules`, RI-66). Todos leem; só o administrador
 * cadastra, altera e exclui. A primeira leitura já traz as classes genéricas.
 */
@Injectable({ providedIn: 'root' })
export class PonModuleApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(): Observable<PonModuleResponse[]> {
    return this.http.get<PonModuleResponse[]>(apiUrl(this.base, 'pon-modules'));
  }

  create(body: PonModuleRequest): Observable<PonModuleResponse> {
    return this.http.post<PonModuleResponse>(apiUrl(this.base, 'pon-modules'), body);
  }

  update(id: string, body: PonModuleRequest): Observable<PonModuleResponse> {
    return this.http.put<PonModuleResponse>(apiUrl(this.base, 'pon-modules', id), body);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(apiUrl(this.base, 'pon-modules', id));
  }
}
