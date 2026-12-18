import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuditDetail, AuditItem } from '../../core/api/audit-types';
import { HistoryDetail } from './history-detail';

const AT = '2026-12-06T10:30:00';

const deleted: AuditDetail = {
  id: 'e1',
  at: AT,
  user: { id: 'u1', name: 'Maria Silva' },
  items: [
    { kind: 'CABLE', id: 'c1', label: 'CABO-07', action: 'DELETE', before: { name: 'CABO-07', fiberCapacity: 12 }, after: undefined },
    { kind: 'TUBE', id: 't1', parentId: 'c1', label: 'Tubo 1', action: 'DELETE', before: { color: 'GREEN' } },
    { kind: 'FIBER', id: 'f1', parentId: 't1', label: 'Fibra 1', action: 'DELETE', before: { color: 'BLUE' } },
  ],
};

function setup(detail: AuditDetail) {
  TestBed.configureTestingModule({ imports: [HistoryDetail] });
  const fixture = TestBed.createComponent(HistoryDetail);
  fixture.componentRef.setInput('detail', detail);
  const closed = vi.fn();
  const showOnMap = vi.fn();
  fixture.componentInstance.closed.subscribe(closed);
  fixture.componentInstance.showOnMap.subscribe(showOnMap);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  return { fixture, closed, showOnMap };
}

type F = ComponentFixture<HistoryDetail>;
const root = (f: F) => f.nativeElement as HTMLElement;
const text = (f: F) => (root(f).textContent ?? '').replace(/\s+/g, ' ');
const q = (f: F, s: string) => root(f).querySelector<HTMLElement>(s)!;

