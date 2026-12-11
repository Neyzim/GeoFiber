import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL, apiUrl } from '../api-config';
import {
  SplitterFeedRequest,
  SplitterPortResponse,
  SplitterPortUpdateRequest,
  SplitterRequest,
  SplitterResponse,
} from '../api-types';

/** Splitters de uma caixa e suas portas. */
@Injectable({ providedIn: 'root' })
export class SplitterApi {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  list(boxId: string): Observable<SplitterResponse[]> {
    return this.http.get<SplitterResponse[]>(apiUrl(this.base, 'boxes', boxId, 'splitters'));
  }

  /** Em CTO, gera por padrão uma porta de atendimento por saída. */
  create(boxId: string, body: SplitterRequest): Observable<SplitterResponse> {
    return this.http.post<SplitterResponse>(apiUrl(this.base, 'boxes', boxId, 'splitters'), body);
  }

  /** Só o balanceamento é editável; a razão é imutável. */
  update(boxId: string, splitterId: string, body: SplitterRequest): Observable<SplitterResponse> {
    return this.http.put<SplitterResponse>(
      apiUrl(this.base, 'boxes', boxId, 'splitters', splitterId),
      body,
    );
  }

  delete(boxId: string, splitterId: string): Observable<void> {
    return this.http.delete<void>(apiUrl(this.base, 'boxes', boxId, 'splitters', splitterId));
  }

  updatePort(
    splitterId: string,
    portId: string,
    body: SplitterPortUpdateRequest,
  ): Observable<SplitterPortResponse> {
    return this.http.put<SplitterPortResponse>(
      apiUrl(this.base, 'splitters', splitterId, 'ports', portId),
      body,
    );
  }

  /** Liga a saída à entrada de outro splitter da mesma caixa (splitter em splitter). */
  feed(splitterId: string, outputPortId: string, body: SplitterFeedRequest): Observable<SplitterPortResponse> {
    return this.http.put<SplitterPortResponse>(
      apiUrl(this.base, 'splitters', splitterId, 'ports', outputPortId, 'feed'),
      body,
    );
  }

  /** Desfaz a ligação da saída com o outro splitter. */
  unfeed(splitterId: string, outputPortId: string): Observable<void> {
    return this.http.delete<void>(apiUrl(this.base, 'splitters', splitterId, 'ports', outputPortId, 'feed'));
  }
}
