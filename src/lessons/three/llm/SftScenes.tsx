/**
 * Supervised fine-tuning (instruction tuning): chat template, loss masking and full fine-tuning memory.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

type Tok = { t: string; role: 'special' | 'system' | 'user' | 'assistant'; p: number };
/** one training conversation as tokens; p = probability the model currently gives to that token (example values) */
export const CONV: Tok[] = [
  { t: '<|user|>', role: 'special', p: 0.9 }, { t: 'Capital', role: 'user', p: 0.02 }, { t: ' of', role: 'user', p: 0.4 }, { t: ' France', role: 'user', p: 0.05 }, { t: '?', role: 'user', p: 0.3 },
  { t: '<|assistant|>', role: 'special', p: 0.95 }, { t: 'The', role: 'assistant', p: 0.35 }, { t: ' capital', role: 'assistant', p: 0.5 }, { t: ' is', role: 'assistant', p: 0.6 }, { t: ' Paris', role: 'assistant', p: 0.3 }, { t: '.', role: 'assistant', p: 0.7 }, { t: '<|end|>', role: 'special', p: 0.2 },
];
export const isTarget = (i: number) => i > 5; // tokens after <|assistant|> (incl. <|end|>) are trained on
export const lossAll = () => CONV.slice(1).reduce((s, x) => s - Math.log(x.p), 0) / (CONV.length - 1);
export const lossMasked = () => { const ts = CONV.filter((_, i) => isTarget(i)); return ts.reduce((s, x) => s - Math.log(x.p), 0) / ts.length; };
const RC = { special: ['#f1f5f9', '#475569'], system: ['#fef3c7', '#b45309'], user: ['#dbeafe', '#1d4ed8'], assistant: ['#dcfce7', '#15803d'] } as const;
const f2 = (v: number) => v.toFixed(2);

/* ---------- 1. base vs instruct ---------- */
function BaseScene({ tuned }: { tuned: boolean }) {
  return (
    <group>
      <group position={[0, 1.5, 0]}>
        <RoundedBox args={[6.4, 0.6, 0.12]} radius={0.08}><meshStandardMaterial color="#dbeafe" /></RoundedBox>
        <Label position={[0, 0, 0.1]} size={0.17} color="#0f172a">prompt: "What is the capital of France?"</Label>
      </group>
      <group position={[0, 0.0, 0]}>
        <RoundedBox args={[7.6, 1.6, 0.12]} radius={0.08}><meshStandardMaterial color={tuned ? '#dcfce7' : '#fee2e2'} /></RoundedBox>
        <Label position={[-3.6, 0.4, 0.1]} size={0.15} color="#0f172a" anchorX="left" maxWidth={7.2}>{tuned ? 'The capital of France is Paris.' : 'What is the capital of Germany?\nWhat is the capital of Italy?\nAnswer key: 1. Paris 2. Berlin ...'}</Label>
      </group>
      <Label position={[0, -1.4, 0]} size={0.16} color={tuned ? '#15803d' : '#b91c1c'}>{tuned ? 'instruction-tuned: answers, then stops' : 'base model: continues the text like a quiz page on the web'}</Label>
      <Label position={[0, -1.85, 0]} size={0.13} color="#475569">(illustrative outputs; real base models behave like this)</Label>
    </group>
  );
}
export function BaseMovie() {
  const [tuned, setTuned] = useState(false);
  return (
    <Movie3D key={String(tuned)} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Same weights before and after SFT: only the training data changed what "continue the text" means'}
      controls={<div className="lsn-pills" role="group" aria-label="Model"><button type="button" aria-pressed={!tuned} onClick={() => setTuned(false)}>Base model</button><button type="button" aria-pressed={tuned} onClick={() => setTuned(true)}>After SFT</button></div>}>
      <BaseScene tuned={tuned} />
    </Movie3D>
  );
}

/* ---------- 2. chat template as tokens ---------- */
function TemplateScene() {
  const t = useSceneTime();
  const k = Math.min(CONV.length, Math.floor(seg(t, 0.3, 4.5) * (CONV.length + 1)));
  let x = -4.6;
  return (
    <group>
      {CONV.slice(0, k).map((tk, i) => {
        const w = Math.max(0.55, tk.t.length * 0.13 + 0.2);
        const pos = x + w / 2; x += w + 0.06;
        const [c, e] = RC[tk.role];
        return (
          <group key={i} position={[pos, 0.6, 0]}>
            <RoundedBox args={[w, 0.5, 0.15]} radius={0.06}><meshStandardMaterial color={c} /></RoundedBox>
            <Line points={[[-w / 2, -0.25, 0.09], [w / 2, -0.25, 0.09], [w / 2, 0.25, 0.09], [-w / 2, 0.25, 0.09], [-w / 2, -0.25, 0.09]]} color={e} lineWidth={1.4} />
            <Label position={[0, 0, 0.12]} size={0.13} color="#0f172a">{tk.t.replace(/ /g, '·')}</Label>
          </group>
        );
      })}
      <Label position={[0, -0.5, 0]} size={0.15} color="#334155">special tokens mark who is speaking; the model learns to answer after &lt;|assistant|&gt; and to stop with &lt;|end|&gt;</Label>
      <Label position={[0, -0.95, 0]} size={0.13} color="#475569">every model family has its own template (ChatML, Llama-3, Gemma …): inference must use the same one as training</Label>
    </group>
  );
}
export function TemplateMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={() => 'A chat template turns a conversation into one token sequence with role markers'}>
      <TemplateScene />
    </Movie3D>
  );
}

