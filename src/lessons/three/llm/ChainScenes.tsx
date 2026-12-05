/**
 * Chain prompting: name → slogan → JSON description for one product. Model replies are fixed example
 * outputs; the validators, token counts, JSON parsing and the grammar mask for constrained decoding
 * are real code that runs on them.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const FEATURES = 'steel water bottle; glows to remind you to drink; logs every sip in an app; keeps drinks cold 24 h';
export const countTokens = (s: string) => (s.match(/[A-Za-z]+|\d+|[^\sA-Za-z\d]/gu) ?? ([] as string[])).length;
export interface Check { ok: boolean; why: string }
export const checkName = (s: string): Check => {
  const w = s.trim().split(/\s+/);
  if (!/^[A-Za-z ]+$/.test(s)) return { ok: false, why: 'not letters only' };
  if (w.length > 2) return { ok: false, why: `${w.length} words > 2` };
  return { ok: true, why: `${w.length} word, letters only` };
};
export const checkSlogan = (s: string, name: string): Check => {
  const n = s.trim().split(/\s+/).length;
  if (n > 8) return { ok: false, why: `${n} words > 8` };
  if (!s.includes(name)) return { ok: false, why: 'name missing' };
  return { ok: true, why: `${n} words, has name` };
};
export const checkJson = (s: string): Check => {
  try {
    const o = JSON.parse(s) as Record<string, unknown>;
    const miss = ['name', 'slogan', 'description'].filter((k) => typeof o[k] !== 'string');
    if (miss.length) return { ok: false, why: `missing ${miss.join(', ')}` };
    const nm = checkName(o.name as string);
    if (!nm.ok) return { ok: false, why: `name ${nm.why}` };
    const d = (o.description as string).split(/\s+/).length;
    return d <= 40 ? { ok: true, why: `valid JSON, ${d}-word description` } : { ok: false, why: `description ${d} words > 40` };
  } catch { return { ok: false, why: 'JSON.parse fails' }; }
};

export const BAD_NAME = 'Sure! How about HydraGlow Smart Bottle Pro?';
export const GOOD_NAME = 'HydraGlow';
export const prompt1 = () => `Suggest one product name (1-2 words, letters only) for: ${FEATURES}`;
export const prompt2 = (name: string) => `Write a slogan of at most 8 words that contains the name ${name}. Product: ${FEATURES}`;
export const prompt3 = (name: string, slogan: string) => `Return JSON with keys name, slogan, description (under 40 words). Name: ${name}. Slogan: ${slogan}. Features: ${FEATURES}`;
const SLOGAN = (name: string) => (name === GOOD_NAME ? 'HydraGlow: drink more, glow brighter.' : `${name} Drink more, glow brighter, stay cool.`);
const JSONOUT = (name: string, slogan: string) => JSON.stringify({ name, slogan, description: 'A steel bottle that keeps drinks cold for 24 hours, glows when it is time to drink, and logs every sip in its app.' });

export interface Call { step: string; prompt: string; out: string; check: Check }
/** run the chain; with validation, a failed step is retried once (the retry adds the error to the prompt) */
export function runChain(validate: boolean): Call[] {
  const calls: Call[] = [];
  let name = BAD_NAME;
  calls.push({ step: '1 name', prompt: prompt1(), out: name, check: checkName(name) });
  if (validate && !calls[0].check.ok) {
    name = GOOD_NAME;
    calls.push({ step: '1 name (retry)', prompt: `${prompt1()} Your last answer failed: ${calls[0].check.why}. Reply with the name only.`, out: name, check: checkName(name) });
  }
  const slogan = SLOGAN(name);
  calls.push({ step: '2 slogan', prompt: prompt2(name), out: slogan, check: checkSlogan(slogan, name) });
  const js = JSONOUT(name, slogan);
  calls.push({ step: '3 JSON', prompt: prompt3(name, slogan), out: js, check: checkJson(js) });
  return calls;
}
export const totalTokens = (calls: Call[]) => calls.reduce((a, c) => a + countTokens(c.prompt) + countTokens(c.out), 0);

