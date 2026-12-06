import { expect, it, vi } from 'vitest';
import { canUseHighEndSpeech } from './speechDevice';
it('uses the large speech model only with >= 8 GB RAM AND a real hardware GPU', async () => {
  const hw = vi.fn(async () => ({ info: { vendor: 'nvidia', isFallbackAdapter: false } }));
  expect(await canUseHighEndSpeech({ deviceMemory: 8, gpu: { requestAdapter: hw } } as any)).toBe(true);
  expect(await canUseHighEndSpeech({ deviceMemory: 16, gpu: { requestAdapter: hw } } as any)).toBe(true);
  // memory alone is not enough
  expect(await canUseHighEndSpeech({ deviceMemory: 16 } as any)).toBe(false);
  // a GPU with too little memory is not enough
  expect(await canUseHighEndSpeech({ deviceMemory: 4, gpu: { requestAdapter: hw } } as any)).toBe(false);
  // software / fallback adapters are rejected
  const sw = vi.fn(async () => ({ info: { vendor: 'google', isFallbackAdapter: true } }));
  expect(await canUseHighEndSpeech({ deviceMemory: 16, gpu: { requestAdapter: sw } } as any)).toBe(false);
  const swiftshader = vi.fn(async () => ({ info: { vendor: 'SwiftShader' } }));
  expect(await canUseHighEndSpeech({ deviceMemory: 16, gpu: { requestAdapter: swiftshader } } as any)).toBe(false);
  // no adapter or an error
  expect(await canUseHighEndSpeech({ deviceMemory: 16, gpu: { requestAdapter: vi.fn(async () => null) } } as any)).toBe(false);
  expect(await canUseHighEndSpeech({ deviceMemory: 16, gpu: { requestAdapter: vi.fn(async () => { throw Error('x'); }) } } as any)).toBe(false);
});
