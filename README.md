# GeoFiber — Frontend

Frontend open source do **GeoFiber**, aplicação para documentar redes FTTH no mapa: OLTs, cabos,
tubos e fibras, caixas (CTO/CEO/DIO), emendas, splitters, portas de atendimento e clientes.

Feito para dois públicos:

- **o técnico**, que cadastra e documenta a rede;
- **quem tem menos conhecimento técnico**, que navega na documentação e entende o que está acontecendo.

Toda a rede é guardada pelo backend do GeoFiber (repositório `geofiber-backend`, em Spring Boot + PostGIS).
Este projeto é só a interface.

## Pré-requisitos

- Node.js e npm (o projeto usa npm 11).
- Backend do GeoFiber rodando em `http://localhost:8080`, com CORS liberado para
  `http://localhost:4200`. Veja o `README.md` do backend para subir o banco e a API.

## Como rodar

```bash
npm install      # instala as dependências
npm start        # sobe em http://localhost:4200
npm test         # roda os testes (Vitest)
npm run build    # gera a versão de produção em dist/
```

## Configuração

A URL da API fica em `src/environments/environment.ts` (desenvolvimento, `npm start`):

```ts
export const environment = {
  apiBaseUrl: 'http://localhost:8080/api/v1',
};
```

### Publicar (produção)

`npx ng build` troca o arquivo por `src/environments/environment.prod.ts`, que usa `/api/v1` no
mesmo endereço do site. O servidor que publica a pasta `dist/geofiber/browser` deve:

- servir tudo por **https** (o cookie da sessão é `Secure`);
- encaminhar `/api/` para o backend (proxy reverso). Assim não há CORS e o cookie `SameSite=Strict`
  funciona. Se a API ficar em outro endereço, use o mesmo site (ex.: `api.seudominio.com.br`), troque
  o `environment.prod.ts` e libere a origem do front em `CORS_ALLOWED_ORIGINS`;
- devolver `index.html` para as rotas do app (`/entrar`, `/importar`, `/caixas/...`).

No backend de produção: `API_DOCS_ENABLED` sem valor (Swagger desligado), `GEOFIBER_JWT_SECRET`
forte e, atrás de proxy, `server.forward-headers-strategy=native` (o limite de tentativas de login
usa o IP do cliente). O build de produção não gera source maps.

**Demonstração.** Para mostrar o sistema sem cadastro (portfólio), ligue `DEMO_ENABLED=true` no backend:
`/entrar` passa a mostrar "Experimentar sem cadastro". Cada visitante ganha uma rede de exemplo própria por
24 h (5 por endereço por hora, 50 ativas ao mesmo tempo, limpeza de hora em hora). Sem a variável (padrão
`false`) o botão não aparece. "Começar de novo" apaga a demonstração anterior no servidor. Antes de ligar
atrás da Netlify, confira o endereço do visitante (aviso em "Publicar de graça", no `geofiber-backend/docs/PUBLICAR.md`).
Detalhes em `geofiber-backend/docs/API.md` ("Demonstração").

**Teste gratuito na Netlify.** O arquivo `public/_redirects` (copiado para o `dist` no build) faz a
Netlify encaminhar `/api/*` para o backend no Render e devolver `index.html` para as rotas do app. Na
Netlify: build `npm run build`, pasta publicada `dist/geofiber/browser`. Se o serviço no Render tiver
outro nome, troque a URL no `_redirects`. Passo a passo completo (Supabase + Render + Netlify):
`geofiber-backend/docs/PUBLICAR.md` ("Publicar de graça").

Toda chamada à API envia `Accept-Language: pt-BR`, para as mensagens de validação virem em português.

## Tipos da API

Os tipos TypeScript das requisições e respostas são gerados a partir do OpenAPI do backend e
ficam em `src/app/core/api/generated/schema.d.ts` (não edite à mão). Quando o backend mudar,
com ele rodando (e `API_DOCS_ENABLED=true` no `.env` do backend):

```bash
npm run api:types
```

Use os tipos pelos aliases de `src/app/core/api/api-types.ts` (ex.: `BoxResponse`, `CableRole`).

## Estrutura e documentação

| Documento | Para quê |
|---|---|
| [`docs/SPECS.md`](docs/SPECS.md) | O que a interface faz e as regras que segue (RI). |
| [`docs/ARQUITETURA.md`](docs/ARQUITETURA.md) | Onde está cada coisa no código, padrões, serviços e testes. |
| [`DESIGN.md`](DESIGN.md) e [`PRODUCT.md`](PRODUCT.md) | Identidade visual e produto. |
| [`docs/DECISOES.md`](docs/DECISOES.md) | Decisões de interface tomadas durante a implementação. |
| [`docs/GUIA.md`](docs/GUIA.md) | Guia de uso e glossário em linguagem simples. |
| [`docs/HISTORICO.md`](docs/HISTORICO.md) | Entregas e datas. |
| [`docs/ROTEIRO-TESTE-USABILIDADE.md`](docs/ROTEIRO-TESTE-USABILIDADE.md) | Roteiro para testar o sistema com um técnico. |

## Login e backend

Todas as telas exigem login (`/entrar`). O token de acesso fica só em memória; o refresh vem num
cookie httpOnly `Secure`, aceito pelo navegador só em HTTPS ou em `http://localhost`. A origem do
front precisa estar em `CORS_ALLOWED_ORIGINS` no backend (padrão `http://localhost:4200`). O primeiro
usuário administrador é criado pelo backend na primeira subida (variáveis `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`).
Os demais usuários são cadastrados, desativados e têm a senha trocada pelo administrador em
**Usuários**, no menu **Mais** da barra de cima do mapa (`/usuarios`). Papéis por provedor: Administrador e
Técnico editam a rede (de qualquer pessoa); Visualizador só consulta (RI-53).
Só o administrador vê **Histórico** (`/historico`, menu **Mais**): quem mudou o quê e quando, com
"Ver no mapa" para itens excluídos (RI-56). Também só ele vê **Módulos da porta PON** (`/modulos-pon`): o
catálogo de módulos (SFP) que as portas da OLT usam (RI-66).

**Vários provedores:** cada provedor tem a própria rede e equipe; o token vale para um provedor e a
troca é pelo menu da conta (recarrega o app). O administrador inicial (`ADMIN_EMAIL`) também é o dono
da plataforma e cuida dos provedores em **Provedores** (`/plataforma`): a equipe de cada um
(`/plataforma/provedores/:id`) e todas as contas em **Pessoas** (`/plataforma/pessoas`). Detalhes em `docs/SPECS.md`
(RI-44) e, no backend, `docs/API.md`.
