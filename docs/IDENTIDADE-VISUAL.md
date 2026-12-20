# Identidade visual Nocturne

Este guia resume a especificação extraída do NocturneMacro e orienta aplicações futuras sem criar dependência de execução entre projetos. Os valores completos e os exemplos permanecem em [`NocturneMacro/design-system`](../NocturneMacro/design-system/).

## Paleta e temas

O Design System define 41 tokens semânticos nos temas escuro e claro. Consulte `design-tokens.json` para a lista completa e aliases. Valores abaixo são cores base extraídas do código WPF:

| Uso | Escuro | Claro |
| --- | --- | --- |
| Fundo | `#111019` | `#D5D5D9` |
| Superfície/cartão | `#1D1727` | `#E7E7EA` |
| Campo de entrada | `#15121C` | `#F3F3F5` |
| Texto principal | `#F0DDF8` | `#202025` |
| Acento roxo | `#A878D2` | `#39393F` |
| Ação/destaque | `#70478A` / `#DCA3F5` | `#34343A` / `#29292F` |
| Acento vinho | `#8E3B53` | `#45454B` |

O gato da marca mantém suas cores literais em ambos os temas; as cores dos controles mudam com a paleta. O tema é alternado por um controle lua/sol e guardado localmente pelo aplicativo.

## Tipografia, geometria e componentes

- Fonte extraída: Consolas. Cascadia Mono, Consolas, Courier New e `monospace` são fallbacks propostos para outras plataformas.
- A janela WPF mede 1000×850 DIP, com mínimo 760×680. A grade organiza cabeçalho, conteúdo e rodapé.
- Espaçamento recorrente: padding de 18 DIP em cartões, intervalo de 14 DIP entre cartões, botões com padding 14×9 e ações primárias 18×10.
- Cartões têm borda de 1 DIP e raio 4; botões têm raio 3. A identidade usa painéis compactos, cantos moderadamente arredondados e contornos discretos.
- A biblioteca descreve cartões, botões primários/secundários/de perigo, campos, ComboBox, slider, checkbox, abas, listas, títulos, texto auxiliar, indicadores de estado, diálogo de perfil e contêiner de ícone.
- Títulos de tela/seção, estados e atalhos usam caixa alta; texto de apoio usa menor contraste. O estado operacional também é comunicado por rótulo, além da cor.

## Mascote, ícones e animações

O mascote é um gato pixel art com asas, chapéu inclinado e acentos lavanda e vinho. O logo usa grade 32×32 e permanece estático entre temas. O ICO usa uma imagem PNG 32×32 com transparência e sem antialiasing. Não há fontes, imagens nem ícones de terceiros incorporados pelo Design System.

Morcegos decorativos usam duas matrizes de 28 × 12 células, com pixels de 2 DIP e baixa opacidade. A fumaça usa pequenos retângulos coloridos e aparece em cliques na janela. A navegação desliza 26 DIP em 230 ms e desaparece/aparece em 190 ms. O toggle lua/sol anima órbita e glifos em cerca de 430 ms. Consulte `MOTION_SYSTEM.md` para valores e limites observados.

O código atual não implementa preferência de movimento reduzido nem um estilo próprio de foco de teclado para todos os botões; essas ausências estão registradas em `ACCESSIBILITY.md`. Aplicações novas podem melhorar acessibilidade sem mudar os tokens visuais existentes.

## Interação e adaptação

Preserve estados normal, hover, pressionado, desabilitado, selecionado e foco quando existirem no componente de origem. Validação de formulário pertence ao aplicativo consumidor. Não afirme que a implementação WPF tem comportamento de foco, erro ou movimento reduzido que não esteja documentado.

Ao adaptar para Web ou outra plataforma, converta DIP em unidades apropriadas e mantenha o papel semântico do token; não assuma equivalência com pixels físicos. O CSS e o exemplo WPF em `examples/` mostram implementações de referência. Mudanças propostas devem ser marcadas como propostas, conforme as convenções do pacote.

## Fonte e manutenção

O pacote permanece em `NocturneMacro/design-system` para preservar caminhos relativos do `SOURCE_MAP.md`, exemplos e referências. A raiz documenta como consultá-lo, sem copiar tokens para um segundo pacote nem acoplar os aplicativos em tempo de execução.

Para aprofundar: [`AI_START_HERE.md`](../NocturneMacro/design-system/AI_START_HERE.md), [`DESIGN_SYSTEM.md`](../NocturneMacro/design-system/DESIGN_SYSTEM.md), [`COMPONENT_LIBRARY.md`](../NocturneMacro/design-system/COMPONENT_LIBRARY.md), [`MOTION_SYSTEM.md`](../NocturneMacro/design-system/MOTION_SYSTEM.md), [`PIXEL_ART_GUIDELINES.md`](../NocturneMacro/design-system/PIXEL_ART_GUIDELINES.md), [`ACCESSIBILITY.md`](../NocturneMacro/design-system/ACCESSIBILITY.md) e [`CROSS_PLATFORM_GUIDE.md`](../NocturneMacro/design-system/CROSS_PLATFORM_GUIDE.md).
