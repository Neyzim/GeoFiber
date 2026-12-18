import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Observable, map, startWith, tap } from 'rxjs';
import {
  CableRequest,
  CableResponse,
  CableRole,
  CoordinateDto,
  InfrastructureStatus,
  LooseTubeRequest,
} from '../../core/api/api-types';
import { toCoordinates } from '../../core/api/coordinates';
import { GeoPoint } from '../../core/models/geo.model';
import {
  FIBER_OPTIONS,
  NetworkModel,
  networkModelSummary,
} from '../../core/models/network-model.model';
import { ElementRef, NetworkMapRepository } from '../../core/network/network-map-repository';
import {
  FIBERS_PER_TUBE_OPTIONS,
  planStructure,
  structurePreview,
} from '../../core/network/optical-catalog';
import { CABLE_ROLES, INFRA_STATUSES, roleDefinition } from '../../core/network/network-catalog';
import { NetworkModelStoreService } from '../../core/services/network-model-store';
import { NotificationService } from '../../core/services/notification';
import { optionalText, showSaveError } from '../network/form-support';

export interface CableEndSuggestion {
  ref: ElementRef;
  name: string;
}

export type CableFormData =
  | {
      mode: 'create';
      points: readonly GeoPoint[];
      role: CableRole;
      /** Caixas e OLTs clicadas no traçado, em ordem e sem repetir (ver `draftStops`). */
      stops: readonly CableEndSuggestion[];
    }
  | { mode: 'edit'; cable: CableResponse };

/** Encaixes do traçado viram paradas: em ordem, cada caixa/OLT uma vez só (RN-09 do backend). */
export function draftStops(
  snaps: readonly (CableEndSuggestion | null)[],
): CableEndSuggestion[] {
  const stops: CableEndSuggestion[] = [];
  for (const snap of snaps) {
    if (snap && !stops.some((s) => s.ref.kind === snap.ref.kind && s.ref.id === snap.ref.id)) {
      stops.push(snap);
    }
  }
  return stops;
}

/**
 * Cadastro/edição de um cabo. Na criação, as caixas clicadas no traçado viram a lista do cabo
 * (início, passagens e fim, cada uma desmarcável) e os tubos e fibras já são montados (RI-58 e);
 * na edição, lista e tubos não são tocados.
 */
