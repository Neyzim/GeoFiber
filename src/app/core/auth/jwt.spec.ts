import { fakeJwt } from '../../../testing/auth-fixtures';
import { readTokenClaims } from './jwt';
import { roleText } from './roles';

describe('readTokenClaims', () => {
  it('lê o id e o papel do payload', () => {
    expect(readTokenClaims(fakeJwt({ sub: 'u1', role: 'ADMIN' }))).toMatchObject({ userId: 'u1', role: 'ADMIN' });
  });

  it('lê o provedor (tid) e o dono da plataforma (pa)', () => {
    expect(readTokenClaims(fakeJwt({ sub: 'u1', role: 'ADMIN', tid: 't1', pa: true }))).toEqual({
      userId: 'u1',
      role: 'ADMIN',
      tenantId: 't1',
      platformAdmin: true,
    });
  });

  it('sem tid ou com pa diferente de true: sem provedor e não é dono da plataforma', () => {
    expect(readTokenClaims(fakeJwt({ sub: 'u1', pa: 'true', tid: 7 }))).toEqual({
      userId: 'u1',
      role: null,
      tenantId: null,
      platformAdmin: false,
    });
  });

  it('lê payload com acentos e caracteres que viram - e _ em base64url', () => {
    expect(readTokenClaims(fakeJwt({ sub: 'ção?>>', role: 'MEMBER' }))).toMatchObject({
      userId: 'ção?>>',
      role: 'MEMBER',
    });
  });

  it('aceita o papel de visualizador e ignora papel desconhecido', () => {
    expect(readTokenClaims(fakeJwt({ sub: 'u1', role: 'VIEWER' })).role).toBe('VIEWER');
    expect(readTokenClaims(fakeJwt({ sub: 'u1', role: 'OWNER' })).role).toBeNull();
  });

  it('nunca lança com token malformado', () => {
    const empty = { userId: null, role: null, tenantId: null, platformAdmin: false };
    expect(readTokenClaims('abc')).toEqual(empty);
    expect(readTokenClaims('a.@@@.c')).toEqual(empty);
  });

  it('ignora papel desconhecido', () => {
    expect(readTokenClaims(fakeJwt({ sub: 'u1', role: 'ROOT' }))).toMatchObject({ userId: 'u1', role: null });
  });
});

describe('roleText', () => {
  it('traduz os papéis', () => {
    expect(roleText('ADMIN')).toBe('Administrador');
    expect(roleText('MEMBER')).toBe('Técnico');
    expect(roleText(null)).toBe('');
  });
});
