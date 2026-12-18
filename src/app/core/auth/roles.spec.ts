import { canEditNetwork, roleText } from './roles';

describe('papéis', () => {
  it('Administrador e Técnico editam a rede; Visualizador e sem papel, não', () => {
    expect(canEditNetwork('ADMIN')).toBe(true);
    expect(canEditNetwork('MEMBER')).toBe(true);
    expect(canEditNetwork('VIEWER')).toBe(false);
    expect(canEditNetwork(null)).toBe(false);
  });

  it('mostra o Visualizador em português', () => {
    expect(roleText('VIEWER')).toBe('Visualizador');
  });
});
