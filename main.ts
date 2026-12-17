// Twin Tales entrypoint (Node 22, standard library only).
// Copies the static game and its screenshots to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally), then writes
// dossier.json with the vendored make.fun library, unchanged.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Twin Tales ships exactly four screenshots, one per level, in name order.
const shippedFolders = ['game', 'screenshots'];

mkdirSync(out, { recursive: true });
for (const folder of shippedFolders) {
  cpSync(join(here, folder), join(out, folder), { recursive: true });
}

// The scorer's caps, as in the kit starter: text_max_bytes shapes the
// dossier bytes, the rest refuse what the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Twin Tales dossier written to', join(out, 'dossier.json'));
