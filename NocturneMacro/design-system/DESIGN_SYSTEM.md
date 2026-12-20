# Nocturne Design System

**Versão:** 1.0.0  
**Produto de referência:** Nocturne Macro, WPF/.NET 10  
**Evidência:** código-fonte atual indicado em [SOURCE_MAP.md](SOURCE_MAP.md)

Este documento é o contrato visual portátil. O pacote inteiro, incluindo exemplos, deve acompanhar uma cópia do Design System para outro repositório.

## 1. Identidade e filosofia visual

Nocturne une uma interface compacta de ferramenta desktop a um imaginário gótico de fantasia noturna. A base é funcional: superfícies claramente agrupadas, texto monoespaçado, bordas finas e áreas de controle densas. A personalidade aparece nos roxos, no vinho, no gato alado de chapéu, nos morcegos pixelados e na fumaça em blocos.

A versão clara não é uma inversão algorítmica da versão escura. Ela tem superfícies cinza e grafite; o logo conserva seus roxos e preto como marca invariável.

## 2. Princípios de design

- **Legibilidade antes do ornamento.** O texto principal tem contraste alto; efeitos ambientais ficam em camadas de fundo e não recebem hit testing.
- **Agrupamento por superfície.** Cartões separam tarefas relacionadas sem sombra pesada.
- **Acento com propósito.** Roxo identifica ação, seleção e foco no tema escuro; grafite assume a mesma função no tema claro. Vinho/vermelho é reservado a parada ou estado de gravação.
- **Geometria contida.** A janela e os cartões usam cantos retos ou curtos; não há grandes pílulas em componentes de conteúdo.
- **Pixel art em elementos pontuais.** O logo, o ícone e os morcegos usam retângulos alinhados, sem transformar toda a interface em uma tela de jogo.
- **Movimento curto e observável.** A navegação desliza e esmaece; o toggle transfigura lua/sol; a decoração se move devagar e sem capturar cliques.

## 3. DNA visual do Nocturne

1. Consolas e hierarquia de títulos em caixa alta.
2. Fundo roxo quase preto, cartões ligeiramente mais claros e contornos ameixa no dark.
3. Fundo cinza claro, superfícies ainda mais claras e contornos grafite no light.
4. Cores semânticas ligadas por recursos Theme.* em XAML.
5. Cabeçalho de 48 DIP, navegação em abas e rodapé de 36 DIP.
6. Cards com 1 DIP de borda, raio 4 DIP, padding 18 DIP e margem inferior 14 DIP.
7. Mascote fixo: gato preto, asas pixeladas e chapéu de bruxo roxo.
8. Morcegos em sprites de pixels quadrados no fundo e pequenos pixels de fumaça em cliques.
9. Feedback direto para estados hover, pressionado, selecionado e desabilitado.
10. Animações com tempos e curvas definidos, não efeitos arbitrários.

## 4. Paletas e semântica das cores

As 41 chaves Theme.* são EXTRACTED de DarkThemeColors e LightThemeColors em MainWindow.xaml.cs. A função visual/consumidores abaixo é EXTRACTED dos usos de DynamicResource nos estilos e controles de MainWindow.xaml. Os valores de cada linha existem nos dois modos; não derive a versão light a partir da dark.

