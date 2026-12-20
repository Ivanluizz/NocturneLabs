# Cross-Platform Guide

O Design System descreve identidade, não arquitetura de negócio. Escolha componentes nativos da plataforma que preservem a mesma hierarquia e os mesmos estados; não transporte APIs Win32 ou automação do Nocturne Macro.

## Invariantes da identidade

- Dois mapas de cores separados: dark violeta e light cinza grafite.
- Gato/chapéu com cores literais fixas nos dois temas.
- Tipografia monoespaçada legível; Consolas é a origem, fallback é PROPOSED.
- Cards de superfície própria, contorno fino, cantos contidos e espaçamento medido.
- Cabeçalho compacto, abas, área de conteúdo e rodapé.
- Estados de ação distinguíveis por cor e forma.
- Pixel art em logo e decoração, não em texto ou campos.
- Navegação com slide/fade, toggle lua/sol e efeitos ambientes quando compatíveis.
- Efeitos decorativos não capturam input.

## Espaço de coordenadas

WPF dimensiona layout em DIP (1/96 de polegada lógica), sujeitos a escala do sistema. CSS usa CSS px lógicos sujeitos ao zoom e devicePixelRatio. Um CSS px não é necessariamente um pixel físico e não equivale automaticamente a 1 DIP em qualquer escala. Avalie aparência em screenshots de cada destino sem falsificar proporções.

## Mapeamento conceitual

| Padrão | WPF de origem | CSS/Web equivalente | Observação |
|---|---|---|---|
| Superfície | SolidColorBrush + DynamicResource | custom property + data-theme | Troque o mapa sem alterar o papel semântico. |
| Card | Border com padding e CornerRadius | article/div com border, padding e radius | Sem sombra na origem. |
| Button | ControlTemplate e Trigger | button + :hover/:active/:disabled | O foco precisa de tratamento adicional se não existir. |
| ComboBox | ComboBox + Popup | select ou listbox ARIA | Nativo pode não permitir o mesmo template; priorize acessibilidade. |
| Tab | TabControl/TabItem | buttons/tabs com roles | Mantenha navegação de teclado. |
| Slider | Track, RepeatButton, Thumb | input[type=range] com pseudo-elementos | As APIs de estilo variam por browser. |
| Pixel art | Rectangle/Canvas | SVG shape-rendering: crispEdges ou canvas | Teste escala fracionária. |
| Movimento | DoubleAnimation + EasingFunction | CSS transition/keyframes | Curva WPF precisa de aproximação explícita. |
| Timer ambiente | DispatcherTimer | requestAnimationFrame ou CSS animation | Pause/offscreen quando apropriado. |
| Tema | ResourceDictionary substituído | data-theme e custom properties | Logo fica fora das variáveis de tema. |

## WPF

Use os dois ResourceDictionaries em examples/wpf/Themes e os estilos em Styles.xaml. Faça referências dinâmicas para superfícies e texto; a origem troca os brushes do resource dictionary para aplicar paleta e evita animar SolidColorBrush compartilhado. As animações ficam em TranslateTransform, ScaleTransform, RotateTransform e Opacity.

## WinUI e Avalonia

Mapeie cada Theme.* para recurso de cor nomeado e controles por Style/ControlTheme. Preserve valores, hierarquia e estados. Verifique unidade de layout e arredondamento da plataforma. Use renderização pixelada apropriada para SVG/bitmap quando o elemento for sprite.

## HTML/CSS/JavaScript

O exemplo examples/web/nocturne.css contém os dois mapas e componentes básicos. O JavaScript somente alterna data-theme, troca abas e cria feedback local. Sem bibliotecas ou rede. Use semântica HTML/ARIA, foco visível e respeite prefers-reduced-motion conforme recomendação PROPOSED. O exemplo usa CSS px lógicos e não promete equivalência física com WPF.

## Tauri, React e outras stacks

Tauri/React não mudam regras visuais: encapsule as custom properties ou tokens no sistema de estilos que o projeto já usa. Evite adicionar bibliotecas para reproduzir um card, tab ou sprite simples. Em Python GUI, carregue valores de tokens e componha elementos nativos; não substitua por um servidor ou página web se a tarefa pede desktop.

## Diferenças que devem ser explicitadas

- A duração do popup Fade WPF depende do framework e não tem número extraído.
- Classes EaseOut do WPF precisam ser aproximadas para CSS; registre a curva aproximada como DERIVED.
- Fontes presentes no sistema variam; fallback é PROPOSED e não pode ser distribuído sem licença.
- Alfa e antialiasing de shapes variam entre renderizadores.
- Scrollbars nativas podem ignorar cores; a origem usa template customizado.
- High DPI e zoom alteram unidades; capture a interface real antes de afirmar equivalência.

