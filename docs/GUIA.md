# Geo Fiber — Guia de uso

Este guia é para quem usa o Geo Fiber, seja você **técnico** documentando a rede ou alguém que só
quer **entender** o que está no mapa. As regras técnicas ficam na [especificação](SPECS.md).

## O que é o Geo Fiber

Uma rede FTTH (*fiber to the home*, fibra até a casa) leva internet por fibra óptica desde a
central da operadora até cada cliente. O Geo Fiber mostra essa rede no mapa e registra o que existe
em cada ponto: por onde passa cada cabo, o que tem dentro de cada caixa e qual cliente está ligado
em qual porta.

## Entrar e sair

- **Entrar:** abra o Geo Fiber, informe seu e-mail e senha e toque em **Entrar**. Se você abriu um link
  (ex.: as fusões de uma caixa), o sistema leva para ele depois de entrar.
- **Continuar conectado:** você não precisa entrar de novo a cada vez que abre o sistema; a sessão se
  renova sozinha. Ela termina quando você sai, depois de 14 dias sem uso, ou se o administrador
  desativar sua conta ou trocar sua senha.
- **Trocar sua senha:** no menu da conta (o círculo com a sua inicial, no alto à direita), toque em
  **Trocar minha senha**, informe a atual e a nova duas vezes. Você continua onde estava; nos outros
  aparelhos será preciso entrar de novo com a senha nova.
- **"Sua sessão expirou. Entre novamente.":** entre de novo; o sistema volta para a tela em que você
  estava. O que estava sendo digitado e não foi salvo se perde.
- **"Não foi possível conectar ao servidor do Geo Fiber.":** o servidor não respondeu. Confira a
  internet e toque em **Tentar novamente**. Isso não encerra a sua sessão.
- **"Muitas tentativas de entrar.":** depois de 5 senhas erradas seguidas, o sistema espera 15
  minutos antes de aceitar esse e-mail de novo. Se esqueceu a senha, peça ao administrador para
  trocá-la.
- **Sair:** no mapa, toque no ícone de pessoa (**Conta**), no pé da barra de ferramentas, e em **Sair**.
  O menu também mostra seu nome, o provedor em que você está e seu papel nele: **Técnico** (opera a
  rede), **Administrador** (opera a rede e cuida das contas) ou **Visualizador** (só consulta).
- **Se você é Visualizador:** você vê o mapa, as fichas, as fusões, o rastreio e o impacto, mas não
  aparecem os botões de criar, editar, excluir nem de importar, e o menu **Mais** não mostra **Modelos de caixas e cabos**. Se precisar alterar algo, peça a um
  técnico ou ao administrador.
- **"Seu usuário não está em nenhum provedor ativo.":** sua conta existe, mas nenhum provedor dá acesso
  a ela agora (o administrador desativou você, ou o provedor foi desativado). Fale com o administrador.

## Provedores

Cada provedor de internet tem a **própria rede** e a **própria equipe** no Geo Fiber: ninguém de um
provedor vê o que é de outro. Uma pessoa pode trabalhar para mais de um (por exemplo, um técnico
terceirizado) e usa sempre o mesmo e-mail e senha.

- **Em qual provedor estou?** No menu **Conta**, abaixo do seu nome.
- **Trocar de provedor:** no menu **Conta**, em **Trocar de provedor**, toque no outro. O sistema
  recarrega e abre o mapa do outro provedor. Ao entrar, o Geo Fiber abre o último provedor que você usou.
- **Papel por provedor:** você pode ser administrador num provedor e técnico em outro.
- **Dono da plataforma** (quem mantém o Geo Fiber): no menu **Mais** da barra de cima, **Provedores** lista todos os
  provedores com quantas pessoas e quantos elementos cada um tem — sem ver a rede deles. Em
  **Novo provedor**, informe o nome e o primeiro administrador (nome, e-mail e uma senha inicial com
  pelo menos 8 caracteres); se o e-mail já tem conta, a pessoa só ganha acesso ao provedor novo e a
  senha dela não muda. **Renomear** muda o nome. **Desativar** (com confirmação) tira o acesso de toda
  a equipe na hora; a rede fica guardada e volta ao **Reativar**.
