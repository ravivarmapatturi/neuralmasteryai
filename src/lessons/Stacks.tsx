import { useMemo, useState } from 'react';
import LessonShell, { type LessonStep } from './LessonShell';
import {
  BracketsMovie,
  LifoOperationsMovie,
  MonotonicStackMovie,
  PopUndoMovie,
  PostfixEvalMovie,
  PushActionMovie,
  ReplayVsStackMovie,
  StackPitfallsMovie,
  StackRecapMovie,
  UndoRedoMovie,
} from './three/StacksScenes';

/* ---------- step 5 extra: interactive Undo / Redo cart sandbox ---------- */
const CART_ACTIONS = ['Add Mug', 'Qty +1', 'Coupon10', 'GiftWrap', 'Add Hat'] as const;

function UndoRedoSandbox() {
  const [undoStack, setUndoStack] = useState<string[]>(['Add Mug', 'Qty +1', 'Coupon10']);
  const [redoStack, setRedoStack] = useState<string[]>(['GiftWrap']);
  const [status, setStatus] = useState('Try Undo, Redo, or add a new action to watch redo_stack clear.');

  const doAction = (action: string) => {
    setUndoStack((u) => [...u, action]);
    setRedoStack((r) => {
      if (r.length > 0) {
        setStatus(`Pushed "${action}" to undo_stack and cleared ${r.length} stale redo item(s)!`);
      } else {
        setStatus(`Pushed "${action}" onto undo_stack.`);
      }
      return [];
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const popped = undoStack[undoStack.length - 1];
    setUndoStack((u) => u.slice(0, -1));
    setRedoStack((r) => [...r, popped]);
    setStatus(`Undo popped "${popped}" from undo_stack and pushed it onto redo_stack.`);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const popped = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((u) => [...u, popped]);
    setStatus(`Redo popped "${popped}" from redo_stack and pushed it back onto undo_stack.`);
  };

  const reset = () => {
    setUndoStack(['Add Mug', 'Qty +1', 'Coupon10']);
    setRedoStack(['GiftWrap']);
    setStatus('Reset to 3 items in undo_stack and 1 item in redo_stack.');
  };

  return (
    <div className="lsn-calc">
      <div className="lsn-pills" role="group" aria-label="New cart edit">
        {CART_ACTIONS.map((act) => (
          <button key={act} type="button" onClick={() => doAction(act)}>
            + {act}
          </button>
        ))}
      </div>

      <div className="lsn-row">
        <button type="button" className="lsn-btn" onClick={handleUndo} disabled={undoStack.length === 0}>
          Undo (pop undo → push redo)
        </button>
        <button type="button" className="lsn-btn" onClick={handleRedo} disabled={redoStack.length === 0}>
          Redo (pop redo → push undo)
        </button>
        <button type="button" className="lsn-btn lsn-btn--ghost" onClick={reset}>
          Reset
        </button>
      </div>

      <div className="lsn-row" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <p className="lsn-stats" style={{ margin: '0 0 0.35rem' }}>
            <b>undo_stack</b> (bottom → top, size {undoStack.length})
          </p>
          <div className="lsn-chips" style={{ margin: 0 }}>
            {undoStack.length === 0 ? (
              <span className="lsn-chip" style={{ background: '#f1f5f9' }}>
                <small>empty</small>
              </span>
            ) : (
              undoStack.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="lsn-chip"
                  style={{ background: idx === undoStack.length - 1 ? '#bfdbfe' : '#eff6ff' }}
                >
                  <b>{item}</b>
                  <small>{idx === undoStack.length - 1 ? 'top' : `slot ${idx}`}</small>
                </span>
              ))
            )}
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <p className="lsn-stats" style={{ margin: '0 0 0.35rem' }}>
            <b>redo_stack</b> (bottom → top, size {redoStack.length})
          </p>
          <div className="lsn-chips" style={{ margin: 0 }}>
            {redoStack.length === 0 ? (
              <span className="lsn-chip" style={{ background: '#f1f5f9' }}>
                <small>empty</small>
              </span>
            ) : (
              redoStack.map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="lsn-chip"
                  style={{ background: idx === redoStack.length - 1 ? '#fde68a' : '#fef3c7' }}
                >
                  <b>{item}</b>
                  <small>{idx === redoStack.length - 1 ? 'top' : `slot ${idx}`}</small>
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      <p className="lsn-note">{status}</p>
    </div>
  );
}

/* ---------- step 6 extra: interactive bracket validator ---------- */
const MATCH: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

function traceBrackets(text: string): { steps: string[]; ok: boolean; reason: string } {
  const stack: string[] = [];
  const steps: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '(' || ch === '[' || ch === '{') {
      stack.push(ch);
      steps.push(`i=${i} '${ch}' -> push('${ch}') · stack=[${stack.join('')}]`);
    } else if (ch === ')' || ch === ']' || ch === '}') {
      const top = stack[stack.length - 1];
      if (!top || top !== MATCH[ch]) {
        steps.push(`i=${i} '${ch}' -> top is '${top ?? 'empty'}' != '${MATCH[ch]}' (fail)`);
        return { steps, ok: false, reason: `Mismatch at index ${i}: expected '${MATCH[ch]}', saw '${top ?? 'empty stack'}'.` };
      }
      stack.pop();
      steps.push(`i=${i} '${ch}' -> matches '${top}', pop() · stack=[${stack.join('')}]`);
    }
  }
  if (stack.length > 0) {
    return { steps, ok: false, reason: `End of input with leftover opener(s) [${stack.join('')}] on the stack.` };
  }
  return { steps, ok: true, reason: 'Balanced! Every closer matched the top opener and the stack ended empty.' };
}

