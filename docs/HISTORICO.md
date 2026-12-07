# Histórico de entregas

Uma linha por entrega. O detalhe de cada regra está em [`SPECS.md`](SPECS.md) (pela RI); o código, no Git.
Roadmap: escala "A" (canvas + cluster) feita; escala "B" (busca por área + cache) espera o backend;
modelos de rede são atalhos locais.

| Data | Entrega | Regras | Commit |
|---|---|---|---|
| 2026-11-19 | Etapas 0–1: camada da API e mapa ligado ao backend (OLTs, caixas, clientes, cabos; criar, editar, mover, excluir; legenda, busca, filtros, tema) | RI-01…RI-12 | — |
| 2026-11-20 | Etapas 2–6: fichas do cabo, da caixa, da OLT e do cliente; ajuda para leigos | RI-13…RI-25 | — |
| 2026-11-20 | Visual "Esquema Unifilar" (tokens `--gf-*`, fichas com abas, diagrama por emenda) | RI-26…RI-31 | `77906cb`…`156a534` |
| 2026-11-20 | Importação de KMZ/KML | RI-35 | `e8964f3` |
| 2026-11-20 | Rastreio da fibra | RI-36 | `2e51b13` |
| 2026-11-20 | Impacto de manutenção | RI-37 | — |
| 2026-11-21 | Diagrama de fusões, etapa 1 (lista por cabo, emenda por dois toques) | RI-32, RI-33 | — |
| 2026-11-21 | Segurança: login e sessão; gerenciar usuários | RI-38, RI-39 | — |
| 2026-11-22 | Mapa no celular, excluir pela ficha; ajustes antes do teste com técnico; publicação segura | RI-40…RI-42 | `d212f08`, `a34c007` |
| 2026-11-23 | Painel lateral no celular | RI-43 | `a34c007` |
| 2026-11-24 | Zoom alto do mapa | RI-31 | `bed9af8` |
| 2026-11-25 | Vários provedores, equipes e pessoas | RI-44 | `a34c007` |
| 2026-12-03 | Demonstração sem cadastro | RI-45 | `ff03fff` |
| 2026-12-04 | Interface principal (entrega 1), identidade Petróleo, animações, controles do mapa e cabos (entrega 2), telas de apoio (entrega 3), balão centralizado | RI-46…RI-51 | `15a6781`, `3d31e8d` |
| 2026-12-04 | Fusões e portas por arrastar (etapa 2 do diagrama de fusões) | RI-52 | `f91aa9a` |
| 2026-12-04 | Nome "Geo Fiber" na tela e ajustes menores | — | `446c5e2` |
| 2026-12-05 | Papéis de acesso (Administrador, Técnico, Visualizador) | RI-53 | `d3374ba` |
| 2026-12-06 | Clientes afetados por uma porta PON | RI-54 | não commitado |
| 2026-12-06 | Cabos afetados no mapa do impacto | RI-55 | não commitado |
| 2026-12-06 | Histórico de alterações (tela, rastro no mapa, "Ver histórico" nas fichas) e exclusão do cabo em cascata | RI-56, RI-57 | não commitado |
| 2026-12-06 | Backend: histórico `GET /audit` (RN-44/RT-20) e exclusão do cabo em cascata | — | não commitado (repositório `geofiber-backend`, o dono commita à parte) |

## Conferência no navegador

Aprovado pelo dono em 2026-11-22: redesign Unifilar, diagrama de fusões, segurança (etapas 1 e 2),
importação, rastreio, impacto e ajustes do mapa no celular.

Ainda sem registro de conferência pelo dono:

- Demonstração.
- Interface principal, identidade Petróleo e animações (principalmente no celular).
- Controles do mapa e cabos (captura do celular depois da última correção de altura).
- Telas de apoio, incluindo o dono da plataforma sem provedor (não dá para entrar assim pela demonstração).
- Fusões e portas: arrastar cliente e rolar a coluna com o dedo (conferidos: emendar arrastando, Desfazer,
  leque, em 390×844 e 1440×900, tema escuro).
- Papéis de acesso.
- Clientes afetados por uma porta PON (ícone na aba Portas PON da OLT).
- Barra fina: ícones a 10px um do outro e o do tema alinhado (corrigido em 2026-12-06).
- Cabos afetados no impacto (roxo fino; cabo analisado por cima).
- Histórico: gaveta do detalhe em tela cheia no celular e Escape fechando no computador.
- Histórico: "Ver no mapa" de um cabo excluído e de uma caixa excluída (cinza tracejado, sem clique, faixa "Onde ficava …").
- Histórico: mover uma caixa (ou mudar o traçado de um cabo) e abrir "Ver no mapa" da alteração: o tracejado fica onde ela estava, a faixa diz "Onde ficava … antes da alteração" e o detalhe diz "Mudou de lugar no mapa.".
- Histórico: a faixa do histórico some quando a faixa "Criar …" está aberta.
- Histórico: "Ver histórico" no ⋮ do cabo, da caixa e da OLT e o botão na ficha do cliente.
- Excluir cabo: confirmação com o número de tubos e fibras; as duas mensagens novas ("O cabo tem fibras ligadas…" e "O cabo tem fibras reservadas…").

## Teste com técnico

Roteiro em [`ROTEIRO-TESTE-USABILIDADE.md`](ROTEIRO-TESTE-USABILIDADE.md). As anotações viram a próxima
rodada de ajustes.
