# Fusões e portas da CTO com arrastar e soltar — design

Data: 2026-12-04 · Situação: **implementado** (2026-12-04, plano `2026-12-04-fusoes-e-portas.md`, RI-52); falta conferir no celular com o dono; campo `connectorized` feito no backend (RN-24/RN-25, V13) · Origem: pacote
`Desktop/Referencies/ftth-handoff` (telas `Main`, `Splitter` e `PortasDiretas`). É a "etapa 2" do
diagrama de fusões (`2026-11-20-diagrama-de-fusoes-design.md`), mais as portas da CTO.

## Intenção

Hoje a tela de fusões é uma lista por cabo. Emendar exige tocar numa fibra, apertar "Emendar" e
tocar na outra. Ligar um cliente a uma porta só se faz pelo formulário do cliente. O dono quer as
telas da referência, com o visual atual do app (Petróleo, IBM Plex, tokens `--gf-*`):

- **Fusões:** as fibras em duas colunas nas cores ABNT. Arrastar uma até a outra coluna cria a
  fusão, e uma linha curva se desenha entre elas.
- **Portas:** o splitter se abre em linhas até as portas da CTO. O técnico arrasta um cliente que
  aguarda instalação até uma porta livre.

Público: o técnico de campo, no celular e com luva às vezes. O computador usa o mesmo desenho.

## Decisões do dono

- Fusões, portas com splitter e portas sem splitter, **numa entrega só** (2026-12-04).
- **Conectorizado vira campo no backend** (`connectorized` no splitter). Feito a pedido do dono (2026-12-04).
  Contrato abaixo.
- **Sem régua de sinal da ONU por enquanto.** Ela entra com o orçamento óptico.
- **"Aguardando instalação"** lista os clientes ativos sem porta cuja CTO mais próxima é esta, até
  500 m.
- **Arrastar feito aqui** (eventos de ponteiro e SVG). Sem CDK Drag & Drop e sem GSAP.

## Objetivos

1. Uma página `/caixas/:boxId/fusoes` com abas **Fusões | Portas**. Portas só existe em CTO e é a
   aba inicial da CTO; nas outras caixas, só Fusões e sem a fileira de abas. A aba fica no endereço
   (`?aba=portas`).
2. **Fusões:** duas colunas, com o cabo (e o tubo) de cada uma escolhido num seletor. Para emendar,
   o técnico arrasta de uma coluna para a outra, em qualquer sentido, ou toca na origem e depois no
   destino.
   - Tocar numa fibra fundida mostra a ligação, a perda (quando informada) e "Desfazer fusão".
   - Destino ocupado treme e mostra o motivo.
3. **Splitter não conectorizado** aparece no seletor das colunas como mais uma origem: entrada e
   saídas como pontos. Fundir com ele usa `linkSplitterPort`.
   - **Splitter conectorizado** aparece no seletor só com a entrada, que continua sendo fundida.
     As saídas dele estão na aba Portas.
4. **Portas, CTO com splitter conectorizado:**
   - a entrada do splitter em cima (fibra e cor);
   - o leque de N linhas até as portas;
   - cada porta mostra P1…PN e o cliente ou "Livre".
5. **Portas, CTO sem splitter:**
   - cada porta mostra a fibra que a alimenta (bolinha ABNT e número) ou "Sem sinal";
   - aviso no topo ("Esta CTO atende direto pelas fibras do cabo") e botão **+ Splitter**.
6. **Ligar cliente:**
   - arrastar da lista "Aguardando instalação" até uma porta livre com sinal, ou tocar no cliente e
     depois na porta;
   - porta ocupada mostra cliente, endereço, contrato e situação, com "Liberar porta" e "Abrir
     ficha do cliente".
7. **Desfazer:** toda mudança (fusão, desfazer fusão, ligar, liberar) mostra um aviso por 2,8 s
   com "Desfazer". Desfazer faz a operação inversa no backend.
