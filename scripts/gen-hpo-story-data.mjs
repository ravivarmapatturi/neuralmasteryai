// Precomputes the hyperparameter-optimisation story data. Run: node scripts/gen-hpo-story-data.mjs
import { writeSnapshot } from './lib/story-snapshot.mjs';
const dir = new URL('../src/lessons/three/learn/', import.meta.url).pathname;
await writeSnapshot({
  compute: dir + 'hpoStoryCompute.ts', computeModule: './hpoStoryCompute', out: dir + 'hpoStoryData.generated.ts',
  script: 'scripts/gen-hpo-story-data.mjs', skip: ['COMPUTE_MS'],
});
