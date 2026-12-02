import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const archives = process.argv.slice(2);
if (archives.length < 1 || archives.length > 2) {
  throw new Error('Usage: bun run build:sites:release <live Sites archive> [one older Sites archive]');
}

const temporary = mkdtempSync(path.join(tmpdir(), 'draftopus-release-'));
try {
  const previousWorkers = archives.map((archive, index) => {
    const workerPath = path.join(temporary, index + '.js');
    const worker = execFileSync('tar', ['-xOf', path.resolve(archive), 'dist/server/index.js'], { maxBuffer: 32 * 1024 * 1024 });
    writeFileSync(workerPath, worker);
    return workerPath;
  });
  const options = {
    stdio: 'inherit',
    env: { ...process.env, KATCHAMAK_PREVIOUS_SITES_WORKER: previousWorkers.join(path.delimiter) },
  };
  execFileSync(process.execPath, ['scripts/run-target.mjs', 'sites', 'scripts/build-project.mjs'], options);
  execFileSync(process.execPath, ['scripts/check-sites-build.mjs'], options);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
