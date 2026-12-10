/** Toy network mechanics: request phases, load-balancer policies, majority commit under a partition, stragglers. */

/** One HTTPS request: DNS, TCP handshake, TLS 1.3, then request/response plus server time and transfer. */
export type Link = 'fibre' | 'satellite';
export const LINKS: Record<Link, { rttMs: number; mbps: number }> = { fibre: { rttMs: 20, mbps: 10 }, satellite: { rttMs: 600, mbps: 100 } };
export function requestPhases(link: Link, warm: boolean, kb = 50, serverMs = 30) {
  const { rttMs, mbps } = LINKS[link];
  const xfer = (kb * 8) / (mbps * 1000) * 1000; // ms
  const phases = [
    { name: 'DNS', ms: warm ? 0 : rttMs },
    { name: 'TCP', ms: warm ? 0 : rttMs },
    { name: 'TLS', ms: warm ? 0 : rttMs },
    { name: 'HTTP', ms: rttMs + serverMs },
    { name: 'body', ms: xfer },
  ];
  return { phases, total: phases.reduce((s, p) => s + p.ms, 0) };
}

/** Requests arrive every 10 ms with mixed costs (LLM completions: short and long). */
export const JOBS = [80, 20, 20, 90, 20, 20, 20, 20, 85, 20].map((cost, i) => ({ id: i, at: i * 10, cost }));
export type Policy = 'round-robin' | 'least-connections';
export function balance(policy: Policy, backends = 3) {
  const busy: { id: number; start: number; end: number }[][] = Array.from({ length: backends }, () => []);
  const free = Array(backends).fill(0);
  const done: { id: number; b: number; start: number; end: number; wait: number }[] = [];
  JOBS.forEach((j, i) => {
    let b = i % backends;
    if (policy === 'least-connections') {
      const active = busy.map((q) => q.filter((x) => x.end > j.at).length);
      b = active.indexOf(Math.min(...active));
    }
    const start = Math.max(j.at, free[b]), end = start + j.cost;
    free[b] = end; busy[b].push({ id: j.id, start, end });
    done.push({ id: j.id, b, start, end, wait: start - j.at });
  });
  const lat = done.map((d) => d.end - JOBS[d.id].at).sort((a, b) => a - b);
  return { busy, done, maxLatency: lat[lat.length - 1], meanLatency: lat.reduce((s, v) => s + v, 0) / lat.length, totalWait: done.reduce((s, d) => s + d.wait, 0) };
}

/** 5 replicas. A write commits only when a majority (3) stores it. A partition splits them into two groups. */
export const NODES = ['n1', 'n2', 'n3', 'n4', 'n5'];
export type Mode = 'CP (majority)' | 'AP (accept locally)';
export function partitionWrite(mode: Mode, side: 'majority side' | 'minority side') {
  const groups = [['n1', 'n2', 'n3'], ['n4', 'n5']];
  const g = side === 'majority side' ? groups[0] : groups[1];
  const majority = Math.floor(NODES.length / 2) + 1;
  if (mode === 'CP (majority)') {
    const ok = g.length >= majority;
    return { stored: ok ? g : [], acked: ok, available: ok, divergent: false, majority, group: g };
  }
  return { stored: g, acked: true, available: true, divergent: side === 'minority side', majority, group: g };
}

/** Synchronous data-parallel step: every worker must finish before the step ends. */
export const WORKER_MS = [102, 98, 105, 99, 101, 97, 103, 100];
export function syncStep(straggler: boolean) {
  const ms = WORKER_MS.map((v, i) => (straggler && i === 5 ? 310 : v));
  const step = Math.max(...ms), mean = ms.reduce((s, v) => s + v, 0) / ms.length;
  return { ms, step, mean, idle: ms.reduce((s, v) => s + (step - v), 0) / (step * ms.length) };
}