8. **Movimento** da referência, com os tokens do app:
   - curva `--gf-ease-out`;
   - linha nova se desenha em 550 ms;
   - alvo sob o dedo cresce em 220 ms;
   - destinos livres pulsam enquanto o técnico procura;
   - destino ocupado treme ±5 px em 360 ms;
   - painel e aviso sobem 10–12 px com fade em ~320 ms;
   - `prefers-reduced-motion` desliga tudo.

## Não-objetivos

- Sinal RX da ONU e régua de −8 a −28 dBm (orçamento óptico).
- Editar a perda de uma fusão: o backend não tem `PUT` de fusão. A perda aparece quando existe.
- Reordenar portas, trocar a numeração, cadastrar porta nova nesta tela (continua na ficha da
  caixa).
- Várias bandejas visíveis ao mesmo tempo: o diagrama mostra as ligações por fibra, e a bandeja
  aparece no detalhe e no rodapé, como hoje.
- Tela própria de conectores (DIO). Fibra ligada por conector aparece como ocupada, com o motivo.

## Antiobjetivos

- Arrastar que rouba a rolagem: no celular, a coluna precisa rolar com o dedo fora dos pontos.
- Linha que aponta para uma fibra que não está na tela, sem dizer para onde vai.
- Gravar sem o técnico perceber: toda gravação mostra o aviso e pode ser desfeita.
- Código do backend (`RATIO_1_8`, `FREE`) ou pontas A/B na tela.

## Abordagens consideradas

- **A · Ponteiro + SVG feitos aqui (escolhida).** Botões para fibras e portas, SVG para as linhas,
  `pointerdown/move/up` com captura e acerto do alvo pela posição. É o mesmo modelo do protótipo,
  não adiciona dependência e funciona com mouse, toque e teclado (tocar na origem e no destino).
- **B · CDK Drag & Drop.** Bom para cliente → porta, ruim para a linha que acompanha o dedo; teria
  dois sistemas de arrasto.
- **C · GSAP Draggable.** É o que a referência cita, mas são ~40 kB de biblioteca externa só para
  esta tela.

## Backend (feito em 2026-12-04)

`connectorized: boolean` no splitter:

- `SplitterRequest.connectorized?`: se vier nulo, vale `true` em CTO e `false` nas outras caixas
  (o mesmo padrão de hoje para `createServicePorts`).
- `SplitterResponse.connectorized`: sempre preenchido. Splitters antigos: `true` se alguma saída
  alimenta uma porta de atendimento, senão `false` (migração).
- **Regra:**
  - conectorizado cria uma porta de atendimento por saída (substitui `createServicePorts`, que
    fica aceito e é ignorado quando `connectorized` vier);
  - saída de splitter conectorizado não recebe fibra;
  - não conectorizado não cria portas.
- Depois: `npm run api:types`.

Até o campo chegar, o front trata a falta dele como "conectorizado se alguma saída tem porta".
Essa é a mesma regra da migração, então ninguém vê comportamento diferente quando o campo vier.

## Como fica a tela

```
┌───────────────────────────────────────────┐
│ ←  CTO-042            Fusões | Portas   ⋮ │  barra da página (tokens atuais)
│ CTO · Instalado · Splitter 1:8            │
│ 6 de 12 fibras emendadas ▓▓▓▓▓░░░░░  50%  │  (na aba Portas: 5 de 8 portas ocupadas)
├───────────────────────────────────────────┤
│ [Cabo 01 · chega ▾]     [Cabo 02 · sai ▾] │  seletores das colunas
│ [Tubo Verde ▾]                [Tubo ▾]    │  (só se o cabo tiver mais de um tubo)
│ 01 ●─────╮                     ● 01       │
│ 02 ●      ╰───────────────────● 02        │  linhas em SVG, cor da fibra de origem
│ 03 ●  ···············          ● 03       │  linha fantasma enquanto arrasta
│ …                                         │
├───────────────────────────────────────────┤
│ painel de baixo: dica | fibra escolhida | │  celular: fixo embaixo (≈236px)
│ detalhe da fusão | aviso com Desfazer     │  computador: coluna à direita (360px)
└───────────────────────────────────────────┘
```

