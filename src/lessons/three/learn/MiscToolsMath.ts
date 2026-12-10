/** Dynamic tool discovery toy: the Learn page's 5-tool registry, its token-overlap router, and static vs dynamic token cost. */
export type MiscTool = { name: string; description: string; tags: string[]; cost: number };
export const MISC_TOOLS: MiscTool[] = [
  { name: 'git_diff', description: 'Inspect file diffs between git working tree and HEAD', tags: ['git', 'diff', 'vcs', 'code'], cost: 220 },
  { name: 'run_pytest', description: 'Execute automated test suite via pytest and capture stdout', tags: ['test', 'pytest', 'python', 'unit'], cost: 240 },
  { name: 'sql_query', description: 'Execute read-only SQL queries on Postgres reporting database', tags: ['database', 'sql', 'postgres', 'query'], cost: 260 },
  { name: 's3_upload', description: 'Upload binary build artifacts to Amazon S3 storage', tags: ['aws', 's3', 'cloud', 'storage'], cost: 230 },
  { name: 'slack_alert', description: 'Post message to incident on-call channel', tags: ['slack', 'alert', 'notify', 'chat'], cost: 210 },
];
export const MISC_PROMPTS = [
  'Run unit test suite on auth module and check git diff on failure',
  'Upload the build artifacts to S3 and post an alert to the on-call channel',
];
const toks = (s: string, re = /[_-]/g) => new Set(s.toLowerCase().replace(re, ' ').split(/\s+/).filter(Boolean));
/** the page's score: |task ∩ tool| / (sqrt|task| · sqrt|tool|) */
export function miscToolScores(prompt: string) {
  const task = toks(prompt);
  return MISC_TOOLS.map((t) => {
    const tool = toks(`${t.name} ${t.description} ${t.tags.join(' ')}`, /_/g); // as on the page: only _ is split in tool text
    const inter = [...task].filter((w) => tool.has(w));
    return { name: t.name, score: inter.length / (Math.sqrt(task.size) * Math.sqrt(tool.size) + 1e-5), hits: inter };
  });
}
export function miscRoute(prompt: string, k = 2, pinned: string[] = []) {
  const s = miscToolScores(prompt).filter((x) => !pinned.includes(x.name)).sort((a, b) => b.score - a.score);
  const names = [...pinned, ...s.map((x) => x.name)].slice(0, Math.max(k, pinned.length));
  const cost = names.reduce((a, n) => a + MISC_TOOLS.find((t) => t.name === n)!.cost, 0);
  return { names, cost, total: MISC_TOOLS.reduce((a, t) => a + t.cost, 0) };
}
/** static injection: every tool every turn */
export const miscStatic = (tools: number, perTool = 250, turns = 15) => ({ perTurn: tools * perTool, run: tools * perTool * turns, usd: (tools * perTool * turns * 3) / 1e6, ctxFrac: (tools * perTool) / 128000 });
