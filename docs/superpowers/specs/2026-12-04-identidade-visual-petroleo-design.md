# Identidade visual Petróleo — Etapa 2 (design)

Origem: `Refactor_Interface.md`, Etapa 2 (Impeccable). Continua `2026-12-03-interface-principal-design.md`
(§0.4 e §7). Modo da superfície: **Operar** — a marca aparece na precisão dos detalhes, não em enfeite.

## Intenção

A entrega 1 deixou a navegação clara, mas os botões ainda eram o botão padrão do Material, com
contorno cinza, e o verde da marca se confundia com o verde de situação "normal". A Etapa 2 dá à
interface uma identidade própria em Petróleo e deixa o verde só para dizer que algo está funcionando.

## Decisões do dono (2026-12-04)

- **Paleta Petróleo**, 7 tons: `#0B2B2E` `#11444A` `#165E66` `#1C7A83` `#4FA3A8` `#A9D6D6` `#EAF6F5`,
  fácil de trocar.
- **Botões: opção A, Tonal** (comparada com "Contorno firme" e "Pílula" numa página de protótipo):
  - **Principal:** sólido petróleo, cantos de 8px, peso 600.
  - **Secundário:** fundo petróleo bem claro, sem borda, texto petróleo escuro.
  - **Terciário** (cancelar/voltar): só texto petróleo.
- **Fonte:** continua IBM Plex Sans + Plex Mono; arruma-se a hierarquia. O Unifilar também usa a Plex.

## Abordagens consideradas (botões)

| | Abordagem | Troca | Situação |
|---|---|---|---|
| A | Tonal | Mais distante do Material padrão; hierarquia clara | **Escolhida** |
| B | Contorno firme | Muda pouco; continua parecendo o Material | Descartada |
| C | Pílula | Mais "app", menos técnico; destoa do Unifilar de cantos retos | Descartada |

## Como fica

**Cores (`src/theme/_tokens.scss`):**

- `--gf-brand-1…7` recebem os 7 hex. É o único lugar a mudar numa troca de paleta.
- **Tokens semânticos:**
  - `--gf-accent`: claro `brand-3`, escuro `brand-5`.
  - `--gf-on-accent`: branco no claro, `brand-1` no escuro.
  - `--gf-accent-soft`: `brand-7` com um toque de `brand-6` no claro, `brand-2` no escuro.
  - `--gf-on-accent-soft`: `brand-2` no claro, `brand-6` no escuro.
- **Contrastes:**
  - `brand-3` sobre branco: 7,4:1.
  - `brand-5` sobre a superfície escura: cerca de 5:1.
  - Texto `brand-1` sobre `brand-5`: cerca de 5:1.
- `--gf-status-*` **não mudam**: o verde é situação, não marca. O Unifilar (`--gf-unifilar-*`, `--gf-fiber-*`)
  fica congelado.
- Tema Material: `primary: mat.$cyan-palette` (matiz perto do petróleo) para os tokens derivados que
  não sobrescrevemos.

**Botões (globais, `styles.scss` + `material-overrides`):**

- Cantos de 8px em todos os botões de texto.
- `mat-flat-button` → principal (peso 600).
- `mat-stroked-button` → secundário tonal: fundo `--gf-accent-soft`, borda transparente, texto
  `--gf-on-accent-soft`, peso 500. Desabilitado: fundo neutro, sem cor.
- `mat-button` → terciário (texto `--gf-accent`).

Nenhum template muda: a hierarquia já está nas escolhas de `flat`/`stroked`/`text`.

**Tipografia (sobrescreve a escala `--mat-sys-*` em `material-overrides`):**

| Token | Antes (M3) | Agora |
|---|---|---|
| `headline-small` (título de janela) | 24/32 400 | 20/28 600 |
| `title-large` | 22/28 400 | 20/28 600 |
| `title-medium` (nome na ficha) | 16/24 500 | 17/24 600 |
| `title-small` (seção) | 14/20 500 | 14/20 600 |
| `body-small` (dicas, situação) | 12/16 400 | 13/18 400 (leitura na rua, no celular) |
| `label-medium` | 12/16 500, tracking 0.5px | 12/16 500, tracking 0.2px |

O corpo (`body-medium`, 14/20) não muda.

**Barra superior e superfícies do navegador:**

- Fundo da barra com leve tom petróleo (`--gf-chrome-tint`) para se separar das fichas brancas.
- Logo em `brand-2`.
- Seleção de texto em `brand-6`/`brand-1`.
- Cursor de texto (`caret-color`) em `--gf-accent`.
- Barra de rolagem fina em tons da interface.

## Fora de escopo

- Desenho do Unifilar.
- Cores dos cabos no mapa (entrega 2, `--gf-map-cable-*`).
- Ícones por grupo.
- Animações (Etapa 3).

## Riscos

- Um `mat-stroked-button` usado sobre fundo colorido pode ficar com pouco contraste.
- O peso 600 nos títulos pode alongar nomes longos.

Os dois são conferidos no navegador.
