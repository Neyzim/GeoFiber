import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ApiError } from '../../core/api/api-error';
import { AuthSession } from '../../core/auth/auth-session';
import { NotificationService } from '../../core/services/notification';
import { MIN_PASSWORD } from '../users/user-form-dialog';

const WRONG_CURRENT = 'A senha atual não confere.';

/** A repetição precisa ser igual à senha nova. */
function sameAsNext(control: AbstractControl): ValidationErrors | null {
  const next = control.parent?.get('next')?.value as string | undefined;
  return next !== undefined && control.value !== next ? { different: true } : null;
}

/**
 * Trocar a própria senha (RI-61), aberto pelo menu da conta. Qualquer papel. Segue na mesma tela com a
 * sessão nova; nos outros aparelhos a pessoa entra de novo. Fecha com `true` ao trocar.
 */
@Component({
  selector: 'app-change-password-dialog',
  imports: [MatButtonModule, MatDialogModule, MatFormFieldModule, MatIconModule, MatInputModule, ReactiveFormsModule],
  templateUrl: './change-password-dialog.html',
  styleUrl: '../users/password-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChangePasswordDialogComponent {
  private readonly dialogRef = inject(MatDialogRef<ChangePasswordDialogComponent, boolean>);
  private readonly session = inject(AuthSession);
  private readonly notifications = inject(NotificationService);

  protected readonly minPassword = MIN_PASSWORD;
  readonly form = new FormGroup({
    current: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    next: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(MIN_PASSWORD)] }),
    repeat: new FormControl('', { nonNullable: true, validators: [Validators.required, sameAsNext] }),
  });
  protected readonly saving = signal(false);
  protected readonly showPassword = signal(false);

  protected cancel(): void {
    this.dialogRef.close();
  }

  submit(): void {
    this.form.controls.repeat.updateValueAndValidity();
    if (this.form.invalid || this.saving()) {
      this.form.markAllAsTouched();
      return;
    }
    const { current, next } = this.form.getRawValue();
    this.saving.set(true);
    this.dialogRef.disableClose = true;
    this.session.changePassword(current, next).subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success('Senha trocada. Nos outros aparelhos será preciso entrar de novo.');
        this.dialogRef.close(true);
      },
      error: (error: ApiError) => {
        this.saving.set(false);
        this.dialogRef.disableClose = false;
        const field = error.message === WRONG_CURRENT ? 'current' : error.status === 400 ? 'next' : null;
        if (!field) {
          this.notifications.error(error.message);
          return;
        }
        const control = this.form.controls[field];
        control.setErrors({ ...control.errors, api: error.message });
        control.markAsTouched();
      },
    });
  }
}
