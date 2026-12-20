# Extratos curtos da fonte

Este arquivo preserva fragmentos representativos, suficientes para rastrear decisões sem copiar classes inteiras do aplicativo. Os valores completos e a descrição dos estados estão em design-tokens.json e COMPONENT_LIBRARY.md.

## Card — EXTRACTED

Origem: src/NocturneMacro.App/MainWindow.xaml, Style Card.

~~~xml
<Style x:Key="Card" TargetType="Border">
    <Setter Property="Background" Value="{DynamicResource Theme.Panel}"/>
    <Setter Property="BorderBrush" Value="{DynamicResource Theme.Border}"/>
    <Setter Property="BorderThickness" Value="1"/>
    <Setter Property="CornerRadius" Value="4"/>
    <Setter Property="Padding" Value="18"/>
    <Setter Property="Margin" Value="0,0,0,14"/>
</Style>
~~~

## Slider e scrollbar — EXTRACTED

Origem: src/NocturneMacro.App/MainWindow.xaml, GothicSlider, GothicSliderThumb e GothicScrollThumb.

~~~xml
<Style x:Key="GothicSliderThumb" TargetType="Thumb">
    <Setter Property="Width" Value="16"/>
    <Setter Property="Height" Value="16"/>
    <Setter Property="Template">
        <Setter.Value>
            <ControlTemplate TargetType="Thumb">
                <Border Background="{DynamicResource Theme.Purple}"
                        BorderBrush="{DynamicResource Theme.Highlight}"
                        BorderThickness="2">
                    <Rectangle Width="4" Height="4"
                               Fill="{DynamicResource Theme.Text}"/>
                </Border>
            </ControlTemplate>
        </Setter.Value>
    </Setter>
</Style>
~~~

O Style GothicScrollThumb define Background Theme.Border, Margin 2 e CornerRadius 3; hover usa Theme.Purple e arraste usa Theme.Highlight. As regras completas e a construção do trilho estão no ResourceDictionary do exemplo WPF.

## Navegação — EXTRACTED

Origem: src/NocturneMacro.App/MainWindow.xaml.cs, AnimateSelectedTab.

~~~csharp
var offset = direction * 26d;
var translation = new TranslateTransform(offset, 0);
presenter.RenderTransform = translation;
presenter.Opacity = 0;
translation.BeginAnimation(
    TranslateTransform.XProperty,
    new DoubleAnimation(offset, 0, TimeSpan.FromMilliseconds(230))
    {
        EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
    });
presenter.BeginAnimation(
    UIElement.OpacityProperty,
    new DoubleAnimation(0, 1, TimeSpan.FromMilliseconds(190))
    {
        EasingFunction = new QuadraticEase { EasingMode = EasingMode.EaseOut }
    });
~~~

## Toggle — EXTRACTED

Origem: src/NocturneMacro.App/MainWindow.xaml.cs, AnimateThemeGlyphs.

~~~csharp
AnimateValue(ThemeOrbTranslation, TranslateTransform.XProperty, orbX, 430, 0, ease);
AnimateValue(MoonGlyph, UIElement.OpacityProperty, moonOpacity, 220, 0, ease);
AnimateValue(MoonRotation, RotateTransform.AngleProperty, moonAngle, 300, 0, ease);
AnimateValue(SunGlyph, UIElement.OpacityProperty, sunOpacity, 300, 70, ease);
AnimateValue(SunRotation, RotateTransform.AngleProperty, sunAngle, 380, 70, ease);
~~~

Os demais canais de escala estão na tabela MOTION_SYSTEM.md. O método chama AnimateValue com CubicEase/EaseInOut; o tema em si é trocado imediatamente.

## Morcego ambiental — EXTRACTED

Origem: src/NocturneMacro.App/MainWindow.xaml.cs, CreatePixelBatFrame.

~~~text
#...........#..#...........#
##.........######.........##
###.......########.......###
####.....##########.....####
######..############..######
############################
############################
.###.##################.###.
..#...###.########.###...#..
.......#...######...#.......
............####............
.............##.............
~~~

Cada caractere # gera Rectangle 2×2 DIP. A outra matriz e o posicionamento estão em PIXEL_ART_GUIDELINES.md e MOTION_SYSTEM.md.

## Persistência dos detalhes de origem

- Todas as chaves Theme.* e suas duas paletas: design-tokens.json.
- Valores literais do gato e referências do script do ICO: colors.brandStaticLogo e SOURCE_MAP.md.
- Medidas de layout, componentes e estados: LAYOUT_GUIDELINES.md e COMPONENT_LIBRARY.md.
- Temporização ambiental e fumaça: MOTION_SYSTEM.md.
- Os snippets deste arquivo são fragmentos explicativos, não um substituto das especificações integrais acima.

