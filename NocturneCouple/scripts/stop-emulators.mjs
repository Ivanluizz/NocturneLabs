import { spawnSync } from 'node:child_process';
import { readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const markerPath = path.join(process.env.LOCALAPPDATA ?? projectRoot, 'NocturneLabs', 'NocturneCouple', 'emulators.json');
let state;
try { state = JSON.parse(await readFile(markerPath, 'utf8')); }
catch (error) {
  if (error.code === 'ENOENT') { console.log('Nenhum processo iniciado pela tarefa NocturneCouple foi localizado.'); process.exit(0); }
  throw error;
}

const expectedScript = path.join(projectRoot, 'scripts', 'start-emulators.mjs');
if (state.projectId !== 'demo-nocturnecouple' || path.resolve(state.script) !== expectedScript || !Number.isInteger(state.pid) || state.pid < 1 || typeof state.creationTime !== 'string' || !/^\d{4}-\d\d-\d\dT[0-9:.]+Z$/.test(state.creationTime)) {
  throw new Error('O marcador não corresponde ao iniciador NocturneCouple; nada foi encerrado.');
}

const query = "$p=Get-CimInstance Win32_Process -Filter 'ProcessId=" + state.pid + "' -ErrorAction SilentlyContinue; if (-not $p) { [Console]::Write('MISSING') } elseif ($p.Name -eq 'node.exe' -and $p.CommandLine.Contains('start-emulators.mjs') -and $p.CreationDate.ToUniversalTime().ToString('o') -eq '" + state.creationTime + "') { [Console]::Write('MATCH') } else { [Console]::Write('MISMATCH') }";
const powershell = spawnSync('powershell.exe', ['-NoProfile', '-Command', query], { encoding: 'utf8', windowsHide: true });
if (powershell.error || powershell.status !== 0) throw new Error('Não foi possível validar a identidade do processo iniciador.');
if (powershell.stdout.trim() === 'MISSING') {
  await rm(markerPath, { force: true });
  console.log('O iniciador já terminou; nenhum outro processo foi tocado.');
  process.exit(0);
}
if (powershell.stdout.trim() !== 'MATCH') throw new Error('O processo não corresponde ao iniciador da tarefa; nada foi encerrado.');

const taskkill = path.join(process.env.WINDIR ?? 'C:\\Windows', 'System32', 'taskkill.exe');
const stopped = spawnSync(taskkill, ['/PID', String(state.pid), '/T', '/F'], { encoding: 'utf8', windowsHide: true });
if (stopped.error || stopped.status !== 0) throw new Error('Não foi possível encerrar a árvore de processos iniciada pela tarefa NocturneCouple.');
await rm(markerPath, { force: true });
console.log('Ambiente local NocturneCouple encerrado.');
