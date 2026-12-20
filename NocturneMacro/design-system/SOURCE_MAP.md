# Source Map

Os caminhos nesta tabela são relativos à raiz do repositório original. Nomes de método/controle são identificadores mais estáveis que linhas. Linhas são referências aproximadas ao snapshot auditado em 2026-10-24 e podem mudar.

| Assunto no pacote | Origem | Símbolo/identificador | Evidência e classificação |
|---|---|---|---|
| Tema dark/light e 41 cores | src/NocturneMacro.App/MainWindow.xaml.cs | DarkThemeColors, LightThemeColors, CreateThemePalette | Hex EXTRACTED; usos de recursos rastreados no XAML. |
| Brush inicial e templates | src/NocturneMacro.App/MainWindow.xaml | Window.Resources, Theme.*; aprox. 14–54 | EXTRACTED; define cores iniciais do modo dark e recursos de componentes. |
| Logo pixelado fixo | src/NocturneMacro.App/MainWindow.xaml | Viewbox do cabeçalho; Canvas e Rectangle; aprox. 103–108 | EXTRACTED; hex literais, não mudam com tema. |
| Janela e camadas | src/NocturneMacro.App/MainWindow.xaml | WindowChrome, root Grid, BatLayer, SmokeLayer; aprox. 6–12, 97–102, 167 | EXTRACTED; dimensões e ZIndex. |
| Controles e estados | src/NocturneMacro.App/MainWindow.xaml | Styles em Window.Resources; aprox. 55–92 | EXTRACTED; templates, triggers, tokens e métricas. |
| Navegação e abas | src/NocturneMacro.App/MainWindow.xaml | MainTabs, TabItem, TabControl; aprox. 135–165 | EXTRACTED; quantidade, estrutura e padding. |
| Troca animada de abas | src/NocturneMacro.App/MainWindow.xaml.cs | MainTabs_SelectionChanged, AnimateSelectedTab; aprox. 199–224 | EXTRACTED; offset, durações, easing. |
| Theme toggle | src/NocturneMacro.App/MainWindow.xaml | ThemeToggleButton, ThemeOrb, MoonGlyph, SunGlyph; aprox. 111–131 | EXTRACTED; geometry e componentes. |
| Theme toggle behavior | src/NocturneMacro.App/MainWindow.xaml.cs | ThemeToggle_Click, ApplyTheme, AnimateThemeGlyphs, AnimateValue; aprox. 226–295 | EXTRACTED; cálculo de valores e timing. |
| Morcegos | src/NocturneMacro.App/MainWindow.xaml.cs | InitializeAmbientEffects, CreateBatSprite, CreatePixelBatFrame, EffectsTimer_Tick; aprox. 303–367, 406–425 | EXTRACTED; padrões, criação, posição e animação. |
| Camada de fundo | src/NocturneMacro.App/MainWindow.xaml | BatLayer; aprox. 98 | EXTRACTED; z0, não interativa. |
| Fumaça | src/NocturneMacro.App/MainWindow.xaml.cs | Window_PreviewMouseDown, CreateSmokeBurst, EffectsTimer_Tick; aprox. 369–404, 427–450 | EXTRACTED; throttle, contagem, física simplificada e fade. |
| Cor e estados do ponto | src/NocturneMacro.App/MainWindow.xaml.cs | UpdateHeader, UiTimer_Tick | EXTRACTED; tokens semânticos e pulse. |
| Diálogo de perfil | src/NocturneMacro.App/InputPromptWindow.cs | InputPromptWindow, FindThemeBrush, Show | EXTRACTED; tamanho, centralização e cópia da paleta. |
| Inicialização de aplicação | src/NocturneMacro.App/App.xaml | StartupUri, ShutdownMode | EXTRACTED; sem recursos visuais próprios. |
| Ícone do executável | scripts/generate-icon.ps1 | Bitmap, SmoothingMode, FillRectangle e stream ICO | EXTRACTED; arte local 32×32. |
| Recurso binário do ícone | assets/nocturne.ico | ICO gerado pelo script acima | EXTRACTED; asset próprio; o script é fonte reproduzível. |
| Uso/distribuição descritos | README.md | seções de UI, Windows e compilação | Contexto do produto; não é autoridade para métricas de estilo quando o XAML explicita valor. |

## Correspondência entre tokens e código

- Tokens Theme.* e aliases: design-tokens.json → colors.themes.dark/light.tokens.
- Valores primitivos: design-tokens.json → colors.primitives.
- Logo/cores estáticas: design-tokens.json → colors.brandStaticLogo e MainWindow.xaml.
- Tipografia, medidas e layout: MainWindow.xaml, Window.Resources e root Grid.
- Motion tokens e comportamento: métodos nomeados acima, documentados em MOTION_SYSTEM.md.
- Icone e rasterização: scripts/generate-icon.ps1; o arquivo .ico não substitui o script-fonte.

## Regra para atualizar este mapa

Se um estilo for movido ou um método renomeado, atualize a tabela, ajuste os links relativos e rode scripts/validate-package.ps1. Não use caminhos absolutos ou números de linha como única referência.

