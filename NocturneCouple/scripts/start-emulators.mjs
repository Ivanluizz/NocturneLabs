import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { watch } from 'node:fs';
import { createServer } from 'node:net';
import { copyFile, lstat, mkdir, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDir, '..');
const projectId = 'demo-nocturnecouple';
const ports = [5000, 9099, 8080, 4000, 4400, 4500, 9150];
const sourcePublic = path.join(projectRoot, 'public');
const artifactsRoot = path.resolve(projectRoot, 'artifacts');
const emulatorPublic = path.resolve(artifactsRoot, 'emulator-hosting');
const localAppData = process.env.LOCALAPPDATA;
const nodeRoot = path.dirname(process.execPath);
const marker = path.join(localAppData ?? projectRoot, 'NocturneLabs', 'NocturneCouple', 'emulators.json');
const config = JSON.parse(await readFile(path.join(projectRoot, 'firebase.emulators.json'), 'utf8'));

if (projectId !== 'demo-nocturnecouple' || path.relative(artifactsRoot, emulatorPublic).startsWith('..') || config.hosting.public !== 'artifacts/emulator-hosting' || config.emulators.hosting.host !== '127.0.0.1' || config.emulators.auth.host !== '127.0.0.1' || config.emulators.firestore.host !== '127.0.0.1' || config.emulators.ui.host !== '127.0.0.1' || config.emulators.hub.host !== '127.0.0.1' || config.emulators.auth.port !== 9099 || config.emulators.firestore.port !== 8080 || config.emulators.hosting.port !== 5000) {
  throw new Error('A configuração do Emulator Suite não corresponde ao projeto e às portas locais esperados.');
}
if (existsSync(marker)) throw new Error('Existe um marcador anterior. Use NocturneCouple: Parar ambiente local para conferir antes de iniciar outro.');

async function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = createServer();
    server.once('error', () => resolve(false));
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)));
  });
}
for (const port of ports) {
  if (!await isPortAvailable(port)) throw new Error('A porta local ' + port + ' já está em uso. Nenhum processo foi encerrado.');
}

await mkdir(artifactsRoot, { recursive: true });
const artifactReal = await realpath(artifactsRoot);
const projectReal = await realpath(projectRoot);
if (!artifactReal.toLowerCase().startsWith((projectReal + path.sep).toLowerCase())) throw new Error('A pasta artifacts precisa permanecer dentro do projeto.');
try {
  const existing = await lstat(emulatorPublic);
  if (existing.isSymbolicLink()) throw new Error('A pasta de Hosting local não pode ser um link simbólico.');
  const existingReal = await realpath(emulatorPublic);
  if (!existingReal.toLowerCase().startsWith((artifactReal + path.sep).toLowerCase())) throw new Error('A pasta de Hosting local precisa permanecer dentro de artifacts/.');
} catch (error) { if (error.code !== 'ENOENT') throw error; }

async function mirrorDirectory(source, destination) {
  await mkdir(destination, { recursive: true });
  const sourceEntries = await readdir(source, { withFileTypes: true });
  const kept = new Set();
  for (const entry of sourceEntries) {
    if (entry.name === 'firebase-config.local.js' || entry.name.startsWith('.')) continue;
    const sourcePath = path.join(source, entry.name);
    const destinationPath = path.join(destination, entry.name);
    if (entry.isSymbolicLink()) continue;
    kept.add(entry.name);
    if (entry.isDirectory()) await mirrorDirectory(sourcePath, destinationPath);
    else if (entry.isFile()) await copyFile(sourcePath, destinationPath);
  }
  for (const entry of await readdir(destination, { withFileTypes: true })) {
    if (!kept.has(entry.name)) await rm(path.join(destination, entry.name), { recursive: true, force: true });
  }
}
async function syncHosting() {
  await mirrorDirectory(sourcePublic, emulatorPublic);
  const version = randomUUID();
  const indexPath = path.join(emulatorPublic, 'index.html');
  const index = await readFile(indexPath, 'utf8');
  const appPath = path.join(emulatorPublic, 'app.js');
  const app = await readFile(appPath, 'utf8');
  if (!index.includes('src="/app.js"') || !app.includes("import('./firebase-config.emulator.js')")) throw new Error('Entradas da aplicação local não encontradas.');
  await writeFile(appPath, app.replace("import('./firebase-config.emulator.js')", `import('./firebase-config.emulator.js?dev=${version}')`));
  const reload = `<script>(()=>{let current=${JSON.stringify(version)};setInterval(async()=>{try{const r=await fetch('/__nocturne_reload_version.txt',{cache:'no-store'});if(!r.ok)return;const next=await r.text();if(next!==current)location.reload();}catch{}},1000);})();</script>`;
  if (!index.includes('</body>')) throw new Error('HTML local sem fechamento de body.');
  await writeFile(indexPath, index.replace('src="/app.js"', `src="/app.js?dev=${version}"`).replace('</body>', reload + '</body>'));
  await writeFile(path.join(emulatorPublic, '__nocturne_reload_version.txt'), version);
}
await syncHosting();
console.log('Hosting local espelha public/ e omite firebase-config.local.js.');

await mkdir(path.dirname(marker), { recursive: true });
const identity = spawnSync('powershell.exe', ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter 'ProcessId=${process.pid}').CreationDate.ToUniversalTime().ToString('o')`], { encoding: 'utf8', windowsHide: true });
if (identity.status !== 0 || !identity.stdout.trim()) throw new Error('Não foi possível identificar o processo iniciador.');
await writeFile(marker, JSON.stringify({ pid: process.pid, projectId, script: fileURLToPath(import.meta.url), creationTime: identity.stdout.trim() }, null, 2), { flag: 'wx' });
const env = { ...process.env, PATH: [nodeRoot, path.join(process.env.APPDATA ?? '', 'npm'), process.env.PATH].join(path.delimiter), GCLOUD_PROJECT: projectId };
for (const key of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_CONFIG', 'FIREBASE_WEBAPP_CONFIG', 'FIREBASE_AUTH_EMULATOR_HOST', 'FIRESTORE_EMULATOR_HOST']) delete env[key];

let child;
let timer;
let syncRunning = false;
let syncPending = false;
let watcher;
try {
  watcher = watch(sourcePublic, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (syncRunning) { syncPending = true; return; }
      syncRunning = true;
      try { await syncHosting(); console.log('Hosting local atualizado a partir de public/.'); }
      catch (error) { console.error('Falha ao espelhar public/ no Hosting local: ' + error.message); }
      finally {
        syncRunning = false;
        if (syncPending) { syncPending = false; watcher.emit('change', 'rename', null); }
      }
    }, 180);
  });
  child = spawn(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', 'firebase.cmd emulators:start --project demo-nocturnecouple --config firebase.emulators.json --only hosting,auth,firestore'], { cwd: projectRoot, env, stdio: 'inherit' });
  const exitCode = await new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('exit', (code, signal) => resolve(signal ? 1 : (code ?? 1)));
    process.once('SIGINT', () => child.kill());
    process.once('SIGTERM', () => child.kill());
  });
  if (exitCode !== 0) throw new Error('Firebase Emulator Suite encerrou com código ' + exitCode + '.');
} finally {
  clearTimeout(timer);
  watcher?.close();
  await rm(marker, { force: true });
}
