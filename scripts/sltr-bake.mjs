// Bakes the seeded learning-to-rank training run for the sltr lesson into src/lessons/three/learn/sltrBaked.json.
// Usage: node scripts/sltr-bake.mjs   (needs esbuild from node_modules; takes a few seconds)
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'sltr-'));
const out = join(dir, 'train.mjs');
// sltrTrain imports sltrStoryData, which imports the JSON being produced: stub it for the bake
await build({ entryPoints: ['src/lessons/three/learn/sltrTrain.ts'], bundle: true, format: 'esm', platform: 'node', outfile: out,
  plugins: [{ name: 'stub', setup(b) { b.onResolve({ filter: /sltrBaked\.json$/ }, () => ({ path: 'stub', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default {cfg:{nTrain:150,nTest:100,nDoc:20,keval:10},labelMix:[],ex:{bm25:[],mart:[]},test:{},train:{},pq:{mart:[0,0],bm25:[0,0],lambda:[0,0]},wPoint:[],wRank:[],wLam:[],curve:[],recall:[]}', loader: 'js' })); } }] });
const m = await import(out);
writeFileSync('src/lessons/three/learn/sltrBaked.json', JSON.stringify(m.bake()));
console.log('baked');
