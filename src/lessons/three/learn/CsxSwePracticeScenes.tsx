/** Software engineering practice: observer callbacks, test-suite cost, a sampling profiler, and ddmin input reduction. */
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Ball, Bars, Curve, Plot2D, fp, type Frame } from '../mech';
import { Label } from '../parts';
import { Pills, Tile } from './CsxKit';
import { BIG_INPUT, GPU_MS, LOAD_MS, VAL_LOSS, ddmin, fails, runObservers, sampleProfile, stepTiming, suite, type Shape } from './CsxSwePracticeSim';

const LF: Frame = { ox: -3.8, oy: -0.2, sx: 7.2 / 8, sy: 2.0 / 0.5, xMin: 0, xMax: 8, yMin: 0.5, yMax: 1.0 };
const WHO_Y: Record<string, number> = { logger: -1.0, checkpoint: -1.45, 'early stop': -1.9 };
const WHO_C: Record<string, string> = { logger: '#64748b', checkpoint: '#16a34a', 'early stop': '#dc2626' };
function ObserverScene({ es }: { es: boolean }) {
  const t = useSceneTime();
  const r = runObservers(es);
  const ep = Math.min(r.epochsRun, Math.floor(t * 1.8) + 1);
  return (
    <group>
      <Plot2D f={LF} xTicks={[2, 4, 6, 8]} yTicks={[0.6, 0.8, 1.0]} yLabel="val loss" />
      <Curve f={LF} fn={(x) => VAL_LOSS[Math.min(7, Math.max(0, Math.round(x) - 1))]} from={1} to={ep} color="#2563eb" samples={(ep - 1) * 8 + 1} />
      {VAL_LOSS.slice(0, ep).map((v, i) => <Ball key={`v${i}`} position={fp(LF, i + 1, v, 0.05)} r={0.09} color="#2563eb" />)}
      {Object.keys(WHO_Y).map((w) => <Label key={w} position={[-4.5, WHO_Y[w], 0]} size={0.12} color={WHO_C[w]} anchorX="left">{w}</Label>)}
      {r.log.filter((e) => e.epoch <= ep).map((e, k) => (
        <Ball key={`e${k}`} position={[fp(LF, e.epoch, 0.5)[0], WHO_Y[e.who], 0]} r={0.12} color={WHO_C[e.who]} glow={e.who === 'early stop' ? 1 : 0} />
      ))}
      <Label position={[0.2, -2.35, 0]} size={0.14} color="#334155">{ep >= r.epochsRun ? (es ? `early stop fired at epoch ${r.stoppedAt}; best ${r.best} checkpointed at epoch 4` : `ran all ${r.epochsRun} epochs; best checkpoint ${r.best}`) : `epoch ${ep}: the loop only calls notify(event)`}</Label>
    </group>
  );
}
export function ObserverMovie() {
  const [es, setEs] = useState(false);
  return (
    <Movie3D key={String(es)} duration={5} camera={[0, 0.2, 9.6]} caption={() => 'The training loop emits on_epoch_end; subscribed callbacks react'}
      controls={<Pills label="Subscribers" options={['logger + checkpoint', '+ early stopping']} value={es ? '+ early stopping' : 'logger + checkpoint'} onChange={(v) => setEs(v !== 'logger + checkpoint')} />}>
      <ObserverScene es={es} />
    </Movie3D>
  );
}

function SuiteScene({ shape }: { shape: Shape }) {
  const t = useSceneTime();
  const s = suite(shape);
  return (
    <group>
      <Bars values={s.counts} labels={['unit', 'integration', 'e2e']} x={-2.4} y={-1.4} width={0.8} gap={0.45} maxH={2.8} scaleMax={400} colors={['#16a34a', '#f59e0b', '#dc2626']} grow={Math.min(1, t)} fmt={(v) => `${v} tests`} />
      <Label position={[-2.4, -2.05, 0]} size={0.13} color="#475569">number of tests</Label>
      <Bars values={s.secs} labels={['unit', 'integration', 'e2e']} x={2.4} y={-1.4} width={0.8} gap={0.45} maxH={2.8} scaleMax={2400} colors={['#16a34a', '#f59e0b', '#dc2626']} grow={seg(t, 0.6, 1.6)} fmt={(v) => `${v < 1 ? v.toFixed(1) : Math.round(v)} s`} />
      <Label position={[2.4, -2.05, 0]} size={0.13} color="#475569">seconds per run</Label>
      <Label position={[0, 2.0, 0]} size={0.16} color="#1e293b">{`${shape}: ${Math.round(s.total)} s per run, P(red from flakes alone) = ${(s.pFlakyRed * 100).toFixed(1)}%`}</Label>
    </group>
  );
}
export function SuiteMovie() {
  const [shape, setShape] = useState<Shape>('pyramid');
  return (
    <Movie3D key={shape} duration={2} camera={[0, 0.2, 9.6]} caption={() => 'Same feature, two test-suite shapes: run time and flaky-failure odds'}
      controls={<Pills label="Suite" options={['pyramid', 'inverted'] as Shape[]} value={shape} onChange={setShape} />}>
      <SuiteScene shape={shape} />
    </Movie3D>
  );
}

