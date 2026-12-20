import {readFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=async p=>(await readFile(path.join(root,p),'utf8')).replaceAll('\r\n','\n').trim();
const published=await read('artifacts/firestore.rules.production.snapshot.local'),local=await read('firestore.rules.local'),candidate=await read('artifacts/firestore.rules.candidate.local'),emulator=await read('firestore.rules.emulator');
if(published!==local)throw Error('Referência privada não coincide com o snapshot consultado de produção.');
const old="d.keys().hasOnly(['date','name','amount','payer','rev','createdBy','updatedBy','createdAt','updatedAt'])";
const updated="d.keys().hasOnly(['date','name','amount','payer','rev','createdBy','updatedBy','createdAt','updatedAt','ivanShare'])\n        && (!('ivanShare' in d) || (d.ivanShare is int && d.ivanShare >= 0 && d.ivanShare <= d.amount))";
if(published.split(old).length!==2||candidate!==published.replace(old,updated))throw Error('Candidata difere além da validação opcional de ivanShare.');
const {allowed}=await import(pathToFileURL(path.join(root,'public/firebase-config.local.js')).href);
let demo=candidate;
for(const [payer,uid] of [['ivan','test-nocturnecouple-pessoa-1'],['julia','test-nocturnecouple-pessoa-2']]){
 const matches=Object.entries(allowed??{}).filter(([,value])=>value===payer);
 if(matches.length!==1||!demo.includes(matches[0][0]))throw Error('Não foi possível relacionar a autorização privada aos usuários fictícios.');
 demo=demo.replaceAll(matches[0][0],uid);
}
if(demo!==emulator)throw Error('As regras do emulador diferem da candidata, além dos usuários fictícios.');
const env={...process.env,GCLOUD_PROJECT:'demo-nocturnecouple',FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:9099',FIRESTORE_EMULATOR_HOST:'127.0.0.1:8080'};
for(const key of ['GOOGLE_APPLICATION_CREDENTIALS','FIREBASE_CONFIG','FIREBASE_WEBAPP_CONFIG'])delete env[key];
const result=spawnSync(process.execPath,[path.join(root,'tests','firestore-rules-emulator.mjs')],{cwd:root,env,stdio:'inherit'});
if(result.error||result.status!==0)throw Error('Teste isolado das regras falhou.');
console.log('Candidata aprovada contra o snapshot consultado; publicação posterior das regras não foi verificada.');
