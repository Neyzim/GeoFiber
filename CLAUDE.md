# GeoFiber — frontend

Documentação de rede FTTH sobre um mapa. Dois públicos: o **técnico** que documenta a rede e a
**pessoa leiga** que navega por ela. Backend: `C:\Users\Admin\Documents\geofiber-backend`
(Spring, `/api/v1`, erros em ProblemDetail, coordenadas `{longitude, latitude}`).

## Regras de trabalho (do dono do projeto)

- **Sem Git.** Nada de `add`, `commit`, `branch`, `checkout`, `stash`, `rm` ou worktree; `git status` e
  `git diff` (só leitura) podem. No fim de cada tarefa: listar os arquivos alterados e sugerir a
  mensagem de commit — o dono faz os commits.
- **Documentação junto com o código.** Toda implementação atualiza os documentos de `docs/` que ela
  toca (tabela abaixo) e o `README.md`; etapa sem doc não está pronta. Cada etapa tem design + plano em
  `docs/superpowers/specs|plans/` — essa pasta é **só local** (fora do Git): o que precisa ficar vai para
  `SPECS.md` (regra), `ARQUITETURA.md` (código) ou `DECISOES.md` (escolha sem o dono). Nunca citar
  `docs/superpowers` em código ou em documento versionado.
- **TDD:** escrever o teste, ver falhar, implementar, ver passar; rodar a suíte inteira no fim.
- Tipos, situações e enums **seguem o backend**. Se faltar algo no backend, avisar o dono (ele
  implementa lá); não contornar no front.
- Textos de tela em **pt-BR simples**; nenhum código do backend (`START`, `RATIO_1_8`…) aparece na
  tela; pontas A/B só em modo avançado.

## Documentação

| Arquivo | Tipo | O que tem |
|---|---|---|
| `docs/SPECS.md` | Funcional | Escopo e regras de interface RI-01…RI-68. Nova regra = nova RI, em ordem. |
| `docs/ARQUITETURA.md` | Arquitetura | Onde está cada coisa, padrões do código, regras do backend que o front respeita, serviços, testes. **Ler o §2 antes de procurar código.** |
| `DESIGN.md`, `PRODUCT.md` | Design | Identidade visual e produto (formato do Impeccable, na raiz; o `.impeccable/design.json` é local). |
| `docs/DECISOES.md` | Decisões | Escolhas feitas sem o dono, por assunto. |
| `docs/GUIA.md` | Uso | Guia para quem opera o sistema, em linguagem simples, e glossário. |
| `docs/HISTORICO.md` | Histórico | Entregas, commits e o que falta conferir no navegador. |
| `docs/ROTEIRO-TESTE-USABILIDADE.md` | Teste | Roteiro do teste com um técnico. |
| `README.md` | Entrada | Como rodar, configurar e publicar. |

## Comandos

- `npm start` — servidor de desenvolvimento.
- `npx ng build` — build (precisa passar).
- `npx ng test --watch=false` — suíte inteira (Vitest). Um arquivo:
  `npx ng test --watch=false --include caminho/arquivo.spec.ts` (vários `--include` permitidos; use
  globs `*.spec.ts`, não `**`). O builder compila tudo o que os specs alcançam, então um erro de tipo
  em qualquer lugar quebra o teste.
- `npm run api:types` — regenera `src/app/core/api/generated/schema.d.ts` a partir do backend
  rodando em `localhost:8080` com `API_DOCS_ENABLED=true` no `.env` do backend (o Swagger fica
  desligado por padrão); os apelidos ficam em `src/app/core/api/api-types.ts`.
- Ao ler a saída de teste, procurar também **"Unhandled"** (erros soltos não aparecem no resumo).
- No Bash deste ambiente, heredocs com apóstrofo falham: para edições grandes, escrever um script
  Python no scratchpad e rodar com `python -I script.py "$(pwd)"`.

## Situação (2026-12-18)

- Última entrega: **itens somem por importância ao afastar o mapa** (RI-68, só front), na branch `feature/map_icons`. Antes, **ícones do mapa por tipo, Esc na Legenda e botões do splitter** (RI-67, só front), na branch `feature/map_icons`. Antes, **módulo da porta PON** (RI-66; backend RN-49, migração V20), já na `develop` (`d4a9009`), assim como a anterior, **orçamento óptico, etapa 1: splitter desbalanceado** (RI-65, com as saídas já em partes iguais e o aviso para clientes; backend RN-48, migração V19). Antes, **rodapé das bandejas na caixa sem cabos** (RI-64, só front) e **splitter ligado em splitter** (RI-63, `6383e6d`; backend RN-47, RT-24). Antes, em branches empilhadas a partir de `feature/audit_history`: árvore do sinal (RI-36, `0affc3f`), itens 3 a 12 do roteiro (abaixo). Anteriores: **clientes afetados por uma porta PON** (RI-54), **cabos afetados no impacto** (RI-55), **histórico de alterações** (RI-56) e **exclusão do cabo em cascata** (RI-57), commitadas em `92d1b7a` e `ae912a0` (o backend do histórico em `77b0147`, no `geofiber-backend`). Lista do que falta conferir no navegador e das entregas anteriores em `docs/HISTORICO.md`.
- Próximos: roteiro por fases em `docs/SPECS.md` §1.3. Fase 1 completa: itens 3 a 7 (RI-58 a–e, `c616f3b`), 8 (ligações da OLT, RI-59, `cb61719`), 9 (relatórios em planilha, RI-60, `5f9cace`; backend RT-21) e 10 (trocar a própria senha, RI-61, `19986f6`; backend RN-45). Fase 2: item 11 feito (rede carregada de uma vez no backend, RT-22; impacto de 48 s para ~0,5 s); item 12 (ligações dentro da caixa) feito: sangria (RI-62; backend RN-46, RT-23, commitada em `33547a1` / backend `088b82f`) e splitter ligado em splitter (RI-63; backend RN-47, RT-24); item 13 (orçamento óptico, etapa 1) feito (RI-65; backend RN-48); item 14 (módulo da porta PON) feito (RI-66; backend RN-49); próximo, a etapa 2 do orçamento óptico (sinal esperado).
- Testes: 160 arquivos / 1222 passando; build ok. Backend: 381 testes (+ `gradlew scaleTest`, medição à parte).
