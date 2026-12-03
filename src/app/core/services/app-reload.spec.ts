import { TestBed } from '@angular/core/testing';
import { AppReload } from './app-reload';

describe('AppReload', () => {
  it('carrega o endereço do zero pelo location do documento', () => {
    const assign = vi.fn();
    const reload = TestBed.inject(AppReload);
    reload.useLocation({ assign } as unknown as Location);
    reload.to('/');
    expect(assign).toHaveBeenCalledWith('/');
  });
});
