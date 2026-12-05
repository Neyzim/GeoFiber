/** Distância (px) a partir da qual o gesto deixa de ser toque e vira arrasto. */
export const DRAG_THRESHOLD = 6;

export interface DragEnd<T> {
  kind: 'tap' | 'drop';
  payload: T;
  x: number;
  y: number;
}

/**
 * Estado de um arrasto por ponteiro (RI-52), sem Angular: separa toque de arrasto (até 6 px é
 * toque, para o dedo ainda rolar a lista) e guarda a última posição. Quem usa liga nos eventos
 * `pointerdown/move/up` e na captura do ponteiro.
 */
export class DragTracker<T> {
  private payload: T | null = null;
  private startX = 0;
  private startY = 0;
  private lastX = 0;
  private lastY = 0;
  private moved = false;

  get active(): T | null {
    return this.payload;
  }

  get dragging(): boolean {
    return this.payload !== null && this.moved;
  }

  get x(): number {
    return this.lastX;
  }

  get y(): number {
    return this.lastY;
  }

  start(payload: T, x: number, y: number): void {
    this.payload = payload;
    this.startX = this.lastX = x;
    this.startY = this.lastY = y;
    this.moved = false;
  }

  move(x: number, y: number): void {
    if (this.payload === null) return;
    this.lastX = x;
    this.lastY = y;
    if (!this.moved && Math.hypot(x - this.startX, y - this.startY) > DRAG_THRESHOLD) {
      this.moved = true;
    }
  }

  end(): DragEnd<T> | null {
    if (this.payload === null) return null;
    const result: DragEnd<T> = { kind: this.moved ? 'drop' : 'tap', payload: this.payload, x: this.lastX, y: this.lastY };
    this.cancel();
    return result;
  }

  cancel(): void {
    this.payload = null;
    this.moved = false;
  }
}
