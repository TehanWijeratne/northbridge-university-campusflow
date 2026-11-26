// Test launcher. On Windows a lower-case drive letter in the working directory ("d:\..." vs "D:\...")
// makes Vite load modules twice, which breaks Vitest ("failed to find the runner").
// We start Vitest in a child process whose cwd and paths use an upper-case drive letter.
import { spawnSync } from 'node:child_process';
import path from 'node:path';

const fix = (p) => (process.platform === 'win32' ? p.replace(/^[a-z](?=:)/, (c) => c.toUpperCase()) : p);
const cwd = fix(process.cwd());
const bin = fix(path.join(cwd, 'node_modules', 'vitest', 'vitest.mjs'));

const result = spawnSync(process.execPath, [bin, 'run', ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(result.status ?? 1);