- **Equipe de um provedor** (dono da plataforma): em **Provedores**, toque em **Equipe** na linha do
  provedor. É a mesma tela de **Usuários**, só que daquele provedor: cadastrar alguém (por exemplo, um
  administrador novo quando o antigo saiu), **Tornar administrador**/**Tornar técnico**, **Desativar**
  (tira a pessoa só deste provedor; ela continua nos outros) e **Reativar**.
- **Pessoas** (dono da plataforma): em **Provedores**, toque em **Pessoas** para ver todas as contas e os
  provedores de cada uma. Use a busca para achar alguém pelo nome ou e-mail. **Bloquear** (com
  confirmação) tira o acesso da pessoa a **todos** os provedores na hora; **Desbloquear** devolve.
  **Trocar senha** funciona para qualquer conta — é aqui que se ajuda quem trabalha para mais de um
  provedor e esqueceu a senha.

## Demonstração

Quer conhecer o Geo Fiber sem criar conta? Na tela de entrada, se aparecer o botão **Experimentar sem
cadastro**, toque nele. Em instantes você entra num mapa com uma rede de exemplo (caixas, cabos e
clientes) que é só sua: ninguém mais vê o que você mexer.

- Pode mexer à vontade: criar, mover, apagar, ver as fusões e rastrear a fibra.
- No alto do mapa há um aviso, por exemplo **Demonstração · os dados somem em 23 h**. Passado o prazo,
  tudo some.
- **Começar de novo** (no aviso) apaga o que você fez e abre uma rede de exemplo nova. O sistema pede
  confirmação antes.
- Quando o tempo acaba, você volta à tela de entrada com o aviso **A demonstração terminou. Comece
  outra.** É só tocar de novo em **Experimentar sem cadastro**.
- Se aparecer "Muitas demonstrações abertas deste endereço", espere uma hora; se aparecer "A demonstração
  está cheia agora", tente mais tarde.
- Na demonstração só dá para cadastrar pessoas com e-mail novo. Essas contas valem só na demonstração:
  não dá para usá-las depois num provedor de verdade.

## Gerenciar usuários (administrador)

No menu **Mais** da barra de cima, toque em **Usuários**: aparece a lista da
equipe **deste provedor**, com o papel e a situação (**Ativa** ou **Desativada**). A sua conta aparece
com "(você)".

- **Alguém entrou na equipe:** toque em **Cadastrar**, informe nome, e-mail, uma senha com pelo menos
  8 caracteres e o papel. Passe a senha à pessoa por um meio seguro. Se o e-mail já tem conta (a
  pessoa trabalha para outro provedor), aparece "Usuário já existia e foi adicionado a este provedor.":
  ela entra com a senha que já usa, e a que você digitou é ignorada. Se aparecer "Este e-mail é de uma
  conta de demonstração. Use outro e-mail.", o e-mail foi usado numa demonstração; cadastre a pessoa com
  outro e-mail.
- **Os papéis:** a rede é do provedor, não de quem cadastrou cada item.
  - **Técnico:** cria e altera a rede.
  - **Administrador:** cria e altera a rede e cuida da equipe.
  - **Visualizador:** vê a rede, rastreia e consulta impacto; não altera nada. Bom para atendimento,
    vendas ou quem só precisa consultar.
- **Mudar o papel:** toque em **Mudar papel** na linha da pessoa e escolha o novo papel. Vale só para
  este provedor e vale na hora no servidor; a tela dela se ajusta na próxima ação que ela fizer. Você não pode mudar o seu próprio papel.
- **Um técnico saiu da equipe:** toque em **Desativar** na linha dele e confirme. Ele perde o acesso a
  este provedor na hora (se trabalha para outro provedor, lá continua normal). O que ele cadastrou continua na rede e
  qualquer técnico ou administrador pode alterar. Se ele voltar,
  toque em **Reativar**. Você não pode desativar a sua própria conta.
- **Alguém esqueceu a senha:** toque em **Trocar senha** na linha da pessoa, defina uma senha
  temporária (pelo menos 8 caracteres) e passe para ela. As sessões abertas dela são encerradas e
  ela entra com a senha nova. Se trocar a sua própria senha, o sistema pede para você entrar de novo.
  Se a pessoa também trabalha para outro provedor, só ela pode trocar a própria senha.
- **"Seu acesso é só para consultar a rede.":** a pessoa é Visualizador. Se ela precisa alterar a rede,
  mude o papel dela para Técnico.

## Histórico (administrador)

Mostra quem mudou o quê e quando na rede do provedor. Só o **Administrador** vê; é só consulta (não dá para
desfazer por aqui).

- **Abrir:** menu **Mais** da barra de cima, **Histórico**. Ou, na ficha de um cabo, caixa ou OLT, menu ⋮
  **Ver histórico**; na ficha do cliente, o botão de histórico. Assim a lista já mostra só aquele item;
  toque em **Ver tudo** para voltar à lista completa.
- **Ler a lista:** os dias vêm em ordem, do mais novo ao mais antigo. Cada linha diz a hora, quem fez (e o papel
  que a pessoa tem hoje) e o que fez, como "criou a caixa CTO-01". "Sistema" quer dizer que nenhuma pessoa fez
  (rotina automática). Toque em **Carregar mais** para ver as mais antigas.
- **Filtrar:** por tipo de item, ação (criou, alterou, excluiu), pessoa, período e pelo nome do item.
- **Ver o detalhe:** toque numa linha. Numa alteração você vê cada campo com o valor de antes e o de depois; numa
  criação ou exclusão, os campos do item. Excluir um cabo mostra também os tubos e as fibras que saíram junto
  (se forem muitos, fica recolhido: toque em "Mostrar … itens de dentro"). **Esc** ou o X fecha.
- **Ver no mapa:** no detalhe, toque em **Ver no mapa** (só aparece quando o item tinha posição) para ver onde o item ficava, mesmo depois de excluído. Ele
  aparece em cinza tracejado, sem clique, com a faixa "Onde ficava …" (exclusão) ou "Onde ficava … antes da alteração" (o item foi movido: o tracejado é onde ele estava; o lugar novo é o do próprio item no mapa) ou "Posição de …" (criação e outras alterações); feche pelo X da faixa. Itens sem
  posição (como uma pessoa da equipe) não têm o botão.

## Como usar o mapa

Tudo o que aparece no mapa vem do servidor e fica salvo nele: recarregar a página não perde nada.

- **Barra de cima:** fica por cima do mapa, um pouco transparente. À esquerda, o nome do provedor em
  que você está. No meio, a **busca**. À direita: **Ajuda** (O que estou vendo?, Glossário), **Mais**
  (Modelos de caixas e cabos, Importar KMZ/KML, Usuários e Provedores, conforme o seu papel), o tema claro/escuro
  e a sua conta (trocar de provedor, Sair). No celular, Ajuda e tema ficam dentro de **Mais**. No
  computador ela fica só uma linha fina com ícones, para sobrar mapa, e cresce quando você passa o
  mouse por cima (ou aperta **/** para buscar).
