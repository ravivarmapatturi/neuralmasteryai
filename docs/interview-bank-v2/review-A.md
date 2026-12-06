# Review A: fact-check log

- v2:inference-serving:what-is-speculative-decoding: said target "accepts the longest prefix that matches what it would have produced" (that is greedy verification, not the distribution-preserving rule). Now describes min(1, p_target/p_draft) acceptance, resampling on rejection, at least one token per pass; keyPoint 2 updated to match. Source: https://arxiv.org/abs/2211.17192
- v2:inference-serving:what-is-the-kv-cache-and-why-does-it-speed-up-generation: "computes only the new token's values" (should be keys and values); memory formula missed the factor 2, KV heads (GQA) and bytes. Fixed both.
- v2:gpu-memory-quantization:what-is-the-difference-between-fp32-fp16-and-bf16: said FP16 needs loss scaling because it "overflows easily"; loss scaling exists mainly because small gradients underflow. Now names underflow and overflow; BF16 line says it rarely overflows or underflows.
- v2:post-training:what-is-dpo-and-why-is-it-popular: loss description omitted the rejected answer. Now: raises preferred and lowers rejected likelihood, each relative to the frozen reference.
- v2:transformers:what-is-a-mixture-of-experts-moe-layer: "top 1 or 2 experts" is outdated (DeepSeek-V3 routes to 8 of 256). Now says top-k with examples.
- v2:transformers:what-is-a-mixture-of-experts-model: "often 2" now "2 in Mixtral, 8 of 256 in DeepSeek-V3".
- v2:math-classical-ml:what-is-the-bias-variance-trade-off: answer said "bias" while keyPoint says bias²; answer now says expected squared error = bias squared + variance + noise.
- v2:deep-learning:why-do-we-need-activation-functions-what-happens-without-the: "no more expressive than logistic regression" is only true for a sigmoid-output classifier; now "a single linear layer".

Checked: 134 questions (8 files). Changed: 8 questions. Titles and difficulty levels all judged appropriate; no changes needed there.
