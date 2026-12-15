import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { GenMovie, MemoMovie, MroMovie } from '../three/learn/OpsPyLangScenes';
import { fibCalls, generatorPipeline, listPipeline, mro, peak } from '../three/learn/OpsPyLangSim';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const N = 100_000;
const F0 = fibCalls(25, false), F1 = fibCalls(25, true);

const FLOW = ['Classes', 'MRO', 'Pure functions', 'Generators', 'Decorators', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="language fundamentals and oop flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Classes, inheritance and magic methods',
    body: (
      <>
        <p className="lsn-definition"><b>Python fundamentals</b> are its data model (everything is an object), core types, functions and scope. <b>Object-oriented programming (OOP)</b> organizes code into classes that bundle data and behaviour, using encapsulation, inheritance and polymorphism.</p>
        <p><b>In plain words:</b> the core building blocks of Python that every larger program is made from.</p>
        <p>A class bundles state with behaviour. In ML code that is everywhere: a <code>Dataset</code> bundles “how to get item i” with its file paths and labels; an <code>nn.Module</code> bundles layers with their forward pass.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Inheritance</b><code>class MyModel(nn.Module)</code> inherits parameter tracking, <code>.to(device)</code> and train/eval modes; you override <code>forward</code>.</li>
          <li style={def('#16a34a')}><b>Composition</b>Usually the better default: an encoder-decoder holds two modules instead of inheriting from both.</li>
          <li style={def('#d97706')}><b>Magic methods</b><code>__len__</code> + <code>__getitem__</code> is the whole Dataset contract; <code>__call__</code> makes <code>model(x)</code> work.</li>
        </ul>
      </>
    ),
    stage: at(0, <MroMovie />),
    takeaway: 'Inherit framework behaviour, compose your own parts, speak Python through dunder methods.',
  },
  {
    title: 'Multiple inheritance and the MRO',
    body: (
      <>
        <p>{`With mixins, Python needs one order to search for methods. C3 linearization keeps each class before its parents and keeps the parents’ listed order. For class Model(Logging, Checkpointing) with both mixins deriving from Base, the real algorithm gives ${mro('Model').join(' → ')}.`}</p>
        <p>So <code>super().save()</code> inside Logging calls <b>Checkpointing</b>.save, not Base: <code>super()</code> means “next in the MRO of the instance”, which is why cooperative mixins all call <code>super()</code> and Base runs exactly once.</p>
      </>
    ),
    stage: at(1, <MroMovie />),
    takeaway: 'super() follows the instance’s MRO, not the class’s parent.',
  },
  {
    title: 'Pure functions and immutability',
    body: (
      <>
        <p>A pure function’s output depends only on its inputs and it changes nothing outside. That makes it trivial to test, safe to run in parallel workers, and safe to cache. Prefer list comprehensions to <code>map</code>/<code>filter</code> for readability, and make configs immutable (<code>@dataclass(frozen=True)</code>) so nothing mutates them mid-run.</p>
        <p>Purity is also what makes the decorator in step 5 correct: you can only cache a function whose answer never changes for the same input.</p>
      </>
    ),
    stage: at(2, <MemoMovie />),
    takeaway: 'Pure + immutable = testable, parallelisable, cacheable.',
  },
  {
    title: 'Iterators and generators',
    body: (
      <>
        <p>Anything with <code>__iter__</code> and <code>__next__</code> works in a <code>for</code> loop; that is how a <code>DataLoader</code> hands out batches. A generator function uses <code>yield</code> to pause and resume, producing one value at a time.</p>
        <p>{`The stage runs both pipelines for real. The list version reads all examples, then transforms all, then trains: for ${N.toLocaleString('en-US')} examples it holds ${peak(listPipeline(N)).toLocaleString('en-US')} objects at peak. The generator version interleaves read → transform → train per example and holds ${peak(generatorPipeline(N))}, whatever the dataset size.`}</p>
      </>
    ),
    stage: at(3, <GenMovie />),
    takeaway: 'Generators give constant memory and lazy, interleaved execution.',
  },
  {
    title: 'Decorators, context managers, type hints, dataclasses',
    body: (
      <>
        <p>{`@decorator above a def is exactly f = decorator(f). @functools.lru_cache wraps a function with a dictionary lookup: computing fib(25) recursively takes ${F0.calls.toLocaleString('en-US')} calls plain and ${F1.calls} cached, same answer ${F0.value.toLocaleString('en-US')}. @torch.no_grad(), @pytest.fixture and @app.get are the same mechanism.`}</p>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Context managers</b><code>with</code> runs <code>__exit__</code> even when the block raises: files close, locks release, <code>torch.no_grad()</code> restores grad mode.</li>
          <li style={def('#2563eb')}><b>Type hints + mypy</b>No runtime effect; a checker catches mismatches in CI.</li>
          <li style={def('#16a34a')}><b>@dataclass</b>Generates <code>__init__</code>, <code>__repr__</code>, <code>__eq__</code> for configs.</li>
        </ul>
      </>
    ),
    stage: at(4, <MemoMovie />),
    takeaway: 'Decorators wrap, with-blocks guarantee cleanup, hints and dataclasses document.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>What does a PyTorch Dataset need?</dt><dd><code>__len__</code> and <code>__getitem__</code>; the DataLoader handles batching and workers.</dd></dl>
        <dl className="lsn-qa"><dt>What is the MRO of a diamond with two mixins?</dt><dd>Class, first mixin, second mixin, shared base, object: C3 puts the base after all its children.</dd></dl>
        <dl className="lsn-qa"><dt>Why use a generator for data loading?</dt><dd>Constant memory and lazy evaluation: each example is produced, consumed and dropped.</dd></dl>
        <dl className="lsn-qa"><dt>What does @decorator do?</dt><dd>Replaces the function with decorator(function), usually a wrapper that adds behaviour around the call.</dd></dl>
        <dl className="lsn-qa"><dt>Do type hints make Python statically typed?</dt><dd>No; they are checked by tools like mypy, not enforced at runtime.</dd></dl>
      </>
    ),
    stage: at(5, <GenMovie />),
    takeaway: 'Dunder contracts, MRO, generators, decorators, context managers.',
  },
];

export default function PythonLanguage({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
