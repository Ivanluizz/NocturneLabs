// Inspeção da distribuição e consulta de leitura das regras vigentes.
import {readFile,readdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),dist=path.join(root,'dist','hosting');
const fixed=['index.html','app.js','money.js','nocturne-action-glyphs.js','nocturne-dialog.js','nocturne-motion.css','nocturne-motion.js','update-notice.js','manifest.webmanifest','icon-192.png','icon-512.png','sw.js','firebase-config.production.js','version.json'];
const actual=await readdir(dist,{withFileTypes:true});
if(actual.some(e=>!e.isFile()))throw Error('Diretório inesperado na distribuição.');
const files=actual.map(e=>e.name);
if(fixed.some(f=>!files.includes(f))||files.some(f=>!fixed.includes(f)&&!/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.v-[0-9a-f]{16}\.(?:js|css)$/.test(f)))throw Error('Lista de arquivos distribuídos incompleta ou com arquivos inesperados.');
const manifest=JSON.parse(await readFile(path.join(root,'artifacts','hosting-build-manifest.local.json'),'utf8'));
const sources=[...fixed.filter(name=>!['firebase-config.production.js','version.json'].includes(name)),'firebase-config.local.js'];
if(Object.keys(manifest.source??{}).sort().join('|')!==sources.sort().join('|')||Object.keys(manifest.output??{}).sort().join('|')!==[...files].sort().join('|'))throw Error('Manifesto de preparação incompleto.');
const hash=async file=>createHash('sha256').update(await readFile(file)).digest('hex');
for(const name of sources)if(await hash(path.join(root,'public',name))!==manifest.source[name])throw Error('Código-fonte alterado após preparação; gere a distribuição novamente: '+name);
for(const name of files)if(await hash(path.join(dist,name))!==manifest.output[name])throw Error('Distribuição alterada após preparação: '+name);
for(const name of files.filter(name=>!fixed.includes(name))){const fingerprint=name.match(/\.v-([0-9a-f]{16})\./)[1];if(!(await hash(path.join(dist,name))).startsWith(fingerprint))throw Error('Hash do recurso divergente: '+name);}
const hosting=JSON.parse(await readFile(path.join(root,'firebase.json'),'utf8'));
if(Array.isArray(hosting.hosting)||hosting.hosting?.site!=='nocturnelabs'||hosting.hosting?.target||hosting.hosting?.public!=='dist/hosting')throw Error('firebase.json não aponta exclusivamente para o site e a distribuição esperados.');
const cacheHeader=source=>hosting.hosting.headers?.filter(h=>h.source===source).flatMap(h=>h.headers??[]).find(h=>h.key.toLowerCase()==='cache-control')?.value;
if(cacheHeader('**')!=='no-cache, max-age=0, must-revalidate'||cacheHeader('**/*.v-*.@(js|css)')!=='public, max-age=31536000, immutable'||['/','/index.html','/sw.js','/version.json'].some(source=>cacheHeader(source)!=='no-store, max-age=0'))throw Error('Cabeçalhos de cache esperados não estão configurados; deploy bloqueado.');
const sites=spawnSync(process.env.ComSpec??'cmd.exe',['/d','/s','/c','firebase.cmd hosting:sites:list --project nocturnecouple-a2e08 --json'],{cwd:root,encoding:'utf8',windowsHide:true});
if(sites.error||sites.status!==0)throw Error('Não foi possível confirmar o site no projeto; Hosting bloqueado.');
let listing;try{listing=JSON.parse(sites.stdout)}catch{throw Error('A lista de sites não retornou JSON válido; Hosting bloqueado.');}
if(listing.status!=='success'||!listing.result?.sites?.some(s=>s.name==='projects/nocturnecouple-a2e08/sites/nocturnelabs'&&s.defaultUrl==='https://nocturnelabs.web.app'))throw Error('Site de destino não confirmado no projeto; Hosting bloqueado.');
console.log('Destino de Hosting confirmado: nocturnelabs.');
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
const version=JSON.parse(await readFile(path.join(dist,'version.json'),'utf8')).version;
const worker=await readFile(path.join(dist,'sw.js'),'utf8');
if(!/^[0-9a-f]{16}$/.test(version)||version!==manifest.version||!html.includes(`name="nocturne-build" content="${version}"`)||!worker.includes(`const VERSION = '${version}'`))throw Error('Versão da distribuição inconsistente.');
for(const name of ['app','nocturne-motion','update-notice'])if(!new RegExp(`(?:src|href)="/${name}\\.v-[0-9a-f]{16}\\.(?:js|css)"`).test(html))throw Error('HTML não usa recurso versionado: '+name);
console.log('Hosting: arquivos, imports, sintaxe e configuração pública aprovados.');
const rules=spawnSync(process.execPath,[path.join(root,'scripts','verify-rules-candidate.mjs')],{cwd:root,stdio:'inherit'});
if(rules.error||rules.status!==0)throw Error('Candidata de regras não validada; Hosting bloqueado.');
const published=spawnSync(process.execPath,[path.join(root,'scripts','verify-published-rules.mjs')],{cwd:root,stdio:'inherit'});
if(published.error||published.status!==0)throw Error('Não foi possível confirmar as regras vigentes; Hosting bloqueado.');
console.log('Pré-deploy aprovado.');
