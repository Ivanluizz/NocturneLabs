import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const git = path.join(process.env.LOCALAPPDATA ?? '', 'Programs', 'NocturneLabs', 'toolchain', 'Git', 'cmd', 'git.exe');
function gitOutput(args) {
  const result = spawnSync(git, ['-C', root, ...args], { encoding: 'utf8', windowsHide: true });
  if (result.error || result.status !== 0) throw new Error('Falha ao consultar arquivos do repositório.');
  return result.stdout.trim().split(/\r?\n/).filter(Boolean);
}

const files = gitOutput(['ls-files', '--cached', '--others', '--exclude-standard']);
const privateFiles = ['NocturneCouple/public/firebase-config.local.js', 'NocturneCouple/firestore.rules.local'];
const tracked = new Set(gitOutput(['ls-files']));
for (const name of privateFiles) {
  if (tracked.has(name)) throw new Error('Arquivo privado rastreado pelo Git: ' + name);
  const ignored = spawnSync(git, ['-C', root, 'check-ignore', name], { encoding: 'utf8', windowsHide: true });
  if (ignored.status !== 0) throw new Error('Arquivo privado não está coberto pelo .gitignore: ' + name);
}

const forbidden = files.filter((name) => /(^|\/)(DocsOrientacoesCodex|NocturneCouple-Configuracao-Privada)(\/|$)|(^|\/)\.env($|\.)|firebase-config\.local\.js|firestore\.rules\.local|(^|\/)(artifacts|release|bin|obj|node_modules|emulator-data)(\/|$)|\.(zip|pfx|p12|key|pem|db|sqlite)$/i.test(name));
if (forbidden.length) throw new Error('Arquivos não elegíveis aparecem como versionáveis: ' + forbidden.join(', '));
const scanExtensions = new Set(['.json', '.js', '.mjs', '.ps1', '.cs', '.xaml', '.md', '.rules']);
const secretPattern = /(BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|serviceAccountKey|AIza[0-9A-Za-z_-]{30,}|gh[pousr]_[A-Za-z0-9]{30,})/i;
for (const name of files.filter((file) => scanExtensions.has(path.extname(file).toLowerCase()) && file !== 'NocturneCouple/scripts/audit-local.mjs')) {
  const content = await readFile(path.join(root, name), 'utf8').catch(() => '');
  if (secretPattern.test(content)) throw new Error('Padrão de credencial encontrado em arquivo versionável: ' + name);
}
console.log('Arquivos locais do Firebase estão ignorados e não rastreados.');
console.log('Nenhum caminho privado, artefato gerado ou padrão óbvio de credencial foi encontrado nos arquivos versionáveis.');
