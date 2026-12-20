# Nocturne Macro

Aplicativo desktop local para Windows 10/11 x64, feito com C# e WPF sobre .NET 10. A interface e o executável usam recursos criados para este projeto. Não há serviço em nuvem, rede, captura de teclado ou requisito de administrador.

## Usar a versão portátil

1. Extraia `NocturneMacro-Windows-x64.zip` em uma pasta local.
2. Abra `NocturneMacro.exe`.
3. Na aba **Auto Clicker**, defina CPS ou intervalo, botão, posição e repetição. Use **Iniciar** ou F8. F9 interrompe e solta qualquer botão virtual pressionado.
4. Na aba **Mouse Recorder**, escolha um nome e clique em **Nova gravação**. A captura começa imediatamente; use o mouse normalmente e clique em **Finalizar** ou pressione F10. Se F10 estiver ocupada, Ctrl+Alt+F10 é tentada automaticamente. Os cliques nos controles da janela não são gravados.
5. Na lista de gravações, use a caneta para renomear ou o X vermelho para excluir, com confirmação. Selecione uma gravação e ajuste velocidade, coordenadas e quantidade de ciclos. F9 ou **Parar** interrompe a reprodução; **Pausar** mantém o ciclo atual em espera.

Os dados são gravados em `%LOCALAPPDATA%\NocturneMacro\profiles.json`. Para execução de teste isolada, `NOCTURNE_MACRO_DATA_DIR` pode apontar para outra pasta; sem essa variável, o caminho padrão permanece igual. Use **Perfis** para salvar configurações, renomear, duplicar, excluir, importar e exportar perfis. O ZIP portátil contém o executável, estas instruções e os avisos de licença do runtime .NET.

### Notas de operação

- Um ciclo de clique duplo contém dois cliques, separados por 55 ms entre a liberação e o segundo pressionamento. O CPS mede ciclos de ação; o contador mostra os cliques individuais.
- O tempo usa o relógio monotônico e o agendador do Windows. Taxas altas podem variar; cliques atrasados não são acumulados em rajada.
- A gravação registra movimento, botões e rolagem do mouse. O aplicativo descarta os eventos sintéticos que ele próprio envia.
- Para proteger o armazenamento local, uma gravação termina automaticamente após 2 horas ou 150.000 eventos.
- Coordenadas relativas usam a primeira coordenada gravada como origem e a posição atual do cursor como referência. A reprodução entre resoluções, escalas ou layouts de aplicativo diferentes pode divergir.
- O aplicativo tenta F8/F9/F10 e, se ocupada, Ctrl+Alt+F8/F9/F10. Loops infinitos ficam bloqueados caso a hotkey F9 de emergência não esteja registrada.

## Compilar e publicar

Requer SDK .NET 10 e Node.js no Windows. No VS Code, execute **NocturneMacro: Gerar Release**. A tarefa restaura, compila, executa os testes xUnit e publica um executável único self-contained `win-x64` usando `scripts/build-release.mjs`.

Artefatos produzidos em `release\`:

- `NocturneMacro.exe`
- `NocturneMacro-Windows-x64.zip`
- O ZIP contém o executável, instruções de uso e os avisos de licença do runtime .NET incluído.
- O hash SHA-256 do executável é exibido ao final da tarefa.

## Estrutura

- `src/NocturneMacro.Core`: regras, estados, captura compactada e temporização.
- `src/NocturneMacro.Infrastructure`: hooks e APIs Win32, hotkeys e persistência JSON.
- `src/NocturneMacro.App`: interface WPF em português.
- `tests/NocturneMacro.Tests`: testes sem envio de cliques reais.
- `scripts`: publicação e criação do ícone pixel art.
- `design-system`: documentação e exemplos da identidade visual extraída do aplicativo. Ela fica dentro do projeto para preservar os caminhos relativos descritos em `SOURCE_MAP.md`; outros projetos podem usá-la como referência sem dependência de runtime.

## VS Code e distribuição

Use as tarefas **NocturneMacro: Restaurar dependências**, **Compilar**, **Executar aplicativo**, **Executar testes** e **Gerar Release**. Pressione F5 para abrir a configuração **NocturneMacro: Depurar aplicativo**.

A solução declara a versão `1.0.0`. O script gera um executável self-contained Windows x64 e um ZIP local; os artefatos ficam ignorados pelo Git. Nenhuma licença de distribuição foi declarada para este projeto, então não foi presumida uma licença geral.
