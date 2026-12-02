import { execFileSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

const checks = [
  { name: 'medguard-portal i18n', dir: 'medguard-portal', args: ['run', 'i18n'] },
  { name: 'medguard-health-profile i18n', dir: 'medguard-health-profile', args: ['run', 'i18n'] },
  { name: 'medguard-ward i18n', dir: 'medguard-ward', args: ['run', 'i18n', '--', '--strict'] },
  { name: 'medguard-ward selfcheck', dir: 'medguard-ward', args: ['run', 'check'] },
];

for (const c of checks) {
  console.log(`\n=== ${c.name} ===`);
  execFileSync(npmCmd, c.args, {
    cwd: path.join(root, c.dir),
    stdio: 'inherit',
    shell: isWin,
  });
}
