import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
const prepareOnly = args.includes('--prepare-only');
const forwardedArgs = args.filter((arg) => arg !== '--prepare-only');

const TRACK_FILE = 'Calculus_of_Motion.mp3';
const STUDIO_CACHE_FILE = 'Calculus_of_Motion.studio.txt';

/**
 * Mirrors public/Calculus_of_Motion.mp3 as base64 in a .txt file so Remotion
 * Studio serves it as text/plain instead of audio/mpeg, preventing browser
 * download managers (IDM/FDM) from hijacking localhost audio playback.
 */
function syncStudioAudioCache() {
  const publicDir = path.join(projectRoot, 'public');
  const mp3Path = path.join(publicDir, TRACK_FILE);
  const txtPath = path.join(publicDir, STUDIO_CACHE_FILE);

  if (!fs.existsSync(mp3Path)) {
    return;
  }

  const mp3Stat = fs.statSync(mp3Path);
  const txtExists = fs.existsSync(txtPath);
  const txtStat = txtExists ? fs.statSync(txtPath) : null;

  if (!txtStat || txtStat.mtimeMs < mp3Stat.mtimeMs) {
    const base64Audio = fs.readFileSync(mp3Path).toString('base64');
    fs.writeFileSync(txtPath, base64Audio, 'utf8');
    console.log(
      `[studio] Synced ${STUDIO_CACHE_FILE} (${Math.round(base64Audio.length / 1024)} KB) from ${TRACK_FILE}`
    );
  }
}

syncStudioAudioCache();

if (prepareOnly) {
  process.exit(0);
}

const tmpDir = path.join(projectRoot, '.remotion', 'tmp');
fs.mkdirSync(tmpDir, { recursive: true });

const remotionCliPath = path.join(
  projectRoot,
  'node_modules',
  '@remotion',
  'cli',
  'remotion-cli.js'
);

const result = spawnSync(
  process.execPath,
  [remotionCliPath, 'studio', 'src/index.ts', ...forwardedArgs],
  {
    cwd: projectRoot,
    stdio: 'inherit',
    env: {
      ...process.env,
      TEMP: tmpDir,
      TMP: tmpDir,
    },
  }
);

if (result.error) {
  console.error(result.error.message);
  process.exit(1);
}

process.exit(result.status ?? 0);
