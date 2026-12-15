import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  AbsMovie, AlibiMovie, ExtMovie, FreqMovie, KB, M0, N0, PermMovie, ProblemMovie, QR, RecapMovie, RelMovie, RopeQKMovie, RotateMovie, WhereMovie,
  addScore, pairDot, ropeScore,
} from '../three/llm/RopeScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;
const f2 = (v: number) => v.toFixed(2);
const f3 = (v: number) => v.toFixed(3);
const S0 = ropeScore(M0, N0), S1 = ropeScore(M0 + 8, N0 + 8);
const p0 = pairDot(0, M0, N0), p1 = pairDot(1, M0, N0);

const FLOW = ['No order', 'Absolute', 'Problem', 'Rotate', 'Rotate q, k', 'Relative', 'Frequencies', 'Where', 'Longer context', 'ALiBi', 'Interview', 'Recap'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="rope flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Attention cannot see word order',
    body: (
      <>
        <p className="lsn-definition"><b>Rotary position embedding (RoPE)</b> encodes a token's position by rotating pairs of its query and key vector dimensions by angles proportional to the position, so the attention score between two tokens depends on their relative distance.</p>
        <p><b>In plain words:</b> we tell the model where each word sits by turning its vectors by an angle that grows with position.</p>
        <p>Self-attention scores every pair of tokens with a dot product: the query of one token times the key of another. Nothing in that sum says where either token sits in the sentence.</p>
        <p>On screen, sentence A is "red hit blue". Sentence B uses the same three words in a different order. Each word brings the same query and key vectors either way, so every score is the same number. It only moves to a new cell.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Permutation</b>A reordering of the same items, like shuffling a deck of cards.</li>
          <li style={def('#c2410c')}><b>Permutation-equivariant</b>Shuffle the input tokens and the outputs shuffle the same way, with no other change. Attention without positions behaves like this.</li>
        </ul>
        <p>"The dog bit the man" and "the man bit the dog" would look identical. So the model needs a position signal. Switch sentence B and check the yellow red→blue cell.</p>
      </>
    ),
    stage: at(0, <PermMovie />),
    takeaway: 'Without positions, attention scores are the same numbers in a shuffled grid: order is invisible.',
  },
  {
    title: 'Absolute positions: a learned table or sine waves',
    body: (
      <>
        <p>The first fix gives every position its own vector and <b>adds</b> it to the token embedding before the first layer. There are two classic ways to get those vectors.</p>
        <ul className="lsn-defs">
          <li style={def('#be185d')}><b>Learned position embeddings</b>A trainable table with one row per position, like a second embedding table indexed by position instead of token id (BERT, GPT-2).</li>
          <li style={def('#2563eb')}><b>Sinusoidal encoding</b>No training. Position p reads sine and cosine waves at different speeds (the original 2017 transformer).</li>
        </ul>
        <Tex block>{String.raw`PE_{p,2i}=\sin(p\,\omega_i),\quad PE_{p,2i+1}=\cos(p\,\omega_i),\quad \omega_i = 10000^{-2i/d}`}</Tex>
        <p>With d = 8 there are four speeds: 1, 0.1, 0.01 and 0.001 radians per position. Fast waves change a lot between neighbours; slow waves separate far-apart positions.</p>
        <p>Drag the position past 7 in the learned table. The table has only 8 rows, so position 8 has nothing to add. That is a hard length limit.</p>
      </>
    ),
    stage: at(1, <AbsMovie />),
    takeaway: 'Absolute methods add one vector per position: learned rows (hard length limit) or fixed sine/cos waves.',
  },
  {
    title: 'The problem with added positions',
    body: (
      <>
        <p>What usually matters for language is the <b>relative distance</b>: "the word 3 before me". With added positions the attention score is</p>
        <Tex block>{String.raw`(x_m + p_m)W_Q \cdot (x_n + p_n)W_K`}</Tex>
        <p>Multiply it out and you get four terms: content×content, content×position, position×content and position×position. The two mixed terms tie the score to each word's absolute place.</p>
        <p>Slide the shift c. Red and blue stay 3 apart, yet the red curve (added sine positions, real toy weights) wanders. The model has to learn the same "3 apart" pattern again at every offset.</p>
        <p>The second problem is length. A learned table has no rows past its end, and sine positions beyond training produce vectors the weights never saw. The green line is a preview of RoPE: the same distance always gives the same score.</p>
      </>
    ),
    stage: at(2, <ProblemMovie />),
    takeaway: 'Added positions mix with content, so the score for a fixed distance changes with absolute position.',
  },
  {
    title: 'The RoPE idea: rotate, do not add',
    body: (
      <>
        <p><b>RoPE</b> (rotary position embedding, used by Llama, Qwen, Mistral and most open LLMs) encodes position by <b>turning</b> vectors. It splits the query and the key into 2-number pairs and treats each pair as an arrow on a flat plane.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>Pair</b>Two neighbouring numbers of q or k, read as an (x, y) point. A 4-number head has 2 pairs; a 128-number head has 64.</li>
          <li style={def('#f59e0b')}><b>Rotation matrix</b>A 2×2 matrix that turns an arrow by an angle without changing its length, like turning a clock hand.</li>
        </ul>
        <Tex block>{String.raw`R(\alpha)=\begin{bmatrix}\cos\alpha & -\sin\alpha\\ \sin\alpha & \cos\alpha\end{bmatrix},\qquad \alpha = p\,\theta_i`}</Tex>
        <p>A token at position p turns pair i by the angle p·θᵢ. Pair 0 of the query of "red" is [0.8, 0.6] with θ₀ = 1 radian. Move the slider and watch the matrix product: at p = 2 the arrow has turned 2 rad (115°), and its length is still 1.00.</p>
      </>
    ),
    stage: at(3, <RotateMovie />),
    takeaway: 'RoPE turns each 2-D pair of q and k by angle p·θ; turning never changes the length.',
  },
  {
    title: 'Rotate q at m, rotate k at n, then take the dot product',
    body: (
      <>
        <p>Our world: the query of "red" at m = {M0} is [{QR.join(', ')}], the key of "blue" at n = {N0} is [{KB.join(', ')}]. The head has two pairs: a fast one (θ₀ = 1) and a slow one (θ₁ = 0.01).</p>
        <ol className="lsn-steps">
          <li>Turn each pair of q by m·θᵢ: pair 0 by 2 rad, pair 1 by 0.02 rad.</li>
          <li>Turn each pair of k by n·θᵢ: pair 0 by 5 rad, pair 1 by 0.05 rad.</li>
          <li>Dot product as usual: multiply matching numbers and add.</li>
        </ol>
        <p>{`Pair 0 contributes ${f2(p0)} and pair 1 contributes ${f2(p1)}, so the score is ${f3(S0)}. The orange arc on each dial is the angle between q and k; that angle decides each pair's share.`}</p>
      </>
    ),
    stage: at(4, <RopeQKMovie />),
    takeaway: `Rotated q·k = sum over pairs of (pair of q)·(pair of k) = ${f3(S0)} for red@2, blue@5.`,
  },
  {
    title: 'Why the score depends only on m − n',
    body: (
      <>
        <p>The dot product of two arrows is length × length × cos(angle between them). Rotating q by mθ and k by nθ changes the angle between them by exactly (m − n)θ. The absolute positions cancel:</p>
        <Tex block>{String.raw`(R_{m\theta}\,q)^{\top}(R_{n\theta}\,k) = q^{\top}R_{m\theta}^{\top}R_{n\theta}\,k = q^{\top}R_{(n-m)\theta}\,k`}</Tex>
        <p>A rotation undone by its transpose is a rotation backwards, so two rotations collapse into one rotation by the difference. Pick the pills:</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>(2, 5) and (10, 13) and (40, 43)</b>{`Both arrows turned much further, but the gap is −3 every time: the score stays ${f3(S0)} (at (10,13) it is ${f3(S1)} too).`}</li>
          <li style={def('#c2410c')}><b>(2, 9)</b>{`Distance −7: a new gap angle and a different score, ${f3(ropeScore(2, 9))}.`}</li>
        </ul>
        <p>Content still matters: q and k come from the token, so their lengths and starting angles set how strongly two words match. RoPE only makes the position part relative.</p>
      </>
    ),
    stage: at(5, <RelMovie />),
    takeaway: 'q_m · k_n depends on content and on m − n only: shifting both positions changes nothing.',
  },
  {
    title: 'Many frequencies: fast and slow dials',
    body: (
      <>
        <p>One speed is not enough. If every pair turned 1 radian per step, distance 3 and distance 3 + 2π ≈ 9.28 would look almost alike, because angles wrap around a circle. RoPE gives each pair its own speed, the same schedule as the sine waves:</p>
        <Tex block>{String.raw`\theta_i = \text{base}^{-2i/d},\qquad i = 0,1,\dots,\tfrac{d}{2}-1`}</Tex>
        <p>With d = 8 and base 10,000 the four dials turn 1, 0.1, 0.01 and 0.001 rad per position. Like the hands of a clock, the fast pair tells nearby positions apart and the slow pairs tell far ones apart. Together no two distances look alike within the trained range.</p>
        <p>The curve shows the score of two identical vectors as the distance grows. It is 1.00 at distance 0 and lower, with wobbles, at every other distance: matching content counts most when the tokens are close. This long-range decay is only rough, with real heads and many more pairs it is smoother. Try base 100 (everything spins fast) and base 500,000 (Llama 3's choice, slow pairs barely move, ready for long text).</p>
      </>
    ),
    stage: at(6, <FreqMovie />),
    takeaway: 'θᵢ = base^(−2i/d): fast pairs resolve nearby positions, slow pairs resolve distant ones.',
  },
  {
    title: 'Where RoPE goes: q and k in every layer, never v',
    body: (
      <>
        <p>RoPE is not added to the embedding at the bottom. It runs <b>inside each attention layer</b>, right after a token's q, k and v are made with W_Q, W_K, W_V, and before the scores are computed.</p>
        <ul className="lsn-defs">
          <li style={def('#2563eb')}><b>q and k are rotated</b>Their dot product is the score, and that is where position must show up.</li>
          <li style={def('#15803d')}><b>v is not rotated</b>v is the content that gets mixed. Rotating it would stamp absolute position onto the output and break the relative property.</li>
          <li style={def('#f59e0b')}><b>No learned parameters</b>The angles come from the formula, so RoPE adds no weights. The same rotations are applied in every head of every layer.</li>
        </ul>
        <p>After rotation, attention goes on unchanged: divide by √d_k, apply the causal mask, softmax, weighted sum of v.</p>
      </>
    ),
    stage: at(7, <WhereMovie />),
    takeaway: 'RoPE rotates q and k (not v) in every attention layer, with zero parameters.',
  },
  {
    title: 'Longer context than training: squeeze the angles',
    body: (
      <>
        <p>RoPE can compute an angle for any position, but a model trained on 2,048 tokens has only seen the angles those positions produce. The fast pairs went round the circle many times, so they saw every angle. The slowest pair (θ = 0.001) only reached 2.05 rad.</p>
        <p><b>Problem:</b> read 4× more text and that slow pair reaches 8.19 rad, angles it never saw (red). Attention scores for far tokens become garbage.</p>
        <ul className="lsn-defs">
          <li style={def('#15803d')}><b>Position interpolation (PI)</b>Use position p / s instead of p. All angles fit the trained range again. New problem: neighbours are only 1/s rad apart on the fast pair, so nearby words blur. Needs a little fine-tuning.</li>
          <li style={def('#2563eb')}><b>NTK-aware scaling</b>Raise the base (×s^(d/(d−2))). Slow pairs are squeezed by about s, fast pairs barely change, so local detail survives.</li>
          <li style={def('#7c3aed')}><b>YaRN</b>Decides per pair: no change for fast pairs, full interpolation for slow pairs, a blend between, plus a small temperature fix on the scores. Used to stretch Llama and Qwen models to 128k.</li>
        </ul>
        <p>Switch the methods and move s. Watch the "neighbour step" of pair 0 under PI versus NTK.</p>
      </>
    ),
    stage: at(8, <ExtMovie />),
    takeaway: 'Longer context pushes slow pairs to unseen angles; PI, NTK and YaRN squeeze the angles back in range.',
  },
  {
    title: 'An alternative: ALiBi',
    body: (
      <>
        <p><b>ALiBi</b> (attention with linear biases, used by BLOOM and MPT) skips rotations. It leaves q and k untouched and adds a penalty straight onto each score:</p>
        <Tex block>{String.raw`\text{score}_{ij} = q_i\cdot k_j - \text{slope}_h \times (i - j)`}</Tex>
        <p>The further back a key is, the bigger the penalty. Each head has its own fixed slope (1/2, 1/4, … 1/256), so some heads look far and some stay local. Pick a slope and compare the grey weights (no bias) with the purple ones.</p>
        <p>ALiBi extrapolates to longer text gracefully, because a longer distance just means a bigger penalty. The price: it forces a recency preference, and it is weaker than RoPE at retrieving one exact fact far back. Most current LLMs use RoPE.</p>
      </>
    ),
    stage: at(9, <AlibiMovie />),
    takeaway: 'ALiBi adds −slope × distance to every score; simple and length-friendly, but biased towards recent tokens.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a transformer need positional information?</dt><dd>Attention is a sum of dot products over all tokens, so shuffling the input just shuffles the scores (step 1). Without positions "dog bites man" equals "man bites dog".</dd></dl>
        <dl className="lsn-qa"><dt>What exactly does RoPE do?</dt><dd>It splits q and k into 2-D pairs and rotates pair i of a token at position p by p·θᵢ, with θᵢ = base^(−2i/d). It is applied in every attention layer after the projections and before the dot product.</dd></dl>
        <dl className="lsn-qa"><dt>Why does RoPE encode relative position?</dt><dd>R(mθ)ᵀR(nθ) = R((n−m)θ), so the rotated dot product depends only on m − n. We saw (2,5), (10,13) and (40,43) give the same score.</dd></dl>
        <dl className="lsn-qa"><dt>Why rotate q and k but not v?</dt><dd>Position should change who attends to whom, which lives in the scores. v is the content being mixed; rotating it would inject absolute position into the output.</dd></dl>
        <dl className="lsn-qa"><dt>How do you extend a RoPE model's context?</dt><dd>Slow pairs reach unseen angles past the training length. Position interpolation divides positions by s (blurs neighbours); NTK scaling raises the base (keeps fast pairs); YaRN mixes per pair. Usually followed by short fine-tuning, and always evaluated at the new length.</dd></dl>
        <dl className="lsn-qa"><dt>RoPE vs sinusoidal vs ALiBi?</dt><dd>Sinusoidal adds a position vector to the input once (absolute, mixes with content). RoPE rotates q and k in every layer (relative, no parameters). ALiBi adds a distance penalty to the scores (relative, extrapolates well, recency bias).</dd></dl>
      </>
    ),
    stage: at(10, <RelMovie />),
    takeaway: 'Rotate q and k by position; the dot product sees only the distance.',
  },
  {
    title: 'Recap',
    body: (
      <>
        <ol className="lsn-steps">
          <li>Attention alone ignores order: shuffled words give the same scores.</li>
          <li>Adding absolute positions works, but mixes position into content and caps the length.</li>
          <li>RoPE turns each 2-D pair of q and k by p·θᵢ, with fast and slow θᵢ.</li>
          <li>{`The dot product then depends only on m − n: red and blue 3 apart score ${f3(S0)} anywhere (added sine positions give ${f2(addScore(M0, N0))}, then ${f2(addScore(M0 + 8, N0 + 8))} 8 steps later).`}</li>
          <li>Only q and k are rotated, in every layer. Longer contexts need the angles squeezed (PI, NTK, YaRN).</li>
        </ol>
      </>
    ),
    stage: at(11, <RecapMovie />),
    takeaway: 'RoPE = rotate q and k by position, so attention sees relative distance.',
  },
];

export default function Rope({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
