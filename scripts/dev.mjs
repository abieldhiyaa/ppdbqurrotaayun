import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const isWindows = process.platform === 'win32';
const backendDir = path.join(rootDir, 'sot_backend', 'backend');

function runCommand(command, args, cwd = rootDir) {
  if (isWindows) {
    return spawn('cmd.exe', ['/c', command, ...args], {
      cwd,
      stdio: 'inherit',
    });
  }
  return spawn(command, args, {
    cwd,
    stdio: 'inherit',
  });
}

const backend = runCommand('node', ['src/server.js'], backendDir);
const frontend = runCommand('npm', ['run', 'dev:client'], rootDir);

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
