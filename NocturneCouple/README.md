# NocturneCouple 3.0 — edição pública

Controle de despesas de duas pessoas, com divisão 50/50 e sincronização em tempo real. O banco de dados e as contas de autenticação são próprios de cada instalação.

## Configuração (PowerShell)

1. Crie seu próprio projeto Firebase, registre um aplicativo Web, habilite Firestore Standard em modo de produção e Authentication por e-mail/senha. Crie dois usuários e obtenha seus UIDs.
2. Na pasta NocturneCouple, execute:

```powershell
Copy-Item firebase-config.example.js public/firebase-config.local.js
Copy-Item firestore.rules.example firestore.rules.local
```

3. Edite `public/firebase-config.local.js`: preencha o FirebaseConfig, os dois UIDs (cada um mapeado para seu código interno) e os nomes exibidos. Edite `firestore.rules.local` substituindo os dois marcadores de UID pelos mesmos UIDs. Os códigos internos `ivan` e `julia` não devem ser alterados, pois preservam o esquema da versão original; os nomes exibidos são configuráveis.
4. Instale a CLI e entre na sua conta Google:

```powershell
npm.cmd install -g firebase-tools
firebase.cmd login
```

5. Confira as regras e substitua `SEU_PROJECT_ID` pelo ID do seu projeto. Publique as regras primeiro (isso substitui as regras anteriores do projeto escolhido) e depois o Hosting:

```powershell
firebase.cmd deploy --only firestore:rules --project SEU_PROJECT_ID
firebase.cmd deploy --only hosting --project SEU_PROJECT_ID
```

O Hosting padrão do projeto deve existir. Não faça deploy de regras genéricas em produção. Os arquivos `.local` são ignorados pelo Git, mas o arquivo JS local é servido pelo Hosting: nunca coloque senhas, tokens administrativos ou chaves de serviço nele. A segurança é aplicada pelas regras do Firestore, não pela ocultação do FirebaseConfig.

## Instalação que já funciona

Preserve o projeto original como backup. Para reutilizar um Firebase existente, copie os valores de `config` e `allowed` do app.js antigo para os exports correspondentes da configuração local, defina os nomes exibidos e copie o conteúdo do `firestore.rules` original para `firestore.rules.local`. Use o ID do projeto existente nos comandos de deploy. Não há mudança de esquema no banco. Teste a cópia local antes de publicar; não cadastre dados de teste no banco de produção sem intenção.

## Privacidade

Não inclua backups financeiros, arquivos de credenciais ou configurações locais no Git nem em Releases. Confira `git status` e `git diff --cached` antes do commit. Esta edição não contém dados de pagamentos nem configurações específicas de um projeto Firebase real.
