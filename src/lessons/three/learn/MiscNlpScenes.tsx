/**
 * Classical NLP, computed: (1) the Viterbi trellis for "they can fish" filled column by column, greedy vs Viterbi path;
 * (2) BIO tags decoded into spans and scored by token accuracy vs span F1.
 */
import { useState } from 'react';
import { Line } from '@react-three/drei';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';
import { Pills } from './ml1Plot';
import { MISC_NER_GOLD, MISC_NER_PRED, MISC_NER_TOK, MISC_TAGS, MISC_WORDS, miscGreedy, miscNerScore, miscViterbi } from './MiscNlpMath';

const TAG_COL = ['#2563eb', '#a855f7', '#ea580c', '#16a34a'];
const cx = (i: number) => -2.2 + i * 2.2;
const cy = (t: number) => 1.3 - t * 0.95;

type Mode = 'viterbi' | 'greedy';
function TrellisScene({ mode, fv }: { mode: Mode; fv: number }) {
  const t = useSceneTime();
  const v = miscViterbi(fv), g = miscGreedy(fv);
  const path = mode === 'viterbi' ? v.path : g.path;
  const prob = mode === 'viterbi' ? v.prob : g.prob;
  return (
    <group>
      {MISC_TAGS.map((tag, ti) => <Label key={`tg${tag}`} position={[-3.9, cy(ti), 0]} size={0.14} color={TAG_COL[ti]}>{tag}</Label>)}
      {MISC_WORDS.map((w, wi) => <Label key={`w${w}`} position={[cx(wi), 2.0, 0]} size={0.16} color="#0f172a">{`"${w}"`}</Label>)}
      {MISC_WORDS.map((_w, wi) => {
        const show = seg(t, 0.3 + wi * 1.2, 1.1 + wi * 1.2);
        return MISC_TAGS.map((_tag, ti) => {
          const pv = v.p[wi][ti];
          const r = Math.max(0.05, 0.05 + 0.03 * (12 + Math.log10(pv))) * show;
          const on = path[wi] === ti && seg(t, 4.0, 4.6) > 0;
          return (
            <group key={`n${wi}-${ti}`}>
              {wi > 0 && show > 0 && mode === 'viterbi' && (
                <Line points={[[cx(wi - 1), cy(v.back[wi][ti]), 0], [cx(wi), cy(ti), 0]]} color="#cbd5e1" lineWidth={1.4} />
              )}
              <mesh position={[cx(wi), cy(ti), 0.05]} scale={Math.max(0.001, r / 0.1)}>
                <sphereGeometry args={[0.1, 18, 14]} />
                <meshStandardMaterial color={on ? '#dc2626' : TAG_COL[ti]} />
              </mesh>
              {show > 0.9 && <Label position={[cx(wi) + 0.45, cy(ti), 0]} size={0.12} color="#334155" anchorX="left">{pv.toExponential(1)}</Label>}
            </group>
          );
        });
      })}
      {seg(t, 4.0, 4.6) > 0 && path.slice(1).map((pt, i) => (
        <Line key={`pp${i}`} points={[[cx(i), cy(path[i]), 0.08], [cx(i + 1), cy(pt), 0.08]]} color="#dc2626" lineWidth={3.4} />
      ))}
      <Label position={[0, -2.25, 0]} size={0.15} color="#0f172a">
        {`${mode}: ${path.map((p) => MISC_TAGS[p]).join(' ')}   joint probability ${prob.toFixed(5)}`}
      </Label>
    </group>
  );
}
export function MiscViterbiMovie({ start = 'viterbi' as Mode }) {
  const [m, setM] = useState<Mode>(start);
  const [fv, setFv] = useState<number>(0.2);
  return (
    <Movie3D key={`${m}${fv}`} duration={5} camera={[0, 0.2, 9.6]}
      caption={() => (m === 'viterbi' ? 'Viterbi keeps the best path into every tag; grey lines are back-pointers' : 'Greedy commits to one tag per word and never looks back')}
      controls={<>
        <Pills label="Decoder" opts={['viterbi', 'greedy'] as Mode[]} value={m} set={setM} />
        <Pills label="P(fish | VERB)" opts={[0.2, 0.05] as number[]} value={fv} set={setFv} name={(x) => String(x)} />
      </>}>
      <TrellisScene mode={m} fv={fv} />
    </Movie3D>
  );
}

const LAB_COL: Record<string, string> = { PER: '#2563eb', LOC: '#16a34a', DATE: '#a855f7' };
function NerScene({ fixed }: { fixed: boolean }) {
  const t = useSceneTime();
  const pred = fixed ? MISC_NER_GOLD : MISC_NER_PRED;
  const s = miscNerScore(pred);
  const x = (i: number) => -4.0 + i * 1.0;
  const row = (tags: string[], y: number, name: string, k: string) => (
    <group>
      <Label position={[-4.45, y + 0.35, 0]} size={0.12} color="#475569" anchorX="left">{name}</Label>
      {tags.map((tg, i) => {
        const lab = tg.slice(2), col = tg === 'O' ? '#cbd5e1' : LAB_COL[lab];
        const wrong = tags[i] !== MISC_NER_GOLD[i];
        return (
          <group key={`${k}${i}`}>
            <mesh position={[x(i), y, 0]} scale={[1, seg(t, 0.2 + i * 0.15, 0.6 + i * 0.15) + 0.001, 1]}>
              <boxGeometry args={[0.86, tg.startsWith('B-') ? 0.36 : 0.24, 0.14]} />
              <meshStandardMaterial color={wrong ? '#ef4444' : col} />
            </mesh>
            <Label position={[x(i), y - 0.34, 0]} size={0.11} color="#334155">{tg}</Label>
          </group>
        );
      })}
    </group>
  );
  return (
    <group>
      {MISC_NER_TOK.map((w, i) => <Label key={`tk${i}`} position={[x(i), 1.95, 0]} size={0.13} color="#0f172a">{w}</Label>)}
      {row(MISC_NER_GOLD, 1.2, 'gold', 'g')}
      {row(pred, 0.0, fixed ? 'prediction (fixed)' : 'prediction', 'p')}
      {seg(t, 2.0, 2.6) > 0 && <>
        <Label position={[-2.4, -1.1, 0]} size={0.15} color="#0f172a">{`token accuracy ${s.acc.toFixed(3)}`}</Label>
        <Label position={[1.6, -1.1, 0]} size={0.15} color="#0f172a">{`span F1 ${s.f1.toFixed(2)}`}</Label>
        <Label position={[0, -1.6, 0]} size={0.12} color="#475569">{`${s.tp} of ${s.nPred} predicted spans match exactly; ${s.nGold} gold spans`}</Label>
      </>}
    </group>
  );
}
export function MiscNerMovie() {
  const [fixed, setFixed] = useState(false);
  return (
    <Movie3D key={String(fixed)} duration={3.5} camera={[0, 0.2, 9.6]} caption={() => 'One wrong token, one wrong entity: span F1 punishes the half-name'}
      controls={<Pills label="Babbage" opts={['O', 'I-PER']} value={fixed ? 'I-PER' : 'O'} set={(v) => setFixed(v === 'I-PER')} name={(v) => `tagged ${v}`} />}>
      <NerScene fixed={fixed} />
    </Movie3D>
  );
}
