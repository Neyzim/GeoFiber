# GeoFiber Frontend — Especificação

Define **o que** a interface faz e **quais regras** segue. Convenção: **RI** = regra de interface.

| Assunto | Onde |
|---|---|
| Como o código está organizado (módulos, serviços, padrões) | [`ARQUITETURA.md`](ARQUITETURA.md) |
| Identidade visual (cores, tipografia, componentes) | [`../DESIGN.md`](../DESIGN.md) e [`../PRODUCT.md`](../PRODUCT.md) |
| Decisões de interface tomadas sem o dono | [`DECISOES.md`](DECISOES.md) |
| Uso no dia a dia, em linguagem simples | [`GUIA.md`](GUIA.md) |
| Entregas e datas | [`HISTORICO.md`](HISTORICO.md) |
| Regras de negócio da rede (RN) e da API (RT) | `geofiber-backend/docs/SPECS.md` |

- **Stack:** Angular 22 (standalone, signals, zoneless), Angular Material, Leaflet, Vitest.
- **Backend:** `/api/v1`, fonte da verdade de toda a rede. Tipos, situações e enums seguem o backend.

---

## 1. Escopo

### 1.1 O que a interface faz

- **Mapa da rede** em tela cheia: OLTs, caixas (CTO, CEO, DIO), clientes e cabos lidos e gravados no
  backend; criar, editar, mover e excluir; marcadores agrupados; cabos com cor pela função e traço pela
  situação; camadas ruas e satélite; tema claro e escuro; busca global por nome (RI-07…RI-12, RI-31,
  RI-46, RI-49, RI-51).
- **Fichas** ao selecionar um item, uma por vez: cabo (por onde passa, tubos e fibras), caixa (fusões,
  conectores, splitters, portas de atendimento), OLT (portas PON por placa) e cliente (situação, quem
  atende, histórico) (RI-13…RI-23, RI-29, RI-40).
- **Fusões e portas** em `/caixas/:boxId/fusoes`: duas colunas com arrastar e soltar, leque do splitter
  da CTO, clientes aguardando instalação e Desfazer (RI-32, RI-52).
- **Rastrear sinal** até a OLT ou até os clientes (RI-36) e **impacto de manutenção** de um cabo, caixa,
  OLT ou porta PON (RI-37, RI-54).
- **Importar KMZ/KML** em `/importar`: lê o arquivo no navegador, agrupa, reconhece o que já existe,
  mostra a prévia e grava tudo de uma vez (RI-35).
- **Ajuda para leigos:** "O que estou vendo?", glossário e "?" nos termos técnicos (RI-24, RI-25).
- **Modelos de caixas e cabos** em `/modelos`: atalhos de preenchimento de CTO, CEO e cabo, guardados no navegador.
- **Acesso:** login obrigatório, sessão só em memória (RI-38); usuários do provedor (RI-39) e papéis
  Administrador, Técnico e Visualizador (RI-53); vários provedores e área da plataforma (RI-44);
  demonstração sem cadastro (RI-45).
- **Visual "Esquema Unifilar"** com a identidade Petróleo e animações (RI-26…RI-30, RI-47, RI-48);
  telas de apoio com o mesmo layout (RI-50).

### 1.2 Ainda não feito

- Busca por área e cache (escala "B"): o mapa carrega a rede inteira.
- Exportar KMZ/KML e importar clientes pelo arquivo (o cliente exige contrato e porta).
- Orçamento óptico.
- Restaurar ou desfazer pelo histórico (o backend só consulta).
- Trocar a própria senha, "esqueci a senha" e excluir conta (sem endpoint no backend).

### 1.3 Roteiro

Por fases, numeradas em sequência. O critério é misto: primeiro as dependências; entre os itens livres,
o mais fácil vem antes. Quase todos os itens precisam de mudança no backend antes; o dono implementa lá.
Os ajustes que vierem do teste com técnico entram em qualquer fase. O isolamento entre provedores já
existe no backend (RT-14…RT-17) e não bloqueia nenhum item.

**Fase 0: fechar o que já foi entregue**

1. **Conferência no navegador** dos itens pendentes listados em [`HISTORICO.md`](HISTORICO.md), dos mais
   novos para os mais antigos.
2. **Teste com técnico**, pelo [`ROTEIRO-TESTE-USABILIDADE.md`](ROTEIRO-TESTE-USABILIDADE.md).

**Fase 1: ajustes do primeiro teste e ganhos rápidos**

Os itens 3 a 8 vieram das anotações do teste ([`ROTEIRO-TESTE-USABILIDADE.md`](ROTEIRO-TESTE-USABILIDADE.md)).

3. **Desenhar cabo no celular.** Botões "Concluir" e "Cancelar" na faixa enquanto se traça o cabo (hoje
   é duplo clique para terminar e Esc para cancelar, que não existem no celular).
4. **Caixa sem fusões para quem só vê.** O visualizador que abre uma CEO ou CTO sem nada dentro vê uma
   tela estranha; deve ver uma mensagem simples ("Nenhuma fusão nesta caixa").
5. **Bandejas.** Hoje as bandejas nascem do número no formulário da caixa e a tela de fusões só deixa
   excluir (uma lista que só tem "Excluir"); na CTO não há como criar. Decidir um caminho só: criar e
   excluir bandejas na tela de fusões, e o formulário deixa de pedir o número, ou o contrário.
6. **Criação de splitter.** O "+ Splitter" pergunta se as saídas vão para clientes (portas de
   atendimento) ou para fusões; o tipo pode ser trocado depois, enquanto não houver nada ligado; o
   termo "conectorizado" vira algo claro na tela.
7. **Cabo em menos passos.** Hoje: traçar, abrir o cabo, montar tubos e fibras, editar a lista de
   caixas que ele atende e só então emendar. Ao traçar, as caixas em que se clica entram na lista do
   cabo (início, passagens e fim) e a capacidade já monta tubos e fibras. Cabo planejado pode ser
   traçado passando por várias caixas, não só início e fim.
8. **Ligar a OLT como na tela de fusões.** A porta PON é ligada à fibra arrastando, como uma emenda, em
   vez do formulário "Ligar fibra".
9. **Relatórios em planilha (CSV)**, só com dados que já existem:
   - **Ocupação:** por OLT e porta PON (clientes por porta) e por CTO (portas livres e ocupadas), com
     filtro por região. Serve para planejar expansão.
   - **Clientes afetados:** a lista do impacto de manutenção (cabo, caixa, OLT ou porta PON), para o
     atendimento avisar os clientes.
   - **Histórico de alterações** com os filtros da tela.
   - **Resumo da rede:** quilômetros de cabo por função e situação (planejado ou instalado), quantidade
     de caixas, OLTs, clientes e portas.
10. **Trocar a própria senha.**

**Fase 2: média dificuldade**

11. **Medir o rastreio e o impacto** numa rede do tamanho de um provedor real (2 OLTs, 16 portas cada,
    cascata 1:8 + 1:8, alguns milhares de clientes). Passando de ~300 ms, **carregar a rede de uma vez**
    (poucas consultas) e andar nela na memória. O impacto refaz o caminho de cada cliente; o orçamento
    óptico e o OTDR vão usar o mesmo percurso.
12. **Ligações dentro da caixa:** sangria (cortar uma fibra numa caixa de passagem e usar as duas
    partes) e saída de um splitter ligada direto na entrada de outro. Sem isso, a derivação com
    desbalanceados não pode ser documentada; vem antes do item 13. Feito: sangria (RI-62) e splitter
    ligado em splitter (RI-63).
13. **Orçamento óptico, etapa 1: splitters** (desbalanceados e perda por saída). Feito: RI-65 (backend
    RN-48); a ligação splitter → splitter já tinha vindo com a RI-63. A etapa 2 (sinal esperado) depende
    do item 14.
14. **Módulo da porta PON (SFP).** Cada porta da OLT diz qual módulo usa: tecnologia (GPON, XGS-PON) e
   classe (B+, C+, C++). Da classe vêm a potência de saída e a sensibilidade, que são o começo e o limite
   do cálculo de sinal. Cada provedor tem sua lista de modelos, e a porta escolhe um deles. Feito: RI-66
   (backend RN-49). Próximo passo do orçamento óptico: a etapa 2 (sinal esperado).
15. **Relatórios para imprimir ou salvar em PDF**, para levar ao campo:
   - **Plano de fusões de uma caixa:** bandejas, fusões, splitters e portas.
   - **Caminho de um cliente:** da OLT até a casa, com portas, caixas e cabos (o rastreio, impresso).
