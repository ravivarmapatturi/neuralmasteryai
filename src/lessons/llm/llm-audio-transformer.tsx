import type { CSSProperties, ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { FRAMES, HOP, N, peakHz, SpecMovie, WhisperMovie } from '../three/llm/AudioScenes';

const def = (color: string) => ({ '--def': color }) as CSSProperties;

const FLOW = ['Spectrogram', 'Mel + log', 'Whisper', 'Many tasks', 'Interview'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="audio transformer flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'Sound as a picture: the spectrogram',
    body: (
      <>
        <p className="lsn-definition">An <b>audio transformer</b>, such as Whisper, converts audio into a spectrogram, encodes it into a sequence of feature tokens with a transformer encoder, and uses a decoder to generate text (speech recognition or translation) token by token.</p>
        <p><b>In plain words:</b> we turn sound into a picture of pitch over time, and a model reads that picture to write down the words.</p>
        <p>Raw audio is a long list of air-pressure samples: 16,000 per second for speech. Transformers do not read it directly. Instead the audio is cut into short, overlapping <b>frames</b>, and a Fourier transform measures how much of each frequency is in each frame:</p>
        <Tex block>{String.raw`X_f[k] = \Big|\sum_{n=0}^{N-1} w[n]\, x[fH + n]\, e^{-2\pi i k n / N}\Big|`}</Tex>
        <p>{`The stage computes this for real on a 1-second toy signal: ${FRAMES} frames of N = ${N} samples, hop H = ${HOP}, Hann window w. You can see the tone rise from about ${peakHz(2).toFixed(0)} Hz to ${peakHz(FRAMES - 2).toFixed(0)} Hz and a short high burst.`}</p>
      </>
    ),
    stage: at(0, <SpecMovie />),
    takeaway: 'Frames + Fourier transform turn audio into a frequency-over-time image.',
  },
  {
    title: 'Mel scale and log',
    body: (
      <>
        <ul className="lsn-defs">
          <li style={def('#7c3aed')}><b>Mel scale</b>Human hearing distinguishes low frequencies finely and high ones coarsely. Mel filter banks merge the frequency bins into ~80 bands spaced like our ears.</li>
          <li style={def('#2563eb')}><b>Log</b>Loudness is perceived roughly logarithmically, so the energies are log-compressed.</li>
        </ul>
        <p>The result, a <b>log-Mel spectrogram</b>, is the standard input for speech models. In Whisper it has 80 Mel bands and a 10 ms hop: 100 frames per second.</p>
      </>
    ),
    stage: at(1, <SpecMovie />),
    takeaway: 'Log-Mel spectrogram: ~80 perceptual frequency bands, 100 frames per second.',
  },
  {
    title: 'Whisper: an encoder–decoder transformer',
    body: (
      <>
        <p>Whisper (OpenAI 2022) pads or cuts audio to 30 s: 3,000 frames of 80 Mel values. Two convolution layers (the second with stride 2) halve the length to 1,500 frames, which become the encoder's tokens:</p>
        <Tex block>{String.raw`30\,\text{s} \times 100\,\tfrac{\text{frames}}{\text{s}} = 3000 \;\xrightarrow{\text{stride } 2}\; 1500 \text{ audio tokens}`}</Tex>
        <p>The decoder is an ordinary autoregressive language model that cross-attends to those audio tokens, exactly the encoder–decoder pattern used for translation. It writes text tokens one by one.</p>
      </>
    ),
    stage: at(2, <WhisperMovie />),
    takeaway: '30 s → 3,000 Mel frames → 1,500 encoder tokens → decoder writes text.',
  },
  {
    title: 'One model, many tasks',
    body: (
      <>
        <p>Special tokens at the start of the decoder's output tell it what to do: the language (<code>&lt;|en|&gt;</code>, <code>&lt;|te|&gt;</code>…), the task (<code>&lt;|transcribe|&gt;</code> or <code>&lt;|translate|&gt;</code> into English) and whether to emit timestamps. Trained on 680,000 hours of weakly labelled web audio, it is robust to accents and noise without fine-tuning.</p>
        <p>Limits: 30 s windows need chunking for long audio, and decoders can <b>hallucinate</b> text during silence or music, so production systems add voice-activity detection.</p>
      </>
    ),
    stage: at(3, <WhisperMovie />),
    takeaway: 'Task and language are chosen by prefix tokens; watch for hallucination on silence.',
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>How does a speech transformer see audio?</dt><dd>As a log-Mel spectrogram: framed, windowed Fourier magnitudes merged into Mel bands and log-compressed, then projected (often with convolutions) into tokens.</dd></dl>
        <dl className="lsn-qa"><dt>How many encoder tokens does Whisper use for 30 s?</dt><dd>3,000 Mel frames (10 ms hop) halved by a stride-2 convolution to 1,500.</dd></dl>
        <dl className="lsn-qa"><dt>Why an encoder–decoder rather than decoder-only?</dt><dd>The input (audio) and output (text) are different modalities and lengths; the encoder builds audio representations once and the decoder cross-attends while generating text.</dd></dl>
        <dl className="lsn-qa"><dt>How do you transcribe a 2-hour recording?</dt><dd>Split with voice-activity detection into ≤30 s chunks (with small overlaps), transcribe each, then stitch using timestamps.</dd></dl>
      </>
    ),
    stage: at(4, <SpecMovie />),
    takeaway: 'Log-Mel input, conv downsampling, encoder–decoder, task tokens, chunking.',
  },
];

export default function AudioTransformer({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
