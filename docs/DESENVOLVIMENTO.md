# Guia de desenvolvimento

## Preparar o workspace

1. Clone `https://github.com/Ivanluizz/NocturneLabs.git` e abra a pasta `NocturneLabs` no VS Code.
2. Atualize `main` pelo Controle de Código-Fonte do VS Code.
3. Instale as ferramentas exigidas pelo projeto que será trabalhado. No Windows, o NocturneMacro requer o SDK .NET 10; o ambiente local do NocturneCouple requer Node.js, Firebase CLI e JDK 21 para o Firestore Emulator.
4. Use as tarefas do VS Code para restaurar dependências, executar o software e validar alterações.

As ferramentas podem ser instaladas por usuário. Se uma variável PATH tiver sido atualizada depois que o VS Code foi aberto, feche e reabra o VS Code para que os terminais integrados recebam o ambiente atualizado.

## Executar os projetos

### NocturneCouple

- Execute **NocturneCouple: Iniciar ambiente local** e aguarde Hosting, Authentication e Firestore emuladores ficarem prontos.
- Execute **NocturneCouple: Preparar dados de teste** e **NocturneCouple: Abrir no navegador**. O fluxo composto **NocturneCouple: Abrir ambiente local** faz essas etapas em sequência.
- Acesse `http://127.0.0.1:5000`. A aplicação usa somente `demo-nocturnecouple`; não há fallback para produção.
- Encerre pelo task **NocturneCouple: Parar ambiente local**. Ele encerra somente o processo da tarefa que iniciou os emuladores.
- A configuração própria de uma instalação Firebase fica em arquivos `.local` ignorados. Nunca use contas ou dados financeiros reais no ambiente local.

### NocturneMacro

- Execute **NocturneMacro: Restaurar dependências**, **NocturneMacro: Compilar** e **NocturneMacro: Executar testes**.
- Use **NocturneMacro: Executar aplicativo** para abrir a interface desktop. Pressione F5 para depurar pelo perfil NocturneMacro.
- **NocturneMacro: Gerar Release** executa o procedimento versionado de publicação para Windows x64 e grava os artefatos nas pastas ignoradas `artifacts/` e `release/`.
- Os testes de domínio usam entradas sintéticas e não enviam cliques reais.

## Verificações gerais

- **NocturneLabs: Verificar ambiente** confere ferramentas e versões.
- **NocturneLabs: Executar verificações dos projetos** executa testes do Macro e verificações locais do Couple; inicie os emuladores antes dessa tarefa.
- **NocturneLabs: Auditar arquivos para publicação** verifica arquivos ignorados, conteúdo rastreado e proteções de dados locais.

## Adicionar um software

1. Crie uma pasta de projeto independente na raiz, com README, dependências, testes e comandos de execução próprios.
2. Use o Design System como referência, mas evite referências de compilação ou execução a outros projetos.
3. Amplie o `.gitignore` para dados locais, credenciais e artefatos específicos da nova tecnologia.
4. Documente ferramentas e licenças reais; não acrescente uma licença geral sem decisão da pessoa proprietária.
5. Adicione tarefas do VS Code com caminhos relativos e validação adequada ao projeto.
6. Revise o conteúdo e o diff antes de preparar arquivos individualmente no Controle de Código-Fonte.

## Commit, Push e publicação

Atualize `main` pelo Controle de Código-Fonte, revise o diff, prepare somente os arquivos aprovados, crie o commit e faça Push pela interface do VS Code. O workspace não cria commits, branches ou pushes automaticamente.

Builds distribuíveis devem ser independentes por software. Revise cada pacote para excluir configurações locais, credenciais, dados, backups e conteúdo de terceiros sem licença de redistribuição. A publicação do NocturneCouple no Firebase é uma tarefa separada, manual, limitada ao Hosting e requer confirmação explícita do projeto de destino.
