import { spawnSync } from 'node:child_process';
import { copyFile, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dotnetLocal = path.join(process.env.LOCALAPPDATA ?? '', 'dotnet', 'dotnet.exe');
let dotnet = dotnetLocal;
if (!(await stat(dotnetLocal).catch(() => null))) {
  const found = spawnSync('where.exe', ['dotnet.exe'], { encoding: 'utf8', windowsHide: true });
  dotnet = (found.stdout ?? '').split(/\r?\n/).find(Boolean);
  if (!dotnet) throw new Error('SDK .NET 10 não encontrado no PATH.');
}
const solution = path.join(root, 'NocturneMacro.slnx');
const app = path.join(root, 'src', 'NocturneMacro.App', 'NocturneMacro.App.csproj');
const icon = path.join(root, 'assets', 'nocturne.ico');
if (!(await stat(icon).catch(() => null))) throw new Error('Ícone versionado do aplicativo não encontrado.');

function run(executable, args, label, cwd = root) {
  console.log('\n' + label);
  const result = spawnSync(executable, args, { cwd, stdio: 'inherit', windowsHide: true });
  if (result.error || result.status !== 0) throw new Error(label + ' falhou.');
}
run(dotnet, ['restore', solution], 'Restaurando dependências');
run(dotnet, ['build', solution, '--configuration', 'Release', '--no-restore'], 'Compilando Release');
run(dotnet, ['test', solution, '--configuration', 'Release', '--no-build'], 'Executando testes automatizados');

const artifacts = path.join(root, 'artifacts');
const stage = path.join(artifacts, 'release-stage-' + randomUUID().replaceAll('-', ''));
const release = path.join(root, 'release');
await mkdir(stage, { recursive: true });
await mkdir(release, { recursive: true });
run(dotnet, ['publish', app, '--configuration', 'Release', '--runtime', 'win-x64', '--self-contained', 'true', '--output', stage, '-p:PublishSingleFile=true', '-p:IncludeNativeLibrariesForSelfExtract=true', '-p:PublishTrimmed=false'], 'Publicando executável self-contained win-x64');

for (const notice of ['LICENSE.txt', 'ThirdPartyNotices.txt']) {
  const source = path.join(path.dirname(dotnet), notice);
  if (!(await stat(source).catch(() => null))) throw new Error('Aviso de licença .NET ausente: ' + notice);
  await copyFile(source, path.join(stage, notice));
}

const publishedExe = path.join(stage, 'NocturneMacro.App.exe');
const exe = path.join(stage, 'NocturneMacro.exe');
await copyFile(publishedExe, exe);
if ((await stat(exe)).size < 1024 * 1024) throw new Error('O executável publicado está menor do que o esperado.');
const readme = path.join(stage, 'LEIA-ME.txt');
await writeFile(readme, [
  'NOCTURNE MACRO — Windows x64', '',
  'Extraia o ZIP e abra NocturneMacro.exe. Não é necessário instalar .NET.', '',
  'F8: iniciar/interromper a operação selecionada.',
  'F9: parada de emergência; cancela e libera botões virtuais.',
  'F10: iniciar/finalizar gravação do mouse.',
  'A gravação começa imediatamente. Finalize pelo botão ou por F10.', '',
  'Se uma hotkey estiver ocupada, o aplicativo tenta Ctrl+Alt+F8/F9/F10.',
  'Os perfis ficam em %LOCALAPPDATA%\\NocturneMacro\\profiles.json.',
  'Use a aba Perfis para salvar, importar e exportar dados.', '',
  'Uma gravação termina automaticamente após 2 horas ou 150.000 eventos.',
  'O tempo depende do Windows. Diferenças de resolução, escala e layout podem afetar coordenadas gravadas.', ''
].join('\r\n'), 'utf8');

const zip = path.join(stage, 'NocturneMacro-Windows-x64.zip');
run('tar.exe', ['-a', '-c', '-f', zip, '-C', stage, 'NocturneMacro.exe', 'LEIA-ME.txt', 'LICENSE.txt', 'ThirdPartyNotices.txt'], 'Criando pacote ZIP');
const listing = spawnSync('tar.exe', ['-t', '-f', zip], { encoding: 'utf8', windowsHide: true });
const entries = (listing.stdout ?? '').split(/\r?\n/).filter(Boolean).sort();
if (listing.error || listing.status !== 0 || entries.join('|') !== 'LEIA-ME.txt|LICENSE.txt|NocturneMacro.exe|ThirdPartyNotices.txt') throw new Error('O pacote ZIP contém arquivos ausentes ou inesperados.');
const verifyDir = path.join(artifacts, 'release-verify-' + randomUUID().replaceAll('-', ''));
await mkdir(verifyDir, { recursive: true });
run('tar.exe', ['-x', '-f', zip, '-C', verifyDir], 'Extraindo e validando o pacote ZIP');
for (const name of entries) {
  if (!(await stat(path.join(verifyDir, name)).catch(() => null))) throw new Error('O pacote não pôde ser extraído integralmente: ' + name);
}

const releaseExe = path.join(release, 'NocturneMacro.exe');
const releaseZip = path.join(release, 'NocturneMacro-Windows-x64.zip');
await copyFile(exe, releaseExe);
await copyFile(zip, releaseZip);
const crypto = await import('node:crypto');
const hash = crypto.createHash('sha256').update(await readFile(releaseExe)).digest('hex').toUpperCase();
console.log('\nExecutável: ' + releaseExe + ' (' + ((await stat(releaseExe)).size / 1024 / 1024).toFixed(2) + ' MB)');
console.log('ZIP:        ' + releaseZip + ' (' + ((await stat(releaseZip)).size / 1024 / 1024).toFixed(2) + ' MB)');
console.log('SHA-256:    ' + hash);
