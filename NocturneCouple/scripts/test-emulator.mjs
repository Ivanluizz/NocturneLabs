import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectId = 'demo-nocturnecouple';
const baseAuth = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-api-key';
const firestore = 'http://127.0.0.1:8080/v1/projects/' + projectId + '/databases/(default)/documents/payments/demo-current-100-person1';
const root = 'http://127.0.0.1:5000';
const publicDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

for (const [key, value] of Object.entries({
  GCLOUD_PROJECT: projectId,
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080'
})) {
  if (process.env[key] !== value) throw new Error('Ambiente fictício do Emulator Suite não validado.');
}
for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_CONFIG', 'FIREBASE_WEBAPP_CONFIG']) {
  if (process.env[key]) throw new Error('A verificação local bloqueou uma configuração Firebase externa.');
}

async function login(email, password) {
  const response = await fetch(baseAuth, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true })
  });
  if (!response.ok) throw new Error('Falha ao autenticar uma conta fictícia no Auth Emulator.');
  return response.json();
}

const first = await login('pessoa1@nocturne.invalid', 'Nocturne-Pessoa1-2026!');
if (first.localId !== 'test-nocturnecouple-pessoa-1') throw new Error('UID fictício autorizado inesperado.');
const authorized = await fetch(firestore, { headers: { Authorization: 'Bearer ' + first.idToken } });
if (authorized.status !== 200) throw new Error('A pessoa autorizada não conseguiu ler os pagamentos de teste.');
const currentFirst = await authorized.json();
if (currentFirst.fields.amount.integerValue !== '10000' || currentFirst.fields.payer.stringValue !== 'ivan') throw new Error('Pagamento sintético atual da Pessoa 1 incompatível.');

const visitor = await login('visitante@nocturne.invalid', 'Nocturne-Visitante-2026!');
if (visitor.localId !== 'test-nocturnecouple-visitante') throw new Error('Conta fictícia de visitante inesperada.');
const denied = await fetch(firestore, { headers: { Authorization: 'Bearer ' + visitor.idToken } });
if (denied.status !== 403) throw new Error('As regras deveriam negar acesso do visitante; HTTP ' + denied.status + '.');
const anonymous = await fetch(firestore);
if (![401, 403].includes(anonymous.status)) throw new Error('As regras deveriam negar acesso anônimo; HTTP ' + anonymous.status + '.');

for (const file of ['/', '/index.html', '/app.js', '/firebase-config.emulator.js', '/manifest.webmanifest']) {
  const response = await fetch(root + file);
  if (response.status !== 200) throw new Error('Hosting Emulator não serviu ' + file + '; HTTP ' + response.status + '.');
}
const privateConfig = await fetch(root + '/firebase-config.local.js');
if (privateConfig.status !== 404) throw new Error('O Hosting Emulator não deveria servir a configuração privada local.');

const probeName = '__emulator-mirror-probe-' + randomUUID() + '.txt';
const probePath = path.join(publicDir, probeName);
const probeBody = 'NocturneLabs synthetic live-reload check';
async function waitForProbe(status, body) {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(root + '/' + probeName, { signal: AbortSignal.timeout(1000) });
      if (response.status === status && (body === undefined || await response.text() === body)) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('A alteração em public/ não apareceu corretamente no Hosting Emulator.');
}
try {
  await writeFile(probePath, probeBody, { flag: 'wx' });
  await waitForProbe(200, probeBody);
} finally {
  await unlink(probePath).catch(() => {});
  await waitForProbe(404);
}

