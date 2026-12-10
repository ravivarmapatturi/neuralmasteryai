/** Agent framework toys: executing a LangGraph-style state graph with a cycle and a conditional branch, and
 * counting model round trips for JSON tool calls vs code-as-action. */

/** confidence after the k-th Act pass (k from 1): each pass closes 28% of the remaining gap from 0.45 */
export const miscConf = (k: number) => 1 - 0.55 * 0.72 ** (k - 1);
export type MiscStep = { node: 'Plan' | 'Act' | 'Check' | 'Human' | 'End'; conf?: number };
/** run the graph: Plan → Act → Check → (Act if conf < thr) … → (Human if risky) → End; maxLoops guards the cycle */
export function miscRunGraph(thr: number, risky: boolean, maxLoops = 8) {
  const trace: MiscStep[] = [{ node: 'Plan' }];
  let k = 0;
  for (;;) {
    k++;
    trace.push({ node: 'Act' });
    const c = miscConf(k);
    trace.push({ node: 'Check', conf: c });
    if (c >= thr || k >= maxLoops) break;
  }
  if (risky) trace.push({ node: 'Human' });
  trace.push({ node: 'End' });
  return { trace, acts: k, final: miscConf(k), capped: miscConf(k) < thr };
}

/** a task needing n tool uses: JSON tool-calling makes one model call per tool use plus a final answer;
 * code-as-action writes one snippet that calls them all, then answers (assumes no errors) */
export const miscRoundTrips = (n: number) => ({ json: n + 1, code: 2 });
