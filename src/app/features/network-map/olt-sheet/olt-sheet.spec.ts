import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { indexFibers } from '../../../core/network/box-interior';
import { groupPortsBySlot } from '../../../core/network/olt-ports';
import { MapElement } from '../../../core/network/map-element';
import { OltSheetComponent } from './olt-sheet';
import { OltSheetStore } from './olt-sheet-store';

const ports = [
  { id: 'p1', slotNumber: 1, portNumber: 1, status: 'FREE' as const },
  { id: 'p2', slotNumber: 1, portNumber: 2, status: 'OCCUPIED' as const, fiberId: 'f1' },
];

const olt: MapElement = {
  key: 'olt:o1',
  kind: 'olt',
  id: 'o1',
  group: 'olt',
  name: 'OLT-CENTRO',
  status: 'ACTIVE',
  position: { lat: 0, lng: 0 },
  details: [],
};

function render(canEdit: boolean | null = true, portList: typeof ports = ports): ComponentFixture<OltSheetComponent> {
  TestBed.configureTestingModule({
    imports: [OltSheetComponent],
    providers: [
      {
        provide: OltSheetStore,
        useValue: {
          state: signal('ready'),
          saving: signal(false),
          batchProgress: signal(null),
          summary: signal('Esta OLT tem 2 portas PON (1 em uso). 1 cabo sai dela.'),
          slots: signal(groupPortsBySlot(portList)),
          ports: signal(portList),
          cables: signal([
            { cableId: 'c1', name: 'CABO-01', role: 'FEEDER', attachmentRole: 'START', fiberCapacity: 12 },
          ]),
          fiberIndex: signal(
            indexFibers([
              {
                cableId: 'c1',
                name: 'CABO-01',
                fibers: [{ id: 'f1', tubeNumber: 1, numberInTube: 1, tubeColor: 'GREEN', color: 'GREEN' }],
              },
            ]),
          ),
          reload: vi.fn(),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(OltSheetComponent);
  fixture.componentRef.setInput('olt', olt);
  if (canEdit !== null) fixture.componentRef.setInput('canEdit', canEdit);
  fixture.detectChanges();
  return fixture;
}

function text(fixture: ComponentFixture<OltSheetComponent>): string {
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

function clickTab(fixture: ComponentFixture<OltSheetComponent>, id: string): void {
  (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`[data-tab="${id}"]`)!.click();
  fixture.detectChanges();
}

// Primeira renderização com Material pode passar de 5 s com a suíte inteira rodando.
describe('OltSheetComponent', { timeout: 20000 }, () => {
  it('Ver clientes afetados tem texto, fica fora do cabeçalho e emite impact', () => {
    const fixture = render();
    const root = fixture.nativeElement as HTMLElement;
    let emitted = 0;
    fixture.componentInstance.impact.subscribe(() => emitted++);
    const button = root.querySelector<HTMLElement>('.sheet__quick-actions [data-impact]')!;
    expect(button.textContent).toContain('Ver clientes afetados');
    expect(root.querySelector('.sheet__header [data-impact]')).toBeNull();
    button.click();
    expect(emitted).toBe(1);
  });

  it('Ver impacto no cabeçalho pede o impacto desta OLT, mesmo sem clientes', () => {
    const fixture = render();
    let emitted = 0;
    fixture.componentInstance.impact.subscribe(() => emitted++);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-impact]')!.click();
    expect(emitted).toBe(1);
  });

  it('shows the Resumo and Portas PON tabs', () => {
    const fixture = render();
    const labels = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('[role="tab"]'),
    ).map((tab) => tab.textContent?.trim());
    expect(labels).toEqual(['Resumo', 'Portas PON']);
  });

  it('opens on Resumo with the summary and the cables that leave the OLT', () => {
    const fixture = render();
    expect(text(fixture)).toContain('Esta OLT tem 2 portas PON (1 em uso).');
    expect(text(fixture)).toContain('CABO-01');
    expect(text(fixture)).not.toContain('Nada ligado');
  });

  it('shows the unifilar line with the OLT as the signal source', () => {
    const fixture = render();
    const unifilar = (fixture.nativeElement as HTMLElement).querySelector('app-unifilar-summary')!;
    expect(unifilar.textContent).toContain('Origem do sinal');
    expect(unifilar.querySelector('[role="group"]')!.getAttribute('aria-label')).toContain('Sai: CABO-01');
  });

  it('lists the PON ports by slot with occupancy and what each one feeds', () => {
    const fixture = render();
    clickTab(fixture, 'portas');
    const content = text(fixture);
    expect(content).toContain('Placa 1');
    expect(content).toContain('1/2 ocupadas');
    expect(content).toContain('PON 1');
    expect(content).toContain('Nada ligado');
    expect(content).toContain('Envia sinal por CABO-01, tubo 1 (Verde), fibra 1 (Verde)');
  });

  it('a porta ligada a uma fibra pede o caminho dessa fibra; a livre não tem o botão', () => {
    const fixture = render();
    clickTab(fixture, 'portas');
    let fibers: string[] = [];
    fixture.componentInstance.tracePort.subscribe((id) => fibers.push(id));

    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[data-trace-port]'),
    );
    expect(buttons.length).toBe(1);
    buttons[0].click();
    expect(fibers).toEqual(['f1']);
  });

  it('a porta ligada pede os clientes afetados por ela; a livre não tem o botão', () => {
    const fixture = render();
    clickTab(fixture, 'portas');
    const ports: string[] = [];
    fixture.componentInstance.impactPort.subscribe((id) => ports.push(id));
    const buttons = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[data-impact-port]'),
    );
    expect(buttons.length).toBe(1);
    expect(buttons[0].getAttribute('aria-label')).toBe('Ver clientes afetados por esta porta');
    buttons[0].click();
    expect(ports).toEqual(['p2']);
  });

  it('porta sem id não oferece os clientes afetados (não há o que consultar)', () => {
    const fixture = render(true, [{ slotNumber: 1, portNumber: 3, status: 'OCCUPIED' as const, fiberId: 'f1' }] as typeof ports);
    clickTab(fixture, 'portas');
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('[data-trace-port]').length).toBe(1);
    expect(root.querySelectorAll('[data-impact-port]').length).toBe(0);
  });

  it('o visualizador também vê os clientes afetados da porta (só leitura, RI-53)', () => {
    const fixture = render(null);
    clickTab(fixture, 'portas');
    expect((fixture.nativeElement as HTMLElement).querySelectorAll('[data-impact-port]').length).toBe(1);
  });

  it('sem canEdit informado, não oferece edição (padrão seguro, RI-53)', () => {
    const root = render(null).nativeElement as HTMLElement;
    expect(root.querySelector('button[aria-label="Editar dados"]')).toBeFalsy();
    expect(root.querySelector('button[aria-label="Mais ações"]')).toBeFalsy();
  });

  it('"Mais ações" → "Excluir" pede a exclusão da OLT; sem permissão, não há o menu', async () => {
    const fixture = render();
    fixture.componentRef.setInput('canEdit', true);
    fixture.detectChanges();
    let removed = 0;
    fixture.componentInstance.remove.subscribe(() => removed++);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Mais ações"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    document.querySelector<HTMLElement>('[data-action="excluir"]')!.click();
    expect(removed).toBe(1);

    fixture.componentRef.setInput('canEdit', false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('button[aria-label="Mais ações"]')).toBeFalsy();
  });

  it('returns to Resumo when another OLT is selected', () => {
    const fixture = render();
    clickTab(fixture, 'portas');
    fixture.componentRef.setInput('olt', { ...olt, id: 'o2', key: 'olt:o2' });
    fixture.detectChanges();
    const resumo = (fixture.nativeElement as HTMLElement).querySelector('[data-tab="resumo"]')!;
    expect(resumo.getAttribute('aria-selected')).toBe('true');
  });

  it('com canSeeHistory e sem canEdit, o menu oferece só Ver histórico e emite history', async () => {
    const fixture = (() => { const f = render(false); f.componentRef.setInput('canSeeHistory', true); f.detectChanges(); return f; })();
    const emitted = vi.fn();
    fixture.componentInstance.history.subscribe(emitted);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Mais ações"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[data-action="excluir"]')).toBeFalsy();
    document.querySelector<HTMLElement>('[data-action="historico"]')!.click();
    expect(emitted).toHaveBeenCalled();
  });

  it('sem canSeeHistory, não oferece Ver histórico', async () => {
    const fixture = render(true);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Mais ações"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[data-action="historico"]')).toBeFalsy();
    expect(document.querySelector('[data-action="excluir"]')).toBeTruthy();
  });
});

describe('OltSheetComponent links board', { timeout: 20000 }, () => {
  it('Portas PON leva ao quadro de ligações em vez do formulário', () => {
    const fixture = render();
    let emitted = 0;
    fixture.componentInstance.openLinks.subscribe(() => emitted++);
    clickTab(fixture, 'portas');
    const root = fixture.nativeElement as HTMLElement;
    const button = root.querySelector<HTMLElement>('[data-action="ligacoes"]')!;
    expect(button.textContent).toContain('Ligar fibras às portas');
    button.click();
    expect(emitted).toBe(1);
    root.querySelector<HTMLElement>('[aria-label="Mais ações"]')!.click();
    fixture.detectChanges();
    expect(document.body.textContent).not.toContain('Ligar fibra…');
    expect(document.body.textContent).not.toContain('Trocar fibra…');
  });

  it('quem só vê também abre o quadro, para consultar', () => {
    const fixture = render(false);
    clickTab(fixture, 'portas');
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-action="ligacoes"]')!;
    expect(button.textContent).toContain('Ver ligações');
  });
});