function BracketSandbox() {
  const [expr, setExpr] = useState('([{}])');
  const result = useMemo(() => traceBrackets(expr), [expr]);

  return (
    <div className="lsn-calc">
      <div className="lsn-pills" role="group" aria-label="Preset bracket strings">
        {['([{}])', '([)]', '(()', '{[a+(b*c)]}', '())'].map((preset) => (
          <button key={preset} type="button" aria-pressed={expr === preset} onClick={() => setExpr(preset)}>
            {preset}
          </button>
        ))}
      </div>

      <label className="lsn-field">
        <span>Type brackets or a formula:</span>
        <input value={expr} maxLength={32} onChange={(e) => setExpr(e.target.value)} />
      </label>

      <div className="lsn-chips" aria-label="Trace steps">
        {result.steps.slice(-6).map((s, idx) => (
          <span key={idx} className="lsn-chip lsn-chip--chunk" style={{ background: '#f8fafc' }}>
            <span>{s}</span>
          </span>
        ))}
      </div>

      <p className={result.ok ? 'lsn-calc__ok' : 'lsn-calc__bad'}>{result.reason}</p>
    </div>
  );
}

const STEPS: LessonStep[] = [
  {
    title: 'Undo that replays the whole cart history',
    body: (
      <>
        <p>
          Maya builds an Undo button for Contoso's shopping cart. Version 1 saves a log of 50 edits; every time a
          shopper clicks Undo, the app wipes the cart and replays edits 1 through 49 from scratch.
        </p>
        <p>
          Replaying 49 actions to undo one click wastes O(n) work per undo. Keeping a stack of reversible actions lets
          Undo inspect and reverse just the latest edit in O(1).
        </p>
      </>
    ),
    stage: <ReplayVsStackMovie />,
    takeaway: 'Replaying full history makes every Undo O(n), while popping the newest action is O(1).',
  },
  {
    title: 'Last in, first out',
    body: (
      <>
        <p>
          A stack obeys Last In, First Out (LIFO)—like a stack of plates where you always set a clean plate on top and
          lift the top plate off.
        </p>
        <p>
          Four core operations run in O(1) on the top of a dynamic array or linked list: <code>push(x)</code> places x
          on top, <code>pop()</code> removes and returns the top, <code>peek()</code> reads the top without removing
          it, and <code>is_empty()</code> checks size 0.
        </p>
      </>
    ),
    stage: <LifoOperationsMovie />,
    takeaway: 'Stacks restrict every access to the top, guaranteeing O(1) push, pop, and peek.',
  },
  {
    title: 'Step 1: push the newest action on top',
    body: (
      <>
        <p>
          The shopper clicks "Add Gift Wrap" as their 4th cart action. Calling <code>undo_stack.push(GiftWrap)</code>{' '}
          writes that action straight into the next free slot at the top of the stack.
        </p>
        <p>
          Nothing underneath shifts or rewrites: <code>Add Mug</code>, <code>Qty +1</code>, and <code>Coupon10</code>{' '}
          remain undisturbed below while <code>GiftWrap</code> becomes the new top in O(1).
        </p>
      </>
    ),
    stage: <PushActionMovie />,
    takeaway: 'Pushing places the newest record on top in O(1) without touching earlier items.',
  },
  {
    title: 'Step 2: undo pops the top and reverses it',
    body: (
      <>
        <p>
          Moments later, the shopper hits Undo. The cart calls <code>action = undo_stack.pop()</code>, lifting{' '}
          <code>GiftWrap</code> off the top and running its inverse operation (remove gift wrap).
        </p>
        <p>
          Immediately <code>Coupon10</code> stands exposed as the new top ready for a second Undo click, all in O(1)
          time without replaying <code>Add Mug</code> or <code>Qty +1</code>.
        </p>
      </>
    ),
    stage: <PopUndoMovie />,
    takeaway: 'Popping returns the latest command so you apply only its inverse in O(1).',
  },
  {
    title: 'Undo and redo in the Contoso cart',
    body: (
      <>
        <p>
          How do you support Redo too? Keep a second stack (<code>redo_stack</code>). Whenever Undo pops an action from{' '}
          <code>undo_stack</code>, push it onto <code>redo_stack</code>. Clicking Redo pops <code>redo_stack</code>,
          re-applies the action, and pushes it back to <code>undo_stack</code>.
        </p>
        <p>
          One critical rule: the instant the user performs a brand-new edit like adding a hat, clear{' '}
          <code>redo_stack</code> so stale redo history cannot collide with the new timeline.
        </p>
      </>
    ),
    stage: <UndoRedoMovie />,
    extra: { label: '✎ Try Undo / Redo', node: <UndoRedoSandbox /> },
    takeaway: 'Pair an Undo stack with a Redo stack, and clear Redo whenever a new action forks history.',
  },
  {
    title: 'Balanced brackets and the call stack',
    body: (
      <>
        <p>
          Whenever nested openers must close in exact reverse order—like <code>"([{}])"</code> in promo formulas or
          function frames on your CPU call stack—a stack matches pairs in O(n).
        </p>
        <p>
          Push every opener <code>(</code>, <code>[</code>, <code>{'{'}</code>. On a closer, check that the stack is
          non-empty and its top holds the matching opener before popping. After the scan, the stack must be empty.
        </p>
      </>
    ),
    stage: <BracketsMovie />,
    extra: { label: '✎ Try Bracket Checker', node: <BracketSandbox /> },
    takeaway: 'Push openers and match closers against the stack top to validate nesting in O(n).',
  },
  {
    title: 'Infix to postfix, then evaluate with a stack',
    body: (
      <>
        <p>
          How does a calculator know <code>3 + 4 * 2</code> equals <code>11</code> instead of <code>14</code>?
          Shunting-yard uses an operator stack to respect precedence (<code>*</code> binds tighter than <code>+</code>),
          rewriting infix <code>3 + 4 * 2</code> into postfix <code>3 4 2 * +</code>.
        </p>
        <p>
          Evaluating postfix needs just one number stack: push <code>3</code>, push <code>4</code>, push <code>2</code>,
          see <code>*</code> -&gt; pop <code>2</code> and <code>4</code>, push <code>4 * 2 = 8</code>; see <code>+</code>{' '}
          -&gt; pop <code>8</code> and <code>3</code>, push <code>3 + 8 = 11</code>.
        </p>
      </>
    ),
    stage: <PostfixEvalMovie />,
    takeaway: 'Use an operator stack to convert infix to postfix, then evaluate postfix with a value stack.',
  },
  {
    title: 'A monotonic stack finds the next cheaper day',
    body: (
      <>
        <p>
          Given daily prices <code>[80, 65, 70, 50, 60]</code>, Maya wants the next cheaper price for every day without
          nested loops. A monotonic increasing stack keeps indices whose cheaper day has not arrived yet.
        </p>
        <p>
          Day 0 (80) pushes. Day 1 (65 &lt; 80) pops 80 and assigns <code>65</code>, then pushes. Day 2 (70 &gt; 65)
          pushes cleanly. Day 3 (50) pops both <code>70</code> and <code>65</code>! Every index enters and leaves the
          stack at most once: O(n) total.
        </p>
      </>
    ),
    stage: <MonotonicStackMovie />,
    takeaway: 'A monotonic stack pops waiting indices the moment a smaller value arrives, solving next-smaller in O(n).',
  },
  {
    title: 'Empty pops, leftovers and the wrong end',
    body: (
      <>
        <p>
          Three common mistakes trip up stack code. Calling <code>pop()</code> or <code>peek()</code> on an empty stack
          (such as an extra closing <code>)</code> at the start) throws an index error unless you check length first.
        </p>
        <p>
          Second, after scanning brackets <code>"(()"</code>, leaving <code>'('</code> on the stack without asserting{' '}
          <code>len(stack) == 0</code> falsely reports valid! Third, pushing and popping at index 0 of a Python/JS
          array turns O(1) into O(n) shifts.
        </p>
      </>
    ),
    stage: <StackPitfallsMovie />,
    takeaway: 'Always check non-empty before pop/peek, assert empty at end of brackets, and use the tail.',
  },
  {
    title: 'Touch only the top',
    body: (
      <>
        <p>
          Whenever a problem revolves around reversing recent actions, matching nested pairs, evaluating expressions, or
          keeping waiting elements in monotonic order, reach for a stack.
        </p>
        <p>
          Limiting every edit to the top gives rock-solid O(1) push, pop, and peek—and amortized or strict O(n) total
          work across an entire input stream.
        </p>
      </>
    ),
    stage: <StackRecapMovie />,
    takeaway: 'Stacks power undo/redo, bracket validation, expression math, and O(n) monotonic scans.',
  },
];

export default function Stacks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
