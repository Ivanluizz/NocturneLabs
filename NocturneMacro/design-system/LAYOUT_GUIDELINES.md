# Layout Guidelines

Valores abaixo foram extraídos do XAML e estão em WPF DIP. Use os números sem arredondar quando a tecnologia for WPF. As adaptações para outras unidades devem ser explicitadas.

## Janela e composição

| Região | Valor extraído |
|---|---|
| Window inicial | 1000 × 850 |
| Window mínima | 760 × 680 |
| WindowChrome CaptionHeight | 48 |
| WindowChrome ResizeBorderThickness | 6 |
| WindowChrome CornerRadius | 0 |
| GlassFrameThickness | 0 |
| Linha superior | 48 |
| Linha de conteúdo | * |
| Linha inferior | 36 |
| Padding externo do TabControl | 14,8 |
| ScrollViewer das telas | 0,14,8,8 |

A grade da raiz tem cabeçalho, conteúdo flexível e rodapé. A janela usa layout rounding e snapping para pixels de dispositivo.

## Cabeçalho e rodapé

- Colunas do cabeçalho: 48, *, Auto, 58, 40, 40.
- Viewbox do logo: 36×36, margem 9,0,3,0; Canvas interno 32×32.
- Controle de tema: botão 54×34; trilho 54×28; órbita móvel 22×22 em x=3,y=3.
- Área de status: margem direita 9; ponto 8×8 e espaço de 7.
- Rodapé: altura 36, texto em 10 DIP, margem lateral 16.

As colunas fixas vêm da janela de origem. Em outra janela, ajuste a coluna do nome para evitar corte, sem mudar a proporção funcional de marca, estado e controles.

## Abas e conteúdo

- TabControl Padding 14,8.
- TabItem Padding 18,10.
- Duas telas principais envolvem conteúdo em ScrollViewer vertical com Padding 0,14,8,8.
- Perfil e Configurações usam Grid/StackPanel sem ScrollViewer explícito na estrutura exibida.
- Auto Clicker: grid velocidade em * e 170; separação entre ação e posição 14; quatro colunas iguais para o intervalo.
- Mouse Recorder: coluna de gravações 1.1*, separador 14, reprodução 1*.
- Conteúdo usa colunas estrela e Auto para permitir crescer com a janela. Existem também larguras fixas de 155, 150 e 190 DIP e uma lista de altura 170 DIP.

## Cards

Style Card define Background Theme.Panel, BorderBrush Theme.Border, BorderThickness 1, CornerRadius 4, Padding 18 e Margin 0,0,0,14. Cartões empilhados deixam um intervalo de 14 DIP. Nenhuma sombra é configurada. O card de estado de execução usa Theme.Primary como borda, mantendo as outras dimensões.

## Controles

| Controle | Dimensões/spacing |
|---|---|
| TextBox | Padding 8,6; borda 1 |
| ComboBox | Padding 7,5; mínimo 34; popup máximo 280 |
| ComboBoxItem | Padding 8,7 |
| Seta de ComboBox | largura 30; fonte 15 |
| Botão base | Padding 14,9; borda 1; CornerRadius 3 |
| Botão primário | Padding 18,10 |
| CheckBox | Margin 0,4 |
| Slider | altura 30; trilho 4 com margem 8,0; thumb 16×16; borda 2; marca central 4×4 |
| ScrollBar | largura/altura 11; thumb margin 2; thumb CornerRadius 3 |
| ListBox | Padding 5; lista de gravações com altura 170 |

## Espaçamento extraído

Não há escala universal no source. Valores encontrados incluem 0, 2, 3, 4, 5, 7, 8, 9, 10, 12, 14, 16, 18, 22 e 24 DIP em setters e margins. Referências mais estruturais: card padding18, card gap14, TabItem 18/10, janela 14/8, TextBox 8/6, ComboBox 7/5. Não normalize nem substitua os demais valores sem uma decisão PROPOSED documentada.

## Responsividade e limites da evidência

O layout usa Grid, UniformGrid, WrapPanel, StackPanel e colunas estrela. O mínimo da janela é verificável; adaptação garantida a 200% DPI não é. A lista de gravações mantém height170, campos de velocidade usam colunas 170 e 100, e painel Perfis reserva 190 para ações. Esses fixos podem pressionar texto em larguras menores.

Recomendação PROPOSED: validar 100%, 125%, 150% e 200% do Windows e largura 760×680 antes de reutilizar o mesmo arranjo. Em web, traduzir DIP para CSS px como unidade lógica e ajustar pelas regras de zoom/escala do browser; não presumir igualdade física.

