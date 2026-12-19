<img src="public/favicon.svg" alt="" width="72">

# GeoFiber

**Documentação de redes de fibra óptica (FTTH) sobre um mapa.** O técnico registra a rede como ela é na rua,
e qualquer pessoa do provedor consegue responder em segundos: *de onde vem o sinal deste cliente?* e
*quem fica sem internet se esta caixa parar?*

![Angular 22](https://img.shields.io/badge/Angular-22-DD0031?logo=angular&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![Java 17](https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 4](https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white)
![PostgreSQL + PostGIS](https://img.shields.io/badge/PostgreSQL-PostGIS-4169E1?logo=postgresql&logoColor=white)

### ▶ [Abrir a demonstração](https://geofiber.netlify.app)

Clique em **"Experimentar sem cadastro"**: você ganha uma rede de exemplo só sua, que some em 24 horas.
A hospedagem é gratuita e dorme quando ninguém usa, então o primeiro acesso pode levar um ou dois minutos.

![Mapa com uma CTO selecionada, os clientes ligados a ela e a ficha da caixa](docs/imagens/mapa-cto.jpg)

> Este repositório é a **interface** (Angular). A API fica em
> **[GeoFiber-Backend](https://github.com/Neyzim/GeoFiber-Backend)** (Java, Spring Boot e PostGIS).

## O problema

Entre a central do provedor e a casa do cliente, o sinal passa por cabos, caixas na rua, fibras coladas umas
nas outras (fusões) e divisores de sinal (splitters). Sem um registro claro disso, cada manutenção começa com
alguém abrindo caixas para descobrir o que está ligado em quê.

O GeoFiber guarda **cada ligação**, até o nível da fibra. Com isso, o sistema sabe percorrer a rede e responder
sozinho às perguntas do dia a dia.

## O que ele faz

### Rastreia o sinal
Do cliente até a central, ou da central até todos os clientes, com o caminho desenhado no mapa.

![Caminho do sinal de uma CTO até a OLT destacado no mapa](docs/imagens/rastreio.jpg)

### Mostra quem é afetado por uma manutenção
"Se esta caixa parar, 13 clientes ficam sem sinal", com a lista por caixa e a planilha para baixar.

![Lista de clientes afetados pela parada de uma caixa](docs/imagens/impacto.jpg)

### Registra as fusões arrastando uma fibra até a outra
A tela imita a caixa real: as fibras aparecem nas cores que o técnico vê na rua.

![Tela de fusões: fibras coloridas dos dois cabos e a fusão entre elas](docs/imagens/fusoes.png)

### Funciona no celular, diante da caixa aberta

<p>
  <img src="docs/imagens/celular-mapa.jpg" alt="Mapa no celular com a ficha de uma CTO" width="260">
  &nbsp;
  <img src="docs/imagens/celular-portas.png" alt="Portas de uma CTO no celular, com os clientes ligados ao splitter" width="260">
</p>

**E também:** importação de arquivos KMZ/KML com prévia, relatórios em planilha, histórico de quem mudou o quê,
três níveis de acesso, vários provedores com redes isoladas, tema claro e escuro e glossário para quem não é técnico.

## Como funciona

```mermaid
flowchart LR
  U([Navegador]) --> A["Angular 22<br/>signals + Leaflet"]
  A -- "REST /api/v1<br/>JWT" --> S["Spring Boot 4"]
  S --> P[("PostgreSQL<br/>+ PostGIS")]
  S -. "OpenAPI gera os<br/>tipos TypeScript" .-> A
```

## Desafios técnicos

| Desafio | Como foi resolvido | Onde ver |
|---|---|---|
| **Mapa legível com muitos itens** | Agrupamento próprio por importância: ao afastar, a CTO some dentro da CEO, e a CEO dentro da OLT. Só vai para a tela o que está na área visível. | [`map-groups.ts`](src/app/core/network/map-groups.ts) |
| **Front e back sempre de acordo** | Os tipos TypeScript são gerados a partir do OpenAPI da API. Se o contrato muda, o código que ficou errado não compila. | [`core/api`](src/app/core/api) |
| **Regras complexas e fáceis de testar** | Cálculos da rede ficam em funções puras, separadas das telas. | [`core/network`](src/app/core/network) |
| **Sessão segura no navegador** | Token de acesso só em memória; a renovação usa cookie `HttpOnly`, que o JavaScript não lê. | [`core/auth`](src/app/core/auth) |
| **Importar a rede de outro sistema** | O KMZ/KML é lido no próprio navegador, comparado com o que já existe e só é gravado depois da prévia. | [`core/import`](src/app/core/import) |

O desafio de desempenho mais interessante está na API: a consulta de clientes afetados caiu
**de 48 s para cerca de 0,5 s**. A história está no
[README do backend](https://github.com/Neyzim/GeoFiber-Backend#de-48-segundos-para-meio-segundo).

## Qualidade

- **1.223 testes automatizados** na interface (Vitest) e **381** na API, estes com um PostgreSQL de verdade.
- TypeScript em modo estrito e telas carregadas sob demanda.
- Regras, arquitetura e decisões escritas em [`docs/`](docs), junto com o código.

## Rodar na sua máquina

Você precisa do Node.js e do [backend](https://github.com/Neyzim/GeoFiber-Backend#rodar-na-sua-máquina) rodando em `http://localhost:8080`.

```bash
git clone https://github.com/Neyzim/GeoFiber.git
cd GeoFiber
npm install
npm start        # http://localhost:4200
```

Testes: `npm test`. Build: `npm run build`. Publicação e tipos da API: [`docs/CONFIGURACAO.md`](docs/CONFIGURACAO.md).

## Documentação

| Documento | Para quê |
|---|---|
| [Arquitetura](docs/ARQUITETURA.md) | Onde está cada coisa no código e os padrões usados |
| [Especificação](docs/SPECS.md) | Regras da interface e próximos passos |
| [Decisões](docs/DECISOES.md) | Por que cada escolha foi feita |
| [Guia de uso](docs/GUIA.md) | Como usar o sistema, com glossário |
| [Configuração](docs/CONFIGURACAO.md) | Ambientes, publicação, login e tipos da API |
| [Design](DESIGN.md) | Identidade visual: cores, tipografia e componentes |
| [Histórico](docs/HISTORICO.md) | O que foi entregue e quando |

## Autor

**Flasney Medeiros** · [github.com/Neyzim](https://github.com/Neyzim)
