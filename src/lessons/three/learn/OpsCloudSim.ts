/** Toy mechanics for the cloud-computing companion. Prices are illustrative round numbers, not quotes. */
import { opsRng } from './OpsUtil.ts';

/* 1. IAM: default deny, allow if an Allow statement matches action + resource, explicit Deny wins */
type Stmt = { effect: 'Allow' | 'Deny'; actions: string[]; resources: string[] };
const glob = (pat: string, s: string) => new RegExp('^' + pat.split('*').map((p) => p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$').test(s);
export const POLICIES: Record<'least' | 'broad', Stmt[]> = {
  least: [{ effect: 'Allow', actions: ['s3:GetObject', 's3:ListBucket'], resources: ['arn:aws:s3:::my-ml-bucket', 'arn:aws:s3:::my-ml-bucket/datasets/fraud/*'] }],
  broad: [{ effect: 'Allow', actions: ['s3:*'], resources: ['*'] }],
};
export const REQUESTS = [
  { action: 's3:GetObject', resource: 'arn:aws:s3:::my-ml-bucket/datasets/fraud/2026-01/part-0.parquet', short: 'read fraud data' },
  { action: 's3:ListBucket', resource: 'arn:aws:s3:::my-ml-bucket', short: 'list bucket' },
  { action: 's3:GetObject', resource: 'arn:aws:s3:::my-ml-bucket/datasets/churn/users.parquet', short: 'read churn data' },
  { action: 's3:PutObject', resource: 'arn:aws:s3:::my-ml-bucket/models/fraud-detector/v4/model.pkl', short: 'overwrite a model' },
  { action: 's3:DeleteObject', resource: 'arn:aws:s3:::my-ml-bucket/datasets/fraud/2026-01/part-0.parquet', short: 'delete training data' },
];
export function evaluate(policy: Stmt[], action: string, resource: string): 'allow' | 'implicit deny' | 'explicit deny' {
  const hits = policy.filter((s) => s.actions.some((a) => glob(a, action)) && s.resources.some((r) => glob(r, resource)));
  if (hits.some((s) => s.effect === 'Deny')) return 'explicit deny';
  return hits.length ? 'allow' : 'implicit deny';
}

/* 2. serverless vs always-on: monthly cost vs traffic */
export const LAMBDA = { perReq: 0.2e-6, perGbS: 0.0000166667, gb: 1, sec: 0.2 };
export const INSTANCE_HOURLY = 0.17; // a small always-on CPU instance
export const lambdaMonthly = (reqPerDay: number) => reqPerDay * 30 * (LAMBDA.perReq + LAMBDA.perGbS * LAMBDA.gb * LAMBDA.sec);
export const instanceMonthly = () => INSTANCE_HOURLY * 24 * 30;
export const breakEvenPerDay = () => instanceMonthly() / (30 * (LAMBDA.perReq + LAMBDA.perGbS * LAMBDA.gb * LAMBDA.sec));

/* 3. spot training with checkpoints: 10 h of work, interruptions ~ every 4 h on average, restart costs 10 min */
export const ON_DEMAND = 1.0, SPOT = 0.3; // $/h, relative: spot ~70% cheaper
export function spotRun(ckptMin: number, seed = 9, workH = 10, meanGapH = 4, restartH = 1 / 6) {
  const r = opsRng(seed);
  let done = 0, wall = 0, lost = 0, interrupts = 0;
  const events: { wall: number; done: number }[] = [{ wall: 0, done: 0 }];
  let nextInt = -Math.log(1 - r()) * meanGapH;
  const ck = ckptMin / 60;
  while (done < workH - 1e-9) {
    const sinceCk = done % ck;
    const toFinish = workH - done;
    if (nextInt >= toFinish) { wall += toFinish; done = workH; events.push({ wall, done }); break; }
    wall += nextInt; const reached = done + nextInt;
    const keep = Math.floor((reached + 1e-9) / ck) * ck; // last checkpoint
    lost += reached - keep; done = keep; interrupts++;
    events.push({ wall, done: reached }, { wall, done: keep });
    wall += restartH; events.push({ wall, done });
    nextInt = -Math.log(1 - r()) * meanGapH;
    void sinceCk;
  }
  return { wall, lost, interrupts, cost: wall * SPOT, events };
}
/** average over 200 seeded runs (600 min checkpoint = no checkpoint for a 10 h job) */
export function spotAvg(ckptMin: number, runs = 200) {
  let wall = 0, lost = 0, cost = 0;
  for (let s = 1; s <= runs; s++) { const x = spotRun(ckptMin, s * 7919); wall += x.wall; lost += x.lost; cost += x.cost; }
  return { wall: wall / runs, lost: lost / runs, cost: cost / runs };
}
