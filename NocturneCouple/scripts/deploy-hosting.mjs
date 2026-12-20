// A tarefa apenas prepara e verifica: publicação continua bloqueada pelas regras.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const dir=path.dirname(fileURLToPath(import.meta.url));
for(const script of ['prepare-hosting.mjs','verify-hosting-candidate.mjs']){
 const result=spawnSync(process.execPath,[path.join(dir,script)],{stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('Publicação bloqueada. Resolva as pendências da validação antes de autorizar um deploy.');
}
throw Error('Publicação não implementada nesta etapa; nenhuma alteração foi enviada.');
