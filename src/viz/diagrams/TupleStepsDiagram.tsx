import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, PlaybackControls } from '../primitives';

/** Tuples: fixed references (immutable container), packing and unpacking, and the mutable-item trap. */
type Step = { code: string; out: string; slots: string[]; inner?: string; note: string; err?: boolean };
const STEPS: Step[] = [
  { code: 't = (1, [2, 3])', out: '', slots: ['1', '•'], inner: '[2, 3]', note: 'A tuple holds a fixed sequence of references: here an int and a list.' },
  { code: 't[0] = 9', out: "TypeError: 'tuple' object does not support item assignment", slots: ['1', '•'], inner: '[2, 3]', note: 'The tuple cannot change which objects it refers to.', err: true },
  { code: 't[1].append(4)', out: '', slots: ['1', '•'], inner: '[2, 3, 4]', note: 'But the list it refers to is mutable, and changing that list is allowed.' },
  { code: 't', out: '(1, [2, 3, 4])', slots: ['1', '•'], inner: '[2, 3, 4]', note: 'So a tuple is only "frozen" one level deep. It is hashable only if every item is.' },
  { code: 'point = 3, 4      # packing', out: '', slots: ['3', '4'], note: 'Commas make a tuple; the parentheses are optional. This is packing.' },
  { code: 'x, y = point      # unpacking', out: 'x = 3, y = 4', slots: ['3', '4'], note: 'Unpacking assigns each item to a name. The counts must match.' },
  { code: 'x, y = y, x       # swap', out: 'x = 4, y = 3', slots: ['4', '3'], note: 'The right side builds a tuple (y, x) first, then unpacks it: a swap with no temp variable.' },
  { code: 'first, *rest = [1, 2, 3, 4]', out: 'first = 1, rest = [2, 3, 4]', slots: ['1', '2', '3', '4'], note: 'A starred name collects the leftover items into a list.' },
];

export default function TupleStepsDiagram() {
  const t = useVizTokens();
  const [i, setI] = useState(0);
  const s = STEPS[i];
  return (
    <VisualizationContainer footer="Use a tuple for a fixed record (a point, an RGB colour, a function returning several values) and a list for a collection that grows or changes. Tuples are slightly smaller and faster, can be dictionary keys when their items are hashable, and signal to readers that the sequence is not meant to change.">
      <PlaybackControls playing={false} onTogglePlay={() => {}} onReset={() => setI(0)} onStepBack={() => setI((x) => Math.max(0, x - 1))} onStepForward={() => setI((x) => Math.min(STEPS.length - 1, x + 1))} disableBack={i === 0} disableForward={i === STEPS.length - 1} />
      <div style={{ fontFamily: 'monospace', fontSize: 14, background: t.surfaceAlt, borderRadius: 8, padding: '8px 12px', margin: '8px 0', color: t.textPrimary }}>
        {`>>> ${s.code}`}{s.out && <div style={{ color: s.err ? t.accentDanger : t.textSecondary }}>{s.out}</div>}
      </div>
      <svg viewBox="0 0 520 120" width="100%" style={{ maxWidth: 520 }} role="img" aria-label={s.note}>
        <defs><marker id="tp-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill={t.accentPrimary} /></marker></defs>
        <text x={20} y={20} fontSize={12} fill={t.textSecondary}>tuple (immutable)</text>
        {s.slots.map((v, k) => (
          <g key={k}>
            <rect x={20 + k * 64} y={30} width={58} height={48} rx={6} fill={s.err && k === 0 ? t.accentDanger : t.surfaceAlt} opacity={s.err && k === 0 ? 0.35 : 1} stroke={t.textPrimary} strokeWidth={1.6} />
            <text x={49 + k * 64} y={61} textAnchor="middle" fontSize={18} fontFamily="monospace" fill={t.textPrimary}>{v}</text>
            <text x={49 + k * 64} y={96} textAnchor="middle" fontSize={11} fill={t.textSecondary}>{`[${k}]`}</text>
          </g>
        ))}
        {s.inner && <>
          <path d="M 113 54 C 200 54, 250 54, 318 54" stroke={t.accentPrimary} strokeWidth={2} fill="none" markerEnd="url(#tp-arrow)" />
          <rect x={320} y={30} width={170} height={48} rx={6} fill={i === 2 ? t.accentWarn : t.surfaceAlt} stroke={t.textPrimary} strokeWidth={1.6} />
          <text x={405} y={46} textAnchor="middle" fontSize={11} fill={t.textSecondary}>list (mutable)</text>
          <text x={405} y={68} textAnchor="middle" fontSize={17} fontFamily="monospace" fill={t.textPrimary}>{s.inner}</text>
        </>}
      </svg>
      <p style={{ margin: '4px 0 0', color: t.textPrimary, fontSize: 15 }}>{`Step ${i + 1} of ${STEPS.length}: ${s.note}`}</p>
    </VisualizationContainer>
  );
}
