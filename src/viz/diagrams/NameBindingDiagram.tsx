import { useState } from 'react';
import { useVizTokens } from '../../theme/vizTokens';
import { VisualizationContainer, PlaybackControls } from '../primitives';

/** Python names → objects, step by step: aliasing, mutation, copying, rebinding an immutable int. */
type Obj = { id: string; label: string; kind: 'list' | 'int' };
type Step = { code: string; names: [string, string][]; objs: Obj[]; note: string; hl?: string };

const L1 = (v: string): Obj => ({ id: 'L1', label: v, kind: 'list' });
const STEPS: Step[] = [
  { code: 'a = [1, 2, 3]', names: [['a', 'L1']], objs: [L1('[1, 2, 3]')], note: 'Python creates a list object, then binds the name a to it.', hl: 'a' },
  { code: 'b = a', names: [['a', 'L1'], ['b', 'L1']], objs: [L1('[1, 2, 3]')], note: 'No copy is made: b is a second name for the same object.', hl: 'b' },
  { code: 'b.append(4)', names: [['a', 'L1'], ['b', 'L1']], objs: [L1('[1, 2, 3, 4]')], note: 'The one list changes in place, so a sees the 4 too.', hl: 'L1' },
  { code: 'c = a.copy()', names: [['a', 'L1'], ['b', 'L1'], ['c', 'L2']], objs: [L1('[1, 2, 3, 4]'), { id: 'L2', label: '[1, 2, 3, 4]', kind: 'list' }], note: 'copy() builds a new list object with the same items; c points to it.', hl: 'c' },
  { code: 'a is b, a is c, a == c', names: [['a', 'L1'], ['b', 'L1'], ['c', 'L2']], objs: [L1('[1, 2, 3, 4]'), { id: 'L2', label: '[1, 2, 3, 4]', kind: 'list' }], note: '(True, False, True): is asks "same object?", == asks "equal values?".' },
  { code: 'x = 5;  y = x', names: [['x', 'I5'], ['y', 'I5']], objs: [{ id: 'I5', label: '5', kind: 'int' }], note: 'Same idea for numbers: x and y name the same int object 5.', hl: 'y' },
  { code: 'x += 1', names: [['x', 'I6'], ['y', 'I5']], objs: [{ id: 'I5', label: '5', kind: 'int' }, { id: 'I6', label: '6', kind: 'int' }], note: 'An int cannot change. x += 1 makes a new object 6 and moves x to it; y still names 5.', hl: 'x' },
];

export default function NameBindingDiagram() {
  const t = useVizTokens();
  const [step, setStep] = useState(0);
  const s = STEPS[step];
  const W = 520, H = 230, NX = 70, OX = 330;
  const nameY = (i: number) => 50 + i * 55;
  const objY = (id: string) => 60 + s.objs.findIndex((o) => o.id === id) * 95;
  return (
    <VisualizationContainer footer="Read every assignment as 'bind this name to that object'. Names live on the left, objects on the right; an arrow is a reference. Mutating an object (append) is seen through every name that points to it, while rebinding a name (x += 1 on an int) only moves that one arrow.">
      <PlaybackControls playing={false} onTogglePlay={() => {}} onReset={() => setStep(0)}
        onStepBack={() => setStep((x) => Math.max(0, x - 1))} onStepForward={() => setStep((x) => Math.min(STEPS.length - 1, x + 1))}
        disableBack={step === 0} disableForward={step === STEPS.length - 1} />
      <div style={{ fontFamily: 'monospace', fontSize: 14, background: t.surfaceAlt, borderRadius: 8, padding: '8px 12px', margin: '8px 0', color: t.textPrimary }}>
        {`>>> ${s.code}`}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Step ${step + 1}: ${s.note}`} style={{ maxWidth: W }}>
        <defs>
          <marker id="nb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={t.accentPrimary} />
          </marker>
        </defs>
        <text x={NX} y={22} textAnchor="middle" fontSize={13} fill={t.textSecondary}>names</text>
        <text x={OX + 70} y={22} textAnchor="middle" fontSize={13} fill={t.textSecondary}>objects (in memory)</text>
        {s.names.map(([n, id], i) => (
          <g key={n}>
            <path d={`M ${NX + 26} ${nameY(i)} C ${NX + 140} ${nameY(i)}, ${OX - 110} ${objY(id)}, ${OX - 4} ${objY(id)}`} fill="none" stroke={t.accentPrimary} strokeWidth={s.hl === n ? 3 : 2} markerEnd="url(#nb-arrow)" />
            <rect x={NX - 26} y={nameY(i) - 16} width={52} height={32} rx={6} fill={s.hl === n ? t.accentWarn : t.surface} stroke={t.textPrimary} strokeWidth={1.6} />
            <text x={NX} y={nameY(i) + 5} textAnchor="middle" fontSize={16} fontFamily="monospace" fill={t.textPrimary}>{n}</text>
          </g>
        ))}
        {s.objs.map((o) => (
          <g key={o.id}>
            <rect x={OX} y={objY(o.id) - 26} width={150} height={52} rx={8} fill={s.hl === o.id ? t.accentWarn : t.surfaceAlt} stroke={t.textPrimary} strokeWidth={1.6} />
            <text x={OX + 75} y={objY(o.id) - 6} textAnchor="middle" fontSize={11} fill={t.textSecondary}>{o.kind === 'list' ? 'list (mutable)' : 'int (immutable)'}</text>
            <text x={OX + 75} y={objY(o.id) + 14} textAnchor="middle" fontSize={16} fontFamily="monospace" fill={t.textPrimary}>{o.label}</text>
          </g>
        ))}
      </svg>
      <p style={{ margin: '6px 0 0', color: t.textPrimary, fontSize: 15 }}>{`Step ${step + 1} of ${STEPS.length}: ${s.note}`}</p>
    </VisualizationContainer>
  );
}
