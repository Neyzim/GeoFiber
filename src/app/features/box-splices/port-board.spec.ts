import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PortCell, PortGroup } from '../../core/network/port-board';
import { PortBoardComponent } from './port-board';

function port(n: number, extra: Partial<PortCell> = {}): PortCell {
  return {
    id: `p${n}`,
    number: n,
    state: 'free',
    reason: null,
    source: { kind: 'splitter', splitterId: 'sp1', output: n },
    customer: null,
    ...extra,
  };
}

function splitterGroup(): PortGroup {
  const ports = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => port(n));
  ports[0] = port(1, { state: 'occupied', customer: { id: 'k1', name: 'Maria da Silva', servicePortId: 'p1' } });
  ports[4] = port(5, { state: 'no-signal', reason: 'Sem sinal', source: { kind: 'none' } });
  return {
    splitter: { id: 'sp1', ratio: 'RATIO_1_8', connectorized: true },
    label: 'Splitter 1:8',
    inputFiber: null,
    ports,
  };
}

function directGroup(): PortGroup {
  return {
    splitter: null,
    label: 'Portas diretas',
    inputFiber: null,
    ports: [port(1, { source: { kind: 'fiber', fiberId: 'f4', color: 'BLUE', number: 4 } })],
  };
}

describe('PortBoardComponent', { timeout: 20000 }, () => {
  let fixture: ComponentFixture<PortBoardComponent>;

  function render(groups: PortGroup[], canEdit = true) {
    TestBed.configureTestingModule({ imports: [PortBoardComponent] });
    fixture = TestBed.createComponent(PortBoardComponent);
    fixture.componentRef.setInput('groups', groups);
    fixture.componentRef.setInput('canEdit', canEdit);
    fixture.detectChanges();
  }

  const el = () => fixture.nativeElement as HTMLElement;
  const ports = () => Array.from(el().querySelectorAll<HTMLElement>('[data-port]'));

  afterEach(() => vi.restoreAllMocks());

  it('splitter 1:8: 8 portas P1..P8 e 8 linhas do leque', () => {
    render([splitterGroup()]);
    expect(ports().map((item) => item.querySelector('.ports__num')?.textContent?.trim())).toEqual([
      'P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8',
    ]);
    expect(el().querySelectorAll('path[data-fan]').length).toBe(8);
    expect(el().textContent).toContain('Splitter 1:8');
    expect(el().textContent).toContain('Sem fibra na entrada');
  });

  it('entrada alimentada por outro splitter mostra de onde vem o sinal', () => {
    render([{ ...splitterGroup(), inputFeed: 'Splitter 1:2 · saída 1' }]);
    const input = el().querySelector('.ports__input');
    expect(input?.textContent).toContain('Entrada: Splitter 1:2 · saída 1');
    expect(input?.classList.contains('ports__input--none')).toBe(false);
  });

  it('leque da porta ocupada na cor da fibra de entrada; livre tracejado', () => {
    const group = splitterGroup();
    group.inputFiber = {
      id: 'f1', cableId: 'c1', cableName: 'CABO-01', tubeNumber: 1, numberInTube: 1, absoluteNumber: 1,
      color: 'GREEN', status: 'AVAILABLE', ends: [],
    };
    render([group]);
    const fan = (id: string) => el().querySelector<SVGPathElement>(`path[data-fan="${id}"]`)!;
    expect(fan('p1').style.stroke).toBe('rgb(46, 158, 68)');
    expect(fan('p2').classList).toContain('is-free');
    expect(fan('p2').style.stroke).toBe('');
  });

  it('porta ocupada mostra o cliente; sem sinal fica desabilitada', () => {
    render([splitterGroup()]);
    expect(ports()[0].textContent).toContain('Maria da Silva');
    expect(ports()[1].textContent).toContain('Livre');
    expect(ports()[4].textContent).toContain('Sem sinal');
    expect(ports()[4].getAttribute('aria-disabled')).toBe('true');
  });

  it('portas diretas mostram a bolinha da fibra, o aviso e "+ Splitter"', () => {
    render([directGroup()]);
    expect(el().querySelector('[data-port] app-fiber-dot')).not.toBeNull();
    expect(el().textContent).toContain('Esta CTO atende direto pelas fibras do cabo.');
    let added = 0;
    fixture.componentInstance.addSplitter.subscribe(() => added++);
    el().querySelector<HTMLButtonElement>('[data-action="add-splitter"]')!.click();
    expect(added).toBe(1);
  });

  it('visualizador vê o aviso, mas não "+ Splitter" (RI-53)', () => {
    render([directGroup()], false);
    expect(el().textContent).toContain('Esta CTO atende direto pelas fibras do cabo.');
    expect(el().querySelector('[data-action="add-splitter"]')).toBeNull();
  });

  it('com splitter, sem aviso e sem "+ Splitter"', () => {
    render([splitterGroup()]);
    expect(el().querySelector('[data-action="add-splitter"]')).toBeNull();
    expect(el().textContent).not.toContain('atende direto');
  });

  it('toque na porta emite portTap', () => {
    render([splitterGroup()]);
    const taps: PortCell[] = [];
    fixture.componentInstance.portTap.subscribe((cell) => taps.push(cell));
    ports()[2].click();
    expect(taps.map((cell) => cell.id)).toEqual(['p3']);
  });

  it('portAt acha a porta pelo retângulo', () => {
    render([splitterGroup()]);
    const p3 = ports()[2];
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return (this === p3
        ? { left: 100, top: 200, right: 300, bottom: 240, width: 200, height: 40 }
        : { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
    });
    expect(fixture.componentInstance.portAt(150, 220)?.id).toBe('p3');
    expect(fixture.componentInstance.portAt(10, 10)).toBeNull();
  });

  it('estados de busca, alvo, tremor e porta nova viram classes', () => {
    render([splitterGroup()]);
    fixture.componentRef.setInput('seeking', true);
    fixture.componentRef.setInput('hoverPortId', 'p2');
    fixture.componentRef.setInput('shakePortId', 'p3');
    fixture.componentRef.setInput('freshPortId', 'p4');
    fixture.detectChanges();
    expect(ports()[1].classList).toContain('is-hover');
    expect(ports()[1].classList).toContain('is-seeking');
    expect(ports()[0].classList).not.toContain('is-seeking');
    expect(ports()[2].classList).toContain('is-shake');
    expect(ports()[3].classList).toContain('is-fresh');
  });
});
