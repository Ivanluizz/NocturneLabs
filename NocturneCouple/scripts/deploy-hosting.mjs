// Publicação manual de Hosting, após validação obrigatória da distribuição e das regras.
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline/promises';
import {stdin,stdout} from 'node:process';
const dir=path.dirname(fileURLToPath(import.meta.url));
for(const script of ['prepare-hosting.mjs','verify-hosting-candidate.mjs','test-hosting-candidate.mjs','test-version-update.mjs']){
 const result=spawnSync(process.execPath,[path.join(dir,script)],{stdio:'inherit'});
 if(result.error||result.status!==0)throw Error('Publicação bloqueada. Resolva as pendências da validação antes de autorizar um deploy.');
}
if(!stdin.isTTY||!stdout.isTTY)throw Error('A publicação manual exige terminal interativo e confirmação explícita.');
const confirmation=createInterface({input:stdin,output:stdout});
try {
 const project=await confirmation.question('Confirme o projeto de destino digitando seu ID: ');
 if(project!=='nocturnecouple-a2e08')throw Error('Projeto não confirmado; publicação cancelada.');
 const site=await confirmation.question('Confirme o site de Hosting digitando seu ID: ');
 if(site!=='nocturnelabs')throw Error('Site não confirmado; publicação cancelada.');
 const approved=await confirmation.question('Digite PUBLICAR para enviar somente o Hosting: ');
 if(approved!=='PUBLICAR')throw Error('Publicação cancelada.');
} finally {confirmation.close();}
const hosting=JSON.parse(await readFile(path.join(dir,'..','firebase.json'),'utf8')).hosting;
if(Array.isArray(hosting)||hosting?.site!=='nocturnelabs'||hosting?.target||hosting?.public!=='dist/hosting')throw Error('Destino de Hosting alterado após validação; publicação cancelada.');
const firebase=spawnSync(process.env.ComSpec??'cmd.exe',['/d','/s','/c','firebase.cmd deploy --only hosting --project nocturnecouple-a2e08 --config firebase.json --non-interactive'],{cwd:path.resolve(dir,'..'),stdio:'inherit',windowsHide:true});
if(firebase.error||firebase.status!==0)throw Error('Publicação de Hosting falhou.');
console.log('Hosting publicado; nenhuma regra do Firestore foi enviada.');
