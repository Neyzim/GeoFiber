import { parseApiError } from '../../core/api/api-error';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { Subject, of } from 'rxjs';
import { NetworkMapRepository } from '../../core/network/network-map-repository';
import { NotificationService } from '../../core/services/notification';
import { planStructure } from '../../core/network/optical-catalog';
import { CableFormData, CableFormDialogComponent, draftStops } from './cable-form-dialog';

function setup(data: CableFormData) {
  const close = vi.fn();
  const dialogRef = { close, disableClose: false };
  const repository = {
    createCable: vi.fn(() =>
      of({
        cable: { id: 'c1' },
        attachmentsSaved: true as boolean | null,
        structureSaved: true as boolean | null,
      }),
    ),
    updateCable: vi.fn(() => of({ id: 'c1' })),
  };
  const notifications = {
    apiError: vi.fn((error: unknown) => parseApiError(error)),
    warning: vi.fn(),
    info: vi.fn(),
    success: vi.fn(),
  };
  TestBed.configureTestingModule({
    imports: [CableFormDialogComponent],
    providers: [
      { provide: MAT_DIALOG_DATA, useValue: data },
      { provide: MatDialogRef, useValue: dialogRef },
      { provide: NetworkMapRepository, useValue: repository },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  const component = TestBed.createComponent(CableFormDialogComponent).componentInstance;
  return { component, close, dialogRef, repository, notifications };
}

const create: CableFormData = {
  mode: 'create',
  points: [
    { lat: 1, lng: 2 },
    { lat: 3, lng: 4 },
  ],
  role: 'FEEDER',
  stops: [
    { ref: { kind: 'olt', id: 'o1' }, name: 'OLT-CENTRO' },
    { ref: { kind: 'box', id: 'b1' }, name: 'CEO-01' },
    { ref: { kind: 'box', id: 'b2' }, name: 'CTO-05' },
  ],
};
const O1 = { kind: 'olt', id: 'o1' };
const B1 = { kind: 'box', id: 'b1' };
const B2 = { kind: 'box', id: 'b2' };

describe('draftStops', () => {
  it('keeps each element once, in the order it was clicked', () => {
    const a = { ref: { kind: 'box' as const, id: 'a' }, name: 'A' };
    const b = { ref: { kind: 'olt' as const, id: 'b' }, name: 'B' };
    const c = { ref: { kind: 'box' as const, id: 'c' }, name: 'C' };
    expect(draftStops([a, null, b, a, c])).toEqual([a, b, c]);
    expect(draftStops([null, null])).toEqual([]);
  });
});

describe('CableFormDialogComponent', () => {
  it('creates the cable with every stop and its tubes', () => {
    const { component, repository, close } = setup(create);
    component.form.patchValue({ name: 'AL-01', fiberCapacity: 24, perTube: 12 });
    component.submit();
    expect(repository.createCable).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'AL-01',
        role: 'FEEDER',
        fiberCapacity: 24,
        coordinates: [
          { longitude: 2, latitude: 1 },
          { longitude: 4, latitude: 3 },
        ],
      }),
      { stops: [O1, B1, B2], tubes: planStructure(24, 12) },
    );
    expect(close).toHaveBeenCalledWith({ id: 'c1' });
  });

  it('leaves out an unchecked stop and shows the route', () => {
    const { component, repository } = setup(create);
    expect(component.route()).toBe('Começa em OLT-CENTRO → passa por CEO-01 → termina em CTO-05');
    component.form.controls.useStops.at(2).setValue(false);
    expect(component.route()).toBe('Começa em OLT-CENTRO → termina em CEO-01');
    component.form.patchValue({ name: 'AL-01' });
    component.submit();
    expect((repository.createCable.mock.calls[0] as unknown[])[1]).toEqual(
      expect.objectContaining({ stops: [O1, B1] }),
    );
  });

  it('sends no tubes when building them now is unchecked', () => {
    const { component, repository } = setup(create);
    component.form.patchValue({ name: 'AL-01', buildStructure: false });
    component.submit();
    expect((repository.createCable.mock.calls[0] as unknown[])[1]).toEqual({
      stops: [O1, B1, B2],
      tubes: [],
    });
  });

  it('tells the user when fewer than two stops are checked', () => {
    const { component, notifications } = setup(create);
    component.form.controls.useStops.at(1).setValue(false);
    component.form.controls.useStops.at(2).setValue(false);
    expect(component.route()).toBe('');
    component.form.patchValue({ name: 'AL-01' });
    component.submit();
    expect(notifications.info).toHaveBeenCalledWith(
      'Cabo salvo. Para ligá-lo às caixas, marque início e fim na ficha do cabo.',
    );
  });

  it.each([
    [false, true, 'Cabo salvo, mas a lista de caixas não foi gravada. Ajuste na ficha do cabo.'],
    [true, false, 'Cabo salvo, mas os tubos e fibras não foram montados. Monte na ficha do cabo.'],
    [
      false,
      false,
      'Cabo salvo, mas a lista de caixas e os tubos e fibras não foram gravados. Ajuste na ficha do cabo.',
    ],
  ])('warns what was left out (lista %s, tubos %s)', (attachmentsSaved, structureSaved, text) => {
    const { component, repository, notifications } = setup(create);
    repository.createCable.mockReturnValue(
      of({ cable: { id: 'c1' }, attachmentsSaved, structureSaved }),
    );
    component.form.patchValue({ name: 'AL-01' });
    component.submit();
    expect(notifications.warning).toHaveBeenCalledWith(text);
  });

  it('updates an existing cable without touching its ends', () => {
    const { component, repository } = setup({
      mode: 'edit',
      cable: {
        id: 'c1',
        name: 'AL-01',
        role: 'FEEDER',
        usageStatus: 'ACTIVE',
        fiberCapacity: 12,
        coordinates: [
          { longitude: 2, latitude: 1 },
          { longitude: 4, latitude: 3 },
        ],
      },
    });
    component.form.patchValue({ name: 'AL-02' });
    component.submit();
    expect(repository.createCable).not.toHaveBeenCalled();
    expect(repository.updateCable).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({ name: 'AL-02', coordinates: expect.any(Array) }),
    );
    const body = (repository.updateCable.mock.calls[0] as unknown[])[1] as Record<string, unknown>;
    expect('attachments' in body).toBe(false);
  });
});

