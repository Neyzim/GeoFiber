import { AuditAction, AuditDetail, AuditEntry, AuditKind } from '../api/audit-types';
import {
  dayLabel,
  entrySentence,
  groupByDay,
  historyBannerText,
  historyOpenOutcome,
  historyFocusPoints,
  historyShapes,
  kindNoun,
  periodBounds,
  personName,
  timeLabel,
} from './audit-view';

function entry(
  kind: AuditKind,
  action: AuditAction,
  label: string | undefined | null,
  itemCount = 1,
  at = '2026-12-06T12:00:00Z',
): AuditEntry {
  return { id: 'e', at, itemCount, main: { kind, action, label: label ?? undefined } };
}

describe('audit-view', () => {
  describe('entrySentence', () => {
    const cases: [AuditKind, AuditAction, string, number, string][] = [
      ['CABLE', 'DELETE', 'CABO-07', 1, 'excluiu o cabo CABO-07'],
      ['BOX', 'UPDATE', 'CTO-12', 1, 'alterou a caixa CTO-12'],
      ['OLT', 'CREATE', 'OLT-1', 1, 'criou a OLT OLT-1'],
      ['CUSTOMER', 'UPDATE', 'Maria', 1, 'alterou o cliente Maria'],
      ['OLT', 'CREATE', 'OLT 2', 1, 'criou a OLT OLT 2'],
      ['TUBE', 'CREATE', 'Tubo 2', 1, 'criou o tubo 2'],
      ['OLT_PORT', 'UPDATE', 'PON 3', 1, 'alterou a porta PON 3'],
      ['SERVICE_PORT', 'UPDATE', 'Apto 101', 1, 'alterou a porta Apto 101'],
      ['CONNECTION', 'DELETE', 'Conexão', 1, 'excluiu a conexão'],
      ['MEMBERSHIP', 'UPDATE', 'Maria', 1, 'alterou o acesso de Maria'],
      ['BOX', 'CREATE', 'CTO-1', 312, 'criou 312 caixas'],
    ];
    for (const [kind, action, label, count, expected] of cases) {
      it(`${kind} ${action} "${label}" x ${count} -> ${expected}`, () => {
        expect(entrySentence(entry(kind, action, label, count))).toBe(expected);
      });
    }

    it('rótulo vazio ou nulo vira "(sem nome)"', () => {
      expect(entrySentence(entry('CABLE', 'DELETE', ''))).toBe('excluiu o cabo (sem nome)');
      expect(entrySentence(entry('CABLE', 'DELETE', null))).toBe('excluiu o cabo (sem nome)');
    });

    it('nenhum tipo x ação mostra código do backend', () => {
      const kinds: AuditKind[] = [
        'OLT', 'OLT_PORT', 'BOX', 'TRAY', 'SPLICE', 'SPLITTER', 'SPLITTER_PORT', 'SERVICE_PORT',
        'CONNECTION', 'CABLE', 'CABLE_ATTACHMENT', 'TUBE', 'FIBER', 'FIBER_END', 'CUSTOMER',
        'MEMBERSHIP',
      ];
      const actions: AuditAction[] = ['CREATE', 'UPDATE', 'DELETE'];
      for (const k of kinds) {
        for (const a of actions) {
          for (const count of [1, 5]) {
            expect(entrySentence(entry(k, a, 'Algo 1', count))).not.toMatch(
              /\b[A-Z]{2,}_[A-Z_]+\b|\b(CREATE|UPDATE|DELETE)\b/,
            );
          }
        }
      }
    });
  });

  describe('kindNoun', () => {
    it('singular e plural', () => {
      expect(kindNoun('OLT')).toBe('OLT');
      expect(kindNoun('OLT', 2)).toBe('OLTs');
      expect(kindNoun('BOX', 1)).toBe('caixa');
      expect(kindNoun('BOX', 3)).toBe('caixas');
      expect(kindNoun('OLT_PORT', 2)).toBe('portas PON');
      expect(kindNoun('SPLICE', 2)).toBe('fusões');
      expect(kindNoun('SERVICE_PORT', 2)).toBe('portas de atendimento');
      expect(kindNoun('CABLE_ATTACHMENT', 2)).toBe('ligações do cabo');
      expect(kindNoun('SPLITTER_PORT', 2)).toBe('portas do splitter');
      expect(kindNoun('FIBER_END', 2)).toBe('pontas de fibra');
      expect(kindNoun('MEMBERSHIP', 2)).toBe('acessos');
    });
  });

  describe('personName', () => {
    it('sistema, conta removida e nome', () => {
      expect(personName(undefined)).toBe('Sistema');
      expect(personName(null)).toBe('Sistema');
      expect(personName({ id: 'u1' })).toBe('Conta removida');
      expect(personName({ id: 'u1', name: 'Ana' })).toBe('Ana');
    });
  });

  describe('datas', () => {
    const now = new Date(2026, 11, 6, 15, 0);

    it('dayLabel', () => {
      expect(dayLabel(new Date(2026, 11, 6, 1, 0).toISOString(), now)).toBe('Hoje');
      expect(dayLabel(new Date(2026, 11, 5, 23, 59).toISOString(), now)).toBe('Ontem');
      expect(dayLabel(new Date(2026, 10, 30, 10, 0).toISOString(), now)).toBe('30/11/2026');
    });

    it('timeLabel', () => {
      expect(timeLabel(new Date(2026, 11, 6, 9, 5).toISOString())).toBe('09:05');
    });

    it('groupByDay agrupa dias consecutivos iguais', () => {
      const mk = (d: Date) => entry('BOX', 'UPDATE', 'x', 1, d.toISOString());
      const groups = groupByDay(
        [
          mk(new Date(2026, 11, 6, 14, 0)),
          mk(new Date(2026, 11, 6, 8, 0)),
          mk(new Date(2026, 11, 5, 20, 0)),
        ],
        now,
      );
      expect(groups.map((g) => [g.label, g.entries.length])).toEqual([
        ['Hoje', 2],
        ['Ontem', 1],
      ]);
    });

    it('data ausente ou inválida vira texto vazio e não derruba a lista', () => {
      expect(dayLabel('', now)).toBe('');
      expect(dayLabel('lixo', now)).toBe('');
      expect(timeLabel('')).toBe('');
      expect(timeLabel('lixo')).toBe('');
      const bad = { id: 'x', main: { kind: 'BOX', action: 'UPDATE', label: 'a' } } as AuditEntry;
      expect(() => groupByDay([bad], now)).not.toThrow();
      expect(groupByDay([bad], now)[0].label).toBe('');
    });

    it('periodBounds', () => {
      const b = periodBounds('2026-12-01', '2026-12-06');
      expect(b.from).toBe(new Date(2026, 11, 1).toISOString());
      expect(b.to).toBe(new Date(2026, 11, 7).toISOString());
      expect(b.from!.endsWith('Z')).toBe(true);
      expect(periodBounds(null, null)).toEqual({});
    });
  });
});

