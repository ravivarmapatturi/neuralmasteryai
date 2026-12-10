/**
 * The build list, computed: (1) BPE learning its first 6 merges on a 10-word corpus, token count falling; (2) softmax over
 * 8 keys with and without the 1/√d_k scale at d = 4, 64, 512.
 */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { MsrBars } from './MsrDraw';
import { Pills } from './ml1Plot';
import { miscAttnPeak, miscAttnRow, miscBpe } from './MiscBuildMath';

function BpeScene() {
  const t = useSceneTime();
  const b = miscBpe(), k = Math.min(b.merges.length, Math.floor(seg(t, 0.3, 5.5) * (b.merges.length + 1)));
  const counts = [b.start, ...b.merges.map((m) => m.tokens)];
  return (
    <group>
      <MsrBars b={{ x0: -4.2, y0: -1.6, w: 4.2, h: 3.2, xr: [0, 7], yr: [0, 55] }} vals={counts.map((c, i) => (i <= k ? c : 0))}
        colors={counts.map((_, i) => (i === k ? '#dc2626' : '#2563eb'))} labels={counts.map((_, i) => String(i))} tops={counts.map((c, i) => (i <= k ? String(c) : ''))}
        title="tokens in the corpus" xl="merges learned" />
      <Label position={[2.5, 1.8, 0]} size={0.12} color="#475569">corpus: low ×3, lower, lowest, newer ×2, wider, new ×2</Label>
      {b.merges.slice(0, k).map((m, i) => (
        <Label key={`bm${i}`} position={[2.5, 1.3 - i * 0.36, 0]} size={0.13} color={i === k - 1 ? '#dc2626' : '#0f172a'}>{`merge ${i + 1}: ${m.pair}  (seen ${m.count}×)`}</Label>
      ))}
      {k === b.merges.length && <Label position={[2.5, -1.2, 0]} size={0.12} color="#16a34a">{`"newer" is now: ${b.final[5].join(' ')}`}</Label>}
    </group>
  );
}
export function MiscBpeMovie() {
  return (
    <Movie3D duration={6} camera={[0, 0.2, 9.6]} caption={() => 'Count adjacent pairs, merge the most frequent, repeat until the vocabulary is big enough'}>
      <BpeScene />
    </Movie3D>
  );
}

const DS = [4, 64, 512];
function AttnScene({ d, scaled }: { d: number; scaled: boolean }) {
  const t = useSceneTime();
  const w = miscAttnRow(d, scaled), g = seg(t, 0.2, 2), peak = miscAttnPeak(d, scaled);
  return (
    <group>
      <MsrBars b={{ x0: -4.2, y0: -1.6, w: 4.6, h: 3.2, xr: [0, 8], yr: [0, 1] }} vals={w.map((x) => x * g)} colors="#a855f7"
        labels={w.map((_, i) => `k${i + 1}`)} tops={w.map((x) => x.toFixed(2))} title="softmax weights of one query over 8 keys" />
      <Label position={[2.8, 1.3, 0]} size={0.14} color="#0f172a">{`d_k = ${d}, ${scaled ? 'scaled by 1/√d_k' : 'unscaled'}`}</Label>
      <Label position={[2.8, 0.8, 0]} size={0.13} color="#334155">{`q·k variance ≈ ${scaled ? 1 : d}`}</Label>
      <Label position={[2.8, 0.2, 0]} size={0.13} color={peak > 0.7 ? '#dc2626' : '#16a34a'}>{`mean top weight (400 trials): ${peak.toFixed(3)}`}</Label>
      <Label position={[2.8, -0.3, 0]} size={0.12} color="#475569">{peak > 0.7 ? 'near one-hot: gradients vanish' : 'soft: every key gets gradient'}</Label>
    </group>
  );
}
export function MiscAttnScaleMovie() {
  const [d, setD] = useState<number>(512);
  const [sc, setSc] = useState(false);
  return (
    <Movie3D key={`${d}${sc}`} duration={2.6} camera={[0, 0.2, 9.6]} caption={() => 'Dot products grow with dimension; dividing by √d_k keeps softmax soft'}
      controls={<>
        <Pills label="d_k" opts={DS} value={d} set={setD} name={(v) => String(v)} />
        <Pills label="Scale" opts={['off', 'on']} value={sc ? 'on' : 'off'} set={(v) => setSc(v === 'on')} name={(v) => (v === 'on' ? '÷ √d_k' : 'none')} />
      </>}>
      <AttnScene d={d} scaled={sc} />
    </Movie3D>
  );
}