16. **"Esqueci a senha" e excluir conta.** O "esqueci a senha" precisa de envio de e-mail.
17. **Exportar KMZ/KML** e importar clientes pelo arquivo. O KMZ só carrega o desenho da rede (pontos e
    traçados), sem fusões. Por isso a exportação baixa um ZIP com dois arquivos:
    - **o KMZ:** o balão de cada caixa traz um resumo ("12 fusões, 1 splitter 1:8, 6 de 8 portas
      ocupadas"), que aparece no Google Earth;
    - **uma planilha de ligações (CSV):** uma linha por ligação, com caixa, tipo (fusão, conector,
      splitter, porta), bandeja e posição, as duas pontas (cabo, tubo e fibra, com o nome da cor) e a
      atenuação. Quando a ponta é uma porta de atendimento, a linha traz também o cliente ligado nela.

    A planilha serve para consulta e para levar a outro sistema. Ela não volta pela importação:
    reimportar ligações seria uma etapa à parte.
18. **Consulta de viabilidade.** Dado um endereço ou um ponto no mapa, mostra as CTOs com porta livre até
    uma distância. O sinal esperado no local entra com o item 23.

**Fase 3: rede física**

19. **DIO na central e cordões.** O DIO já existe como tipo de caixa. Falta o cordão que liga a porta PON
    a uma posição do DIO. Ele conta como conector (com perda) e é atravessado pelo rastreio, pelo impacto
    e pelo cálculo. A OLT e o DIO da mesma central aparecem juntos.
20. **Postes e caixas subterrâneas (pontos de apoio).** São pontos no mapa com identificação (número da
    plaqueta), dono (provedor ou concessionária, por causa do aluguel) e altura opcional. O traçado do
    cabo passa por eles, e a caixa pode ficar presa num poste. Para cada poste, dá para ver os cabos e as
    caixas que ele segura.
21. **Reserva técnica.** São as sobras de cabo enroladas num poste ou numa caixa, em metros. Elas entram
    no comprimento real do cabo, usado na perda por quilômetro e no item 24.
22. **Relatório de postes por dono** (planilha): postes de cada concessionária, com os cabos e as caixas
    presos neles. Serve para conferir o aluguel de postes.

**Fase 4: cálculo e campo**

23. **Orçamento óptico, etapas 2 e 3:** sinal esperado no cliente (módulo, cordões, fusões, conectores,
    splitters e comprimento com as reservas) e leituras medidas. Com ele, a viabilidade (item 18) mostra
    o sinal esperado no local e sai o relatório de sinal por cliente (esperado e medido, com os clientes
    fora da faixa em destaque).
24. **Localizar rompimento pelo OTDR.** O técnico escolhe a porta ou a fibra e informa a distância
    medida. O mapa marca o ponto no caminho da fibra, contando as reservas e as passagens pelas caixas.

**Fase 5: escala**

25. **Restaurar ou desfazer pelo histórico.**
26. **Busca por área e cache (escala "B"):** o mapa deixa de carregar a rede inteira. Sobe de fase se
    um provedor com rede grande entrar antes.

**Fora do escopo:** o Geo Fiber documenta a rede e não controla estoque. Não entram quantidade em
almoxarifado, número de série, compra, custo de material, nem ordem de serviço. Modelos (de módulo,
cabo, caixa) existem só para dar as características usadas no cálculo.

---

## 2. Regras de interface

- **RI-01 Idioma.** Toda requisição para `apiBaseUrl` envia `Accept-Language: pt-BR`. Requisições
  para outros hosts (tiles do mapa) não são alteradas.
- **RI-02 Coordenadas.** A API usa `{longitude, latitude}` (longitude primeiro) e o app usa
  `{lat, lng}`. A conversão acontece **só** em `core/api/coordinates.ts`.
- **RI-03 Erros em português.** Todo erro da API passa por `parseApiError`, que nunca lança:
  - sem resposta do servidor (status 0): "Não foi possível conectar ao servidor do GeoFiber.
    Verifique se o backend está rodando.";
  - `detail` conhecido do backend: tradução em português (ex.: `Tray 3 is full` → "A bandeja 3
    está cheia."), preservando números e valores;
  - `detail` desconhecido: mensagem pelo status (400 dados inválidos, 404 item não encontrado,
    409 conflito; qualquer outro status mostra "Erro inesperado no servidor"). O texto original
    fica em `ApiError.original`;
  - conflitos de unicidade do backend (código de contrato, número de fibra, porta PON, posição da
    bandeja, elemento repetido no cabo) têm mensagens próprias;
  - corpo que não é ProblemDetail (HTML, vazio): mensagem pelo status.
- **RI-04 Erros por campo.** Erros de validação (`errors[]` do ProblemDetail) viram o erro `api`
  no campo correspondente do formulário (`applyFieldErrors`); campos que o formulário não tem são
  devolvidos e **a tela deve exibi-los** (senão o usuário vê "Verifique os campos destacados." sem
  nenhum campo destacado).
- **RI-05 Armazenamento local.** Ficam no navegador só o tema, as preferências do mapa e os modelos
  de rede. A rede (elementos e cabos) vive só no backend; as chaves antigas (`geofiber.pins.v1`,
  `geofiber.cables.v1`) são apagadas na inicialização, mesmo que o armazenamento esteja bloqueado.
- **RI-06 Exibição de erro.** `NotificationService.apiError(erro)` mostra a mensagem traduzida e
  devolve o `ApiError` (para aplicar os erros por campo).
- **RI-07 Carga da rede.** Ao abrir o mapa, OLTs, caixas, clientes e cabos são carregados juntos.
  Se qualquer lista falhar, aparece a faixa "Não foi possível carregar a rede." com o botão
  "Tentar novamente"; as ferramentas de edição ficam desligadas até a rede carregar.
- **RI-08 Escritas pessimistas.** Criar, editar e excluir só mudam o mapa depois que o servidor
  confirma. O formulário fica aberto (botão "Salvando..."; ESC, clique fora e Cancelar desligados) até a
  resposta; em erro, os campos
  recusados são destacados, a mensagem aparece e nada do que foi digitado se perde.
- **RI-09 Arrasto otimista.** Mover uma OLT/caixa ou um vértice de cabo muda o mapa na hora e envia
  ao servidor; se o servidor recusar, volta à posição anterior e mostra o erro. A resposta de um
  arrasto antigo nunca desfaz um arrasto mais novo do mesmo item.
- **RI-10 Início e fim do cabo.** Só na criação: se o traçado começa ou termina clicando numa OLT
  ou caixa, o formulário oferece "Começa em …" / "Termina em …". A lista de início/fim só é gravada
  quando os dois estão marcados; com só um, o cabo é salvo e o usuário é avisado para completar na
  ficha do cabo (Etapa 2). Editar um cabo nunca altera essa lista.
- **RI-11 Permissão de edição.** `NetworkMapState.canEdit` (vem do papel;
  RI-53) controla as ferramentas, o arrasto, as ações da legenda e a abertura de
  formulários. Arrastar só acontece com a ferramenta "Mover elemento" ou "Mover cabo". Clientes
  são sempre só leitura no mapa.
- **RI-12 Estilo e agrupamento.** Cor e espessura da linha vêm da função do cabo; tracejado e cor
  de alerta vêm da situação (tabelas da seção 2.2). O que aparece em cada zoom está na RI-68; os cabos são desenhados em canvas.
- **RI-13 Ficha do cabo.** Abre ao selecionar um cabo e fecha quando a seleção muda. Carrega a
  lista de elementos, os tubos e as fibras juntos; respostas de um cabo que não está mais aberto
  são ignoradas. Falha na carga mostra "Tentar novamente" na própria ficha. O balão do cabo usa a
  mesma lista (e se atualiza depois de salvar).
- **RI-14 Lista de elementos.** Os papéis saem da posição (primeiro `START`, último `END`, meio
  `PASS_THROUGH`). Salvar exige pelo menos 2 elementos e nenhum repetido (lista vazia limpa a lista)
  e envia a lista inteira. "Escolher no mapa" põe o próximo clique numa OLT/caixa no fim da lista;
  clientes e repetidos são recusados com aviso; ESC sai do modo. Em erro do servidor o rascunho
  continua aberto. Os elementos da lista ficam com um anel no mapa.
- **RI-15 Estrutura do cabo.** Só é oferecida quando o cabo não tem tubos. Tubos =
  `ceil(capacidade / fibras por tubo)`, o último com o resto, cores ABNT em sequência; tudo numa
  chamada (`POST /cables/{id}/structure`). A situação da fibra (disponível, rompida, reservada) só
  muda com a fibra livre; fibra ocupada não mostra o menu.
- **RI-16 Ficha da caixa.** Abre ao selecionar uma caixa (mesmo lugar da ficha do cabo; só uma por
  vez). Carrega a visão geral e as fibras de cada cabo da caixa; respostas de caixa já fechada são
  ignoradas; toda escrita recarrega a ficha. CTO mostra splitters e portas de atendimento (bandejas
  e conectores só se existirem); CEO/DIO mostram bandejas, fusões, conectores e splitters, sem portas.
- **RI-17 Escolha de fibras.** Só aparecem fibras dos cabos ligados à caixa, que não estão rompidas
  ou reservadas e com a ponta escolhida livre (a fibra já ligada continua na lista). Pontas padrão:
  fusão entrada B / saída A; conector B / A; splitter entrada B, saídas A; porta B. Duas fibras
  iguais são recusadas. Caixa sem fibras: o diálogo explica como ligar um cabo.
- **RI-18 Splitter e portas.** A porta 1 do splitter é a entrada; as saídas aparecem como 1..N.
  Ligar/desligar uma porta do splitter reenvia a atenuação atual. Saída que alimenta porta de
  atendimento não aceita fibra. Nova porta recebe o número seguinte; a origem pode ser uma saída
  livre de splitter, uma fibra ou nenhuma. Porta com cliente não pode ser excluída.
- **RI-19 Ficha da OLT.** Abre ao selecionar uma OLT (mesmo lugar das outras fichas). Respostas de
  OLT já fechada são ignoradas; escritas recarregam. "Adicionar portas" cria N portas na placa
  escolhida, numeradas a partir da maior porta dessa placa, uma de cada vez; na primeira falha as
  demais não são enviadas e a ficha recarrega.
- **RI-20 Porta PON.** Ligar fibra usa as fibras dos cabos da OLT com ponta padrão A; ligar e
  desligar reenviam placa e número. Situação manual (livre, reservada, com defeito) e exclusão só
  aparecem com a porta sem fibra; "Em uso" é automático.
- **RI-21 Cadastro do cliente.** Criado pelo mapa na posição clicada. A CTO é escolhida numa lista
  ordenada pela distância até o cliente (caixas sem posição no fim); a porta só pode ser escolhida
  se estiver livre, sem cliente e com origem de sinal (saída de splitter ou fibra) — as demais
  aparecem desabilitadas com o motivo; a porta atual do cliente sempre pode ser mantida.
- **RI-22 Situação do cliente.** Cada situação tem explicação em linguagem simples. Cancelar pede
  confirmação e nunca envia `servicePortId` (o backend libera a porta). Reativar um cancelado abre
  o formulário já como "Ativo" para escolher a porta. Mudança rápida reenvia todos os dados atuais.
- **RI-23 Histórico.** Mais recente primeiro; recarrega sozinho quando a situação, a porta ou a CTO
  do cliente mudam. Excluir o cadastro é só para erro de cadastro (o texto orienta a cancelar).
- **RI-24 Ajuda contextual.** "O que estou vendo?" e "Glossário" ficam no menu **Ajuda** da barra superior (dentro de "Mais" no celular; RI-46). *(Antes: botões no canto inferior esquerdo.)* A
  frase conta OLTs, DIOs, CEOs, CTOs e clientes visíveis e os cabos, com singular/plural, e avisa
  quantos pontos e cabos estão escondidos por filtros, busca ou camadas ocultas.
- **RI-25 Linguagem.** Nenhum código do backend aparece na tela (papéis, razões, situações e pontas
  são sempre traduzidos); pontas A/B só no modo avançado; títulos técnicos das fichas têm "?".
- **RI-26 Tokens.** Cores, raios, sombra e fontes só por `--gf-*` (`src/theme/_tokens.scss`); o tema
  é decidido pela classe `html.dark-theme` via `light-dark`; nenhum estilo usa
  `prefers-color-scheme`. Raios: 4px em controles, 6px em painéis (botão de ícone continua redondo).
  Fontes: IBM Plex Sans (interface) e IBM Plex Mono (dados, classe `.gf-data`).
- **RI-27 Situação.** A cor de situação nunca é cor de texto; aparece como bolinha, traço ou borda,
  sempre ao lado de um texto em `--gf-text`.
- **RI-28 Fibras.** A bolinha ABNT sempre tem borda, o número usa tinta legível sobre a cor e a
  bolinha tem nome acessível (`app-fiber-dot`).
- **RI-29 Ficha.** Topo fixo com a linha "chega → elemento → sai" e as abas; só o corpo rola; ao
  trocar de elemento a ficha volta ao Resumo. Painel de 400px à direita no computador; gaveta
  embaixo, arrastável, no celular (< 900px; RI-40). Abas: caixa CEO/DIO Resumo · Fusões · Splitters; CTO
  Resumo · Portas · Fusões (só com bandeja ou conector); cabo Resumo · Fibras; OLT Resumo · Portas
  PON; cliente Resumo · Histórico.
- **RI-30 Ocupação.** Sempre `ocupado/total unidade` (`app-occupancy-badge`); some quando o total
  é 0 (a seção mostra o texto de vazio).
- **RI-31 Foco no mapa.** Com um elemento ou cabo selecionado, os outros marcadores ficam a 45% e
  os outros cabos a 35% (selecionados e destacados ficam normais). O tema não troca a camada base:
  só há ruas (OpenStreetMap) e satélite (Esri); camada salva que não existe mais volta para ruas.
  As duas camadas vão até o zoom máximo do mapa (20); acima do último zoom com tiles reais
  (`maxNativeZoom`: ruas 19, satélite 17) o Leaflet amplia o último tile, para o fundo não sumir
  nem mostrar "Map data not yet available".
- **RI-32 Diagrama de fusões.** *(Lista e gaveta substituídas pela RI-52 em 2026-12-04; endereço, voltar, rodapé das bandejas e `canEdit` continuam.)* Endereço próprio `/caixas/:boxId/fusoes` ("Ver fusões" na ficha da
  caixa, também em CTO sem bandeja). Uma aba por cabo, na ordem chega → passa → sai, e "Splitters"
  se houver; abre no primeiro cabo que chega. Cada fibra mostra o destino em frase curta, sem código
  do backend. Tocar numa fibra ou splitter abre a gaveta com o desenho só daquela ligação. O rodapé
  lista as bandejas ("Bandeja 1 · 3/12"); Excluir só na vazia. Caixa sem cabos: frase e "Voltar ao
  mapa" (com o rodapé das bandejas, RI-64). Voltar leva ao mapa com a caixa selecionada na mesma posição/zoom; se a caixa não estava
  selecionada (link direto), o mapa centraliza nela. Sem `canEdit`: sem Emendar e sem exclusões.
- **RI-33 Emendar por dois toques.** *(Substituída pela RI-52: o toque na origem e no destino continua, sem a confirmação "Nova emenda".)* "Emendar" na gaveta de uma fibra livre (ou que passa) entra no
  modo escolher: aviso fixo "Escolha a fibra que vai emendar com …" com Cancelar, a lista abre no
  cabo do outro lado e as fibras em uso ficam desabilitadas com o motivo (`fiberPick`). Escolhida a
  segunda, a gaveta mostra "Nova emenda", o desenho e onde ela vai ("Vai para a bandeja N, na
  próxima posição livre." / "Vou criar a bandeja N (12 posições)." / "Esta caixa não comporta mais
  bandejas.", que desabilita Emendar). A entrada é a fibra do cabo que chega (chega antes de passa
  antes de sai; empate = a primeira tocada); as pontas vão explícitas. A bandeja nova é criada antes
  da fusão, que vai sem posição (o backend usa a próxima livre). Erro aparece na gaveta e mantém a
  escolha; sucesso mostra a emenda nova na gaveta e a tela recarrega sem sumir.
- **RI-34 Espaço do mapa.** A barra de ferramentas é uma coluna fina de 40px sobre o mapa (botões
  de 34px, ícones de 20px, dicas à direita), logo abaixo da barra superior e sem o botão de conta;
  desde a RI-49 ela tem só as 5 ferramentas de edição. O
  painel lateral saiu (RI-46): o mapa ocupa a tela inteira. A escolha do tipo (elemento ou
  função do cabo) é um popup de 216px ao lado da barra, em grade de 2 colunas com rolagem própria.
- **RI-35 Importar KMZ/KML.** Só com permissão de edição. Nada é apagado por ter sumido do arquivo.
  Cada grupo precisa de um tipo antes de importar (sem escolha, o botão fica desligado); a pessoa
  troca item a item. Já existe = mesmo tipo e nome normalizado (sem acento, maiúsculas, hífen ou
  espaço). Sem nome ou com nome repetido no arquivo, vale a posição: mesmo tipo a até 5 m. Cabo: as
  duas pontas a até 5 m, em qualquer ordem. Mesmo nome com tipo diferente não é duplicado: cria com
  o aviso "já existe uma CTO com este nome". Movido (mesmo nome, outra posição): padrão manter;
  atualiza só se escolhido. Cabo com fibra ligada não tem o traçado trocado (o backend recusa). Pontas
  de cabo novo ligam à caixa ou OLT mais próxima a até 15 m, sem passagem automática. Situação padrão
  dos itens novos: Instalado; fibras por grupo de cabo: 12. Item sem nome recebe o próximo número livre
  do tipo ("CTO importada N", "Cabo importado N"), pulando nomes já usados na rede e no arquivo. Tudo ou nada: uma requisição; acima de
  10.000 itens não envia. Erros do servidor são traduzidos em `error-messages.ts`.
- **RI-36 Rastreio da fibra.** Só leitura: nada é gravado. Uma ficha por vez: abrir o rastreio fecha
  a ficha do cabo, da caixa ou da OLT, e selecionar um desses fecha o rastreio. O traçado usa a
  cor da própria fibra com contorno escuro; o resto do mapa esmaece (mesmo foco da seleção, RI-31). Sentido "Até a OLT"
  ou "Até os clientes" (muda o caminho, não a cor). Só a última consulta chega à tela: resposta de uma consulta
  anterior é descartada. **Árvore (2026-12-07):** descendo, o backend devolve a rede inteira a partir do
  ponto (todas as saídas de todos os splitters, `steps` em pré-ordem com `stepId`/`parentStepId` e
  `outputNumber` no primeiro passo de cada ramo); o mapa desenha **todos** os trechos de cabo, cada um
  só no **pedaço percorrido** (entre a caixa onde o sinal entra na fibra e onde sai). "Caminho" lista só
  o **tronco**: os passos antes do primeiro ramo (`traceTrunk`). "Saídas" aparece descendo no splitter e
  em qualquer ponto que chegue a um (inclusive a porta PON, que parte de `FIBER`): resumo ("8 saídas: 5
  com cliente, 2 livres, 1 ligadas sem clientes"); saída `CONNECTED` diz "ligada, sem clientes".
  "Ver esta saída" abre a saída (`SPLITTER_PORT`) e "Voltar" retorna. Acima de 2.000 passos, a quebra
  diz "A rede a partir daqui é grande demais para mostrar tudo de uma vez. Abra uma saída para ver o
  resto." e as saídas cortadas (`TRUNCATED`) dizem "abra para ver os clientes" (resumo: "N para abrir à
  parte"). "Onde para" e os marcadores vermelhos mostram só as quebras do **tronco** (`trunkBreaks`: sem
  `branchOutput`) e o aviso de limite; as de dentro das saídas ficam no resumo de cada saída. Sem saída aberta, "Voltar"
  fecha o rastreio e reabre o item de origem (cabo, caixa ou OLT), guardado ao abrir. A porta PON
  ligada a uma fibra abre o rastreio dessa fibra no sentido descendo (`FIBER`, `DOWNSTREAM`). Saída livre não abre.
  Quebras viram marcador vermelho no mapa, na posição do item ou, sem posição, na última caixa do
  caminho; sem nenhuma posição ficam só na lista. 404 mostra "Não encontramos este item na rede.".
- **RI-37 Impacto de manutenção.** Só leitura. Um cliente depende de um item quando o caminho dele até
  a OLT passa por esse item (cabo, caixa ou OLT); vale só o caminho gravado, sem rota alternativa. A
  ficha agrupa os clientes por caixa de atendimento. A lista corta em 2000 clientes e avisa; os totais
  continuam exatos. Abrir o impacto fecha o rastreio e as outras fichas, e o contrário também vale.
  Item sem clientes mostra "Nenhum cliente depende deste item."; cliente ou caixa sem posição fica só
  na lista. 404 mostra "Não encontramos este item na rede.".
- **RI-38 Sessão e acesso.** O token de acesso fica só em memória (nunca `localStorage` nem
  `sessionStorage`); o refresh só existe no cookie httpOnly. Só um `POST /auth/refresh` fica em
  andamento por vez (o backend encerra todas as sessões se dois chegarem juntos). Ao abrir, o app
  tenta o refresh: deu certo, entra; 401, vai para `/entrar`; sem conexão, `/entrar` mostra "Não foi
  possível conectar ao servidor do GeoFiber." com "Tentar novamente". Só 401 do refresh encerra a
  sessão, com "Sua sessão expirou. Entre novamente." e volta ao endereço de antes (`voltar` só aceita
  caminho interno). Erros 401/403 usam o texto em português do backend; o 403 do visualizador ("Seu acesso é só para
  consultar a rede.") vira aviso e o formulário continua aberto. Editar e excluir seguem o papel
  (`canEdit` = `canEditNetwork`, RI-53). Papéis na tela como "Administrador", "Técnico" e "Visualizador"; só o administrador vê "Usuários" no menu "Mais" da barra superior (RI-46). Login bloqueado
  pelo backend (`429`, 5 erros em 15 min) mostra "Muitas tentativas de entrar. Espere 15 minutos e
  tente de novo."; sem `detail`, "Muitas tentativas. Espere alguns minutos e tente de novo.".
- **RI-39 Gerenciar usuários.** `/usuarios` só abre para administrador (`authGuard` e depois
  `adminGuard`; técnico vai ao mapa, sem sessão vai a `/entrar?voltar=%2Fusuarios`). A lista vem de
  `GET /users` e mostra nome, e-mail e "Administrador"/"Técnico" · "Ativa"/"Desativada"; erro ao
  carregar mostra a mensagem e "Tentar novamente". A própria linha tem "(você)" e não tem
  "Desativar" (o backend também recusa com 409). "Desativar" pede confirmação ("Ela sai do sistema
  em até 15 minutos e não consegue entrar de novo até ser reativada."); "Reativar" não. Uma troca
  por vez; a lista só muda depois do sucesso, recarregando. "Trocar senha" aparece em todas as
  linhas e encerra as sessões da pessoa no backend; na própria conta o administrador sai em seguida
  e entra com a senha nova. Só a recarga mais recente da lista vale. "Cadastrar" recarrega a lista quando alguém foi
  criado.
- **RI-40 Mapa no celular e excluir pela ficha.** (a) *(Substituído pela RI-46: o painel lateral saiu.)* O painel lateral começa sempre recolhido; recolhido
  ele mostra também os ícones de Importar (com `canEdit`) e Usuários (administrador). (b) Fichas da
  caixa, da OLT e do cabo têm "Mais ações" (⋮, só com `canEdit`) → "Excluir", com a mesma confirmação
  da Legenda. (c) O balão do elemento e do cabo tem o botão "Toque aqui para editar"
  (`data-popup-action="edit"`, `popupEdit`); tocar de novo no item também edita. (d) Abaixo de 900px:
  com qualquer ficha aberta, "O que estou vendo?" e "Glossário" somem *(obsoleto: a ajuda foi para a barra superior, RI-46)*; a ficha abre com 35% da
  altura, a alça leva livremente até 90% e soltar abaixo de 20% fecha a ficha (tira a seleção); ao focar um item,
  o mapa o centraliza na parte visível acima da gaveta. (e) Ao escolher o tipo (elemento ou função do
  cabo), a escolha fecha e aparece a faixa "Criar CTO" / "Criar cabo de distribuição" no topo; tocar
  nela reabre a escolha, o X encerra a criação. Entrar na criação (elemento ou cabo) tira a seleção: a
  ficha aberta fecha.
- **RI-41 Ajustes antes do teste de usabilidade.** (a) Durante "Escolher no mapa", clicar num cabo não
  troca a ficha: aparece "Salve ou cancele a lista antes de abrir outro cabo." (`features/network-map/path-click.ts`).
  (b) Em "Mover cabo", clicar de novo no cabo selecionado não faz nada. (c) Salvar "Editar dados" de
  uma caixa recarrega a ficha dela, se aberta. (d) No diálogo de fibras, trocar a ponta (modo avançado)
  limpa a fibra que deixou de estar livre nessa ponta; a fibra já ligada continua. (e) Ao traçar o cabo,
  um clique a até 6px de tela do vértice anterior conta como o mesmo vértice (`isSameVertex` em
  `core/network/cable-route.ts`; sem zoom conhecido, só pontos idênticos). (f) A criação de portas PON
  em lote mostra "Criando porta X de N…" (`OltSheetStore.batchProgress`).

---
- **RI-42 Publicação segura.** Todo texto que entra em HTML do Leaflet (balões, dicas, ícones)
  passa por `escapeHtml` (`shared/map/pin-marker.ts`); os balões de texto simples (impacto e quebras
  do rastreio) usam `plainPopup`. Nomes vêm de quem cadastra ou de um KMZ importado: nunca vão crus
  para `innerHTML`. O build de produção usa `environment.prod.ts` (`/api/v1` no mesmo endereço) e
  não gera source maps.
- **RI-43 Painel lateral no celular.** *(Substituída pela RI-46: o painel lateral saiu; no celular a
  barra superior tem 56px e o menu "Mais" faz o papel do ☰.)* Texto original: Abaixo de 900px o painel lateral não ocupa largura do mapa:
  recolhido, é só o botão ☰ (`menu`) flutuando no canto de cima à esquerda, e a barra de ferramentas
  do mapa desce para baixo dele. Aberto, fica por cima do mapa (até 260px / 82% da tela) com um fundo
  escurecido, e tocar no fundo recolhe. No computador, nada muda: coluna de ícones de 56px.
- **RI-44 Vários provedores.** O token traz o provedor (`tid`), o papel nele (`role`) e o dono da
  plataforma (`pa`); `readTokenClaims` os lê só para a tela. Ao entrar (login ou recuperar a sessão)
  a `AuthSession` busca `GET /auth/me` uma vez (renovar o token não busca de novo); se falhar, entra
  assim mesmo, sem nome. O menu da conta mostra o nome, "Provedor · Papel" e, com mais de um provedor,
  "Trocar de provedor" com os outros. Trocar chama `POST /auth/switch-tenant` e recarrega o app do
  zero (`AppReload.to('/')`, `location.assign`): nenhum store, cache ou mapa do provedor anterior
  sobrevive; com erro, fica onde está e mostra a mensagem. Sem tela de escolha no login (o backend
  entra no último provedor usado). Guardas: `tenantGuard` nas telas da rede (o dono da plataforma sem
  provedor vai para `/plataforma`); `platformGuard` em `/plataforma`; `adminGuard` usa o papel **no
  provedor**. `/usuarios` lista os membros do provedor; cadastrar e-mail que já tinha conta avisa
  "Usuário já existia e foi adicionado a este provedor."; "Tornar administrador"/"Tornar técnico" nas
  linhas ativas que não são a própria (sem confirmação; reversível). `/plataforma`: lista com
  "N membros · M elementos", "Demonstração" e "Desativado"; "Novo provedor" (nome + primeiro
  administrador: nome, e-mail, senha inicial ≥ 8); "Equipe" por linha; "Renomear" (só o nome);
  "Desativar" pede confirmação, "Reativar" não; "Pessoas" no topo. Fora de um provedor a página não tem
  "Voltar ao mapa", e sim "Sair". **Equipe** (`/plataforma/provedores/:tenantId`, `TenantTeamPage`): a
  própria `UsersPage` com título "Equipe de <nome>" (só "Equipe" se o nome não carregar), volta a
  `/plataforma` e a `MembersApi` da plataforma (`TenantMembersApi`, `/platform/tenants/{id}/members`);
  desativar = remover a pessoa deste provedor. A `UsersPage` recebe `title`, `description`, `backLink`,
  `backLabel` e abre os diálogos com o próprio `injector`, para que `UsersStore`, `UserFormDialogComponent`
  e `PasswordDialogComponent` usem a `MembersApi`/`PasswordResetApi` de quem a mostra (padrão: `/users`).
  **Pessoas** (`/plataforma/pessoas`, `PeoplePage`, `PeopleStore`): todas as contas por nome, com "(você)",
  "Dono da plataforma", "Ativa"/"Bloqueada" e os provedores ("Fibra Norte · Técnico · desativado",
  "· Demonstração"; "Sem provedor"); busca na tela por nome ou e-mail sem maiúsculas/acentos; "Bloquear"
  (confirma; não aparece na própria linha) tira o acesso a todos os provedores; "Desbloquear" sem
  confirmação; "Trocar senha" de qualquer conta (`/platform/users/{id}/password`).
  Entrada "Provedores" no menu "Mais" da barra superior só para o dono da plataforma (RI-46). As frases novas do backend em
  português passam direto (`BACKEND_PT_DETAILS`).
- **RI-45 Demonstração.** `GET /demo` (público, `AuthApi.demoStatus`) diz se a demonstração está
  ligada; em `/entrar` o botão "Experimentar sem cadastro" só aparece quando `enabled` é verdadeiro (erro
  na consulta = sem botão). Ao tocar, `AuthSession.startDemo` chama `POST /demo/sessions`, guarda o
  token em memória e recarrega o app em `/` (`AppReload.to('/')`, como na troca de provedor); durante o
  pedido o botão mostra "Preparando a demonstração…" e fica desligado. `AuthSession.isDemo` é verdadeiro
  quando o provedor atual é do tipo demonstração. `app-demo-banner` (`shared/demo/`) mostra no topo do
  **mapa** "Demonstração · os dados somem em N h" (`demoRemainingText`, atualizada a cada minuto) e
  "Começar de novo": confirma ("Os dados desta demonstração serão perdidos.") e cria outro sandbox; o
  pedido leva o Bearer do visitante e o backend apaga o sandbox antigo depois que o novo abre. Erro ao
  começar de novo: `startDemo` já entrega o `ApiError`, então a faixa mostra `error.message` com
  `notifications.error` (não `apiError`, que trataria o erro de novo como "Erro inesperado"). A faixa usa o mesmo lugar e estilo da faixa "Criar …", some enquanto ela está
  aberta e quebra em duas linhas em tela estreita; não fica no shell do app porque as páginas usam
  `100dvh`. Sessão de demonstração que cai (401 sem refresh) vai para `/entrar?demo=fim`, com o aviso
  "A demonstração terminou. Comece outra." (as outras sessões seguem para `?expirou=1`). Mensagens: 429
  "Muitas demonstrações abertas deste endereço. Espere uma hora e tente de novo."; 503 "A demonstração
  está cheia agora. Tente de novo mais tarde."; cadastrar usuário no sandbox: "Na demonstração só dá para
  cadastrar e-mails novos."; cadastrar num provedor de verdade um e-mail que só existe em demonstrações:
  "Este e-mail é de uma conta de demonstração. Use outro e-mail." (as duas na lista `BACKEND_PT_DETAILS`). Limites e limpeza são do backend (24 h, 5 por endereço por hora, 50 ativas,
  limpeza de hora em hora).
- **RI-46 Interface principal.** (a) **Barra superior** `app-top-bar` translúcida sobre o mapa em tela cheia: 64px (56px abaixo de
  900px). Com mouse e ≥ 900px (`hover: hover`) fica **fina, 28px**: uma linha só com ícones (logo, lupa no
  lugar da busca, ajuda, menu, tema, conta; sem textos; ícones de 18px, centralizados na linha e a 10px um do outro; a busca fica invisível, mas focável pelo "/") e cresce para `--gf-topbar-expanded` (64px) com o mouse em cima (espera 80ms
  para crescer e 250ms para encolher), com foco de teclado (`:focus-visible`, inclusive a busca) ou
  com um menu dela aberto (classe `top-bar--expanded`); cresce por cima do mapa, sem empurrar fichas e
  ferramentas, que se alinham à altura fina. Sem animação com `prefers-reduced-motion`. Fundo `--gf-chrome-bg` com `backdrop-filter: --gf-chrome-blur`; sem suporte ou com
  `prefers-reduced-transparency`, `--gf-chrome-bg-solid`. Busca, menus, fichas e botões são opacos.
  Esquerda: logo e nome do provedor; centro: busca; direita: **Ajuda** (O que estou vendo?, Glossário),
  **Mais** (Modelos de caixas e cabos; Importar KMZ/KML com `canEdit`; Usuários para administrador; Provedores para
  o dono da plataforma), tema e conta. No celular, Ajuda e tema ficam dentro de "Mais". Os botões de
  ajuda do canto inferior esquerdo saíram. Faixas, ferramentas e fichas começam em
  `--gf-topbar-height + 12px`.
  (b) **Busca global** (`searchNetwork`): pelo nome, sem acento, caixa ou pontuação; a partir de 2
  caracteres; grupos Clientes, Caixas, OLTs, Cabos (vazios somem); começa-com antes de contém; até 5 por
  grupo. Escolher sai da criação (`setTool('select')`), centraliza e abre a ficha; se o item sumiu:
  "Esse item não está mais no mapa." Durante "Escolher no mapa", um elemento escolhido entra na lista e
  um cabo mostra "Salve ou cancele a lista antes de abrir outro cabo." (`search-pick.ts`). Ao escolher,
  o campo perde o foco (fecha o teclado do celular); no celular, o campo em foco cobre a barra. Não filtra o mapa; a busca da legenda virou **"Filtrar a lista"**.
  Tecla "/" foca a busca, menos quando já se digita noutro campo.
  (c) **Fileira de ações** (`.sheet__quick-actions`) entre a linha Unifilar e as abas, com ícone e texto,
  quebrando linha (nunca rola na horizontal): caixa **Ver clientes afetados** · **Ver fusões** ·
  **Rastrear sinal**; cabo e OLT **Ver clientes afetados**; cliente com caixa e não cancelado **Ver
  clientes afetados nesta caixa** (`impactBox` → impacto da caixa) · **Ver a CTO**. O cabeçalho das
  fichas ficou com Editar, ⋮ e Fechar.
  (d) **Rótulos:** no rastreio, "Voltar ao passo anterior" (com saída aberta) ou "Voltar à ficha"; ao
  cancelar contrato, o botão que desiste diz "Manter contrato".
  (e) **Barra de situação:** sempre "Elementos" e "Cabos"; cursor, centro, zoom, ferramenta e CRS só
  com **Detalhes técnicos** (no celular o botão não aparece).
  (f) **Tokens:** `--gf-chrome-*`, `--gf-topbar-height`, escala `--gf-brand-1…7` (por ora o verde atual;
  a Etapa 2 troca pelo Petróleo) e `--gf-unifilar-*` congelados (linha do topo das fichas, diagrama por
  emenda, bolinhas ABNT) — a troca de paleta não mexe no Unifilar.
  Backend pronto (2026-12-04): `cables` (cabos entre o alvo e os clientes, com traçado) e
  `GET /impact/olt-ports/{id}` (`OLT_PORT`); o front ainda não usa (botão na porta da OLT e traçado).
- **RI-47 Identidade visual Petróleo.** (a) Escala `--gf-brand-1…7` com os 7 tons do Petróleo; `--gf-accent` = `brand-3` (claro) / `brand-5`
  (escuro), `--gf-on-accent`, `--gf-accent-soft`, `--gf-on-accent-soft` apontam para a escala; o tema
  Material usa `mat.$cyan-palette`. `--gf-status-*`, `--gf-fiber-*` e `--gf-unifilar-*` não mudam.
  (b) Botões: cantos de 8px; `mat-flat-button` = principal (peso 600); `mat-stroked-button` = secundário
  tonal (fundo `--gf-accent-soft`, sem borda; desabilitado neutro); `mat-button` = terciário. Classe
  global `gf-danger` dá tom de alerta ao secundário perigoso (Desativar, Bloquear).
  (c) Tipografia: sobrescreve `--mat-sys-headline-small` e `title-large` (20/28 600), `title-medium`
  (17/24 600), `title-small` (14/20 600), `body-small` (13/18) e o espaçamento de `label-medium` (0.2px).
  (d) Seleção de texto, cursor e barra de rolagem com as cores da interface; casca com `--gf-chrome-tint`.
- **RI-48 Animações (Etapa 3).** (a) Tokens `--gf-ease-out` e `--gf-ease-drawer`. (b) Fichas (caixa, cabo, OLT, cliente, rastreio,
  impacto), legenda e painel de camadas entram com `@starting-style` (regra pela tag em `styles.scss`):
  opacidade 0 e `translate: 12px 0` → no lugar em 200ms; abaixo de 900px `translate: 0 32px`, 260ms,
  curva de gaveta; saída instantânea. Faixa "Criar …": `translate: 0 -8px`, 180ms. (c) Gaveta
  (`appSheetDrag`): `dragEnd(fraction, velocity)` fecha também com puxão para baixo acima de
  `SHEET_FLICK` (0,11 px/ms, medido nos últimos 100ms); ao fechar, `translate: 0 100%` em 220ms e só
  então `sheetDismiss`. (d) Com `prefers-reduced-motion`: só opacidade; a gaveta fecha na hora. Não animam:
  busca, cabos, listas de impacto e rastreio (marcadores: só ao agrupar, RI-68). (e) Barra superior fina (computador com mouse,
  pedido do dono em 2026-12-04): ao crescer de 28px para 64px, logo, ícones e botões mudam de tamanho junto,
  "Ajuda"/"Mais" e o nome do provedor deslizam (`max-width` + opacidade, em vez de `display: none`) e a busca
  desce e aparece; 200ms, atraso de 80ms para crescer e 250ms para encolher, tudo pela tag em `styles.scss`
  (orçamento de 4 kB do componente). (f) Menus (`mat-menu`: Ajuda, Mais, conta, ⋮ das fichas): entrada
  própria `gf-menu-in` (opacidade, `scale` 0,92 e 6px, 180ms, a partir do canto do botão); o fechamento é o
  do Material. O Material desliga a animação dele com `prefers-reduced-motion`; a nossa vale nos dois casos
  (no reduzido só esmaece, `gf-menu-fade`). A barra anima igual com `prefers-reduced-motion` (pedido do dono):
  sem a transição de tamanho, a espera de 250ms também sumia e a barra encolhia por um quadro ao abrir um menu
  (a camada do menu tira o hover antes de `top-bar--expanded` chegar). Por isso apertar a barra
  (`pointerdown`) a segura cheia por 500ms, e os botões do Material na barra recuperam a transição que o
  `_mat-animation-noopable` tira no modo reduzido (sem isso os botões "davam um tilt" ao abrir um menu).
- **RI-49 Controles do mapa e cabos limpos (entrega 2).** (a) `app-map-toolbar` (esquerda) só
  com Selecionar, Novo elemento, Traçar cabo, Mover e Editar traçado. (b) `app-map-controls`: barra
  horizontal de 40px no canto inferior esquerdo, acima da barra de situação (`aria-orientation`
  horizontal): Camadas, Legenda | Minha localização, Enquadrar | Aproximar, Afastar; dicas acima;
  `aria-pressed` em Camadas e Legenda; Enquadrar desabilitado sem elementos. Como a ficha fica à direita,
  a barra não se move quando uma ficha abre (pedido do dono, 2026-12-04). (c) Legenda e camadas abrem
  acima da barra, alinhadas à esquerda, uma de cada vez, com altura limitada para não passar da coluna de
  ferramentas (`--gf-panel-max`); a barra fica abaixo das fichas (z-index 1050), então no celular a
  gaveta passa por cima. (d) No celular a legenda começa fechada
  (`initialLegendOpen`); no computador vale a preferência salva. "Filtrar a lista" com 40px. (e) Escala
  do Leaflet no canto inferior direito. (f) Cabos: espessuras 5 (Backbone, Alimentação), 4
  (Distribuição, Interconexão) e 2,5 (Drop); contorno branco +3px, opacidade 0,85, no painel
  `gf-cable-halo` (abaixo das linhas, sem clique); pontinhos (raio 3, fundo branco, borda na cor do
  cabo) onde um vértice cai a ≤ 1 m de uma caixa ou OLT (`cableStops`), só com zoom ≥ 16, no painel
  `gf-cable-stops`. Os dois painéis têm `pointer-events: none`: o canvas deles cobre o mapa inteiro e,
  acima das linhas, tomaria o clique dos cabos. Cores por tipo, tracejado por situação e foco do selecionado não mudam.
- **RI-50 Telas de apoio (entrega 3).** (a) `/modelos`, `/importar`, `/usuarios`, `/plataforma`, `/plataforma/pessoas` e
  `/plataforma/provedores/:tenantId` são filhas do layout `SupportShell` (`features/shell/`): a mesma
  `app-top-bar` com `solid` (opaca, `sticky`, sem a linha fina) e `mapHelp = false` (Ajuda só com o
  Glossário), e a tela numa coluna de 960px sobre `--gf-surface-2`. A rota do mapa usa `pathMatch: 'full'`;
  fusões fica fora. (b) "Voltar ao mapa" com texto ao lado da marca (no celular, "Mapa"), só com provedor.
  (c) `app-page-header` (`shared/shell/`): título, frase, ações projetadas e volta com texto só em
  subníveis ("Voltar aos provedores" em Pessoas e na Equipe). (d) Modelos sem botão de tema próprio;
  Importar com botões do Material; Provedores sem "Sair" próprio (fica no menu da conta).
- **RI-51 Balão centralizado.** Ao selecionar um elemento ou cabo, o mapa desliza (`panBy`, 0,35s) até o
  balão ficar no centro da área livre: o mapa menos `mapInsets` (`core/network/map-panels`): barra superior
  (76px no computador, 68px no celular), ferramentas (60px à esquerda), controles (56px embaixo) e a ficha
  (424px à direita no computador; a gaveta, `SHEET_OPEN` da altura, no celular). Balão maior que a área:
  alinha pelo topo. Só ao trocar de item (atualizações do mesmo item não mexem o mapa). **Um movimento
  só:** a página pede o foco (`MapViewportService.focusSelection`/`fitSelection`) sem voar; o mapa abre o
  balão, mede e voa uma vez até o alvo já corrigido (`takePendingTarget`). Sem balão em 300ms, o serviço
  voa sozinho. Sem pedido de foco, o mapa só desliza o que falta. Conta em `popupPan` (`core/network/popup-pan`).
  Pedido do dono (2026-12-04): balões grandes perto da borda ficavam fora da tela.
- **RI-52 Fusões e portas por arrastar.** (a) `/caixas/:boxId/fusoes` tem abas
  Fusões | Portas só na CTO (padrão Portas, `?aba=fusoes`); nas outras caixas, só Fusões. (b) **Fusões:** duas
  colunas, cada uma com um cabo (e tubo) ou splitter; arrastar de uma coluna para a outra, em qualquer sentido,
  ou tocar na origem e no destino, emenda. Entrada e saída seguem o papel do cabo (`spliceSides`), a bandeja
  segue `trayForNewSplice`. Fibra com splitter usa `setSplitterPortFiber`; splitter conectorizado aparece só
  com a entrada. Destino emendado ou ocupado treme (±5px, 360ms) e o aviso diz o motivo, sem gravar.
  Emendas com as duas pontas visíveis viram curvas na cor da fibra de origem; a ponta fora da vista vira
  "→ Cabo 03, Azul 4" ao lado do ponto. Tocar numa emendada mostra fibras, perda ("Perda não informada"),
  "Bandeja N, posição P", Desfazer fusão, Rastrear sinal e Concluir. (c) **Portas:** splitter conectorizado
  em leque até P1…PN; sem splitter, cada porta com a bolinha da fibra direta, o aviso "Esta CTO atende direto
  pelas fibras do cabo." e "+ Splitter" (conectorizado). Porta sem origem: "Sem sinal". "Aguardando
  instalação": clientes ativos sem porta cuja CTO mais próxima é esta, até 500m, por distância. Arrastar o
  cliente (ou tocar nele e na porta) liga pelo `PUT /customers/{id}`; porta ocupada mostra o cliente com
  Liberar e Abrir ficha. (d) Toda mudança mostra o aviso com **Desfazer** por 2,8s (inverso no backend:
  apagar/recriar a emenda com bandeja, posição e perda; liberar/religar). Desfazer que falha mostra o erro e
  recarrega. (e) Escritas pessimistas: linha pontilhada enquanto grava. (f) Movimento em `styles.scss` pela
  tag: desenho 550ms, formigas, alvo 1,35×, pulso 1,4s, tremor 360ms, painel e aviso sobem 10px em 320ms;
  `prefers-reduced-motion` desliga. (h) A dica de uso fica num "?" no canto superior direito (abre com o
  mouse por cima; no toque, ao tocar); sem nada escolhido não há painel e o quadro ocupa a tela inteira (pedido
  do dono, 2026-12-04). O aviso com Desfazer fica embaixo, no meio. (g) Ficha da caixa: "Saídas para clientes (cada saída vira uma porta)" (só CTO)
  envia `connectorized`; o nome do splitter ganha "· para clientes" (RI-58 d). O campo `connectorized` vem do backend
  (RN-24/RN-25 lá; saída de splitter conectorizado não recebe fibra: "Este splitter é conectorizado…").
- **RI-53 Papéis de acesso.** (backend RN-43/RT-15) A rede é do provedor. Papéis
  por provedor: **Administrador** (`ADMIN`: edita a rede e cuida da equipe), **Técnico** (`MEMBER`: edita a rede) e
  **Visualizador** (`VIEWER`: só consulta, rastreia e vê impacto). `canEditNetwork(role)` (`core/auth/roles.ts`)
  vira `AuthSession.canEditNetwork`, e `NetworkMapState.canEdit` é esse sinal: sem edição, somem as ferramentas de
  criação, "Toque aqui para editar", editar/excluir nas fichas e na legenda, o arrastar das fusões e "Importar
  KMZ/KML" no menu Mais (também nas telas de apoio); `/importar` aberto pelo link mostra "Seu acesso é só para
  consultar a rede.", a mesma frase do `403` do backend. Papel desconhecido no token conta como sem edição.
  Sem edição também somem "+ Splitter" (aba Portas) e o "?" das fusões troca "Arraste…" por "Toque numa emenda/porta
  para ver os detalhes.". O `canEdit` das fichas, da barra superior e do quadro de fusões vale `false` quando não é
  informado (padrão seguro). "Modelos de caixas e cabos" também some do menu Mais para o Visualizador, e `/modelos` tem o
  `networkEditorGuard` (sem edição, volta ao mapa).
  Cadastrar usuário oferece os três papéis com uma dica cada; na lista, **Mudar papel** abre um menu com os três
  (o atual desativado), fora da própria conta e das desativadas.
- **RI-54 Clientes afetados por uma porta PON.** Na aba **Portas PON** da ficha da OLT, cada porta com fibra
  ligada tem o ícone de pessoas "Ver clientes afetados por esta porta", ao lado do ícone de rota; porta sem
  fibra não tem. Aparece para todos os papéis (é só leitura). Abre a ficha de impacto da porta
  (`GET /impact/olt-ports/{id}`), com o nome que o backend manda ("OLT-1 · placa 1 · porta 3") abaixo do título "Impacto de manutenção" (vale para todo impacto) e o resumo
  "Se esta porta parar, N clientes ficam sem sinal, em M caixas.". O mapa enquadra o próprio item junto dos
  afetados (em todo impacto; sem clientes, só o item). O resto segue a RI-37.
- **RI-55 Cabos afetados no impacto.** O mapa desenha os cabos que o backend manda em `cables` (os que levam o
  sinal do item até os clientes afetados) no roxo do impacto (`#7b1fa2`), em destaque enquanto o resto do mapa
  esmaece: 7px na tela (4px + 3px do destaque); o cabo analisado (9px) fica por cima, em qualquer ordem de
  criação das linhas (os destaques são trazidos para a frente na ordem da lista). Cabo com menos de 2 pontos
  ou sem id não é desenhado. O
  enquadramento inclui esses traçados. Os traçados do impacto não pegam o clique (`GeoPath.interactive = false`):
  tocar num cabo afetado abre a ficha do cabo, como fora do impacto. Os totais da ficha terminam em cabos: "13 clientes · 4 caixas · 0 OLTs ·
  3 cabos" ("1 cabo" no singular).
- **RI-56 Histórico de alterações.** (backend RN-44/RT-20) Só o **Administrador** do provedor vê: o item
  **Histórico** fica no menu **Mais** da barra superior (`/historico`, com `adminGuard`); os demais papéis não
  veem o item e a rota volta ao mapa. (a) **Lista:** agrupada por dia; cada linha mostra hora · pessoa (com o papel
  atual dela) · uma frase ("criou a caixa CTO-01", "alterou o cabo CB-12", "criou 312 caixas"). Sem pessoa, "Sistema".
  A lista vem de `GET /audit` em páginas; **Carregar mais** busca a seguinte e junta sem repetir ids; se a busca
  seguinte falhar, a lista já carregada continua na tela com um aviso. (b) **Filtros:** tipo de item, ação (criação,
  alteração, exclusão), pessoa, período (dois dias; o fim entra inteiro) e busca pelo nome do item (com atraso de
  300 ms). `?item=<id>` (vindo das fichas) filtra por um item, com "Ver tudo" para sair do filtro.
  (c) **Detalhe:** tocar numa linha abre uma gaveta (segunda coluna no computador; tela cheia no celular; Escape
  fecha). Edição mostra, por campo, "antes → depois"; criação e exclusão listam os campos. Os itens de dentro (tubos,
  fibras, pontas…) aparecem aninhados e recolhidos quando passam de 12 ("Mostrar N itens de dentro"). Campo, valor e
  enum aparecem em pt-BR; enum desconhecido vira "—".
  (d) **Ver no mapa:** abre `/?historico=<id>`. O mapa esmaece, desenha o item (e o trajeto do cabo) em cinza
  tracejado, sem clique, e mostra uma faixa com X para fechar: "Onde ficava X · exclusão em dd/MM HH:mm", "Posição de X · criação em dd/MM HH:mm", "Onde ficava X antes da alteração em dd/MM HH:mm" (item movido: desenha a posição de antes, que o backend manda em `geometryBefore`) ou "Posição de X depois da alteração em dd/MM HH:mm" (alteração que não moveu o item). O
  botão só aparece quando a entrada tem posição; um `?historico=` sem posição mostra "Esta alteração não tem
  posição no mapa." e limpa o parâmetro; só o Administrador busca a entrada (os demais só têm o parâmetro
  removido) e uma entrada inexistente mostra "Esta alteração não foi encontrada.". No detalhe, um item movido
  mostra "Mudou de lugar no mapa." e uma alteração sem campos nem mudança de lugar mostra "Mudou as ligações.".
  (e) **Das fichas:** "Ver histórico" no menu ⋮ do cabo, da caixa e da OLT, e um botão de histórico na ficha do
  cliente (que não tem ⋮), só para o Administrador; abrem `/historico?item=<id>`. O horário vem em UTC do backend e
  aparece no fuso do navegador; o fim do período é enviado como "até" exclusivo em UTC.
- **RI-57 Exclusão do cabo em cascata.** (backend RN-44) Excluir um cabo apaga junto os tubos, as fibras livres e
  as pontas; a ficha pede confirmação dizendo quantos ("Excluir o cabo "X" e os 3 tubos e 36 fibras dele? A ação não pode ser desfeita."; sem tubos, a confirmação comum). O servidor
  recusa se alguma fibra estiver ligada ("O cabo tem fibras ligadas. Desfaça as fusões e ligações antes de
  excluir.") ou reservada ("O cabo tem fibras reservadas. Libere-as antes de excluir."). Enquanto a exclusão
  corre, o botão não aceita um segundo toque. Substitui "exclua os tubos primeiro".

- **RI-58 Ajustes do primeiro teste com técnico** (roteiro §1.3, itens 3 a 8). (a) Ao traçar o cabo, a
  faixa "Criar …" mostra **Concluir** (desligado até haver dois pontos), que faz o mesmo que o duplo
  clique; o X cancela. Os avisos terminam em "Concluir termina; o X cancela" e não citam duplo clique
  nem Esc, que não existem no celular (`create-banner`, entrada `canFinish`: `null` esconde o botão).
  (b) Na tela de fusões, caixa cujos cabos ainda não têm fibras (nenhum cabo ou splitter para escolher)
  mostra "Os cabos desta caixa ainda não têm fibras." e "Voltar ao mapa", em vez de dois seletores
  vazios. A instrução de edição ("Monte os tubos e as fibras na ficha do cabo.", e na caixa sem cabos
  "Inclua esta caixa na lista de um cabo…") só aparece para quem pode editar.
  (c) **Bandejas.** Continuam nascendo sozinhas ao emendar (12 posições, `trayForNewSplice`). O rodapé da
  tela de fusões aparece para quem edita mesmo sem bandeja ("Nenhuma ainda; a primeira é criada ao
  emendar."), com **+ Bandeja** (a próxima, 12 posições, `newTray`; desligado com "Cabem N bandejas
  nesta caixa." no limite) e a troca de posições de cada bandeja (12, 24 ou a atual, `traySizes`;
  opções abaixo das usadas ficam desligadas; `PUT /boxes/{id}/trays/{trayId}`). O campo do cadastro
  da caixa e dos modelos de caixas e cabos vira "Quantas bandejas cabem (opcional)", com a dica "As bandejas
  são criadas sozinhas ao emendar; deixe em branco se não souber.", e o modelo de CTO também o tem.
  (d) **Criação de splitter.** O "+ Splitter" da aba Portas pergunta "Para onde vão as saídas?":
  **Clientes** (padrão; `connectorized: true`) ou **Fusões** (`false`). "Conectorizado" sai da tela:
  vira "saídas para clientes" (ficha da caixa, nome do splitter, histórico e a mensagem "Este splitter
  tem saídas para clientes: …"). Na ficha da caixa (CTO, quem edita), cada splitter tem **Trocar para
  fusões** / **Trocar para clientes** (`BoxSheetStore.setSplitterType`: `PUT` com a razão, o balanceado e
  o `connectorized` novo). Com fibra ou cliente numa saída, o backend recusa: "Não dá para trocar: alguma
  saída deste splitter tem fibra ou cliente ligado.".
  (e) **Cabo em menos passos.** Cada OLT ou caixa clicada no traçado vira uma parada do cabo, em ordem e
  sem repetir (`draftStops`). O formulário de cabo novo mostra "Caixas do cabo", uma caixa de marcar por
  parada, e a frase "Começa em A → passa por B → termina em C" (com menos de duas marcadas: "Marque ao
  menos duas para ligar o cabo às caixas."). Com duas ou mais, a primeira é o início, a última o fim e
  as do meio são passagens (`PUT /cables/{id}/attachments`). **Montar tubos e fibras agora** vem marcado,
  com "Fibras por tubo" (12 por padrão) e a prévia ("2 tubos de 12 fibras = 24 fibras"); ao salvar,
  `POST /cables/{id}/structure` com os tubos de `planStructure`. Lista e tubos são pedidos depois do
  cabo: se um falhar, o cabo fica criado e o aviso diz o que faltou ("…a lista de caixas não foi
  gravada…", "…os tubos e fibras não foram montados…" ou os dois). A edição não mostra nem altera
  lista e tubos.
- **RI-59 Ligações da OLT arrastando** (roteiro §1.3, item 8). A aba Portas PON da ficha da OLT tem
  **Ligar fibras às portas** (quem só vê: **Ver ligações**), que abre `/olts/:oltId/ligacoes`: o mesmo
  quadro da tela de fusões, com as portas PON de uma placa numa coluna ("Placa N · portas PON") e as
  fibras de um cabo da OLT na outra (cabo e tubo no seletor). A ponta da fibra na OLT é A quando o
  cabo sai dela e B quando chega (`oltEnd`). Arrastar uma fibra livre até uma porta livre (ou tocar
  numa e na outra) grava `PUT /olts/{id}/ports/{portId}` com `fiberId` e `fiberEnd`, e o aviso
  "Amarelo 2 ligada à PON 2." tem **Desfazer**. Porta reservada, com defeito ou já ligada, e fibra
  rompida, reservada ou com a ponta ligada em outro lugar, tremem e dizem o motivo. Tocar numa porta
  ou fibra ligada abre o painel "PON 1 → AL-01, Verde 1" com **Desligar** (com Desfazer). Sem portas
  ou sem cabo com fibras, a tela explica o que falta. O formulário "Ligar fibra…" sai do menu da porta;
  "Desligar fibra", situação e excluir continuam lá. O topo mostra "N de M portas ligadas".
- **RI-60 Relatórios em planilha (CSV)** (roteiro §1.3, item 9). Arquivo com ";" como separador,
  vírgula decimal e BOM (`core/reports/report-csv`), baixado pelo navegador (`CsvDownloadService`).
  (a) Tela **Relatórios** (`/relatorios`, menu **Mais**, qualquer papel dentro de um provedor): "De
  onde" escolhe **Rede toda** ou **Só a última área vista no mapa** (`MapViewportService.lastArea`,
  guardada a cada movimento do mapa; sem área, a opção fica desligada com "Abra o mapa e deixe na tela a
  região que quer; depois volte aqui."). Três planilhas: **Ocupação das portas PON** (OLT, placa, porta,
  situação, clientes; `ocupacao-portas-pon.csv`), **Ocupação das CTOs** (portas, ocupadas, livres,
  indisponíveis, ocupação %; `ocupacao-ctos.csv`) e **Resumo da rede** (km de cabo por função e situação
  e total, caixas por tipo, OLTs, clientes, portas PON e em uso, portas de atendimento e ocupadas;
  `resumo-da-rede.csv`; o cabo conta inteiro quando algum ponto está na área; desligado com "Carregando
  a rede..." até a rede carregar). A ocupação vem de `GET /reports/occupancy`, pedida uma vez por visita.
  (b) Na ficha de impacto com clientes, **Baixar planilha** (`clientes-afetados.csv`: caixa, cliente,
  contrato e situação do cadastro). (c) No Histórico, **Baixar planilha** com os filtros da tela
  (`historico.csv`: quando, quem, o que foi feito, itens afetados), até 5.000 entradas; cortando, avisa
  "A planilha tem as 5.000 alterações mais recentes. Use os filtros para ver as outras.".
- **RI-61 Trocar a própria senha** (roteiro §1.3, item 10). No menu da conta, **Trocar minha senha**
  (qualquer papel, também o dono da plataforma) abre um diálogo com senha atual, nova (mínimo de 8) e
  repetir a nova ("As duas senhas novas não são iguais." sem enviar). `PUT /auth/password`; "A senha
  atual não confere." aparece no campo da atual e o diálogo fica aberto. Com sucesso, a pessoa continua
  na mesma tela com o token novo e vê "Senha trocada. Nos outros aparelhos será preciso entrar de
  novo." (o backend encerra as outras sessões).
- **RI-62 Sangria: cortar uma fibra na caixa** (roteiro §1.3, item 12, primeira parte; backend RN-46).
  Na tela de fusões, a fibra livre de um cabo que passa direto pela caixa, quando escolhida por quem
  edita, mostra **Cortar aqui** no painel (`FiberApi.cut`). Com sucesso: "Fibra Amarelo 2 cortada aqui.
  As duas partes podem ser emendadas.", com Desfazer. A fibra cortada aparece em duas linhas na coluna
  do cabo: "Verde · chega" (ponta B do pedaço que vem de antes) e "Verde · segue" (ponta A do pedaço que
  continua); cada uma se emenda como uma fibra que chega ou sai (`fiberRoleAt`). Escolhendo uma das
  duas, com a outra livre, aparece **Desfazer corte**. As fibras de cada cabo da caixa vêm com
  `?boxId=`: nas outras caixas aparece só o pedaço que passa ali; na OLT, o pedaço que encosta nela. Na
  ficha do cabo, os pedaços aparecem em ordem ("até o corte" / "depois do corte"), mas a contagem e a
  ocupação contam a fibra uma vez. No histórico, os limites do pedaço aparecem como "Começa num corte"
  / "Termina num corte" (Sim/Não), sem o id da caixa.
- **RI-63 Splitter ligado em splitter (derivação)** (roteiro §1.3, item 12, segunda parte; backend RN-47,
  RT-24). Na tela de fusões, com um splitter numa coluna e outro na outra, quem edita arrasta (ou toca uma
  e depois a outra) a saída de um até a entrada do outro, em qualquer ordem: `SplitterApi.feed`. Com
  sucesso: "Saída 1 do Splitter 1:2 ligada à entrada do Splitter 1:8.", com Desfazer. Outras duas portas
  de splitter: "Ligue a saída de um splitter à entrada de outro.". As duas linhas ficam ligadas entre si
  (com "→ Splitter 1:8, entrada" / "→ Splitter 1:2, saída 1" quando a outra não está visível). Tocar numa
  delas abre o painel da ligação ("Saída 1 do Splitter 1:2 → Splitter 1:8"), com **Desfazer ligação**
  (só quem edita) e Concluir. Na lista de splitters a saída mostra "→ Splitter 1:8" e a entrada
  "← Splitter 1:2 · saída 1"; na aba Portas da CTO, o 1:8 alimentado mostra "Entrada: Splitter 1:2 ·
  saída 1" em vez de "Sem fibra na entrada". No histórico, "Ligada a outro splitter" (Sim/Não) e "Perda da
  ligação". O rastreio, o impacto e os relatórios seguem a ligação no backend; a tela não muda.
- **RI-64 Bandejas sem cabo na caixa.** Na aba Fusões da tela de fusões, o rodapé das bandejas (RI-58 c)
  aparece também quando nenhum cabo chega à caixa ou os cabos ainda não têm fibras, logo abaixo da
  frase que explica isso: a bandeja vazia tem **Excluir** e quem edita tem **+ Bandeja**. Sem isso, uma
  caixa com bandeja e sem cabo não podia ser excluída (o backend recusa excluir caixa com bandeja) e a
  bandeja não tinha onde ser apagada. Na aba Portas da CTO o rodapé continua escondido; para o
  visualizador, só aparece se houver bandeja.
- **RI-65 Splitter desbalanceado: porcentagem e perda de cada saída** (roteiro §1.3, item 13; backend
  RN-48). Criar um splitter desbalanceado pede a porcentagem de cada saída (`outputShares`), no "+ Splitter"
  da tela de fusões (escolha "Balanceado" / "Desbalanceado") e no "Novo splitter" da ficha da caixa (com
  "Balanceado" desligado). No 1:2, uma lista com a saída 1 menor (1/99, 2/98, 5/95, 10/90 … 45/55; padrão
  10/90) ou "Outra" (digita a saída 1, a 2 é o resto); nas outras divisões, uma porcentagem por saída,
  que já vem em partes iguais (1:8 = 12,5% cada), com o aviso "Todas as saídas estão iguais. Mude a que for
  diferente."; **Dividir o resto igualmente** mantém as saídas mudadas e reparte o que falta para 100 entre
  as outras (desligado sem saída mudada ou sem resto). Com as saídas para clientes, fora do 1:2, um aviso
  sugere o 1:2 desbalanceado (saídas para fusões) ligado num balanceado (saídas para clientes); não impede criar.
  Enquanto não somam 100 (± 0,5), aparece "As porcentagens somam N%; precisam somar 100%." e o botão de
  criar fica desligado (`validateShares`, `splitter-shares-field`).
  - **Nomes:** "Splitter 1:2 10/90" (1:2 com porcentagens) e "Splitter 1:4 desbalanceado" (outras divisões
    ou sem porcentagens) no quadro de fusões e nas portas; na ficha, "Splitter 1:2 10/90 (desbalanceado)".
    O balanceado continua "Splitter 1:8". Cada saída: "Saída 1 · 10%" (quadro de fusões e ficha).
  - **Perda de cada saída**, na ficha da caixa: "Perda 10,5 dB (padrão)" (o padrão vem do backend,
    `defaultAttenuationDb`) ou "Perda 9,8 dB" (gravada). O botão "Perda da saída" (quem edita) abre um
    campo com o padrão como dica; em branco volta ao padrão. A fibra ligada à porta não muda.
  - **Desbalanceado antigo**, sem porcentagens: "Proporção das saídas não informada: a perda de cada saída
    fica sem padrão." e, para quem edita, **Informar proporção**. Num desbalanceado com porcentagens, o
    botão "Proporção das saídas" troca a proporção (`PUT` com `outputShares`, mantendo o tipo).
  - No histórico, "Porcentagem da saída" ("10%"). Os erros do backend têm mensagens próprias.
- **RI-66 Módulo da porta PON** (roteiro §1.3, item 14; backend RN-49). Cada provedor tem um catálogo de
  módulos (SFP): nome, tecnologia (GPON, XGS-PON), classe (B+, C+, C++; N1, N2, E1), potência de saída e
  sensibilidade da ONU. O catálogo já nasce com as classes genéricas, com a potência **mínima** da classe
  (GPON C+: saída +3 dBm, ONU até -30 dBm).
  - **Tela "Módulos da porta PON"** (`/modulos-pon`, só administrador, menu **Mais**): a lista mostra
    "GPON classe C+ · saída +3 dBm · ONU até -30 dBm" e "Usado em 2 portas" / "Nenhuma porta usa".
    **Cadastrar** e **Editar** abrem um formulário: escolher a classe preenche os valores de referência, que
    podem ser trocados pelos do fabricante (potência de -10 a 15 dBm; sensibilidade de -40 a -10 dBm; fora
    disso, Gravar fica desligado). **Excluir** pede confirmação e fica desligado no módulo em uso.
  - **Ficha da OLT, aba Portas PON:** cada porta mostra "Módulo GPON C+" ou "Sem módulo" (os valores na
    dica). Quem edita troca no menu ⋮ da porta ("Usar módulo …", "Tirar o módulo"), em todas as portas de
    uma placa (botão ao lado do nome da placa) ou em todas as portas da OLT ("Módulo em todas as portas").
    A fibra ligada e a situação da porta não mudam. Se o catálogo não carregar, a ficha abre sem ele.
  - Os números só aparecem: o cálculo do sinal esperado é a etapa 2 do orçamento óptico. No histórico,
    "Módulo da porta" (Sim/Não). Os erros do backend têm mensagens próprias.
- **RI-67 Ícone de cada tipo no mapa.** O marcador mostra a silhueta branca do equipamento sobre a cor do
  tipo, no lugar da sigla: OLT (gabinete com placas), CTO (caixa em pé com dobradiça e travas), CEO (cilindro
  em pé com as entradas de cabo embaixo), DIO (gaveta de rack com a fileira de conectores) e cliente (casa). As cores dos tipos e o
  ponto da situação não mudam. O mesmo ícone aparece ao lado do nome na Legenda, na escolha de tipo e em "O que
  estou vendo?"; fichas, formulários e balões continuam com a sigla. O leitor de tela ouve o nome do tipo.
  - **Esc no mapa** fecha uma coisa por vez: "Escolher no mapa", a ferramenta ativa e, sem nenhuma das duas, a
    Legenda ou as Camadas (`escapeTarget`). Diálogo, menu ou lista aberta usa o Esc para si.
  - **Cabeçalho do splitter** na ficha da caixa: nome e ocupação à esquerda, botões à direita; quando não cabem
    na mesma linha, os botões descem juntos, sem sair do quadro.
- **RI-68 O que aparece ao afastar o mapa.** Ao afastar, os itens somem nesta ordem: CTO, CEO (e DIO) e, por
  último, OLT; o cliente só aparece com a CTO dele selecionada (`core/network/map-groups`).
  - **Caixas e OLTs:** até o zoom 16, cada item é absorvido pelo vizinho mais importante (ou igual) que esteja
    perto na tela: CTO a até 72px, CEO e DIO a até 48px, OLT a até 32px. Quem fica continua no lugar real e mostra
    "+12", quantos itens representa; a dica diz "e mais 12 por perto". Tocar no "+12" aproxima até separar; tocar
    no marcador abre a ficha dele. Um item sem vizinho mais importante por perto continua no mapa. A partir do
    zoom 17 nada é agrupado.
  - **Clientes:** nunca aparecem só por aproximar o mapa. Aparecem, em qualquer zoom e sem esmaecer, quando a caixa
    deles está selecionada; com um cliente selecionado (no mapa, pela busca ou pela Legenda), aparecem ele, a caixa
    e os outros clientes dela. Cliente sem caixa só aparece selecionado. O cliente recém-cadastrado já fica
    selecionado. Nunca entram na contagem.
  - **Animação:** ao agrupar, o marcador desliza até quem passa a representá-lo e some; ao separar, sai dele (220ms).
    Os clientes saem da CTO e voltam para ela. Com "reduzir movimento", só esmaece; acima de 150 marcadores de uma
    vez, a troca é direta.
  - O selecionado e os itens do cabo aberto aparecem sempre. Só é desenhado o que está na tela (com folga).
    Filtros e tipos escondidos na Legenda continuam valendo. O traçado de cabo só gruda no que está visível.

---

## 3. Limitações conhecidas

- Sem paginação nem busca por área: o mapa carrega a rede inteira.
- Os modelos não ficam vinculados aos elementos: só preenchem o formulário. Modelos "CEO 24 emendas"
  migrados não têm `trayCapacity`.
- A legenda não edita nem exclui clientes (isso é feito na ficha do cliente).
- O rollback de arrasto compara só a posição; arrastos do mesmo elemento podem chegar fora de ordem.
- Os tipos gerados marcam quase todos os campos de resposta como opcionais, porque o OpenAPI do
  backend não declara campos obrigatórios nas respostas.
- `npm run api:types` baixa o `openapi-typescript@7.13.0` via `npx` na primeira execução (ele ainda
  não declara suporte ao TypeScript 6, por isso não está nas dependências).
- A página do mapa, o rastreio e o impacto no mapa não têm spec próprio (o Leaflet não roda no jsdom):
  são conferidos no navegador.
