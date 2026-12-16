/**
 * Computer-use agents on one world: an agent filling a sign-up form on an 800×500 px screen.
 * The screen is a list of element boxes; every click is hit-tested against them, so misclicks are real.
 * Screenshot tokens use the width × height / 750 estimate; accessibility-tree tokens use characters / 4.
 * The model is assumed to point at element centres perfectly; failures come from the harness and the page.
 */
import { useState } from 'react';
import Movie3D, { ease, seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

/* LOGIC START */
export const W = 800, H = 500;
export interface El { id: string; role: string; name: string; x: number; y: number; w: number; h: number }
export const BANNER_H = 70;
export function screen(banner: boolean): El[] {
  const s = banner ? BANNER_H : 0;
  const els: El[] = [
    { id: 'name', role: 'textbox', name: 'Full name', x: 60, y: 40 + s, w: 340, h: 44 },
    { id: 'email', role: 'textbox', name: 'Email', x: 60, y: 110 + s, w: 340, h: 44 },
    { id: 'plan', role: 'combobox', name: 'Plan', x: 60, y: 180 + s, w: 340, h: 44 },
    { id: 'terms', role: 'checkbox', name: 'I accept the terms', x: 60, y: 250 + s, w: 30, h: 30 },
    { id: 'cancel', role: 'button', name: 'Cancel', x: 60, y: 330 + s, w: 150, h: 50 },
    { id: 'submit', role: 'button', name: 'Submit', x: 250, y: 330 + s, w: 150, h: 50 },
  ];
  return banner ? [{ id: 'banner', role: 'banner', name: 'We use cookies', x: 0, y: 0, w: W, h: BANNER_H }, ...els] : els;
}
export const centre = (e: El): [number, number] => [e.x + e.w / 2, e.y + e.h / 2];
export const hit = (els: El[], px: number, py: number) => els.find((e) => px >= e.x && px <= e.x + e.w && py >= e.y && py <= e.y + e.h) ?? null;

export const SCREENSHOT_TOK = Math.round((W * H) / 750);
export const treeText = (els: El[]) => els.map((e, i) => `[${i}] ${e.role} "${e.name}"`).join('\n');
export const TREE_TOK = Math.ceil(treeText(screen(false)).length / 4);

export interface Act { kind: 'click' | 'type' | 'key'; target: string; text?: string }
export const GOAL: Act[] = [
  { kind: 'click', target: 'name' }, { kind: 'type', target: 'name', text: 'Test User' },
  { kind: 'click', target: 'email' }, { kind: 'type', target: 'email', text: 'test@mail.test' },
  { kind: 'click', target: 'terms' }, { kind: 'click', target: 'submit' },
];
/** a cookie banner loads just after the model's screenshot for this action index, shifting the form down */
export const SHIFT_AT = 4;

export interface Step { n: number; act: string; point: [number, number] | null; landed: string; ok: boolean; banner: boolean; tokens: number; note: string }
export type Mode = 'pixels' | 'tree';

export function runAgent(mode: Mode) {
  const steps: Step[] = [];
  let banner = false;
  const push = (s: Omit<Step, 'n'>) => steps.push({ n: steps.length + 1, ...s });
  for (let i = 0; i < GOAL.length; i++) {
    const a = GOAL[i];
    const seen = screen(banner);                 // what the model looked at
    if (i === SHIFT_AT) banner = true;           // the page changes before the action lands
    const now = screen(banner);                  // what the action actually hits
    const cost = mode === 'pixels' ? SCREENSHOT_TOK : Math.ceil(treeText(seen).length / 4);
    if (a.kind === 'type') { push({ act: `type "${a.text}"`, point: null, landed: a.target, ok: true, banner, tokens: cost, note: 'typed into the focused field' }); continue; }
    if (a.target === 'submit') push({ act: 'ask user: submit the form?', point: null, landed: 'permission', ok: true, banner, tokens: 0, note: 'side effect → human approves' });
    if (mode === 'tree') {
      const el = now.find((e) => e.id === a.target)!;
      push({ act: `click element "${el.name}"`, point: centre(el), landed: el.id, ok: true, banner, tokens: cost, note: 'resolved by element, not by position' });
      continue;
    }
    const p = centre(seen.find((e) => e.id === a.target)!);
    const got = hit(now, p[0], p[1]);
    const ok = got?.id === a.target;
    push({ act: `click(${p[0]}, ${p[1]})`, point: p, landed: got?.id ?? 'nothing', ok, banner, tokens: cost, note: ok ? 'next screenshot confirms it' : `misclick: hit ${got?.name ?? 'empty space'}` });
    if (!ok) {
      if (got?.role === 'combobox') push({ act: 'key("Escape")', point: null, landed: 'plan', ok: true, banner, tokens: SCREENSHOT_TOK, note: 'close the menu it opened by mistake' });
      const q = centre(now.find((e) => e.id === a.target)!);
      const again = hit(now, q[0], q[1]);
      push({ act: `click(${q[0]}, ${q[1]})`, point: q, landed: again?.id ?? 'nothing', ok: again?.id === a.target, banner, tokens: SCREENSHOT_TOK, note: 'retry with fresh coordinates' });
    }
  }
  const tokens = steps.reduce((s, x) => s + x.tokens, 0);
  return { steps, tokens, misclicks: steps.filter((s) => !s.ok).length, actions: steps.filter((s) => s.landed !== 'permission').length };
}
export const PIX = runAgent('pixels');
export const TREE = runAgent('tree');

/** the scaling bug: screenshots are downscaled before the model sees them; the harness forgets to scale clicks back */
export const SCALE = 0.8;
export const scaleBug = (fix: boolean) => GOAL.filter((a) => a.kind === 'click').map((a) => {
  const el = screen(false).find((e) => e.id === a.target)!;
  const [cx, cy] = centre(el);
  const mx = Math.round(cx * SCALE), my = Math.round(cy * SCALE);   // what the model outputs, in its smaller image
  const px = fix ? Math.round(mx / SCALE) : mx, py = fix ? Math.round(my / SCALE) : my;
  const got = hit(screen(false), px, py);
  return { target: a.target, model: [mx, my] as [number, number], click: [px, py] as [number, number], landed: got?.id ?? 'nothing', ok: got?.id === a.target };
});
/* LOGIC END */

const C = { ink: '#0f172a', soft: '#475569', ok: '#16a34a', bad: '#dc2626' };
const S = 0.0075;                       // scene units per pixel
const OX = -4.5, OY = 2.0;              // top-left of the drawn screen
const sx = (px: number) => OX + px * S, sy = (py: number) => OY - py * S;
const FILLS: Record<string, string> = { textbox: '#ffffff', combobox: '#ffffff', checkbox: '#ffffff', button: '#e0e7ff', banner: '#fef3c7' };

function Screen({ els, filled, click, ok }: { els: El[]; filled: Record<string, string>; click: [number, number] | null; ok: boolean }) {
  return (
    <group>
      <mesh position={[sx(W / 2), sy(H / 2), -0.1]}><boxGeometry args={[W * S + 0.1, H * S + 0.1, 0.05]} /><meshStandardMaterial color="#e2e8f0" /></mesh>
      <mesh position={[sx(W / 2), sy(H / 2), -0.06]}><boxGeometry args={[W * S, H * S, 0.04]} /><meshStandardMaterial color="#f8fafc" /></mesh>
      {els.map((e) => (
        <group key={`el-${e.id}`}>
          <mesh position={[sx(e.x + e.w / 2), sy(e.y + e.h / 2), 0]}><boxGeometry args={[e.w * S, e.h * S, 0.06]} /><meshStandardMaterial color={filled[e.id] === 'checked' ? '#86efac' : FILLS[e.role]} /></mesh>
          <Label position={[e.role === 'checkbox' ? sx(e.x + e.w + 8) : sx(e.x + 8), sy(e.y + e.h / 2), 0.08]} size={0.11} color={C.soft} anchorX="left">
            {e.role === 'textbox' && filled[e.id] ? filled[e.id] : e.name}
          </Label>
        </group>
      ))}
      {click && (
        <group position={[sx(click[0]), sy(click[1]), 0.2]}>
          <mesh><ringGeometry args={[0.07, 0.11, 24]} /><meshBasicMaterial color={ok ? C.ok : C.bad} /></mesh>
          <Label position={[-0.16, 0, 0]} size={0.11} anchorX="right" color={ok ? C.ok : C.bad}>{`(${click[0]}, ${click[1]})`}</Label>
        </group>
      )}
    </group>
  );
}

/* ---------- 1. the screenshot → action loop ---------- */
function LoopScene({ mode, k }: { mode: Mode; k: number }) {
  const t = useSceneTime();
  const run = mode === 'pixels' ? PIX : TREE;
  const st = run.steps[k - 1];
  const filled: Record<string, string> = {};
  run.steps.slice(0, k).forEach((s) => {
    if (s.act.startsWith('type')) filled[s.landed] = s.act.slice(6, -1);
    if (s.landed === 'terms' && s.ok) filled.terms = 'checked';
  });
  const g = ease(seg(t, 0.1, 0.7));
  const used = run.steps.slice(0, k).reduce((a, s) => a + s.tokens, 0);
  return (
    <group>
      <Screen els={screen(st.banner)} filled={filled} click={g > 0.5 ? st.point : null} ok={st.ok} />
      <Label position={[1.85, 2.0, 0]} size={0.13} color={C.ink} anchorX="left">{`step ${st.n} of ${run.steps.length}`}</Label>
      {run.steps.slice(Math.max(0, k - 7), k).map((s, i, arr) => (
        <Label key={`log-${s.n}`} position={[1.85, 1.6 - i * 0.36, 0]} size={0.11} color={i === arr.length - 1 ? (s.ok ? C.ink : C.bad) : '#94a3b8'} anchorX="left" maxWidth={3.3}>{`${s.n}. ${s.act.replace('click element ', 'click ').replace('ask user: submit the form?', 'ask user: submit?')}`}</Label>
      ))}
      <Label position={[1.85, -1.25, 0]} size={0.12} color={st.ok ? C.ok : C.bad} anchorX="left" maxWidth={2.7}>{st.note}</Label>
      <Label position={[0, -2.15, 0]} size={0.14} color={C.ink}>{`${mode === 'pixels' ? `screenshot ≈ ${SCREENSHOT_TOK} tokens per look` : `accessibility tree ≈ ${TREE_TOK} tokens per look`} · used so far ${used.toLocaleString()} · misclicks ${run.steps.slice(0, k).filter((s) => !s.ok).length}`}</Label>
    </group>
  );
}
export function LoopMovie({ start = 'pixels' as Mode, step = 1 }) {
  const [mode, setMode] = useState<Mode>(start);
  const run = mode === 'pixels' ? PIX : TREE;
  const [k, setK] = useState(step);
  const kk = Math.min(k, run.steps.length);
  return (
    <Movie3D key={`${mode}-${kk}`} duration={0.9} camera={[0, 0.2, 9.6]} caption={() => (mode === 'pixels' ? 'Screenshot, click at (x, y), look again' : 'Act on accessibility-tree elements')}
      controls={
        <>
          <div className="lsn-pills" role="group" aria-label="Grounding">
            <button type="button" aria-pressed={mode === 'pixels'} onClick={() => setMode('pixels')}>screenshot + coordinates</button>
            <button type="button" aria-pressed={mode === 'tree'} onClick={() => setMode('tree')}>accessibility tree</button>
          </div>
          <label className="m3d-range">Step <b>{kk}</b><input type="range" min={1} max={run.steps.length} value={kk} onChange={(e) => setK(Number(e.target.value))} /></label>
        </>
      }>
      <LoopScene mode={mode} k={kk} />
    </Movie3D>
  );
}

/* ---------- 2. the scaling bug ---------- */
function ScaleScene({ fix }: { fix: boolean }) {
  const t = useSceneTime();
  const rows = scaleBug(fix);
  const shown = Math.round(seg(t, 0.2, 2) * rows.length);
  return (
    <group>
      <Screen els={screen(false)} filled={{}} click={null} ok />
      {rows.slice(0, shown).map((r) => (
        <group key={`sc-${r.target}`} position={[sx(r.click[0]), sy(r.click[1]), 0.2]}>
          <mesh><ringGeometry args={[0.06, 0.1, 24]} /><meshBasicMaterial color={r.ok ? C.ok : C.bad} /></mesh>
        </group>
      ))}
      <Label position={[1.85, 2.0, 0]} size={0.12} color={C.ink} anchorX="left" maxWidth={3.2}>{`model sees ${W * SCALE}×${H * SCALE}, screen is ${W}×${H}`}</Label>
      {rows.slice(0, shown).map((r, i) => (
        <Label key={`sr-${r.target}`} position={[1.85, 1.45 - i * 0.5, 0]} size={0.11} color={r.ok ? C.ok : C.bad} anchorX="left" maxWidth={2.7}>
          {`${r.target}: click (${r.click.join(', ')}) → ${r.ok ? 'hit ✓' : `hit ${r.landed}`}`}
        </Label>
      ))}
      {shown >= rows.length && <Label position={[0, -2.15, 0]} size={0.14} color={C.ink}>{`${rows.filter((r) => r.ok).length} of ${rows.length} clicks hit their target ${fix ? '(coordinates scaled back by 1 / ' + SCALE + ')' : '(coordinates used as-is)'}`}</Label>}
    </group>
  );
}
export function ScaleMovie() {
  const [fix, setFix] = useState(false);
  return (
    <Movie3D key={String(fix)} duration={2.3} camera={[0, 0.2, 9.6]} caption={() => (fix ? 'Scale clicks back to real screen pixels' : 'Downscaled screenshot, unscaled clicks')}
      controls={
        <div className="lsn-pills" role="group" aria-label="Scaling">
          <button type="button" aria-pressed={!fix} onClick={() => setFix(false)}>forget to rescale</button>
          <button type="button" aria-pressed={fix} onClick={() => setFix(true)}>rescale clicks</button>
        </div>
      }>
      <ScaleScene fix={fix} />
    </Movie3D>
  );
}
