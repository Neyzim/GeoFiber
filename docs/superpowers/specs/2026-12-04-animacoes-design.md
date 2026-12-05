# Animações da interface — Etapa 3 (design)

Origem: `Refactor_Interface.md`, Etapa 3 (habilidades de animação do Emil Kowalski). Fonte das escolhas:
`emil:find-animation-opportunities`, feita sobre a interface principal (RI-46) e a identidade Petróleo (RI-47).

## Intenção

O GeoFiber é um app de operação usado o dia todo. Por isso a regra é a contenção: o movimento só entra
onde evita uma troca brusca ou mostra de onde algo veio. Nada anima por estilo.

## O que anima (aprovado no filtro)

| # | Onde | Para quê | Movimento |
|---|---|---|---|
| 1 | Fichas (caixa, cabo, OLT, cliente, rastreio, impacto), legenda, painel de camadas | Evitar troca brusca; no celular, a gaveta vem de baixo | Entrada com `@starting-style` na tag do componente. Computador: `opacity 0` + `translate 12px 0` → no lugar, 200ms `--gf-ease-out`. Celular: `translate 0 32px`, 260ms `--gf-ease-drawer`. Saída instantânea (alta frequência). |
| 2 | Gaveta do celular (`appSheetDrag`) | Mostrar para onde a gaveta foi; responder ao gesto | Puxão rápido para baixo (> 0,11 px/ms) também fecha. Ao fechar, a gaveta desliza para fora (`translate 0 100%`, 220ms `--gf-ease-drawer`) e só então emite `sheetDismiss`. |
| 3 | Faixa "Criar …" | Avisar que a criação começou | Entrada de 8px vindo de cima, com opacidade, 180ms `--gf-ease-out`. |

Tokens novos em `_tokens.scss`:
- `--gf-ease-out: cubic-bezier(0.23, 1, 0.32, 1)`;
- `--gf-ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.

A barra superior passa a usar `--gf-ease-out`.

**Reduzir movimento** (`prefers-reduced-motion: reduce`):
- os painéis só esmaecem, sem deslocamento;
- a gaveta fecha na hora;
- a faixa só esmaece.

## O que não anima (rejeitado)

- **Busca, atalho "/" e lista de resultados:** ação de teclado e de alta frequência; o Material já faz o mínimo.
- **Marcadores, agrupamentos e cabos:** são dados que a pessoa está lendo, e o mapa desenha em canvas.
- **Lista de clientes afetados e passos do rastreio:** dados funcionais, sem cascata.
- **Escala ao apertar botões:** a onda do Material já confirma o toque.
- **Textos da barra fina e "Detalhes técnicos":** a barra já anima a altura; os detalhes são dado de consulta.

## Abordagens consideradas

| | Abordagem | Situação |
|---|---|---|
| A | CSS `@starting-style` + `transition`, regra global pela tag do componente | **Escolhida:** sem biblioteca, sem mexer em templates, retoma no meio |
| B | `animate.enter` / `animate.leave` do Angular | Exige editar cada template; saída animada não é desejada aqui |
| C | GSAP / Motion | Biblioteca nova para três transições simples: descartada |

## Riscos

- Navegadores sem `@starting-style` (Safari < 17.5) mostram o painel direto, sem animar. Aceitável.
- O deslocamento fica na própria tag do componente. No celular ela é `position: fixed`, então não muda
  o bloco de referência de ninguém.
