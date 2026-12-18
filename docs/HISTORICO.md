# Histórico de entregas

Uma linha por entrega. O detalhe de cada regra está em [`SPECS.md`](SPECS.md) (pela RI); o código, no Git.
Roadmap: escala "A" (canvas + agrupamento) feita; escala "B" (busca por área + cache) espera o backend;
modelos de caixas e cabos são atalhos locais. Próximas etapas: [`SPECS.md` §1.3](SPECS.md#13-roteiro).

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
| 2026-12-06 | Clientes afetados por uma porta PON | RI-54 | `92d1b7a` |
| 2026-12-06 | Cabos afetados no mapa do impacto | RI-55 | `ae912a0` |
| 2026-12-06 | Histórico de alterações (tela, rastro no mapa, "Ver histórico" nas fichas) e exclusão do cabo em cascata | RI-56, RI-57 | `ae912a0` |
| 2026-12-06 | Backend: histórico `GET /audit` (RN-44/RT-20) e exclusão do cabo em cascata | — | `77b0147` (repositório `geofiber-backend`) |
| 2026-12-07 | Árvore do sinal: rastreio descendo mostra a rede inteira no mapa, cada cabo só no pedaço percorrido; saídas a partir da porta PON; "ligada, sem clientes" (front e backend RT-12) | RI-36 | `0affc3f` (backend `b436e73`) |
| 2026-12-07 | Traçar cabo: botão "Concluir" na faixa (sem duplo clique nem Esc no celular) | RI-58 (a) | `c616f3b` |
| 2026-12-07 | Tela de fusões: caixa com cabos sem fibras explica em vez de mostrar seletores vazios; sem instrução de edição para o visualizador | RI-58 (b) | `c616f3b` |
| 2026-12-07 | Bandejas: "+ Bandeja" e troca de posições na tela de fusões; campo "Quantas bandejas cabem (opcional)" na caixa e nos modelos, também na CTO | RI-58 (c) | `c616f3b` |
| 2026-12-07 | Splitter: "+ Splitter" pergunta se as saídas vão para clientes ou fusões; "conectorizado" vira "saídas para clientes" na tela | RI-58 (d) | `c616f3b` |
| 2026-12-07 | Backend: trocar o tipo do splitter no `PUT` (RN-24) | — | `2c330ff` (`geofiber-backend`) |
| 2026-12-07 | Cabo em menos passos: caixas clicadas no traçado entram na lista do cabo (com passagens) e os tubos e fibras são montados ao salvar | RI-58 (e) | `c616f3b` |
| 2026-12-07 | Ligações da OLT arrastando: quadro `/olts/:id/ligacoes` (portas PON × fibras), no lugar do formulário "Ligar fibra" | RI-59 | `cb61719` |
| 2026-12-07 | Relatórios em planilha: tela Relatórios (ocupação das portas PON e das CTOs, resumo da rede, por área do mapa), planilha de clientes afetados e do histórico | RI-60 | `5f9cace` |
| 2026-12-07 | Backend: ocupação para relatório `GET /reports/occupancy` (RT-21) | — | `7cca522` (`geofiber-backend`) |
| 2026-12-07 | Trocar a própria senha pelo menu da conta | RI-61 | `19986f6` |
| 2026-12-07 | Backend: `PUT /auth/password` (RN-45) | — | `497d647` (`geofiber-backend`) |
| 2026-12-08 | Backend: rastreio, impacto e ocupação com a rede carregada de uma vez (impacto de 48 s para ~0,5 s numa rede de 2.048 clientes); medição `gradlew scaleTest` | RT-22 (backend) | `ef9ff83` (`geofiber-backend`) |
| 2026-12-08 | Sangria: "Cortar aqui" na fibra que passa pela caixa; as duas partes ("· chega" / "· segue") se emendam; Desfazer corte | RI-62 | `33547a1` |
| 2026-12-08 | Backend: cortar e juntar fibra `POST/DELETE /fibers/{id}/cuts`, fibras por caixa `?boxId=`, rastreio pelo pedaço (RN-46, RT-23) | — | `088b82f` (`geofiber-backend`) |
| 2026-12-08 | Splitter ligado em splitter: arrastar a saída de um até a entrada do outro na tela de fusões; Desfazer ligação | RI-63 | `6383e6d` |
| 2026-12-08 | Backend: `PUT/DELETE /splitters/{id}/ports/{portId}/feed`, rastreio e impacto pela ligação (RN-47, RT-24) | — | branch `feature/splitter_feed` (`geofiber-backend`) |
| 2026-12-15 | Rodapé das bandejas também na caixa sem cabos ou com cabos sem fibras: a bandeja vazia pode ser excluída e a caixa, depois, também | RI-64 | `b3e96c6` |
| 2026-12-15 | Orçamento óptico, etapa 1: splitter desbalanceado com a porcentagem de cada saída ("Splitter 1:2 10/90", "Saída 1 · 10%"), perda de cada saída com o padrão e "Informar proporção" nos antigos | RI-65 | `4f66238` |
| 2026-12-15 | Backend: `outputShares` no splitter, `sharePercent` e `defaultAttenuationDb` nas saídas (RN-48, migração V19) | — | `83fef50` (`geofiber-backend`) |
| 2026-12-15 | Módulo da porta PON: tela "Módulos da porta PON" (catálogo do provedor) e o módulo de cada porta na ficha da OLT, por porta, placa ou OLT inteira | RI-66 | `d4a9009` |
| 2026-12-15 | Backend: `/pon-modules` com o catálogo inicial, `PUT /olts/{id}/ports/{portId}/module` e o lote `PUT /olts/{id}/ports/module` (RN-49, migração V20) | — | `0db4a29` (`geofiber-backend`) |
| 2026-12-18 | Splitter desbalanceado acima de 1:2: saídas já em partes iguais, "Dividir o resto igualmente" e aviso sugerindo 1:2 + balanceado quando as saídas vão para clientes | RI-65 | `4f66238` |
| 2026-12-18 | Ícones do mapa por tipo (OLT, CTO, CEO, DIO, cliente), Esc fecha a Legenda ou as Camadas e botões do splitter alinhados na ficha da caixa | RI-67 | `7dd194f` |
| 2026-12-18 | A tela "Modelos de rede" passa a se chamar "Modelos de caixas e cabos" | — | `520220a` |
| 2026-12-18 | Ao afastar o mapa, os itens somem por importância (CTO, CEO, OLT), com "+N" em quem fica e animação; clientes só com a CTO selecionada | RI-68 | `fc893f6` |
| 2026-12-18 | Ícone do site e logo da barra (pino com divisor); README de portfólio com prints; configuração em `CONFIGURACAO.md` | — | branch `feature/portfolio_readme` |

## Conferência no navegador

Aprovado pelo dono em 2026-11-22: redesign Unifilar, diagrama de fusões, segurança (etapas 1 e 2),
importação, rastreio, impacto e ajustes do mapa no celular.

Aprovado pelo dono em 2026-12-15: demonstração; interface principal, identidade Petróleo, animações,
controles do mapa e telas de apoio; fusões e portas por arrastar; papéis de acesso; clientes e cabos
afetados; histórico de alterações; árvore do sinal; ajustes do primeiro teste com técnico (Concluir no
traçado, cabos sem fibras, bandejas, splitter para clientes ou fusões, cabo em menos passos); ligações
da OLT; rastreio e impacto mais rápidos; trocar a própria senha; relatórios em planilha; sangria;
splitter ligado em splitter (com Desfazer ligação); exclusão do cabo; bandejas em caixa sem cabos.

Aprovado pelo dono em 2026-12-18: splitter desbalanceado (RI-65, com as partes iguais e o aviso para
clientes) e módulo da porta PON (RI-66).

Ainda sem registro de conferência pelo dono:

- Ícones do mapa (RI-67): os cinco tipos em ruas e satélite, claro e escuro, no computador e no celular;
  selecionado, com destaque do cabo aberto e o balão acima do marcador; Legenda, "Novo elemento" e "O que estou
  vendo?" com os mesmos ícones. Esc: com uma ferramenta ativa, encerra a ferramenta; de novo, fecha a Legenda;
  com um menu aberto, fecha só o menu. Ficha da CTO, aba Portas: botões do splitter 1:8 e do 1:2 desbalanceado
  dentro do quadro, também no celular.
- Mapa afastado (RI-68): na rede real, afastar e ver a ordem (CTO, CEO, OLT) e a animação; tocar no "+N" e no
  marcador; aproximar ao máximo sem ver clientes; selecionar uma CTO e ver só os dela; achar um
  cliente pela busca; cadastrar um cliente; mover uma caixa; traçar
  um cabo. No celular, o tamanho do "+N" para o dedo.

## Teste com técnico

As anotações do teste viram a próxima rodada de ajustes.