/* ---------- 3. loss masking ---------- */
function MaskScene({ masked }: { masked: boolean }) {
  return (
    <group>
      {CONV.map((tk, i) => {
        const counts = i > 0 && (!masked || isTarget(i));
        const L = -Math.log(tk.p);
        const h = Math.max(0.02, (L / 4) * 2.4);
        const x = -4.4 + i * 0.8;
        return (
          <group key={i} position={[x, -1.3, 0]}>
            {i > 0 && <mesh position={[0, h / 2, 0]}><boxGeometry args={[0.5, h, 0.2]} /><meshStandardMaterial color={counts ? (tk.role === 'assistant' || isTarget(i) ? '#16a34a' : '#2563eb') : '#e2e8f0'} /></mesh>}
            {i > 0 && <Label position={[0, h + 0.18, 0]} size={0.11} color={counts ? '#0f172a' : '#94a3b8'}>{counts ? f2(L) : 'masked'}</Label>}
            <Label position={[0, -0.22, 0]} size={0.11} color={counts ? '#0f172a' : '#94a3b8'}>{tk.t.replace(/ /g, '·').replace(/<\|(\w+)\|>/, '<$1>')}</Label>
          </group>
        );
      })}
      <Label position={[0, 2.05, 0]} size={0.17} color="#334155">{masked ? `loss on response tokens only = ${f2(lossMasked())}` : `loss on every token = ${f2(lossAll())}`}</Label>
      <Label position={[0, 1.65, 0]} size={0.13} color="#475569">{masked ? 'prompt tokens get label −100 and are ignored: the model is not trained to write user questions' : 'the hard-to-predict user question dominates the loss'}</Label>
    </group>
  );
}
export function MaskMovie() {
  const [masked, setMasked] = useState(true);
  return (
    <Movie3D key={String(masked)} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Bar height = −ln p(token): the per-token loss'}
      controls={<div className="lsn-pills" role="group" aria-label="Loss"><button type="button" aria-pressed={!masked} onClick={() => setMasked(false)}>Loss on all tokens</button><button type="button" aria-pressed={masked} onClick={() => setMasked(true)}>Mask the prompt</button></div>}>
      <MaskScene masked={masked} />
    </Movie3D>
  );
}

/* ---------- 4. full fine-tuning memory ---------- */
export const BYTES = [
  { n: 'weights (bf16)', b: 2, c: '#2563eb' },
  { n: 'gradients (bf16)', b: 2, c: '#7c3aed' },
  { n: 'Adam m + v (fp32)', b: 8, c: '#c2410c' },
  { n: 'fp32 master weights', b: 4, c: '#b45309' },
];
function MemScene({ bP }: { bP: number }) {
  const total = BYTES.reduce((s, x) => s + x.b, 0) * bP; // GB
  const gpus = Math.ceil(total / 80);
  let acc = 0;
  const scale = 8.4 / Math.max(total, 80);
  return (
    <group>
      <group position={[-4.2, 0.6, 0]}>
        {BYTES.map((x) => { const w = x.b * bP * scale; const cx = acc + w / 2; acc += w; return (
          <group key={x.n}>
            <mesh position={[cx, 0, 0]}><boxGeometry args={[Math.max(0.01, w - 0.02), 0.6, 0.2]} /><meshStandardMaterial color={x.c} /></mesh>
          </group>
        ); })}
        <Line points={[[80 * scale, -0.5, 0.15], [80 * scale, 0.5, 0.15]]} color="#dc2626" lineWidth={3} />
        <Label position={[80 * scale, 0.75, 0.15]} size={0.13} color="#dc2626">one 80 GB GPU</Label>
      </group>
      {BYTES.map((x, i) => { const before = BYTES.slice(0, i).reduce((a, y) => a + y.b, 0) * bP * scale; return <Label key={x.n} position={[-4.2 + before + (x.b * bP * scale) / 2, i % 2 ? -0.55 : -0.2, 0]} size={0.13} color={x.c}>{`${x.n}: ${x.b} B/param`}</Label>; })}
      <Label position={[0, -1.15, 0]} size={0.18} color="#334155">{`${bP} B params × 16 bytes = ${Math.round(total)} GB (+ activations)`}</Label>
      <Label position={[0, -1.6, 0]} size={0.18} color={gpus > 1 ? '#b91c1c' : '#15803d'}>{`≥ ${gpus} × 80 GB GPU${gpus > 1 ? 's' : ''} just to hold the training state`}</Label>
    </group>
  );
}
export function MemMovie() {
  const [bP, setBP] = useState(7);
  return (
    <Movie3D key={bP} duration={1} camera={[0, 0.2, 9.6]} caption={() => 'Full fine-tuning updates every weight, so it stores gradients and optimizer state for every weight too'}
      controls={<div className="lsn-pills" role="group" aria-label="Model size">{[1, 7, 13, 70].map((v) => <button key={v} type="button" aria-pressed={bP === v} onClick={() => setBP(v)}>{`${v} B`}</button>)}</div>}>
      <MemScene bP={bP} />
    </Movie3D>
  );
}
