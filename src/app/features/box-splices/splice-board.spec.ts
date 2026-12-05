import { ComponentFixture, TestBed } from '@angular/core/testing';
import { OpticalColor } from '../../core/api/api-types';
import { BoardRow, SourceOption } from '../../core/network/splice-columns';
import { curve, rowY } from '../../core/network/splice-geometry';
import { SpliceBoardComponent } from './splice-board';

const COLORS: OpticalColor[] = [
  'GREEN', 'YELLOW', 'WHITE', 'BLUE', 'RED', 'VIOLET', 'BROWN', 'PINK', 'BLACK', 'GRAY', 'ORANGE', 'TURQUOISE',
];
const LABELS = ['Verde', 'Amarelo', 'Branco', 'Azul', 'Vermelho', 'Violeta', 'Marrom', 'Rosa', 'Preto', 'Cinza', 'Laranja', 'Água-marinha'];

function rows(cable: string): BoardRow[] {
  return COLORS.map((color, i) => ({
    key: `f:${cable}f${i + 1}`,
    label: LABELS[i],
    number: String(i + 1).padStart(2, '0'),
    color,
    endpoint: { kind: 'fiber', fiberId: `${cable}f${i + 1}`, end: cable === 'c1' ? 'B' : 'A' },
    state: 'free',
    reason: null,
  }));
}

const OPTIONS: SourceOption[] = [
  { key: 'c:c1', label: 'Cabo 01 · chega', source: { kind: 'cable', cableId: 'c1', tube: 1 }, tubes: [{ number: 1, label: 'Tubo Verde' }] },
  {
    key: 'c:c2',
    label: 'Cabo 02 · sai',
    source: { kind: 'cable', cableId: 'c2', tube: 1 },
    tubes: [
      { number: 1, label: 'Tubo Verde' },
      { number: 2, label: 'Tubo Amarelo' },
    ],
  },
];

const WIDTH = 400;

