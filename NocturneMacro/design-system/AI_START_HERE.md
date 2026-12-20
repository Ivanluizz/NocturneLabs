# AI Start Here — Nocturne Design System 1.0.0

## Identidade

Nocturne é uma interface desktop gótica de alto contraste, construída com superfícies escuras, texto monoespaçado, bordas finas, acentos violeta/vinho e detalhes pixel art. O tema claro oficial é cinza monocromático com detalhes grafite. O gato preto com asas e chapéu roxo é uma marca fixa: conserva as mesmas cores nos dois temas.

Este pacote foi extraído do código WPF do Nocturne Macro. Use-o para a aparência de qualquer produto; não copie suas funções de macro, arquitetura ou conteúdo de negócio.

## Invariantes visuais

1. Leia cores e valores de design em design-tokens.json. Não calcule uma nova paleta nem inverta cores por conta própria.
2. Preserve hierarquia monoespaçada Consolas, cards retangulares com borda de 1 DIP e canto discreto, cabeçalho/rodapé compactos, campos escuros/claro coerentes com o tema e navegação em abas.
3. Use o tema dark violeta como padrão. O tema light é cinza; não o transforme em lavanda.
4. Aplique todos os tokens semânticos do tema, inclusive texto, bordas, foco, controles, barra de rolagem, slider, estados, morcegos e fumaça.
5. Preserve o logo com cores fixas de marca em ambos os temas.
6. Quando a tecnologia permitir, mantenha o deslizamento/fade das abas, a transfiguração lua-sol, o wallpaper de morcegos e a fumaça pixelada em interações. Veja MOTION_SYSTEM.md para os tempos reais.
7. Não atribua a EXTRACTED uma regra marcada DERIVED ou PROPOSED. Não apresente limitações de acessibilidade como conformidade verificada.

## Ordem de leitura

- Tarefa pequena: este arquivo → design-tokens.json → seção relevante de COMPONENT_LIBRARY.md.
- Nova janela ou identidade completa: este arquivo → DESIGN_SYSTEM.md → LAYOUT_GUIDELINES.md → COMPONENT_LIBRARY.md → MOTION_SYSTEM.md → PIXEL_ART_GUIDELINES.md.
- Tecnologia diferente de WPF: acrescente CROSS_PLATFORM_GUIDE.md e o exemplo correspondente.
- Auditoria final: ACCESSIBILITY.md e VALIDATION_CHECKLIST.md.
- Fonte ou ambiguidade: SOURCE_MAP.md. O pacote precisa permanecer autossuficiente; não dependa de obter o repositório original.

## Procedimento operacional

1. Identifique a tecnologia e o espaço de coordenadas dela.
2. Carregue os tokens e mantenha os nomes Theme.* como aliases semânticos.
3. Construa a hierarquia da tela a partir das dimensões extraídas; adapte a distribuição ao conteúdo sem trocar o DNA visual.
4. Implemente primeiro superfícies, texto e controles. Depois estados, ícones e movimento.
5. Separe EXTRACTED, DERIVED e PROPOSED em decisões e documentos.
6. Se uma regra não couber no produto, registre a justificativa em vez de improvisar uma nova identidade.
7. Verifique todos os itens obrigatórios da matriz VALIDATION_CHECKLIST.md.

## Prioridade em caso de conflito

1. Pedido funcional explícito do produto novo, desde que não exija reinterpretar a marca.
2. Valores EXTRACTED de design-tokens.json e detalhes dos documentos deste pacote.
3. Adaptação DERIVED explicada para a tecnologia de destino.
4. Sugestões PROPOSED, apenas quando faltarem componentes ou comportamentos necessários.
5. Preferências estéticas genéricas da IA não são motivo para alterar tokens oficiais.

## Identificação de desvios

Registre a regra, o motivo, o componente afetado, a alternativa implementada e uma evidência visual ou de código. Não mude silenciosamente cores, métricas, curvas de animação, logo ou estados.

