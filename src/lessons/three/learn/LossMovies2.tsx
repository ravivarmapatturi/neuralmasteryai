/**
 * Loss-function story movies, part 2: log loss, softmax + cross-entropy, why cross-entropy beats squared error,
 * label smoothing, imbalance (class weights, focal loss). Numbers: lossStoryData.ts.
 */
import {
  Axes, C, CX, Curve, DataCard, Dot, Label, R, Seg, Story, bx, by, ease, f2, f3, lerp, seg, sp, useSceneTime, BLANK, type Bx,
} from './LossKit';
import {
  BCE, BCE_ONE, CLASSES, EMAILS, EPS, FOCAL_EX, GAMMA, GAPS, IMB, LOGITS, NLP_PTS, ONE_SIG, RACE, SM, SMOOTH, TRUE_K, focal, gCE, gSE, nl, sigm,
} from './lossStoryData';

const T = (t: number, a: number, b: number) => ease(seg(t, a, b));
const BIG: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 1], yr: [0, 5] };
const col = (i: number) => [C.org, C.blu, C.vio][i];

/* ================= 5. binary cross-entropy / log loss ================= */
type BceK = 'one' | 'curve' | 'all';
function BceScene({ k }: { k: BceK }) {
  const t = useSceneTime();
  const curve = <Curve b={BIG} f={(x) => nl(Math.max(x, 1e-4))} from={0.008} to={1} color={C.slate} width={2.6} />;
  if (k === 'one') {
    const a = T(t, 0.6, 1.8), b = T(t, 3.0, 4.2), p1 = 0.8, p2 = 0.2;
    return (
      <group>
        <Axes b={BIG} title="cost of the probability given to the TRUE answer" xl="probability of the true answer" yl="−ln p" xt={[0, 0.2, 0.4, 0.6, 0.8, 1]} yt={[0, 1, 2, 3, 4, 5]}>
          {curve}
          {a > 0 && <Seg a={[bx(BIG, p1), BIG.y0]} b={[bx(BIG, p1), lerp(BIG.y0, by(BIG, nl(p1)), a)]} color={C.grn} width={2} dashed z={0.08} />}
          {a > 0.9 && <Dot p={[bx(BIG, p1), by(BIG, nl(p1))]} r={0.09} color={C.grn} z={0.12} />}
          {b > 0 && <Seg a={[bx(BIG, p2), BIG.y0]} b={[bx(BIG, p2), lerp(BIG.y0, by(BIG, nl(p2)), b)]} color={C.red} width={2} dashed z={0.08} />}
          {b > 0.9 && <Dot p={[bx(BIG, p2), by(BIG, nl(p2))]} r={0.09} color={C.red} z={0.12} />}
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="one email: p(spam) = 0.8" rows={[
          a > 0.2 ? <>{'it IS spam: p(true) = '}{sp(C.grn, '0.8')}</> : 'model: p(spam) = 0.8',
          a > 0.9 ? <>{'  −ln 0.8 = '}{sp(C.grn, f3(BCE_ONE.y1))}{'  small'}</> : BLANK,
          b > 0.2 ? <>{'it is NOT: p(true) = 1−0.8 = '}{sp(C.red, '0.2')}</> : BLANK,
          b > 0.9 ? <>{'  −ln 0.2 = '}{sp(C.red, f2(BCE_ONE.y0))}{'  big'}</> : BLANK]} />
      </group>
    );
  }
  if (k === 'curve') {
    const g = T(t, 0.4, 4.4);
    return (
      <group>
        <Axes b={BIG} title="confidently wrong costs a lot" xl="probability of the true answer" yl="−ln p" xt={[0, 0.2, 0.4, 0.6, 0.8, 1]} yt={[0, 1, 2, 3, 4, 5]}>
          <Curve b={BIG} f={(x) => nl(Math.max(x, 1e-4))} from={0.008} to={lerp(0.008, 1, g)} color={C.slate} width={2.6} />
          {NLP_PTS.map((q, i) => (T(t, 0.8 + i * 0.9, 1.6 + i * 0.9) > 0.9 ? <Dot key={q.p} p={[bx(BIG, q.p), by(BIG, q.l)]} r={0.08} color={C.red} z={0.12} /> : null))}
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title="p(true) → cost −ln p" rows={NLP_PTS.map((q, i) => (t > 1.6 + i * 0.9 ? `p = ${q.p.toFixed(2)}   cost ${q.l.toFixed(2)}` : `p = ${q.p.toFixed(2)}   ·`)).concat([t > 5 ? 'p = 1 costs nothing' : BLANK, t > 5 ? 'p → 0 costs without limit' : BLANK])} />
      </group>
    );
  }
  const EB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 6], yr: [0, 2.5] };
  const g = T(t, 0.5, 2.8), m = T(t, 3.2, 4.4);
  return (
    <group>
      <Axes b={EB} title="the cost of each of six emails" xl="email" yl="−ln p(true)" yt={[0, 0.5, 1, 1.5, 2]}>
        {EMAILS.map((e, i) => (
          <group key={e.id}>
            <R x={bx(EB, i + 0.5) - 0.3} y={EB.y0} w={0.6} h={(e.loss / 2.5) * EB.h * g} color={e.y ? C.org : C.blu} opacity={0.85} z={0.05} />
            <Label position={[bx(EB, i + 0.5), EB.y0 - 0.17, 0.1]} size={0.12} color={C.ink}>{`${e.id} ${e.y ? 'spam' : 'ham'}`}</Label>
            {g > 0.9 && <Label position={[bx(EB, i + 0.5), by(EB, e.loss) + 0.15, 0.1]} size={0.12} color={C.ink}>{f2(e.loss)}</Label>}
          </group>
        ))}
        {m > 0 && <Seg a={[EB.x0, by(EB, BCE)]} b={[EB.x0 + EB.w, by(EB, BCE)]} color={C.red} width={2} dashed z={0.09} />}
      </Axes>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title="log loss over the inbox" rows={[
        'A 0.90→0.11  B 0.60→0.51',
        'C 0.20→1.61  D 0.90→0.11',
        'E 0.60→0.51  F 0.15→1.90',
        m > 0.5 ? <>{'mean of the six = '}{sp(C.red, f3(BCE))}</> : BLANK,
        m > 0.5 ? 'this mean is the log loss' : BLANK]} />
    </group>
  );
}
export function BceMovie() {
  return (
    <Story<BceK> order={['one', 'curve', 'all']} dur={{ one: 5.4, curve: 6.0, all: 5.4 }}
      cap={{ one: '1 · One email: cost = −ln p of the truth', curve: '2 · Right and sure is cheap, wrong and sure is huge', all: '3 · Average over the inbox: the log loss' }}
      names={{ one: '1 one email', curve: '2 the curve', all: '3 whole inbox' }} render={(k) => <BceScene k={k} />} />
  );
}