describe('SpliceBoardComponent', { timeout: 20000 }, () => {
  let fixture: ComponentFixture<SpliceBoardComponent>;
  let left: BoardRow[];
  let right: BoardRow[];

  function render(options: { canEdit?: boolean; edit?: (l: BoardRow[], r: BoardRow[]) => void } = {}) {
    left = rows('c1');
    right = rows('c2');
    options.edit?.(left, right);
    TestBed.configureTestingModule({ imports: [SpliceBoardComponent] });
    fixture = TestBed.createComponent(SpliceBoardComponent);
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.componentRef.setInput('left', OPTIONS[0].source);
    fixture.componentRef.setInput('right', OPTIONS[1].source);
    fixture.componentRef.setInput('leftRows', left);
    fixture.componentRef.setInput('rightRows', right);
    fixture.componentRef.setInput('canEdit', options.canEdit ?? true);
    fixture.detectChanges();
    // A largura do quadro é medida depois do primeiro desenho.
    fixture.detectChanges();
  }

  beforeEach(() => {
    const rect = { left: 0, top: 0, right: WIDTH, bottom: 500, width: WIDTH, height: 500, x: 0, y: 0 } as DOMRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return this.hasAttribute('data-canvas') ? rect : ({ left: 0, top: 0, width: 0, height: 0 } as DOMRect);
    });
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(private readonly callback: () => void) {}
        observe() {
          this.callback();
        }
        disconnect() {}
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const el = () => fixture.nativeElement as HTMLElement;
  const dot = (key: string) => el().querySelector<HTMLElement>(`[data-row="${key}"]`)!;
  const pointer = (target: EventTarget, type: string, clientX: number, clientY: number) => {
    target.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true }));
    fixture.detectChanges();
  };

  it('desenha um ponto por linha com o rótulo de acessibilidade', () => {
    render({
      edit: (l) => {
        l[1] = { ...l[1], state: 'linked', spliceId: 's1', linkedKey: 'f:c2f2' };
        l[2] = { ...l[2], state: 'busy', reason: 'rompida' };
      },
    });
    expect(el().querySelectorAll('[data-row]').length).toBe(24);
    expect(dot('f:c1f1').getAttribute('aria-label')).toBe('Cabo 01, Verde 1, livre');
    expect(dot('f:c1f2').getAttribute('aria-label')).toBe('Cabo 01, Amarelo 2, emendada');
    expect(dot('f:c1f3').getAttribute('aria-label')).toBe('Cabo 01, Branco 3, ocupada: rompida');
  });

  it('emenda com as duas pontas visíveis vira uma curva', () => {
    render({
      edit: (l, r) => {
        l[0] = { ...l[0], state: 'linked', spliceId: 's1', linkedKey: 'f:c2f3' };
        r[2] = { ...r[2], state: 'linked', spliceId: 's1', linkedKey: 'f:c1f1' };
      },
    });
    const paths = el().querySelectorAll('path[data-splice="s1"]');
    expect(paths.length).toBe(1);
    expect(paths[0].getAttribute('d')).toBe(curve(56, rowY(0), WIDTH - 56, rowY(2)));
  });

  it('a ponta fora da vista mostra o texto e não desenha linha', () => {
    render({
      edit: (l) => {
        l[3] = { ...l[3], state: 'linked', spliceId: 's2', linkedKey: 'f:c3f4', awayText: '→ Cabo 03, Azul 4' };
      },
    });
    expect(el().textContent).toContain('→ Cabo 03, Azul 4');
    expect(el().querySelector('path[data-splice="s2"]')).toBeNull();
  });

  it('tocar sem mover emite rowTap', () => {
    render();
    const taps: BoardRow[] = [];
    fixture.componentInstance.rowTap.subscribe((row) => taps.push(row));
    pointer(dot('f:c1f1'), 'pointerdown', 56, rowY(0));
    pointer(dot('f:c1f1'), 'pointerup', 56, rowY(0));
    expect(taps.map((row) => row.key)).toEqual(['f:c1f1']);
  });

  it('arrastar até a linha 2 da direita emite dropOn', () => {
    render();
    const drops: { from: BoardRow; to: BoardRow }[] = [];
    fixture.componentInstance.dropOn.subscribe((drop) => drops.push(drop));
    const source = dot('f:c1f1');
    pointer(source, 'pointerdown', 56, rowY(0));
    pointer(source, 'pointermove', 96, rowY(0) + 20);
    pointer(source, 'pointermove', WIDTH - 56, rowY(2));
    expect(el().querySelector('path.ants')).not.toBeNull();
    expect(dot('f:c2f3').classList).toContain('is-hover');
    pointer(source, 'pointerup', WIDTH - 56, rowY(2));
    expect(drops.length).toBe(1);
    expect(drops[0].from.key).toBe('f:c1f1');
    expect(drops[0].to.key).toBe('f:c2f3');
    expect(el().querySelector('path.ants')).toBeNull();
  });

  it('soltar na mesma coluna emite dragMiss', () => {
    render();
    let misses = 0;
    fixture.componentInstance.dragMiss.subscribe(() => misses++);
    const source = dot('f:c1f1');
    pointer(source, 'pointerdown', 56, rowY(0));
    pointer(source, 'pointermove', 56, rowY(3));
    pointer(source, 'pointerup', 56, rowY(3));
    expect(misses).toBe(1);
  });

  it('só leitura: não arrasta, mas o toque emite rowTap', () => {
    render({ canEdit: false });
    const taps: BoardRow[] = [];
    const drops: unknown[] = [];
    fixture.componentInstance.rowTap.subscribe((row) => taps.push(row));
    fixture.componentInstance.dropOn.subscribe((drop) => drops.push(drop));
    const source = dot('f:c1f1');
    pointer(source, 'pointerdown', 56, rowY(0));
    pointer(source, 'pointermove', WIDTH - 56, rowY(2));
    expect(el().querySelector('path.ants')).toBeNull();
    pointer(source, 'pointerup', WIDTH - 56, rowY(2));
    expect(drops).toEqual([]);
    expect(taps.map((row) => row.key)).toEqual(['f:c1f1']);
  });

  it('o seletor do tubo aparece só com mais de um tubo e troca a coluna', () => {
    render();
    expect(el().querySelector('[data-tube-select="left"]')).toBeNull();
    const select = el().querySelector<HTMLSelectElement>('[data-tube-select="right"]')!;
    select.value = '2';
    select.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.right()).toEqual({ kind: 'cable', cableId: 'c2', tube: 2 });
  });

  it('linha armada, tremor e linha nova ganham as classes', () => {
    render({
      edit: (l, r) => {
        l[0] = { ...l[0], state: 'linked', spliceId: 's1', linkedKey: 'f:c2f1' };
        r[0] = { ...r[0], state: 'linked', spliceId: 's1', linkedKey: 'f:c1f1' };
        l[1] = { ...l[1], state: 'linked', spliceId: 's2', linkedKey: 'f:c2f2' };
        r[1] = { ...r[1], state: 'linked', spliceId: 's2', linkedKey: 'f:c1f2' };
      },
    });
    fixture.componentRef.setInput('armedKey', 'f:c1f5');
    fixture.componentRef.setInput('shakeKey', 'f:c2f7');
    fixture.componentRef.setInput('freshSpliceId', 's1');
    fixture.componentRef.setInput('selectedSpliceId', 's1');
    fixture.detectChanges();
    expect(dot('f:c1f5').classList).toContain('is-armed');
    expect(dot('f:c2f7').classList).toContain('is-shake');
    expect(el().querySelector('path[data-splice="s1"]')!.classList).toContain('is-fresh');
    expect(el().querySelector('path[data-splice="s2"]')!.classList).toContain('is-dim');
  });
});