describe('audit-view: ver no mapa', () => {
  const detail: AuditDetail = {
    id: 'a1',
    at: '2026-12-06T17:32:00Z',
    items: [
      { kind: 'TUBE', id: 't1', label: 'Tubo 1', action: 'DELETE' },
      {
        kind: 'CABLE',
        id: 'c1',
        label: 'CABO-07',
        action: 'DELETE',
        geometry: { type: 'LineString', coordinates: [[-46.1, -23.1], [-46.2, -23.2]] },
      },
      { kind: 'BOX', id: 'b1', label: 'CTO-1', action: 'DELETE', geometry: { type: 'Point', coordinates: [-46.3, -23.3] } },
      { kind: 'BOX', id: 'b2', label: 'CTO-2', action: 'DELETE', geometry: { type: 'Polygon', coordinates: [] } },
    ],
  };

  it('historyShapes: um caminho tracejado cinza e um marcador', () => {
    const { paths, markers } = historyShapes(detail);
    expect(paths).toEqual([
      {
        id: 'history-c1',
        points: [{ lat: -23.1, lng: -46.1 }, { lat: -23.2, lng: -46.2 }],
        color: '#757575',
        weight: 4,
        dashArray: '8 6',
        emphasis: true,
        interactive: false,
      },
    ]);
    expect(markers).toEqual([{ key: 'history-b1', label: 'CTO-1', point: { lat: -23.3, lng: -46.3 } }]);
  });

  it('historyFocusPoints junta os pontos', () => {
    expect(historyFocusPoints(detail)).toEqual([
      { lat: -23.1, lng: -46.1 },
      { lat: -23.2, lng: -46.2 },
      { lat: -23.3, lng: -46.3 },
    ]);
  });

  it('historyBannerText usa o primeiro item com posição e a ação', () => {
    const when = new Date('2026-12-06T17:32:00Z');
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${pad(when.getDate())}/${pad(when.getMonth() + 1)} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
    expect(historyBannerText(detail)).toBe(`Onde ficava CABO-07 · exclusão em ${stamp}`);
    const create = { ...detail, items: [{ ...detail.items![1], action: 'CREATE' as const }] };
    expect(historyBannerText(create)).toBe(`Posição de CABO-07 · criação em ${stamp}`);
    const update = { ...detail, items: [{ ...detail.items![1], action: 'UPDATE' as const }] };
    expect(historyBannerText(update)).toBe(`Posição de CABO-07 depois da alteração em ${stamp}`);
  });

  it('item movido: desenha a posição de antes e a faixa diz onde ficava antes da alteração', () => {
    const moved: AuditDetail = {
      id: 'm1',
      at: '2026-12-06T17:32:00Z',
      items: [
        {
          kind: 'BOX',
          id: 'b9',
          label: 'CTO-9',
          action: 'UPDATE',
          geometry: { type: 'Point', coordinates: [-46.5, -23.5] },
          geometryBefore: { type: 'Point', coordinates: [-46.4, -23.4] },
        },
      ],
    };
    expect(historyShapes(moved).markers).toEqual([
      { key: 'history-b9', label: 'CTO-9', point: { lat: -23.4, lng: -46.4 } },
    ]);
    const when = new Date('2026-12-06T17:32:00Z');
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${pad(when.getDate())}/${pad(when.getMonth() + 1)} ${pad(when.getHours())}:${pad(when.getMinutes())}`;
    expect(historyBannerText(moved)).toBe(`Onde ficava CTO-9 antes da alteração em ${stamp}`);
  });

  it('historyOpenOutcome: mostra com posição, avisa sem posição', () => {
    expect(historyOpenOutcome(detail)).toBe('show');
    expect(historyOpenOutcome({ id: 'x', items: [{ kind: 'TUBE', id: 't', action: 'DELETE' }] })).toBe('no-position');
    const oneBad = { id: 'x', items: [{ kind: 'CABLE', id: 'c', geometry: { type: 'LineString', coordinates: [[1, 2]] } }] };
    expect(historyOpenOutcome(oneBad as AuditDetail)).toBe('no-position');
  });
});

describe('audit-view: valores desconhecidos do backend', () => {
  it('entrySentence e kindNoun não quebram', () => {
    const odd = { id: 'e', itemCount: 1, main: { kind: 'NOVO', action: 'UPDATE', label: 'X' } } as unknown as AuditEntry;
    expect(entrySentence(odd)).toBe('fez uma alteração');
    const oddAction = { id: 'e', itemCount: 1, main: { kind: 'CABLE', action: 'NOVA', label: 'X' } } as unknown as AuditEntry;
    expect(entrySentence(oddAction)).toBe('fez uma alteração');
    expect(kindNoun('NOVO' as AuditKind)).toBe('');
    expect(kindNoun('NOVO' as AuditKind, 3)).toBe('');
  });
});
