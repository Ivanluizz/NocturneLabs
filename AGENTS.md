# Instruções do NocturneLabs

## Escopo e fluxo

- Leia o código e a documentação do projeto solicitado antes de alterar qualquer arquivo.
- Trabalhe somente no software pedido. Preserve os demais projetos e mantenha cada um independente.
- Continue na branch `main`; não crie branches, commits, pushes, tags, Releases ou deploys sem autorização explícita.
- Não use `git add .`. Revise cada arquivo e deixe o staging e a publicação para a pessoa proprietária.
- Prefira mudanças pequenas, compatíveis e fáceis de revisar. Evite frameworks e dependências sem necessidade concreta.

## Produto e identidade visual

- Preserve a identidade Nocturne e consulte `NocturneMacro/design-system/` como referência visual portátil.
- Priorize legibilidade, acessibilidade, simplicidade e usabilidade.
- Cada software mantém seus próprios arquivos, dependências, testes, documentação e processo de distribuição.
- Não introduza dependência de runtime entre softwares independentes.

## Segurança e dados

- Não use dados de produção em desenvolvimento, testes, demonstrações ou capturas de tela.
- Para o NocturneCouple, preserve os registros antigos, os valores em centavos e os identificadores internos; a divisão padrão é 50/50 e cada pagamento pode ter uma divisão diferente.
- Nunca inclua credenciais, tokens, UIDs reais, arquivos `.local`, backups, dados financeiros, preferências pessoais ou caminhos desta máquina em arquivos rastreados.
- Não altere regras, dados ou configuração de produção durante testes locais. O Emulator Suite deve usar exclusivamente `demo-nocturnecouple`.
- Não copie configurações particulares para `public/` de produção, documentação, tarefas versionadas ou pacotes de distribuição.
- Revise licenças e atribuições antes de incorporar ou redistribuir conteúdo de terceiros. Não presuma uma licença geral para o repositório.

## Implementação e validação

- Preserve regras de negócio e compatibilidade existentes; documente qualquer nova funcionalidade ou limitação.
- Execute os testes e verificações relevantes depois de alterações e informe exatamente o que foi ou não validado.
- Para macros, use somente dados sintéticos. Não capture atividade, senhas ou informações de outros aplicativos durante validação.
- Revise o diff e os arquivos novos quanto a conteúdo particular antes de concluir.
- Não publique automaticamente em GitHub ou Firebase. O deploy do NocturneCouple é manual, separado do Git e limitado ao Hosting após autorização.
- Não altere nem contorne a política de execução do PowerShell; prefira tarefas Node.js ou .NET quando scripts PowerShell locais estiverem bloqueados.