/* ================= 6. softmax + cross-entropy on one example ================= */
type SmK = 'logits' | 'exp' | 'norm' | 'loss';
const STX = (i: number) => -4.75 + i * 1.62; // left edge of stage i
const SY = -1.15;
function SmScene({ k }: { k: SmK }) {
  const t = useSceneTime(), lv = ['logits', 'exp', 'norm', 'loss'].indexOf(k);
  const g = T(t, 0.5, 1.8);
  const grow = (i: number) => (i < lv ? 1 : i === lv ? g : 0);
  const stage = (i: number, title: string, vals: number[], scale: number, fmt: (v: number) => string) => (
    <group key={i}>
      <Label position={[STX(i) + 0.7, 1.45, 0.1]} size={0.12} color={C.ink}>{title}</Label>
      {vals.map((v, j) => (
        <group key={j}>
          <R x={STX(i) + 0.08 + j * 0.45} y={SY} w={0.36} h={Math.abs(v) * scale * grow(i)} color={col(j)} opacity={j === TRUE_K ? 0.95 : 0.55} z={0.05} />
          {grow(i) > 0.9 && <Label position={[STX(i) + 0.26 + j * 0.45, SY + v * scale + 0.14, 0.1]} size={0.1} color={C.ink}>{fmt(v)}</Label>}
          <Label position={[STX(i) + 0.26 + j * 0.45, SY - 0.17, 0.1]} size={0.1} color={C.slate}>{CLASSES[j]}</Label>
        </group>
      ))}
    </group>
  );
  return (
    <group>
      <mesh position={[-1.9, 0.1, -0.04]}><planeGeometry args={[6.6, 3.5]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      {stage(0, '1 scores z', LOGITS, 0.5, (v) => v.toFixed(1))}
      {stage(1, '2 e^z', SM.ex, 0.22, (v) => v.toFixed(2))}
      {stage(2, '3 ÷ 11.21', SM.p, 2.4, (v) => v.toFixed(3))}
      <Label position={[STX(3) + 0.7, 1.45, 0.1]} size={0.12} color={C.ink}>4 −ln p(dog)</Label>
      <R x={STX(3) + 0.3} y={SY} w={0.5} h={SM.loss * 0.9 * grow(3)} color={C.red} opacity={0.9} z={0.05} />
      {grow(3) > 0.9 && <Label position={[STX(3) + 0.55, SY + SM.loss * 0.9 + 0.14, 0.1]} size={0.1} color={C.ink}>{SM.loss.toFixed(2)}</Label>}
      <Label position={[STX(3) + 0.55, SY - 0.17, 0.1]} size={0.1} color={C.slate}>dog</Label>
      {lv >= 1 && <Label position={[STX(1) - 0.15, SY + 0.7, 0.1]} size={0.2} color={C.slate}>→</Label>}
      <DataCard position={[CX + 0.2, 0.4, 0]} tone="rose" title={k === 'logits' ? 'the model’s raw scores' : k === 'exp' ? 'make them positive' : k === 'norm' ? 'make them add to 1' : 'cost of the true class'} rows={
        k === 'logits' ? ['cat 2.0   dog 1.0   bird 0.1', 'the photo is really a DOG', 'but the model prefers cat', 'scores can be any number']
          : k === 'exp' ? SM.ex.map((v, i) => `e^${LOGITS[i].toFixed(1)} = ${v.toFixed(2)}   ${CLASSES[i]}`).concat('all positive now')
            : k === 'norm' ? [`sum = ${SM.s.toFixed(2)}`].concat(SM.ex.map((v, i) => `${v.toFixed(2)} ÷ ${SM.s.toFixed(2)} = ${SM.p[i].toFixed(3)}`), 'they add up to 1.000')
              : [<>{'true class: '}{sp(C.blu, 'dog')}</>, <>{'p(dog) = '}{sp(C.blu, SM.p[1].toFixed(3))}</>, <>{'loss = −ln 0.242 = '}{sp(C.red, f2(SM.loss))}</>, `had p(dog) been 0.9: ${f2(nl(0.9))}`]} />
    </group>
  );
}
export function SoftmaxMovie() {
  return (
    <Story<SmK> order={['logits', 'exp', 'norm', 'loss']} dur={{ logits: 3.6, exp: 4.4, norm: 4.6, loss: 4.4 }}
      cap={{ logits: '1 · The network ends in raw scores, one per class', exp: '2 · Exponentiate: every score becomes positive', norm: '3 · Divide by the sum: probabilities', loss: '4 · Loss = −ln of the probability of the TRUE class' }}
      names={{ logits: '1 scores', exp: '2 exp', norm: '3 normalise', loss: '4 −ln p' }} render={(k) => <SmScene k={k} />} />
  );
}

/* ================= 7. why classifiers use cross-entropy ================= */
type CeK = 'one' | 'grad' | 'race';
function CeScene({ k }: { k: CeK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const SB: Bx = { x0: -4.9, y0: -1.6, w: 5.2, h: 3.2, xr: [-8, 8], yr: [0, 1] };
    const a = T(t, 0.5, 1.5), b = T(t, 2.4, 3.6), sc = 1.0;
    return (
      <group>
        <Axes b={SB} title="true label = 1, but the logit is −6" xl="logit z" yl="p = sigmoid(z)" xt={[-8, -4, 0, 4, 8]} yt={[0, 0.5, 1]}>
          <Curve b={SB} f={sigm} color={C.slate} width={2.4} />
          {a > 0.5 && <Dot p={[bx(SB, -6), by(SB, ONE_SIG.p)]} r={0.09} color={C.red} z={0.12} />}
          {a > 0.5 && <Label position={[bx(SB, -6) + 0.1, by(SB, ONE_SIG.p) + 0.3, 0.1]} size={0.12} color={C.red}>p = 0.0025</Label>}
        </Axes>
        <R x={1.55} y={-1.6} w={0.45} h={sc * Math.abs(ONE_SIG.gce) * b} color={C.blu} opacity={0.85} z={0.05} />
        <R x={2.45} y={-1.6} w={0.45} h={sc * Math.abs(ONE_SIG.gse) * b + 0.012} color={C.red} opacity={0.85} z={0.05} />
        <Label position={[1.77, -1.8, 0.1]} size={0.12} color={C.blu}>cross-ent.</Label>
        <Label position={[2.8, -1.8, 0.1]} size={0.12} color={C.red}>squared</Label>
        {b > 0.9 && <Label position={[1.77, -1.6 + sc * 0.9975 + 0.15, 0.1]} size={0.12} color={C.blu}>{Math.abs(ONE_SIG.gce).toFixed(4)}</Label>}
        {b > 0.9 && <Label position={[2.67, -1.45, 0.1]} size={0.12} color={C.red}>{Math.abs(ONE_SIG.gse).toFixed(4)}</Label>}
        <DataCard position={[CX + 0.25, 0.95, 0]} tone="rose" title="push on the logit, p = 0.0025" rows={[
          <>{'cross-entropy  p − y'}</>,
          <>{'  = 0.0025 − 1 = '}{sp(C.blu, ONE_SIG.gce.toFixed(4))}</>,
          b > 0.2 ? <>{'squared  2(p−y)·p(1−p)'}</> : BLANK,
          b > 0.2 ? <>{'  = 2·(−0.9975)·0.0025 = '}{sp(C.red, ONE_SIG.gse.toFixed(4))}</> : BLANK,
          b > 0.9 ? `about ${Math.round(Math.abs(ONE_SIG.gce / ONE_SIG.gse))}× weaker` : BLANK]} />
      </group>
    );
  }
  if (k === 'grad') {
    const GB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [-8, 4], yr: [0, 1] };
    const z = lerp(-7.5, 3.5, ease(seg(t, 0.4, 5.0)));
    return (
      <group>
        <Axes b={GB} title="size of the push against the logit (true label 1)" xl="logit z" yl="|push|" xt={[-8, -6, -4, -2, 0, 2, 4]} yt={[0, 0.5, 1]}>
          <Curve b={GB} f={(x) => Math.abs(gCE(x))} color={C.blu} width={2.8} />
          <Curve b={GB} f={(x) => Math.abs(gSE(x))} color={C.red} width={2.8} />
          <Seg a={[bx(GB, z), GB.y0]} b={[bx(GB, z), GB.y0 + GB.h]} color={C.slate} width={1.2} dashed z={0.06} />
          <Dot p={[bx(GB, z), by(GB, Math.abs(gCE(z)))]} r={0.075} color={C.blu} z={0.12} />
          <Dot p={[bx(GB, z), by(GB, Math.abs(gSE(z)))]} r={0.075} color={C.red} z={0.12} />
          <Label position={[bx(GB, -6.2), by(GB, 0.55), 0.1]} size={0.12} color={C.slate}>confidently wrong</Label>
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`logit z = ${z.toFixed(1)}`} rows={[
          <>{'cross-entropy push '}{sp(C.blu, Math.abs(gCE(z)).toFixed(3))}</>, <>{'squared-error push '}{sp(C.red, Math.abs(gSE(z)).toFixed(3))}</>,
          'squared error goes quiet at', 'both ends of the sigmoid;', 'cross-entropy only when right']} />
      </group>
    );
  }
  const RB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 40], yr: [0, 1] };
  const n = Math.min(40, Math.floor(lerp(0, 40, ease(seg(t, 0.4, 5.2)))));
  return (
    <group>
      <Axes b={RB} title="both start at logit −6, same step size, 40 steps" xl="training step" yl="p(true class)" xt={[0, 10, 20, 30, 40]} yt={[0, 0.5, 1]}>
        {n > 0 && <Curve b={RB} f={(x) => RACE.pce[Math.round(x)]} from={0} to={n} n={n} color={C.blu} width={3} />}
        {n > 0 && <Curve b={RB} f={(x) => RACE.pse[Math.round(x)]} from={0} to={n} n={n} color={C.red} width={3} />}
        <Dot p={[bx(RB, n), by(RB, RACE.pce[n])]} r={0.08} color={C.blu} z={0.12} />
        <Dot p={[bx(RB, n), by(RB, RACE.pse[n])]} r={0.08} color={C.red} z={0.12} />
      </Axes>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title={`after ${n} steps`} rows={[
        <>{'cross-entropy p = '}{sp(C.blu, RACE.pce[n].toFixed(3))}</>, <>{'squared error  p = '}{sp(C.red, RACE.pse[n].toFixed(3))}</>,
        n >= 40 ? `cross-entropy passes 0.9 at step ${RACE.firstCE}` : BLANK, n >= 40 ? 'squared error is still stuck' : BLANK]} />
    </group>
  );
}
export function CeVsMseMovie() {
  return (
    <Story<CeK> order={['one', 'grad', 'race']} dur={{ one: 5.2, grad: 5.8, race: 6.0 }}
      cap={{ one: '1 · A confidently wrong example: how hard is the push?', grad: '2 · Squared error goes quiet when it is most needed', race: '3 · Train both: one learns, one stalls' }}
      names={{ one: '1 one example', grad: '2 push size', race: '3 training race' }} render={(k) => <CeScene k={k} />} />
  );
}

