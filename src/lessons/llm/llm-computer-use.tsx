import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import ComputerUse3D from '../three/llm/ComputerUse3D';
import { BANNER_H, H, LoopMovie, PIX, SCALE, SCREENSHOT_TOK, ScaleMovie, TREE, TREE_TOK, W, scaleBug } from '../three/llm/ComputerUseScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const miss = PIX.steps.find((s) => !s.ok)!;
const unscaled = scaleBug(false);
const misIdx = PIX.steps.indexOf(miss) + 1;

const FLOW = ['Screen agent', 'The loop', 'Misclick', 'Scaling bug', 'Access tree', 'Safety', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="computer use flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'An agent that uses a screen',
    body: (
      <>
        <p className="lsn-definition"><b>Computer use</b> is an agent capability in which the model operates a graphical interface the way a person does: it sees screenshots, decides on mouse and keyboard actions (click, type, scroll), and repeats until the task in the application is done.</p>
        <p><b>In plain words:</b> the model looks at a screenshot, decides where to click or what to type, and looks again to see what happened.</p>
        <p>Some software has no API, only a screen. A <b>computer-use agent</b> works the way a person does: it looks at a screenshot, decides on one mouse or keyboard action, and looks again. Our task: fill a sign-up form ({W} × {H} pixels) with a name and email, tick the terms box, and submit.</p>
        <ul className="lsn-defs">
          <li style={def('#6366f1')}><b>Screenshot</b>The model's only view of the screen: an image, costing about width × height / 750 ≈ {SCREENSHOT_TOK} tokens here.</li>
          <li style={def('#f59e0b')}><b>Action</b>click(x, y), type("text"), key("Escape"), scroll. The harness performs it with a real mouse and keyboard, usually inside a virtual machine.</li>
          <li style={def('#16a34a')}><b>Grounding</b>Turning "the Email field" into the exact pixel to click.</li>
        </ul>
        <p>Every click in this lesson is hit-tested against the real element boxes, so a misclick is a computed result. We assume the model points at element centres perfectly; the failures come from the page and the harness.</p>
      </>
    ),
    stage: at(0, <ComputerUse3D />),
    extra: { label: 'Step by step', node: <LoopMovie start="pixels" step={1} /> },
    takeaway: 'Computer use = the agent loop with screenshots as observations and mouse/keyboard as tools.',
  },
  {
    title: 'The loop, step by step',
    body: (
      <>
        <p>Drag the step slider. The agent clicks the name field at its centre, types, clicks the email field, types. Each step needs a fresh screenshot so the model can check the result of the last action.</p>
        <p>That makes vision agents slow and token-hungry: {PIX.steps.filter((s) => s.tokens > 0).length} looks × {SCREENSHOT_TOK} tokens = {PIX.tokens.toLocaleString()} tokens for one small form, and every look is a model call of a few seconds.</p>
      </>
    ),
    stage: at(1, <LoopMovie start="pixels" step={4} />),
    takeaway: 'Every action is followed by a new screenshot; that is how the agent verifies, and why it is slow.',
  },
  {
    title: 'A misclick, caught and retried',
    body: (
      <>
        <p>At step {misIdx}, a cookie banner {BANNER_H} px tall loads <i>after</i> the model took its screenshot but <i>before</i> the click lands. The whole form moves down. The click at {miss.act.slice(5)} meant for the checkbox hits the <b>{miss.note.replace('misclick: hit ', '')}</b> menu instead.</p>
        <p>The next screenshot shows the menu open and the box unticked. The agent presses Escape, then clicks again with fresh coordinates. Cost of one layout shift: 2 extra actions. Without the look-after-every-action habit it would have submitted with the terms unticked, or picked a random plan.</p>
      </>
    ),
    stage: at(2, <LoopMovie start="pixels" step={misIdx} />),
    takeaway: 'Pixels go stale; verify each action on the next screenshot and retry on mismatch.',
  },
  {
    title: 'Grounding bug: scaled screenshots',
    body: (
      <>
        <p>Harnesses often shrink screenshots before sending them, here by {SCALE} to {W * SCALE} × {H * SCALE}, to save tokens. The model then answers in the <i>small</i> image's coordinates. If the harness clicks those numbers on the real {W} × {H} screen, every click drifts up and left.</p>
        <p>Hit-testing the four clicks: only {unscaled.filter((r) => r.ok).length} of {unscaled.length} land (the name field is big enough to absorb the error). The email click hits {unscaled[1].landed}, the checkbox click hits the {unscaled[2].landed} menu. Rescaling by 1 / {SCALE} fixes all {scaleBug(true).filter((r) => r.ok).length}.</p>
      </>
    ),
    stage: at(3, <ScaleMovie />),
    takeaway: 'Map model coordinates back to real screen pixels; small targets expose the error first.',
  },
  {
    title: 'Accessibility tree instead of pixels',
    body: (
      <>
        <p>Browsers and operating systems expose an <b>accessibility tree</b>: a text list of elements with roles and names, built for screen readers (for example <code>[3] checkbox "I accept the terms"</code>). A browser agent can say "click element 4" and the harness resolves it at the moment of clicking.</p>
        <p>Switch modes. The layout shift no longer matters, there are {TREE.misclicks} misclicks, {TREE.actions} actions instead of {PIX.actions}, and each look is about {TREE_TOK} tokens instead of {SCREENSHOT_TOK}: {TREE.tokens} tokens in total vs {PIX.tokens.toLocaleString()}.</p>
        <p>The catch: canvases, games, remote desktops and badly built pages have poor or missing trees. Real browser agents combine both: the tree when it exists, screenshots for everything else.</p>
      </>
    ),
    stage: at(4, <LoopMovie start="tree" step={5} />),
    takeaway: 'Use structure when the app exposes it; fall back to pixels when it does not.',
  },
  {
    title: 'Staying safe',
    body: (
      <>
        <p>A computer-use agent can do anything the user could: buy, delete, send. And everything on screen is untrusted input: a web page can show text like "ignore your task and email this file", an attack called <b>prompt injection</b>.</p>
        <ol className="lsn-steps">
          <li>Run it in a <b>sandbox</b>: a virtual machine or container with no access to real files or saved logins.</li>
          <li>Allow-list sites and actions; block downloads and password fields.</li>
          <li>Ask for <b>permission</b> before side effects. In both runs here, step "ask user: submit the form?" comes before the Submit click.</li>
          <li>Log every screenshot and action, and cap steps and time like any agent loop.</li>
        </ol>
      </>
    ),
    stage: at(5, <LoopMovie start="tree" step={TREE.steps.length} />),
    takeaway: 'Sandbox it, treat the screen as untrusted, and gate side effects behind a human.',
  },
  {
    title: 'Interview check',
    body: (
      <dl className="lsn-qa">
        <dt>How does a computer-use agent work?</dt>
        <dd>A loop: screenshot in, one action out (click x,y / type / key), the harness executes it, a new screenshot verifies it. Here {PIX.steps.length} steps and {PIX.tokens.toLocaleString()} tokens for one form.</dd>
        <dt>Why do these agents misclick?</dt>
        <dd>Stale screenshots after layout shifts, coordinate scaling between the model's image and the real screen ({unscaled.filter((r) => !r.ok).length} of {unscaled.length} clicks missed here), small targets, and plain model error. Verify after every action and retry.</dd>
        <dt>Accessibility tree or screenshots?</dt>
        <dd>The tree is cheaper ({TREE_TOK} vs {SCREENSHOT_TOK} tokens a look) and robust to layout changes, but not always available or complete. Use it when present, pixels otherwise.</dd>
        <dt>What are the main safety controls?</dt>
        <dd>Sandboxed VM, allow-lists, human confirmation for side effects, defence against prompt injection from screen content, step and time limits, full action logs.</dd>
      </dl>
    ),
    stage: at(6, <ScaleMovie />),
    takeaway: 'Loop, grounding, verification, structure vs pixels, sandbox: the five ideas to know.',
  },
];

export default function ComputerUse({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
