/** Toy 3-layer verification engine: funnel ordering cost, mutation testing, diagnostic envelopes. */
export const mk = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/* ---- 1. the funnel: 100 candidate patches, each layer catches its own class of fault ---- */
export type Fault = 'syntax/type' | 'logic' | 'contract' | 'none';
export const LAYERS = [{ name: 'L1 static', secs: 0.2, catches: 'syntax/type' }, { name: 'L2 unit', secs: 2, catches: 'logic' }, { name: 'L3 behaviour', secs: 8, catches: 'contract' }] as const;
export function patches(n = 100, seed = 4): Fault[] {
  const r = mk(seed);
  return Array.from({ length: n }, () => { const x = r(); return x < 0.3 ? 'syntax/type' : x < 0.55 ? 'logic' : x < 0.65 ? 'contract' : 'none'; });
}
export const PATCHES = patches();
/** Run layers in the given order, halting at the first failure. A syntax error also fails L2 and L3. */
export function funnel(order: number[]) {
  let secs = 0;
  const stoppedAt = [0, 0, 0], passed = { n: 0 };
  for (const f of PATCHES) {
    let ok = true;
    for (const li of order) {
      secs += LAYERS[li].secs;
      const L = LAYERS[li];
      const fails = f === L.catches || (f === 'syntax/type' && li > 0);
      if (fails) { stoppedAt[li]++; ok = false; break; }
    }
    if (ok) passed.n++;
  }
  return { secs, stoppedAt, passed: passed.n };
}
export const CHEAP_FIRST = funnel([0, 1, 2]), EXPENSIVE_FIRST = funnel([2, 1, 0]);
export const FAULT_COUNTS = (['syntax/type', 'logic', 'contract', 'none'] as Fault[]).map((f) => ({ f, n: PATCHES.filter((p) => p === f).length }));

/* ---- 2. mutation testing on a real function ---- */
export const ORIGINAL = (price: number, qty: number) => (qty >= 10 ? price * qty * 0.9 : price * qty);
export const MUTANTS: { name: string; fn: (p: number, q: number) => number }[] = [
  { name: '>= → >', fn: (p, q) => (q > 10 ? p * q * 0.9 : p * q) },
  { name: '>= → <=', fn: (p, q) => (q <= 10 ? p * q * 0.9 : p * q) },
  { name: '0.9 → 1.1', fn: (p, q) => (q >= 10 ? p * q * 1.1 : p * q) },
  { name: '* → +', fn: (p, q) => (q >= 10 ? (p + q) * 0.9 : p * q) },
  { name: '10 → 11', fn: (p, q) => (q >= 11 ? p * q * 0.9 : p * q) },
];
type Suite = { name: string; tests: ((f: (p: number, q: number) => number) => boolean)[] };
const near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
export const SUITES: Suite[] = [
  { name: 'vacuous (assert True)', tests: [() => true] },
  { name: 'one example (q=2)', tests: [(f) => near(f(5, 2), 10)] },
  { name: 'with bulk case (q=20)', tests: [(f) => near(f(5, 2), 10), (f) => near(f(5, 20), 90)] },
  { name: 'plus boundary (q=10)', tests: [(f) => near(f(5, 2), 10), (f) => near(f(5, 20), 90), (f) => near(f(5, 10), 45)] },
];
export const MUTATION = SUITES.map((s) => {
  const passesOriginal = s.tests.every((t) => t(ORIGINAL));
  const killed = MUTANTS.map((m) => !s.tests.every((t) => t(m.fn)));
  return { suite: s.name, passesOriginal, killed, score: killed.filter(Boolean).length };
});

/* ---- 3. diagnostic envelope ---- */
export const RAW = `============================= test session starts ==============================
collecting ... collected 1 item
tests/unit/test_attention.py::test_qkv_projection FAILED                 [100%]
=================================== FAILURES ===================================
_____________________________ test_qkv_projection ______________________________
    def test_qkv_projection():
        mha = MultiHeadAttention(d_model=512, n_heads=8)
        x = torch.randn(2, 10, 512)
>       q, k, v = mha.forward(x)
E       ValueError: too many values to unpack (expected 3, got 2)
tests/unit/test_attention.py:18: ValueError
=========================== 1 failed in 0.42s ===========================`;
export function envelope(raw: string) {
  const test = raw.match(/::(test_\w+)\s+FAILED/)?.[1] ?? 'unknown_test';
  const error = raw.match(/E\s+([A-Za-z]+Error:.*)/)?.[1] ?? 'Test execution failed';
  const location = raw.match(/([a-zA-Z0-9_/.]+\.py:\d+):\s+[A-Za-z]+Error/)?.[1] ?? 'unknown location';
  return { test, error, location, text: `<VERIFICATION_FAILURE layer="2"><test>${test}</test><location>${location}</location><error>${error}</error></VERIFICATION_FAILURE>` };
}
export const ENV = envelope(RAW);
export const RAW_BYTES = RAW.length, ENV_BYTES = ENV.text.length, RAW_LINES = RAW.split('\n').length;
