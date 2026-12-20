# Component Library

Todas as cores apontam para aliases Theme.* do token file salvo quando indicado “literal de marca”. Os estilos são extraídos de MainWindow.xaml, e o comportamento de eventos de MainWindow.xaml.cs. A descrição não cria estados ausentes.

## 1. Window

**Identidade e uso:** superfície principal sem moldura padrão, com cabeçalho, área navegável e rodapé.  
**Anatomia:** 1000×850 DIP; mínimo 760×680; WindowChrome CaptionHeight48, ResizeBorderThickness6, CornerRadius0, GlassFrameThickness0. FontFamily Consolas; fundo Theme.Background e texto Theme.Text. Grid com linhas 48,*,36; camada de morcegos z0, conteúdo z1, fumaça z2. UseLayoutRounding e SnapsToDevicePixels ligados.  
**Estados:** foco, maximização e redimensionamento seguem WPF; não há template de erro ou loading próprio.  
**Comportamento:** janela arrastável pelo cabeçalho customizado, exceto botões e controles que declaram hit-test visível na chrome. Redimensionável.  
**Tema:** o fundo/texto usam recursos dinâmicos; o logo fica fixo.  
**Origem:** MainWindow.xaml, Window e root Grid.

## 2. Header

**Finalidade:** marca, estado operacional, tema e comandos de janela.  
**Anatomia:** altura 48; colunas 48,*,Auto,58,40,40; fundo Theme.Header. Logo 36×36 em Viewbox; marca NOCTURNE 15 Bold, MACRO 15 Bold em Theme.Purple, subtítulo 10 em Theme.Muted.  
**Estados:** ponto de 8×8 usa Theme.Status*; rótulo usa Theme.Secondary. Toggle e botões de janela têm alvos separados.  
**Comportamento:** área de título é usada pela WindowChrome para arraste; toggle tem nome de automação e tooltip.  
**Origem:** MainWindow.xaml, Grid.Row=0.

## 3. Footer

**Finalidade:** lembrete global de hotkeys e versão.  
**Anatomia:** 36 DIP; fundo Theme.Header; texto 10 DIP Theme.Footer; margens horizontais 16; atalhos à esquerda e versão alinhada à direita.  
**Estados:** sem hover/pressed.  
**Origem:** MainWindow.xaml, Grid.Row=2.

## 4. Tab Navigation

**Finalidade:** quatro seções principais.  
**Anatomia:** TabControl sem borda, padding 14,8; cada TabItem padding 18,10, fundo Theme.Tab e borda inferior 0,0,0,1.  
**Estados:** selecionada usa Theme.TabSelected, linha Theme.Purple e texto Theme.Text; hover muda texto para Theme.Highlight.  
**Comportamento:** SelectionChanged calcula o sentido pelo índice e anima o conteúdo. Teclado segue comportamento nativo WPF.  
**Animação:** entrada em x ±26, slide230 ms CubicEase Out; fade190 ms QuadraticEase Out.  
**Origem:** MainWindow.xaml, estilo TabItem; MainWindow.xaml.cs, AnimateSelectedTab.

## 5. Card

**Finalidade:** agrupar campos de uma tarefa ou estado.  
**Anatomia:** Border, background Theme.Panel, border Theme.Border de 1 DIP, raio4, padding18, margin inferior14. Sem sombra.  
**Estados:** não possui hover ou interação própria. Card do estado de execução troca a borda para Theme.Primary.  
**Comportamento responsivo:** ocupa colunas Grid, pode crescer verticalmente; altura não está fixada pelo estilo.  
**Origem:** MainWindow.xaml, Style Card.

## 6. Primary Button

**Finalidade:** ação principal do card, por exemplo iniciar ou gravar.  
**Anatomia:** estilo PrimaryButton baseado no Button implícito; Theme.Primary, Theme.PrimaryText, borda Theme.Purple, padding18,10.  
**Estados:** herda hover/pressed/disabled do Button.  
**Comportamento:** cursor Hand; click é conectado ao comando do produto, não a este design package.  
**Origem:** MainWindow.xaml, Style PrimaryButton.

## 7. Secondary Button

**Finalidade:** ação auxiliar, seleção, perfil ou ação sem prioridade primária.  
**Anatomia:** fundo Theme.Button, texto Theme.Text, borda Theme.ButtonBorder de 1 DIP, raio3, padding14,9, SemiBold, cursor Hand.  
**Estados:** hover fundo Theme.Hover e borda Theme.Purple; pressed Theme.ButtonPressed; disabled opacity0,42. Não há duração de transição definida. Template não desenha foco de teclado específico.  
**Origem:** MainWindow.xaml, Style implícito TargetType Button.

