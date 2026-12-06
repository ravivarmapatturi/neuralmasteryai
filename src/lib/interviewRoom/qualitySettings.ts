/** On-device speech profiles. Accuracy is corpus-specific; see docs/speech-accuracy-results.md. */
import { SingleThreadASREngine } from '../speechTest/engines';

export type QualityOption = 'fast' | 'better' | 'best';

export interface QualityProfile {
  id: QualityOption;
  label: string;
  downloadSizeMB: string;
  downloadBytes: number;
  werPct: number | null;
  modelName: string;
  hidden?: boolean;
}

export const QUALITY_PROFILES: Record<QualityOption, QualityProfile> = {
  fast: {
    id: 'fast',
    label: 'Lightweight',
    downloadSizeMB: '~32 MB + runtime',
    downloadBytes: 32079632,
    werPct: null,
    modelName: 'Moonshine Tiny',
  },
  better: {
    id: 'better',
    label: 'Standard',
    downloadSizeMB: '~310 MB + runtime',
    downloadBytes: 311000000,
    werPct: null,
    modelName: 'Moonshine Base + Whisper small.en final check',
  },
  best: {
    id: 'best',
    label: 'High accuracy',
    downloadSizeMB: '~790 MB + runtime',
    downloadBytes: 788000000,
    werPct: null,
    modelName: 'Moonshine Base + Distil-Whisper large-v3.5 final check',
    hidden: true, // Offered by the capability-gated control on /interview, never the legacy ungated picker.
  },
};

export interface DeviceCapability {
  deviceMemoryGB: number | null;
  hasWebGPU: boolean;
  isSaveData: boolean;
  isLowMemory: boolean;
  recommended: QualityOption;
  reason: string;
}

export function detectDeviceCapability(
  explicitMemory?: number | null,
  explicitWebGPU?: boolean,
  explicitSaveData?: boolean
): DeviceCapability {
  let deviceMemoryGB: number | null = explicitMemory !== undefined ? explicitMemory : null;
  if (deviceMemoryGB === null && typeof navigator !== 'undefined' && 'deviceMemory' in navigator) {
    deviceMemoryGB = (navigator as any).deviceMemory ?? null;
  }

  let hasWebGPU = explicitWebGPU !== undefined ? explicitWebGPU : false;
  if (explicitWebGPU === undefined && typeof navigator !== 'undefined' && 'gpu' in navigator && (navigator as any).gpu) {
    hasWebGPU = true;
  }

  let isSaveData = explicitSaveData !== undefined ? explicitSaveData : false;
  if (
    explicitSaveData === undefined &&
    typeof navigator !== 'undefined' &&
    'connection' in navigator &&
    (navigator as any).connection?.saveData === true
  ) {
    isSaveData = true;
  }

  const isLowMemory = deviceMemoryGB !== null && deviceMemoryGB < 4;
  const isHighSpec = (deviceMemoryGB === null || deviceMemoryGB >= 8) && hasWebGPU;

  if (isSaveData) {
    return {
      deviceMemoryGB,
      hasWebGPU,
      isSaveData,
      isLowMemory,
      recommended: 'fast',
      reason: 'Data Saver enabled; Fast (32 MB) minimizes bandwidth.',
    };
  }

  if (isLowMemory) {
    return {
      deviceMemoryGB,
      hasWebGPU,
      isSaveData,
      isLowMemory: true,
      recommended: 'fast',
      reason: `Constrained RAM (${deviceMemoryGB} GB); Fast (32 MB) avoids memory pressure.`,
    };
  }

  if (isHighSpec) {
    return {
      deviceMemoryGB,
      hasWebGPU,
      isSaveData,
      isLowMemory: false,
      recommended: 'better',
      reason: `High-spec device (${deviceMemoryGB ?? '8+'} GB RAM, WebGPU); Standard recommended.`,
    };
  }

  return {
    deviceMemoryGB,
    hasWebGPU,
    isSaveData,
    isLowMemory: false,
    recommended: 'better',
    reason: 'Standard supports WASM on a 4 GB laptop.',
  };
}

export function shouldWarnBeforeDownload(
  selected: QualityOption,
  capability: DeviceCapability
): string | null {
  if (selected === 'better') {
    if (capability.isSaveData) {
      return 'Data Saver is on: downloading Standard requires 112 to 240 MB of model data.';
    }
    if (capability.isLowMemory) {
      return `Device memory is low (${capability.deviceMemoryGB} GB). The final speech check may cause memory pressure.`;
    }
  }
  return null;
}

export function createASREngineForQuality(quality: QualityOption): SingleThreadASREngine {
  // Live words: Moonshine Base (Tiny only on low-memory phones). Final transcript: the most accurate
  // English model the device can hold. best = Distil-Whisper large-v3.5, better = Whisper small.en.
  const finalModel = quality === 'best' ? 'onnx-community/distil-large-v3.5-ONNX' : 'onnx-community/whisper-small.en';
  return new SingleThreadASREngine({
    id: quality === 'fast' ? 'moonshine-single' : 'moonshine-whisper',
    name: quality === 'best' ? 'Distil-Whisper large-v3.5' : quality === 'better' ? 'Whisper small.en' : 'Moonshine Tiny',
    modelId: quality === 'fast' ? 'onnx-community/moonshine-tiny-ONNX' : 'onnx-community/moonshine-base-ONNX',
    downloadBytes: quality === 'fast' ? 32079632 : 62000000,
    normalizeAudio: true,
    captureDrainMs: 300,
    ...(quality !== 'fast' ? {
      finalModelId: finalModel,
      finalDevice: 'webgpu' as const,
      finalDtype: quality === 'best' ? 'q4' : { webgpu: { encoder_model: 'fp16', decoder_model_merged: 'q4' }, wasm: 'q8' },
      finalDownloadBytes: quality === 'best' ? 726000000 : 249000000,
      fallbackModelId: quality === 'best' ? 'onnx-community/whisper-small.en' : 'onnx-community/whisper-base.en',
      preloadFinal: true,
    } : {}),
  });
}
