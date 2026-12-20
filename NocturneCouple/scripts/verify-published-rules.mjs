// Consulta somente de leitura usando a sessão autenticada do Firebase CLI.
import {spawnSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const located=spawnSync('where.exe',['firebase.cmd'],{encoding:'utf8',windowsHide:true});
if(located.status!==0)throw Error('Firebase CLI não encontrado; não é possível confirmar as regras publicadas.');
const commands=located.stdout.split(/\r?\n/).filter(Boolean), require=createRequire(import.meta.url);
let auth,requireAuth,api;
for(const command of commands){try{const base=path.join(path.dirname(command),'node_modules','firebase-tools','lib');auth=require(path.join(base,'auth.js'));requireAuth=require(path.join(base,'requireAuth.js'));api=require(path.join(base,'apiv2.js'));break}catch{}}
if(!auth||!requireAuth||!api)throw Error('Não foi possível acessar a autenticação do Firebase CLI instalado.');
const account=auth.getGlobalDefaultAccount();
if(!account?.user||!account?.tokens)throw Error('Firebase CLI sem conta autenticada.');
await requireAuth.requireAuth({project:'nocturnecouple-a2e08',user:account.user,tokens:account.tokens});
const token=await api.getAccessToken();
async function get(url){const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`},signal:AbortSignal.timeout(15000)});if(!response.ok)throw Error('Consulta das regras publicadas falhou: HTTP '+response.status);return response.json();}
const release=await get('https://firebaserules.googleapis.com/v1/projects/nocturnecouple-a2e08/releases/cloud.firestore');
if(!/^projects\/nocturnecouple-a2e08\/rulesets\/[A-Za-z0-9_-]+$/.test(release.rulesetName??''))throw Error('Conjunto de regras não pertence ao projeto esperado.');
const ruleset=await get('https://firebaserules.googleapis.com/v1/'+release.rulesetName);
if(ruleset.source?.files?.length!==1||typeof ruleset.source.files[0].content!=='string')throw Error('Conjunto publicado inesperado.');
const current=ruleset.source.files[0].content;
const candidate=await readFile(path.join(root,'artifacts','firestore.rules.candidate.local'),'utf8');
const normalize=s=>s.replaceAll('\r\n','\n').trim();
if(normalize(current)!==normalize(candidate)||!current.includes('ivanShare'))throw Error('Regras vigentes não correspondem à candidata aprovada; deploy bloqueado.');
await writeFile(path.join(root,'artifacts','firestore.rules.current.snapshot.local'),current,{mode:0o600});
console.log('Regras vigentes confirmadas: correspondem à candidata e aceitam ivanShare. Snapshot anterior de rollback preservado.');
