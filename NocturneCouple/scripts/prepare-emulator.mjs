import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectId = 'demo-nocturnecouple';
const config = JSON.parse(await (await import('node:fs/promises')).readFile(path.join(projectRoot, 'firebase.emulators.json'), 'utf8'));
if (config.emulators.hosting.host !== '127.0.0.1' || config.emulators.auth.host !== '127.0.0.1' || config.emulators.firestore.host !== '127.0.0.1' || config.emulators.auth.port !== 9099 || config.emulators.firestore.port !== 8080) throw new Error('Configuração local do emulador inválida.');
for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_CONFIG', 'FIREBASE_WEBAPP_CONFIG']) {
  if (process.env[key]) throw new Error('A variável ' + key + ' está definida; remova-a deste terminal antes de preparar os dados fictícios.');
}

async function waitFor(url, label) {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1500) });
      if (response.status < 500) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(label + ' indisponível; inicie primeiro o ambiente local.');
}
await waitFor('http://127.0.0.1:5000/', 'Hosting Emulator');
await waitFor('http://127.0.0.1:9099/', 'Authentication Emulator');
await waitFor('http://127.0.0.1:8080/', 'Firestore Emulator');

const nodeRoot = path.dirname(process.execPath);
const env = { ...process.env, PATH: [nodeRoot, path.join(process.env.APPDATA ?? '', 'npm'), process.env.PATH].join(path.delimiter), GCLOUD_PROJECT: projectId, FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080' };
for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_CONFIG', 'FIREBASE_WEBAPP_CONFIG']) delete env[key];
if (!existsSync(path.join(projectRoot, 'node_modules', 'firebase-admin', 'package.json'))) {
  const install = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', 'npm.cmd ci'], { cwd: projectRoot, env, stdio: 'inherit' });
  if (install.error || install.status !== 0) throw new Error('Falha ao restaurar as dependências auxiliares do projeto.');
}
function run(script) {
  const result = spawnSync(process.execPath, [path.join(projectRoot, 'scripts', script)], { cwd: projectRoot, env, stdio: 'inherit' });
  if (result.error || result.status !== 0) throw new Error('Falha na etapa local ' + script + '.');
}
run('seed-emulator.mjs');
if (process.argv.includes('--run-tests')) {
  const unit = spawnSync(process.execPath, ['--test', path.join(projectRoot, 'tests', 'money.test.mjs')], { cwd: projectRoot, env, stdio: 'inherit' });
  if (unit.error || unit.status !== 0) throw new Error('Falha nos testes de formatação e valores.');
  run('test-emulator.mjs');
}
