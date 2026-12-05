import { DRAG_THRESHOLD, DragTracker } from './drag-tracker';

describe('DragTracker', () => {
  it('começar e soltar sem mexer é toque', () => {
    const tracker = new DragTracker<string>();
    tracker.start('a', 10, 10);
    expect(tracker.active).toBe('a');
    expect(tracker.end()).toEqual({ kind: 'tap', payload: 'a', x: 10, y: 10 });
    expect(tracker.active).toBeNull();
  });

  it('mexer até 6 px ainda é toque (deixa a coluna rolar)', () => {
    expect(DRAG_THRESHOLD).toBe(6);
    const tracker = new DragTracker<string>();
    tracker.start('a', 0, 0);
    tracker.move(3, 4);
    expect(tracker.dragging).toBe(false);
    expect(tracker.end()?.kind).toBe('tap');
  });

  it('passar de 6 px vira arrasto e solta na última posição', () => {
    const tracker = new DragTracker<string>();
    tracker.start('a', 0, 0);
    tracker.move(7, 0);
    expect(tracker.dragging).toBe(true);
    tracker.move(2, 1);
    expect(tracker.dragging).toBe(true);
    expect([tracker.x, tracker.y]).toEqual([2, 1]);
    expect(tracker.end()).toEqual({ kind: 'drop', payload: 'a', x: 2, y: 1 });
  });

  it('cancelar e soltar sem começar não devolvem nada', () => {
    const tracker = new DragTracker<string>();
    expect(tracker.end()).toBeNull();
    tracker.start('a', 0, 0);
    tracker.move(20, 0);
    tracker.cancel();
    expect(tracker.dragging).toBe(false);
    expect(tracker.end()).toBeNull();
  });
});