**Fusões, regras de desenho:**

- **Linhas:** uma por fusão com as duas pontas visíveis, em curva bézier e na cor da fibra de
  origem, com contorno escuro por baixo.
  - Tocar numa fibra fundida destaca a linha dela e apaga as outras para 20%.
  - A ponta que está noutro cabo ou tubo não visível ganha um rótulo curto ao lado do ponto
    ("→ Cabo 03, Azul 4"), sem linha.
  - Fibra ocupada por outra coisa (splitter, porta, conector, outra caixa) fica com 35% e o motivo
    de `fiberPick` no rótulo de acessibilidade e no aviso ao tentar.
- **Os dois lados no mesmo cabo** são permitidos (sangria): a fibra de um lado não pode ser ela
  mesma do outro (`chosenOther`).
- **Pontos:** 24 px em alvo de 48×34 px. Linhas a cada 34 px. A coluna rola quando há mais de 12
  linhas.
  - Arrastar perto da borda de cima ou de baixo rola a coluna sozinho.
  - Fora dos pontos, o dedo rola normalmente: `touch-action: none` só nos pontos.
- **Quem é entrada e quem é saída** não depende da coluna: segue `spliceSides` (o cabo que chega
  é a entrada). A bandeja segue `trayForNewSplice`. Bandeja cheia e caixa sem espaço: aviso de
  erro, nada é gravado.
- **Rodapé** das bandejas como hoje ("Bandeja 1 · 3/12", Excluir na vazia).

**Portas, regras de desenho:**

- **Com splitter conectorizado:** uma seção por splitter conectorizado (o comum é um).
  - A entrada vem por uma linha vertical na cor da fibra que a alimenta, ou tracejada e cinza
    "sem fibra na entrada".
  - O leque vai do bloco "1:8" até as portas: linha cheia na cor da fibra de entrada quando a porta
    está ocupada, tracejada quando livre.
- **Sem splitter:** cada porta tem a bolinha ABNT da fibra direta.
- **Estado de cada porta:**
  - Livre com sinal: aceita cliente e pulsa enquanto se arrasta um cliente.
  - Ocupada: nome do cliente e contrato.
  - Reservada ou com defeito: cinza, com o motivo.
  - Sem sinal (porta sem origem): tracejada, "Sem sinal", não aceita cliente.
  - Soltar onde não pode: treme e mostra o motivo.
- **Lista "Aguardando instalação":**
  - quem entra: clientes ACTIVE sem `servicePortId` cuja CTO mais próxima é esta (`nearestBoxes`)
    e a menos de 500 m;
  - ordem: pela distância;
  - cada item mostra as iniciais, o nome, o endereço e a alça de arrastar;
  - sem ninguém: "Nenhum cliente esperando perto desta CTO".
- **Ligar:**
  - `PUT /customers/{id}` com o mesmo corpo e `servicePortId`; o backend valida "livre e com
    sinal";
  - erro: aviso com a frase do erro, e a porta volta.
- **Liberar:** `PUT` sem `servicePortId`. O cliente continua ativo e volta para a lista.
- **+ Splitter:** diálogo com a divisão (1:2…1:64) e "Conectorizado" ligado. Sem a opção
  "balanceado", que fica na ficha da caixa.

**Painel de baixo** (mesmo lugar nas duas abas), um estado por vez:

- **Dica** ("Arraste uma fibra até a outra coluna" ou "Arraste um cliente até uma porta livre"),
  com a legenda ABNT 1–12 na aba Fusões.
- **Escolhido** ("Verde 1 do Cabo 01 escolhida", com Cancelar).
- **Detalhe da fusão:** as duas fibras com seta, a perda ou "Perda não informada", "Bandeja N,
  posição P", Desfazer fusão e Concluir.
- **Detalhe da porta:** cliente e ações.
- Sem `canEdit`: só leitura (sem arrastar, sem Desfazer, sem Liberar); os detalhes continuam.

