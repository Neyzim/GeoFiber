import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of, Subject, throwError } from 'rxjs';
import { parseApiError } from '../../core/api/api-error';
import { AuthSession } from '../../core/auth/auth-session';
import { NotificationService } from '../../core/services/notification';
import { DemoBannerComponent } from './demo-banner';

function setup(options: { demo?: boolean; expiresAt?: string | null; confirm?: boolean; startDemo?: () => unknown } = {}) {
  const { demo = true, confirm = true } = options;
  const expiresAt = options.expiresAt === undefined ? new Date(Date.now() + 22.5 * 3_600_000).toISOString() : options.expiresAt;
  const session = {
    isDemo: signal(demo),
    tenant: signal({ id: 't', name: 'Demonstração', kind: 'SANDBOX', role: 'ADMIN', expiresAt }),
    startDemo: vi.fn(options.startDemo ?? (() => of(undefined))),
  };
  const dialog = { open: vi.fn(() => ({ afterClosed: () => of(confirm) })) };
  // Como o serviço de verdade: apiError interpreta o erro e mostra a mensagem por error().
  const notifications = {
    error: vi.fn(),
    apiError: vi.fn((error: unknown) => {
      const parsed = parseApiError(error);
      notifications.error(parsed.message);
      return parsed;
    }),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: AuthSession, useValue: session },
      { provide: MatDialog, useValue: dialog },
      { provide: NotificationService, useValue: notifications },
    ],
  });
  const fixture = TestBed.createComponent(DemoBannerComponent);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const button = () => root.querySelector<HTMLButtonElement>('button[data-action="recomecar"]');
  return { fixture, root, session, dialog, notifications, button };
}

describe('DemoBannerComponent', { timeout: 20000 }, () => {
  it('não renderiza fora da demonstração', () => {
    const { root } = setup({ demo: false });
    expect(root.textContent?.trim()).toBe('');
  });

  it('mostra o tempo que falta', () => {
    const { root } = setup();
    expect(root.textContent).toContain('Demonstração · os dados somem em 23 h');
  });

  it('sem data mostra só "Demonstração"', () => {
    const { root } = setup({ expiresAt: null });
    expect(root.querySelector('.demo-banner__text')?.textContent?.trim()).toBe('Demonstração');
  });

  it('cancelar a confirmação não começa de novo', () => {
    const { button, session, dialog } = setup({ confirm: false });
    button()!.click();
    expect(dialog.open).toHaveBeenCalledTimes(1);
    expect(session.startDemo).not.toHaveBeenCalled();
  });

  it('confirmar começa de novo uma vez', () => {
    const { button, session, dialog } = setup();
    button()!.click();
    const config = (dialog.open.mock.calls[0] as unknown as [unknown, { data: Record<string, unknown> }])[1];
    expect(config.data).toMatchObject({
      title: 'Começar de novo?',
      message: 'Os dados desta demonstração serão perdidos.',
      confirmLabel: 'Começar de novo',
      danger: true,
    });
    expect(session.startDemo).toHaveBeenCalledTimes(1);
  });

  it('enquanto começa, o botão fica desligado', () => {
    const { button, fixture } = setup({ startDemo: () => new Subject<void>() });
    button()!.click();
    fixture.detectChanges();
    expect(button()!.disabled).toBe(true);
  });

  it('erro mostra a mensagem do servidor e o botão volta', () => {
    const detail = 'Muitas demonstrações abertas deste endereço. Espere uma hora e tente de novo.';
    // startDemo() já entrega o erro interpretado (ApiError), não o HttpErrorResponse.
    const parsed = parseApiError(new HttpErrorResponse({ status: 429, error: { detail } }));
    const { button, fixture, notifications } = setup({ startDemo: () => throwError(() => parsed) });
    button()!.click();
    fixture.detectChanges();
    expect(notifications.error).toHaveBeenCalledTimes(1);
    expect(notifications.error).toHaveBeenCalledWith(detail);
    expect(button()!.disabled).toBe(false);
  });
});
