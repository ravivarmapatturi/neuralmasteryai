// Precomputes the topic-modelling story data. Run: node scripts/gen-topic-story-data.mjs
import { writeSnapshot } from './lib/story-snapshot.mjs';
const dir = new URL('../src/lessons/three/learn/', import.meta.url).pathname;
await writeSnapshot({
  compute: dir + 'topicStoryCompute.ts', computeModule: './topicStoryCompute', out: dir + 'topicStoryData.generated.ts',
  script: 'scripts/gen-topic-story-data.mjs',
});
