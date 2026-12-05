/**
 * Audio transformers (Whisper-style): a synthetic signal (a rising tone then a steady tone) is framed and
 * turned into a real magnitude spectrogram with a DFT; then the encoder/decoder token arithmetic of Whisper.
 */
import { Line, RoundedBox } from '@react-three/drei';
import { useMemo } from 'react';
import Movie3D, { seg, useSceneTime } from '../Movie3D';
import { Label } from '../parts';

export const SR = 800; // toy sample rate (Hz) so everything stays small
export const N = 64; // samples per frame
export const HOP = 32;
export const SIGNAL = Array.from({ length: 800 }, (_, n) => {
  const t = n / SR;
  const f = t < 0.5 ? 60 + 200 * t : 160; // chirp 60->160 Hz, then steady 160 Hz
  const ph = t < 0.5 ? 2 * Math.PI * (60 * t + 100 * t * t) : 2 * Math.PI * (60 * 0.5 + 100 * 0.25 + f * (t - 0.5));
  return Math.sin(ph) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 2 * t)) + (t > 0.7 && t < 0.8 ? 0.5 * Math.sin(2 * Math.PI * 320 * t) : 0);
});
export const FRAMES = Math.floor((SIGNAL.length - N) / HOP) + 1;
export const BINS = N / 2;
export const SPEC: number[][] = Array.from({ length: FRAMES }, (_, f) => {
  const x = SIGNAL.slice(f * HOP, f * HOP + N).map((v, i) => v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))));
  return Array.from({ length: BINS }, (_, k) => { let re = 0, im = 0; x.forEach((v, n) => { re += v * Math.cos((2 * Math.PI * k * n) / N); im -= v * Math.sin((2 * Math.PI * k * n) / N); }); return Math.log1p(Math.hypot(re, im)); });
});
const MAXV = Math.max(...SPEC.flat());
export const peakHz = (f: number) => { const row = SPEC[f]; const k = row.indexOf(Math.max(...row)); return (k * SR) / N; };

/* ---------- 1. waveform -> spectrogram ---------- */
function SpecScene() {
  const t = useSceneTime();
  const a = seg(t, 0.3, 2.0), b = seg(t, 2.0, 4.5);
  const wave = useMemo(() => SIGNAL.filter((_, i) => i % 2 === 0).map((v, i) => [-4.2 + (i / 400) * 8.4, 1.75 + v * 0.35, 0] as [number, number, number]), []);
  const shown = Math.floor(b * FRAMES);
  const cw = 8.4 / FRAMES, ch = 2.6 / BINS;
  return (
    <group>
      <Line points={wave.slice(0, Math.max(2, Math.floor(a * wave.length)))} color="#2563eb" lineWidth={1.5} />
      <Label position={[-4.3, 2.25, 0]} size={0.12} color="#1d4ed8" anchorX="left">waveform: 800 samples (1 s at a toy 800 Hz rate)</Label>
      {b > 0 && SPEC.slice(0, shown).map((row, f) => row.map((v, k) => (
        <mesh key={`${f}-${k}`} position={[-4.2 + (f + 0.5) * cw, -1.7 + (k + 0.5) * ch, 0]}>
          <planeGeometry args={[cw * 0.98, ch * 0.98]} />
          <meshBasicMaterial color={`hsl(${Math.round(250 - (v / MAXV) * 220)}, 75%, ${Math.round(96 - (v / MAXV) * 50)}%)`} />
        </mesh>
      )))}
      <Label position={[-4.3, -1.95, 0]} size={0.12} color="#475569" anchorX="left">{`time → (${FRAMES} frames of ${N} samples, hop ${HOP})`}</Label>
      <Label position={[-4.35, -0.4, 0]} size={0.12} color="#475569" anchorX="right">freq ↑</Label>
      {b > 0.95 && <Label position={[2.4, 1.15, 0]} size={0.12} color="#334155">{`peak: ${peakHz(2).toFixed(0)} Hz → ${peakHz(FRAMES - 2).toFixed(0)} Hz; a burst at 320 Hz near 0.75 s`}</Label>}
    </group>
  );
}
export function SpecMovie() {
  return (
    <Movie3D duration={5} camera={[0, 0.2, 9.6]} caption={() => 'Short overlapping windows → Fourier transform → a picture of frequency over time (computed here)'}>
      <SpecScene />
    </Movie3D>
  );
}

/* ---------- 2. Whisper encoder-decoder ---------- */
const BOX = (x: number, y: number, w: number, fill: string, t1: string, t2: string, on: number) => on > 0 && (
  <group position={[x, y, 0]} scale={on}>
    <RoundedBox args={[w, 0.95, 0.15]} radius={0.08}><meshStandardMaterial color={fill} /></RoundedBox>
    <Label position={[0, 0.18, 0.1]} size={0.13} color="#0f172a">{t1}</Label>
    <Label position={[0, -0.18, 0.1]} size={0.11} color="#475569">{t2}</Label>
  </group>
);
export const WHISPER = { seconds: 30, hopMs: 10, mels: 80, frames: 3000, encTokens: 1500 };
function WhisperScene() {
  const t = useSceneTime();
  const on = (i: number) => seg(t, 0.3 + i * 0.7, 0.9 + i * 0.7);
  return (
    <group>
      {BOX(-3.6, 1.0, 2.0, '#dbeafe', '30 s audio, 16 kHz', '480,000 samples', on(0))}
      {BOX(-1.2, 1.0, 2.2, '#ede9fe', 'log-Mel spectrogram', '80 × 3,000 (10 ms hop)', on(1))}
      {BOX(1.3, 1.0, 2.2, '#ffedd5', '2 conv layers', 'stride 2 → 1,500 frames', on(2))}
      {BOX(3.6, 1.0, 1.9, '#fef3c7', 'encoder', '1,500 audio tokens', on(3))}
      {BOX(1.0, -0.6, 4.4, '#dcfce7', 'decoder (cross-attends to audio)', '<|en|> <|transcribe|> Hello , how are you ?', on(4))}
      <Label position={[0, -1.7, 0]} size={0.13} color="#475569">the decoder is a normal next-token language model; special tokens choose language, task (transcribe / translate) and timestamps</Label>
      <Label position={[0, -2.1, 0]} size={0.13} color="#475569">trained on 680,000 hours of labelled audio from the web</Label>
    </group>
  );
}
export function WhisperMovie() {
  return (
    <Movie3D duration={4.2} camera={[0, 0, 9.6]} caption={() => 'Whisper: spectrogram in, text tokens out'}>
      <WhisperScene />
    </Movie3D>
  );
}
