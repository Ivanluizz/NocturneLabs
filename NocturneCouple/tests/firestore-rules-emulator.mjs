import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';

if(process.env.GCLOUD_PROJECT!=='demo-nocturnecouple'||process.env.FIREBASE_AUTH_EMULATOR_HOST!=='127.0.0.1:9099'||process.env.FIRESTORE_EMULATOR_HOST!=='127.0.0.1:8080')throw Error('Teste permitido somente no projeto demo e emuladores locais.');
const root='http://127.0.0.1:8080/v1/projects/demo-nocturnecouple/databases/(default)/documents', auth='http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key';
async function login(email,password){const r=await fetch(auth,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password,returnSecureToken:true})});assert.equal(r.status,200);return r.json()}
const first=await login('pessoa1@nocturne.invalid','Nocturne-Pessoa1-2026!'),second=await login('pessoa2@nocturne.invalid','Nocturne-Pessoa2-2026!'),visitor=await login('visitante@nocturne.invalid','Nocturne-Visitante-2026!');
const integer=x=>({integerValue:String(x)}), string=x=>({stringValue:x});
const ids=[`rules-old-${randomUUID()}`,`rules-new-${randomUUID()}`,`rules-half-${randomUUID()}`,`rules-max-${randomUUID()}`],names=ids.map(id=>`projects/demo-nocturnecouple/databases/(default)/documents/payments/${id}`);
async function commit(token,writes){return fetch(root+':commit',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({writes})})}
function create(name,user,extra={}){return {update:{name,fields:{date:string('2041-03-01'),name:string('Teste sintético regras'),amount:integer(10000),payer:string('ivan'),rev:integer(1),createdBy:string(user.localId),updatedBy:string(user.localId),...extra}},currentDocument:{exists:false},updateTransforms:[{fieldPath:'createdAt',setToServerValue:'REQUEST_TIME'},{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}}
function update(name,user,fields,rev=2){return {update:{name,fields:{...fields,rev:integer(rev),updatedBy:string(user.localId)}},updateMask:{fieldPaths:[...Object.keys(fields),'rev','updatedBy']},updateTransforms:[{fieldPath:'updatedAt',setToServerValue:'REQUEST_TIME'}]}}
async function get(id,token){return fetch(root+'/payments/'+id,{headers:token?{authorization:'Bearer '+token}:{}})}
try{
 assert.equal((await commit(first.idToken,[create(names[0],first)])).status,200,'cliente antigo cria sem ivanShare');
 assert.equal((await get(ids[0],second.idToken)).status,200,'segundo usuário lê registro antigo');
 assert.equal((await commit(second.idToken,[update(names[0],second,{name:string('Edição antiga')})])).status,200,'cliente antigo edita');
 assert.equal((await commit(first.idToken,[update(names[0],first,{ivanShare:integer(3000)},3)])).status,200,'cliente novo edita registro antigo');
 assert.equal((await commit(first.idToken,[create(names[2],first,{ivanShare:integer(5000)})])).status,200,'divisão padrão explícita');
 assert.equal((await commit(first.idToken,[update(names[2],first,{ivanShare:integer(10000)})])).status,200,'parte igual ao total é válida');
 assert.equal((await commit(first.idToken,[create(names[3],first,{amount:integer(100000000000),ivanShare:integer(100000000000)})])).status,200,'limite máximo em centavos é válido');
 assert.equal((await commit(first.idToken,[create(names[3]+'-overflow',first,{amount:integer(100000000001),ivanShare:integer(0)})])).status,403,'total acima do limite é negado');
 assert.equal((await commit(first.idToken,[create(names[1],first,{ivanShare:integer(0)})])).status,200,'parte zero é válida');
 assert.equal((await commit(second.idToken,[update(names[1],second,{ivanShare:integer(7000)})])).status,200,'edição personalizada por segundo usuário');
 const after=await(await get(ids[1],first.idToken)).json();assert.equal(after.fields.ivanShare.integerValue,'7000');
 for(const [label,value] of [['negativo',integer(-1)],['maior que total',integer(10001)],['decimal',{doubleValue:0.5}],['texto',string('5000')],['nulo',{nullValue:null}]]){
  const r=await commit(first.idToken,[create(names[1]+'-'+label.replaceAll(' ','-'),first,{ivanShare:value})]);assert.equal(r.status,403,label+' deveria ser negado');
 }
 assert.equal((await get(ids[0],visitor.idToken)).status,403,'visitante não lê');
 assert.ok([401,403].includes((await get(ids[0])).status),'anônimo não lê');
 assert.equal((await commit(visitor.idToken,[create(names[1]+'-visitor',visitor,{ivanShare:integer(5000)})])).status,403,'visitante não cria');
 assert.equal((await commit(visitor.idToken,[update(names[1],visitor,{ivanShare:integer(5000)},3)])).status,403,'visitante não altera');
 assert.equal((await commit(second.idToken,[update(names[1],second,{createdBy:string(second.localId)},3)])).status,403,'autor original não pode ser substituído');
 assert.equal((await fetch(root+'/payments/'+ids[1],{method:'DELETE',headers:{authorization:'Bearer '+visitor.idToken}})).status,403,'visitante não exclui');
 for(const id of ids)assert.equal((await fetch(root+'/payments/'+id,{method:'DELETE',headers:{authorization:'Bearer '+first.idToken}})).status,200,'membro exclui');
 console.log('Regras: registro e edição legados; divisão 0 e 70/30; sincronização; validações de limites e tipos; acesso negado; exclusão: aprovados.');
}finally{for(const id of ids)await fetch(root+'/payments/'+id,{method:'DELETE',headers:{authorization:'Bearer '+first.idToken}}).catch(()=>{});}