| Token | Dark | Light | Semântica e principais consumidores |
|---|---|---|---|
| Theme.Background | #111019 | #D5D5D9 | Fundo da janela e base do conteúdo. |
| Theme.Input | #15121C | #F3F3F5 | Campos de texto, listas e caixas de entrada. |
| Theme.Tab | #17131E | #C9C9CE | Fundo das abas e trilho de scrollbar. |
| Theme.Header | #18131F | #D0D0D4 | Cabeçalho superior e rodapé. |
| Theme.Panel | #1D1727 | #E7E7EA | Fundo dos cards e diálogo de perfil. |
| Theme.Control | #211A2C | #DCDCE0 | ComboBox e itens do menu suspenso. |
| Theme.TabSelected | #241B2E | #F0F0F2 | Fundo de TabItem selecionado. |
| Theme.Track | #30233C | #B9B9BF | Parte inativa de slider e estado hover de ListBoxItem. |
| Theme.Button | #31223E | #D8D8DC | Botão secundário em repouso. |
| Theme.Selected | #382547 | #C3C3C9 | Opção selecionada em ComboBox. |
| Theme.Hover | #49305C | #C9C9CF | Hover de botão e item. |
| Theme.Border | #49354F | #626269 | Contorno de cards, campos, abas, toggle e thumb. |
| Theme.Danger | #592D3D | #49494F | Fundo de ação de parada. |
| Theme.ButtonBorder | #644878 | #66666D | Contorno de botões e órbita do toggle. |
| Theme.ButtonPressed | #6B3D82 | #AFAFB6 | Fundo durante o pressionamento do botão. |
| Theme.StatusIdle | #6F6676 | #66666D | Indicador ocioso. |
| Theme.Primary | #70478A | #34343A | Ação primária, seleção de texto e contorno do popup. |
| Theme.Muted | #806D8D | #626269 | Metadados discretos e subtítulo. |
| Theme.Wine | #8E3B53 | #45454B | Borda do botão de parada e semântica vinho. |
| Theme.Footer | #8F7A9A | #55555C | Atalhos e versão no rodapé. |
| Theme.Purple | #A878D2 | #39393F | Acento de marca, abas, hover, slider e thumb. |
| Theme.Secondary | #A996B5 | #5C5C63 | Texto secundário e estados do cabeçalho. |
| Theme.Label | #C8B4D2 | #424248 | Labels de campos. |
| Theme.Highlight | #DCA3F5 | #29292F | Títulos, foco, valores destacados e lua. |
| Theme.Text | #F0DDF8 | #202025 | Texto principal, campos e botões secundários. |
| Theme.SelectedText | #FFFFFF | #202025 | Texto sobre item realçado; também pixel do glifo lunar. |
| Theme.PrimaryText | #F0DDF8 | #F5F5F6 | Texto do botão primário. |
| Theme.DangerText | #F0DDF8 | #F5F5F6 | Texto do botão de parada. |
| Theme.ToggleTrack | #211A2C | #AFAFB5 | Trilha do seletor de tema. |
| Theme.ToggleOrb | #31223E | #F1F1F3 | Disco móvel do seletor. |
| Theme.ToggleCutout | #31223E | #F1F1F3 | Recorte que forma a lua crescente. |
| Theme.Sun | #F0C776 | #39393F | Corpo e raios do sol pixelado. |
| Theme.Bat | #70478A | #4A4A50 | Pixels dos morcegos ambientais. |
| Theme.Smoke1 | #70478A | #4A4A50 | Primeiro grupo de partículas de fumaça. |
| Theme.Smoke2 | #A878D2 | #29292F | Segundo grupo de partículas. |
| Theme.Smoke3 | #806D8D | #76767D | Terceiro grupo de partículas. |
| Theme.Smoke4 | #DCA3F5 | #3D3D43 | Quarto grupo de partículas. |
| Theme.StatusRecording | #DC465B | #55555C | Ponto de estado gravando/preparando. |
| Theme.StatusPlaying | #A878D2 | #3F3F45 | Ponto de estado reproduzindo. |
| Theme.StatusPaused | #DCA3F5 | #68686F | Ponto de estado pausado. |
| Theme.StatusClicking | #8E3B53 | #48484E | Ponto de estado clicando. |

**Fonte de cores:** src/NocturneMacro.App/MainWindow.xaml.cs, métodos CreateThemePalette, dicionários DarkThemeColors e LightThemeColors.  
**Aplicação:** src/NocturneMacro.App/MainWindow.xaml, recursos e templates.  
**Classificação:** valores e usos citados são EXTRACTED; o significado em texto é uma descrição objetiva do uso.

### Cores estáticas do logo

As seis cores seguintes estão literais no Canvas do logo em MainWindow.xaml. Elas não pertencem à troca de tema. O gerador assets/nocturne.ico usa cinco cores equivalentes, embora a distribuição entre os pixels do chapéu seja própria do ícone.

