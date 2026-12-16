import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const [compositionId, outputPath, ...extraArgs] = process.argv.slice(2);

if (!compositionId || !outputPath) {
  console.error(
    'Usage: node scripts/render.mjs <compositionId> <outputPath> [remotion render args...]'
  );
  process.exit(1);
}

const tmpDir = path.join(projectRoot, '.remotion', 'tmp');
fs.mkdirSync(tmpDir, { recursive: true });

const env = {
  ...process.env,
  TEMP: tmpDir,
  TMP: tmpDir,
};

const runStep = (args) => {
  const result = spawnSync('npx', args, {
    cwd: projectRoot,
    stdio: 'inherit',
    shell: process.platform === 'win32',
    env,
  });

  if (result.error) {
    console.error(result.error.message);
    process.exit(1);
  }

  if ((result.status ?? 0) !== 0) {
    process.exit(result.status ?? 1);
  }
};

// Step 1: Bundle sequentially first so Webpack/Tailwind doesn't contend with
// Remotion's 25s headless Chrome startup timeout.
runStep(['remotion', 'bundle', 'src/index.ts', '--out-dir', 'out/bundle']);

// Step 2: Render from the pre-built bundle with TEMP/TMP routed to D:.
runStep([
  'remotion',
  'render',
  'out/bundle',
  compositionId,
  outputPath,
  ...extraArgs,
]);
