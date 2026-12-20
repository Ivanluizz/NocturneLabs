# Motion System

## Princípios extraídos

O movimento está concentrado em transições curtas de navegação, toggle de tema e decoração ambiente. A interface usa DispatcherTimer em 40 ms para efeitos visuais e em 250 ms para atualizar o estado/pulso. Não há loop busy-wait. Os efeitos ficam em canvases não interativos.

## Navegação de abas

Fonte: MainTabs_SelectionChanged e AnimateSelectedTab em MainWindow.xaml.cs.

- Só anima quando a seleção realmente muda e a janela já está carregada.
- direção = +1 quando o índice novo é maior; -1 quando menor.
- O conteúdo começa em x = direção × 26 DIP e opacity 0.
- TranslateTransform.X: 230 ms, de x inicial até 0, CubicEase/EaseOut.
- Opacity: 190 ms, de 0 a 1, QuadraticEase/EaseOut.
- Os efeitos começam no dispatcher na prioridade Loaded.
- O easing é independente por canal: slide 230 ms e fade 190 ms.

Uma transição do próximo índice começa 26 DIP à direita e move para a posição final; o índice anterior começa à esquerda. Essa regra é EXTRACTED, mesmo que a direção possa parecer diferente da convenção de alguns carrosséis.

## Troca de tema lua/sol

ApplyTheme troca a paleta imediatamente, substituindo os recursos Theme.* por SolidColorBrush novos. A animação fica nos glifos e transformações; não anima a propriedade Color dos pincéis compartilhados. O tema é salvo no estado local.

Todas as curvas usam CubicEase/EaseInOut. Parâmetros EXTRACTED:

| Canal | Duração | Delay | Valores |
|---|---:|---:|---|
| Órbita do disco | 430 ms | 0 | TranslateX 0 ↔ 26 DIP |
| Opacidade da lua | 220 ms | 0 | 1 ↔ 0 |
| Escala da lua X/Y | 260 ms | 0 | 1 ↔ 0,48 |
| Rotação da lua | 300 ms | 0 | 0° ↔ 110° |
| Opacidade do sol | 300 ms | 70 ms | 0 ↔ 1 |
| Escala do sol X/Y | 340 ms | 70 ms | 0,45 ↔ 1 |
| Rotação do sol | 380 ms | 70 ms | -75° ↔ 0° |

O tempo total máximo incluindo delay é 450 ms. Em inicialização sem animação, os valores finais são aplicados diretamente. AnimateValue anima do valor base obtido por GetValue e usa SnapshotAndReplace; alternâncias muito rápidas não têm tratamento especial para capturar valor renderizado corrente. Essa observação é DERIVED do método.

## Morcegos ambientais

- Camada z=0, sem hit testing, cortada ao tamanho da área.
- Inicialização única, após Loaded.
- Cinco objetos, cada um com frames abertos/recolhidos; opacity 0,24.
- Timer de 40 ms; o deslocamento usa Stopwatch e delta em segundos limitado a 0–0,12.
- Velocidades por índice: 12, 15,2, 18,4, 21,6 e 12 DIP/s.
- Phase = i × 1,17 rad.
- Posição inicial X = (largura + spriteWidth) × i / 6 − spriteWidth.
- Posição inicial Y = clamp(82 + (height − 170) × ((i + 0,5) / 6), 58, max(58, height − 42)).
- Movimento Y = baseY + sin(tempo × 0,85 + phase) × 7 DIP.
- Ao X ultrapassar largura + spriteWidth, ele reaparece em −spriteWidth.
- Asa troca de forma pela paridade de floor((tempo + phase) × 2,1). Isso representa 2,1 alternâncias de frame por segundo, aproximadamente 1,05 ciclos aberto-fechado por segundo.
- Ambas as matrizes têm 6 linhas; cada célula marcada # vira um quadrado de 3×3 DIP. A largura final é max(largura máxima textual × 3, 48), que neste padrão vale 66 DIP; altura 18 DIP.

## Fumaça pixelada

A camada z=2 é criada em Window_PreviewMouseDown e fica acima do conteúdo. Cada mouse down dentro da janela pode gerar uma explosão, respeitando intervalo mínimo de 45 ms desde a explosão anterior e máximo de 64 pixels ativos.

- Cria até 10 retângulos por explosão, mantendo o teto global de 64.
- Semente angular: seed % 29 / 29 × π; ângulos igualmente distribuídos por 10 posições.
- Velocidade base de cada partícula: 16 + ((i × 13 + seed) % 19).
- Tamanho: 4 DIP se i%4=0; caso contrário 2 DIP se i%3=0; senão 3 DIP.
- Velocidade X = cos(ângulo) × speed × 0,55.
- Velocidade Y inicial = −12 − abs(sin(ângulo)) × speed.
- Lifetime = 0,44 + (i%4) × 0,07 s (0,44, 0,51, 0,58 ou 0,65 s).
- A cada tick: posição += velocidade × delta; velocidade X multiplica pow(0,28,delta); aceleração vertical acrescenta 22 × delta; opacity = 0,82 × (1 − age/lifetime).
- Cores selecionadas ciclicamente entre Theme.Smoke1..4.
- Retângulos usam SnapsToDevicePixels e IsHitTestVisible=false.

A fumaça dispara no clique global da janela, não apenas em botões de início. Não há filtro por tipo de controle. Esse detalhe é EXTRACTED.

## Outros feedbacks

- Popup ComboBox declara PopupAnimation=Fade; a duração é do WPF e não está explicitamente configurada.
- Botão: hover troca fundo para Theme.Hover e borda para Theme.Purple; pressed troca fundo para Theme.ButtonPressed; disabled opacity 0,42. Não há duração de transição declarada.
- Slider thumb: hover troca fundo e borda; dragging troca fundo. Não há Storyboard de duração.
- Gravação: UiTimer de 250 ms alterna o ponto de estado entre opacity 1 e 0,48; uma fase dura 250 ms, ciclo completo aproximadamente 500 ms.

## Motion tokens e adaptação

| Token | Valor | Uso |
|---|---|---|
| motion.tab.distance | 26 DIP | Entrada do conteúdo da aba |
| motion.tab.slide | 230 ms, CubicEase Out | Translação |
| motion.tab.fade | 190 ms, QuadraticEase Out | Opacidade |
| motion.theme.orb | 430 ms | Disco lua/sol |
| motion.theme.sunDelay | 70 ms | Entrada do sol |
| motion.ambient.tick | 40 ms | Movimento/partículas |
| motion.recording.tick | 250 ms | Estado e pulso |

CSS pode usar cubic-bezier() para aproximar as curvas, mas não há equivalência direta de classes WPF EaseOut para uma função CSS declarada no projeto. Qualquer aproximação deve ser identificada como DERIVED. Recomendação PROPOSED: permitir desligar morcegos, fumaça e movimento contínuo sob preferência de movimento reduzido; a aplicação original não implementa essa preferência.

