// Emberfall Duels — make.fun entry builder.
// Copies the static game and its screenshots into the output directory,
// then writes dossier.json exactly the way the scorer rebuilds it.
import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const rootDir = import.meta.dirname;

mkdirSync(outDir, { recursive: true });
cpSync(join(rootDir, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(rootDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
// The caps above mirror the bounty gate exactly, so a local run fails
// in the same places the scorer would — no surprises after submit.
console.log('emberfall-duels: game + screenshots copied, dossier.json written to ' + outDir);
