// Inspeção da distribuição gerada, sem contato com serviços de produção.
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist','hosting');
const files=['index.html','app.js','money.js','nocturne-action-glyphs.js','nocturne-dialog.js','nocturne-motion.css','nocturne-motion.js','manifest.webmanifest','icon-192.png','icon-512.png','sw.js','firebase-config.production.js'];
const actual=await readdir(dist,{withFileTypes:true});
if(actual.some(e=>!e.isFile())||actual.map(e=>e.name).sort().join('|')!==[...files].sort().join('|'))throw Error('Lista de arquivos distribuídos incompleta ou com arquivos inesperados.');
const hosting=JSON.parse(await readFile(path.join(root,'firebase.json'),'utf8'));
if(hosting.hosting?.public!=='dist/hosting')throw Error('firebase.json não aponta para a distribuição validada.');
const privateConfig=await import(pathToFileURL(path.join(root,'public','firebase-config.local.js')).href);
const candidate=await import(pathToFileURL(path.join(dist,'firebase-config.production.js')).href+'?verify=1');
const publicKeys=['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId','measurementId'];
if(Object.keys(candidate).join()!=='config'||candidate.config.projectId!=='nocturnecouple-a2e08'||candidate.config.authDomain!==`${candidate.config.projectId}.firebaseapp.com`||!candidate.config.apiKey||!candidate.config.appId||Object.keys(candidate.config).some(k=>!publicKeys.includes(k)||candidate.config[k]!==privateConfig.config?.[k]))throw Error('Configuração pública inválida.');
const privateIds=Object.keys(privateConfig.allowed??{});
for(const name of files.filter(f=>/\.(?:js|html|css|webmanifest)$/.test(f))){
 const content=await readFile(path.join(dist,name),'utf8');
 if(privateIds.some(id=>id.length>5&&content.includes(id)))throw Error('Identificador de usuário incluído na distribuição: '+name);
 if(/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|"private_key"\s*:|"client_email"\s*:|gh[pousr]_[A-Za-z0-9]{30,}/i.test(content))throw Error('Possível credencial administrativa em '+name);
 if(name.endsWith('.js')){
  const syntax=spawnSync(process.execPath,['--check',path.join(dist,name)],{encoding:'utf8'});if(syntax.status!==0)throw Error('JavaScript inválido: '+name);
  for(const match of content.matchAll(/(?:from\s*|import\()['"](\.\/[^'"]+)['"]/g)){const dependency=match[1].slice(2).split('?')[0];if(!files.includes(dependency))throw Error('Importação não distribuída: '+dependency);}
 }
}
const html=await readFile(path.join(dist,'index.html'),'utf8');
for(const match of html.matchAll(/(?:src|href)="\/(?!\/)([^"?#]+)[^"]*"/g))if(!files.includes(match[1]))throw Error('Recurso HTML ausente: '+match[1]);
const app=await readFile(path.join(dist,'app.js'),'utf8');
if(!app.includes('const isLocalEmulatorHost=false;')||/firebase-config\.emulator|demo-nocturnecouple|connectAuthEmulator|connectFirestoreEmulator|Nocturne-Pessoa1-2026!|nocturne-dev\.local\.json/.test(app))throw Error('Distribuição não está isolada da configuração demo.');
console.log('Hosting: arquivos, imports, sintaxe e configuração pública aprovados.');
const rules=spawnSync(process.execPath,[path.join(root,'scripts','verify-rules-candidate.mjs')],{cwd:root,stdio:'inherit'});
if(rules.error||rules.status!==0)throw Error('Candidata de regras não validada; Hosting bloqueado.');
console.log('BLOQUEIO SEPARADO: o snapshot consultado das regras publicadas não aceita ivanShare; a publicação das regras ainda precisa ser autorizada e confirmada antes do Hosting.');
process.exitCode=2;
