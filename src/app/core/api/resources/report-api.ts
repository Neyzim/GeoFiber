import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api-config';
import { OccupancyReport } from '../api-types';

/** Dados dos relatórios em planilha. Só leitura. */
@Injectable({ providedIn: 'root' })
export class ReportApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  occupancy(): Observable<OccupancyReport> {
    return this.http.get<OccupancyReport>(apiUrl(this.base, 'reports', 'occupancy'));
  }
}
