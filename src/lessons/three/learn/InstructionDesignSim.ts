/** Context and instruction design: the page's worked compaction numbers, a map-not-manual skeleton, cache breakpoints. */
export const SYS = 3500, TOOLS = 2200, RAW_TURN = 8500, STATE = 2400, WINDOW = 3, COMPACT_TURN = 3200, TURNS = 12, WINDOW_SIZE = 128000;
export function contextAt(turn: number, compacted: boolean) {
  if (!compacted) return SYS + TOOLS + turn * RAW_TURN;
  return SYS + TOOLS + STATE + Math.min(turn, WINDOW) * COMPACT_TURN;
}
export const NAIVE_12 = contextAt(TURNS, false), COMPACT_12 = contextAt(TURNS, true);
export const REDUCTION = 1 - COMPACT_12 / NAIVE_12;
export const cumulative = (compacted: boolean) => Array.from({ length: TURNS }, (_, i) => contextAt(i + 1, compacted)).reduce((a, b) => a + b, 0);
export const CUM = { naive: cumulative(false), compacted: cumulative(true) };

/** The page's sample file, reduced to a map of classes and signatures (regex stand-in for Python's ast). */
export const SAMPLE = `class MultiHeadAttention:
    """Multi-head attention projection layer."""
    def __init__(self, d_model: int = 512, n_heads: int = 8):
        self.d_model = d_model
        self.n_heads = n_heads
        self.head_dim = d_model // n_heads
        self.q_proj = [[0.0] * d_model for _ in range(d_model)]
        self.k_proj = [[0.0] * d_model for _ in range(d_model)]
        self.v_proj = [[0.0] * d_model for _ in range(d_model)]
        self.out_proj = [[0.0] * d_model for _ in range(d_model)]

    def forward(self, q, k, v):
        """Compute scaled dot-product attention across heads."""
        scores = []
        for i in range(len(q)):
            row = []
            for j in range(len(k)):
                dot = sum(q[i][d] * k[j][d] for d in range(self.head_dim))
                row.append(dot / (self.head_dim ** 0.5))
            scores.append(row)
        return scores

class TransformerBlock:
    """Standard Transformer decoder layer with self-attention and MLP."""
    def __init__(self, d_model: int = 512):
        self.attn = MultiHeadAttention(d_model)
        self.mlp_w1 = [[0.01] * d_model for _ in range(d_model * 4)]
        self.mlp_w2 = [[0.01] * (d_model * 4) for _ in range(d_model)]

    def execute_layer(self, x):
        attn_out = self.attn.forward(x, x, x)
        return attn_out`;
export function skeleton(code: string) {
  const lines = code.split('\n'), out: string[] = [];
  lines.forEach((l, i) => {
    const doc = lines[i + 1]?.match(/^\s*"""(.*)"""/)?.[1];
    const c = l.match(/^class (\w+):/);
    if (c) out.push(`class ${c[1]}:${doc ? ` # ${doc}` : ''}`);
    const d = l.match(/^\s+def (\w+)\(([^)]*)\)/);
    if (d) out.push(`    def ${d[1]}(${d[2].split(',').map((a) => a.split(':')[0].split('=')[0].trim()).join(', ')}): ...${doc ? ` # ${doc}` : ''}`);
  });
  return out.join('\n');
}
export const SKELETON = skeleton(SAMPLE);
export const RAW_BYTES = SAMPLE.length, SKEL_BYTES = SKELETON.length;

/** Prefix caching: a breakpoint needs >= 1,024 tokens; a timestamp in the prefix breaks every hit. */
export const MIN_CACHE = 1024, HIT = 0.1, TURN_TOK = 3000, CALLS = 15;
export function cacheBill(prefix: number, timestampInPrefix: boolean) {
  let billed = 0;
  for (let c = 0; c < CALLS; c++) {
    const cacheable = prefix >= MIN_CACHE && !timestampInPrefix && c > 0;
    billed += (cacheable ? prefix * HIT : prefix) + TURN_TOK;
  }
  return billed;
}
export const CACHE_CASES = [
  { name: '800-token prefix', prefix: 800, ts: false },
  { name: '5,700 stable', prefix: SYS + TOOLS, ts: false },
  { name: '5,700 + timestamp', prefix: SYS + TOOLS, ts: true },
].map((c) => ({ ...c, billed: cacheBill(c.prefix, c.ts), sent: CALLS * (c.prefix + TURN_TOK) }));
