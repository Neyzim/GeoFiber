import { Observable, forkJoin, map, of } from 'rxjs';
import { AttachedCableResponse, CableFiberResponse } from '../../core/api/api-types';
import { CableApi } from '../../core/api/resources/cable-api';
import { CableFibers } from '../../core/network/box-interior';
import type { ElementGroup } from '../../core/network/network-catalog';
import type { SheetTab } from '../../shared/common/sheet-tabs';

/** Abas da ficha da caixa: CTO mostra portas (e fusões se houver); CEO/DIO, fusões e splitters. */
export function boxTabs(group: ElementGroup, hasSpliceContent: boolean): SheetTab[] {
  const resumo: SheetTab = { id: 'resumo', label: 'Resumo' };
  if (group === 'CTO') {
    const tabs: SheetTab[] = [resumo, { id: 'portas', label: 'Portas' }];
    if (hasSpliceContent) {
      tabs.push({ id: 'fusoes', label: 'Fusões' });
    }
    return tabs;
  }
  return [resumo, { id: 'fusoes', label: 'Fusões' }, { id: 'splitters', label: 'Splitters' }];
}

/** Fibras de cada cabo ligado a uma caixa ou OLT (para dar nome às fibras nas fichas). */
/**
 * Fibras de cada cabo do elemento. Numa caixa (`boxId`), o backend manda só os pedaços de fibra
 * cortada que passam por ela; na OLT (sem `boxId`), fica o pedaço que começa (cabo que sai) ou
 * termina (cabo que chega) na OLT.
 */
export function loadCableFibers(
  cableApi: CableApi,
  cables: readonly AttachedCableResponse[],
  boxId?: string,
): Observable<CableFibers[]> {
  if (cables.length === 0) {
    return of([]);
  }
  return forkJoin(
    cables.map((cable) =>
      cableApi.listFibers(cable.cableId ?? '', boxId).pipe(
        map((fibers) => ({
          cableId: cable.cableId ?? '',
          name: cable.name ?? 'Cabo sem nome',
          fibers: boxId ? fibers : fibers.filter((fiber) => atCableEnd(fiber, cable.attachmentRole)),
        })),
      ),
    ),
  );
}

/** Pedaço de fibra que encosta na ponta do cabo onde está o elemento (início ou fim). */
function atCableEnd(fiber: CableFiberResponse, role: AttachedCableResponse['attachmentRole']): boolean {
  if (role === 'START') return !fiber.startBoxId;
  if (role === 'END') return !fiber.endBoxId;
  return true;
}

/** Texto da confirmação de excluir um cabo; com tubos, avisa que eles saem junto. */
export function cableDeleteMessage(name: string, tubes: number, fibers: number): string {
  if (tubes === 0 && fibers === 0) {
    return `Tem certeza que deseja excluir "${name}"? A ação não pode ser desfeita.`;
  }
  const tubeText = `${tubes} ${tubes === 1 ? 'tubo' : 'tubos'}`;
  const fiberText = `${fibers} ${fibers === 1 ? 'fibra' : 'fibras'}`;
  const article = tubes === 1 ? 'o' : 'os';
  return `Excluir o cabo "${name}" e ${article} ${tubeText} e ${fiberText} dele? A ação não pode ser desfeita.`;
}
