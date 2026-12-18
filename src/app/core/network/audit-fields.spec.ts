import { AuditItem, AuditKind } from '../api/audit-types';
import { fieldRows, itemColor, itemTree } from './audit-fields';
import { CABLE_ROLES, CUSTOMER_STATUSES, INFRA_STATUSES, statusDefinition } from './network-catalog';
import { OPTICAL_COLORS, fiberStatusDefinition, portStatusDefinition } from './optical-catalog';

type Fields = Record<string, unknown>;
type Action = 'CREATE' | 'UPDATE' | 'DELETE';

function item(
  kind: AuditKind,
  action: Action,
  before: Fields | null,
  after: Fields | null,
  extra: Partial<AuditItem> = {},
): AuditItem {
  return {
    kind,
    action,
    id: 'i',
    before: before ?? undefined,
    after: after ?? undefined,
    ...extra,
  } as AuditItem;
}

function afterOf(kind: AuditKind, key: string, value: unknown) {
  return fieldRows(item(kind, 'CREATE', null, { [key]: value }))[0];
}

describe('audit-fields', () => {
  describe('fieldRows', () => {
    it('UPDATE mostra só o que mudou', () => {
      const rows = fieldRows(
        item(
          'CABLE',
          'UPDATE',
          { name: 'CABO-1', usageStatus: 'PLANNED', fiberCapacity: 12 },
          { name: 'CABO-1', usageStatus: 'INSTALLED', fiberCapacity: 12 },
        ),
      );
      expect(rows).toEqual([
        {
          key: 'usageStatus',
          label: 'Situação',
          before: statusDefinition('PLANNED').label,
          after: statusDefinition('INSTALLED').label,
        },
      ]);
    });

    it('DELETE de fibra segue a ordem das chaves e esconde ids', () => {
      const rows = fieldRows(
        item(
          'FIBER',
          'DELETE',
          {
            id: 'x',
            cableId: 'c',
            tubeId: 't',
            numberInTube: 1,
            absoluteNumber: 1,
            color: 'BLUE',
            status: 'AVAILABLE',
          },
          null,
        ),
      );
      expect(rows.map((r) => r.label)).toEqual(['Número no tubo', 'Número', 'Cor', 'Situação']);
      expect(rows[2]).toEqual({ key: 'color', label: 'Cor', before: 'Azul', after: '' });
      expect(rows[3].before).toBe(fiberStatusDefinition('AVAILABLE').label);
    });

    it('CREATE mostra o que tem valor, com before vazio', () => {
      const rows = fieldRows(
        item('CABLE', 'CREATE', null, { name: 'C', description: null, fiberCapacity: 12 }),
      );
      expect(rows).toEqual([
        { key: 'name', label: 'Nome', before: '', after: 'C' },
        { key: 'fiberCapacity', label: 'Fibras', before: '', after: '12' },
      ]);
    });

    it('lado nulo devolve lista vazia', () => {
      expect(fieldRows(item('BOX', 'CREATE', null, null))).toEqual([]);
      expect(fieldRows(item('BOX', 'DELETE', null, null))).toEqual([]);
      expect(fieldRows(item('BOX', 'UPDATE', { name: 'a' }, null))).toEqual([]);
    });

    it('nunca mostra ids, autor, carimbos nem chaves desconhecidas', () => {
      const rows = fieldRows(
        item('BOX', 'CREATE', null, {
          id: '1',
          cableId: '2',
          tubeId: '3',
          terminationAId: '4',
          createdBy: 'u',
          createdAt: 'd',
          tenantId: 't',
          geom: 'g',
          coisaEstranha: 'x',
          name: 'CTO',
        }),
      );
      expect(rows.map((r) => r.key)).toEqual(['name']);
    });

    it('fibra cortada: mostra que o pedaço começa ou termina num corte, sem o id da caixa', () => {
      const rows = fieldRows(item('FIBER', 'UPDATE', { endBoxId: null, color: 'GREEN' }, { endBoxId: 'x', color: 'GREEN' }));
      expect(rows).toEqual([{ key: 'endBoxId', label: 'Termina num corte', before: 'Não', after: 'Sim' }]);
      expect(afterOf('FIBER', 'startBoxId', 'x')).toEqual({ key: 'startBoxId', label: 'Começa num corte', before: '', after: 'Sim' });
    });

    it('splitter ligado em splitter: mostra se a porta está ligada e a perda, sem o id da outra porta', () => {
      const rows = fieldRows(
        item('SPLITTER_PORT', 'UPDATE', { linkedPortId: null, linkAttenuationDb: null }, { linkedPortId: 'x', linkAttenuationDb: 0.5 }),
      );
      expect(rows).toEqual([
        { key: 'linkedPortId', label: 'Ligada a outro splitter', before: 'Não', after: 'Sim' },
        { key: 'linkAttenuationDb', label: 'Perda da ligação', before: '—', after: '0,5 dB' },
      ]);
    });

    it('módulo da porta PON aparece como Sim/Não, nunca com o id', () => {
      expect(afterOf('OLT_PORT', 'ponModuleId', 'abc')).toEqual({
        key: 'ponModuleId',
        label: 'Módulo da porta',
        before: '',
        after: 'Sim',
      });
    });

    it('porcentagem da saída do splitter desbalanceado', () => {
      expect(afterOf('SPLITTER_PORT', 'sharePercent', 10)).toEqual({
        key: 'sharePercent',
        label: 'Porcentagem da saída',
        before: '',
        after: '10%',
      });
    });

    it('rótulos por chave e por tipo', () => {
      const label = (kind: AuditKind, key: string) => afterOf(kind, key, 'x')?.label;
      expect(label('BOX', 'type')).toBe('Tipo');
      expect(label('CONNECTION', 'type')).toBe('Tipo de ligação');
      expect(label('CABLE', 'role')).toBe('Função');
      expect(label('MEMBERSHIP', 'role')).toBe('Papel');
      expect(label('CABLE_ATTACHMENT', 'role')).toBe('Posição no cabo');
      const common: Record<string, string> = {
        name: 'Nome',
        description: 'Descrição',
        usageStatus: 'Situação',
        status: 'Situação',
        manufacturer: 'Fabricante',
        model: 'Modelo',
        fiberCapacity: 'Fibras',
        lengthMeters: 'Comprimento',
        powerCapacity: 'Portas de atendimento',
        trayCapacity: 'Bandejas',
        address: 'Endereço',
        contractCode: 'Contrato',
        slotNumber: 'Placa',
        portNumber: 'Porta',
        trayNumber: 'Bandeja',
        capacity: 'Capacidade',
        tubeNumber: 'Tubo',
        numberInTube: 'Número no tubo',
        absoluteNumber: 'Número',
        color: 'Cor',
        sequenceNumber: 'Ordem',
        ratio: 'Divisão',
        balanced: 'Balanceado',
        connectorized: 'Saídas para clientes',
        attenuationDb: 'Atenuação',
        positionNumber: 'Posição',
        label: 'Nome',
        direction: 'Direção',
        end: 'Ponta',
        active: 'Ativo',
      };
      for (const [key, expected] of Object.entries(common)) {
        expect(label('BOX', key), key).toBe(expected);
      }
    });

    it('formata valores simples', () => {
      expect(afterOf('BOX', 'name', 'CTO 1').after).toBe('CTO 1');
      expect(fieldRows(item('BOX', 'UPDATE', { name: 'a' }, { name: null }))[0].after).toBe('—');
      expect(fieldRows(item('BOX', 'UPDATE', { description: null }, { description: 'x' }))[0].before).toBe('—');
      expect(afterOf('SPLITTER', 'balanced', true).after).toBe('Sim');
      expect(afterOf('SPLITTER', 'connectorized', false).after).toBe('Não');
      expect(afterOf('CABLE', 'lengthMeters', 850).after).toBe('850 m');
      expect(afterOf('CABLE', 'lengthMeters', 1508.4).after).toBe('1,5 km');
      expect(afterOf('SPLICE', 'attenuationDb', 0.3).after).toBe('0,3 dB');
      expect(afterOf('CABLE', 'fiberCapacity', 1200).after).toBe((1200).toLocaleString('pt-BR'));
    });

    it('traduz os valores de cada campo', () => {
      expect(afterOf('BOX', 'type', 'CTO').after).toBe('CTO');
      expect(afterOf('CABLE', 'role', 'DROP').after).toBe(
        CABLE_ROLES.find((r) => r.role === 'DROP')!.label,
      );
      expect(afterOf('MEMBERSHIP', 'role', 'MEMBER').after).toBe('Técnico');
      expect(afterOf('CUSTOMER', 'status', 'BLOCKED').after).toBe('Bloqueado');
      expect(afterOf('FIBER', 'status', 'BROKEN').after).toBe('Rompida');
      expect(afterOf('OLT_PORT', 'status', 'FAULTY').after).toBe(portStatusDefinition('FAULTY').label);
      expect(afterOf('FIBER_END', 'status', 'AVAILABLE').after).toBe('Livre');
      expect(afterOf('FIBER_END', 'status', 'CONNECTED').after).toBe('Ligada');
      expect(afterOf('FIBER_END', 'status', 'BROKEN').after).toBe('Rompida');
      expect(afterOf('FIBER_END', 'status', 'RESERVED').after).toBe('Reservada');
      expect(afterOf('SPLITTER', 'ratio', 'RATIO_1_8').after).toBe('1:8');
      expect(afterOf('SPLITTER_PORT', 'direction', 'INPUT').after).toBe('Entrada');
      expect(afterOf('SPLITTER_PORT', 'direction', 'OUTPUT').after).toBe('Saída');
      expect(afterOf('FIBER_END', 'end', 'A').after).toBe('A');
      expect(afterOf('CABLE_ATTACHMENT', 'role', 'START').after).toBe('Início');
      expect(afterOf('CABLE_ATTACHMENT', 'role', 'END').after).toBe('Fim');
      expect(afterOf('CABLE_ATTACHMENT', 'role', 'PASS_THROUGH').after).toBe('Passagem');
      expect(afterOf('CONNECTION', 'type', 'FUSION').after).toBe('Fusão');
      expect(afterOf('CONNECTION', 'type', 'CONNECTOR').after).toBe('Conector');
    });

    it('enum desconhecido aparece como travessao, nunca como código cru', () => {
      const unknown: [AuditKind, string][] = [
        ['CABLE', 'usageStatus'],
        ['CUSTOMER', 'status'],
        ['FIBER', 'status'],
        ['FIBER_END', 'status'],
        ['OLT_PORT', 'status'],
        ['BOX', 'type'],
        ['CONNECTION', 'type'],
        ['CABLE', 'role'],
        ['MEMBERSHIP', 'role'],
        ['CABLE_ATTACHMENT', 'role'],
        ['FIBER', 'color'],
        ['SPLITTER', 'ratio'],
        ['SPLITTER_PORT', 'direction'],
        ['FIBER_END', 'end'],
      ];
      for (const [kind, key] of unknown) {
        expect(afterOf(kind, key, 'ZZZ').after, `${kind}.${key}`).toBe('—');
      }
      expect(afterOf('FIBER_END', 'end', 'X').after).toBe('—');
      expect(afterOf('FIBER_END', 'end', 'B').after).toBe('B');
    });

    it('comprimento abaixo de 1 km usa no máximo uma casa decimal', () => {
      expect(afterOf('CABLE', 'lengthMeters', 850.456).after).toBe('850,5 m');
    });

    it('nenhum valor conhecido aparece como código do backend', () => {
      const codes = /^[A-Z][A-Z0-9_]+$/;
      const ports = ['FREE', 'OCCUPIED', 'RESERVED', 'FAULTY'];
      const cases: [AuditKind, string, string[]][] = [
        ['CABLE', 'usageStatus', INFRA_STATUSES.map((s) => s.status)],
        ['BOX', 'usageStatus', INFRA_STATUSES.map((s) => s.status)],
        ['OLT', 'usageStatus', INFRA_STATUSES.map((s) => s.status)],
        ['CUSTOMER', 'status', CUSTOMER_STATUSES.map((s) => s.status)],
        ['CABLE', 'role', CABLE_ROLES.map((r) => r.role)],
        ['FIBER', 'color', OPTICAL_COLORS.map((c) => c.color)],
        ['TUBE', 'color', OPTICAL_COLORS.map((c) => c.color)],
        ['FIBER', 'status', ['AVAILABLE', 'OCCUPIED', 'BROKEN', 'RESERVED']],
        ['OLT_PORT', 'status', ports],
        ['SERVICE_PORT', 'status', ports],
        ['SPLITTER_PORT', 'status', ports],
        ['FIBER_END', 'status', ['AVAILABLE', 'CONNECTED', 'BROKEN', 'RESERVED']],
        [
          'SPLITTER',
          'ratio',
          ['RATIO_1_2', 'RATIO_1_4', 'RATIO_1_8', 'RATIO_1_16', 'RATIO_1_32', 'RATIO_1_64'],
        ],
        ['SPLITTER_PORT', 'direction', ['INPUT', 'OUTPUT']],
        ['CONNECTION', 'type', ['FUSION', 'CONNECTOR']],
        ['CABLE_ATTACHMENT', 'role', ['START', 'END', 'PASS_THROUGH']],
        ['MEMBERSHIP', 'role', ['ADMIN', 'MEMBER', 'VIEWER']],
      ];
      for (const [kind, key, values] of cases) {
        for (const value of values) {
          const row = afterOf(kind, key, value);
          expect(row, `${kind}.${key}=${value}`).toBeTruthy();
          expect(row.after, `${kind}.${key}=${value}`).not.toMatch(codes);
        }
      }
    });
  });

  describe('itemColor', () => {
    it('fibra e tubo têm cor; cabo não', () => {
      const blue = OPTICAL_COLORS.find((c) => c.color === 'BLUE')!.hex;
      expect(itemColor(item('FIBER', 'CREATE', null, { color: 'BLUE' }))).toBe(blue);
      expect(itemColor(item('TUBE', 'DELETE', { color: 'BLUE' }, null))).toBe(blue);
      expect(itemColor(item('CABLE', 'CREATE', null, { name: 'x' }))).toBeNull();
    });
  });

  describe('itemTree', () => {
    it('agrupa filhos sob o pai e deixa órfãos como raiz', () => {
      const cable = item('CABLE', 'CREATE', null, {}, { id: 'c' });
      const tube = item('TUBE', 'CREATE', null, {}, { id: 't', parentId: 'c' });
      const fiber = item('FIBER', 'CREATE', null, {}, { id: 'f', parentId: 't' });
      const orphan = item('SPLICE', 'CREATE', null, {}, { id: 'o', parentId: 'ausente' });
      const roots = itemTree([cable, tube, fiber, orphan]);
      expect(roots.length).toBe(2);
      expect(roots[0].item.id).toBe('c');
      expect(roots[0].children[0].item.id).toBe('t');
      expect(roots[0].children[0].children[0].item.id).toBe('f');
      expect(roots[1].item.id).toBe('o');
      expect(roots[1].children).toEqual([]);
    });
  });
});
