import { popupPan } from './popup-pan';

// Área livre do mapa: 1000 × 600 a partir de (60, 80) — sem barra superior, ferramentas e ficha.
const view = { left: 60, top: 80, width: 1000, height: 600 };
// Centro da área livre: (560, 380).

describe('popupPan', () => {
  it('balão já no centro da área livre: não mexe', () => {
    expect(popupPan({ left: 460, top: 330, width: 200, height: 100 }, view)).toEqual({ x: 0, y: 0 });
  });

  it('balão saindo pelo topo: desloca para o centro (panBy recebe a diferença)', () => {
    // Centro do balão em (560, 0): precisa descer 380 px → o mapa anda -380 em y.
    expect(popupPan({ left: 460, top: -150, width: 200, height: 300 }, view)).toEqual({ x: 0, y: -380 });
  });

  it('balão à direita, sob a ficha: traz para o centro', () => {
    expect(popupPan({ left: 1200, top: 330, width: 200, height: 100 }, view)).toEqual({ x: 740, y: 0 });
  });

  it('balão mais alto que a área livre: alinha o topo do balão ao topo da área', () => {
    expect(popupPan({ left: 460, top: 20, width: 200, height: 800 }, view)).toEqual({ x: 0, y: -60 });
  });

  it('diferenças de poucos pixels não mexem o mapa (evita tremida)', () => {
    expect(popupPan({ left: 462, top: 333, width: 200, height: 100 }, view)).toEqual({ x: 0, y: 0 });
  });
});