/* ================= 8. label smoothing ================= */
type LsK = 'targets' | 'loss' | 'gap';
function LsScene({ k }: { k: LsK }) {
  const t = useSceneTime();
  if (k === 'gap') {
    const GB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 200], yr: [0, 7] };
    const n = Math.floor(lerp(0, 200, ease(seg(t, 0.4, 5.0))));
    return (
      <group>
        <Axes b={GB} title="how far the model pushes dog above cat while training" xl="training step" yl="logit gap" xt={[0, 50, 100, 150, 200]} yt={[0, 2, 4, 6]}>
          <Seg a={[GB.x0, by(GB, SMOOTH.gapCap)]} b={[GB.x0 + GB.w, by(GB, SMOOTH.gapCap)]} color={C.grn} width={1.4} dashed z={0.06} />
          {n > 1 && <Curve b={GB} f={(x) => GAPS.hard[Math.round(x)]} from={0} to={n} n={n} color={C.red} width={3} />}
          {n > 1 && <Curve b={GB} f={(x) => GAPS.soft[Math.round(x)]} from={0} to={n} n={n} color={C.grn} width={3} />}
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`step ${n}`} rows={[
          <>{'hard target gap '}{sp(C.red, GAPS.hard[n].toFixed(2))}</>, <>{'smoothed gap   '}{sp(C.grn, GAPS.soft[n].toFixed(2))}</>,
          <>{'cap = ln(0.933/0.033) = '}{sp(C.grn, f2(SMOOTH.gapCap))}</>, 'hard keeps growing for ever', 'smoothed settles and stops']} />
      </group>
    );
  }
  const BB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 3], yr: [0, 1] };
  const g = T(t, 0.5, 1.8), s = T(t, 2.4, 3.6);
  const bar = (j: number, v: number, off: number, c: string, f: number) => <R key={`${j}${off}`} x={bx(BB, j + 0.5) + off} y={BB.y0} w={0.4} h={v * BB.h * f} color={c} opacity={0.85} z={0.05} />;
  return (
    <group>
      <Axes b={BB} title={k === 'targets' ? 'what the model is told the answer is' : 'model vs smoothed target'} yt={[0, 0.5, 1]}>
        {CLASSES.map((c, j) => <Label key={c} position={[bx(BB, j + 0.5), BB.y0 - 0.17, 0.1]} size={0.12} color={C.slate}>{c}</Label>)}
        {k === 'targets' && CLASSES.map((c, j) => (
          <group key={c}>
            {bar(j, SMOOTH.hard[j], -0.45, C.slate, g)}
            {bar(j, SMOOTH.soft[j], 0.05, C.grn, s)}
            {s > 0.9 && <Label position={[bx(BB, j + 0.5) + 0.25, by(BB, SMOOTH.soft[j]) + 0.14, 0.1]} size={0.11} color={C.grn}>{SMOOTH.soft[j].toFixed(3)}</Label>}
          </group>
        ))}
        {k === 'loss' && CLASSES.map((c, j) => (
          <group key={c}>
            {bar(j, SM.p[j], -0.45, C.blu, 1)}
            {bar(j, SMOOTH.soft[j], 0.05, C.grn, g)}
            <Label position={[bx(BB, j + 0.5) - 0.25, by(BB, SM.p[j]) + 0.14, 0.1]} size={0.11} color={C.blu}>{SM.p[j].toFixed(3)}</Label>
          </group>
        ))}
      </Axes>
      <Label position={[-4.0, 1.3, 0.1]} size={0.12} color={k === 'targets' ? C.slate : C.blu}>{k === 'targets' ? 'hard target' : 'model p'}</Label>
      <Label position={[-4.0, 0.98, 0.1]} size={0.12} color={C.grn}>smoothed target</Label>
      <DataCard position={[CX, 0.5, 0]} tone="rose" title={k === 'targets' ? `smoothing ε = ${EPS}` : 'cross-entropy, soft target'} rows={k === 'targets' ? [
        'dog: 1 × 0.9 + 0.1 ÷ 3 = 0.933', 'cat: 0 × 0.9 + 0.1 ÷ 3 = 0.033', 'bird: 0 × 0.9 + 0.1 ÷ 3 = 0.033', s > 0.9 ? 'take 10% off the right answer,' : BLANK, s > 0.9 ? 'share it among all classes' : BLANK]
        : ['hard: −ln 0.242 = ' + f2(SMOOTH.ceHard), 'soft: 0.033·(−ln 0.659)', '    + 0.933·(−ln 0.242)', '    + 0.033·(−ln 0.099)', g > 0.9 ? <>{'    = '}{sp(C.grn, f2(SMOOTH.ceSoft))}</> : BLANK]} />
    </group>
  );
}
export function LabelSmoothMovie() {
  return (
    <Story<LsK> order={['targets', 'loss', 'gap']} dur={{ targets: 4.6, loss: 5.0, gap: 5.8 }}
      cap={{ targets: '1 · Keep 90% on the truth, spread 10% over the rest', loss: '2 · Compare the model with the softened answer', gap: '3 · Without it the scores race away; with it they settle' }}
      names={{ targets: '1 soften the label', loss: '2 the loss', gap: '3 scores over training' }} render={(k) => <LsScene k={k} />} />
  );
}

