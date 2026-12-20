# NocturneCouple 3.0 — edição pública

Aplicativo web para registrar despesas compartilhadas por duas pessoas, dividir cada despesa entre duas pessoas e sincronizar pagamentos em tempo real. Valores são armazenados como centavos inteiros. Os códigos internos de pagador e o esquema do Firestore permanecem compatíveis com a edição pública existente.

Endereço principal: https://nocturnelabs.web.app/. O endereço https://nocturnecouple-a2e08.web.app/ permanece como contingência.

## Divisão de despesas

Informe o valor total, quem pagou e a parte de cada pessoa. O preenchimento inicial divide o total igualmente; altere uma das partes para ajustar a outra. As duas partes devem somar o total. Digite os algarismos dos valores para preencher a máscara em reais: por exemplo, ``4000`` resulta em ``R$ 40,00``. Os valores são armazenados em centavos.

Registros antigos continuam com divisão 50/50, incluindo o arredondamento mensal anterior. Backups novos usam a versão 3 para preservar a divisão; backups da versão 2 continuam aceitos. Clientes antigos não reconhecem a divisão personalizada e não devem ser usados para editar esses registros.

A nova divisão está disponível apenas para desenvolvimento local até que regras compatíveis sejam avaliadas e autorizadas para produção. Nenhuma regra de produção foi alterada.

## Identidade visual

A interface adapta a paleta, o mascote, os morcegos pixelados, a fumaça nos cliques e as transições do design system NocturneMacro. O tema acompanha a preferência clara ou escura do navegador; o botão permite alternar durante a sessão. As confirmações usam modal com névoa pixelada ao abrir e fechar. As animações decorativas respeitam a preferência de movimento reduzido do sistema.

## Ambiente local isolado

O desenvolvimento local utiliza Firebase Hosting, Authentication e Cloud Firestore Emulator com o projeto fictício `demo-nocturnecouple`. A aplicação detecta somente `localhost` e `127.0.0.1`, carrega a configuração fictícia e conecta os SDKs aos emuladores em `127.0.0.1`. Não existe fallback para produção. Se o Authentication ou o Firestore Emulator estiver indisponível, operações não são enviadas a outro projeto. O Service Worker de produção não é registrado no host local. O Hosting Emulator usa uma cópia ignorada de `public/`, que acompanha mudanças de arquivos e exclui a configuração local de produção.

No VS Code:

1. Execute **NocturneCouple: Iniciar ambiente local** e aguarde a mensagem de emuladores prontos.
2. Execute **NocturneCouple: Preparar dados de teste** para criar as contas fictícias e pagamentos sintéticos. Documentos existentes com os mesmos IDs não são substituídos.
3. Execute **NocturneCouple: Abrir no navegador** ou a tarefa composta **NocturneCouple: Abrir ambiente local**.
4. Acesse `http://127.0.0.1:5000`. O painel dos emuladores fica em `http://127.0.0.1:4000`.
5. Execute **NocturneCouple: Executar testes** para verificar Authentication, leitura autorizada, visitante negado e acesso anônimo negado.
6. Use **NocturneCouple: Parar ambiente local** para encerrar somente a árvore de processos iniciada por esta tarefa.

Para habilitar a entrada automática somente neste computador, crie o arquivo ignorado `public/nocturne-dev.local.json` com `{"autoLogin": true}`. A aplicação entrará com a primeira conta fictícia apenas ao usar os emuladores em localhost. Em outros ambientes, o login permanece obrigatório. O arquivo é excluído do Hosting de produção e não contém credenciais.

Credenciais fictícias, válidas apenas no Auth Emulator:

| Conta | E-mail | Senha | Acesso ao Firestore |
| --- | --- | --- | --- |
| Pessoa 1 | `pessoa1@nocturne.invalid` | `Nocturne-Pessoa1-2026!` | Permitido |
| Pessoa 2 | `pessoa2@nocturne.invalid` | `Nocturne-Pessoa2-2026!` | Permitido |
| Visitante | `visitante@nocturne.invalid` | `Nocturne-Visitante-2026!` | Negado |

