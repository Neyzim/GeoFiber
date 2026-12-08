import type { TraceBranch, TraceBreak, TraceBreakReason, TraceStatus, TraceStep } from '../api/trace-types';
import {
  branchLine,
  breakMessage,
  fiberText,
  headline,
  parseTraceQuery,
  splitterSummary,
  stepKindLabel,
  traceTrunk,
  trunkBreaks,
} from './trace-view';

describe('trace-view', () => {
  it('traduz cada motivo de quebra para uma frase pt-BR', () => {
    const cases: [TraceBreakReason, string][] = [
      ['NO_CONNECTION', 'Esta ponta não está ligada a nada.'],
      ['NO_SIGNAL', 'Esta porta não recebe sinal.'],
      ['NO_CUSTOMER', 'Esta porta não atende nenhum cliente.'],
      ['LOOP', 'Este caminho volta sobre si mesmo.'],
      [
        'DEPTH_LIMIT',
        'A rede a partir daqui é grande demais para mostrar tudo de uma vez. Abra uma saída para ver o resto.',
      ],
    ];
    for (const [reason, text] of cases) {
      expect(breakMessage(reason)).toBe(text);
    }
  });

  it('dá o título conforme a situação do caminho', () => {
    const cases: [TraceStatus, string][] = [
      ['REACHED_OLT', 'Chega à OLT'],
      ['REACHED_CUSTOMERS', 'Chega aos clientes'],
      ['BROKEN', 'Caminho interrompido'],
      ['EMPTY', 'Nada ligado a este ponto'],
    ];
    for (const [status, text] of cases) {
      expect(headline({ status })).toBe(text);
    }
  });

  it('descreve cada saída do splitter', () => {
    const withCustomers: TraceBranch = { outputNumber: 3, status: 'CUSTOMERS', customerCount: 4, traceRef: 'p' };
    const one: TraceBranch = { outputNumber: 2, status: 'CUSTOMERS', customerCount: 1, traceRef: 'q' };
    const free: TraceBranch = { outputNumber: 2, status: 'FREE', customerCount: 0 };
    const broken: TraceBranch = { outputNumber: 5, status: 'BROKEN', customerCount: 0 };

    expect(branchLine(withCustomers)).toBe('Saída 3: 4 clientes');
    expect(branchLine(one)).toBe('Saída 2: 1 cliente');
    expect(branchLine(free)).toBe('Saída 2: livre');
    expect(branchLine(broken)).toBe('Saída 5: interrompida');
    expect(branchLine({ outputNumber: 1, status: 'CONNECTED', customerCount: 0, traceRef: 'r' })).toBe(
      'Saída 1: ligada, sem clientes',
    );
  });

  it('conta as saídas ligadas sem clientes no resumo do splitter', () => {
    const branches: TraceBranch[] = [
      { outputNumber: 1, status: 'CUSTOMERS', customerCount: 3 },
      { outputNumber: 2, status: 'CONNECTED', customerCount: 0 },
      { outputNumber: 3, status: 'FREE', customerCount: 0 },
      { outputNumber: 4, status: 'FREE', customerCount: 0 },
    ];

    expect(splitterSummary(branches)).toBe('4 saídas: 1 com cliente, 2 livres, 1 ligadas sem clientes');
  });

  it('descreve a saída cortada pelo limite e a conta no resumo', () => {
    const cut: TraceBranch = { outputNumber: 51, status: 'TRUNCATED', customerCount: 0, traceRef: 'p' };
    expect(branchLine(cut)).toBe('Saída 51: abra para ver os clientes');
    expect(splitterSummary([{ outputNumber: 1, status: 'FREE', customerCount: 0 }, cut])).toBe(
      '2 saídas: 0 com cliente, 1 livres, 1 para abrir à parte',
    );
  });

  it('fica só com as quebras do tronco e com o aviso de limite', () => {
    const breaks: TraceBreak[] = [
      { reason: 'NO_SIGNAL' },
      { reason: 'NO_CUSTOMER', branchOutput: 1 },
      { reason: 'NO_CONNECTION', branchOutput: 2 },
      { reason: 'DEPTH_LIMIT', branchOutput: 3 },
    ];
    expect(trunkBreaks(breaks).map((b) => b.reason)).toEqual(['NO_SIGNAL', 'DEPTH_LIMIT']);
  });

  it('separa o tronco: os passos antes do primeiro ramo de splitter', () => {
    const step = (stepId: string, outputNumber?: number): TraceStep => ({ kind: 'CABLE', stepId, outputNumber });
    const tree = [step('0'), step('1'), step('2', 1), step('3'), step('4', 2)];

    expect(traceTrunk(tree).map((s) => s.stepId)).toEqual(['0', '1']);
    expect(traceTrunk([step('0'), step('1')]).map((s) => s.stepId)).toEqual(['0', '1']);
    expect(traceTrunk([step('0', 1), step('1', 2)])).toEqual([]);
  });

  it('resume o splitter e trata caso sem saída ligada', () => {
    const branches: TraceBranch[] = [
      ...Array.from({ length: 5 }, (_, i) => ({ outputNumber: i + 1, status: 'CUSTOMERS' as const, customerCount: 1, traceRef: 'x' })),
      ...Array.from({ length: 3 }, (_, i) => ({ outputNumber: i + 6, status: 'FREE' as const, customerCount: 0 })),
    ];
    expect(splitterSummary(branches)).toBe('8 saídas: 5 com cliente, 3 livres');
    expect(splitterSummary([])).toBe('Nenhuma saída ligada ainda');
  });
  it('nomeia o tipo de cada passo e a fibra em pt-BR', () => {
    expect(stepKindLabel('CABLE')).toBe('Cabo');
    expect(stepKindLabel('BOX')).toBe('Caixa');
    expect(stepKindLabel('SPLICE')).toBe('Fusão');
    expect(stepKindLabel('SPLITTER_PORT')).toBe('Saída do splitter');
    expect(stepKindLabel('OLT_PORT')).toBe('Porta da OLT');
    expect(stepKindLabel('SERVICE_PORT')).toBe('Porta de atendimento');
    expect(fiberText({ color: 'YELLOW', number: 2, tube: 'GREEN' })).toBe('Fibra 2 (Amarelo) do tubo Verde');
    expect(fiberText(undefined)).toBeUndefined();
  });
});

describe('parseTraceQuery', () => {
  it('lê KIND:ID do parâmetro da URL e recusa o que não é um rastreio', () => {
    expect(parseTraceQuery('SPLICE:abc')).toEqual({ kind: 'SPLICE', id: 'abc' });
    expect(parseTraceQuery('SPLITTER_PORT:p1')).toEqual({ kind: 'SPLITTER_PORT', id: 'p1' });
    expect(parseTraceQuery('NOPE:x')).toBeNull();
    expect(parseTraceQuery('BOX')).toBeNull();
    expect(parseTraceQuery('BOX:')).toBeNull();
    expect(parseTraceQuery(null)).toBeNull();
  });
});
