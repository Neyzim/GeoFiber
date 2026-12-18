import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SplitterRatio } from '../../core/api/api-types';
import { SplitterSharesFieldComponent } from './splitter-shares-field';

@Component({
  imports: [SplitterSharesFieldComponent],
  template: `<app-splitter-shares-field [ratio]="ratio()" [toCustomers]="toCustomers()" [(shares)]="shares" />`,
})
class HostComponent {
  readonly ratio = signal<SplitterRatio>('RATIO_1_2');
  readonly shares = signal<(number | null)[]>([]);
  readonly toCustomers = signal(false);
}

describe('SplitterSharesFieldComponent', { timeout: 20000 }, () => {
  function render(ratio: SplitterRatio = 'RATIO_1_2', shares: (number | null)[] = []) {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.ratio.set(ratio);
    fixture.componentInstance.shares.set(shares);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, el, host: fixture.componentInstance };
  }

  it('1:2 começa em 10/90, com a saída 1 menor', () => {
    const { el, host } = render();
    expect(host.shares()).toEqual([10, 90]);
    const preset = el.querySelector<HTMLSelectElement>('[data-share-preset]')!;
    expect(Array.from(preset.options).map((o) => o.textContent?.trim())).toContain('10/90');
    expect(el.textContent).toContain('Saída 1 · 10% · Saída 2 · 90%');
  });

  it('1:2: escolher da lista e digitar "outra"', () => {
    const { el, fixture, host } = render();
    const preset = el.querySelector<HTMLSelectElement>('[data-share-preset]')!;
    preset.value = '20';
    preset.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(host.shares()).toEqual([20, 80]);

    preset.value = 'outra';
    preset.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const other = el.querySelector<HTMLInputElement>('[data-share-other]')!;
    other.value = '7.5';
    other.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(host.shares()).toEqual([7.5, 92.5]);
  });

  it('1:2 com proporção fora da lista abre em "outra"', () => {
    const { el } = render('RATIO_1_2', [3, 97]);
    expect(el.querySelector<HTMLSelectElement>('[data-share-preset]')!.value).toBe('outra');
    expect(el.querySelector<HTMLInputElement>('[data-share-other]')!.value).toBe('3');
  });

  it('outras divisões: uma porcentagem por saída, com o erro até somar 100', () => {
    const { el, fixture, host } = render('RATIO_1_4');
    const inputs = Array.from(el.querySelectorAll<HTMLInputElement>('[data-share-input]'));
    expect(inputs).toHaveLength(4);
    expect(host.shares()).toEqual([25, 25, 25, 25]);
    [10, 20, 30, 30].forEach((value, i) => {
      inputs[i].value = String(value);
      inputs[i].dispatchEvent(new Event('input'));
    });
    fixture.detectChanges();
    expect(host.shares()).toEqual([10, 20, 30, 30]);
    expect(el.textContent).toContain('As porcentagens somam 90%; precisam somar 100%.');
    inputs[3].value = '40';
    inputs[3].dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.textContent).not.toContain('precisam somar');
  });

  function type(el: HTMLElement, index: number, value: string) {
    const input = el.querySelector<HTMLInputElement>(`[data-share-input="${index}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  it('avisa enquanto todas as saídas estão iguais', () => {
    const { el, fixture } = render('RATIO_1_4');
    expect(el.textContent).toContain('Todas as saídas estão iguais');
    type(el, 0, '40');
    fixture.detectChanges();
    expect(el.textContent).not.toContain('Todas as saídas estão iguais');
  });

  it('"Dividir o resto igualmente" mantém a saída mudada', () => {
    const { el, fixture, host } = render('RATIO_1_4');
    const rest = el.querySelector<HTMLButtonElement>('[data-action="dividir-resto"]')!;
    expect(rest.disabled).toBe(true);
    type(el, 0, '40');
    fixture.detectChanges();
    expect(rest.disabled).toBe(false);
    rest.click();
    fixture.detectChanges();
    expect(host.shares()).toEqual([40, 20, 20, 20]);
    expect(el.querySelector('[role="alert"]')).toBeNull();
  });

  it('saída apagada volta a fazer parte do resto', () => {
    const { el, fixture, host } = render('RATIO_1_4');
    type(el, 0, '40');
    type(el, 1, '10');
    type(el, 1, '');
    fixture.detectChanges();
    expect(el.textContent).toContain('Preencha a porcentagem de cada saída.');
    el.querySelector<HTMLButtonElement>('[data-action="dividir-resto"]')!.click();
    expect(host.shares()).toEqual([40, 20, 20, 20]);
  });

  it('saídas para clientes: sugere o 1:2 ligado num balanceado, menos no próprio 1:2', () => {
    const { el, fixture, host } = render('RATIO_1_8');
    expect(el.querySelector('[data-customers-tip]')).toBeNull();
    host.toCustomers.set(true);
    fixture.detectChanges();
    expect(el.querySelector('[data-customers-tip]')!.textContent).toContain('1:8 balanceado');
    host.ratio.set('RATIO_1_2');
    fixture.detectChanges();
    expect(el.querySelector('[data-customers-tip]')).toBeNull();
  });

  it('trocar a divisão recomeça as porcentagens', () => {
    const { fixture, host } = render('RATIO_1_4', [10, 20, 30, 40]);
    expect(host.shares()).toEqual([10, 20, 30, 40]);
    fixture.componentInstance.ratio.set('RATIO_1_2');
    fixture.detectChanges();
    expect(host.shares()).toEqual([10, 90]);
  });
});
