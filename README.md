# NocturneLabs

NocturneLabs reúne softwares independentes de produtividade e automação sob uma identidade visual noturna. Cada projeto preserva sua própria arquitetura, dependências, testes e instruções de distribuição.

## Filosofia e identidade

Priorizamos ferramentas simples, úteis, seguras e fáceis de manter. A assinatura visual Nocturne usa superfícies compactas, tipografia monoespaçada, roxos e ameixa no tema escuro, grafite no tema claro e pixel art pontual do gato alado de chapéu. Consulte o [guia da identidade visual](docs/IDENTIDADE-VISUAL.md) e a [especificação completa](NocturneMacro/design-system/); projetos web e desktop podem usá-las sem depender desse código em tempo de execução.

## Softwares

| Projeto | Descrição | Tecnologias | Documentação |
| --- | --- | --- | --- |
| [NocturneCouple 3.0](https://nocturnelabs.web.app/) | Despesas compartilhadas com divisão ajustável e sincronização em tempo real. | JavaScript modular, Firebase Authentication, Cloud Firestore e Firebase Hosting; SDK Web carregado por CDN. | [README do NocturneCouple](NocturneCouple/README.md) |
| NocturneMacro 1.0.0 | Aplicativo desktop para automação local e gravação/reprodução de ações do mouse no Windows. | C#, WPF e .NET 10; testes xUnit. | [README do NocturneMacro](NocturneMacro/README.md) |

## Começar

Instale as ferramentas exigidas pelo software que deseja executar e abra a pasta raiz no VS Code. O guia [Desenvolvimento](docs/DESENVOLVIMENTO.md) cobre instalação, tarefas, testes, contribuição, novos projetos e pacotes de Release.

No VS Code, use **Terminal > Executar Tarefa** para iniciar os emuladores locais do NocturneCouple, compilar e testar o NocturneMacro ou executar as verificações gerais. Os emuladores do Couple usam somente o projeto fictício `demo-nocturnecouple`; produção exige configuração local própria.

## Uso pelo VS Code

Abra a pasta raiz e use **Terminal > Executar Tarefa**. Para o Couple, execute **NocturneCouple: Abrir ambiente local**, acesse http://127.0.0.1:5000 e use as contas fictícias descritas no README do projeto. Para encerrar, execute **NocturneCouple: Parar ambiente local**.

Para o Macro, execute **NocturneMacro: Executar aplicativo** ou pressione F5. As tarefas de compilação e testes estão no mesmo menu. Use o Controle de Código-Fonte para revisar alterações.

Disponibilize Git, Node.js, npm, Firebase CLI, Java 21 e .NET SDK 10 no PATH. Reinicie o VS Code depois de alterar o PATH e execute **NocturneLabs: Verificar ambiente**.

O NocturneCouple usa o site principal https://nocturnelabs.web.app/; o endereço anterior permanece disponível como contingência. A publicação manual passa pelas validações do projeto.

## Contribuição e distribuição

Revise o README e as instruções do projeto antes de alterar ou distribuir um software. Mantenha testes, configurações privadas e artefatos locais fora do Git. Releases independentes podem usar tags no formato `nocturnecouple-vX.Y.Z` e `nocturnemacro-vX.Y.Z`; nenhuma tag ou Release é criada automaticamente. O pacote do Macro inclui os avisos do runtime .NET; a licença de distribuição dos projetos ainda precisa ser definida. Consulte a [página de Releases](https://github.com/Ivanluizz/NocturneLabs/releases) quando houver pacotes publicados.

## Licenciamento

O repositório e os projetos recebidos não continham um arquivo de licença. Nenhuma licença geral foi presumida ou adicionada. A pessoa proprietária deve definir os termos antes de autorizar reutilização ou redistribuição; dependências de desenvolvimento mantêm suas próprias licenças.
