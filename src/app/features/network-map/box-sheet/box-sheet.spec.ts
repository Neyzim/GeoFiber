import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { of } from 'rxjs';
import { indexFibers } from '../../../core/network/box-interior';
import { MapElement } from '../../../core/network/map-element';
import { BoxSheetComponent } from './box-sheet';
import { BoxSheetStore } from './box-sheet-store';

function fakeStore(overrides: Record<string, unknown> = {}) {
  const empty = signal([]);
  return {
    state: signal('ready'),
    overview: signal({ box: { id: 'b1' } }),
    summary: signal('Nada foi registrado dentro desta caixa ainda.'),
    saving: signal(false),
    cables: empty,
    trays: empty,
    splices: empty,
    connectors: empty,
    splitters: signal([
      {
        id: 'sp1',
        ratio: 'RATIO_1_2',
        balanced: true,
        ports: [
          { id: 'in', portNumber: 1, direction: 'INPUT' },
          { id: 'o1', portNumber: 2, direction: 'OUTPUT' },
          { id: 'o2', portNumber: 3, direction: 'OUTPUT', servicePortId: 'sv1' },
        ],
      },
    ]),
    servicePorts: signal([
      { id: 'sv1', portNumber: 1, customerId: 'k1', splitterPortId: 'o2', status: 'OCCUPIED' },
    ]),
    customers: signal(new Map([['k1', { id: 'k1', name: 'Maria' }]])),
    fiberIndex: signal(new Map()),
    reload: vi.fn(),
    ...overrides,
  };
}

const BOX: MapElement = {
  key: 'box:b1',
  kind: 'box',
  id: 'b1',
  group: 'CTO',
  name: 'CAIXA-01',
  status: 'ACTIVE',
  position: { lat: 0, lng: 0 },
  details: [],
};

function render(
  group: MapElement['group'],
  overrides: Record<string, unknown> = {},
  canEdit: boolean | null = true,
  dialog?: { open: ReturnType<typeof vi.fn> },
): ComponentFixture<BoxSheetComponent> {
  TestBed.configureTestingModule({
    imports: [BoxSheetComponent],
    providers: [
      { provide: BoxSheetStore, useValue: fakeStore(overrides) },
      ...(dialog ? [{ provide: MatDialog, useValue: dialog }] : []),
    ],
  });
  const fixture = TestBed.createComponent(BoxSheetComponent);
  fixture.componentRef.setInput('box', { ...BOX, group } satisfies MapElement);
  if (canEdit !== null) fixture.componentRef.setInput('canEdit', canEdit);
  fixture.detectChanges();
  return fixture;
}

function text(fixture: ComponentFixture<BoxSheetComponent>): string {
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

function clickTab(fixture: ComponentFixture<BoxSheetComponent>, id: string): void {
  (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`[data-tab="${id}"]`)!.click();
  fixture.detectChanges();
}

function tabLabels(fixture: ComponentFixture<BoxSheetComponent>): string[] {
  return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('[role="tab"]')).map(
    (tab) => tab.textContent?.trim() ?? '',
  );
}

function selected(fixture: ComponentFixture<BoxSheetComponent>, id: string): string | null {
  return (fixture.nativeElement as HTMLElement)
    .querySelector(`[data-tab="${id}"]`)!
    .getAttribute('aria-selected');
}

