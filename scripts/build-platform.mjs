import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const apps = [
  { dir: 'medguard-portal', mount: '' },
  { dir: 'medguard-health-profile', mount: 'profile' },
  { dir: 'medguard-ward', mount: 'ward' },
  { dir: 'medguard-ward-dashboard', mount: 'dashboard' },
  { dir: 'medguard-admin-console', mount: 'admin' },
];

for (const app of apps) {
  console.log(`\n=== Building ${app.dir} ===`);
  execFileSync(npmCmd, ['run', 'build'], {
    cwd: path.join(root, app.dir),
    stdio: 'inherit',
    shell: isWin,
  });
}

const outDir = path.join(root, 'dist');
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

for (const app of apps) {
  const src = path.join(root, app.dir, 'dist');
  const dest = app.mount ? path.join(outDir, app.mount) : outDir;
  fs.mkdirSync(dest, { recursive: true });
  fs.cpSync(src, dest, { recursive: true });
}

console.log('\nUnified MedGuard platform assembled in dist/');
