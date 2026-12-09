/** A visual workflow as data, and the page's twenty-line interpreter that walks it. */
export type Node = { name: string; type: 'trigger' | 'llm' | 'switch' | 'slack' | 'ticket'; prompt?: string; field?: string };
export type Workflow = { nodes: Node[]; connections: Record<string, string[] | Record<string, string>> };
export const BASE: Workflow = {
  nodes: [
    { name: 'New email', type: 'trigger' },
    { name: 'Classify', type: 'llm', prompt: 'Label this email as billing, bug or other.' },
    { name: 'Route', type: 'switch', field: 'label' },
    { name: 'Post to #billing', type: 'slack' },
    { name: 'Open bug ticket', type: 'ticket' },
  ],
  connections: { 'New email': ['Classify'], Classify: ['Route'], Route: { billing: 'Post to #billing', bug: 'Open bug ticket' } },
};
/** Stand-in for the chat-model sub-node: picks a label the prompt allows. */
export function fakeLlm(prompt: string, text: string) {
  const t = text.toLowerCase();
  if (prompt.includes('refund') && t.includes('refund')) return 'refund';
  return t.includes('invoice') ? 'billing' : t.includes('error') ? 'bug' : 'other';
}
export function run(wf: Workflow, email: string) {
  const nodes = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
  let current: string | undefined = 'New email';
  const data: Record<string, string> = { text: email };
  const trace: string[] = [];
  while (current) {
    const node: Node = nodes[current], nxt = wf.connections[current];
    trace.push(current);
    if (node.type === 'llm') data.label = fakeLlm(node.prompt!, data.text);
    if (node.type === 'switch') { const m = nxt as Record<string, string>; current = m[data[node.field!]] ?? m.default; }
    else current = Array.isArray(nxt) && nxt.length ? nxt[0] : undefined;
  }
  const end = trace[trace.length - 1];
  return { trace, label: data.label, end, handled: end !== 'Route' };
}
export const EMAILS = ['My invoice is wrong', 'The app shows error 500', 'Thanks for the great support!', 'Please refund my last payment'];
const edited: Workflow = { ...BASE, nodes: BASE.nodes.map((n) => (n.name === 'Classify' ? { ...n, prompt: 'Label this email as billing, bug, refund or other.' } : n)) };
const fallback: Workflow = {
  nodes: [...edited.nodes, { name: 'Human inbox', type: 'slack' }],
  connections: { ...edited.connections, Route: { billing: 'Post to #billing', bug: 'Open bug ticket', default: 'Human inbox' }, 'Human inbox': [] },
};
export const VARIANTS = { original: BASE, 'refund label added': edited, 'with fallback branch': fallback };
export type Variant = keyof typeof VARIANTS;
export const OUTCOMES = Object.fromEntries(Object.entries(VARIANTS).map(([k, wf]) => [k, EMAILS.map((e) => ({ email: e, ...run(wf, e) }))])) as Record<Variant, ({ email: string } & ReturnType<typeof run>)[]>;
export const DROPPED = Object.fromEntries(Object.entries(OUTCOMES).map(([k, o]) => [k, o.filter((x) => !x.handled).length])) as Record<Variant, number>;
