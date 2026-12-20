// Prepara somente arquivos explicitamente permitidos; não executa deploy.
import {copyFile,mkdir,readFile,readdir,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pub=path.join(root,'public'),out=path.join(root,'dist','hosting');
const files=['index.html','app.js','money.js','nocturne-action-glyphs.js','nocturne-dialog.js','nocturne-motion.css','nocturne-motion.js','update-notice.js','manifest.webmanifest','icon-192.png','icon-512.png','sw.js'];
const {config}=await import(pathToFileURL(path.join(pub,'firebase-config.local.js')).href);
if(config?.projectId!=='nocturnecouple-a2e08'||config.authDomain!==`${config.projectId}.firebaseapp.com`||!config.apiKey||!config.appId)throw Error('Configuração web de produção inválida.');
const allowedKeys=['apiKey','authDomain','projectId','storageBucket','messagingSenderId','appId','measurementId'];
const safe=Object.fromEntries(allowedKeys.filter(k=>typeof config[k]==='string'&&config[k]).map(k=>[k,config[k]]));
await mkdir(out,{recursive:true});
const expected=new Set([...files,'firebase-config.production.js','version.json']);
const manifestPath=path.join(root,'artifacts','hosting-build-manifest.local.json');
let previous=null;try{previous=JSON.parse(await readFile(manifestPath,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
const hash=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
for(const entry of await readdir(out,{withFileTypes:true})){
 if(!entry.isFile())throw Error('Item inesperado em dist/hosting.');
 if(!expected.has(entry.name)){
  if(!/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.v-[0-9a-f]{16}\.(?:js|css)$/.test(entry.name)||!previous?.output?.[entry.name]||await hash(path.join(out,entry.name))!==previous.output[entry.name])throw Error('Arquivo inesperado em dist/hosting: '+entry.name);
  expected.add(entry.name);
 }
}
for(const name of files)await copyFile(path.join(pub,name),path.join(out,name));
const appPath=path.join(out,'app.js');
let app=(await readFile(appPath,'utf8')).replaceAll('\r\n','\n');
const host="const isLocalEmulatorHost=['localhost','127.0.0.1'].includes(location.hostname);";
const configImport="const {config,allowed={},names={ivan:'Ivan',julia:'Júlia'}}=isLocalEmulatorHost?await import('./firebase-config.emulator.js'):await import('./firebase-config.production.js');";
if(!app.includes(host)||!app.includes(configImport))throw Error('Entrada da aplicação mudou; preparação precisa ser revisada.');
app=app.replace(host,'const isLocalEmulatorHost=false;').replace(configImport,"const {config}=await import('./firebase-config.production.js'); const allowed={}; const names={ivan:'Ivan',julia:'Júlia'};");
for(const [before,after] of [
 ["const emulatorProjectId='demo-nocturnecouple';\n",''],
 ["if(isLocalEmulatorHost&&config.projectId!==emulatorProjectId)throw new Error('A configuração local deve usar somente o projeto fictício demo-nocturnecouple.');\n",''],
 ["if(isLocalEmulatorHost){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080);}\n",''],
 [", connectAuthEmulator",''],
 [", connectFirestoreEmulator",'']
]) {if(!app.includes(before))throw Error('Trecho exclusivo do emulador não reconhecido; revisão necessária.');app=app.replace(before,after);}
const prefStart=app.indexOf('// Preferência privada e opcional'),prefEnd=app.indexOf('const payments=',prefStart);
if(prefStart<0||prefEnd<0)throw Error('Preferência local não reconhecida.');
app=app.slice(0,prefStart)+"let authorizationFailure='';\n"+app.slice(prefEnd);
const nullStart=app.indexOf('if(!current){if(isLocalEmulatorHost&&localAutoLogin'),localCheck=app.indexOf('if(isLocalEmulatorHost&&!Object.hasOwn(allowed,current.uid))',nullStart),prodCheck=app.indexOf('if(!isLocalEmulatorHost){try{await getDocsFromServer(',localCheck);
if(nullStart<0||localCheck<0||prodCheck<0)throw Error('Fluxo local de autenticação não reconhecido.');
app=app.slice(0,nullStart)+"if(!current){$('loginPanel').hidden=false;$('loginMessage').textContent=denied?'Esta conta não está autorizada.':authorizationFailure;authorizationFailure='';return;}"+app.slice(prodCheck);
await writeFile(path.join(out,'firebase-config.production.js'),'export const config = '+JSON.stringify(safe,null,2)+';\n','utf8');
async function fingerprint(name,content){
 const hex=createHash('sha256').update(content).digest('hex').slice(0,16), ext=path.extname(name),stem=name.slice(0,-ext.length),versioned=`${stem}.v-${hex}${ext}`;
 await writeFile(path.join(out,versioned),content);expected.add(versioned);return versioned;
}
const leaf=['money.js','nocturne-action-glyphs.js','nocturne-dialog.js','nocturne-motion.css','nocturne-motion.js','update-notice.js','firebase-config.production.js'];
const mapped={};for(const name of leaf)mapped[name]=await fingerprint(name,await readFile(path.join(out,name)));
for(const name of ['money.js','nocturne-action-glyphs.js','nocturne-dialog.js','firebase-config.production.js']){
 const before=`'./${name}'`;if(!app.includes(before))throw Error('Importação esperada não encontrada: '+name);app=app.replaceAll(before,`'./${mapped[name]}'`);
}
await writeFile(appPath,app,'utf8');const appVersion=await fingerprint('app.js',Buffer.from(app));
let html=await readFile(path.join(out,'index.html'),'utf8');
for(const [before,after] of [['src="/app.js"',`src="/${appVersion}"`],['href="/nocturne-motion.css"',`href="/${mapped['nocturne-motion.css']}"`],['src="/nocturne-motion.js"',`src="/${mapped['nocturne-motion.js']}"`],['src="/update-notice.js"',`src="/${mapped['update-notice.js']}"`]]){if(!html.includes(before))throw Error('Recurso esperado não encontrado no HTML.');html=html.replace(before,after);}
const sw=await readFile(path.join(out,'sw.js'),'utf8');if(!sw.includes('__NOCTURNE_BUILD_VERSION__'))throw Error('Marcador do Service Worker ausente.');
const build=createHash('sha256').update(JSON.stringify({appVersion,mapped,html,sw})).digest('hex').slice(0,16);
html=html.replace('</head>',`<meta name="nocturne-build" content="${build}"></head>`);
await writeFile(path.join(out,'index.html'),html,'utf8');await writeFile(path.join(out,'sw.js'),sw.replace('__NOCTURNE_BUILD_VERSION__',build),'utf8');
await writeFile(path.join(out,'version.json'),JSON.stringify({version:build})+'\n','utf8');
const sourceHashes={};for(const name of files)sourceHashes[name]=await hash(path.join(pub,name));
sourceHashes['firebase-config.local.js']=await hash(path.join(pub,'firebase-config.local.js'));
const outputHashes={};for(const name of expected)outputHashes[name]=await hash(path.join(out,name));
await mkdir(path.join(root,'artifacts'),{recursive:true});
await writeFile(manifestPath,JSON.stringify({version:build,source:sourceHashes,output:outputHashes},null,2)+'\n',{mode:0o600});
console.log('Distribuição preparada em dist/hosting; nenhum arquivo particular foi copiado.');