**Aviso com Desfazer:** componente da própria página (não o snackbar). Fica acima do painel de
baixo, por 2,8 s. Desfazer:

- fusão criada: apaga a fusão;
- fusão desfeita: recria com as mesmas fibras, pontas, bandeja e posição;
- cliente ligado: libera;
- porta liberada: religa a mesma porta.

Se o desfazer falhar, mostra o erro. A fileira de avisos tem `aria-live="polite"`.

## Onde fica cada coisa (proposta para o plano)

- `core/network/splice-geometry.ts` (puro): posição de cada linha, curva bézier, acerto do alvo
  por ponto (`hitRow(y, rows)`), rolagem automática perto das bordas.
- `core/network/port-board.ts` (puro): portas da CTO com origem (splitter conectorizado ou fibra
  direta), estado e motivo; clientes aguardando (`waitingCustomers`); conectorizado com fallback.
- `shared/common/drag-tracker.ts`: estado do arrasto (início, movimento além de 6 px = arrastar,
  senão toque, cancelamento), sem Angular, testado com eventos falsos.
- `features/box-splices/`:
  - `splice-board` (as duas colunas e o SVG), no lugar de `fiber-list`;
  - `port-board` (portas e leque);
  - `waiting-list`;
  - `board-panel` (painel de baixo), no lugar de `fiber-drawer`;
  - `undo-toast`;
  - a página orquestra.
- `BoxSheetStore` ganha:
  - `assignCustomer(customer, portId | null)`;
  - `restoreSplice(splice)` (recria com bandeja e posição).
  Os clientes vêm do `NetworkMapRepository`. Ao abrir por link direto, a página pede o
  carregamento se ele estiver vazio.
- Ficha da caixa: "Uma porta por saída" vira "Conectorizado (cada saída vira uma porta)" e envia
  `connectorized`. O texto do splitter na ficha ganha "· conectorizado".
- Saem `fiber-list`, `fiber-drawer` e `splice-detail` (as regras em `core/` ficam). Os specs saem
  com eles; os comportamentos que continuam são cobertos nos specs novos.

## Restrições

- Angular 22, OnPush, signals, zoneless. Orçamento de 4 kB de estilo por componente: o SVG e as
  animações em `styles.scss` (como na Etapa 3) se passar.
- Cores ABNT de `optical-catalog` (mesmas da lista atual), contorno nas claras (branco, amarelo,
  água-marinha) nos dois temas.
- Alvos ≥ 44 px de largura. Botões principais 48 px. Todo ponto tem `aria-label` ("Cabo 01, Verde
  1, livre").
- Escritas pessimistas: a linha nova aparece depois do sucesso. Enquanto grava, a linha fantasma
  fica pontilhada no lugar.
- Textos em pt-BR simples. A referência usa "fundida" e o app usa "emendada": fica **"emendada"**
  (já está no app e no glossário). A ação se chama "Emendar"; "fusão" continua como substantivo
  ("Perda da fusão", "Desfazer fusão").

## O que fica para quem constrói

- Medidas exatas no computador (até onde as colunas se afastam). Referência: colunas a 120 px das
  bordas do quadro, máximo 720 px de largura do quadro.
- Ordem dos itens no seletor de coluna: cabos na ordem chega → passa → sai, depois os splitters
  não conectorizados.
- Seleção inicial das colunas: `defaultSpliceCables`.

## Decisões tomadas sem o dono (revisar)

- Arrastar em qualquer sentido. A referência só arrasta da esquerda para a direita, mas aqui a
  entrada é decidida pelo papel do cabo, não pela coluna.
- O aviso com Desfazer é da página, não o snackbar do Material: precisa ficar acima do painel de
  baixo e animar como a referência.
- "+ Splitter" só na CTO sem splitter, criando conectorizado. Não conectorizado se cria pela ficha
  da caixa.
- A lista "Aguardando" esconde clientes com a CTO mais próxima a mais de 500 m, mesmo sem nenhuma
  outra CTO por perto.
- O termo é "emendada", não "fundida".