## 8. Danger Button

**Finalidade:** parar, interromper ou excluir ação.  
**Anatomia:** baseado no Button; fundo Theme.Danger, texto Theme.DangerText, borda Theme.Wine.  
**Estados:** herda hover, pressed e disabled do Button base.  
**Origem:** MainWindow.xaml, Style DangerButton.

## 9. TextBox

**Finalidade:** entrada textual e numérica.  
**Anatomia:** Theme.Input, Theme.Text, borda Theme.Border 1 DIP, padding8,6, caret Theme.Highlight, seleção Theme.Primary.  
**Estados:** não possui triggers próprios de hover/focus/erro; desabilitação usa o template do WPF.  
**Comportamento:** validação pertence à aplicação, não ao componente visual. Alguns campos corrigem valor ao perder foco.  
**Origem:** MainWindow.xaml, estilo implícito TextBox.

## 10. ComboBox

**Finalidade:** escolha de um item.  
**Anatomia:** Theme.Control; foreground Theme.Text; borda Theme.Border 1; padding7,5; minHeight34; dropdown máximo280. Template próprio com ContentPresenter e seta de 30 DIP em Theme.Highlight. Popup usa borda Theme.Primary e PopupAnimation Fade.  
**Estados:** mouse hover muda contorno Theme.Purple; foco de teclado interno muda contorno Theme.Highlight; disabled opacity0,45.  
**Comportamento:** conteúdo selecionado não é hit-testável; popup é foco externo do elemento.  
**Origem:** MainWindow.xaml, Style TargetType ComboBox.

## 11. ComboBoxItem

**Finalidade:** linha de opção no popup.  
**Anatomia:** background Theme.Control, texto Theme.Text, padding8,7 e Border sem raio declarado.  
**Estados:** IsHighlighted usa Theme.Hover e Theme.SelectedText; IsSelected usa Theme.Selected e Theme.Highlight; disabled opacity0,45.  
**Comportamento:** navegação e seleção por teclado seguem ComboBox WPF.  
**Origem:** MainWindow.xaml, Style ComboBoxItem.

## 12. Slider

**Finalidade:** ajuste contínuo com valor numérico sincronizado.  
**Anatomia:** altura de template30, altura mínima30; trilho de 4 DIP, margin8,0; parte preenchida Theme.Primary e restante Theme.Track.  
**Estados:** variações do thumb são definidas em Slider Thumb.  
**Comportamento extraído do Auto Clicker:** CPS usa Minimum1, Maximum100, TickFrequency1 e IsSnapToTickEnabled=true. Teclado usa comportamento nativo WPF.  
**Origem:** MainWindow.xaml, Style GothicSlider e CpsSlider.

## 13. Slider Thumb

**Finalidade:** indicador arrastável do slider.  
**Anatomia:** 16×16, borda Theme.Highlight de 2, centro retangular 4×4 Theme.Text. Base Theme.Purple.  
**Estados:** hover muda preenchimento para Theme.Highlight e borda para Theme.Text; IsDragging muda preenchimento para Theme.Text. Nenhuma animação temporal é declarada.  
**Origem:** MainWindow.xaml, Style GothicSliderThumb.

## 14. CheckBox

**Finalidade:** opção binária.  
**Anatomia:** foreground Theme.Text, VerticalContentAlignment Center, margin0,4. Usa template padrão WPF; cores internas do glyph não foram definidas no XAML.  
**Estados:** os estados visuais dependem do tema WPF do sistema; não documentar como customizados pelo Nocturne.  
**Origem:** MainWindow.xaml, estilo implícito CheckBox.

## 15. ScrollBar

**Finalidade:** navegação vertical/horizontal do conteúdo.  
**Anatomia:** background Theme.Tab, largura/altura11; Track template customizado, thumb Border com margin2 e CornerRadius3; thumb inicial Theme.Border.  
**Estados:** thumb hover Theme.Purple; dragging Theme.Highlight. Track direction reversa no vertical e normal no horizontal.  
**Comportamento:** a parte não selecionada usa fundo Theme.Tab. Não há setas desenhadas.  
**Origem:** MainWindow.xaml, GothicScrollThumb e Style TargetType ScrollBar.

## 16. ListBox

**Finalidade:** listas selecionáveis de gravações e perfis.  
**Anatomia:** Theme.Input, Theme.Text, contorno Theme.Border 1, padding5. Lista de gravações tem altura170.  
**Estados:** itens individuais usam ListBoxItem.  
**Comportamento:** seleção usa os padrões WPF; não há pesquisa/empty state estilizado no componente.  
**Origem:** MainWindow.xaml, Style ListBoxStyle e controles RecordingsList/ProfilesList.

