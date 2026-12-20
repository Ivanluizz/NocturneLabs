import { spawnSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const localConfig = path.join(publicDir, 'firebase-config.local.js');
const localRules = path.join(root, 'firestore.rules.local');
const emulatorConfig = path.join(publicDir, 'firebase-config.emulator.js');
const nodeRoot = path.join(process.env.LOCALAPPDATA ?? '', 'Programs', 'NocturneLabs', 'toolchain', 'Node', 'node-v24.23.0-win-x64');
const git = path.join(process.env.LOCALAPPDATA ?? '', 'Programs', 'NocturneLabs', 'toolchain', 'Git', 'cmd', 'git.exe');
const env = { ...process.env, PATH: [nodeRoot, path.join(process.env.APPDATA ?? '', 'npm'), process.env.PATH].join(path.delimiter) };
const comspec = process.env.ComSpec ?? 'cmd.exe';

if (!stdin.isTTY || !stdout.isTTY) throw new Error('Esta tarefa exige um terminal interativo para confirmação explícita.');
if (!existsSync(localConfig) || !existsSync(localRules)) throw new Error('Configuração Firebase local incompleta; publicação cancelada.');
const moduleConfig = await import(pathToFileURL(localConfig).href);
const projectId = moduleConfig.config?.projectId;
if (typeof projectId !== 'string' || !/^[a-z][a-z0-9-]{4,29}$/.test(projectId) || projectId.startsWith('demo-')) throw new Error('Projeto da configuração privada não foi validado.');
if (!moduleConfig.config.apiKey || !moduleConfig.config.appId || !moduleConfig.allowed || Object.keys(moduleConfig.allowed).length !== 2 || !Object.values(moduleConfig.allowed).every((value) => ['ivan', 'julia'].includes(value)) || new Set(Object.values(moduleConfig.allowed)).size !== 2) throw new Error('Configuração de cliente ou mapeamento dos dois pagadores incompleto.');

const gitIgnore = spawnSync(git, ['-C', root, 'check-ignore', 'public/firebase-config.local.js', 'firestore.rules.local'], { encoding: 'utf8', windowsHide: true });
const tracked = spawnSync(git, ['-C', root, 'ls-files', 'public/firebase-config.local.js', 'firestore.rules.local'], { encoding: 'utf8', windowsHide: true });
if (gitIgnore.status !== 0 || tracked.status !== 0 || tracked.stdout.trim()) throw new Error('Configuração privada não está corretamente protegida pelo Git.');
const rules = await readFile(localRules, 'utf8');
if (!rules.includes('createdAt') || !rules.includes('updatedAt') || !rules.includes('rev') || rules.includes('UID_PESSOA_')) throw new Error('Regras locais ausentes ou incompatíveis com o contrato atual.');

const firebaseJsonPath = path.join(root, 'firebase.json');
const firebaseConfig = JSON.parse(await readFile(firebaseJsonPath, 'utf8'));
if (firebaseConfig.hosting?.public !== 'public' || !firebaseConfig.hosting.ignore?.includes('firebase-config.emulator.js') || !existsSync(emulatorConfig)) throw new Error('Hosting ou configuração demo local incompleta.');

function firebaseJson(args, label) {
  const command = 'firebase.cmd ' + args.join(' ');
  const result = spawnSync(comspec, ['/d', '/s', '/c', command], { cwd: root, encoding: 'utf8', env, windowsHide: true });
  if (result.error || result.status !== 0) throw new Error(label + ' falhou; confirme a sessão da Firebase CLI.');
  try { return JSON.parse(result.stdout); }
  catch { throw new Error(label + ' não retornou o resultado JSON esperado.'); }
}

const login = firebaseJson(['login:list', '--json'], 'Verificação da autenticação Firebase');
const accounts = Array.isArray(login.result) ? login.result : Array.isArray(login.accounts) ? login.accounts : [];
if (!accounts.length) throw new Error('Nenhuma conta Firebase autenticada. Entre pelo navegador e tente novamente.');
const projects = firebaseJson(['projects:list', '--json'], 'Verificação de acesso aos projetos Firebase');
const projectItems = Array.isArray(projects.result) ? projects.result : Array.isArray(projects.projects) ? projects.projects : [];
const availableIds = projectItems.map((item) => typeof item === 'string' ? item : item.projectId ?? item.id ?? item.projectInfo?.projectId).filter(Boolean);
if (!availableIds.includes(projectId)) throw new Error('A conta Firebase autenticada não tem acesso ao projeto da configuração privada.');

const prepare = spawnSync(process.execPath, [path.join(root, 'scripts', 'prepare-emulator.mjs'), '--run-tests'], { cwd: root, env, stdio: 'inherit', windowsHide: true });
if (prepare.error || prepare.status !== 0) throw new Error('Os testes locais do NocturneCouple precisam passar antes da publicação.');

async function listFiles(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) result.push(...await listFiles(path.join(directory, entry.name), relative));
    else if (relative !== 'firebase-config.emulator.js') result.push(relative);
  }
  return result.sort();
}
const files = await listFiles(publicDir);
if (!files.includes('firebase-config.local.js') || files.includes('firebase-config.emulator.js')) throw new Error('Conteúdo do Hosting contém arquivos de configuração incorretos.');
console.log('\nPrévia do Hosting: ' + files.length + ' arquivos em public/.');
console.log('A configuração fictícia do Emulator Suite ficará de fora. As regras do Firestore não serão publicadas.');
console.log('A configuração web do Firebase será enviada para executar a aplicação cliente; não contém chave administrativa.');
for (const file of files) console.log('  ' + file);

const rl = createInterface({ input: stdin, output: stdout });
try {
  const typedProject = await rl.question('\nDigite o ID do projeto de firebase-config.local.js para confirmar o destino: ');
  if (typedProject !== projectId) throw new Error('O destino digitado não corresponde à configuração privada. Publicação cancelada.');
  const finalConfirmation = await rl.question('Revise a lista acima. Digite PUBLICAR para enviar somente Hosting: ');
  if (finalConfirmation !== 'PUBLICAR') throw new Error('Publicação cancelada.');
} finally { rl.close(); }

const deploy = spawnSync(comspec, ['/d', '/s', '/c', 'firebase.cmd deploy --only hosting --project ' + projectId + ' --config firebase.json'], { cwd: root, env, stdio: 'inherit', windowsHide: true });
if (deploy.error || deploy.status !== 0) throw new Error('Deploy exclusivo de Hosting falhou.');
console.log('Hosting publicado. Regras e dados do Firestore permaneceram intactos.');