/* ---------- constrained decoding over a tiny vocabulary ---------- */
export const VOCAB = ['Sure', '!', '{', '"name"', ':', '"HydraGlow"', '"Hydra Glow 💧"', '}', ','];
/** example model logits at each decoding step (a chatty model that likes to say "Sure!" first) */
export const LOGITS = [
  [3.0, 0.2, 2.2, 0.1, 0.0, 0.3, 0.2, 0.0, 0.0],
  [0.1, 2.6, 0.5, 2.0, 0.2, 0.4, 0.3, 0.1, 0.1],
  [0.2, 0.3, 0.1, 0.4, 2.8, 0.6, 0.5, 0.2, 0.3],
  [0.3, 0.2, 0.1, 0.2, 0.3, 2.0, 2.6, 0.2, 0.1],
  [0.2, 0.9, 0.1, 0.2, 0.1, 0.3, 0.2, 2.2, 2.4],
];
/** JSON-schema grammar {"name": <letters-only string>} as a state machine: allowed token ids per state */
export const GRAMMAR = [[2], [3], [4], [5], [7]];
const STRING_OK = /^"[A-Za-z]+"$/;
export const allowed = (state: number) => GRAMMAR[state].filter((i) => i !== 5 || STRING_OK.test(VOCAB[i]));
const softmax = (z: number[]) => { const m = Math.max(...z), e = z.map((v) => Math.exp(v - m)), s = e.reduce((a, b) => a + b, 0); return e.map((v) => v / s); };
export interface DecStep { probs: number[]; mask: boolean[]; pick: number; removed: number }
/** greedy decoding, with or without the grammar mask */
export function decode(constrained: boolean): { steps: DecStep[]; text: string; valid: boolean } {
  const steps: DecStep[] = [];
  for (let s = 0; s < LOGITS.length; s++) {
    const p = softmax(LOGITS[s]);
    const ok = allowed(s);
    const mask = VOCAB.map((_, i) => !constrained || ok.includes(i));
    const removed = p.reduce((a, v, i) => a + (mask[i] ? 0 : v), 0);
    const z = LOGITS[s].map((v, i) => (mask[i] ? v : -Infinity));
    const pick = z.indexOf(Math.max(...z));
    steps.push({ probs: constrained ? softmax(z.map((v) => (v === -Infinity ? -1e9 : v))) : p, mask, pick, removed });
  }
  const text = steps.map((x) => VOCAB[x.pick]).join('');
  let valid = true; try { JSON.parse(text); } catch { valid = false; }
  return { steps, text, valid };
}

/* ---------- 1. the chain ---------- */
function PipelineScene({ validate }: { validate: boolean }) {
  const t = useSceneTime();
  const calls = runChain(validate);
  const n = calls.length;
  const w = 9.2 / n - 0.25;
  return (
    <group>
      {calls.map((c, i) => {
        const g = seg(t, 0.2 + i * 0.7, 0.8 + i * 0.7);
        const x = -4.6 + w / 2 + 0.1 + i * (9.2 / n);
        return (
          <group key={c.step} scale={0.3 + 0.7 * g}>
            <Label position={[x, 2.0, 0]} size={0.15} color="#1d4ed8">{`call ${c.step}`}</Label>
            <group position={[x, 1.25, 0]}>
              <RoundedBox args={[w, 1.05, 0.1]} radius={0.06}><meshStandardMaterial color="#dbeafe" /></RoundedBox>
              <Label position={[0, 0.3, 0.08]} size={0.12} color="#1e3a8a">{`prompt: ${countTokens(c.prompt)} tokens`}</Label>
              <Label position={[0, -0.12, 0.08]} size={0.11} color="#334155" maxWidth={w - 0.2}>{i === 0 ? 'features → name' : c.step.startsWith('1') ? 'features + error → name' : c.step.startsWith('2') ? 'features + name → slogan' : 'name + slogan → JSON'}</Label>
            </group>
            <group position={[x, -0.35, 0]}>
              <RoundedBox args={[w, 1.6, 0.1]} radius={0.06}><meshStandardMaterial color="#f8fafc" /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.11} color="#0f172a" maxWidth={w - 0.2}>{c.out.length > 120 ? `${c.out.slice(0, 117)}…` : c.out}</Label>
            </group>
            <group position={[x, -1.65, 0]}>
              <RoundedBox args={[w, 0.5, 0.1]} radius={0.06}><meshStandardMaterial color={c.check.ok ? '#dcfce7' : '#fee2e2'} /></RoundedBox>
              <Label position={[0, 0, 0.08]} size={0.12} color={c.check.ok ? '#15803d' : '#b91c1c'}>{`${c.check.ok ? '✓' : '✗'} ${c.check.why}`}</Label>
            </group>
            {i < n - 1 && <Line points={[[x + w / 2 - 0.05, -0.35, 0.1], [x + w / 2 + 0.2, -0.35, 0.1]]} color="#64748b" lineWidth={2.5} />}
          </group>
        );
      })}
      <Label position={[0, -2.3, 0]} size={0.14} color="#334155">{`${n} calls · ${totalTokens(calls)} tokens in + out · final output ${calls[n - 1].check.ok ? 'passes' : 'fails'} its checks`}</Label>
    </group>
  );
}
export function PipelineMovie({ initialValidate = false }: { initialValidate?: boolean }) {
  const [v, setV] = useState(initialValidate);
  return (
    <Movie3D key={String(v)} duration={3.4} camera={[0, 0.2, 9.6]} caption={() => (v ? 'Validate after each call; a failed step is retried with the error in the prompt' : 'No checks: a chatty first answer flows into every later step')}
      controls={<div className="lsn-pills" role="group" aria-label="Validation"><button type="button" aria-pressed={!v} onClick={() => setV(false)}>No validation</button><button type="button" aria-pressed={v} onClick={() => setV(true)}>Validate + retry</button></div>}>
      <PipelineScene validate={v} />
    </Movie3D>
  );
}

