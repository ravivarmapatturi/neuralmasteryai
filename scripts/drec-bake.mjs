// Bakes the seeded deep-recommender training run for the drec lesson into src/lessons/three/learn/drecBaked.json.
// Usage: node scripts/drec-bake.mjs   (needs esbuild from node_modules; takes under a minute)
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'drec-'));
const out = join(dir, 'train.mjs');
await build({ entryPoints: ['src/lessons/three/learn/drecTrain.ts'], bundle: true, format: 'esm', platform: 'node', outfile: out });
const m = await import(out);
writeFileSync('src/lessons/three/learn/drecBaked.json', JSON.stringify(m.bake()));
console.log('baked');
