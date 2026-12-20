# Acessibilidade e desempenho

Esta é uma auditoria do código, não uma declaração de conformidade. Recomendações que não existem no aplicativo estão marcadas PROPOSED. Nenhuma alteração funcional foi feita durante a extração.

## Contraste de texto calculado

Os ratios abaixo foram calculados a partir dos valores sRGB de design-tokens.json pela fórmula de luminância relativa WCAG (maior luminância + 0,05 dividido pela menor + 0,05). São cálculos de tokens, não medições de screenshot nem uma certificação completa.

| Tema e par | Ratio calculado | Observação |
|---|---:|---|
| Dark Theme.Text sobre Background | 14,75:1 | Acima de 4,5:1. |
| Dark Theme.Text sobre Panel | 13,62:1 | Acima de 4,5:1. |
| Dark Theme.Secondary sobre Background | 6,94:1 | Acima de 4,5:1. |
| Dark Theme.Label sobre Panel | 9,06:1 | Acima de 4,5:1. |
| Dark Theme.Highlight sobre Panel | 8,80:1 | Acima de 4,5:1. |
| Dark PrimaryText sobre botão Primary | 5,55:1 | Acima de 4,5:1. |
| Light Theme.Text sobre Background | 11,08:1 | Acima de 4,5:1. |
| Light Theme.Text sobre Panel | 13,14:1 | Acima de 4,5:1. |
| Light Theme.Secondary sobre Background | 4,53:1 | Margem pequena acima de 4,5:1. |
| Light Theme.Secondary sobre Header | 4,31:1 | Abaixo de 4,5:1 para texto pequeno. |
| Light Theme.Muted sobre Header | 3,93:1 | Abaixo de 4,5:1 para texto pequeno. |
| Light Theme.Footer sobre Header | 4,81:1 | Acima de 4,5:1, margem moderada. |
| Light PrimaryText sobre botão Primary | 11,35:1 | Acima de 4,5:1. |
| Light DangerText sobre botão Danger | 8,20:1 | Acima de 4,5:1. |

As comparações usam os fundos sem opacidade e os tokens indicados. Alpha decorativo, texto desabilitado, estados hover, popup, seleção e combinações não listadas precisam de validação própria. Estes valores não constituem teste de contraste de todos os componentes.

## Teclado e foco

- TextBox e ComboBox são controles WPF; eventos de perda de foco corrigem campos numéricos no app, não são uma regra de Design System.
- ComboBox tem borda Theme.Highlight em IsKeyboardFocusWithin.
- Button usa ControlTemplate próprio sem Trigger IsKeyboardFocused/FocusVisualStyle explícito. Não há evidência de anel de foco dedicado no template.
- TabItem usa navegação de teclado do framework, mas o XAML não declara atalhos de navegação próprios.
- ThemeToggle define AutomationProperties.Name e tooltip.
- O XAML não define nomes de automação próprios para todos os controles de exemplo.

**PROPOSED:** em novos produtos, adicione indicador de foco visível com borda de alto contraste sem mudar a anatomia do botão e verifique navegação apenas por teclado.

## Estado desabilitado e alvo

- Button define opacity 0,42 quando IsEnabled=false.
- ComboBox reduz a borda para opacity 0,45 quando desabilitado.
- CheckBox depende do template padrão do WPF.
- Tamanho dos botões não tem altura mínima comum; tamanho de hit target depende de conteúdo/padding.
- Toggle possui área 54×34 DIP.

**Limitação:** contraste resultante dos controles disabled depende do fundo e do alpha de composição e não foi calculado para todas as combinações.

## DPI, telas menores e leitores de tela

- UseLayoutRounding=true e SnapsToDevicePixels=true na janela principal.
- Janela mínima 760×680 DIP; várias larguras e alturas fixas permanecem no layout.
- Sem screenshots e sem execução assistiva, não foi possível verificar todos os estados a 100%, 125%, 150% e 200%, nem leitores de tela.
- Alguns símbolos usam caracteres Unicode (play, pausa, parada, setas), e seu desenho depende da fonte de sistema Consolas/fallback.
- Elementos pixel art decorativos têm IsHitTestVisible=false; não participam da ordem de tab.

**PROPOSED:** validar zoom/DPI e acessibilidade com leitor de tela da plataforma, manter controles operáveis por teclado e evitar truncamento em 760×680.

## Movimento e desempenho

- Dois DispatcherTimers: 40 ms para bats/smoke (aprox. 25 ticks/s) e 250 ms para UI/pulso.
- Camadas decorativas ficam fora de hit testing e os sprites são pequenos.
- Smoke limita frequência a uma emissão por 45 ms e 64 partículas ativas.
- Não há detecção de prefers-reduced-motion no código.

**PROPOSED:** respeitar preferência de movimento reduzido, desabilitando a oscilação contínua e reduzindo o slide/fade. Mantenha uma transição de estado clara sem movimento.