/* ---------- 2. constrained decoding ---------- */
function DecodeScene({ constrained }: { constrained: boolean }) {
  const t = useSceneTime();
  const d = decode(constrained);
  const k = Math.min(d.steps.length - 1, Math.floor(seg(t, 0.2, 4.8) * d.steps.length));
  const st = d.steps[k];
  const text = d.steps.slice(0, k + 1).map((x) => VOCAB[x.pick]).join('');
  return (
    <group>
      <Label position={[0, 2.0, 0]} size={0.15} color="#334155">{`step ${k + 1} of ${d.steps.length}: next-token probabilities${constrained ? ' after the grammar mask' : ''}`}</Label>
      {VOCAB.map((tok, i) => {
        const h = st.probs[i] * 2.4;
        const on = st.mask[i];
        return (
          <group key={tok} position={[-4.0 + i * 1.0, -1.2, 0]}>
            <mesh position={[0, Math.max(0.02, h) / 2, 0]}><boxGeometry args={[0.6, Math.max(0.02, h), 0.25]} /><meshStandardMaterial color={!on ? '#e5e7eb' : i === st.pick ? '#bbf7d0' : '#c7d2fe'} /></mesh>
            <Label position={[0, h + 0.2, 0]} size={0.12} color={on ? '#0f172a' : '#94a3b8'}>{on ? `${(st.probs[i] * 100).toFixed(0)}%` : 'masked'}</Label>
            <Label position={[0, -0.25, 0]} size={0.12} color={on ? '#334155' : '#94a3b8'}>{tok}</Label>
          </group>
        );
      })}
      <Label position={[0, -1.95, 0]} size={0.15} color="#0f172a">{`output so far: ${text}`}</Label>
      <Label position={[0, -2.35, 0]} size={0.13} color={constrained ? '#15803d' : '#b45309'}>{constrained ? `mask removed ${(st.removed * 100).toFixed(0)}% of the probability at this step` : k === d.steps.length - 1 ? `JSON.parse: ${d.valid ? 'ok' : 'fails'}` : 'any token may be picked'}</Label>
    </group>
  );
}
export function DecodeMovie() {
  const [c, setC] = useState(true);
  return (
    <Movie3D key={String(c)} duration={5.2} camera={[0, 0.2, 9.6]} caption={() => (c ? 'Constrained: tokens the grammar forbids get probability 0' : 'Unconstrained greedy decoding of a chatty model')}
      controls={<div className="lsn-pills" role="group" aria-label="Decoding"><button type="button" aria-pressed={!c} onClick={() => setC(false)}>Unconstrained</button><button type="button" aria-pressed={c} onClick={() => setC(true)}>Grammar-constrained</button></div>}>
      <DecodeScene constrained={c} />
    </Movie3D>
  );
}