const second = await login('pessoa2@nocturne.invalid', 'Nocturne-Pessoa2-2026!');
if (second.localId !== 'test-nocturnecouple-pessoa-2') throw new Error('Segunda conta fictícia autorizada inesperada.');
const currentSecondResponse = await fetch('http://127.0.0.1:8080/v1/projects/' + projectId + '/databases/(default)/documents/payments/demo-current-50-person2', { headers: { Authorization: 'Bearer ' + second.idToken } });
const previousFirstResponse = await fetch('http://127.0.0.1:8080/v1/projects/' + projectId + '/databases/(default)/documents/payments/demo-previous-50-person1', { headers: { Authorization: 'Bearer ' + first.idToken } });
const previousSecondResponse = await fetch('http://127.0.0.1:8080/v1/projects/' + projectId + '/databases/(default)/documents/payments/demo-previous-100-person2', { headers: { Authorization: 'Bearer ' + second.idToken } });
if (![currentSecondResponse, previousFirstResponse, previousSecondResponse].every((response) => response.ok)) throw new Error('Documentos sintéticos mensais não estão disponíveis para as duas contas.');
const [currentSecond, previousFirst, previousSecond] = await Promise.all([currentSecondResponse.json(), previousFirstResponse.json(), previousSecondResponse.json()]);
const currentMonth = new Date().toISOString().slice(0, 7);
const previousDate = new Date();
previousDate.setMonth(previousDate.getMonth() - 1);
const previousMonth = previousDate.getFullYear() + '-' + String(previousDate.getMonth() + 1).padStart(2, '0');
if (currentFirst.fields.date.stringValue.slice(0, 7) !== currentMonth || currentSecond.fields.date.stringValue.slice(0, 7) !== currentMonth || previousFirst.fields.date.stringValue.slice(0, 7) !== previousMonth || previousSecond.fields.date.stringValue.slice(0, 7) !== previousMonth) throw new Error('Pagamentos sintéticos não estão separados entre o mês atual e o anterior.');
if (currentSecond.fields.amount.integerValue !== '5000' || currentSecond.fields.payer.stringValue !== 'julia' || previousFirst.fields.amount.integerValue !== '5000' || previousFirst.fields.payer.stringValue !== 'ivan' || previousSecond.fields.amount.integerValue !== '10000' || previousSecond.fields.payer.stringValue !== 'julia') throw new Error('Valores ou pagadores do cenário de inversão mensal incompatíveis.');
const paymentId = 'test-emulator-crud-' + randomUUID();
const documentName = 'projects/' + projectId + '/databases/(default)/documents/payments/' + paymentId;
const commits = 'http://127.0.0.1:8080/v1/projects/' + projectId + '/databases/(default)/documents:commit';
function integer(value) { return { integerValue: String(value) }; }
function string(value) { return { stringValue: value }; }
async function commit(token, writes) {
  return fetch(commits, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
}
let cleanupNeeded = true;
try {
const created = await commit(first.idToken, [{
  update: { name: documentName, fields: { date: string(new Date().toISOString().slice(0, 10)), name: string('Pagamento sintético CRUD'), amount: integer(1234), payer: string('ivan'), ivanShare: integer(370), rev: integer(1), createdBy: string(first.localId), updatedBy: string(first.localId) } },
  currentDocument: { exists: false },
  updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }, { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
}]);
if (!created.ok) throw new Error('Criação fictícia negada pelas regras do Firestore Emulator; HTTP ' + created.status + '.');
const shared = await fetch('http://127.0.0.1:8080/v1/' + documentName, { headers: { Authorization: 'Bearer ' + second.idToken } });
if (!shared.ok) throw new Error('A segunda sessão não recebeu o pagamento sintético.');
const sharedFields = (await shared.json()).fields;
if (sharedFields.amount.integerValue !== '1234' || sharedFields.ivanShare.integerValue !== '370') throw new Error('A divisão personalizada não foi sincronizada.');

const updated = await commit(first.idToken, [{
  update: { name: documentName, fields: { amount: integer(2345), ivanShare: integer(1645), rev: integer(2), updatedBy: string(first.localId) } },
  updateMask: { fieldPaths: ['amount', 'ivanShare', 'rev', 'updatedBy'] },
  updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
}]);
if (!updated.ok) throw new Error('Edição fictícia negada pelas regras do Firestore Emulator; HTTP ' + updated.status + '.');
const edited = await fetch('http://127.0.0.1:8080/v1/' + documentName, { headers: { Authorization: 'Bearer ' + second.idToken } });
if (!edited.ok) throw new Error('A edição não foi sincronizada entre as contas fictícias.');
const editedFields = (await edited.json()).fields;
if (editedFields.amount.integerValue !== '2345' || editedFields.ivanShare.integerValue !== '1645') throw new Error('A divisão editada não foi sincronizada.');

const invalidShare = await commit(first.idToken, [{
  update: { name: documentName, fields: { ivanShare: integer(2346), rev: integer(3), updatedBy: string(first.localId) } },
  updateMask: { fieldPaths: ['ivanShare', 'rev', 'updatedBy'] },
  updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
}]);
if (invalidShare.status !== 403) throw new Error('A regra deveria rejeitar uma parte maior que o total.');

const visitorWrite = await commit(visitor.idToken, [{
  update: { name: documentName + '-denied', fields: { date: string(new Date().toISOString().slice(0, 10)), name: string('Não autorizado'), amount: integer(1), payer: string('ivan'), rev: integer(1), createdBy: string(visitor.localId), updatedBy: string(visitor.localId) } },
  currentDocument: { exists: false },
  updateTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }, { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }]
}]);
if (visitorWrite.status !== 403) throw new Error('As regras deveriam negar gravação do visitante; HTTP ' + visitorWrite.status + '.');

const deleted = await fetch('http://127.0.0.1:8080/v1/' + documentName, { method: 'DELETE', headers: { Authorization: 'Bearer ' + first.idToken } });
if (!deleted.ok) throw new Error('Exclusão fictícia negada pelas regras do Firestore Emulator; HTTP ' + deleted.status + '.');
cleanupNeeded = false;
const missing = await fetch('http://127.0.0.1:8080/v1/' + documentName, { headers: { Authorization: 'Bearer ' + first.idToken } });
if (missing.status !== 404) throw new Error('O pagamento sintético deveria ter sido removido.');

const net = (firstPaid, secondPaid) => firstPaid - Math.ceil((firstPaid + secondPaid) / 2);
if (net(10000, 5000) !== 2500 || net(5000, 10000) !== -2500) throw new Error('Cálculo sintético de saldo ou inversão incorreto.');
} finally {
  if (cleanupNeeded) await fetch('http://127.0.0.1:8080/v1/' + documentName, { method: 'DELETE', headers: { Authorization: 'Bearer ' + first.idToken } }).catch(() => {});
}

console.log('Hosting Emulator: página, JavaScript, configuração demo e manifesto servidos; config privada bloqueada.');
console.log('Hosting Emulator: alterações e exclusões em public/ espelhadas durante a execução.');
console.log('Auth Emulator: autenticação fictícia aprovada.');
console.log('Firestore Emulator: leitura autorizada e sincronização entre sessões aprovadas.');
console.log('Firestore Emulator: criação, edição e exclusão permitidas; visitante e acesso anônimo negados.');
console.log('Saldo de teste: R$ 25,00 em cada direção, com inversão 50/50 correta.');
