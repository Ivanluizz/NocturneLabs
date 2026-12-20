// Inicializa a distribuição real em loopback. Todas as requisições externas são bloqueadas ou simuladas.
import {createServer} from 'node:http';
import {readFile,mkdtemp} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import os from 'node:os';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','dist','hosting');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=createServer(async(req,res)=>{try{let name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\//,'')||'index.html';if(name.includes('/')||name.includes('..'))throw Error('caminho inválido');let data=await readFile(path.join(root,name));res.writeHead(200,{'content-type':types[path.extname(name)]??'application/octet-stream','cache-control':'no-store'});res.end(data)}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
const profile=await mkdtemp(path.join(os.tmpdir(),'nocturne-candidate-'));
const edge=path.join(process.env['PROGRAMFILES(X86)']??'C:\\Program Files (x86)','Microsoft','Edge','Application','msedge.exe');
const child=spawn(edge,['--headless','--disable-gpu','--disable-extensions','--no-first-run',`--user-data-dir=${profile}`,'--remote-debugging-port=0','about:blank'],{stdio:'ignore',windowsHide:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let ws;
try{
 let devPort;for(let i=0;i<100;i++){try{devPort=Number((await readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);if(devPort)break}catch{}await sleep(100)}if(!devPort)throw Error('Navegador de validação indisponível.');
 const pages=await(await fetch(`http://127.0.0.1:${devPort}/json/list`)).json();ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject});
 let id=0,errors=[],blocked=[],pending=new Map();const call=(method,params={})=>new Promise(resolve=>{let n=++id;pending.set(n,resolve);ws.send(JSON.stringify({id:n,method,params}))});
 const stubs={
  'firebase-app.js':"export function initializeApp(c){window.__candidateProject=c.projectId;return {}}",
  'firebase-auth.js':"export const browserLocalPersistence={};const auth={currentUser:null};export function getAuth(){return auth};export function onAuthStateChanged(a,cb){window.__setCandidateUser=u=>{auth.currentUser=u;window.__candidateUser=u;cb(u)};queueMicrotask(()=>window.__setCandidateUser(null))};export async function signInWithEmailAndPassword(a,email){window.__setCandidateUser({uid:'fake-authorized',email})};export async function signOut(){window.__signOutCount=(window.__signOutCount||0)+1;window.__setCandidateUser(null)};export async function setPersistence(){};export function connectAuthEmulator(){throw Error('Emulador em candidato de produção')}",
  'firebase-firestore.js':"export function getFirestore(){return {}};export function collection(){return {}};export function doc(){};export function onSnapshot(a,b,cb){queueMicrotask(()=>cb({docs:[],metadata:{fromCache:false,hasPendingWrites:false}}));return ()=>{}};export function runTransaction(){};export function serverTimestamp(){};export function connectFirestoreEmulator(){throw Error('Emulador em candidato de produção')};export async function getDocsFromServer(){if(window.__forceOffline)throw {code:'unavailable'};if(window.__candidateUser?.uid==='fake-visitor')throw {code:'permission-denied'};return {}};export function query(){return {}};export function limit(){return {}}"
 };
 ws.onmessage=event=>{const m=JSON.parse(event.data);if(m.id&&pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);return}if(m.method==='Runtime.exceptionThrown')errors.push('Exceção JavaScript');if(m.method==='Fetch.requestPaused'){const u=m.params.request.url,rid=m.params.requestId;if(u.startsWith(`http://127.0.0.1:${port}/`)){call('Fetch.continueRequest',{requestId:rid});return}const key=Object.keys(stubs).find(k=>u===`https://www.gstatic.com/firebasejs/13.4.0/${k}`);if(key){call('Fetch.fulfillRequest',{requestId:rid,responseCode:200,responseHeaders:[{name:'Content-Type',value:'text/javascript'},{name:'Access-Control-Allow-Origin',value:'*'}],body:Buffer.from(stubs[key]).toString('base64')});return}blocked.push(new URL(u).hostname);call('Fetch.failRequest',{requestId:rid,errorReason:'BlockedByClient'})}};
 await call('Runtime.enable');await call('Page.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*'}]});await call('Page.navigate',{url:`http://127.0.0.1:${port}/`});
 let state;for(let i=0;i<150;i++){const result=await call('Runtime.evaluate',{expression:"({project:window.__candidateProject,login:!!document.querySelector('#loginPanel')&&!document.querySelector('#loginPanel').hidden,loading:document.querySelector('#loading')?.hidden})",returnByValue:true});state=result.result?.result?.value;if(state?.login&&state?.loading)break;await sleep(100)}
 if(state?.project!=='nocturnecouple-a2e08'||!state?.login||!state?.loading||errors.length||blocked.length)throw Error('Inicialização isolada reprovada: '+JSON.stringify({state,errors,blocked}));
 async function evaluate(expression){const result=await call('Runtime.evaluate',{expression,returnByValue:true});if(result.result?.exceptionDetails)throw Error('Exceção na verificação da interface.');return result.result?.result?.value;}
 async function waitFor(expression){for(let i=0;i<100;i++){if(await evaluate(expression))return;await sleep(100)}throw Error('Estado esperado não apareceu na candidata.');}
 await evaluate("document.querySelector('#email').value='teste@nocturne.invalid';document.querySelector('#password').value='ficticio';document.querySelector('#loginForm').requestSubmit()");
 await waitFor("!document.querySelector('#app').hidden&&!document.querySelector('#add').disabled");
 if(await evaluate("!!document.querySelector('input[name=payer]:checked')"))throw Error('O pagante deve ser escolhido explicitamente em uma nova sessão.');
 await evaluate("window.__forceOffline=true;window.__setCandidateUser({uid:'fake-authorized',email:'teste@nocturne.invalid'})");
 await waitFor("!document.querySelector('#loading').hidden&&!!document.querySelector('#loading button')");
 if(await evaluate("(window.__signOutCount||0)!==0||window.__candidateUser?.uid!=='fake-authorized'"))throw Error('Uma falha temporária apagou a sessão.');
 await evaluate("window.__forceOffline=false;document.querySelector('#loading button').click()");
 await waitFor("!document.querySelector('#app').hidden&&!document.querySelector('#add').disabled");
 await evaluate("document.querySelector('#logout').click()");await waitFor("!document.querySelector('#loginPanel').hidden");
 await evaluate("window.__setCandidateUser({uid:'fake-visitor',email:'visitante@nocturne.invalid'})");await waitFor("!document.querySelector('#loginPanel').hidden&&document.querySelector('#loginMessage').textContent.includes('não está autorizada')");
 if(errors.length||blocked.length)throw Error('Erro ou tentativa de rede externa detectada.');
 console.log('Candidata: login, logout e bloqueio de visitante simulados; tela inicial sem erros e rede externa bloqueada.');
}finally{ws?.close();child.kill();await new Promise(r=>server.close(r));}
