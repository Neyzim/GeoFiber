import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';
import { AuthSession } from '../../core/auth/auth-session';
import { NotificationService } from '../../core/services/notification';
import { ChangePasswordDialogComponent } from './change-password-dialog';

function setup(answer: () => ReturnType<AuthSession['changePassword']> = () => of(undefined)) {
  const close = vi.fn();
  const session = { changePassword: vi.fn(answer) };
  const notifications = { success: vi.fn(), apiError: vi.fn() };
  TestBed.configureTestingModule({
    imports: [ChangePasswordDialogComponent],
    providers: [
      { provide: MatDialogRef, useValue: { close, disableClose: false } },
      { provide: AuthSession, useValue: session },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  const fixture = TestBed.createComponent(ChangePasswordDialogComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance, close, session, notifications };
}

describe('ChangePasswordDialogComponent', { timeout: 20000 }, () => {
  it('troca com a atual e a nova repetida igual, avisa e fecha', () => {
    const { component, session, notifications, close } = setup();
    component.form.setValue({ current: 'antiga-123', next: 'nova-12345', repeat: 'nova-12345' });
    component.submit();
    expect(session.changePassword).toHaveBeenCalledWith('antiga-123', 'nova-12345');
    expect(notifications.success).toHaveBeenCalledWith('Senha trocada. Nos outros aparelhos será preciso entrar de novo.');
    expect(close).toHaveBeenCalledWith(true);
  });

  it('nova curta ou repetida diferente não envia', () => {
    const { component, session, fixture } = setup();
    component.form.setValue({ current: 'antiga-123', next: 'curta', repeat: 'curta' });
    component.submit();
    component.form.setValue({ current: 'antiga-123', next: 'nova-12345', repeat: 'outra-12345' });
    component.submit();
    fixture.detectChanges();
    expect(session.changePassword).not.toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('As duas senhas novas não são iguais.');
  });

  it('senha atual errada aparece no campo e o diálogo fica aberto', () => {
    const { component, fixture, close } = setup(() => throwError(() => ({ message: 'A senha atual não confere.' })));
    component.form.setValue({ current: 'errada-123', next: 'nova-12345', repeat: 'nova-12345' });
    component.submit();
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('A senha atual não confere.');
    expect(close).not.toHaveBeenCalled();
  });
});
