import { TestBed } from '@angular/core/testing';
import { CsvDownloadService } from './csv-download';

describe('CsvDownloadService', () => {
  it('baixa o texto como arquivo .csv e libera o endereço temporário', () => {
    const create = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    TestBed.inject(CsvDownloadService).save('ocupacao.csv', '﻿a;b');
    const blob = (create.mock.calls[0] as unknown[])[0] as Blob;
    expect(blob.type).toBe('text/csv;charset=utf-8');
    const anchor = click.mock.instances[0] as unknown as HTMLAnchorElement;
    expect(anchor.download).toBe('ocupacao.csv');
    expect(anchor.href).toBe('blob:x');
    expect(revoke).toHaveBeenCalledWith('blob:x');
    click.mockRestore();
  });
});
