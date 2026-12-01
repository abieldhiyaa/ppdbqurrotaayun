import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const serverDir = path.join(rootDir, 'server');

const isWindows = process.platform === 'win32';

function runNpm(args, cwd) {
  if (isWindows) {
    return spawn('cmd.exe', ['/c', 'npm', ...args], {
      cwd,
      stdio: 'inherit',
    });
  }
  return spawn('npm', args, {
    cwd,
    stdio: 'inherit',
  });
}

const backend = runNpm(['start'], serverDir);
const frontend = runNpm(['run', 'dev:client'], rootDir);

function shutdown(code = 0) {
  if (!backend.killed) backend.kill();
  if (!frontend.killed) frontend.kill();
  process.exit(code);
}

backend.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`Backend server berhenti dengan kode ${code}`);
  }
});

frontend.on('exit', (code) => {
  shutdown(code || 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