describe('CableFormDialogComponent while saving', () => {
  it('cannot be dismissed until the server answers', () => {
    const { component, repository, dialogRef, close } = setup(create);
    const pending = new Subject<{
      cable: { id: string };
      attachmentsSaved: boolean | null;
      structureSaved: boolean | null;
    }>();
    repository.createCable.mockReturnValue(pending);
    component.form.patchValue({ name: 'AL-01', fiberCapacity: 12 });
    component.submit();
    expect(dialogRef.disableClose).toBe(true);
    pending.next({ cable: { id: 'c1' }, attachmentsSaved: true, structureSaved: true });
    pending.complete();
    expect(close).toHaveBeenCalledWith({ id: 'c1' });
  });

  it('can be dismissed again after an error', () => {
    const { component, repository, dialogRef } = setup(create);
    const pending = new Subject<{
      cable: { id: string };
      attachmentsSaved: boolean | null;
      structureSaved: boolean | null;
    }>();
    repository.createCable.mockReturnValue(pending);
    component.form.patchValue({ name: 'AL-01', fiberCapacity: 12 });
    component.submit();
    pending.error(new Error('boom'));
    expect(dialogRef.disableClose).toBe(false);
  });
});

describe('CableFormDialogComponent screen', () => {
  function render(data: CableFormData): HTMLElement {
    setup(data);
    const fixture = TestBed.createComponent(CableFormDialogComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('lists the stops with the route and offers to build the tubes', () => {
    const element = render(create);
    const stops = element.querySelector('[data-cable-stops]');
    expect(stops?.querySelectorAll('mat-checkbox').length).toBe(3);
    expect(stops?.textContent).toContain('Começa em OLT-CENTRO → passa por CEO-01 → termina em CTO-05');
    const structure = element.querySelector('[data-cable-structure]');
    expect(structure?.textContent).toContain('Montar tubos e fibras agora');
    expect(structure?.textContent).toContain('1 tubo de 12 fibras = 12 fibras');
  });

  it('shows neither stops nor tubes when editing', () => {
    const element = render({
      mode: 'edit',
      cable: { id: 'c1', name: 'AL-01', role: 'FEEDER', fiberCapacity: 12, coordinates: [] },
    });
    expect(element.querySelector('[data-cable-stops]')).toBeNull();
    expect(element.querySelector('[data-cable-structure]')).toBeNull();
  });
});