- **Buscar:** digite parte do nome de um cliente, caixa, OLT ou cabo (pode ser sem acento: "joao",
  "cto 12"). Escolha na lista: o mapa vai até o item e abre a ficha. Atalho: tecla **/**.

- **Ícones do mapa:** gabinete com placas = **OLT**; caixa em pé = **CTO**; cilindro em pé com as entradas embaixo =
  **CEO**; gaveta larga com conectores = **DIO**; casa = **cliente**. A bolinha no canto é a situação. A Legenda
  mostra os mesmos ícones com o nome.
- **Ver um item:** clique num marcador ou num cabo. Um balão mostra o nome, o tipo, a situação e
  os detalhes. No cabo, o balão também diz **de onde para onde** ele vai (ex.: "De OLT-CENTRO para
  CEO-01"). Para editar, toque no botão **"Toque aqui para editar"** do balão (ou clique de novo no
  mesmo item).
- **Adicionar elemento:** na barra da esquerda, escolha "Adicionar elemento", o tipo (OLT, CTO,
  CEO ou DIO) e clique no mapa. Preencha o formulário e salve. Depois de escolher o tipo, a janela
  de escolha fecha e aparece no alto do mapa a faixa **"Criar CTO"**: toque nela para trocar o tipo,
  ou no X para parar de criar. Ao entrar na criação, o item que estava selecionado deixa de estar e a
  ficha dele fecha.
- **Traçar cabo:** escolha "Traçar cabo" e a função (Backbone, Alimentação...). Clique no mapa para
  marcar o caminho; **clique numa OLT ou caixa** para começar ou terminar nela. Termine com
  **Concluir**, na faixa do topo (no computador, o duplo clique também termina); o X cancela. Toda
  caixa ou OLT em que você clicou no caminho aparece em "Caixas do cabo", já marcada: a primeira é o
  início, a última o fim e as do meio são passagens. Desmarque a que não faz parte do cabo; com menos
  de duas marcadas o cabo fica sem lista. **Montar tubos e fibras agora** já vem marcado: escolha as
  fibras por tubo e o cabo nasce pronto para emendar.
- **Mover:** "Mover elemento" deixa arrastar OLTs e caixas; "Mover cabo" deixa arrastar os pontos
  do cabo clicado. A posição é salva ao soltar; se o servidor recusar, o item volta para onde
  estava.
- **Excluir:** na ficha da caixa, da OLT ou do cabo, toque em **⋮ (Mais ações) → Excluir** (ou use a
  lixeira do item na legenda). O sistema sempre pede confirmação. O servidor pode recusar (ex.:
  caixa que ainda tem cabos) e a mensagem explica o motivo.
  **Cabo:** ao excluir, saem junto os tubos e as fibras livres; a confirmação diz quantos. Se alguma fibra
  estiver **ligada** (fusão, conector, porta) ou **reservada**, o sistema não exclui e avisa: desfaça as
  ligações ou libere a reserva e tente de novo.
- **Ferramentas e controles:** à esquerda ficam só as ferramentas de edição (selecionar, novo
  elemento, traçar cabo, mover, editar traçado). No canto inferior esquerdo fica a barra de controles:
  **Camadas** (ruas ou satélite), **Legenda**, **Minha localização**, **Enquadrar** (mostra tudo) e
  **+ / −** (zoom). Camadas e legenda abrem acima dessa barra, uma de cada vez; a barra não sai do lugar
  quando uma ficha abre. No celular a legenda começa fechada.
- **Legenda:** **Filtrar a lista** pelo nome (esconde do mapa o que não combina), filtre pela
  situação e use o olho para esconder um tipo do mapa. **Esc** fecha a Legenda (ou as Camadas).
- **Telas de apoio** (Modelos, Importar, Usuários, Provedores): têm a mesma barra do mapa, com
  **Voltar ao mapa** ao lado do nome do sistema; conta, tema e Glossário continuam no lugar de sempre.
  Em Pessoas e na equipe de um provedor, **Voltar aos provedores** fica acima do título.
- **Balão do item:** ao tocar num elemento ou cabo, o mapa desliza para o balão de informações ficar no
  meio da parte livre da tela (fora da ficha e das barras).
- **Cabos:** a cor diz o tipo e a espessura a importância (principal mais grosso, drop mais fino); o
  tracejado diz a situação. De perto, um pontinho branco marca onde o cabo passa por uma caixa.
- **Barra de baixo:** mostra quantos elementos e cabos estão à vista. **Detalhes técnicos** mostra
  também a posição do cursor, o centro, o zoom e o sistema de coordenadas.
- **Mapa afastado:** para não encher a tela, os itens somem por importância: primeiro as CTOs, depois as
  CEOs e, por último, as OLTs. O **"+12"** num marcador diz quantos itens próximos ele representa;
  toque no número para aproximar e separar.
- **Ver os clientes:** toque numa **CTO** para ver os clientes ligados a ela, ou procure o cliente pelo nome.
  Eles não aparecem só por aproximar o mapa. Cliente sem CTO só aparece pela busca ou pela Legenda.
- **Modelos:** atalhos que preenchem o formulário (ex.: "CTO 1x8", "Alimentação 12 fibras").
  Editar um modelo não muda o que já está no mapa.
- **Clientes** aparecem no mapa em verde, por enquanto só para consulta.
- **Foco:** ao selecionar um item, o resto do mapa fica mais apagado para o item escolhido se
  destacar. Os elementos do cabo aberto continuam normais.
- **Tema claro/escuro:** o tema muda só os painéis, fichas e janelas. O mapa continua o mesmo
  (ruas ou satélite, à sua escolha no seletor de mapas).
- **Zoom bem perto:** nos zooms mais altos o fundo fica um pouco borrado, porque o mapa amplia a
  última imagem disponível. É normal: os elementos e cabos continuam no lugar certo.

### Como ler as fichas

Toda ficha (cabo, caixa, OLT e cliente) abre com **uma linha só** no alto:

- **À esquerda, o que chega; no meio, o item; à direita, o que sai.** Numa caixa, por exemplo,
  "CABO-01 → CTO-05 → CABO-03" quer dizer que o CABO-01 traz o sinal e o CABO-03 leva adiante. Se
  houver muitos, aparecem 3 e um "+2".
- **A forma da linha diz a situação** (a cor só reforça):

  | Linha | Quer dizer |
  |---|---|
  | cheia | funcionando (instalado ou ativo) |
  | tracejada (– – –) | planejado, ainda não existe na rua |
  | traço longo (—— ——) | reservado ou bloqueado |
  | pontilhada (· · ·) | desativado ou cancelado |
  | traço e ponto (—·—·) | danificado ou rompido |

- **Abas:** logo abaixo da linha. A ficha sempre abre no **Resumo**; só a parte de baixo rola, as
  abas ficam sempre à vista.
- **"3/12":** é sempre **ocupado/total** — "3/12 posições" é uma bandeja com 3 emendas e espaço para
  12; "6/8 ocupadas" são 6 portas em uso de 8.
- **Bolinhas coloridas** são fibras e tubos nas cores da norma, sempre com o número por cima. Passe
  o mouse para ver o nome ("Fibra 3 · Branco").
- No celular (ou janela estreita), a ficha vira uma gaveta que sobe da parte de baixo da tela. Ela
  abre baixa (cerca de um terço da tela) para o item continuar à vista no mapa. Arraste a **alça**
  (o tracinho no alto da gaveta) para cima para ver mais, quase até o alto da tela, ou para baixo para
  diminuir. Se arrastar até quase o fim, a ficha fecha. Os botões de ação da ficha quebram linha
  quando não cabem.

### Ficha do cabo

Ao clicar num cabo, abre à direita a **ficha do cabo**, com as abas **Resumo** e **Fibras**:

- No alto, uma frase diz **de onde o cabo sai, por onde passa e onde termina** (ex.: "Este cabo sai
  de OLT-CENTRO, passa por CTO-01 e termina em CEO-01"). As caixas e OLTs do cabo ganham um anel
  no mapa.
- **Por onde o cabo passa:** clique em "Editar lista" para montar o caminho. Adicione pelo seletor
  ou com **"Escolher no mapa"** (cada OLT/caixa clicada entra no fim da lista). Use as setas para
  ordenar: o primeiro é o início e o último é o fim. Salve com "Salvar lista". Enquanto escolhe no
  mapa, clicar em outro cabo não abre a ficha dele (para não perder a lista): salve ou cancele antes.
- **Tubos e fibras:** num cabo novo, escolha quantas fibras vão em cada tubo e clique em "Criar
  tubos e fibras"; o sistema cria tudo de uma vez, nas cores da norma. Abra um tubo para ver as
  fibras: número no tubo e no cabo, cor, situação e o que está ligado em cada ponta. Pelo menu ⋮
  dá para marcar uma fibra livre como **rompida** ou **reservada** (e voltar a disponível).

### Dentro da caixa

Ao clicar numa caixa (CTO, CEO ou DIO), abre à direita a **ficha da caixa**. No alto, uma frase
resume o que há nela (ex.: "Esta caixa recebe 2 cabos. Tem 1 splitter e 8 portas de atendimento
(3 com cliente).").

Abas: na **CEO** e no **DIO**, Resumo · Fusões · Splitters; na **CTO**, Resumo · Portas (e Fusões,
se a caixa tiver bandeja ou conector). Em Fusões, cada conector aparece como uma linha: a fibra de
um lado à esquerda, a fibra do outro lado à direita.

- **Cabos nesta caixa:** clique num cabo para abrir a ficha dele.
- **Fusões:** a ficha mostra quantas fusões e bandejas existem (ex.: "5 fusões em 2 bandejas") e o
  botão **Ver fusões**, que abre a tela de fusões (veja abaixo). Toda caixa tem o botão no Resumo,
  inclusive a CTO sem bandeja.
- **Conectores:** ligações removíveis entre duas fibras (comuns no DIO).
- **Splitters:** dividem o sinal de uma fibra em várias saídas. Escolha a divisão (1:2 a 1:64) e
  ligue a fibra de entrada. Numa CTO, o splitter já cria uma porta de atendimento para cada saída.
- **Portas de atendimento** (CTO): onde o cliente é conectado. Cada porta mostra de onde vem o
  sinal e qual cliente usa. Pelo menu ⋮ dá para trocar a origem ou excluir a porta.

As pontas da fibra (A e B) ficam escondidas; o padrão serve na maioria dos casos. Quem precisar
pode ligar "Mostrar pontas (avançado)" no diálogo.

### Fusões e portas da CTO

O diagrama de fusões mostra, para cada fibra da caixa, para onde ela vai. Ele tem endereço próprio
(ex.: `/caixas/…/fusoes`): dá para mandar o link para outro técnico ou para o atendimento.

Na **CTO** a tela tem duas abas, **Fusões** e **Portas**, e abre em Portas. Nas outras caixas há só
Fusões. No alto, uma barra mostra quanto já está feito ("6 de 12 fibras emendadas" ou "5 de 8
portas ocupadas").

**Fusões**

- **Duas colunas:** em cada uma você escolhe um cabo (e o tubo, se ele tiver mais de um) ou um
  splitter. A tela abre com o cabo que chega à esquerda e outro cabo à direita.
- **Cada fibra é uma bolinha** com a cor e o número (01 a 12). As emendas aparecem como linhas
  entre as duas colunas, na cor da fibra. Se a outra ponta está num cabo que não está na tela, o
  ponto mostra para onde vai ("→ Cabo 03, Azul 4").
- **Para emendar:** arraste a bolinha de uma coluna até a bolinha da outra e solte. Ou toque numa e
  depois na outra. Não importa o lado: o sistema sabe qual cabo chega e qual sai, e escolhe a
  bandeja sozinho. Enquanto você arrasta, as fibras livres do outro lado pulsam e as ocupadas ficam
  apagadas. Se soltar numa fibra que já está emendada ou ocupada, ela treme e o aviso diz por quê.
- **Toque numa fibra emendada** para ver as duas fibras, a perda ("Perda não informada" quando não
  foi medida) e o lugar ("Bandeja 1, posição 2"), com **Desfazer fusão**, **Rastrear sinal** e
  **Concluir**.
- **Splitter:** um splitter com saídas para fusões aparece no seletor da coluna, com a entrada e as
  saídas. Arraste uma fibra até ele para ligar. O de saídas para clientes aparece só com a entrada (as
  saídas estão na aba Portas).
- **Bandejas:** não é preciso criar bandeja antes de emendar: a primeira fusão cria uma com 12
  posições, e outra quando a anterior enche. O rodapé mostra cada bandeja com a ocupação
  ("Bandeja 1 · 3/12"); o número de posições pode ser trocado (12 ou 24), sem ficar abaixo das usadas.
  **+ Bandeja** cria a próxima antes de emendar. Uma bandeja vazia tem **Excluir**. O rodapé aparece
  mesmo quando nenhum cabo chega à caixa: se a caixa não deixa ser excluída por causa de uma bandeja,
  abra **Ver fusões**, aba Fusões, e exclua a bandeja ali. O campo "Quantas
  bandejas cabem" do cadastro da caixa (CEO ou CTO, opcional) é o limite: chegando nele, o "+ Bandeja"
  fica desligado e diz "Cabem N bandejas nesta caixa.".

**Sangria (cortar uma fibra na caixa)**

- Num cabo que **passa** pela caixa, as fibras seguem direto. Para usar uma delas aqui (por exemplo,
  levar o sinal a um splitter e mandar o resto adiante), toque na fibra e escolha **Cortar aqui**.
- A fibra cortada aparece em duas linhas: **"· chega"** é a parte que vem de antes da caixa e **"· segue"**
  é a parte que continua até o fim do cabo. Cada uma se emenda como qualquer fibra. As outras fibras do
  cabo continuam passando direto.
- Enquanto as duas partes estão livres, tocar numa delas mostra **Desfazer corte**, que junta a fibra de
  novo.
- Nas outras caixas do cabo aparece só a parte da fibra que passa por ali. Enquanto houver fibra
  cortada numa caixa, ela não pode sair da lista de caixas do cabo nem mudar de lugar nela.

**Splitter desbalanceado (porcentagem de cada saída)**

- Um splitter **desbalanceado** divide o sinal em partes diferentes. O 1:2 de derivação é o mais comum:
  "10/90" quer dizer que a saída 1 leva 10% do sinal (para a caixa) e a saída 2 leva 90% (segue para a
  próxima caixa).
- Ao criar ("+ Splitter" na tela de fusões, ou "Novo splitter" na ficha com **Balanceado** desligado),
  escolha a proporção. No 1:2, há uma lista (a saída 1 é sempre a menor) e "Outra" para digitar. Nas
  outras divisões, as saídas já vêm com partes iguais: mude só a que for diferente e toque em **Dividir o
  resto igualmente**. Elas precisam somar 100%.
- Para **atender clientes**, o comum é todas as portas receberem o mesmo sinal. Se uma parte do sinal segue
  para outra caixa, use um 1:2 desbalanceado (saídas para fusões) e ligue a saída menor na entrada de um 1:8
  balanceado (saídas para clientes). A tela lembra disso ao criar.
- O nome mostra a proporção ("Splitter 1:2 10/90") e cada saída a sua parte ("Saída 1 · 10%").
- **Perda de cada saída:** a ficha da caixa mostra quanto sinal cada saída perde. Sem valor informado,
  vale um **padrão** de referência ("Perda 10,5 dB (padrão)"). Se você souber o valor do fabricante,
  toque em **Perda da saída** e informe; em branco, volta ao padrão.
- Splitter desbalanceado cadastrado antes disso aparece com "Proporção das saídas não informada": toque em
  **Informar proporção**.

**Splitter ligado em splitter (derivação)**

- Para documentar uma derivação (por exemplo, um 1:2 desbalanceado cuja saída menor entra num 1:8 na
  mesma caixa), escolha um splitter numa coluna e o outro na outra coluna.
- Arraste a **saída** de um até a **entrada** do outro (ou toque numa e depois na outra). Não precisa de
  cabo entre os dois. Aparece "Saída 1 do Splitter 1:2 ligada à entrada do Splitter 1:8.", com Desfazer.
- Tocar na saída ou na entrada ligadas mostra a ligação, com **Desfazer ligação**.
- A saída de um splitter "para clientes" não se liga a outro splitter, e a ligação não pode fazer o
  sinal voltar ao mesmo splitter.
- O rastreio e o impacto passam pela ligação: o cliente do 1:8 aparece no caminho da OLT.

**Portas (só na CTO)**

- **Com splitter de saídas para clientes:** o splitter ("1:8") se abre em linhas até as portas P1…P8. Linha
  cheia é porta ocupada; tracejada, porta livre. Cada porta mostra o cliente e o contrato, ou
  "Livre".
- **Sem splitter:** cada porta mostra a bolinha da fibra que a alimenta, ou "Sem sinal". O aviso
  "Esta CTO atende direto pelas fibras do cabo." tem o botão **+ Splitter**, que pergunta **para onde vão as
  saídas**: **Clientes** (cada saída vira uma porta desta CTO) ou **Fusões** (cada saída emenda numa fibra
  que segue para outra caixa, como no primeiro nível de uma rede em cascata).
- **Aguardando instalação:** lista os clientes ativos, ainda sem porta, cuja CTO mais próxima é esta
  (até 500 m). Arraste o cliente até uma porta livre, ou toque nele e depois na porta.
- **Toque numa porta ocupada** para ver o cliente, o endereço, o contrato e a situação, com
  **Liberar porta** e **Abrir ficha do cliente**.

**Desfazer:** toda mudança (emendar, desfazer fusão, ligar cliente, liberar porta) mostra um aviso
por alguns segundos com **Desfazer**. Se algo mudou nesse meio-tempo (outra pessoa mexeu na caixa),
o aviso mostra o erro e a tela recarrega.

**Voltar** leva ao mapa com a caixa selecionada, no mesmo lugar em que você estava.

**Ajuda:** o **?** no canto superior direito explica como emendar (com as cores das fibras de 1 a 12)
ou como ligar clientes. Ele abre quando você passa o mouse por cima; no celular, toque nele.
O diagrama ocupa a tela inteira. Quando você escolhe uma fibra, uma emenda ou uma porta, os detalhes
aparecem à direita (no computador) ou embaixo (no celular).

Na ficha da caixa, ao criar um splitter numa CTO, a opção **Saídas para clientes (cada saída vira uma
porta)** já vem ligada. Desligue para um splitter cujas saídas vão ser emendadas em fibras. Para mudar
depois, use **Trocar para fusões** ou **Trocar para clientes** no splitter, na ficha da caixa. Só dá
enquanto nenhuma saída tiver fibra ou cliente ligado.

### Importar a rede de um KMZ ou KML

Use quando a rede já está desenhada em outro sistema (OZMap, Google Earth). Abra **Importar KMZ/KML**
no menu **Mais** da barra de cima.

1. **Escolha o arquivo** (.kmz ou .kml), arrastando ou pelo botão.
2. **Veja os grupos.** Itens com o mesmo ícone e pasta ficam juntos. Cada grupo mostra quantos itens
   tem, quantos são novos e quantos já existem, e alguns nomes. Se a pasta ou os nomes começam com
   CTO, CEO, DIO ou OLT, o tipo já vem sugerido: confira.
3. **Escolha o que cada grupo vira.** Pontos: CTO, CEO, DIO, OLT ou Ignorar. Linhas: Backbone,
   Alimentação, Distribuição, Drop, Interconexão ou Ignorar; para cabos, informe quantas fibras
   têm. Enquanto algum grupo estiver sem escolha, o botão Importar fica desligado.
4. **Ajuste item a item, se precisar.** Toque em **Abrir** no grupo: troque o tipo de um item ou
   mande ignorá-lo.
5. **Confira no mapa.** A prévia mostra o que será criado. "Ver no mapa" leva ao mapa já enquadrando
   a importação.
6. **Importe.** Tudo é gravado de uma vez. Se der erro, nada é gravado.

Itens que já existem não são mexidos. Se um elemento existe mas mudou de lugar, aparece a opção
**Atualizar posição** no item; por padrão ela fica desligada. Importar de novo não duplica, e nada é
apagado porque sumiu do arquivo.

As pontas dos cabos novos são ligadas à caixa ou OLT mais próxima (até 15 m). Fusões e fibras
continuam sendo registradas na tela de fusões.

### Rastrear o caminho da fibra

Para saber por onde o sinal passa, toque no ícone de rota (**Rastrear**):

- na **caixa**, no cabeçalho: mostra o caminho desta caixa;
- num **splitter**, na lista de splitters da caixa: mostra o caminho desse splitter;
- numa **fibra**, dentro da ficha do cabo (abra o tubo): mostra o caminho dessa fibra;
- numa **emenda**, na tela de fusões (toque na fibra emendada e em **Rastrear sinal**): volta ao
  mapa com o caminho dela.
- numa **porta PON** da OLT, na aba Portas: o ícone de rota mostra o caminho do sinal que sai daquela
  porta, até os clientes. O ícone de pessoas, ao lado, mostra quem fica sem sinal se aquela porta parar.

A ficha **Por onde passa o sinal** mostra:

- **Até a OLT**: de onde vem o sinal.
- **Até os clientes**: para onde o sinal vai.
- **Caminho**: os passos em ordem, com a fibra (cor e tubo) em cada cabo, até o primeiro splitter. No mapa, o caminho aparece na **cor da própria fibra** (amarelo, verde, etc.), com contorno escuro, e o resto do mapa fica mais claro.
- **Até os clientes, a rede inteira aparece no mapa**: depois de cada splitter, todos os ramos são
  desenhados, até as últimas caixas. Cada cabo aparece só no pedaço por onde o sinal passa (se o cabo
  segue adiante da caixa, o resto dele não fica destacado).
- **Onde para**: se o caminho para em algum ponto, aparece a frase do motivo. No mapa, esse ponto
  tem um marcador vermelho; toque nele para ver a frase.
- **Saídas** (até os clientes, quando o caminho chega a um splitter, por exemplo a partir de uma porta
  da OLT): quantas saídas têm cliente, quantas estão livres e quantas estão **ligadas, sem clientes**
  (já levam o sinal até outra caixa, mas ninguém foi ligado lá ainda). "Ver esta saída" mostra só
  aquela saída; "Voltar" volta. Numa rede muito grande, algumas saídas dizem "abra para ver os
  clientes": o mapa não mostrou tudo de uma vez, então abra a saída para ver o resto. Em **Onde para**
  aparecem só os problemas antes do primeiro splitter; os de cada saída estão no resumo dela.

**Voltar** aparece sempre que o rastreio veio de outro item: se você abriu uma saída de splitter, volta
para o rastreio anterior; se não, fecha o rastreio e reabre o cabo, a caixa ou a OLT de onde você saiu.

Uma ficha por vez: ao abrir o rastreio, a ficha do cabo, da caixa ou da OLT fecha, e o contrário
também vale.

### Ver o impacto de uma manutenção

Antes de mexer num equipamento, toque em **Ver clientes afetados** na ficha do cabo, da caixa ou da
OLT. Para uma **porta PON** só, abra a aba **Portas PON** da OLT e toque no ícone de pessoas da porta
("Ver clientes afetados por esta porta"). A ficha **Impacto de manutenção** mostra:

- o nome do item analisado, abaixo do título;
- o resumo: "Se este cabo sair, 12 clientes ficam sem sinal, em 3 caixas.";
- as contagens: clientes, caixas, OLTs e cabos que dependem do item (sem contar o próprio item analisado);
- a lista de clientes agrupada por caixa. Toque numa caixa para ver onde ela fica no mapa.

No mapa, o cabo analisado aparece em roxo grosso e os cabos que levam o sinal até os clientes afetados, em
roxo mais fino; as caixas, clientes e OLTs afetados aparecem como marcadores. Se
a lista for longa (mais de 2000 clientes), a ficha avisa, e o total continua o real.

Só o caminho gravado conta: se existir outra ligação que não esteja cadastrada, ela não aparece aqui.

**Atendimento (quem não é técnico):** o aviso costuma chegar com o nome de um cliente ou de um
equipamento.
1. Digite o nome na **busca** da barra de cima e escolha na lista.
2. Na ficha da caixa, do cabo ou da OLT, toque em **Ver clientes afetados**. Na ficha de um cliente,
   toque em **Ver clientes afetados nesta caixa** (mostra todos que dependem da mesma caixa).
3. Para fechar, toque no X.

Para uma porta da OLT, use o ícone de pessoas da porta, na aba **Portas PON** da ficha da OLT.

### Portas PON da OLT

Ao clicar numa OLT, abre a **ficha da OLT**: quantas portas PON existem, quantas estão em uso e os
cabos que saem dela (clique para abrir a ficha do cabo). Abas: **Resumo** e **Portas PON** (cada
placa mostra quantas portas estão ocupadas, ex.: "6/8 ocupadas").

- **Adicionar portas:** escolha a placa e quantas portas (1, 4, 8 ou 16). A numeração continua de
  onde a placa parou. Enquanto cria, a ficha mostra "Criando porta 3 de 16…".
- **Ligar fibras às portas:** abre o quadro de ligações, igual ao de fusões. À esquerda ficam as
  portas PON de uma placa; à direita, as fibras de um cabo que sai da OLT (troque placa, cabo e tubo
  nos seletores do topo). Arraste a fibra até a porta, ou toque numa e depois na outra. O aviso tem
  **Desfazer**. Toque numa porta ligada para ver a fibra e **Desligar**.
- Pelo menu ⋮ de cada porta: **Desligar fibra**, marcar como **reservada** ou **com defeito**, ou
  **excluir** (só sem fibra).
- **Módulo da porta:** cada porta mostra o módulo (SFP) que usa, como "Módulo GPON C+", ou "Sem
  módulo". Passe o dedo ou o mouse sobre ele para ver a potência. Troque pelo menu ⋮ da porta
  (**Usar módulo …** ou **Tirar o módulo**), na placa inteira (botão do chip ao lado de "Placa 1") ou na OLT
  inteira (**Módulo em todas as portas**). A fibra ligada não muda.

### Módulos da porta PON

O módulo (SFP) é a peça encaixada em cada porta PON. Ele define com que força a porta manda o sinal
(**potência de saída**) e até onde a ONU do cliente consegue ouvir (**sensibilidade**). Esses dois números
vão ser o começo e o limite da conta do sinal que chega ao cliente.

O administrador cuida da lista em **Módulos da porta PON**, no menu **Mais**. Ela já vem com os tipos
comuns (GPON B+, C+, C++ e XGS-PON N1, N2, E1), com a potência mais baixa de cada tipo, para a conta não
prometer sinal melhor que o real. Para cadastrar o módulo de um fabricante, use **Cadastrar**: escolha a
tecnologia e a classe (os números de referência aparecem sozinhos) e troque pelos da folha do fabricante.
Um módulo usado por alguma porta não pode ser excluído: troque o módulo dessas portas antes.

### Relatórios em planilha

No menu **Mais**, **Relatórios** baixa planilhas para abrir no Excel ou no Google Planilhas:

- **Ocupação das portas PON:** cada porta da OLT e quantos clientes ela atende.
- **Ocupação das CTOs:** portas livres, ocupadas e indisponíveis de cada CTO.
- **Resumo da rede:** quilômetros de cabo por função e situação, caixas, OLTs, clientes e portas.

Em **De onde**, escolha a rede toda ou só a área que estava na tela do mapa (abra o mapa, enquadre a
região e volte). A lista de **clientes afetados** baixa na ficha de impacto e o **histórico**, na tela
Histórico; os dois também pelo botão **Baixar planilha**.

### Clientes

- **Cadastrar:** "Adicionar elemento" → **Cliente** e clique no mapa onde o cliente mora. Preencha
  nome e código do contrato, escolha a **CTO** (as mais próximas aparecem primeiro, com a distância)
  e uma **porta de atendimento**. Só dá para escolher portas livres e com sinal; as outras aparecem
  apagadas com o motivo.
- **Ficha do cliente:** ao clicar num cliente, a ficha diz quem o atende ("Atendido pela CTO-01,
  porta 3"), o que a situação significa e o histórico de mudanças. Abas: **Resumo** e **Histórico**;
  na linha do alto, a CTO e a porta que atendem o cliente ficam à esquerda (ele é o ponto final).
- **Situações:** **Ativo** (recebe o serviço), **Bloqueado** (serviço suspenso, porta continua com
  ele), **Cancelado** (contrato encerrado, a porta é liberada). Para reativar um cancelado, escolha
  de novo uma porta.
- **Excluir cadastro** é só para cadastro feito por engano; para encerrar o contrato, use Cancelar.

### Ajuda dentro do sistema

- **O que estou vendo?** (menu **Ajuda** na barra de cima): diz em uma frase o que está na tela ("Você está vendo
  1 OLT, 3 CTOs e 12 clientes, ligados por 5 cabos"), avisa se algum filtro esconde parte da rede e
  explica as cores dos pontos e das linhas.
- **Glossário:** procure qualquer palavra (OLT, splitter, fusão, porta PON…); não precisa de acento.
- **"?" nas fichas:** passe o mouse para ver o significado; clique para abrir o glossário.

### Cores e linhas dos cabos

- A **cor** diz a função: Backbone azul-escuro, Alimentação vermelho, Distribuição verde-azulado,
  Drop amarelo, Interconexão marrom. Linhas mais grossas são cabos mais importantes.
- A **linha** diz a situação: **tracejada** = planejado (ainda não existe na rua); **contínua** =
  instalado ou ativo; **vermelha pontilhada** = danificado; **cinza clara** = desativado.
- Nas fichas, a linha do alto e os diagramas usam as formas de "Como ler as fichas".

### "Não foi possível carregar a rede"

Essa faixa aparece quando o servidor do Geo Fiber não respondeu. Confira se ele está ligado (ou
peça a quem cuida dele) e clique em **Tentar novamente**. Enquanto a rede não carrega, as
ferramentas de edição ficam desligadas.

## Glossário

O caminho do sinal, em resumo: **OLT → cabos → caixas de emenda → caixa de atendimento → cliente**.

### Equipamentos e caixas

| Termo | O que é |
|---|---|
| **OLT** | Equipamento na central da operadora de onde sai o sinal. É o começo da rede. |
| **Porta PON** | Cada saída da OLT. Uma porta PON atende muitos clientes, porque o sinal é dividido no caminho. |
| **Módulo da porta (SFP)** | A peça encaixada na porta PON. Define a força do sinal que sai (potência, em dBm) e até onde a ONU do cliente consegue ouvir (sensibilidade). Classes comuns: GPON B+, C+, C++; XGS-PON N1, N2, E1. |
| **CEO** (Caixa de Emenda Óptica) | Caixa na rua onde cabos são emendados uns nos outros. |
| **CTO** (Caixa de Terminação Óptica) | Caixa perto das casas, de onde sai o cabo de cada cliente. |
| **DIO** (Distribuidor Interno Óptico) | Painel, normalmente na central, onde as fibras são organizadas e ligadas por conectores. |

### Cabos e fibras

| Termo | O que é |
|---|---|
| **Cabo** | Conjunto de fibras protegido por uma capa, desenhado no mapa como uma linha. |
| **Backbone** | Cabo troncal, o principal da rede. |
| **Alimentação** (*feeder*) | Cabo que leva o sinal da central até as caixas de emenda. |
| **Distribuição** | Cabo que leva o sinal das caixas de emenda até as caixas de atendimento (CTO). |
| **Drop** | Cabo fino que vai da CTO até a casa do cliente. |
| **Interconexão** | Cabo que liga dois pontos da própria rede (ex.: entre centrais). |
| **Tubo loose** | Tubo dentro do cabo que agrupa as fibras (normalmente 12 por tubo). |
| **Fibra** | O fio de vidro por onde passa a luz. Cada uma é numerada no tubo e no cabo. |
| **Cores ABNT** | As 12 cores que identificam tubos e fibras, nesta ordem: verde, amarelo, branco, azul, vermelho, violeta, marrom, rosa, preto, cinza, laranja e turquesa. |
| **Ponta A / Ponta B** | Toda fibra tem duas pontas: a **A** fica do lado da OLT e a **B** do lado do cliente. |

### Dentro das caixas

| Termo | O que é |
|---|---|
| **Bandeja** | Suporte dentro da caixa onde ficam as emendas, cada uma numa posição. |
| **Fusão** (emenda) | União permanente de duas fibras, feita por solda com calor. |
| **Conector** | Ligação de duas fibras que pode ser desfeita (encaixe). |
| **Splitter** | Divisor que pega o sinal de uma fibra e reparte em várias saídas. |
| **Razão do splitter** | Em quantas saídas o sinal é dividido: 1:2, 1:4, 1:8, 1:16, 1:32 ou 1:64. |
| **Porta de atendimento** | Saída da CTO onde o drop de um cliente é conectado. |
| **Atenuação (dB)** | Quanto de sinal se perde numa emenda ou conexão. Quanto menor, melhor. |
| **Sangria** | Cortar só algumas fibras de um cabo que passa por uma caixa, para usar o sinal ali; as outras seguem direto. |
| **Derivação** | Tirar parte do sinal num ponto da rede e mandar o resto adiante, em geral com um splitter desbalanceado ligado a outro splitter. |
| **Desbalanceado** | Splitter que divide o sinal em partes diferentes (por exemplo, 70% numa saída e 30% na outra). |

### Situações (status)

| Onde | Situações |
|---|---|
| OLT, caixa e cabo | **Planejado** (ainda no projeto), **Instalado**, **Ativo** (em uso), **Danificado**, **Desativado**. |
| Fibra | **Disponível**, **Ocupada** (automático quando ligada), **Rompida**, **Reservada**. |
| Portas | **Livre**, **Ocupada** (automático), **Reservada**, **Com defeito**. |
| Cliente | **Ativo**; **Bloqueado** (serviço suspenso, continua na porta); **Cancelado** (a porta é liberada, mas o cadastro continua). |
