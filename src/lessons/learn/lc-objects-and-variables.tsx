import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { AliasMovie, CopyMovie, NestedMovie, RebindMovie } from '../three/learn/PyObjectsScenes';

const FLOW = ['Names and objects', 'Copies and is', 'Immutable rebinding', 'Shallow vs deep'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Objects and variables flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Variables are names bound to objects',
    body: (
      <>
        <p className="lsn-definition">In Python a <b>variable</b> is a <b>name</b> that refers to an <b>object</b>. An <b>assignment</b> binds a name to an object; it never copies the object. Objects have an identity, a type and a value; names are just references to them.</p>
        <p><b>In plain words:</b> a variable is a sticky label on a thing, not a box with the thing inside. Two labels can be stuck on the same thing.</p>
        <p>Watch the stage: <code>a = [1, 2, 3]</code> makes one list and points <code>a</code> at it. <code>b = a</code> points a second name at the same list. So <code>b.append(4)</code> changes the one list, and <code>a</code> shows the 4 too.</p>
      </>
    ),
    stage: at(0, <AliasMovie />),
    takeaway: 'Assignment binds a name to an object; b = a makes a second name, not a copy.',
  },
  {
    title: 'Copies make new objects; is compares identity',
    body: (
      <>
        <p><code>a.copy()</code> (or <code>list(a)</code>, <code>a[:]</code>) builds a new list object with the same items, and <code>c</code> points to it.</p>
        <p><code>is</code> asks "the same object?"; <code>==</code> asks "equal values?". Here <code>a is c</code> is False but <code>a == c</code> is True. Use <code>is</code> only for identity checks such as <code>x is None</code>.</p>
      </>
    ),
    stage: at(1, <CopyMovie />),
    takeaway: 'is = same object; == = equal values.',
  },
  {
    title: 'Immutable objects: changing means a new object',
    body: (
      <>
        <p>Ints, floats, strings and tuples are <b>immutable</b>: they can never change. <code>x += 1</code> therefore cannot modify the 5; Python creates a new int 6 and moves only <code>x</code> to it. <code>y</code> still refers to 5.</p>
        <p>Lists, dicts and sets are <b>mutable</b>, which is why aliasing matters for them and not for numbers.</p>
      </>
    ),
    stage: at(2, <RebindMovie />),
    takeaway: 'Immutable: an update builds a new object and rebinds the name.',
  },
  {
    title: 'Shallow versus deep copies',
    body: (
      <>
        <p>A <b>shallow copy</b> duplicates only the outer container; the items inside are the same objects. For a list of lists, the copy still shares the inner lists, so <code>g2[0][0] = 9</code> also changes <code>grid</code>.</p>
        <p>A <b>deep copy</b> (<code>copy.deepcopy</code>) copies the inner lists too, so the original is untouched. Switch between the two on the stage.</p>
        <dl className="lsn-qa"><dt>Why does [[0]*3]*3 break?</dt><dd>It repeats a reference to one row three times; build rows with a comprehension instead.</dd></dl>
        <dl className="lsn-qa"><dt>When is a shallow copy enough?</dt><dd>When the items are immutable, like a flat list of numbers or strings.</dd></dl>
      </>
    ),
    stage: at(3, <NestedMovie />),
    takeaway: 'Shallow copy shares inner objects; deep copy copies them too.',
  },
];

export default function LcObjectsAndVariables({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