## 17. ListBoxItem

**Finalidade:** linha selecionável dentro das listas.  
**Anatomia:** foreground Theme.Text, fundo transparente, padding9,7; Border com padding.  
**Estados:** selecionado usa Theme.Hover; hover usa Theme.Track. O template não declara raio.  
**Origem:** MainWindow.xaml, estilo implícito ListBoxItem.

## 18. Label

**Finalidade:** texto que identifica um campo ou grupo.  
**Anatomia:** estilo Label, cor Theme.Label, margin inferior5; tamanho e peso não explicitados no estilo.  
**Estados:** sem estado próprio.  
**Origem:** MainWindow.xaml, Style Label.

## 19. Helper Text

**Finalidade:** instrução curta e contexto operacional secundário.  
**Anatomia:** estilo Hint, 11 DIP, Theme.Secondary. Quebra herdada Wrap.  
**Estados:** sem estado próprio; não é validação de erro.  
**Origem:** MainWindow.xaml, Style Hint.

## 20. Status Indicator

**Finalidade:** estado operacional no cabeçalho e cards de execução.  
**Anatomia:** ponto de 8×8 e texto em uppercase.  
**Estados:** idle Theme.StatusIdle; recording Theme.StatusRecording; countdown usa o token de recording; clicking Theme.StatusClicking; playing Theme.StatusPlaying; paused Theme.StatusPaused.  
**Comportamento:** recording pulsa opacidade 1/0,48 a cada 250 ms; os outros estados ficam em opacidade1.  
**Origem:** MainWindow.xaml::StateDot/HeaderStateText; MainWindow.xaml.cs::UpdateHeader/UiTimer_Tick.

## 21. Theme Toggle

**Finalidade:** alternar entre paletas dark e light.  
**Anatomia:** botão54×34; trilho54×28, CornerRadius14; disco22×22 em Canvas.Left3/Top3; ícones lunares e solares feitos de Ellipse/Rectangle.  
**Estados:** o tema é aplicado sem animação de cor; as cores das formas se atualizam por DynamicResource.  
**Movimento:** órbita26 DIP/430 ms; parâmetros de escala/opacidade/rotação em MOTION_SYSTEM.md.  
**Acessibilidade:** Tooltip e AutomationProperties.Name mudam conforme o destino do toggle.  
**Origem:** MainWindow.xaml, ThemeToggleButton; MainWindow.xaml.cs, ThemeToggle_Click, ApplyTheme e AnimateThemeGlyphs.

## 22. Dialog

**Finalidade:** entrada simples para salvar ou renomear perfil.  
**Anatomia:** Window 400×190, center owner, no resize, fonte Consolas; painel margin18; TextBox padding8; botões “Salvar” e “Cancelar”; linha de botões no canto direito com margin superior18. Usa moldura nativa.  
**Tema:** copia cores e estilos implicitamente do owner para sua própria ResourceDictionary. Fallbacks literais são somente dark.  
**Estados:** default, entrada focada ao abrir e seleção total do texto; default button e cancel button respondem a Enter/Escape do WPF.  
**Origem:** InputPromptWindow.cs.

## 23. Icon Container

**Finalidade:** mostrar o emblema da aplicação em tamanho pequeno.  
**Anatomia:** Viewbox36×36 envolvendo Canvas32×32; SnapsToDevicePixels=true; cada parte do pixel art é um Rectangle em coordenada inteira.  
**Estados:** nenhum; cores são invariantes entre temas.  
**Comportamento:** container não tem interação. O ICO distribuído é separado do Canvas do cabeçalho.  
**Origem:** MainWindow.xaml, Viewbox do cabeçalho; scripts/generate-icon.ps1, asset raster.

## Exemplo fiel de card e ação

~~~xml
<Border Background="{DynamicResource Theme.Panel}"
        BorderBrush="{DynamicResource Theme.Border}"
        BorderThickness="1"
        CornerRadius="4"
        Padding="18"
        Margin="0,0,0,14">
    <StackPanel>
        <TextBlock Text="TÍTULO DA SEÇÃO"
                   FontSize="15"
                   FontWeight="Bold"
                   Foreground="{DynamicResource Theme.Highlight}"
                   Margin="0,0,0,14"/>
        <Button Content="Ação principal"
                Background="{DynamicResource Theme.Primary}"
                Foreground="{DynamicResource Theme.PrimaryText}"
                BorderBrush="{DynamicResource Theme.Purple}"
                Padding="18,10"/>
    </StackPanel>
</Border>
~~~

O exemplo demonstra somente aparência. A ação pertence ao aplicativo consumidor.

