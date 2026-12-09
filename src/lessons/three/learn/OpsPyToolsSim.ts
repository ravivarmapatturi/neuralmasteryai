/** Toy mechanics for the python packaging-testing-and-tooling companion. */

/* 1. a tiny resolver: intersect version specifiers (==, >=, <, ~=) and pick the newest available */
export const NUMPY = ['1.24.4', '1.26.4', '2.0.2', '2.1.3', '2.2.1'];
const parse = (v: string) => v.split('.').map(Number);
const cmp = (a: string, b: string) => { const x = parse(a), y = parse(b); for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0); return 0; };
export function satisfies(v: string, spec: string) {
  return spec.split(',').every((c) => {
    const m = c.trim().match(/^(==|>=|<=|<|>|~=)(.+)$/)!;
    const [op, w] = [m[1], m[2]];
    if (op === '==') return cmp(v, w) === 0;
    if (op === '>=') return cmp(v, w) >= 0;
    if (op === '<=') return cmp(v, w) <= 0;
    if (op === '<') return cmp(v, w) < 0;
    if (op === '>') return cmp(v, w) > 0;
    const p = parse(w); const upper = [...p.slice(0, -2), p[p.length - 2] + 1].join('.'); // ~=1.26 means >=1.26, <2
    return cmp(v, w) >= 0 && cmp(v, upper) < 0;
  });
}
export const SCENARIOS: Record<string, { who: string; spec: string }[]> = {
  compatible: [{ who: 'your project', spec: '>=1.24' }, { who: 'pandas', spec: '>=1.26' }, { who: 'old-plugin', spec: '<2.1' }],
  conflict: [{ who: 'your project', spec: '>=1.24' }, { who: 'pandas', spec: '>=2.0' }, { who: 'old-plugin', spec: '~=1.26' }],
};
export function resolveNumpy(name: string) {
  const reqs = SCENARIOS[name];
  const ok = NUMPY.filter((v) => reqs.every((r) => satisfies(v, r.spec)));
  return { allowed: ok, pick: ok.at(-1) ?? null, perReq: reqs.map((r) => NUMPY.filter((v) => satisfies(v, r.spec))) };
}

/* 2. pytest: 3 test files x 4 tests, one parametrized over 3 inputs; an expensive fixture (2 s) at different scopes */
export const FILES = [
  { file: 'test_features.py', tests: [{ name: 'test_clean_amount', params: 3 }, { name: 'test_risk_band', params: 1 }] },
  { file: 'test_model.py', tests: [{ name: 'test_fit', params: 1 }, { name: 'test_predict_shape', params: 1 }] },
  { file: 'test_api.py', tests: [{ name: 'test_health', params: 1 }, { name: 'test_predict', params: 1 }] },
];
export type Scope = 'function' | 'module' | 'session';
export function pytestRun(scope: Scope, setupS = 2, testS = 0.05) {
  const items: { file: string; id: string; setup: boolean }[] = [];
  let setups = 0, lastFile = '';
  for (const f of FILES) for (const t of f.tests) for (let p = 0; p < t.params; p++) {
    const setup = scope === 'function' || (scope === 'module' && f.file !== lastFile) || (scope === 'session' && setups === 0);
    if (setup) setups++;
    lastFile = f.file;
    items.push({ file: f.file, id: t.params > 1 ? `${t.name}[${p}]` : t.name, setup });
  }
  return { items, setups, seconds: setups * setupS + items.length * testS };
}

/* 3. logging: a stream of records filtered by the configured level */
export const LEVELS = ['DEBUG', 'INFO', 'WARNING', 'ERROR'] as const;
export const RECORDS: { level: (typeof LEVELS)[number]; msg: string }[] = [
  { level: 'INFO', msg: 'epoch 1 started' }, { level: 'DEBUG', msg: 'batch 1 loss 0.912' }, { level: 'DEBUG', msg: 'batch 2 loss 0.874' },
  { level: 'DEBUG', msg: 'batch 3 loss 0.851' }, { level: 'WARNING', msg: 'grad norm 41.2 clipped to 1.0' }, { level: 'INFO', msg: 'epoch 1 val auc 0.861' },
  { level: 'DEBUG', msg: 'batch 4 loss 0.803' }, { level: 'ERROR', msg: 'checkpoint upload failed, retrying' }, { level: 'INFO', msg: 'epoch 2 started' },
];
export const emitted = (threshold: (typeof LEVELS)[number]) => RECORDS.filter((r) => LEVELS.indexOf(r.level) >= LEVELS.indexOf(threshold));