| Nome | Hex | Aplicação |
|---|---|---|
| Contorno profundo | #49354F | Asas e contorno. |
| Roxo-base | #70478A | Corpo, asas e base do chapéu. |
| Silhueta quase preta | #08070D | Face e recortes do gato. |
| Lavanda clara | #DCA3F5 | Olhos e faixa do chapéu. |
| Vinho | #8E3B53 | Nariz. |
| Roxo claro | #A878D2 | Parte alta do chapéu. |

São EXTRACTED e invariantes no dark/light. Não os substitua por Theme.Purple ou Theme.Text.

### Literais auxiliares

InputPromptWindow.cs contém quatro cores fallback (#1D1727, #F0DDF8, #15121C, #49354F), usadas somente se os recursos Theme.Panel, Theme.Text, Theme.Input ou Theme.Border não puderem ser encontrados. Em operação normal, o diálogo copia a paleta corrente do owner. São EXTRACTED.

## 5. Temas dark e light

O estado inicial é dark. PersistentState.DarkMode é true por padrão e é persistido localmente em JSON. No clique do seletor, ApplyTheme substitui cada pincel Theme.* por um SolidColorBrush novo. Os consumidores DynamicResource recebem a paleta nova imediatamente; não se anima a cor compartilhada. O glifo lua/sol anima separadamente por transforms e opacidade.

O tema dark mantém acentos violeta, lavanda, vinho e dourado do sol. O tema light usa cinzas (#D5D5D9 a #F3F3F5) com tinta grafite. Há três exceções visuais úteis: o logo permanece colorido, o símbolo do sol permanece grafite e estados operacionais continuam diferenciados por tokens semânticos em tons de cinza.

## 6. Tipografia

- Família extraída: Consolas.
- WPF expressa os tamanhos em DIP. Tamanhos explicitamente encontrados: helper 11, metadados e rodapé 10, títulos de seção e marca 15, título de tela 21, valor de intervalo 22, seta de ComboBox 15, minimizar 17 e fechar 19.
- Pesos encontrados: Bold e SemiBold.
- Títulos de tela, seções, estados e rodapé usam caixa alta em várias áreas.
- O estilo implícito de TextBlock aplica quebra Wrap e alinhamento vertical Center.
- Tamanho-base de corpo não é declarado pela janela; não o invente como token extraído.
- Consolas deve ser usada se instalada. Cascadia Mono, Courier New e monospace são fallbacks PROPOSED para tecnologias/sistemas onde Consolas não esteja disponível; não há fonte embutida ou redistribuída.

## 7. Sistema de espaçamento

O código usa valores locais explícitos e não declara uma escala universal. Use os números extraídos sem arredondamento. Principais exemplos: padding de card 18; margem inferior de card 14; padding de abas 18,10; conteúdo da aba 14,8 e scroll interno 0,14,8,8; campos 8,6; ComboBox 7,5; botões 14,9 ou primário 18,10.

Uma escala normalizada não foi definida. Criá-la para outro framework é PROPOSED e deve apontar para os valores extraídos mais próximos; consulte LAYOUT_GUIDELINES.md.

## 8. Geometria e bordas

- Janela 1000×850 DIP, mínimo 760×680, WindowChrome sem borda padrão, CaptionHeight 48, ResizeBorderThickness 6, canto 0 e GlassFrameThickness 0.
- Cabeçalho 48 DIP; rodapé 36 DIP; conteúdo ocupa a linha restante.
- Card: borda 1, CornerRadius 4, padding 18, margem inferior 14.
- Botão: borda 1, CornerRadius 3, padding 14,9; botão primário 18,10.
- Scrollbar: 11 DIP e thumb com margem 2, raio 3.
- Slider: área 30, trilho 4, thumb 16×16 e borda 2.
- Theme toggle: trilho 54×28, raio 14; botão 54×34; disco 22×22 com deslocamento de 3 e viagem de 26 DIP.

Todas as medidas são extraídas em unidades WPF. Não assuma equivalência com pixels físicos ou CSS.

## 9. Hierarquia visual

A sequência esperada é: identidade do produto no cabeçalho; navegação; título e instrução da tela; grupos de campos em cards; ação ou estado; atalhos/versão no rodapé. Títulos de seção em Theme.Highlight e 15 Bold; labels em Theme.Label; ajuda em Theme.Secondary e 11; dados primários em Theme.Text. Use acentos para orientar, não para decorar cada texto.

## 10. Estrutura das janelas

A janela principal usa três linhas. O conteúdo tem Grid.ZIndex 1 entre o plano de morcegos (0) e a fumaça de interação (2). As abas Auto Clicker e Mouse Recorder rolam verticalmente; Perfis usa uma lista e painel de ações; Configurações usa cards informativos. A janela não usa cantos arredondados e usa WindowChrome para arrastar/redimensionar.

A janela modal de entrada de perfil mede 400×190 DIP, centraliza no owner, não pode ser redimensionada e copia a paleta e estilos do owner. Ela usa a moldura normal do Windows.

## 11. Cabeçalho e navegação

Cabeçalho com Canvas de logo 32×32, exibido por Viewbox de 36×36; nome do aplicativo; estado; seletor de tema; minimizar e fechar. Colunas extraídas: 48, *, Auto, 58, 40, 40 DIP. O cabeçalho também é a área de arraste da janela exceto controles declarados hit-testáveis.

As quatro abas têm padding 18,10. Fundo da aba inativa é Theme.Tab; selecionada é Theme.TabSelected com borda inferior 1 DIP em Theme.Purple e texto principal. Hover muda Foreground para Theme.Highlight. Na troca, o conteúdo desliza 26 DIP e esmaece.

## 12. Cards e agrupamentos

O estilo Card é um Border sem sombra, com fundo Theme.Panel, contorno Theme.Border de 1 DIP, raio 4, padding18 e margem inferior 14. Um card pode receber borda Theme.Primary para separar o status de execução. Use card para grupos semanticamente relacionados; não empilhe containers decorativos sem conteúdo.

## 13. Controles interativos

Button, TextBox, ComboBox, ComboBoxItem, Slider, CheckBox, ScrollBar, ListBox e ListBoxItem usam tokens semânticos. ComboBox possui template próprio, seta de 30 DIP, popup com animação Fade e altura máxima 280. Scrollbars e slider são feitos de Border/Thumb/Track; não dependem dos desenhos padrão de cada tema Windows.

Os estados implementados e seus valores estão no [catálogo](COMPONENT_LIBRARY.md). Onde o XAML não define um estado, o documento declara a ausência em vez de o inventar.

## 14. Estados visuais

O ponto de 8×8 DIP e o rótulo indicam idle, recording, countdown, clicking, playing e paused. Recording alterna opacidade entre 1 e 0.48 pelo timer da interface de 250 ms. Os demais estados mantêm o ponto em opacidade 1. A paleta clara usa cinzas para esses estados; não possui semântica cromática própria vermelha/roxa para gravação e reprodução.

Os controles têm hover, pressed, selected, disabled e keyboard-focus within conforme o componente. Não existe token visual dedicado de erro de validação.

## 15. Sistema de ícones e pixel art

O logo em XAML é uma grade 32×32 desenhada com retângulos em coordenadas inteiras. A marca é estática entre temas. O ícone assets/nocturne.ico é criado localmente por scripts/generate-icon.ps1 em bitmap 32×32 ARGB transparente com SmoothingMode.None e uma entrada PNG-backed.

Os morcegos são montados como sprites de texto de padrões de pixel, cada pixel sendo um Rectangle. Não há dependência de imagens externas ou fonte de ícones. Consulte PIXEL_ART_GUIDELINES.md para os padrões de asas e a construção.

## 16. Sistema de animações

Há oito grupos de movimento/feedback extraídos: transição de abas, transfiguração lua/sol, movimento/asa dos morcegos, fumaça pixelada, fade do popup ComboBox, hover/pressed/disabled de botões, hover/drag do slider e pulso de gravação. Apenas os quatro primeiros e o popup têm movimento temporal explícito nos trechos catalogados; estados de controle são mudanças visuais imediatas.

Tempos e curvas exatas estão em MOTION_SYSTEM.md. Não substitua a duração da aba nem a sequência do toggle por uma transição genérica.

## 17. Efeitos ambientais

Cinco morcegos de opacidade 0.24 percorrem o fundo a 12, 15.2, 18.4, 21.6 e 12 DIP/s. Cada sprite tem quadros aberto/recolhido, oscilação vertical, fase própria e reposicionamento quando sai do canvas. Cliques dentro da janela criam até 10 pixels de fumaça, com limite simultâneo de 64 e throttling de 45 ms. Os dois sistemas usam DispatcherTimer com intervalo de 40 ms.

Efeitos são decorativos e IsHitTestVisible=false. Em novos produtos, podem ser omitidos se prejudicarem desempenho; quando a tarefa pedir preservar integralmente a identidade, reutilize-os. Qualquer redução/remoção por acessibilidade deve ser documentada como adaptação.

## 18. Responsividade e DPI

A janela tem limites mínimos 760×680 DIP e usa colunas estrela em várias áreas. Há grids de duas colunas para ação/posição e gravação/reprodução. O cabeçalho tem colunas fixas e automáticas. O XAML usa UseLayoutRounding e SnapsToDevicePixels. Alguns campos e listas possuem alturas/larguras fixas, portanto não há evidência de que todos os layouts caibam perfeitamente em qualquer largura acima do mínimo ou em 200% DPI.

Em tecnologia diferente, converta DIP pela escala nativa e confira em escala 100%, 125%, 150% e 200%. Isso é recomendação de validação, não uma medição de screenshot.

## 19. Acessibilidade

O código nomeia o toggle para automação e o foco por teclado é suportado pelo framework; ComboBox altera borda quando recebe foco interno. As cores de texto padrão têm contraste calculado. Há pontos abaixo de 4,5:1 em metadados do cabeçalho claro e os botões não desenham foco de teclado explícito no template. O tamanho mínimo dos alvos varia.

A auditoria e os valores calculados estão em ACCESSIBILITY.md. Não declarar conformidade WCAG global: teclado, DPI, contraste de texto desabilitado e leitor de tela não foram validados integralmente.

## 20. Padrões de composição

- Uma tarefa ou grupo de campos por card.
- Um título de tela, seguido de uma instrução curta.
- Distribua conteúdo em colunas somente quando a janela puder manter leitura confortável; preserve a proporção de coluna extraída quando usar esse layout.
- Não use roxo claro no tema claro. Os aliases dark/light já definem o papel semântico.
- Preserve espaços, margens e alinhamentos específicos; não os uniformize sem registrar a adaptação.
- Mantenha decorações no z-order de fundo e com hit testing desativado.

## 21. Restrições visuais

Não alterar valores EXTRACTED para “modernizar”. Não adicionar blur, gradientes, glassmorphism, sombras grandes, cantos muito arredondados, ícones externos ou paleta extra. Não redesenhar o logo nem recolori-lo no tema claro. Não usar pixel art em textos ou superfícies de controle. Não transformar a animação ambiental em conteúdo obrigatório ou em obstáculo a interações.

## 22. Exemplos de aplicação

- WPF: veja examples/wpf para os ResourceDictionaries, estilos, janela e código de movimento.
- Web: veja examples/web para CSS custom properties, temas, tabs, cards, campos, toggle e feedback animado sem dependências.
- A adaptação Web é uma equivalência visual em CSS pixels; não é alegação de equivalência física com WPF DIP.

## 23. Regras de evolução da identidade

A versão 1.0.0 captura o estado fonte auditado em 2026-10-24. Patch corrige documentação sem modificar contrato. Minor acrescenta componentes compatíveis. Major muda princípios, tokens ou contratos. Veja CHANGELOG.md. Toda mudança deve atualizar JSON, schema se preciso, exemplos, catálogo e source map na mesma alteração.

## 24. Critérios para reprodução fiel

Uma implementação é fiel quando usa os dois mapas exatos de cores, mantém hierarquia tipográfica e geometria de origem, preserva marca estática, reproduz estados e movimentos pertinentes, adapta corretamente o espaço de coordenadas, não inventa evidência e registra desvios. Use IDs obrigatórios em VALIDATION_CHECKLIST.md.

