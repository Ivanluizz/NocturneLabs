import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const local = process.env.LOCALAPPDATA ?? '';
const app = process.env.APPDATA ?? '';
const toolRoot = path.join(local, 'Programs', 'NocturneLabs', 'toolchain');
const nodeRoot = path.join(toolRoot, 'Node', 'node-v24.23.0-win-x64');
const env = { ...process.env, PATH: [path.join(local, 'dotnet'), path.join(toolRoot, 'Java', 'jdk-21.0.13.1+2', 'bin'), nodeRoot, path.join(app, 'npm'), path.join(toolRoot, 'GCM'), path.join(toolRoot, 'Git', 'cmd'), process.env.PATH].join(path.delimiter) };
function locate(preferred, command) {
  if (preferred && existsSync(preferred)) return preferred;
  const found = spawnSync('where.exe', [command], { encoding: 'utf8', env, windowsHide: true });
  return (found.stdout ?? '').split(/\r?\n/).find(Boolean) ?? command;
}
function run(executable, args) {
  if (/\.cmd$/i.test(executable)) return spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', path.basename(executable) + ' ' + args.join(' ')], { encoding: 'utf8', env, windowsHide: true });
  return spawnSync(executable, args, { encoding: 'utf8', env, windowsHide: true });
}
const dotnetExe = locate(path.join(local, 'dotnet', 'dotnet.exe'), 'dotnet.exe');
const checks = [
  ['Git', locate(path.join(toolRoot, 'Git', 'cmd', 'git.exe'), 'git.exe'), ['--version']],
  ['Node.js', locate(path.join(nodeRoot, 'node.exe'), 'node.exe'), ['--version']],
  ['npm', locate(path.join(nodeRoot, 'npm.cmd'), 'npm.cmd'), ['--version']],
  ['Firebase CLI', locate(path.join(nodeRoot, 'firebase.cmd'), 'firebase.cmd'), ['--version']],
  ['Java', locate(path.join(toolRoot, 'Java', 'jdk-21.0.13.1+2', 'bin', 'java.exe'), 'java.exe'), ['-version']],
  ['.NET SDK', dotnetExe, ['--version']],
  ['VS Code', locate(null, 'code.cmd'), ['--version']]
];
let failed = false;
for (const [label, executable, args] of checks) {
  const result = run(executable, args);
  const output = [result.stdout, result.stderr].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  console.log(label + ': ' + (result.error ? 'indisponível' : output));
  if (result.error || result.status !== 0) failed = true;
}
const sdks = run(dotnetExe, ['--list-sdks']);
const sdk10 = (sdks.stdout ?? '').split(/\r?\n/).filter((line) => /^10\./.test(line));
if (!sdk10.length) failed = true;
else console.log('SDK .NET 10: ' + sdk10.join(', '));
const codeExe = locate(null, 'code.cmd');
const extensions = run(codeExe, ['--list-extensions']);
if (extensions.error || extensions.status !== 0 || !(extensions.stdout ?? '').split(/\r?\n/).some((line) => line.trim().toLowerCase() === 'openai.chatgpt')) {
  console.log('Codex para VS Code: extensão openai.chatgpt não encontrada.');
  failed = true;
} else console.log('Codex para VS Code: extensão instalada.');
if (failed) process.exitCode = 1;
