/** Token accounting toys: a turn-by-turn cost ledger with prompt caching, a burn-velocity breaker, and TTFT decomposition. */

export const PRICE = { in: 3.0, read: 0.3, write: 3.75, out: 15.0 }; // $ per million tokens (page's example rates)
export const turnCost = (raw: number, read: number, write: number, out: number) => (raw * PRICE.in + read * PRICE.read + write * PRICE.write + out * PRICE.out) / 1e6;

/** The page's worked example, computed. */
export function pageExample() {
  const cached = turnCost(20_000, 96_000, 4_000, 2_500), base = turnCost(120_000, 0, 0, 2_500);
  return { cached, base, saving: (base - cached) / base };
}

/** A 10-turn agent session: 4,000-token system prompt, each turn adds 1,000 new input tokens and 250 output tokens. */
export type CacheMode = 'no caching' | 'incremental caching' | 'timestamp in prompt';
export const SYS = 4000, NEW_IN = 1000, OUT = 250, TURNS = 10;
export function ledger(mode: CacheMode) {
  const rows: { turn: number; ctx: number; raw: number; read: number; write: number; out: number; cost: number }[] = [];
  let prefix = 0; // tokens already in the cache
  for (let t = 1; t <= TURNS; t++) {
    const ctx = SYS + (t - 1) * (NEW_IN + OUT) + NEW_IN;
    let raw = ctx, read = 0, write = 0;
    if (mode === 'incremental caching') { read = prefix; write = ctx - prefix; raw = 0; prefix = ctx + OUT; }
    if (mode === 'timestamp in prompt') { read = 0; write = ctx; raw = 0; } // the prefix changes every call, so every write is wasted
    rows.push({ turn: t, ctx, raw, read, write, out: OUT, cost: turnCost(raw, read, write, OUT) });
  }
  const total = rows.reduce((s, r) => s + r.cost, 0);
  const inTok = rows.reduce((s, r) => s + r.ctx, 0), readTok = rows.reduce((s, r) => s + r.read, 0);
  return { rows, total, hitRatio: readTok / inTok, inTok };
}

/** Burn velocity: tokens per second per turn and $/minute; trip at $2/min. A runaway loop starts at turn 6. */
export const CEILING = 2.0;
export function burn(breaker: boolean) {
  const turns = Array.from({ length: 12 }, (_, i) => {
    const runaway = i >= 5;
    return { turn: i + 1, tokens: runaway ? 60_000 : 6_000, seconds: runaway ? 8 : 20, outShare: runaway ? 0.3 : 0.05 };
  });
  const out: { turn: number; v: number; f: number; cum: number; halted: boolean }[] = [];
  let cum = 0, halted = false;
  for (const t of turns) {
    if (halted) { out.push({ turn: t.turn, v: 0, f: 0, cum, halted: true }); continue; }
    const v = t.tokens / t.seconds;
    const pEff = ((1 - t.outShare) * PRICE.in + t.outShare * PRICE.out) / 1e6;
    const f = v * pEff * 60;
    cum += t.tokens * pEff;
    out.push({ turn: t.turn, v, f, cum, halted: false });
    if (breaker && f > CEILING) halted = true;
  }
  return { out, total: cum, trippedAt: breaker ? (out.find((o) => o.f > CEILING)?.turn ?? -1) : -1 };
}

/** TTFT = queue + prefill of uncached tokens; decode time = output / decode rate. */
export const PREFILL_TPS = 8000, DECODE_TPS = 60, QUEUE_S = 0.05;
export function latency(cached: boolean, turn: number) {
  const ctx = SYS + (turn - 1) * (NEW_IN + OUT) + NEW_IN;
  const uncached = cached && turn > 1 ? NEW_IN : ctx; // turn 1 is always cold
  const ttft = QUEUE_S + uncached / PREFILL_TPS;
  return { ctx, uncached, ttft, decode: OUT / DECODE_TPS };
}
