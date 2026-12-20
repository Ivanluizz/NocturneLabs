# NocturneCouple 3.0 — edição pública

Aplicativo web para registrar despesas compartilhadas por duas pessoas, dividir o saldo mensal em 50/50 e sincronizar pagamentos em tempo real. Valores são armazenados como centavos inteiros. Os códigos internos de pagador e o esquema do Firestore permanecem compatíveis com a edição pública existente.

## Ambiente local isolado

O desenvolvimento local utiliza Firebase Hosting, Authentication e Cloud Firestore Emulator com o projeto fictício `demo-nocturnecouple`. A aplicação detecta somente `localhost` e `127.0.0.1`, carrega a configuração fictícia e conecta os SDKs aos emuladores em `127.0.0.1`. Não existe fallback para produção. Se o Authentication ou o Firestore Emulator estiver indisponível, operações não são enviadas a outro projeto. O Service Worker de produção não é registrado no host local. O Hosting Emulator usa uma cópia ignorada de `public/`, que acompanha mudanças de arquivos e exclui a configuração local de produção.

No VS Code:

1. Execute **NocturneCouple: Iniciar ambiente local** e aguarde a mensagem de emuladores prontos.
2. Execute **NocturneCouple: Preparar dados de teste** para criar as contas fictícias e pagamentos sintéticos. Documentos existentes com os mesmos IDs não são substituídos.
3. Execute **NocturneCouple: Abrir no navegador** ou a tarefa composta **NocturneCouple: Abrir ambiente local**.
4. Acesse `http://127.0.0.1:5000`. O painel dos emuladores fica em `http://127.0.0.1:4000`.
5. Execute **NocturneCouple: Executar testes** para verificar Authentication, leitura autorizada, visitante negado e acesso anônimo negado.
6. Use **NocturneCouple: Parar ambiente local** para encerrar somente a árvore de processos iniciada por esta tarefa.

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

## Publicação manual

Use **NocturneCouple: Publicar no Firebase** somente quando desejar publicar a aplicação. A tarefa verifica a sessão da Firebase CLI e o projeto indicado na configuração privada, apresenta os arquivos de Hosting e exige confirmação digitada do destino e da publicação. Ela publica somente Hosting; nunca envia regras do Firestore. Não há deploy durante inicialização, testes, commit ou push.

Antes de publicar, revise a configuração local, o diff e o conteúdo de `public/`. O arquivo Firebase web config é enviado ao Hosting para que a aplicação cliente funcione; não contém credencial administrativa. As regras existentes e os dados do Firestore não são alterados por essa tarefa.

## Estrutura e testes

- `public/`: aplicação, estilos, manifesto e configuração de exemplo.
- `scripts/`: preparação e verificação do ambiente demo e tarefa manual de Hosting.
- `firebase.emulators.json`: portas locais e regras para emuladores.
- `firestore.rules.emulator`: autorização exclusiva das contas fictícias.
- `firestore.rules.example`: modelo para uma instalação própria.

Não há alteração no esquema de pagamentos nem em suas regras de negócio. Os dados locais dos emuladores não são compartilhados com produção. Os arquivos privados de orientação e configuração não fazem parte do repositório público.