type ProfView = '40 samples' | '400 samples' | 'GPU, 0 workers' | 'GPU, 4 workers';
function ProfileScene({ view }: { view: ProfView }) {
  const t = useSceneTime();
  const g = seg(t, 0.2, 1.2);
  if (view.startsWith('GPU')) {
    const w = view === 'GPU, 0 workers' ? 0 : 4, s = stepTiming(w), sx = 7.6 / 300, x0 = -3.8;
    const steps = Math.floor(300 / s.step);
    return (
      <group>
        <Label position={[-4.5, 0.9, 0]} size={0.13} color="#ea580c" anchorX="left">CPU</Label>
        <Label position={[-4.5, -0.1, 0]} size={0.13} color="#2563eb" anchorX="left">GPU</Label>
        {Array.from({ length: steps }, (_, k) => {
          const gs = w === 0 ? k * s.step + LOAD_MS : k * s.step + (k === 0 ? LOAD_MS / w : 0);
          const ls = w === 0 ? k * s.step : k * s.step;
          return (
            <group key={`k${k}`} scale={[1, g, 1]}>
              <Tile x={x0 + (ls + (w ? LOAD_MS / w : LOAD_MS) / 2) * sx} y={0.6} w={(w ? LOAD_MS / w : LOAD_MS) * sx - 0.03} h={0.4} color="#fdba74" />
              <Tile x={x0 + (gs + GPU_MS / 2) * sx} y={-0.4} w={GPU_MS * sx - 0.03} h={0.4} color="#60a5fa" />
            </group>
          );
        })}
        <Label position={[0, -1.4, 0]} size={0.17} color="#1e293b">{`step ${s.step} ms → GPU busy ${(s.util * 100).toFixed(0)}% of the time`}</Label>
        <Label position={[0, -1.85, 0]} size={0.13} color="#475569">{w === 0 ? `load ${LOAD_MS} ms then compute ${GPU_MS} ms, one after the other` : `4 workers prefetch batches in parallel while the GPU computes`}</Label>
      </group>
    );
  }
  const p = sampleProfile(7, view === '40 samples' ? 25 : 2.5);
  const W = 8.4, x0 = -4.2;
  const share = (fn: string) => p.leaves.filter((l) => l.fn === fn || l.parent === fn).reduce((s, l) => s + l.estShare, 0);
  const rows: { fn: string; y: number; col: string }[][] = [
    [{ fn: 'train_step', y: -1.2, col: '#fca5a5' }],
    [{ fn: 'load_batch', y: -0.65, col: '#fdba74' }, { fn: 'forward', y: -0.65, col: '#fde68a' }, { fn: 'backward', y: -0.65, col: '#fde68a' }],
    [{ fn: 'json.loads', y: -0.1, col: '#fb923c' }, { fn: 'augment', y: -0.1, col: '#fdba74' }],
  ];
  return (
    <group scale={[1, g, 1]}>
      {rows.map((row, ri) => {
        let x = x0;
        return row.map((b) => {
          const w = (b.fn === 'train_step' ? 1 : share(b.fn)) * W;
          const cx = x + w / 2; x += w;
          return w > 0.02 ? <Tile key={`${ri}${b.fn}`} x={cx} y={b.y} w={w - 0.03} h={0.48} color={b.col} text={w > 0.9 ? `${b.fn} ${((w / W) * 100).toFixed(0)}%` : undefined} size={0.12} /> : null;
        });
      })}
      <Label position={[0, 1.2, 0]} size={0.15} color="#1e293b">{`${p.samples} stack samples; width = share of samples`}</Label>
      <Label position={[0, 0.8, 0]} size={0.13} color="#475569">{`true: json.loads ${(p.leaves[0].trueShare * 100).toFixed(0)}%, augment ${(p.leaves[1].trueShare * 100).toFixed(0)}%; estimated ${(p.leaves[0].estShare * 100).toFixed(0)}% and ${(p.leaves[1].estShare * 100).toFixed(1)}%`}</Label>
      <Label position={[0, -1.9, 0]} size={0.13} color="#475569">the hot spot is JSON parsing in the data path, not the model</Label>
    </group>
  );
}
export function ProfileMovie() {
  const [view, setView] = useState<ProfView>('40 samples');
  return (
    <Movie3D key={view} duration={1.6} camera={[0, 0.2, 9.6]} caption={() => 'Profile before optimizing: a sampled flame graph, then the GPU timeline'}
      controls={<Pills label="View" options={['40 samples', '400 samples', 'GPU, 0 workers', 'GPU, 4 workers'] as ProfView[]} value={view} onChange={setView} />}>
      <ProfileScene view={view} />
    </Movie3D>
  );
}

const fmtV = (v: number) => (Number.isNaN(v) ? 'NaN' : String(v));
function DdminScene() {
  const t = useSceneTime();
  const d = ddmin(BIG_INPUT);
  const n = Math.min(d.trail.length, Math.floor(t * 1.3) + 1);
  return (
    <group>
      {d.trail.slice(0, n).map((row, ri) => (
        <group key={`r${ri}`}>
          <Label position={[-4.5, 1.7 - ri * 0.55, 0]} size={0.12} color="#475569" anchorX="left">{`${row.length}`}</Label>
          {row.map((v, k) => (
            <Tile key={`c${ri}-${k}`} x={-3.9 + k * 0.5} y={1.7 - ri * 0.55} w={0.44} h={0.42} color={Number.isNaN(v) ? '#fca5a5' : v < 0 ? '#fdba74' : '#e2e8f0'} text={fmtV(v)} size={0.12} />
          ))}
        </group>
      ))}
      {n === d.trail.length && <Label position={[0, -2.25, 0]} size={0.15} color="#1e293b">{`minimal failing input [${d.minimal.map(fmtV).join(', ')}] after ${d.tests} test runs; still fails: ${fails(d.minimal)}`}</Label>}
    </group>
  );
}
export function DdminMovie() {
  return (
    <Movie3D duration={5.6} camera={[0, 0.2, 9.6]} caption={() => 'Shrinking a 16-value crash input: keep any half or complement that still fails'}>
      <DdminScene />
    </Movie3D>
  );
}
