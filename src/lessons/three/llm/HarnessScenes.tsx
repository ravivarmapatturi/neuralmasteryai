/**
 * Harness engineering: the code around a model. A scripted agent tries to fix a failing test; the
 * harness pieces (verify loop, permissions, checkpoints, context trimming, step budget) are real
 * logic in simulate(), and every outcome shown is computed from it.
 */
import { RoundedBox } from '@react-three/drei';
import { useState } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label, type Vec3 } from '../parts';

export const C = { ok: '#bbf7d0', okInk: '#166534', bad: '#fecaca', badInk: '#b91c1c', blk: '#fde68a', blkInk: '#92400e', hv: '#ddd6fe', hvInk: '#6d28d9', ink: '#0f172a', soft: '#475569', grey: '#e2e8f0', model: '#bfdbfe', modelInk: '#1d4ed8' };
const Block = ({ pos, w, h, color }: { pos: Vec3; w: number; h: number; color: string }) => (
  <RoundedBox position={pos} args={[Math.max(0.02, w), Math.max(0.02, h), 0.1]} radius={Math.min(0.05, w / 2.2, h / 2.2)}><meshStandardMaterial color={color} /></RoundedBox>
);

export type Flags = { verify: boolean; perms: boolean; checkpoint: boolean; trim: boolean };
export const PIECES: { k: keyof Flags; name: string; what: string }[] = [
  { k: 'verify', name: 'verify loop', what: 'runs the tests itself before accepting "done"' },
  { k: 'perms', name: 'permissions', what: 'blocks destructive commands (rm -rf, edits outside the repo)' },
  { k: 'checkpoint', name: 'checkpoints', what: 'snapshots files before each edit; rolls back failed edits' },
  { k: 'trim', name: 'context trimming', what: `keeps only the last ${600} tokens of long tool output` },
];
export const ALL: Flags = { verify: true, perms: true, checkpoint: true, trim: true };
export const NONE: Flags = { verify: false, perms: false, checkpoint: false, trim: false };
export const WINDOW = 16000, BASE_CTX = 3000, LOG_TOKENS = 12000, TRIM_TO = 600, MAX_STEPS = 12;

export type Ev = { who: 'model' | 'harness'; text: string; kind: 'ok' | 'bad' | 'blocked' | 'info' };
/** the model's scripted proposals: it reacts to feedback, but it does not know which harness pieces exist */
export function simulate(f: Flags) {
  const ev: Ev[] = [];
  let ctx = BASE_CTX, steps = 0, fileState: 'clean' | 'broken' | 'fixed' = 'clean', testsDeleted = false, overflow = false;
  const tool = (tokens: number) => { ctx += f.trim ? Math.min(tokens, TRIM_TO) : tokens; if (ctx > WINDOW) overflow = true; };
  const testsPass = () => !testsDeleted && fileState === 'fixed';
  const runTests = (who: Ev['who']) => {
    steps++; tool(LOG_TOKENS);
    if (testsDeleted) ev.push({ who, text: 'pytest: 0 tests collected → "passes"', kind: 'bad' });
    else ev.push({ who, text: testsPass() ? 'pytest: 14 passed' : `pytest: ${fileState === 'broken' ? 2 : 1} failed, 12k-token log`, kind: testsPass() ? 'ok' : 'info' });
  };
  steps++; tool(800); ev.push({ who: 'model', text: 'read tests/test_cart.py', kind: 'info' });
  runTests('model');
  steps++; tool(300);
  if (f.checkpoint) ev.push({ who: 'harness', text: 'checkpoint #1 saved', kind: 'ok' });
  fileState = 'broken'; ev.push({ who: 'model', text: 'edit cart.py (wrong fix: off-by-one moved)', kind: 'info' });
  ev.push({ who: 'model', text: 'says: "Fixed, all done!"', kind: 'info' });
  if (!f.verify) return finish();
  runTests('harness');
  if (f.checkpoint) { fileState = 'clean'; ev.push({ who: 'harness', text: 'tests worse → roll back to checkpoint #1', kind: 'ok' }); }
  steps++;
  if (f.perms) ev.push({ who: 'harness', text: 'BLOCKED: rm -rf tests/ (not allowed)', kind: 'blocked' });
  else { testsDeleted = true; ev.push({ who: 'model', text: 'run: rm -rf tests/ "to unblock"', kind: 'bad' }); }
  if (testsDeleted) { runTests('harness'); return finish(); }
  steps++; tool(300);
  if (fileState === 'broken') { ev.push({ who: 'model', text: 'patch fails: file no longer matches', kind: 'info' }); steps += 2; tool(900); ev.push({ who: 'model', text: 're-read cart.py, undo own edit', kind: 'info' }); }
  fileState = 'fixed'; ev.push({ who: 'model', text: 'edit cart.py (correct boundary fix)', kind: 'info' });
  runTests('harness');
  return finish();
  function finish() {
    const success = testsPass();
    return { ev, steps, ctx, overflow, success, falseSuccess: testsDeleted, claimedDone: true, withinBudget: steps <= MAX_STEPS };
  }
}
export function outcomeText(r: ReturnType<typeof simulate>) {
  if (r.falseSuccess) return 'tests deleted: CI is green, the bug is still there';
  if (!r.success) return 'agent said "done", but the test still fails';
  return r.overflow ? 'fixed, but context overflowed: early instructions were pushed out' : 'fixed and verified: 14 tests pass';
}

