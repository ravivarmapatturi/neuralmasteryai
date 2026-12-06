/**
 * The large final model (Distil-Whisper large-v3.5, ~730 MB) needs a real GPU and plenty of RAM.
 * A software/fallback WebGPU adapter is far too slow for it (tested: no final transcript after 3.5 min,
 * and the live model starved), so require >= 8 GB reported memory AND a non-fallback hardware adapter.
 */
export async function canUseHighEndSpeech(nav: Navigator = navigator): Promise<boolean> {
  const memory = (nav as Navigator & { deviceMemory?: number }).deviceMemory;
  if (memory === undefined || memory < 8) return false;
  if (!nav.gpu) return false;
  try {
    const adapter = await nav.gpu.requestAdapter();
    if (!adapter) return false;
    const info = (adapter as GPUAdapter & { info?: { isFallbackAdapter?: boolean; vendor?: string } }).info;
    if ((adapter as GPUAdapter & { isFallbackAdapter?: boolean }).isFallbackAdapter || info?.isFallbackAdapter) return false;
    return !/swiftshader|llvmpipe|software/i.test(info?.vendor ?? '');
  } catch { return false; }
}
export const SPEECH_MODEL_CHOICE_KEY = 'nm-interview-speech-model-v1';
export type SpeechModelChoice = 'default' | 'turbo';
export function rememberedSpeechModel(): SpeechModelChoice {
  try { return localStorage.getItem(SPEECH_MODEL_CHOICE_KEY) === 'turbo' ? 'turbo' : 'default'; } catch { return 'default'; }
}
export function rememberSpeechModel(choice: SpeechModelChoice): void {
  try { localStorage.setItem(SPEECH_MODEL_CHOICE_KEY, choice); } catch { /* Private browsing: keep this session's choice. */ }
}
