import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
if(process.env.GCLOUD_PROJECT!=='demo-nocturnecouple'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099')throw Error('Somente emuladores locais.');
const base='http://127.0.0.1:8080/v1/projects/demo-nocturnecouple/databases/(default)/documents',prefix='projects/demo-nocturnecouple/databases/(default)/documents/',auth='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key';
async function login(email,password){const r=await fetch(auth,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});assert.equal(r.status,200);return r.json()}
const a=await login('pessoa1@nocturne.invalid','Nocturne-Pessoa1-2026!'),b=await login('pessoa2@nocturne.invalid','Nocturne-Pessoa2-2026!'),visitor=await login('visitante@nocturne.invalid','Nocturne-Visitante-2026!');
const str=x=>({stringValue:x}),num=x=>({integerValue:String(x)}), token=a.idToken;
async function commit(writes,t=token){return fetch(base+':commit',{method:'POST',headers:{authorization:'Bearer '+t,'content-type':'application/json'},body:JSON.stringify({writes})})}
async function get(path,t=token){return fetch(base+'/'+path,{headers:{authorization:'Bearer '+t}})}
const ids=Array.from({length:8},()=>`history-test-${randomUUID()}`),entries=ids.map(()=>randomUUID());
for(const id of ids){const r=await commit([{update:{name:prefix+'payments/'+id,fields:{date:str('2042-01-01'),name:str('Conta fictícia'),amount:num(4000),payer:str('ivan'),ivanShare:num(0),rev:num(1),createdBy:str(a.localId),updatedBy:str(a.localId)}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'},{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}]);assert.equal(r.status,200)}
const docs=[];for(const id of ids)docs.push(await(await get('payments/'+id)).json());
function record(i,overrides={}){return {update:{name:prefix+'deletionHistory/'+entries[i],fields:{paymentId:str(ids[i]),payment:{mapValue:{fields:docs[i].fields}},deletedBy:str(a.localId),deletedByEmail:str('pessoa1@nocturne.invalid'),...overrides}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'deletedAt',setToServerValue:'REQUEST_TIME'}]}}
assert.equal((await commit([record(0)])).status,403,'não registra exclusão sem apagar');
assert.equal((await commit([record(0,{payment:{mapValue:{fields:{amount:num(1)}}}}),{delete:prefix+'payments/'+ids[0]}])).status,403,'impede valores falsos no histórico');
assert.equal((await get('payments/'+ids[0])).status,200,'operação inválida não apaga pagamento');
assert.equal((await commit([record(0,{deletedByEmail:str('falso@nocturne.invalid')}),{delete:prefix+'payments/'+ids[0]}])).status,403,'impede autor falso');
assert.equal((await commit([record(0),{delete:prefix+'payments/'+ids[0]}],visitor.idToken)).status,403,'visitante não apaga');
let writes=[];for(let i=0;i<ids.length;i++)writes.push(record(i),{delete:prefix+'payments/'+ids[i]});const bulk=await commit(writes);if(bulk.status!==200)console.error(await bulk.text());assert.equal(bulk.status,200,'exclusão em lote e histórico atômicos');
for(let i=0;i<ids.length;i++){assert.equal((await get('payments/'+ids[i])).status,404);const h=await get('deletionHistory/'+entries[i],b.idToken);assert.equal(h.status,200);const data=await h.json();assert.equal(data.fields.payment.mapValue.fields.ivanShare.integerValue,'0');assert.equal(data.fields.deletedByEmail.stringValue,'pessoa1@nocturne.invalid');assert.equal((await get('deletionHistory/'+entries[i],visitor.idToken)).status,403)}
assert.equal((await commit([{delete:prefix+'deletionHistory/'+entries[0]}])).status,403,'histórico imutável');
console.log('Histórico: lote de 8, divisões preservadas, sincronização entre usuários, autor comprovado, imutabilidade e bloqueio de visitante aprovados.');

// Limpa somente os documentos sintéticos desta execução, usando o modo administrativo do emulador local.
for(const id of entries)await fetch(base+'/deletionHistory/'+id,{method:'DELETE',headers:{authorization:'Bearer owner'}});
