import { Injectable } from '@angular/core';

/** Baixa um texto CSV como arquivo, pelo próprio navegador (sem passar pelo servidor). */
@Injectable({ providedIn: 'root' })
export class CsvDownloadService {
  save(filename: string, csv: string): void {
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  }
}