// Primeira renderização com Material pode passar de 5 s com a suíte inteira rodando.
describe('BoxSheetComponent', { timeout: 20000 }, () => {
  it('Ver clientes afetados tem texto, fica na fileira de ações e emite impact', () => {
    const fixture = render('CTO');
    let emitted = 0;
    fixture.componentInstance.impact.subscribe(() => emitted++);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.sheet__quick-actions [data-impact]')!;
    expect(button.textContent).toContain('Ver clientes afetados');
    button.click();
    expect(emitted).toBe(1);
  });

  it('Ver fusões no topo emite openSplices', () => {
    const fixture = render('CTO');
    const opened = vi.fn();
    fixture.componentInstance.openSplices.subscribe(opened);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-action="ver-fusoes-topo"]')!;
    expect(button.textContent).toContain('Ver fusões');
    button.click();
    expect(opened).toHaveBeenCalled();
  });

  it('Rastrear sinal tem texto e emite trace', () => {
    const fixture = render('CTO');
    const traced = vi.fn();
    fixture.componentInstance.trace.subscribe(traced);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.sheet__quick-actions [data-trace-box]')!;
    expect(button.textContent).toContain('Rastrear sinal');
    button.click();
    expect(traced).toHaveBeenCalled();
  });

  it('o cabeçalho não tem mais os ícones de impacto e rastreio', () => {
    const root = render('CTO').nativeElement as HTMLElement;
    expect(root.querySelector('.sheet__header [data-impact]')).toBeNull();
    expect(root.querySelector('.sheet__header [data-trace-box]')).toBeNull();
  });

  it('Ver impacto no cabeçalho pede o impacto desta caixa', () => {
    const fixture = render('CTO');
    let emitted = 0;
    fixture.componentInstance.impact.subscribe(() => emitted++);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-impact]')!.click();
    expect(emitted).toBe(1);
  });

  it('Rastrear no cabeçalho emite o pedido de rastreio da caixa', () => {
    const fixture = render('CTO');
    let emitted = 0;
    fixture.componentInstance.trace.subscribe(() => emitted++);

    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-trace-box]')!.click();
    expect(emitted).toBe(1);
  });

  it('Rastrear em cada splitter emite o id dele', () => {
    const fixture = render('CEO');
    clickTab(fixture, 'splitters');
    let ids: string[] = [];
    fixture.componentInstance.traceSplitter.subscribe((id) => ids.push(id));

    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[data-trace-splitter]')!.click();
    expect(ids).toEqual(['sp1']);
  });

  it('opens a CTO on Resumo, without Fusões when there is no tray or connector', () => {
    const fixture = render('CTO');
    expect(tabLabels(fixture)).toEqual(['Resumo', 'Portas']);
    expect(selected(fixture, 'resumo')).toBe('true');

    clickTab(fixture, 'portas');
    const content = text(fixture);
    expect(content).toContain('Saída 1 → livre');
    expect(content).toContain('Saída 2 → Porta de atendimento 1 (Maria)');
    expect(content).toContain('Recebe sinal do Splitter 1:2 (balanceado), saída 2');
    expect(content).toContain('1/2 saídas em uso');
    expect(content).toContain('1/1 ocupadas');
  });

  it('CTO: "Saídas para clientes" vem ligado e vai no novo splitter; o nome mostra "· para clientes"', () => {
    const addSplitter = vi.fn();
    const fixture = render('CTO', { addSplitter });
    clickTab(fixture, 'portas');
    expect(text(fixture)).toContain('Saídas para clientes (cada saída vira uma porta)');
    expect(text(fixture)).toContain('Splitter 1:2 (balanceado) · para clientes');
    expect(text(fixture).toLowerCase()).not.toContain('conectorizado');
    const add = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Novo splitter'),
    )!;
    add.click();
    expect(addSplitter).toHaveBeenCalledWith('RATIO_1_8', true, true);
  });

  it('CTO: troca o tipo do splitter (saídas para clientes → fusões e de volta)', () => {
    const setSplitterType = vi.fn();
    const fixture = render('CTO', {
      setSplitterType,
      splitters: signal([
        { id: 'sp1', ratio: 'RATIO_1_2', balanced: true, connectorized: true, ports: [] },
        { id: 'sp2', ratio: 'RATIO_1_8', balanced: true, connectorized: false, ports: [] },
      ]),
    });
    clickTab(fixture, 'portas');
    const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('[data-splitter-type]'));
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['Trocar para fusões', 'Trocar para clientes']);
    buttons[0].click();
    buttons[1].click();
    expect(setSplitterType).toHaveBeenNthCalledWith(1, expect.objectContaining({ id: 'sp1' }), false);
    expect(setSplitterType).toHaveBeenNthCalledWith(2, expect.objectContaining({ id: 'sp2' }), true);
  });

  it('sem troca de tipo na CEO nem para quem só vê', () => {
    const ceo = render('CEO');
    clickTab(ceo, 'splitters');
    expect((ceo.nativeElement as HTMLElement).querySelector('[data-splitter-type]')).toBeNull();
    TestBed.resetTestingModule();
    const viewer = render('CTO', {}, false);
    clickTab(viewer, 'portas');
    expect((viewer.nativeElement as HTMLElement).querySelector('[data-splitter-type]')).toBeNull();
  });

  it('CEO: o novo splitter não é conectorizado', () => {
    const addSplitter = vi.fn();
    const fixture = render('CEO', { addSplitter });
    clickTab(fixture, 'splitters');
    expect(text(fixture)).not.toContain('Saídas para clientes');
    const add = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button')).find(
      (button) => button.textContent?.includes('Novo splitter'),
    )!;
    add.click();
    expect(addSplitter).toHaveBeenCalledWith('RATIO_1_8', true, false);
  });

  describe('splitter desbalanceado (RI-65)', () => {
    const unbalanced = (shares: (number | undefined)[]) =>
      signal([
        {
          id: 'sp1',
          ratio: 'RATIO_1_2',
          balanced: false,
          connectorized: false,
          ports: [
            { id: 'in', portNumber: 1, direction: 'INPUT' },
            { id: 'o1', portNumber: 2, direction: 'OUTPUT', sharePercent: shares[0], defaultAttenuationDb: shares[0] ? 10.5 : undefined },
            { id: 'o2', portNumber: 3, direction: 'OUTPUT', sharePercent: shares[1], attenuationDb: 1.2, fiberId: 'f9', fiberEnd: 'A' },
          ],
        },
      ]);
    const dialogReturning = (result: unknown) => ({ open: vi.fn(() => ({ afterClosed: () => of(result) })) });
    const el = (fixture: ComponentFixture<BoxSheetComponent>) => fixture.nativeElement as HTMLElement;

    it('nome com a proporção, porcentagem e perda de cada saída', () => {
      const fixture = render('CEO', { splitters: unbalanced([10, 90]) });
      clickTab(fixture, 'splitters');
      expect(text(fixture)).toContain('Splitter 1:2 10/90 (desbalanceado)');
      expect(text(fixture)).toContain('Saída 1 · 10% → livre');
      expect(text(fixture)).toContain('Perda 10,5 dB (padrão)');
      expect(text(fixture)).toContain('Perda 1,2 dB');
      expect(text(fixture)).not.toContain('Proporção das saídas não informada');
    });

    it('desbalanceado antigo: aviso e "Informar proporção" grava a escolhida', () => {
      const setSplitterShares = vi.fn();
      const dialog = dialogReturning([10, 90]);
      const fixture = render('CEO', { splitters: unbalanced([undefined, undefined]), setSplitterShares }, true, dialog);
      clickTab(fixture, 'splitters');
      expect(text(fixture)).toContain('Proporção das saídas não informada');
      el(fixture).querySelector<HTMLButtonElement>('[data-splitter-shares]')!.click();
      expect(dialog.open).toHaveBeenCalled();
      expect(setSplitterShares).toHaveBeenCalledWith(expect.objectContaining({ id: 'sp1' }), [10, 90]);
    });

    it('perda da saída: o diálogo grava o valor do fabricante, mantendo a porta', () => {
      const setSplitterPortLoss = vi.fn();
      const dialog = dialogReturning({ attenuationDb: 9.8 });
      const fixture = render('CEO', { splitters: unbalanced([10, 90]), setSplitterPortLoss }, true, dialog);
      clickTab(fixture, 'splitters');
      el(fixture).querySelectorAll<HTMLButtonElement>('[data-port-loss]')[1].click();
      expect(setSplitterPortLoss).toHaveBeenCalledWith('sp1', expect.objectContaining({ id: 'o2', fiberId: 'f9' }), 9.8);
    });

    it('quem só vê: aviso sem botões de proporção e de perda', () => {
      const fixture = render('CEO', { splitters: unbalanced([undefined, undefined]) }, false);
      clickTab(fixture, 'splitters');
      expect(text(fixture)).toContain('Proporção das saídas não informada');
      expect(el(fixture).querySelector('[data-splitter-shares]')).toBeNull();
      expect(el(fixture).querySelector('[data-port-loss]')).toBeNull();
    });

    it('novo splitter desbalanceado pede a porcentagem de cada saída', () => {
      const addSplitter = vi.fn();
      const fixture = render('CEO', { addSplitter });
      clickTab(fixture, 'splitters');
      const toggle = el(fixture).querySelector<HTMLButtonElement>('[data-new-balanced] button')!;
      toggle.click();
      fixture.detectChanges();
      const add = el(fixture).querySelector<HTMLButtonElement>('[data-action="novo-splitter"]')!;
      expect(el(fixture).querySelector('[data-customers-tip]')).toBeNull();
      const first = el(fixture).querySelector<HTMLInputElement>('[data-share-input="0"]')!;
      first.value = '30';
      first.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(add.disabled).toBe(true);
      el(fixture).querySelector<HTMLButtonElement>('[data-action="dividir-resto"]')!.click();
      fixture.detectChanges();
      add.click();
      expect(addSplitter).toHaveBeenCalledWith('RATIO_1_8', false, false, [30, ...Array(7).fill(10)]);
    });

    it('cabeçalho do splitter: nome e ocupação num bloco, botões em outro que pode descer de linha', () => {
      const fixture = render('CTO', { splitters: unbalanced([10, 90]) });
      clickTab(fixture, 'portas');
      const head = el(fixture).querySelector('.box__group-head')!;
      expect(head.querySelector('.box__group-titles strong')!.textContent).toContain('Splitter 1:2 10/90');
      expect(head.querySelector('.box__group-titles app-occupancy-badge')).not.toBeNull();
      expect(head.querySelectorAll('.box__group-actions button')).toHaveLength(4);
    });

    it('na CTO, desbalanceado para clientes mostra a sugestão', () => {
      const fixture = render('CTO');
      clickTab(fixture, 'portas');
      const toggle = el(fixture).querySelector<HTMLButtonElement>('[data-new-balanced] button')!;
      toggle.click();
      fixture.detectChanges();
      expect(el(fixture).querySelector('[data-customers-tip]')).not.toBeNull();
    });
  });

  it('gives a CEO Resumo, Fusões and Splitters, and no service ports', () => {
    const fixture = render('CEO');
    expect(tabLabels(fixture)).toEqual(['Resumo', 'Fusões', 'Splitters']);

    clickTab(fixture, 'splitters');
    expect(text(fixture)).not.toContain('Portas de atendimento');
  });

  it('does not show 0/0 in an empty box', () => {
    const fixture = render('CEO', { splitters: signal([]) });
    clickTab(fixture, 'fusoes');
    const content = text(fixture);
    expect(content).toContain('Nenhuma bandeja cadastrada');
    expect(content).toContain('Nenhuma ligação por conector.');
    expect(content).not.toContain('0/0');
  });

  it('summarizes the splices and opens the splice screen instead of listing them', () => {
    const fixture = render('CEO', {
      trays: signal([
        { id: 't1', trayNumber: 1, capacity: 12, usedPositions: 1 },
        { id: 't2', trayNumber: 2, capacity: 12, usedPositions: 0 },
      ]),
      splices: signal([{ id: 's1', trayNumber: 1, positionNumber: 1, inputFiberId: 'f1', outputFiberId: 'f2' }]),
    });
    const opened = vi.fn();
    fixture.componentInstance.openSplices.subscribe(opened);

    clickTab(fixture, 'fusoes');
    const root = fixture.nativeElement as HTMLElement;
    expect(text(fixture)).toContain('1 fusão em 2 bandejas');
    expect(text(fixture)).not.toContain('Nova fusão');
    expect(root.querySelectorAll('.box__splice app-diagram-line').length).toBe(0);

    root.querySelector<HTMLElement>('[data-action="ver-fusoes"]')!.click();
    expect(opened).toHaveBeenCalled();
  });

  it('offers "Ver fusões" on the Resumo of a CTO without trays', () => {
    const fixture = render('CTO');
    const button = (fixture.nativeElement as HTMLElement).querySelector('[data-action="ver-fusoes"]');
    expect(button?.textContent).toContain('Ver fusões');
  });

  it('draws one diagram line per connector, naming a fiber from another cable', () => {
    const fixture = render('CEO', {
      connectors: signal([{ id: 'k1', type: 'CONNECTOR', fiberAId: 'f1', fiberBId: 'zz' }]),
      fiberIndex: signal(
        indexFibers([
          {
            cableId: 'c1',
            name: 'CABO-01',
            fibers: [{ id: 'f1', tubeNumber: 1, tubeColor: 'GREEN', numberInTube: 3, color: 'WHITE' }],
          },
        ]),
      ),
    });

    clickTab(fixture, 'fusoes');
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('app-diagram-line').length).toBe(1);
    const content = text(fixture);
    expect(content).toContain('CABO-01');
    expect(content).toContain('Fibra de outro cabo');
    expect(content).toContain('Conector');
  });

  it('shows the unifilar line at the top', () => {
    const fixture = render('CTO', {
      cables: signal([
        { cableId: 'c1', name: 'CABO-01', attachmentRole: 'END', fiberCapacity: 12 },
        { cableId: 'c2', name: 'CABO-02', attachmentRole: 'START', fiberCapacity: 6 },
      ]),
    });

    const group = (fixture.nativeElement as HTMLElement).querySelector(
      'app-unifilar-summary [role="group"]',
    );
    const label = group?.getAttribute('aria-label') ?? '';
    expect(label).toContain('Chega: CABO-01 · 12 fibras');
    expect(label).toContain('Sai: CABO-02 · 6 fibras');
  });

  it('goes back to Resumo when another box is opened', () => {
    const fixture = render('CTO');
    clickTab(fixture, 'portas');
    expect(selected(fixture, 'portas')).toBe('true');

    fixture.componentRef.setInput('box', { ...BOX, id: 'b2', key: 'box:b2' } satisfies MapElement);
    fixture.detectChanges();
    expect(selected(fixture, 'resumo')).toBe('true');
  });

  it('shows the port status as a colored dot, not colored text', () => {
    const fixture = render('CTO');
    clickTab(fixture, 'portas');

    const chip = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.sheet__chip')!;
    expect(chip.style.getPropertyValue('--gf-chip-color')).not.toBe('');
    expect(chip.style.color).toBe('');
  });

  it('sem canEdit informado, não oferece edição (padrão seguro, RI-53)', () => {
    const root = render('CTO', {}, null).nativeElement as HTMLElement;
    expect(root.querySelector('button[aria-label="Editar dados"]')).toBeFalsy();
  });

  it('turns "Editar dados" into an icon button shown only when editing is allowed', () => {
    const fixture = render('CTO');
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('button[aria-label="Editar dados"]')).toBeTruthy();

    fixture.componentRef.setInput('canEdit', false);
    fixture.detectChanges();
    expect(root.querySelector('button[aria-label="Editar dados"]')).toBeFalsy();
  });

  it('"Mais ações" → "Excluir" pede a exclusão da caixa; sem permissão, não há o menu', async () => {
    const fixture = render('CTO');
    let removed = 0;
    fixture.componentInstance.remove.subscribe(() => removed++);
    await clickMenuItem(fixture, 'excluir');
    expect(removed).toBe(1);

    fixture.componentRef.setInput('canEdit', false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).querySelector('button[aria-label="Mais ações"]')).toBeFalsy();
  });

  it('com canSeeHistory e sem canEdit, o menu oferece só Ver histórico e emite history', async () => {
    const fixture = (() => { const f = render('CTO', {}, false); f.componentRef.setInput('canSeeHistory', true); f.detectChanges(); return f; })();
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
    const fixture = render('CTO', {}, true);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Mais ações"]')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[data-action="historico"]')).toBeFalsy();
    expect(document.querySelector('[data-action="excluir"]')).toBeTruthy();
  });
});

async function clickMenuItem(fixture: ComponentFixture<unknown>, action: string): Promise<void> {
  (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button[aria-label="Mais ações"]')!.click();
  fixture.detectChanges();
  await fixture.whenStable();
  document.querySelector<HTMLElement>(`[data-action="${action}"]`)!.click();
  fixture.detectChanges();
}
