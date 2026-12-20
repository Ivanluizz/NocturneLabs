# Nocturne Design System

Versão 1.0.0 — especificação independente da identidade visual do Nocturne Macro.

Este pacote registra valores e comportamentos encontrados no código-fonte atual para que outra equipe ou agente possa aplicar a mesma linguagem visual sem precisar acessar o aplicativo original. Ele trata da apresentação: não prescreve arquitetura de negócio nem reproduz as funções de automação do mouse.

## Comece aqui

Leia [AI_START_HERE.md](AI_START_HERE.md) primeiro. Ele resume as invariantes e encaminha para os documentos detalhados. A fonte de tokens legível por máquinas é [design-tokens.json](design-tokens.json); sua estrutura está descrita em [design-tokens.schema.json](design-tokens.schema.json).

## Conteúdo

- [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md): especificação oficial, princípios, temas, tipografia, layout, componentes, movimento e critérios de fidelidade.
- [design-tokens.json](design-tokens.json): cores dark/light, aliases semânticos, medidas, componentes, movimento e pixel art.
- [COMPONENT_LIBRARY.md](COMPONENT_LIBRARY.md): anatomia, estados e implementação de cada controle.
- [LAYOUT_GUIDELINES.md](LAYOUT_GUIDELINES.md): geometria, espaçamento, estrutura e redimensionamento.
- [MOTION_SYSTEM.md](MOTION_SYSTEM.md): tempos, curvas, morcegos, fumaça e feedback de interação.
- [PIXEL_ART_GUIDELINES.md](PIXEL_ART_GUIDELINES.md): logo, ícone e sprites de morcego.
- [ACCESSIBILITY.md](ACCESSIBILITY.md): auditoria técnica e limitações verificadas.
- [CROSS_PLATFORM_GUIDE.md](CROSS_PLATFORM_GUIDE.md): tradução dos padrões para outras tecnologias.
- [SOURCE_MAP.md](SOURCE_MAP.md): rastreabilidade para os símbolos e arquivos que originaram cada regra.
- [AI_REPLICATION_PROMPT.md](AI_REPLICATION_PROMPT.md): prompt universal para iniciar novos aplicativos com esta identidade.
- [VALIDATION_CHECKLIST.md](VALIDATION_CHECKLIST.md): verificações objetivas com IDs estáveis.
- [CHANGELOG.md](CHANGELOG.md): histórico e política de versionamento.
- [examples/](examples/): demonstrações mínimas WPF e Web.
- [references/source-examples/](references/source-examples/): [extratos curtos](references/source-examples/EXTRACTS.md) dos padrões encontrados.
- [references/screenshots/](references/screenshots/): estado da referência visual.

## Usar em outro repositório

1. Copie design-system para o novo repositório, preservando a estrutura e os links relativos. Se houver pastas geradas examples/wpf/bin ou examples/wpf/obj após compilar o exemplo, exclua-as da cópia; o arquivo .gitignore já as marca como saídas de desenvolvimento.
2. Dê à IA primeiro AI_START_HERE.md e, para mudanças de interface, também design-tokens.json e o documento específico do componente.
3. Peça que implemente as funcionalidades do novo produto usando as regras extraídas; não peça que replique a arquitetura ou a automação do mouse.
4. Registre qualquer desvio no projeto novo e valide-o com VALIDATION_CHECKLIST.md.
5. Mantenha esta versão imutável. Proponha atualizações como patch, minor ou major conforme CHANGELOG.md.

O pacote não contém caminhos absolutos, binários de build, fontes incorporadas ou dados do usuário. Consolas é usada quando disponível; fallbacks propostos estão marcados como PROPOSED.

## Convenções de evidência

- EXTRACTED: literal ou comportamento presente nos arquivos inspecionados.
- DERIVED: cálculo ou interpretação objetiva explicada junto ao dado.
- PROPOSED: recomendação nova para uso futuro, não implementada no Nocturne Macro.

Valores extraídos prevalecem sobre preferências estéticas de uma implementação futura. O logo é uma exceção intencional à troca de tema: suas cores literais permanecem roxas e pretas no dark e no light.

## Referência e limitações

A documentação foi extraída dos arquivos listados em SOURCE_MAP.md. O ambiente não disponibilizou uma janela gráfica controlável para captura de tela; por isso references/screenshots contém somente um aviso e nenhum screenshot inventado. Geometria, cores e animações foram conferidas diretamente no código.

Os temas WPF usam DIP (unidades independentes de dispositivo). As medidas não devem ser tratadas automaticamente como pixels CSS ou pixels físicos. Consulte CROSS_PLATFORM_GUIDE.md.

## Validar o pacote

O validador PowerShell original está preservado em `scripts/validate-package.ps1`; ele verifica o schema dos tokens, os 41 tokens de cada tema, variáveis CSS, links Markdown, referências aos fontes e arquivos essenciais. Execute-o somente se a política local já permitir scripts aprovados; não altere nem contorne a política para esse fim. Para compilar o exemplo WPF, use a tarefa **NocturneMacro: Compilar** para o produto ou execute o projeto de exemplo com o SDK .NET 10 em um ambiente autorizado.

