import { createActionGlyph } from './nocturne-action-glyphs.js';
import { formatCents, parseMoney, applyMoneyMask } from './money.js';
import { confirmDialog } from './nocturne-dialog.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, setPersistence, browserLocalPersistence, connectAuthEmulator } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, collection, doc, onSnapshot, runTransaction, serverTimestamp, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';
const isLocalEmulatorHost=['localhost','127.0.0.1'].includes(location.hostname);
const emulatorProjectId='demo-nocturnecouple';
const {config,allowed,names}=isLocalEmulatorHost?await import('./firebase-config.emulator.js'):await import('./firebase-config.local.js');
if(isLocalEmulatorHost&&config.projectId!==emulatorProjectId)throw new Error('A configuração local deve usar somente o projeto fictício demo-nocturnecouple.');
const $=id=>document.getElementById(id);
const fmt=new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}),br=n=>fmt.format(n/100);
const app=initializeApp(config), auth=getAuth(app), db=getFirestore(app);
if(isLocalEmulatorHost){connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});connectFirestoreEmulator(db,'127.0.0.1',8080);}
// Preferência privada e opcional, lida exclusivamente no Hosting do emulador.
const localAutoLogin=isLocalEmulatorHost&&await fetch('/nocturne-dev.local.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(value=>value?.autoLogin===true).catch(()=>false);
let localAutoLoginAttempted=false;
const payments=collection(db,'payments');
const colorPreference=window.matchMedia('(prefers-color-scheme: dark)');
let user=null, stop=null, generation=0, ready=false, busy=false, rows=[], edit=null, lastPayer='ivan', theme=colorPreference.matches?'dark':'light', month=today().slice(0,7), denied=false, streamError=false;
function today(){let d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s.slice(0,4)!=='0000'&&!isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const validMonth=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s)&&s.slice(0,4)!=='0000';
function cents(value){return parseMoney(value)}
function shareIvan(r){return Object.hasOwn(r,'ivanShare')?r.ivanShare:Math.ceil(r.amount/2)}
function shareCents(value){return parseMoney(value,true)}
function setShares(total){if(Number.isSafeInteger(total)&&total>0){const a=Math.ceil(total/2);$('shareIvan').value=formatCents(a);$('shareJulia').value=formatCents(total-a)}else{$('shareIvan').value=formatCents(0);$('shareJulia').value=formatCents(0)}}
function validRow(r){return r&&typeof r.id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(r.id)&&validDate(r.date)&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=150&&Object.hasOwn(names,r.payer)&&Number.isSafeInteger(r.amount)&&r.amount>0&&r.amount<=100000000000&&(!Object.hasOwn(r,'ivanShare')||(Number.isSafeInteger(r.ivanShare)&&r.ivanShare>=0&&r.ivanShare<=r.amount));}
function validateBackup(s){if(!s||![2,3].includes(s.version)||!Array.isArray(s.rows)||s.rows.length>5000)throw Error('Backup incompatível ou acima de 5.000 registros.');const ids=new Set();for(const r of s.rows){if(!validRow(r)||ids.has(r.id))throw Error('Registro inválido ou duplicado no backup.');ids.add(r.id)}return s.rows;}
function text(tag,value,cls){let e=document.createElement(tag);e.textContent=value;if(cls)e.className=cls;return e;}
function applyTheme(){document.documentElement.dataset.theme=theme;$('theme').setAttribute('aria-label',theme==='dark'?'Alternar para tema claro':'Alternar para tema escuro');$('theme').title=$('theme').getAttribute('aria-label');document.querySelector('meta[name="theme-color"]').content=theme==='dark'?'#111019':'#D5D5D9';}
function canWrite(){return !!user&&ready&&!busy&&navigator.onLine;}
function controls(){const lock=!canWrite();for(const el of $('form').querySelectorAll('input,button'))el.disabled=lock;for(const el of document.querySelectorAll('.tools button'))el.disabled=lock;$('restore').disabled=lock;$('backup').disabled=!user||!ready||busy;$('logout').disabled=busy;for(const id of ['prev','next','month'])$(id).disabled=busy;}
function status(){let s=streamError?'Erro de sincronização · Recarregue a página':!navigator.onLine?'Sem internet · Alterações bloqueadas':busy?'Salvando na nuvem…':ready?'Sincronizado · Divisão ajustável':'Conectando · Saldo ainda não confirmado';$('status').textContent=s;controls();}
let renderedMonth=null;
function render(){
  $('month').value=month;
  const list=rows.filter(r=>r.date.slice(0,7)===month).sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
  let i=0,j=0,legacy=0,ivanOwes=0;
  for(const r of list){if(r.payer==='ivan')i+=r.amount;else j+=r.amount;if(Object.hasOwn(r,'ivanShare'))ivanOwes+=r.ivanShare;else legacy+=r.amount;}
  const net=i-ivanOwes-Math.ceil(legacy/2);
  $('ivanTotal').textContent=br(i);$('juliaTotal').textContent=br(j);
  $('result').textContent=!ready&&!rows.length?'Aguardando sincronização…':net>0?`${names.julia} deve ${br(net)} para ${names.ivan}`:net<0?`${names.ivan} deve ${br(-net)} para ${names.julia}`:'Nenhum valor a acertar';
  $('count').textContent=`${list.length} ${list.length===1?'pagamento':'pagamentos'} · ${br(i+j)}`;
  const body=$('rows'), sameMonth=renderedMonth===month, reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const existing=new Map(Array.from(body.querySelectorAll('tr[data-row-id]'),tr=>[tr.dataset.rowId,tr]));
  const ids=new Set(list.map(r=>r.id));body.querySelectorAll('tr:not([data-row-id])').forEach(tr=>tr.remove());
  for(const [id,tr] of existing){
    if(ids.has(id)){if(tr.classList.contains('payment-exit')){clearTimeout(tr.exitTimer);tr.classList.remove('payment-exit');tr.removeAttribute('aria-hidden');}continue;}
    if(!sameMonth||reduced){clearTimeout(tr.exitTimer);tr.remove();continue;}
    if(!tr.classList.contains('payment-exit')){tr.classList.remove('payment-enter');tr.classList.add('payment-exit');tr.setAttribute('aria-hidden','true');tr.querySelectorAll('button').forEach(b=>b.disabled=true);tr.exitTimer=setTimeout(()=>tr.remove(),670);}
  }
  for(const r of list){
    let tr=existing.get(r.id),isNew=!tr;
    if(!tr){tr=document.createElement('tr');tr.dataset.rowId=r.id;}
    tr.replaceChildren(text('td',r.date.split('-').reverse().join('/'),'date'),text('td',r.name,'name'),text('td',names[r.payer],'person'),text('td',br(r.amount),'num'));
    const td=document.createElement('td');td.className='tools';
    for(const [label,action] of [['Editar',()=>beginEdit(r)],['Excluir',()=>remove(r)]]){const b=text('button','');const kind=label==='Excluir'?'delete':'edit';b.dataset.action=kind;b.append(createActionGlyph(kind));b.type='button';b.title=label+' '+r.name;b.setAttribute('aria-label',b.title);b.onclick=action;td.append(b);}
    tr.append(td);body.append(tr);
    if(isNew&&sameMonth&&!reduced){tr.classList.add('payment-enter');tr.addEventListener('animationend',event=>{if(event.animationName==='payment-enter')tr.classList.remove('payment-enter');},{once:true});}
  }
  if(!list.length){const tr=document.createElement('tr'),td=text('td',ready?'Nenhum pagamento neste mês.':'Aguardando sincronização…','empty');td.colSpan=5;tr.append(td);body.append(tr);}
  renderedMonth=month;status();
}
function selectPayer(p){document.querySelector(`input[name=payer][value=${p}]`).checked=true;}
function dateForMonth(){return month===today().slice(0,7)?today():month+'-01';}
function reset(date=dateForMonth(),payer=lastPayer){edit=null;$('date').value=date;$('name').value='';$('amount').value=formatCents(0);$('shareIvan').value=formatCents(0);$('shareJulia').value=formatCents(0);selectPayer(payer);$('entryTitle').textContent='NOVO PAGAMENTO';$('add').textContent='+ Adicionar';$('cancel').hidden=true;}
function beginEdit(r){if(!canWrite())return;edit={id:r.id,rev:r.rev};$('date').value=r.date;$('name').value=r.name;$('amount').value=formatCents(r.amount);$('shareIvan').value=formatCents(shareIvan(r));$('shareJulia').value=formatCents(r.amount-shareIvan(r));selectPayer(r.payer);$('entryTitle').textContent='EDITAR PAGAMENTO';$('add').textContent='Salvar';$('cancel').hidden=false;$('message').textContent='';$('name').focus();}
function friendly(e){if(isLocalEmulatorHost&&['auth/network-request-failed','unavailable','deadline-exceeded'].includes(e?.code))return'Emuladores locais indisponíveis. Inicie o ambiente NocturneCouple; nenhuma conexão com produção será usada.';return e?.code==='permission-denied'?'Acesso negado. Confira as regras do Firestore e a conta utilizada.':e?.code==='unavailable'?'Sem conexão com o banco. Tente novamente.':e?.message||'Não foi possível concluir.';}
async function action(fn){if(!canWrite())return;const gen=generation;busy=true;status();$('message').textContent='';try{await fn(gen);}catch(e){if(gen===generation)$('message').textContent=friendly(e);}finally{if(gen===generation){busy=false;status();}}}
function newData(r,uid){return {date:r.date,name:r.name,amount:r.amount,payer:r.payer,...(Object.hasOwn(r,'ivanShare')?{ivanShare:r.ivanShare}:{}),rev:1,createdBy:uid,updatedBy:uid,createdAt:serverTimestamp(),updatedAt:serverTimestamp()};}
async function remove(r){if(!canWrite())return;const currentGeneration=generation;if(!await confirmDialog({title:'Excluir pagamento',message:`Excluir "${r.name}" (${br(r.amount)})?`,confirmText:'Excluir pagamento',danger:true})||currentGeneration!==generation||!canWrite())return;await action(async gen=>{await runTransaction(db,async tx=>{const ref=doc(payments,r.id),snap=await tx.get(ref);if(!snap.exists()||snap.data().rev!==r.rev)throw Error('Esse pagamento foi alterado em outro aparelho. Confira a lista.');tx.delete(ref);});if(gen!==generation)return;if(edit?.id===r.id)reset();$('message').textContent='Pagamento excluído.';});}
$('form').onsubmit=e=>{e.preventDefault();if(!canWrite())return;const date=$('date').value,name=$('name').value.trim(),amount=cents($('amount').value),ivanShare=shareCents($('shareIvan').value),juliaShare=shareCents($('shareJulia').value),payer=document.querySelector('input[name=payer]:checked').value;if(!validDate(date)||!name||name.length>150||!Number.isSafeInteger(amount)){$('message').textContent='Informe uma data, um nome e um valor positivo válido.';return;}if(!Number.isSafeInteger(ivanShare)||!Number.isSafeInteger(juliaShare)||ivanShare+juliaShare!==amount){$('message').textContent='As partes de Ivan e Júlia devem somar o valor total.';return;}const old=edit,ref=old?doc(payments,old.id):doc(payments),uid=user.uid,r={date,name,amount,payer,ivanShare};action(async gen=>{await runTransaction(db,async tx=>{const snap=await tx.get(ref);if(old){if(!snap.exists()||snap.data().rev!==old.rev)throw Error('Pagamento alterado em outro aparelho. Cancele a edição e abra novamente.');tx.update(ref,{...r,rev:old.rev+1,updatedBy:uid,updatedAt:serverTimestamp()});}else{if(snap.exists())throw Error('Identificador já utilizado. Tente novamente.');tx.set(ref,newData(r,uid));}});if(gen!==generation)return;lastPayer=payer;month=date.slice(0,7);reset(date,payer);render();$('message').textContent=old?'Pagamento atualizado.':'Pagamento adicionado.';});};
for(const id of ['amount','shareIvan','shareJulia']){const input=$(id);input.maxLength=32;applyMoneyMask(input);}
$('amount').addEventListener('input',()=>setShares(cents($('amount').value)));
for(const [changed,other] of [['shareIvan','shareJulia'],['shareJulia','shareIvan']])$(changed).addEventListener('input',()=>{const total=cents($('amount').value),part=shareCents($(changed).value);if(Number.isSafeInteger(total)&&Number.isSafeInteger(part)&&part<=total)$(other).value=formatCents(total-part);});
$('cancel').onclick=()=>{reset();$('message').textContent='';};
async function switchMonth(m){if(busy||!validMonth(m)){$('month').value=month;return;}const currentEdit=edit,currentGeneration=generation;if(currentEdit&&!await confirmDialog({title:'Cancelar edição',message:'Cancelar a edição atual?',confirmText:'Descartar edição',danger:true})){$('month').value=month;return;}if(currentGeneration!==generation||busy||edit!==currentEdit){$('month').value=month;return;}month=m;reset();$('message').textContent='';render();}
function move(n){let [y,m]=month.split('-').map(Number);m+=n;if(m===0){m=12;y--}if(m===13){m=1;y++}if(y>0&&y<=9999)switchMonth(`${String(y).padStart(4,'0')}-${String(m).padStart(2,'0')}`);}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('month').onchange=()=>switchMonth($('month').value);
$('theme').onclick=()=>{theme=theme==='dark'?'light':'dark';applyTheme();};
colorPreference.addEventListener('change',event=>{theme=event.matches?'dark':'light';applyTheme();});
$('backup').onclick=()=>{if(!user||!ready||busy)return;const backup={version:3,theme,lastPayer,rows:rows.map(({id,date,name,amount,payer,ivanShare})=>({id,date,name,amount,payer,...(ivanShare===undefined?{}:{ivanShare})}))};let u=URL.createObjectURL(new Blob([JSON.stringify(backup,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='NocturneCouple-backup-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
$('restore').onclick=()=>$('file').click();$('file').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!canWrite())return;const gen=generation;try{if(f.size>5e6)throw Error('Arquivo muito grande.');const entries=validateBackup(JSON.parse(await f.text()));if(gen!==generation||!canWrite()||!await confirmDialog({title:'Importar backup',message:`Importar ${entries.length} pagamentos? Registros com o mesmo identificador serão ignorados, sem substituir os atuais.`,confirmText:'Importar'}))return;if(gen!==generation||!canWrite())return;const uid=user.uid;await action(async g=>{let count=0;for(let i=0;i<entries.length;i+=40){if(g!==generation)throw Error('Sessão alterada.');const slice=entries.slice(i,i+40);try{count+=await runTransaction(db,async tx=>{const refs=slice.map(r=>doc(payments,r.id));const snaps=await Promise.all(refs.map(ref=>tx.get(ref)));let added=0;snaps.forEach((snap,j)=>{if(!snap.exists()){tx.set(refs[j],newData(slice[j],uid));added++;}});return added;});}catch(err){throw Error(`${count} importados até a falha. Você pode repetir o backup sem duplicar IDs. ${friendly(err)}`);}}if(g===generation)$('message').textContent=`${count} importados; ${entries.length-count} já existentes.`;});}catch(err){$('message').textContent=friendly(err);}};
$('loginForm').onsubmit=async e=>{e.preventDefault();$('loginButton').disabled=true;$('loginMessage').textContent='Entrando…';denied=false;try{await setPersistence(auth,browserLocalPersistence);await signInWithEmailAndPassword(auth,$('email').value.trim(),$('password').value);$('password').value='';}catch(err){$('loginMessage').textContent=err.code==='auth/network-request-failed'&&isLocalEmulatorHost?friendly(err):err.code==='auth/too-many-requests'?'Muitas tentativas. Aguarde e tente novamente.':'Não foi possível entrar. Confira e-mail e senha.';}finally{$('loginButton').disabled=false;}};
$('logout').onclick=async()=>{if(busy)return;try{await signOut(auth);}catch(e){$('message').textContent=friendly(e);}};
onAuthStateChanged(auth,async current=>{const g=++generation;if(stop){stop();stop=null;}user=null;rows=[];ready=false;busy=false;streamError=false;edit=null;$('app').hidden=true;$('logout').hidden=true;$('account').textContent='';$('rows').replaceChildren();$('message').textContent='';$('loading').hidden=true;if(!current){if(isLocalEmulatorHost&&localAutoLogin&&!localAutoLoginAttempted){localAutoLoginAttempted=true;$('loginPanel').hidden=true;$('loading').hidden=false;try{await signInWithEmailAndPassword(auth,'pessoa1@nocturne.invalid','Nocturne-Pessoa1-2026!');return;}catch(err){$('loading').hidden=true;$('loginPanel').hidden=false;$('loginMessage').textContent=err.code==='auth/network-request-failed'?friendly(err):'Não foi possível entrar no ambiente local. Prepare os dados de teste e tente novamente.';return;}}$('loginPanel').hidden=false;$('loginMessage').textContent=denied?'Esta conta não está autorizada.':'';return;}if(!Object.hasOwn(allowed,current.uid)){denied=true;$('loginPanel').hidden=false;$('loginMessage').textContent='Esta conta não está autorizada.';try{await signOut(auth);}catch{}return;}user=current;lastPayer=allowed[current.uid];month=today().slice(0,7);$('account').textContent=names[lastPayer];$('loginPanel').hidden=true;$('logout').hidden=false;$('app').hidden=false;reset();render();stop=onSnapshot(payments,{includeMetadataChanges:true},snap=>{if(g!==generation)return;if(snap.metadata.hasPendingWrites){ready=false;status();return;}try{const next=snap.docs.map(d=>({...d.data(),id:d.id}));if(next.some(r=>!validRow(r)||!Number.isSafeInteger(r.rev)||r.rev<1))throw Error('Registro incompatível no banco.');rows=next;ready=!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites;streamError=false;render();}catch(e){ready=false;streamError=true;$('message').textContent=friendly(e);status();}},err=>{if(g!==generation)return;ready=false;streamError=true;$('message').textContent=friendly(err);status();});},err=>{$('loading').hidden=true;$('loginPanel').hidden=false;$('loginMessage').textContent=friendly(err);});
window.addEventListener('offline',()=>{status();});window.addEventListener('online',()=>{status();});
$('coupleNames').textContent=names.ivan+' & '+names.julia;
$('loginNames').textContent='Contas compartilhadas de '+names.ivan+' & '+names.julia+'.';
$('payerOne').textContent=names.ivan; $('payerTwo').textContent=names.julia;
$('totalOneLabel').textContent=names.ivan+' pagou'; $('totalTwoLabel').textContent=names.julia+' pagou';
applyTheme();
  if('serviceWorker' in navigator){if(isLocalEmulatorHost)navigator.serviceWorker.getRegistrations().then(registrations=>registrations.filter(registration=>new URL(registration.scope).origin===location.origin).forEach(registration=>registration.unregister())).catch(()=>{});else navigator.serviceWorker.register('/sw.js').catch(()=>{});}
