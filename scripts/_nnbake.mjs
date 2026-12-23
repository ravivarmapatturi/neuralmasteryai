// Bakes the neural-network lesson numbers: real training (src/lessons/three/learn/nnCompute.ts) -> nnBaked.json.
import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
const out = process.argv[2] || '/tmp/nnbake.mjs';
await build({ entryPoints: ['src/lessons/three/learn/nnCompute.ts'], bundle: true, format: 'esm', outfile: out, logLevel: 'error' });
const m = await import(out);
const keep = ['ONE', 'SCAN', 'SCAN_BEST', 'COLLAPSE', 'NET2', 'NET2_SEED', 'MID', 'LRS', 'KNOBS', 'UNIV', 'OVER', 'OVER_X', 'OVER_Y', 'OVER_FLIP', 'OVER_TEST', 'SYM', 'BATCHES'];
const o = {};
for (const k of keep) o[k] = m[k];
const s = JSON.stringify(o, (_k, v) => (typeof v === 'number' ? +v.toFixed(4) : v));
writeFileSync('src/lessons/three/learn/nnBaked.json', s);
console.log('bytes', s.length);