@Component({
  selector: 'app-cable-form-dialog',
  imports: [
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
  ],
  templateUrl: './cable-form-dialog.html',
  styleUrl: '../network/network-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CableFormDialogComponent {
  protected readonly data = inject<CableFormData>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<CableFormDialogComponent, CableResponse>);
  private readonly repository = inject(NetworkMapRepository);
  private readonly notifications = inject(NotificationService);
  private readonly models = inject(NetworkModelStoreService);

  protected readonly roles = CABLE_ROLES;
  protected readonly statuses = INFRA_STATUSES;
  protected readonly fiberOptions = FIBER_OPTIONS;
  protected readonly perTubeOptions = FIBERS_PER_TUBE_OPTIONS;
  protected readonly shortcuts = this.models.byKind('cabo');
  protected readonly isEdit = this.data.mode === 'edit';
  protected readonly stops: readonly CableEndSuggestion[] =
    this.data.mode === 'create' ? this.data.stops : [];
  protected readonly saving = signal(false);
  protected readonly extraErrors = signal<readonly string[]>([]);

  private readonly initial: CableResponse | null =
    this.data.mode === 'edit' ? this.data.cable : null;

  private readonly fb = inject(FormBuilder).nonNullable;

  readonly form = this.fb.group({
    name: [this.initial?.name ?? '', [Validators.required, Validators.maxLength(120)]],
    role: [
      (this.data.mode === 'create' ? this.data.role : (this.initial?.role ?? 'DISTRIBUTION')) as CableRole,
      [Validators.required],
    ],
    usageStatus: [(this.initial?.usageStatus ?? 'PLANNED') as InfrastructureStatus],
    modelId: [''],
    manufacturer: [this.initial?.manufacturer ?? ''],
    model: [this.initial?.model ?? ''],
    fiberCapacity: [this.initial?.fiberCapacity ?? 12, [Validators.required, Validators.min(1)]],
    description: [this.initial?.description ?? ''],
    useStops: this.fb.array(this.stops.map(() => true)),
    buildStructure: [true],
    perTube: [12],
  });

  private readonly value = toSignal(
    this.form.valueChanges.pipe(
      startWith(null),
      map(() => this.form.getRawValue()),
    ),
    { requireSync: true },
  );

  /** Paradas marcadas, na ordem do traçado. */
  private readonly checkedStops = computed(() => {
    const flags = this.value().useStops;
    return this.stops.filter((_, index) => flags[index]);
  });

  /** "Começa em A → passa por B → termina em C"; vazio com menos de duas marcadas. */
  readonly route = computed(() => {
    const stops = this.checkedStops();
    if (stops.length < 2) {
      return '';
    }
    const middle = stops.slice(1, -1).map((stop) => `passa por ${stop.name}`);
    return [`Começa em ${stops[0].name}`, ...middle, `termina em ${stops[stops.length - 1].name}`].join(
      ' → ',
    );
  });

  protected readonly structureText = computed(() => {
    const value = this.value();
    return structurePreview(value.fiberCapacity, value.perTube);
  });

  private readonly role = toSignal(this.form.controls.role.valueChanges, {
    initialValue: this.form.controls.role.value,
  });
  protected readonly roleColor = computed(() => roleDefinition(this.role()).color);
  protected readonly roleCode = computed(() => roleDefinition(this.role()).code);

  protected summary(model: NetworkModel): string {
    return networkModelSummary(model);
  }

  /** Atalho escolhido: preenche função, fibras, fabricante e modelo. */
  protected applyShortcut(id: string): void {
    const model = this.models.findById(id);
    if (!model) {
      return;
    }
    const current = this.form.getRawValue();
    this.form.patchValue({
      role: model.role ?? current.role,
      fiberCapacity: model.fiberCapacity ?? current.fiberCapacity,
      manufacturer: model.manufacturer ?? current.manufacturer,
      model: model.model ?? current.model,
    });
  }

  protected cancel(): void {
    this.dialogRef.close();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const coordinates: CoordinateDto[] =
      this.data.mode === 'create'
        ? toCoordinates(this.data.points)
        : (this.initial?.coordinates ?? []);
    const body: CableRequest = {
      name: value.name.trim(),
      role: value.role,
      usageStatus: value.usageStatus,
      manufacturer: optionalText(value.manufacturer),
      model: optionalText(value.model),
      fiberCapacity: value.fiberCapacity,
      description: optionalText(value.description),
      coordinates,
    };

    this.saving.set(true);
    // Enquanto salva, ESC e clique fora não fecham: senão o pedido termina sem a tela saber.
    this.dialogRef.disableClose = true;
    this.extraErrors.set([]);
    const tubes = value.buildStructure ? planStructure(value.fiberCapacity, value.perTube) : [];
    this.save(body, tubes).subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.dialogRef.close(saved);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.dialogRef.disableClose = false;
        this.extraErrors.set(showSaveError(this.form, error, this.notifications));
      },
    });
  }

  private save(body: CableRequest, tubes: LooseTubeRequest[]): Observable<CableResponse> {
    if (this.initial?.id !== undefined) {
      return this.repository.updateCable(this.initial.id, body);
    }
    const stops: ElementRef[] = this.checkedStops().map((stop) => stop.ref);
    return this.repository.createCable(body, { stops, tubes }).pipe(
      tap((result) => {
        const message = leftOutMessage(result.attachmentsSaved === false, result.structureSaved === false);
        if (message) {
          this.notifications.warning(message);
        } else if (stops.length < 2) {
          this.notifications.info(
            'Cabo salvo. Para ligá-lo às caixas, marque início e fim na ficha do cabo.',
          );
        }
      }),
      map((result) => result.cable),
    );
  }
}

/** Aviso do que não foi gravado depois de o cabo ser criado; vazio quando tudo deu certo. */
function leftOutMessage(listFailed: boolean, tubesFailed: boolean): string {
  if (listFailed && tubesFailed) {
    return 'Cabo salvo, mas a lista de caixas e os tubos e fibras não foram gravados. Ajuste na ficha do cabo.';
  }
  if (listFailed) {
    return 'Cabo salvo, mas a lista de caixas não foi gravada. Ajuste na ficha do cabo.';
  }
  if (tubesFailed) {
    return 'Cabo salvo, mas os tubos e fibras não foram montados. Monte na ficha do cabo.';
  }
  return '';
}
