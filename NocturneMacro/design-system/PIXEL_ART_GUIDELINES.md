# Pixel Art Guidelines

## Linguagem visual

Pixel art é usada em marca, ícone e sprites. Ela é complementar à interface de controles, cuja tipografia continua legível e monoespaçada. Os pixels devem formar silhuetas simples, contornos em degraus e acentos localizados.

## Logo da janela

MainWindow.xaml contém um Canvas de 32×32 dentro de um Viewbox de 36×36. As peças são Rectangle colocados por Canvas.Left/Top com largura e altura inteiras. O gato tem orelhas, rosto escuro, olhos em lavanda, nariz vinho, asas laterais e chapéu inclinado com banda luminosa. Cores são literais, não Theme.*; portanto o logo mantém roxo/preto também no modo light.

O ícone de aplicação usa scripts/generate-icon.ps1: Bitmap ARGB 32×32, fundo transparente, Graphics.SmoothingMode=None, SolidBrush e FillRectangle. O stream PNG é encapsulado em uma entrada ICO. Não há fonte ou imagem externa.

## Sprites de morcego do fundo

O código usa duas matrizes simétricas de 28 colunas por 12 linhas. Ponto é vazio; # produz um quadrado de 2 DIP. Cada quadro mede 56 × 24 DIP.

### Asas abertas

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

### Asas recolhidas

~~~text
....#.......#..#.......#....
...###.....######.....###...
..#####...########...#####..
..######.##########.######..
...######################...
....###.############.###....
.....#...##########...#.....
..........########..........
..........########..........
...........######...........
............####............
.............##.............
~~~

Os frames são dois Canvas posicionados no mesmo root; o fechado começa Collapsed. A cada tick, alterna Visibility. A forma é legível em silhueta compacta, simétrica por aproximação, com asas angulares.

## Regras de construção reproduzíveis

- Trabalhe em coordenadas inteiras e células quadradas.
- Para um sprite animado, mantenha todas as matrizes com mesma altura e alinhe o centro horizontal, como CreatePixelBatFrame.
- Deixe transparência entre peças para preservar o contorno.
- Use Rectangle ou uma grade local. Em outra tecnologia, use SVG com shape-rendering crispEdges ou bitmap nearest-neighbor quando a plataforma permitir.
- Não antialias a rasterização do ícone. WPF já marca os retângulos com SnapsToDevicePixels.
- O source não configura explicitamente RenderOptions.BitmapScalingMode; não alegue que exista um modo nearest-neighbor no aplicativo.
- Para o fundo, mantenha baixo contraste/opacity 0,24 e IsHitTestVisible=false.
- Use cores Theme.Bat/Smoke no fundo, mas preserve as cores literais do gato.
- Não espalhe pixels decorativos sobre campos, textos ou labels.

## Escala

As linhas de grade e dimensões são em DIP no WPF. Viewbox escala o logo, mas não há limitação para escala inteira. UseLayoutRounding, SnapsToDevicePixels e inteiros ajudam a nitidez em escala normal; DPI fracionário pode mudar a aparência dos pixels. Não prometer nitidez perfeita em qualquer escala.

## Criar novo sprite sem romper a família

1. Escolha silhueta simples que leia em pequeno tamanho.
2. Faça uma matriz curta com contorno em degraus e blocos conectados.
3. Use a paleta do produto ou um token semântico do tema.
4. Use um highlight pequeno como a faixa do chapéu, não um gradiente.
5. Se animado, mantenha o mesmo bounding box e centro entre frames.
6. Teste em escala nativa e em DPI fracionário.
7. Marque nova forma como PROPOSED até ser aprovada como parte oficial da identidade.

