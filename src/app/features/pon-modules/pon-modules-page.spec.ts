import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { PonModuleResponse } from '../../core/api/api-types';
import { ConfirmDialogComponent } from '../../shared/ui/confirm-dialog';
import { PonModuleDialogComponent } from './pon-module-dialog';
import { PonModulesPage } from './pon-modules-page';
import { PonModulesStore } from './pon-modules-store';

const cPlus: PonModuleResponse = {
  id: 'm1', name: 'GPON C+', technology: 'GPON', budgetClass: 'C_PLUS', txPowerDbm: 3, onuSensitivityDbm: -30, portCount: 2,
};
const n1: PonModuleResponse = {
  id: 'm2', name: 'XGS-PON N1', technology: 'XGS_PON', budgetClass: 'N1', txPowerDbm: 2, onuSensitivityDbm: -28, portCount: 0,
};

function setup(closeWith: unknown = undefined) {
  const store = {
    modules: signal([cPlus, n1]),
    loading: signal(false),
    loadError: signal<string | null>(null),
    busyId: signal<string | null>(null),
    load: vi.fn(),
    remove: vi.fn(),
  };
  const dialog = { open: vi.fn(() => ({ afterClosed: () => of(closeWith) })) };
  TestBed.configureTestingModule({ imports: [PonModulesPage], providers: [provideRouter([])] });
  TestBed.overrideComponent(PonModulesPage, {
    set: { providers: [{ provide: PonModulesStore, useValue: store }, { provide: MatDialog, useValue: dialog }] },
  });
  const fixture = TestBed.createComponent(PonModulesPage);
  fixture.detectChanges();
  return { fixture, root: fixture.nativeElement as HTMLElement, store, dialog };
}

describe('PonModulesPage', { timeout: 20000 }, () => {
  it('lista os módulos com os valores e quantas portas usam', () => {
    const { root, store } = setup();
    expect(store.load).toHaveBeenCalled();
    const rows = [...root.querySelectorAll('[data-module-id]')];
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('GPON C+');
    expect(rows[0].textContent).toContain('GPON classe C+ · saída +3 dBm · ONU até -30 dBm');
    expect(rows[0].textContent).toContain('Usado em 2 portas');
    expect(rows[1].textContent).toContain('Nenhuma porta usa');
  });

  it('módulo em uso não pode ser excluído', () => {
    const { root } = setup();
    const remove = root.querySelectorAll<HTMLButtonElement>('[data-action="excluir"]');
    expect(remove[0].disabled).toBe(true);
    expect(remove[1].disabled).toBe(false);
  });

  it('excluir pede confirmação', () => {
    const { root, store, dialog } = setup(true);
    root.querySelectorAll<HTMLElement>('[data-action="excluir"]')[1].click();
    expect(dialog.open).toHaveBeenCalledWith(ConfirmDialogComponent, expect.anything());
    expect(store.remove).toHaveBeenCalledWith(n1);
  });

  it('cadastrar e editar abrem o formulário e recarregam ao gravar', () => {
    const { root, store, dialog } = setup({ id: 'novo' });
    root.querySelector<HTMLElement>('[data-action="cadastrar"]')!.click();
    expect(dialog.open).toHaveBeenCalledWith(PonModuleDialogComponent, expect.objectContaining({ data: {} }));
    root.querySelectorAll<HTMLElement>('[data-action="editar"]')[0].click();
    expect(dialog.open).toHaveBeenLastCalledWith(PonModuleDialogComponent, expect.objectContaining({ data: { module: cPlus } }));
    expect(store.load).toHaveBeenCalledTimes(3);
  });
});