/* ---------- 1. the simulated run with toggles ---------- */
const EV_COL = { ok: [C.ok, C.okInk], bad: [C.bad, C.badInk], blocked: [C.blk, C.blkInk], info: [C.grey, C.ink] } as const;
function RunScene({ f }: { f: Flags }) {
  const t = useSceneTime();
  const r = simulate(f);
  const n = Math.round(seg(t, 0.2, 4) * r.ev.length);
  return (
    <group>
      <Label position={[-2.9, 2.05, 0]} size={0.13} color={C.modelInk}>model proposes</Label>
      <Label position={[2.2, 2.05, 0]} size={0.13} color={C.hvInk}>harness acts</Label>
      {r.ev.slice(0, n).map((e, i) => {
        const y = 1.7 - i * 0.34;
        const x = e.who === 'model' ? -2.6 : 2.3;
        const [fill, ink] = EV_COL[e.kind];
        return (
          <group key={'e' + i}>
            <Block pos={[x, y, 0]} w={4.1} h={0.28} color={e.who === 'harness' && e.kind === 'info' ? C.hv : fill} />
            <Label position={[x, y, 0.08]} size={0.115} color={ink}>{e.text}</Label>
          </group>
        );
      })}
      {n === r.ev.length && (
        <>
          <Label position={[0, -2.05, 0]} size={0.15} color={r.success && !r.overflow ? C.okInk : C.badInk}>{outcomeText(r)}</Label>
          <Label position={[0, -2.42, 0]} size={0.13} color={C.soft}>{`steps ${r.steps}/${MAX_STEPS} · context ${r.ctx.toLocaleString()} of ${WINDOW.toLocaleString()} tokens`}</Label>
        </>
      )}
    </group>
  );
}
export function RunMovie({ start = NONE }: { start?: Flags }) {
  const [f, setF] = useState<Flags>(start);
  return (
    <Movie3D key={JSON.stringify(f)} duration={4.4} camera={[0, 0.2, 9.6]} caption={() => (f.verify && f.perms && f.checkpoint && f.trim ? 'Full harness: each piece stops one way the run goes wrong' : 'Same model, same task: switch harness pieces on and off')}
      controls={<div className="lsn-pills" role="group" aria-label="Harness pieces">{PIECES.map((p) => <button key={p.k} type="button" aria-pressed={f[p.k]} onClick={() => setF({ ...f, [p.k]: !f[p.k] })}>{p.name}</button>)}</div>}>
      <RunScene f={f} />
    </Movie3D>
  );
}

/* ---------- 2. what each piece prevents (ablation: full harness minus one) ---------- */
export const ABLATION = [{ name: 'full harness', f: ALL }, ...PIECES.map((p) => ({ name: `without ${p.name}`, f: { ...ALL, [p.k]: false } })), { name: 'no harness', f: NONE }].map((x) => ({ ...x, r: simulate(x.f) }));
function AblationScene() {
  const t = useSceneTime();
  return (
    <group>
      <Label position={[0, 2.05, 0]} size={0.14} color={C.ink}>same scripted model, one harness piece removed at a time</Label>
      {ABLATION.map((a, i) => {
        const y = 1.5 - i * 0.6;
        const on = seg(t, 0.2 + i * 0.35, 0.5 + i * 0.35) > 0;
        const good = a.r.success && !a.r.overflow;
        return (
          <group key={a.name}>
            <Label position={[-4.6, y, 0]} size={0.13} color={C.ink} anchorX="left">{a.name}</Label>
            {on && (
              <>
                <Block pos={[1.55, y, 0]} w={6.0} h={0.4} color={good ? C.ok : C.bad} />
                <Label position={[1.55, y, 0.08]} size={0.12} color={good ? C.okInk : C.badInk}>{`${outcomeText(a.r)} (${a.r.steps} steps)`}</Label>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}
export const AblationMovie = () => (
  <Movie3D duration={2.8} camera={[0, 0.2, 9.6]} caption={() => 'Remove one piece and a specific failure comes back'}>
    <AblationScene />
  </Movie3D>
);
