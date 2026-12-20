# Validation Checklist

Use esta matriz para avaliar uma implementação que adota o Nocturne. A matriz verifica aderência qualitativa e valores; não converte resultado em percentual arbitrário.

**Status por item:** Pendente / Conforme / Não conforme / Não aplicável.  
**Evidência:** caminho, screenshot real com contexto, teste, ou justificativa.  
Marque Obrigatório como Conforme ou justifique desvio antes de declarar fiel.

## Matriz de conformidade

| ID | Prioridade | Critério objetivo | Evidência / status / justificativa |
|---|---|---|---|
| COLOR-001 | Obrigatório | Dark usa os 41 valores do mapa dark de design-tokens.json. |  |
| COLOR-002 | Obrigatório | Light usa os 41 valores do mapa light; não é inversão automática. |  |
| COLOR-003 | Obrigatório | Cores semânticas são usadas por papel, não por valor arbitrário novo. |  |
| COLOR-004 | Obrigatório | Logo preserva as seis cores literais de marca nos dois temas. |  |
| COLOR-005 | Recomendado | Literais auxiliares e cores de estado foram rastreados/documentados. |  |
| TYPE-001 | Obrigatório | A fonte é Consolas quando disponível; fallback está documentado. |  |
| TYPE-002 | Obrigatório | Títulos, labels e ajuda respeitam os tamanhos e pesos extraídos. |  |
| TYPE-003 | Recomendado | Caixa alta fica restrita às categorias extraídas e texto longo quebra corretamente. |  |
| LAYOUT-001 | Obrigatório | Hierarquia cabeçalho/conteúdo/rodapé permanece reconhecível. |  |
| LAYOUT-002 | Obrigatório | Window/card/controle preserva métricas extraídas ou registra adaptação. |  |
| LAYOUT-003 | Obrigatório | Cards têm superfície, contorno fino, raio curto e padding/gap de origem. |  |
| LAYOUT-004 | Recomendado | Redimensionamento e colunas são verificados sem corte. |  |
| LAYOUT-005 | Recomendado | Unidades e escalas físicas/lógicas são distinguidas. |  |
| COMP-001 | Obrigatório | Botões têm estados default, hover, pressed e disabled com tokens. |  |
| COMP-002 | Obrigatório | Campos e ComboBox têm fundo, texto, borda e estados de tema coerentes. |  |
| COMP-003 | Obrigatório | Slider e scrollbar mantêm geometria e feedback documentados. |  |
| COMP-004 | Recomendado | Lista, checkbox e diálogo mantêm comportamento de teclado nativo. |  |
| COMP-005 | Obrigatório | Estado operacional é legível e semanticamente mapeado. |  |
| PIXEL-001 | Obrigatório | Logo e sprites usam formas alinhadas; gato permanece invariável entre temas. |  |
| PIXEL-002 | Recomendado | Rasterização e escala do sprite são testadas sem inventar nearest-neighbor. |  |
| MOTION-001 | Obrigatório | Navegação conserva offset, direção, durações e easing ou registra aproximação. |  |
| MOTION-002 | Obrigatório | Theme toggle preserva deslocamento, sequência e curvas lua/sol. |  |
| MOTION-003 | Recomendado | Morcegos preservam sprite, fase, velocidade, oscilação e baixo contraste. |  |
| MOTION-004 | Recomendado | Fumaça preserva limites, vida, movimento e não bloqueia input. |  |
| MOTION-005 | Obrigatório | Efeitos respeitam limites de desempenho e têm fallback de movimento reduzido. |  |
| RESP-001 | Recomendado | Avaliado em escalas 100%, 125%, 150% e 200% com evidência real. |  |
| RESP-002 | Recomendado | Layout é verificado no tamanho mínimo e telas menores relevantes. |  |
| ACCESS-001 | Obrigatório | Contraste de texto e superfície foi calculado/medido para os pares usados. |  |
| ACCESS-002 | Obrigatório | Controles são navegáveis por teclado e foco fica visível. |  |
| ACCESS-003 | Recomendado | Nomes acessíveis e ordem de leitura foram revisados. |  |
| ACCESS-004 | Recomendado | Preferência de movimento reduzido foi considerada. |  |
| CONS-001 | Obrigatório | Nenhum valor derivado/proposto foi declarado extraído. |  |
| CONS-002 | Obrigatório | Desvios têm justificativa e evidência. |  |
| CONS-003 | Obrigatório | A interface conserva a identidade sem copiar funcionalidades do Macro. |  |

## Registro da revisão

- Projeto/commit:
- Versão do Design System:
- Tecnologia/unidade de layout:
- Tema e escala DPI verificados:
- Pessoa/agente revisor:
- Data:
- Screenshot real ou rota de execução:
- Itens não conformes:
- Itens não aplicáveis e justificativas:
- Desvios aprovados:
- Limitações não verificadas:

Não atribua porcentagem de fidelidade sem método de medição definido. A contagem de status serve para revisão, não para inventar uma métrica de qualidade.

