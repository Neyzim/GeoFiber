/**
 * Silhueta de cada tipo no mapa (RI-67), inspirada no equipamento real. Um só `path` em 24×24, para
 * preencher com `fill-rule="evenodd"`: os recortes deixam ver a cor do tipo (`network-catalog`).
 */
import { ElementGroup } from './network-catalog';

export const ELEMENT_ICONS: Readonly<Record<ElementGroup, string>> = {
  /** Central: gabinete com as placas na vertical e as luzes embaixo. */
  olt: 'M3 2.5h18A1.5 1.5 0 0 1 22.5 4v16a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 20V4A1.5 1.5 0 0 1 3 2.5zM4.2 5v9.5h2.6V5zM8.5 5v9.5h2.6V5zM12.9 5v9.5h2.6V5zM17.2 5v9.5h2.6V5zM4.2 17v2h2.6v-2zM8.5 17v2h2.6v-2zM12.9 17v2h6.9v-2z',
  /** Caixa em pé: dobradiça à esquerda, travas em cima e à direita, saída dos cabos embaixo. */
  CTO: 'M3 2h2.2v4.4H3zM3 7.6h2.2V12H3zM3 13.2h2.2v4.4H3zM6.4 2H8V.8h3V2h3V.8h3V2h.6A2.4 2.4 0 0 1 20 4.4V5h1.4v3.2H20v4h1.4v3.2H20v1.2a2.4 2.4 0 0 1-2.4 2.4H6.4z M8.6 4.4v1.3h8.9V17h1.3V4.4z M9.2 20h7.6v1.2a2 2 0 0 1-2 2h-3.6a2 2 0 0 1-2-2z',
  /** Cilindro em pé, com nervuras, o anel de fechamento e as entradas de cabo embaixo. */
  CEO: 'M7 3.4Q7 .4 12 .4T17 3.4V14.6H7z M8.6 4h6.8v1H8.6z M8.6 6.4h6.8v1H8.6z M8.6 8.8h6.8v1H8.6z M8.6 11.2h6.8v1H8.6z M5.8 15.3h12.4a.8.8 0 0 1 .8.8v1.2a.8.8 0 0 1-.8.8H5.8a.8.8 0 0 1-.8-.8v-1.2a.8.8 0 0 1 .8-.8z M6.4 18.8h2.9v3.4H6.4z M10.5 18.8h3v4.8h-3z M14.7 18.8h2.9v3.4h-2.9z',
  /** Gaveta de rack: baixa e larga, com as abas e a fileira de conectores. */
  DIO: 'M4.4 5.6h15.2l3 2.6H1.4zM0 9.2h24v9.4H0zM1.1 12.6v2.6h1.2v-2.6zM21.7 12.6v2.6h1.2v-2.6zM4 11.4v5h2.4v-5zM7.4 11.4v5h2.4v-5zM10.8 11.4v5h2.4v-5zM14.2 11.4v5h2.4v-5zM17.6 11.4v5H20v-5z',
  /** Casa do assinante. */
  customer: 'M12 2.2 23 12h-3v9.2a.8.8 0 0 1-.8.8H4.8a.8.8 0 0 1-.8-.8V12H1zM9.8 14v8h4.4v-8z',
};