Os dados preparados incluem dois pagamentos no mês atual: R$ 100,00 pagos pela Pessoa 1 e R$ 50,00 pagos pela Pessoa 2. O saldo esperado é R$ 25,00 devidos pela Pessoa 2 à Pessoa 1. No mês anterior, os valores são invertidos e a dívida também se inverte. Use a interface para editar e excluir os registros e abra uma segunda sessão para conferir a sincronização. Todo o cenário usa dados fictícios.

As tarefas locais requerem Node.js 22 ou mais recente, Firebase CLI e JDK 21. As dependências auxiliares estão fixadas por `package-lock.json` e são instaladas localmente na primeira preparação quando ausentes.

## Configurar uma instalação Firebase própria

Para executar ou publicar uma instalação própria, crie um projeto Firebase, habilite Authentication por e-mail/senha e Firestore, registre dois usuários e configure:

- `public/firebase-config.local.js`, copiado de `public/firebase-config.example.js`;
- `firestore.rules.local`, criado a partir de `firestore.rules.example` com os dois UIDs da instalação.

Esses dois arquivos são locais e ignorados pelo Git. Nunca coloque credenciais administrativas, senhas ou chaves de serviço na configuração web. O Firebase web config é configuração de cliente; as regras do Firestore controlam o acesso aos dados. Os nomes apresentados são configuráveis; preserve os códigos internos `ivan` e `julia` para manter a compatibilidade do esquema.

## Distribuição de Hosting

A partir da pasta `NocturneCouple`, execute `node scripts/prepare-hosting.mjs`. O procedimento prepara `dist/hosting` com uma lista explícita de arquivos e gera `firebase-config.production.js` apenas com os campos públicos do SDK. Os arquivos privados e exclusivos dos emuladores ficam fora do pacote. O ambiente local continua usando `firebase.emulators.json` e o Live Reload.

Execute `node scripts/verify-hosting-candidate.mjs` para verificar o conteúdo gerado. A verificação testa a candidata nos emuladores e consulta as regras publicadas usando a sessão autenticada do Firebase CLI. O deploy é bloqueado se a consulta falhar ou as regras vigentes diferirem da candidata. Execute também `node scripts/test-hosting-candidate.mjs` para inicializar os arquivos distribuídos em um navegador isolado: as chamadas ao SDK são simuladas e a rede externa é bloqueada. Esse teste não substitui testes reais de regras e não usa dados de produção.

Na distribuição, a autorização é confirmada no servidor pelo Firestore após a autenticação; UIDs não são enviados como mapa público. Na primeira inclusão após entrar, selecione explicitamente quem pagou; as próximas inclusões na mesma sessão reutilizam a última escolha. O login e a seleção de qualquer pagante continuam disponíveis para os dois usuários.

A tarefa **NocturneCouple: Publicar no Firebase** prepara a distribuição, executa as verificações e pede confirmação explícita do projeto, do site e da publicação antes de enviar somente o Hosting. O uso direto da CLI não executa automaticamente essas verificações. A tarefa não publica regras.

## Estrutura e testes

- `public/`: aplicação, estilos, manifesto e configuração de exemplo.
- `scripts/`: preparação e verificação do ambiente demo e tarefa manual de Hosting.
- `firebase.emulators.json`: portas locais e regras para emuladores.
- `firestore.rules.emulator`: autorização exclusiva das contas fictícias.
- `firestore.rules.example`: modelo para uma instalação própria.

Não há alteração no esquema de pagamentos nem em suas regras de negócio. Os dados locais dos emuladores não são compartilhados com produção. Os arquivos privados de orientação e configuração não fazem parte do repositório público.
### Seleção e histórico de exclusões

Selecione os pagamentos do mês e use **Excluir selecionados**, ou exclua uma linha individualmente. Cada exclusão feita nesta versão registra, na mesma transação, o pagamento original, a conta responsável e a data e hora. A consulta fica em **Histórico**. Exclusões anteriores, ou feitas por versões antigas do aplicativo, não podem ser recuperadas automaticamente.

O histórico exige as regras candidatas atualizadas do Firestore. Até que elas sejam revisadas e publicadas separadamente, a aplicação impede exclusões quando não consegue acessar o histórico. Valores e códigos internos existentes permanecem inalterados. A seleção é processada em lotes de até oito pagamentos; caso ocorra falha, a interface informa quantos já foram excluídos.
