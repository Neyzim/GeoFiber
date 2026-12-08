# Histórico de entregas

Uma linha por entrega. O detalhe de cada regra está em [`SPECS.md`](SPECS.md) (pela RI); o código, no Git.
Roadmap: escala "A" (canvas + cluster) feita; escala "B" (busca por área + cache) espera o backend;
modelos de rede são atalhos locais. Próximas etapas: [`SPECS.md` §1.3](SPECS.md#13-roteiro).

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
| 2026-12-08 | Splitter ligado em splitter: arrastar a saída de um até a entrada do outro na tela de fusões; Desfazer ligação | RI-63 | branch `feature/splitter_feed` |
| 2026-12-08 | Backend: `PUT/DELETE /splitters/{id}/ports/{portId}/feed`, rastreio e impacto pela ligação (RN-47, RT-24) | — | branch `feature/splitter_feed` (`geofiber-backend`) |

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
- Derivação de ponta a ponta: numa CEO de passagem, cortar uma fibra, ligar a parte que chega num 1:2,
  a saída 1 do 1:2 na entrada de um 1:8 (arrastando) e a saída 2 na parte que segue; rastrear de cada
  cliente até a OLT e ver o impacto da porta PON com os dois lados.
- Barra fina: ícones a 10px um do outro e o do tema alinhado (corrigido em 2026-12-06).
- Cabos afetados no impacto (roxo fino; cabo analisado por cima).
- Histórico: gaveta do detalhe em tela cheia no celular e Escape fechando no computador.
- Histórico: "Ver no mapa" de um cabo excluído e de uma caixa excluída (cinza tracejado, sem clique, faixa "Onde ficava …").
- Histórico: mover uma caixa (ou mudar o traçado de um cabo) e abrir "Ver no mapa" da alteração: o tracejado fica onde ela estava, a faixa diz "Onde ficava … antes da alteração" e o detalhe diz "Mudou de lugar no mapa.".
- Histórico: a faixa do histórico some quando a faixa "Criar …" está aberta.
- Histórico: "Ver histórico" no ⋮ do cabo, da caixa e da OLT e o botão na ficha do cliente.
- Árvore do sinal: rastrear "Até os clientes" a partir de uma porta PON com cascata 1:8 + 1:8 desenha todos os
  ramos até as CTOs; "Caminho" mostra só até o primeiro splitter; a saída ligada a uma CTO sem clientes diz
  "ligada, sem clientes" e abre; um cabo que passa por uma caixa e segue aparece destacado só até ela.
- Traçar cabo no celular: "Concluir" na faixa (desligado até dois pontos) abre o formulário; o X cancela.
- Tela de fusões de uma caixa cujo cabo não tem fibras (como visualizador e como editor): frase no lugar dos seletores vazios.
- Bandejas na tela de fusões: "+ Bandeja", trocar 12/24 posições, desligado no limite da caixa; campo novo no cadastro de CTO.
- Ficha da CTO: "Trocar para fusões" num splitter sem clientes some com as portas dele; "Trocar para clientes" as cria de volta; com cliente ligado aparece a frase de recusa.
- "+ Splitter" na aba Portas de uma CTO com portas diretas: escolher Fusões cria o splitter com as saídas no seletor da tela de fusões.
- Cabo em menos passos: traçar OLT → CEO → CTO, conferir "Começa em … → passa por … → termina em …", salvar e abrir a tela de fusões da CEO já com as fibras; desmarcar a do meio e ver que ela não entra; desmarcar "Montar tubos e fibras agora" e ver o cabo sem fibras.
- Ligações da OLT: na aba Portas PON, "Ligar fibras às portas"; arrastar fibra até porta, Desfazer, tocar numa porta ligada e Desligar; trocar placa, cabo e tubo; como visualizador, "Ver ligações" sem arrastar.
- Rastreio e impacto: conferir que continuam iguais (mesmos clientes, caixas e cabos) numa rede real, agora mais rápidos.
- Trocar minha senha: trocar, continuar usando sem sair; em outro navegador a sessão cai; senha atual errada aparece no campo.
- Relatórios: abrir as três planilhas no Excel (acentos, colunas separadas, decimal com vírgula); "Só a última área vista no mapa" depois de enquadrar uma região; Baixar planilha na ficha de impacto e no Histórico com filtro.
- Sangria: numa CEO de passagem, tocar numa fibra livre do cabo, "Cortar aqui", ver "· chega" e "· segue", emendar a parte que chega num splitter e a que segue noutra fibra; rastrear até o cliente; nas outras caixas do cabo aparece só a parte que passa ali; "Desfazer corte" com as partes livres; o Desfazer do aviso.
- Excluir cabo: confirmação com o número de tubos e fibras; as duas mensagens novas ("O cabo tem fibras ligadas…" e "O cabo tem fibras reservadas…").

## Teste com técnico

Roteiro em [`ROTEIRO-TESTE-USABILIDADE.md`](ROTEIRO-TESTE-USABILIDADE.md). As anotações viram a próxima
rodada de ajustes.