/* ================= 9. imbalance: class weights and focal loss ================= */
type FoK = 'one' | 'curves' | 'share';
function FoScene({ k }: { k: FoK }) {
  const t = useSceneTime();
  if (k === 'one') {
    const FB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 2], yr: [0, 2.5] };
    const g = T(t, 0.5, 1.8), f = T(t, 2.6, 4.0);
    return (
      <group>
        <Axes b={FB} title="what each example adds to the loss" yl="loss" yt={[0, 0.5, 1, 1.5, 2, 2.5]}>
          {FOCAL_EX.map((q, j) => (
            <group key={q.k}>
              <R x={bx(FB, j + 0.5) - 0.5} y={FB.y0} w={0.45} h={(q.ce / 2.5) * FB.h * g + 0.005} color={C.blu} opacity={0.85} z={0.05} />
              <R x={bx(FB, j + 0.5) + 0.05} y={FB.y0} w={0.45} h={(q.fl / 2.5) * FB.h * f + 0.005} color={C.org} opacity={0.9} z={0.05} />
              <Label position={[bx(FB, j + 0.5), FB.y0 - 0.17, 0.1]} size={0.12} color={C.ink}>{q.k === 'easy' ? 'easy: p(true) 0.95' : 'hard: p(true) 0.10'}</Label>
              {g > 0.9 && <Label position={[bx(FB, j + 0.5) - 0.28, FB.y0 + (q.ce / 2.5) * FB.h + 0.14, 0.1]} size={0.11} color={C.blu}>{q.ce.toFixed(3)}</Label>}
              {f > 0.9 && <Label position={[bx(FB, j + 0.5) + 0.3, FB.y0 + (q.fl / 2.5) * FB.h + 0.14, 0.1]} size={0.11} color={C.org}>{q.fl < 0.01 ? q.fl.toFixed(4) : q.fl.toFixed(2)}</Label>}
            </group>
          ))}
        </Axes>
        <Label position={[-4.6, 0.95, 0.1]} size={0.12} color={C.blu} anchorX="left">cross-entropy</Label>
        <Label position={[-4.6, 0.72, 0.1]} size={0.12} color={C.org} anchorX="left">focal, γ = 2</Label>
        <DataCard position={[CX + 0.1, 0.5, 0]} tone="rose" title="focal = (1 − p)² × (−ln p)" rows={[
          <>{'easy: −ln 0.95 = '}{sp(C.blu, '0.051')}</>, f > 0.2 ? <>{'  × (1−0.95)² = '}{sp(C.org, FOCAL_EX[0].fl.toFixed(5))}</> : BLANK,
          <>{'hard: −ln 0.10 = '}{sp(C.blu, '2.303')}</>, f > 0.2 ? <>{'  × (1−0.10)² = '}{sp(C.org, FOCAL_EX[1].fl.toFixed(3))}</> : BLANK,
          f > 0.9 ? `easy shrinks ${Math.round(FOCAL_EX[0].ratio)}×, hard hardly` : BLANK]} />
      </group>
    );
  }
  if (k === 'curves') {
    const CB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 1], yr: [0, 4] };
    const pt = lerp(0.04, 0.99, ease(seg(t, 0.4, 5.0)));
    const gs = [0, 1, 2, 5], cs = [C.slate, C.blu, C.org, C.vio];
    return (
      <group>
        <Axes b={CB} title="loss of an example against the probability of its true class" xl="p(true class)" yl="loss" xt={[0, 0.25, 0.5, 0.75, 1]} yt={[0, 1, 2, 3, 4]}>
          {gs.map((g, i) => <Curve key={g} b={CB} f={(x) => focal(Math.max(x, 1e-3), g)} from={0.02} color={cs[i]} width={g === GAMMA ? 3.4 : 2} />)}
          <Seg a={[bx(CB, pt), CB.y0]} b={[bx(CB, pt), CB.y0 + CB.h]} color={C.slate} width={1.2} dashed z={0.06} />
        </Axes>
        <DataCard position={[CX, 0.5, 0]} tone="rose" title={`p(true) = ${pt.toFixed(2)}`} rows={gs.map((g, i) => <>{`γ = ${g}  loss `}{sp(cs[i], focal(pt, g).toFixed(4))}</>).concat([<>{'bigger γ: easy ones fade'}</>])} />
      </group>
    );
  }
  const SB: Bx = { x0: -4.9, y0: -1.6, w: 6.0, h: 3.2, xr: [0, 3], yr: [0, 1] };
  const g = T(t, 0.5, 2.4);
  const rows = [['plain', IMB.plain, IMB.sh.plain], ['class weights', IMB.weighted, IMB.sh.weighted], ['focal', IMB.foc, IMB.sh.foc]] as const;
  return (
    <group>
      <Axes b={SB} title="who supplies the loss: 95 easy negatives or 5 rare positives?" yt={[0, 0.5, 1]}>
        {rows.map(([name, v, sh], j) => {
          const tot = v[0] + v[1], hn = (v[0] / tot) * SB.h * g, hp = (v[1] / tot) * SB.h * g, x = bx(SB, j + 0.5) - 0.45;
          return (
            <group key={name}>
              <R x={x} y={SB.y0} w={0.9} h={hn} color={C.blu} opacity={0.8} z={0.05} />
              <R x={x} y={SB.y0 + hn} w={0.9} h={hp} color={C.org} opacity={0.9} z={0.05} />
              <Label position={[x + 0.45, SB.y0 - 0.17, 0.1]} size={0.12} color={C.ink}>{name}</Label>
              {g > 0.9 && <Label position={[x + 0.45, SB.y0 + hn + hp / 2, 0.1]} size={0.12} color="#ffffff">{`${Math.round(sh * 100)}% rare`}</Label>}
            </group>
          );
        })}
      </Axes>
      <DataCard position={[CX + 0.1, 0.5, 0]} tone="rose" title="100 examples: 95 easy, 5 rare" rows={[
        <>{'95 × 0.105 = '}{sp(C.blu, IMB.plain[0].toFixed(1))}{'   5 × 1.20 = '}{sp(C.org, IMB.plain[1].toFixed(1))}</>,
        <>{'weights 100÷(2·95)=0.53, 100÷(2·5)=10'}</>,
        <>{'  → '}{sp(C.blu, IMB.weighted[0].toFixed(1))}{' and '}{sp(C.org, IMB.weighted[1].toFixed(1))}</>,
        <>{'focal: '}{sp(C.blu, IMB.foc[0].toFixed(2))}{' and '}{sp(C.org, IMB.foc[1].toFixed(2))}</>]} />
    </group>
  );
}
export function FocalMovie2() {
  return (
    <Story<FoK> order={['one', 'curves', 'share']} dur={{ one: 5.4, curves: 5.8, share: 5.0 }}
      cap={{ one: '1 · Focal: multiply by (1 − p)² so easy ones fade', curves: '2 · A larger γ flattens the easy end of the curve', share: '3 · 95:5 data: the easy crowd swamps the loss' }}
      names={{ one: '1 two examples', curves: '2 the curves', share: '3 who pays the loss' }} render={(k) => <FoScene k={k} />} />
  );
}
void BCE; void f3; void Dot;
