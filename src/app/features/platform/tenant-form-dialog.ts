import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { Observable } from 'rxjs';
import { TenantAdminResponse } from '../../core/api/api-types';
import { PlatformApi } from '../../core/api/resources/platform-api';
import { NotificationService } from '../../core/services/notification';
import { MIN_PASSWORD } from '../../shared/users/user-form-dialog';

/** Sem `tenant`: novo provedor com o primeiro administrador. Com `tenant`: renomear. */
export interface TenantFormDialogData {
  tenant?: TenantAdminResponse;
}

/** Cria ou renomeia um provedor. Salva sozinho e fecha com o provedor salvo. */
@Component({
  selector: 'app-tenant-form-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  templateUrl: './tenant-form-dialog.html',
  styleUrl: '../../shared/users/user-form-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TenantFormDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<TenantFormDialogComponent, TenantAdminResponse>);
  private readonly api = inject(PlatformApi);
  private readonly notifications = inject(NotificationService);
  protected readonly tenant = inject<TenantFormDialogData>(MAT_DIALOG_DATA, { optional: true })?.tenant ?? null;
  protected readonly minPassword = MIN_PASSWORD;

  readonly form = new FormGroup({
    name: new FormControl(this.tenant?.name ?? '', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(160)],
    }),
    adminName: new FormControl('', { nonNullable: true, validators: this.tenant ? [] : [Validators.required] }),
    adminEmail: new FormControl('', {
      nonNullable: true,
      validators: this.tenant ? [] : [Validators.required, Validators.email],
    }),
    adminPassword: new FormControl('', {
      nonNullable: true,
      validators: this.tenant ? [] : [Validators.required, Validators.minLength(MIN_PASSWORD)],
    }),
  });
  protected readonly saving = signal(false);

  protected cancel(): void {
    this.dialogRef.close();
  }

  submit(): void {
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const name = value.name.trim();
    const request: Observable<TenantAdminResponse> = this.tenant?.id
      ? this.api.update(this.tenant.id, { name })
      : this.api.create({
          name,
          admin: { name: value.adminName.trim(), email: value.adminEmail.trim(), password: value.adminPassword },
        });
    this.saving.set(true);
    // Enquanto salva, ESC e clique fora não fecham.
    this.dialogRef.disableClose = true;
    request.subscribe({
      next: (saved) => {
        this.saving.set(false);
        this.notifications.success(this.tenant ? 'Provedor renomeado.' : `Provedor ${name} criado.`);
        this.dialogRef.close(saved);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.dialogRef.disableClose = false;
        this.notifications.apiError(error);
      },
    });
  }
}
