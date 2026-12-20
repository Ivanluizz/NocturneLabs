// Duas distribuições isoladas, uma sessão real do Auth Emulator e um único perfil de navegador.
import {mkdtemp,mkdir,copyFile,writeFile,readFile,cp} from 'node:fs/promises';
import {spawn,spawnSync} from 'node:child_process';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const auth='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key';
const check=await fetch(auth,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:'pessoa1@nocturne.invalid',password:'Nocturne-Pessoa1-2026!',returnSecureToken:true})}).catch(()=>null);
if(!check?.ok)throw Error('Inicie os emuladores e prepare as contas fictícias antes deste teste.');
const temp=await mkdtemp(path.join(os.tmpdir(),'nocturne-versions-')), fixture=path.join(temp,'fixture'), publicDir=path.join(fixture,'public');
await mkdir(publicDir,{recursive:true});await mkdir(path.join(fixture,'scripts'),{recursive:true});
const sources=['index.html','app.js','money.js','nocturne-action-glyphs.js','nocturne-dialog.js','nocturne-motion.css','nocturne-motion.js','update-notice.js','manifest.webmanifest','icon-192.png','icon-512.png','sw.js'];
for(const name of sources)await copyFile(path.join(root,'public',name),path.join(publicDir,name));
await copyFile(path.join(root,'scripts','prepare-hosting.mjs'),path.join(fixture,'scripts','prepare-hosting.mjs'));
await writeFile(path.join(fixture,'package.json'),'{"type":"module"}\n');
await writeFile(path.join(publicDir,'firebase-config.local.js'),"export const config={apiKey:'dummy',authDomain:'nocturnecouple-a2e08.firebaseapp.com',projectId:'nocturnecouple-a2e08',appId:'dummy'};\n");
function build(){const p=spawnSync(process.execPath,[path.join(fixture,'scripts','prepare-hosting.mjs')],{cwd:fixture,encoding:'utf8'});if(p.status!==0)throw Error('Falha ao gerar fixture de teste: '+p.stderr);}
build();const v1=path.join(temp,'v1');await cp(path.join(fixture,'dist','hosting'),v1,{recursive:true});
await writeFile(path.join(publicDir,'nocturne-motion.css'),(await readFile(path.join(publicDir,'nocturne-motion.css'),'utf8'))+'\n/* alteração sintética de versão */\n');
build();const v2=path.join(temp,'v2');await cp(path.join(fixture,'dist','hosting'),v2,{recursive:true});
const one=JSON.parse(await readFile(path.join(v1,'version.json'),'utf8')).version,two=JSON.parse(await readFile(path.join(v2,'version.json'),'utf8')).version;
if(one===two)throw Error('A alteração sintética não modificou a versão.');
let active='legacy';const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=createServer(async(req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).slice(1)||'index.html';if(name.includes('/')||name.includes('..'))throw Error('inválido');if(active==='legacy'&&name==='legacy.html'){res.writeHead(200,{'content-type':'text/html','cache-control':'no-store'});res.end('<!doctype html><title>fixture legado</title>');return}if(active==='legacy'&&name==='sw.js'){res.writeHead(200,{'content-type':'text/javascript','cache-control':'no-store'});res.end("self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(fetch(e.request))})");return}const file=path.join(active==='v2'?v2:v1,name),bytes=await readFile(file);res.writeHead(200,{'content-type':mime[path.extname(name)]??'application/octet-stream','cache-control':/\.v-[0-9a-f]{16}\.(js|css)$/.test(name)?'public,max-age=31536000,immutable':'no-store'});res.end(bytes)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port,profile=path.join(temp,'profile');
const edge=path.join(process.env['PROGRAMFILES(X86)']??'C:\\Program Files (x86)','Microsoft','Edge','Application','msedge.exe');
const child=spawn(edge,['--headless','--disable-gpu','--no-first-run','--disable-extensions',`--user-data-dir=${profile}`,'--remote-debugging-port=0','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let debugPort;for(let i=0;i<100;i++){try{debugPort=Number((await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);if(debugPort)break}catch{}await sleep(100)}if(!debugPort)throw Error('Navegador indisponível.');
 const pages=await(await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let nextId=0,pending=new Map(),errors=[],blocked=[];const call=(method,params={})=>new Promise(resolve=>{const id=++nextId;pending.set(id,resolve);ws.send(JSON.stringify({id,method,params}))});
 const wrapper=(kind)=>{const url=`https://www.gstatic.com/firebasejs/13.4.0/firebase-${kind}.js?test-real=1`;return kind==='auth'?`import * as actual from '${url}'; export * from '${url}'; export function getAuth(app){const a=actual.getAuth(app);actual.connectAuthEmulator(a,'http://127.0.0.1:9099',{disableWarnings:true});return a}`:`import * as actual from '${url}'; export * from '${url}'; export function getFirestore(app){const d=actual.getFirestore(app);actual.connectFirestoreEmulator(d,'127.0.0.1',8080);return d}`};
 ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errors.push('Exceção JavaScript');if(m.method==='Fetch.requestPaused'){const u=new URL(m.params.request.url),rid=m.params.requestId;if(u.hostname==='127.0.0.1'&&[port,9099,8080].includes(Number(u.port))){if(u.port===String(port)&&/^\/firebase-config\.production(?:\.v-[0-9a-f]{16})?\.js$/.test(u.pathname)){const data="export const config={apiKey:'demo-api-key',authDomain:'demo-nocturnecouple.firebaseapp.com',projectId:'demo-nocturnecouple',appId:'1:000000000000:web:demo-nocturnecouple'};";call('Fetch.fulfillRequest',{requestId:rid,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Cache-Control',value:'no-store'}],body:Buffer.from(data).toString('base64')});return}call('Fetch.continueRequest',{requestId:rid});return}if(u.hostname==='www.gstatic.com'){const kind=u.pathname.match(/\/firebase-(auth|firestore)\.js$/)?.[1];if(kind&&!u.search){call('Fetch.fulfillRequest',{requestId:rid,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(wrapper(kind)).toString('base64')});return}call('Fetch.continueRequest',{requestId:rid});return}blocked.push(u.hostname);call('Fetch.failRequest',{requestId:rid,errorReason:'BlockedByClient'})}};
 await call('Runtime.enable');await call('Page.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});
 async function evaluate(expression){const r=await call('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.result?.exceptionDetails)throw Error('JavaScript de teste falhou: '+r.result.exceptionDetails.text);return r.result?.result?.value;}
 async function waitFor(expression){for(let i=0;i<180;i++){try{if(await evaluate(expression))return}catch{}await sleep(100)}throw Error('Estado esperado não apareceu: '+expression);}
 await call('Page.navigate',{url:`http://127.0.0.1:${port}/legacy.html`});await waitFor("document.title==='fixture legado'");
 await evaluate("(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;await caches.open('nocturnecouple-legacy-fixture');await caches.open('unrelated-fixture');return true})()");await waitFor('!!navigator.serviceWorker.controller');
 active='v1';await call('Page.navigate',{url:`http://127.0.0.1:${port}/`});await waitFor(`document.querySelector('meta[name="nocturne-build"]')?.content==='${one}'`);
 await waitFor("document.querySelector('#loginPanel')&&!document.querySelector('#loginPanel').hidden");
 await evaluate("document.querySelector('#email').value='pessoa1@nocturne.invalid';document.querySelector('#password').value='Nocturne-Pessoa1-2026!';document.querySelector('#loginForm').requestSubmit()");
 await waitFor("document.querySelector('#app')&&!document.querySelector('#app').hidden&&!document.querySelector('#add').disabled");
 await waitFor("caches.keys().then(k=>!k.includes('nocturnecouple-legacy-fixture')&&k.includes('unrelated-fixture'))");
 await evaluate("window.__updateMarker='unchanged';document.querySelector('#name').value='rascunho sintético';true");active='v2';
 await evaluate("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)");await evaluate("window.dispatchEvent(new Event('focus'));true");
 await waitFor("!!document.querySelector('.update-notice button')");
 const before=await evaluate("({marker:window.__updateMarker,draft:document.querySelector('#name').value,version:document.querySelector('meta[name=nocturne-build]').content,logged:!document.querySelector('#app').hidden})");
 if(before.marker!=='unchanged'||before.draft!=='rascunho sintético'||before.version!==one||!before.logged)throw Error('Atualização automática alterou formulário ou sessão.');
 await evaluate("document.querySelector('.update-notice button').click();true");await waitFor(`document.querySelector('meta[name="nocturne-build"]')?.content==='${two}'`);
 await waitFor("document.querySelector('#app')&&!document.querySelector('#app').hidden&&!document.querySelector('#add').disabled");
 if(errors.length||blocked.length)throw Error('Exceção ou conexão externa não permitida: '+JSON.stringify({errors,blocked}));
 console.log('Duas versões: sessão fictícia persistida, rascunho preservado até atualização voluntária e nova versão carregada.');
 console.log('Service Worker legado atualizado; cache pertencente ao app removido e cache não relacionado preservado.');
 ws.close();
}finally{ws?.close();child.kill();await new Promise(r=>server.close(r));}
