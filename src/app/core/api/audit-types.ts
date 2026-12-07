/**
 * Tipos do histórico de alterações, gerados do OpenAPI do backend (`npm run api:types`).
 * Contrato: `GET /api/v1/audit` (lista) e `GET /api/v1/audit/{id}` (detalhe).
 */
import type { components } from './generated/schema';

type Schemas = components['schemas'];

export type AuditPage = Schemas['AuditPageResponse'];
export type AuditEntry = Schemas['AuditEntryResponse'];
export type AuditDetail = Schemas['AuditDetailResponse'];
export type AuditItem = Schemas['AuditItemResponse'];
export type AuditUser = Schemas['AuditUserResponse'];

/** Tipo de item alterado. */
export type AuditKind = NonNullable<AuditItem['kind']>;
/** O que foi feito com o item. */
export type AuditAction = NonNullable<AuditItem['action']>;

/** Filtros da lista; campos vazios não vão para a URL. */
export interface AuditFilters {
  page?: number;
  size?: number;
  from?: string;
  to?: string;
  userId?: string;
  action?: AuditAction;
  kind?: AuditKind;
  q?: string;
  itemId?: string;
}