describe('HistoryDetail', () => {
  it('cabeçalho com data, hora e pessoa', () => {
    const { fixture } = setup(deleted);
    expect(q(fixture, 'aside').getAttribute('aria-label')).toBe('Detalhe da alteração');
    expect(text(fixture)).toContain('06/12/2026 10:30');
    expect(text(fixture)).toContain('Maria Silva');
  });

  it('raiz mostra a ação e o tipo; filhos aparecem aninhados com cor', () => {
    const { fixture } = setup(deleted);
    expect(q(fixture, '[data-item="c1"]').textContent).toContain('Excluído');
    expect(q(fixture, '[data-item="c1"]').textContent).toContain('cabo');
    expect(text(fixture)).toContain('CABO-07');
    expect(q(fixture, '[data-item="c1"] [data-item="t1"] [data-item="f1"]')).toBeTruthy();
    expect(q(fixture, '[data-item="t1"] [data-color]')).toBeTruthy();
    expect(q(fixture, '[data-item="f1"] [data-color]')).toBeTruthy();
    expect(q(fixture, '[data-item="c1"]').querySelector(':scope > .detail__head [data-color]')).toBeNull();
  });

  it('exclusão lista os campos só para leitura', () => {
    const { fixture } = setup(deleted);
    expect(q(fixture, '[data-item="c1"] [data-field="name"]').textContent).toContain('CABO-07');
    expect(q(fixture, '[data-item="c1"] [data-field="fiberCapacity"]').textContent).toContain('12');
  });

  it('alteração mostra antes e depois', () => {
    const { fixture } = setup({
      id: 'e2',
      at: AT,
      items: [
        {
          kind: 'BOX', id: 'b1', label: 'CTO-1', action: 'UPDATE',
          before: { usageStatus: 'PLANNED' }, after: { usageStatus: 'INSTALLED' },
        },
      ],
    });
    const row = q(fixture, '[data-field="usageStatus"]').textContent!.replace(/\s+/g, ' ');
    expect(row).toContain('Situação');
    expect(row).toContain('Planejado');
    expect(row).toContain('Instalado');
    expect(row).toContain('→');
    expect(text(fixture)).toContain('Alterado');
  });

  it('criação sem dados depois mostra só o nome', () => {
    const { fixture } = setup({
      id: 'e3',
      at: AT,
      items: [{ kind: 'CABLE', id: 'c9', label: 'CABO-09', action: 'CREATE', after: undefined }],
    });
    expect(text(fixture)).toContain('Criado');
    expect(text(fixture)).toContain('CABO-09');
    expect(root(fixture).querySelector('[data-field]')).toBeNull();
  });

  it('Ver no mapa só aparece com geometria e emite o id da entrada', () => {
    const { fixture, showOnMap } = setup(deleted);
    expect(root(fixture).querySelector('[data-action="ver-no-mapa"]')).toBeNull();
    TestBed.resetTestingModule();
    const withMap = setup({
      id: 'e4',
      at: AT,
      items: [{ kind: 'BOX', id: 'b1', label: 'CTO-1', action: 'CREATE', geometry: { type: 'Point', coordinates: [1, 2] } }],
    });
    q(withMap.fixture, '[data-action="ver-no-mapa"]').click();
    expect(withMap.showOnMap).toHaveBeenCalledWith('e4');
    expect(showOnMap).not.toHaveBeenCalled();
  });

  it('Ver no mapa não aparece com geometria que o mapa não desenha', () => {
    const { fixture } = setup({
      id: 'e5',
      at: AT,
      items: [{ kind: 'CABLE', id: 'c1', label: 'C', action: 'CREATE', geometry: { type: 'LineString', coordinates: [[1, 2]] } }],
    });
    expect(root(fixture).querySelector('[data-action="ver-no-mapa"]')).toBeNull();
  });

  it('alteração sem campos e sem mudança de posição mostra que mudou as ligações', () => {
    const { fixture } = setup({
      id: 'e6',
      at: AT,
      items: [{ kind: 'BOX', id: 'b1', label: 'CTO-1', action: 'UPDATE', before: { name: 'A' }, after: { name: 'A' } }],
    });
    expect(text(fixture)).toContain('Mudou as ligações.');
    expect(text(fixture)).not.toContain('Mudou de lugar no mapa.');
  });

  it('item movido diz que mudou de lugar no mapa, junto dos campos alterados', () => {
    const { fixture } = setup({
      id: 'e7',
      at: AT,
      items: [
        {
          kind: 'BOX',
          id: 'b1',
          label: 'CTO-1',
          action: 'UPDATE',
          before: { name: 'A' },
          after: { name: 'B' },
          geometry: { type: 'Point', coordinates: [1, 2] },
          geometryBefore: { type: 'Point', coordinates: [3, 4] },
        },
      ],
    });
    expect(text(fixture)).toContain('Mudou de lugar no mapa.');
    expect(text(fixture)).not.toContain('Mudou as ligações.');
    expect(root(fixture).querySelectorAll('[data-field]').length).toBe(1);
  });

  it('fechar emite closed', () => {
    const { fixture, closed } = setup(deleted);
    q(fixture, '[data-action="fechar"]').click();
    expect(closed).toHaveBeenCalled();
  });

  it('muitos filhos ficam escondidos até pedir', () => {
    const fibers: AuditItem[] = Array.from({ length: 20 }, (_, n) => ({
      kind: 'FIBER', id: `f${n}`, parentId: 't1', label: `Fibra ${n + 1}`, action: 'DELETE', before: { color: 'BLUE' },
    }));
    const { fixture } = setup({
      id: 'e5',
      at: AT,
      items: [
        { kind: 'CABLE', id: 'c1', label: 'CABO-07', action: 'DELETE', before: { name: 'CABO-07' } },
        { kind: 'TUBE', id: 't1', parentId: 'c1', label: 'Tubo 1', action: 'DELETE', before: { color: 'GREEN' } },
        ...fibers,
      ],
    });
    expect(root(fixture).querySelectorAll('[data-item^="f"]').length).toBe(0);
    const toggle = q(fixture, '[data-item="t1"] [data-action="alternar-filhos"]');
    expect(toggle.textContent).toContain('Mostrar 20 itens de dentro');
    toggle.click();
    fixture.detectChanges();
    expect(root(fixture).querySelectorAll('[data-item^="f"]').length).toBe(20);
    expect(q(fixture, '[data-item="t1"] [data-action="alternar-filhos"]').textContent).toContain('Esconder');
    q(fixture, '[data-item="t1"] [data-action="alternar-filhos"]').click();
    fixture.detectChanges();
    expect(root(fixture).querySelectorAll('[data-item^="f"]').length).toBe(0);
  });

  it('filho com a mesma ação do pai não repete a palavra', () => {
    const { fixture } = setup(deleted);
    expect(q(fixture, '[data-item="t1"] > .detail__head').textContent).not.toContain('Excluído');
    expect(q(fixture, '[data-item="t1"] > .detail__head').textContent).toContain('tubo');
  });

  it('Escape fecha e o foco vai ao botão fechar', async () => {
    const { fixture, closed } = setup(deleted);
    await fixture.whenStable();
    expect(document.activeElement).toBe(q(fixture, '[data-action="fechar"]'));
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closed).toHaveBeenCalled();
  });
});
