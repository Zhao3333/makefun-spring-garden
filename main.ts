import { chmodSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Deterministically copy plain files and directories from `srcDir` into `destDir`.
 * Skips dot-entries and writes fresh files with explicit 0o644/0o755 modes so
 * read-only /bot permissions never leak into /output.
 */
function copyReadableTree(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true, mode: 0o755 });
  const entries = readdirSync(srcDir, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .sort((a, b) => byCodeUnit(a.name, b.name));

  for (const entry of entries) {
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    const stat = lstatSync(srcPath);
    if (stat.isDirectory()) {
      copyReadableTree(srcPath, destPath);
      try {
        chmodSync(destPath, 0o755);
      } catch {
        // Ignore on Windows where POSIX bits are emulated.
      }
    } else if (stat.isFile()) {
      const bytes = readFileSync(srcPath);
      writeFileSync(destPath, bytes, { mode: 0o644 });
      try {
        chmodSync(destPath, 0o644);
      } catch {
        // Ignore on Windows where POSIX bits are emulated.
      }
    }
  }
}

function main(): void {
  mkdirSync(outputRoot, { recursive: true });

  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');

  copyReadableTree(gameSrc, join(outputRoot, 'game'));
  copyReadableTree(shotsSrc, join(outputRoot, 'screenshots'));

  const caps: DossierCaps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };

  try {
    const dossierBytes = buildDossier(outputRoot, caps);
    const dossierPath = join(outputRoot, 'dossier.json');
    writeFileSync(dossierPath, dossierBytes, { mode: 0o644 });
    try {
      chmodSync(dossierPath, 0o644);
    } catch {
      // Ignore on Windows where POSIX bits are emulated.
    }
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier validation failed (${err.limit ?? 'rule'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

main();
