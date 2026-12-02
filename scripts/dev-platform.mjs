import { spawn } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const services = [
  { name: 'profile', dir: 'medguard-health-profile', port: 5174 },
  { name: 'ward', dir: 'medguard-ward', port: 5175 },
  { name: 'dashboard', dir: 'medguard-ward-dashboard', port: 5176 },
  { name: 'admin', dir: 'medguard-admin-console', port: 5177 },
  { name: 'portal', dir: 'medguard-portal', port: 5173 },
];

const children = [];

for (const svc of services) {
  const args = ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(svc.port), '--strictPort'];
  const child = spawn(npmCmd, args, {
    cwd: path.join(root, svc.dir),
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin,
  });
  child.stdout.on('data', (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (line.trim()) process.stdout.write(`[${svc.name}] ${line}\n`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of String(chunk).split(/\r?\n/)) {
      if (line.trim()) process.stderr.write(`[${svc.name}] ${line}\n`);
    }
  });
  children.push(child);
}

console.log('\nMedGuard Platform Dev Gateway starting at http://127.0.0.1:5173/\n  /          -> Landing & Role Portal\n  /profile/  -> Health Profile\n  /ward/     -> MedGuard Ward\n  /dashboard/-> Ward Dashboard\n  /admin/    -> Admin Console\n');

const shutdown = () => {
  for (const ch of children) {
    try {
      ch.kill();
    } catch {
      /* ignore */
    }
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
