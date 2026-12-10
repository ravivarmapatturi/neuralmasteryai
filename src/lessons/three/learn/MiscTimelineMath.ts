/** Paper-timeline toys: why ResNet answered AlexNet-era depth limits (gradient through a plain vs residual stack), and
 * why the Transformer answered Seq2Seq (path length and per-layer cost vs sequence length). */
import { miscRng } from './MiscKit.ts';

/** backprop gain through L layers: plain layer gain g_i ~ U(0.6, 1.0); residual layer gain 1 + 0.1·(g_i − 0.8) */
export function miscDepthGrad(L: number, seed = 3) {
  const r = miscRng(seed);
  let plain = 1, res = 1;
  const plainT = [1], resT = [1];
  for (let i = 0; i < L; i++) {
    const g = 0.6 + 0.4 * r();
    plain *= g; res *= 1 + 0.1 * (g - 0.8);
    plainT.push(plain); resT.push(res);
  }
  return { plain, res, plainT, resT };
}

/** first token's information reaching token n: RNN needs n − 1 sequential steps, attention 1 */
export const miscPathLen = (n: number) => ({ rnn: n - 1, attn: 1 });
/** per-layer FLOPs: recurrent n·d², self-attention n²·d (+ projections n·d²) */
export const miscLayerCost = (n: number, d = 512) => ({ rnn: n * d * d, attn: n * n * d + 4 * n * d * d });

export const MISC_LINEAGE = [
  { y: 2012, p: 'AlexNet', a: 'deep CNNs work at scale on GPUs', o: 'much deeper nets got worse' },
  { y: 2014, p: 'Seq2Seq', a: 'encoder-decoder for sequences', o: 'one fixed context vector' },
  { y: 2015, p: 'ResNet', a: 'residuals make 100+ layers trainable', o: 'still image-specific' },
  { y: 2017, p: 'Transformer', a: 'attention replaces recurrence', o: 'encoder-decoder, task-specific' },
  { y: 2018, p: 'BERT', a: 'encoder-only bidirectional pretraining', o: 'cannot generate' },
  { y: 2020, p: 'GPT-3', a: 'scale gives few-shot learning', o: 'not reliably instructable' },
  { y: 2020, p: 'DDPM', a: 'diffusion generates images well', o: 'slow, pixel space' },
  { y: 2022, p: 'ChatGPT', a: 'SFT + RLHF make it follow instructions', o: 'frozen knowledge, no actions' },
  { y: 2024, p: 'GRPO / reasoning', a: 'RL on verifiable multi-step reasoning', o: 'open' },
];
