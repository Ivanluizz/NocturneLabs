import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';

const projectId = 'demo-nocturnecouple';
const expected = {
  GCLOUD_PROJECT: projectId,
  FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099',
  FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080'
};

for (const [key, value] of Object.entries(expected)) {
  if (process.env[key] !== value) throw new Error('Ambiente fictício do Emulator Suite não validado.');
}
for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_CONFIG', 'FIREBASE_WEBAPP_CONFIG']) {
  if (process.env[key]) throw new Error('Remova credenciais/configuração Firebase externa antes de preparar dados fictícios.');
}

const app = initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);
const testUsers = [
  { uid: 'test-nocturnecouple-pessoa-1', email: 'pessoa1@nocturne.invalid', password: 'Nocturne-Pessoa1-2026!', displayName: 'Pessoa 1 (teste)' },
  { uid: 'test-nocturnecouple-pessoa-2', email: 'pessoa2@nocturne.invalid', password: 'Nocturne-Pessoa2-2026!', displayName: 'Pessoa 2 (teste)' },
  { uid: 'test-nocturnecouple-visitante', email: 'visitante@nocturne.invalid', password: 'Nocturne-Visitante-2026!', displayName: 'Visitante (teste)' }
];

for (const user of testUsers) {
  let existing;
  try { existing = await auth.getUser(user.uid); }
  catch (error) { if (error.code !== 'auth/user-not-found') throw error; }
  if (!existing) {
    try {
      const byEmail = await auth.getUserByEmail(user.email);
      if (byEmail.uid !== user.uid) throw new Error('Colisão inesperada de e-mail fictício no emulador.');
      existing = byEmail;
    } catch (error) {
      if (error.code !== 'auth/user-not-found') throw error;
    }
  }
  if (existing && existing.email !== user.email) throw new Error('Colisão inesperada de UID fictício no emulador.');
  if (existing) await auth.updateUser(user.uid, { email: user.email, password: user.password, displayName: user.displayName, emailVerified: true, disabled: false });
  else await auth.createUser({ ...user, emailVerified: true });
}

const now = new Date();
const month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
const previous = new Date(now.getFullYear(), now.getMonth() - 1, 1);
const previousMonth = previous.getFullYear() + '-' + String(previous.getMonth() + 1).padStart(2, '0');
const entries = [
  { id: 'demo-current-100-person1', date: month + '-02', name: 'Teste fictício — Pessoa 1', amount: 10000, payer: 'ivan', uid: testUsers[0].uid },
  { id: 'demo-current-50-person2', date: month + '-03', name: 'Teste fictício — Pessoa 2', amount: 5000, payer: 'julia', uid: testUsers[1].uid },
  { id: 'demo-previous-50-person1', date: previousMonth + '-02', name: 'Teste fictício anterior — Pessoa 1', amount: 5000, payer: 'ivan', uid: testUsers[0].uid },
  { id: 'demo-previous-100-person2', date: previousMonth + '-03', name: 'Teste fictício anterior — Pessoa 2', amount: 10000, payer: 'julia', uid: testUsers[1].uid }
];

for (const entry of entries) {
  const ref = db.collection('payments').doc(entry.id);
  const snapshot = await ref.get();
  if (!snapshot.exists) {
    const timestamp = Timestamp.now();
    await ref.create({
      date: entry.date, name: entry.name, amount: entry.amount, payer: entry.payer,
      rev: 1, createdBy: entry.uid, updatedBy: entry.uid, createdAt: timestamp, updatedAt: timestamp
    });
  }
}

console.log('Contas fictícias prontas: 2 pessoas autorizadas e 1 visitante para teste de acesso.');
console.log('Quatro pagamentos sintéticos preparados sem substituir documentos já existentes.');
await app.delete();
