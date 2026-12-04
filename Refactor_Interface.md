# Contexto e Objetivo da Refatoração (Projeto Angular)

Estamos refatorando a interface de uma aplicação web feita em **Angular**. 
- **Objetivo principal:** Criar uma interface bonita, profissional e acessível para usuários não técnicos.
- **Regra de ouro da experiência:** O **MAPA** deve ser o protagonista sempre que a navegação estiver relacionada a itens geográficos.

## Problemas Atuais (Dores de Usabilidade)
1. **Interface confusa para usuários leigos:** Falta hierarquia visual e clareza nos fluxos.
2. **Ações importantes escondidas:** O acesso à tela de fusões e o botão para "checar fusões de uma caixa" são difíceis de encontrar.
3. **Botões genéricos:** Rótulos vagos (ex.: apenas "Voltar") que não deixam claro para onde o usuário vai ou o que a ação faz.

## Referências Visuais
Analise as imagens na pasta `C:\Users\Admin\Desktop\Referencies`:
- **Imagem 1:** Referência para navegação de itens — mapa em evidência e uso de transparência na barra superior.
- **Imagem 2:** Componentes de mapa mais limpos e profissionais — atenção para não abusar da transparência onde ela prejudica a leitura.
- **Imagem 3:** Paleta de cores — estruture os tokens/variáveis CSS para que seja fácil trocar temas/cores no futuro.
- **Imagem 4:** Reforço de como o mapa permanece presente como plano de fundo contínuo.

## Escopo e Ordem de Entrega
- **Fora de escopo agora:** A tela de fusões em si não será refatorada nesta etapa (apenas os pontos de entrada/botões que levam até ela).
- **Ordem das entregas:** 
  1. Interface principal (shell, navegação superior e pontos de acesso)
  2. Elementos flutuantes e controles do mapa
  3. Interfaces de apoio

---

## Restrições Técnicas da Stack (Obrigatório)
- **Framework:** Angular com Angular Material e Leaflet.
- **Estilização:** Manter **SCSS puro** e o sistema de tokens existente (`--gf-*` com suporte a tema claro/escuro). **NÃO instalar Tailwind, Bootstrap ou outras bibliotecas de UI.**
- **Preservação:** Não alterar nem quebrar o visual **Unifilar** já aprovado.
- **Paleta (Imagem 3):** Atualizar os valores diretamente nas variáveis `--gf-*` para manter a troca de temas centralizada.
- **Utilitários:** Se necessário para evitar repetição, criar apenas um arquivo leve de classes utilitárias próprias (`.gf-*`) conectadas aos tokens existentes.
 
---

## Instruções de Execução (Siga estritamente por etapas)

**NÃO escreva código da aplicação ainda.** Vamos trabalhar em etapas com pontos de aprovação:

1. **Etapa 1 — Superpowers (`/brainstorm`):** Comece agora usando `/brainstorm` para mapear os requisitos, analisar as imagens da pasta de referência, criticar os problemas atuais e quebrar a refatoração da **Interface Principal** em tarefas pequenas. Gere um documento de avaliação (Canvas em Markdown) com a proposta de arquitetura visual e fluxo antes de avançarmos.
2. **Etapa 2 — Impeccable (após minha aprovação):** Usaremos o Impeccable para definir a identidade visual, tokens de cores (baseados na Imagem 3), tipografia e criticar o layout atual.
3. **Etapa 3 — Emil Kowalski Skills (por último):** Aplicaremos as skills de animação (`/emil:animate`, `/emil:choreograph`) respeitando a stack Angular e a performance do mapa.

Comece pela **Etapa 1** agora.
