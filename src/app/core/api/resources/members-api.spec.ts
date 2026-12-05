import { TestBed } from '@angular/core/testing';
import { MembersApi, PasswordResetApi } from './members-api';
import { UserApi } from './user-api';

describe('MembersApi', () => {
  it('por padrão é a equipe do provedor atual (/users)', () => {
    const users = { list: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: UserApi, useValue: users }] });
    expect(TestBed.inject(MembersApi)).toBe(users);
  });

  it('a troca de senha, por padrão, também vai para /users', () => {
    const users = { resetPassword: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: UserApi, useValue: users }] });
    expect(TestBed.inject(PasswordResetApi)).toBe(users);
  });
});
