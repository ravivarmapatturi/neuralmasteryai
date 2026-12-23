import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { AliasMovie, FrameMovie, QuantMovie, SampleMovie } from '../three/learn/SpfMoviesA';
import { DftMovie, FiltMovie, MelMovie, SpecMovie } from '../three/learn/SpfMoviesB';
import { CtcMovie, PathMovie, SummaryMovie, TtsMovie, WerMovie } from '../three/learn/SpfMoviesC';
import {
  AMP8, BIG10, CER, COUNTS, COUNT_AB, E_FILT, EDGE_HZ, EDIT, ENC, FS, K1_IM, K1_RE, LEAK_FAR, LOGMEL, LOSS_AB, MAG8, MEL80, MEL_EX, MEL_STEP_HIGH, MEL_STEP_LOW, MIN_FRAMES, NYQ, OPS_FFT, OPS_NAIVE, OUT, OUT_NOBLANK,
  PATH, PER_BIT, P_AB, P_PATH, Q3, REAL, REF, ALPHA, SPEC16, SQNR, TTS, TTS_FRAMES, TTS_MEL_NUMS, TTS_SAMPLES, TTS_SECONDS, WER, WER2, X8, X8_HANN, HANN8, ALIAS_TABLE, TONE7, TONE1, N_FRAMES, SPEC, P16, PATH_P, nz, tri, mel2hz, EDGE_MEL, MFCC,
} from '../three/learn/spfStoryData';

const FLOW = ['Sampling', 'Aliasing', 'Quantising', 'Frames', 'DFT', 'Spectrogram', 'Mel scale', 'Filterbank', 'CTC collapse', 'CTC counting', 'WER', 'TTS', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="audio fundamentals flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const c = (v: number) => v.toLocaleString('en-US');
const TASKS = '/docs/speech-audio/speech-audio-tasks', OVER = '/docs/speech-audio/overview', ROAD = '/docs/speech-audio/roadmap';
const SEQ = '/docs/deep-learning/sequence-models', ATT = '/docs/deep-learning/attention-transformers', CNN = '/docs/deep-learning/cnns';
const SPEC0 = SPEC[0], SPEC6 = SPEC[6];
const N8 = 8;
const E = EDGE_HZ.map((e) => nz(e, 0));

const STEPS: LessonStep[] = [
  {
    title: 'Sound becomes a list of numbers',
    body: (
      <>
        <p>A microphone gives a voltage that wiggles in step with the air pressure. A computer cannot hold a continuous wiggle, so it reads the voltage at fixed moments and keeps only those readings. How many readings each second is the <b>sampling rate</b>. Everything in this lesson uses one tiny signal, so every number can be checked by hand: a 1 kHz tone of height 1 plus a 3 kHz tone of height ½.</p>
        <Tex block>{String.raw`x(t) = \sin(2\pi \cdot 1000\, t) + \tfrac12 \sin(2\pi \cdot 3000\, t)`}</Tex>
        <p>{`Sample it at ${c(FS)} times a second, so one step is 0.125 ms and sample n is taken at t = n ÷ ${c(FS)}. For n = 1 the first tone is at 45° and the second at 135°, so x[1] = ${nz(1 * Math.sin(Math.PI / 4))} + ½ × ${nz(Math.sin((3 * Math.PI) / 4))} = ${nz(X8[1])}. At n = 2 the tones are at 90° and 270°, giving 1 + ½ × (−1) = ${nz(X8[2])}. Carry on and eight samples cover one full millisecond: ${X8.map((v) => nz(v, 2)).join(', ')}. The second half is the first half upside down, because the 1 kHz tone has gone through half a cycle.`}</p>
        <p>{`Those eight numbers are all a program ever sees. A speech model typically takes 16,000 of them each second, two bytes each, which is ${c(32000)} bytes a second and ${c(1920000)} bytes a minute. The rest of this lesson turns such lists into something a model can learn from; where the output side of speech is covered, see `}<a href={TASKS}>speech and audio tasks</a>{`, and the whole track starts at the `}<a href={OVER}>overview</a>.</p>
      </>
    ),
    stage: at(0, <SampleMovie />),
    takeaway: `Sampling reads the wave every 1 ÷ ${c(FS)} s: eight numbers for one millisecond of our two-tone signal.`,
  },
  {
    title: 'The Nyquist limit and aliasing',
    body: (
      <>
        <p>Reading a wave only at fixed moments has a catch: a tone that wiggles faster than the readings can follow looks like a slower one. A sampler at {c(FS)} Hz can only represent tones up to half that rate, the <b>Nyquist frequency</b> {c(NYQ)} Hz. Above it, tones fold back down and are recorded as a wrong, lower pitch. This is called <b>aliasing</b>.</p>
        <p>{`Try a 7 kHz tone at ${c(FS)} Hz. Sample 1 is sin(2π × 7 ÷ 8) = sin 315° = ${nz(TONE7[1])}; sample 2 is sin 630°, which is sin 270°, = ${nz(TONE7[2])}; sample 3 is sin 945° = sin 225° = ${nz(TONE7[3])}. Now the 1 kHz tone: ${nz(TONE1[1])}, ${nz(TONE1[2])}, ${nz(TONE1[3])}. Every 7 kHz sample is the 1 kHz sample with its sign flipped, all eight of them, so the sampler cannot tell the two waves apart. It reports |7000 − ${c(FS)}| = 1000 Hz. (With a cosine tone the two would be identical; with a sine the folded tone arrives upside down.)`}</p>
        <p>{`The general rule is that a tone at f is recorded at |f − k × fs|, where k is the whole number that brings the result closest to zero: ${ALIAS_TABLE.slice(3).map((r) => `${c(r.f)} Hz becomes ${c(r.seen)} Hz`).join(', ')}. After the fold, nothing downstream can separate a real 1 kHz tone from a folded 7 kHz one, so recorders put a filter before the sampler that removes everything above fs ÷ 2. Speech at 16 kHz has Nyquist 8 kHz, which is above nearly all of the energy in a voice.`}</p>
      </>
    ),
    stage: at(1, <AliasMovie />),
    takeaway: `A tone above ${c(NYQ)} Hz folds to |f − fs|: 7 kHz is recorded as 1 kHz, and nothing later can undo it.`,
  },
  {
    title: 'Quantising: rounding each sample to a level',
    body: (
      <>
        <p>Each sample is also stored with limited precision. A <b>bit depth</b> of b bits allows 2<sup>b</sup> levels, and every sample is rounded to the nearest level. The rounding error is what is left behind as a faint hiss.</p>
        <p>{`Take 3 bits over the range −1.5 to 1.5: 2³ = 8 levels, a step of Δ = 3 ÷ 8 = ${nz(Q3.delta)}. For x[1] = ${nz(X8[1])}: ${nz(X8[1])} ÷ ${nz(Q3.delta)} = ${nz(X8[1] / Q3.delta, 2)}, which rounds to 3, so the stored value is 3 × ${nz(Q3.delta)} = ${nz(Q3.q[1])} and the error is ${nz(Q3.e[1])}. For x[2] = 0.5: ${nz(X8[2] / Q3.delta, 2)} rounds to 1, stored ${nz(Q3.q[2])}, error ${nz(Q3.e[2])}. No error can exceed Δ ÷ 2 = ${nz(Q3.delta / 2, 4)}. Adding up squares over all eight samples, the signal has energy ${nz(Q3.sig, 2)} and the errors ${nz(Q3.noise, 4)}, so the signal-to-quantisation-noise ratio is 10 log10(${nz(Q3.sig, 2)} ÷ ${nz(Q3.noise, 4)}) = ${nz(Q3.sqnr, 1)} dB.`}</p>
        <p>{`Each extra bit halves Δ and so quarters the error energy. Measured on the same two tones sampled at 48 kHz for 0.1 s, the ratio is ${SQNR.slice(0, 4).map((r) => `${nz(r.measured, 1)} dB at ${r.bits} bits`).join(', ')}: about ${nz(PER_BIT, 1)} dB per bit between 3 and 6 bits, near the usual rule of thumb of 6 dB per bit. Eight samples of a clean tone give an error that repeats with the tone; a real recording has thousands of different values, and the error behaves like hiss. Models are usually fed 16-bit audio converted to numbers between −1 and 1.`}</p>
      </>
    ),
    stage: at(2, <QuantMovie />),
    takeaway: `3 bits means 8 levels and ${nz(Q3.sqnr, 1)} dB on our samples; each extra bit adds roughly ${nz(PER_BIT, 0)} dB.`,
  },
  {
    title: 'Cutting the signal into frames, and windowing',
    body: (
      <>
        <p>One transform over a whole recording says which pitches occurred but not when, and for speech the order is the message. So the signal is cut into short overlapping <b>frames</b>, each a few tens of milliseconds, and each frame is analysed on its own. The step between frame starts is the <b>hop</b>.</p>
        <p>{`With a frame of 8 samples and a hop of 4, a clip of 32 samples gives (32 − 8) ÷ 4 + 1 = ${N_FRAMES} frames: samples 0 to 7, then 4 to 11, and so on. Cutting a frame out is an abrupt start and stop, and that fake edge looks like extra sound to the transform. So each frame is multiplied by a smooth window that fades to zero at both ends. The Hann window is w[n] = 0.5 − 0.5 cos(2πn ÷ 8) = ${HANN8.map((v) => nz(v, 2)).join(', ')}. Frame 0 becomes x[1] × w[1] = ${nz(X8[1])} × ${nz(HANN8[1], 3)} = ${nz(X8_HANN[1])} at n = 1, ${nz(X8[3])} × ${nz(HANN8[3], 3)} = ${nz(X8_HANN[3])} at n = 3, and 0.5 × 0.5 = ${nz(X8_HANN[2])} at n = 2: the edges shrink and the middle stays.`}</p>
        <p>{`Does it help? Take a 1.5 kHz tone, which does not fit the frame. With no window, the 4 kHz bin, far from the tone, holds ${nz(LEAK_FAR.rect * 100, 0)}% of the tallest bin's size; with a Hann window ${nz(LEAK_FAR.hann * 100, 0)}%. The window pays for that with a slightly wider peak. Speech systems use a 25 ms window and a 10 ms hop, which at 16 kHz is 400 samples and a step of 160.`}</p>
      </>
    ),
    stage: at(3, <FrameMovie />),
    takeaway: `Frames of 8 with hop 4 give ${N_FRAMES} frames for 32 samples; a Hann window cuts far-bin leakage from ${nz(LEAK_FAR.rect * 100, 0)}% to ${nz(LEAK_FAR.hann * 100, 0)}%.`,
  },
  {
    title: 'The DFT of one frame, by hand',
    body: (
      <>
        <p>The <b>discrete Fourier transform</b> rewrites a frame as a sum of tones and says how much of each is present. For N samples, bin k holds one complex number that measures the frame's match with a tone that goes round k times in the frame:</p>
        <Tex block>{String.raw`X[k] = \sum_{n=0}^{N-1} x[n]\,\big(\cos\tfrac{2\pi kn}{N} - j\sin\tfrac{2\pi kn}{N}\big)`}</Tex>
        <p>{`Use the 8-sample frame from step 1 and bin k = 1, where the angle for sample n is 45n°. The real parts x[n] cos(45n°) are ${[0, 1, 2, 3, 4, 5, 6, 7].map((n) => nz(X8[n] * Math.cos((n * Math.PI) / 4), 2)).join(', ')}; they add to ${nz(K1_RE, 1)}. The imaginary parts −x[n] sin(45n°) are ${[0, 1, 2, 3, 4, 5, 6, 7].map((n) => nz(-X8[n] * Math.sin((n * Math.PI) / 4), 2)).join(', ')}; they add to ${nz(K1_IM, 1)}. So X[1] = ${nz(K1_RE, 1)} − ${nz(Math.abs(K1_IM), 1)}j, and its size is ${nz(MAG8[1], 1)}. Dividing 2 × size by N gives the tone's height: 2 × ${nz(MAG8[1], 1)} ÷ 8 = ${nz(AMP8[1], 1)}, exactly the 1 kHz tone we put in. Bin 3 comes out the same way as ${nz(MAG8[3], 1)}, height ${nz(AMP8[3], 1)}, the 3 kHz tone; bins 0, 2 and 4 are exactly 0.`}</p>
        <p>{`Bin k sits at k × fs ÷ N, here steps of ${c(FS / N8)} Hz. Bins 5 to 7 only mirror 3 to 1 for real input. Working this out term by term costs N² = ${OPS_NAIVE} multiplications; the fast Fourier transform arranges the same sums with (N ÷ 2) log2 N = ${OPS_FFT}, and at N = 512 that is ${c(512 * 512)} against ${c(256 * 9)}. A real 25 ms frame has ${REAL.win} samples and ${REAL.bins} useful bins, ${REAL.binHz} Hz apart.`}</p>
      </>
    ),
    stage: at(4, <DftMovie />),
    takeaway: `X[1] = ${nz(K1_RE, 1)} − ${nz(Math.abs(K1_IM), 1)}j gives size ${nz(MAG8[1], 1)}, height ${nz(AMP8[1], 1)}: the DFT recovers the two tones.`,
  },
  {
    title: 'Stacking frames into a spectrogram',
    body: (
      <>
        <p>{`Do the same for every frame and put the results side by side, one column per frame. The result is a spectrogram: time across, frequency up, loudness as colour. Our clip is a 1 kHz tone all the way through, with the 3 kHz tone joining at sample 16, plus a little seeded noise (±0.05). With a Hann window the peak for a tone of height A is A × N ÷ 4, so the 1 kHz tone shows as 1 × 8 ÷ 4 = 2 and the 3 kHz tone as ½ × 8 ÷ 4 = 1.`}</p>
        <p>{`Frame 0 gives the five bin sizes ${SPEC0.map((v) => nz(v, 2)).join(', ')}, and frame 6 gives ${SPEC6.map((v) => nz(v, 2)).join(', ')}: the 3 kHz bin is empty in the first and about 1 in the last, with the noise adding roughly 0.02. Frames 4 to 6 contain both tones. Bin 2 also fills up, because a Hann window spreads each peak over its neighbours; that is leakage, not a sound at 2 kHz.`}</p>
        <p>{`The window length trades one resolution against the other. Doubling to N = 16 puts the bins ${c(500)} Hz apart instead of 1,000, but the clip now yields ${SPEC16.nf} frames instead of ${N_FRAMES}: sharper pitch, blurrier timing. For real speech, a 400-sample window with a hop of 160 gives ${REAL.frames} frames from one second of 16 kHz audio and ${REAL.bins} bins per frame. A model then reads this grid as an image or as a sequence of columns; for those readers see `}<a href={CNN}>convolutional networks</a>{` and `}<a href={SEQ}>sequence models</a>.</p>
      </>
    ),
    stage: at(5, <SpecMovie />),
    takeaway: `${N_FRAMES} frames x 5 bins: a steady 1 kHz band and a 3 kHz band from frame 4; a longer window sharpens pitch and blurs time.`,
  },
  {
    title: 'The mel scale: pitch the way we hear it',
    body: (
      <>
        <p>Hearing is not linear in hertz. The step from 200 to 300 Hz is obvious; the same 100 Hz step near 7,000 Hz is barely noticeable. The <b>mel scale</b> bends frequency so that equal steps sound like equal pitch steps:</p>
        <Tex block>{String.raw`m = 2595\,\log_{10}\!\Big(1 + \frac{f}{700}\Big), \qquad f = 700\,\big(10^{m/2595} - 1\big)`}</Tex>
        <p>{`By hand for f = 1000 Hz: 1 + 1000 ÷ 700 = ${nz(1 + 1000 / 700, 4)}, its log10 is ${nz(Math.log10(1 + 1000 / 700), 4)}, and times 2595 that is ${nz(MEL_EX[2].m, 1)}, so 1000 Hz is almost exactly 1000 mel. At 4000 Hz the value is ${nz(MEL_EX[4].m, 1)} mel. Going back from m = ${nz(EDGE_MEL[1], 1)}: 10^(${nz(EDGE_MEL[1], 1)} ÷ 2595) = ${nz(10 ** (EDGE_MEL[1] / 2595), 4)}, minus 1, times 700 gives ${nz(mel2hz(EDGE_MEL[1]), 1)} Hz.`}</p>
        <p>{`Cut the mel axis from 0 to ${nz(MEL_EX[4].m, 0)} mel into five equal pieces and the edges in hertz are ${E.slice(1, 5).join(', ')}, then 4000: the first piece is ${E[1]} Hz wide and the last ${nz(EDGE_HZ[5] - EDGE_HZ[4], 0)}. The same 500 Hz step spans ${nz(MEL_STEP_LOW, 0)} mel at the bottom of the range and only ${nz(MEL_STEP_HIGH, 0)} mel at the top. With 80 bands up to 8 kHz the first band is ${nz(MEL80.first, 0)} Hz wide and the last ${nz(MEL80.last, 0)} Hz: fine detail where voices carry the most information, coarse where they carry less.`}</p>
      </>
    ),
    stage: at(6, <MelMovie />),
    takeaway: `1000 Hz is about ${nz(MEL_EX[2].m, 0)} mel and 4000 Hz is ${nz(MEL_EX[4].m, 0)} mel; equal mel steps are narrow in hertz at the bottom and wide at the top.`,
  },
  {
    title: 'Mel filterbank, log-mel and the MFCC idea',
    body: (
      <>
        <p>{`A mel filterbank sums the DFT bins into a few mel-spaced bands. Each band is a triangle: weight 0 at its lower edge, 1 at its centre, 0 at its upper edge, applied to the power |X|² of each bin. Take a 16-sample frame of our signal, which gives bins every 500 Hz. The power is |X|² = 8² = ${nz(P16[2], 0)} at 1 kHz and 4² = ${nz(P16[6], 0)} at 3 kHz, and 0 elsewhere. With four filters between 0 and 4 kHz the edges are ${E.join(', ')} Hz.`}</p>
        <p>{`The 1 kHz bin lies between ${E[2]} and ${E[3]} Hz, on the falling side of filter 2 and the rising side of filter 3. Filter 2 gives it weight (${E[3]} − 1000) ÷ (${E[3]} − ${E[2]}) = ${nz(tri(1, 1000), 3)} and filter 3 gives (1000 − ${E[2]}) ÷ (${E[3]} − ${E[2]}) = ${nz(tri(2, 1000), 3)}. The 3 kHz bin only reaches filter 4, with weight (4000 − 3000) ÷ (4000 − ${E[4]}) = ${nz(tri(3, 3000), 3)}. The band energies are ${E_FILT.map((e) => nz(e, 1)).join(', ')}. Then the log, which compresses the range the way hearing does and turns ratios into differences. A band with exactly zero energy would give minus infinity, so a small floor is added first: log10(E + 0.001) = ${LOGMEL.map((v) => nz(v, 2)).join(', ')}.`}</p>
        <p>{`The classical next step is the MFCC: a cosine transform of the log-mel values, which packs the pattern shared by neighbouring bands into a few numbers. For these four toy values c0 is their sum, ${nz(MFCC[0], 2)}, and c1 = Σ L cos(π(j + ½) ÷ 4) = ${nz(MFCC[1], 2)}; real systems keep about 13 coefficients out of 40 or 80 bands. Neural recognisers mostly skip that step and take the log-mel grid directly, and a mel spectrogram of 80 bands is the usual input to the models in `}<a href={TASKS}>speech and audio tasks</a>.</p>
      </>
    ),
    stage: at(7, <FiltMovie />),
    takeaway: `Four triangles turn two spectral peaks into energies ${E_FILT.map((e) => nz(e, 1)).join(', ')}; the log gives ${LOGMEL.map((v) => nz(v, 1)).join(', ')}.`,
  },
  {
    title: 'The acoustic model and the CTC collapse',
    body: (
      <>
        <p>{`A recogniser reads the log-mel frames with a network (a convolutional stack, a recurrent network, or attention, as in `}<a href={CNN}>CNNs</a>{`, `}<a href={SEQ}>sequence models</a>{` and `}<a href={ATT}>transformers</a>{`) and produces, for each frame, a probability for every symbol: the letters, a space, and a special blank ε. The text is much shorter than the frame list, and the data does not say which frame belongs to which letter. CTC sidesteps that with a fixed rule for reading a frame-by-frame path as text: merge neighbouring repeats, then delete the blanks.`}</p>
        <p>{`Take seven frames with made-up probabilities. Picking the likeliest symbol in each gives the path ${PATH.join(' ')}. Merging repeats gives h e l ε l o, and dropping blanks leaves ${OUT}. The blank between the two l's is what lets CTC write a double letter: without it the frames h e l l l o o merge to ${OUT_NOBLANK}. That is why a word like hello needs at least ${MIN_FRAMES} frames, five letters plus one separating blank. The probability of this one path is the product of the seven chosen values: ${nz(P_PATH, 4)}.`}</p>
        <p>{`The sizes in the picture are typical, not fixed: about ${ENC.fps} log-mel frames a second, an encoder that keeps every ${ENC.sub}th one for ${ENC.outFps} a second, and a softmax over a symbol set of about ${ENC.vocab}. Greedy reading as above is the simplest decoder; a beam search with a language model usually does better.`}</p>
      </>
    ),
    stage: at(8, <CtcMovie />),
    takeaway: `Merge repeats, drop blanks: ${PATH.join('')} becomes ${OUT}; the blank between the l's is what keeps both.`,
  },
  {
    title: 'CTC training: counting every path',
    body: (
      <>
        <p>Many different paths collapse to the same text, and training should reward all of them, not one chosen alignment. The CTC loss is the negative log of the total probability of every path that collapses to the transcript.</p>
        <p>{`Shrink the problem to 3 frames, symbols ε, a, b and the transcript ab, with made-up probabilities. Of the ${c(27)} possible paths, five collapse to ab: aab, abb, aεb, εab and abε. Each is a product, for instance aab = 0.6 × 0.4 × 0.6 = ${nz(PATH_P.find((r) => r.s === 'aab')!.p, 3)} and εab = 0.2 × 0.4 × 0.6 = ${nz(PATH_P.find((r) => r.s === 'εab')!.p, 3)}. Adding all five gives P(ab) = ${nz(P_AB, 3)} and the loss is −ln ${nz(P_AB, 3)} = ${nz(LOSS_AB, 3)}.`}</p>
        <p>{`Listing paths stops being possible fast. For the same transcript the counts are ${COUNT_AB.map((r) => r.count).join(', ')} for 2 to 8 frames (found by brute force), out of 3 to the power T. A table does the sum without listing anything: its rows are the transcript with blanks between letters, ε a ε b ε, and each cell adds the cells that can lead to it, times that frame's probability. The last two cells of the final column, ${nz(ALPHA[3][2], 3)} and ${nz(ALPHA[4][2], 3)}, add to ${nz(ALPHA[3][2] + ALPHA[4][2], 3)}, the same total. For 100 frames and a 20-letter transcript that is ${c(BIG10.cells)} cells, while the number of valid paths has ${BIG10.digits} digits. The gradient flows through the same table, which is why training needs no alignment.`}</p>
      </>
    ),
    stage: at(9, <PathMovie />),
    takeaway: `5 of 27 paths give ab; their probabilities sum to ${nz(P_AB, 3)} (loss ${nz(LOSS_AB, 3)}); a table gets the same sum in T × (2L + 1) cells.`,
  },
  {
    title: 'Word error rate: edit distance by hand',
    body: (
      <>
        <p>{`A recogniser is scored by the word error rate: the fewest word substitutions, deletions and insertions that turn what it heard into the reference, divided by the number of reference words. The reference is "${REF.join(' ')}" (${REF.length} words) and the system heard "the cat sit on mat".`}</p>
        <p>{`Fill a table where cell D[i][j] is the fewest edits to turn the first i reference words into the first j words heard. The first row and column count 0, 1, 2 … since they only add or delete. Every other cell takes the smaller of: the cell above plus 1, the cell to the left plus 1, and the diagonal cell plus 0 if the two words match and 1 if not. For "sat" against "sit" the diagonal is D[2][2] = ${EDIT[2][2]} and the words differ, so D[3][3] = ${EDIT[3][3]}. The bottom-right cell is D[6][5] = ${EDIT[6][5]}. Walking back through the table shows what the two edits were: sat heard as sit (a substitution) and the second "the" never heard (a deletion). So WER = (${COUNTS.sub} + ${COUNTS.del} + ${COUNTS.ins}) ÷ ${REF.length} = ${nz(WER, 3)}.`}</p>
        <p>{`Because insertions are counted, WER is not a percentage of right words: the reference "go" against "oh no go now" has three insertions, so WER = 3 ÷ 1 = ${nz(WER2, 1)}. Text is normalised first (lower case, no punctuation). Run on letters instead, the first example scores ${nz(CER, 3)} (${Math.round(CER * 22)} edits in 22 letters), a fairer view for long or rare words.`}</p>
      </>
    ),
    stage: at(10, <WerMovie />),
    takeaway: `One substitution and one deletion in six words is WER ${nz(WER, 3)}; insertions can push WER past 1.`,
  },
  {
    title: 'Text to speech, briefly',
    body: (
      <>
        <p>{`Synthesis runs the chain the other way. A model reads text, decides how long each sound lasts and predicts a mel spectrogram; a second model, the vocoder, turns the mel spectrogram into a waveform. For the word "${TTS.text}" suppose the model gives the letters ${TTS.dur.join(', ')} mel frames (made-up numbers). That is ${TTS_FRAMES} frames of ${TTS.mels} numbers, ${c(TTS_MEL_NUMS)} in all. If each frame stands for ${TTS.hop} samples, the waveform has ${TTS_FRAMES} × ${TTS.hop} = ${c(TTS_SAMPLES)} samples, which at 16 kHz is ${nz(TTS_SECONDS, 2)} s.`}</p>
        <p>{`The vocoder has real work to do. An STFT frame has ${REAL.bins} complex numbers; the mel frame keeps ${TTS.mels} magnitudes and no phase, about ${nz((TTS.mels / REAL.bins) * 100, 0)}% of the magnitudes and none of the phase. The vocoder must supply the missing detail and a plausible phase, producing ${nz(TTS_SAMPLES / TTS_MEL_NUMS, 0)} samples per mel number here. That is why the mel spectrogram from step 8 works as the meeting point of recognition and synthesis. More on the task side, with speaker verification and diarisation, is in `}<a href={TASKS}>speech and audio tasks</a>{`, and the learning order is on the `}<a href={ROAD}>roadmap</a>.</p>
      </>
    ),
    stage: at(11, <TtsMovie />),
    takeaway: `${TTS_FRAMES} mel frames x ${TTS.hop} samples = ${c(TTS_SAMPLES)} samples (${nz(TTS_SECONDS, 2)} s); durations here are made up.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why does a 7 kHz tone appear at 1 kHz when sampled at 8 kHz?</dt><dd>{`Nyquist is ${c(NYQ)} Hz. Above it, a tone is recorded at |f − fs|, and here the eight samples of the 7 kHz tone are exactly the 1 kHz samples with the sign flipped. The fix is a filter before the sampler or a higher rate.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does quantising cost, and how much does a bit buy?</dt><dd>{`A rounding error of at most half a step. Each extra bit halves the step: about ${nz(PER_BIT, 0)} dB more signal-to-noise per bit (${nz(SQNR[0].measured, 1)} dB at 3 bits to ${nz(SQNR[3].measured, 1)} dB at 6 on our tones).`}</dd></dl>
        <dl className="lsn-qa"><dt>Why a window before the DFT?</dt><dd>{`A hard cut makes a fake edge that leaks into far bins. For a tone that does not fit the frame, a Hann window cut the far bin from ${nz(LEAK_FAR.rect * 100, 0)}% to ${nz(LEAK_FAR.hann * 100, 0)}% of the peak, at the price of a wider peak.`}</dd></dl>
        <dl className="lsn-qa"><dt>What do the window length and hop control?</dt><dd>{`Length sets frequency detail against timing: N = 8 gave 1,000 Hz bins and ${N_FRAMES} frames, N = 16 gave 500 Hz bins and ${SPEC16.nf}. The hop sets the frame rate; speech uses 25 ms and 10 ms, ${REAL.frames} frames a second.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is a mel spectrogram, and why take the log?</dt><dd>{`Bins grouped into bands that are even in mel, so narrow at low pitch (${nz(MEL80.first, 0)} Hz) and wide at high (${nz(MEL80.last, 0)} Hz for 80 bands), then the log of each band energy to match loudness perception. A floor avoids log of zero.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does CTC turn frames into text, and why a blank?</dt><dd>{`Merge repeats, then drop blanks. Without a blank between them, two l's merge into one: ${OUT_NOBLANK} instead of ${OUT}. The loss sums the probability of all paths that collapse to the transcript, computed with a table instead of a list.`}</dd></dl>
        <dl className="lsn-qa"><dt>How is a recogniser scored?</dt><dd>{`Word error rate, (substitutions + deletions + insertions) ÷ reference words, found by edit distance. 2 edits in 6 words is ${nz(WER, 3)}; it can exceed 1 when the system adds words.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does a vocoder do?</dt><dd>{`It turns a mel spectrogram, which has magnitudes only, back into samples, inventing the detail and phase that were dropped: ${c(TTS_SAMPLES)} samples from ${c(TTS_MEL_NUMS)} mel numbers in the example.`}</dd></dl>
      </>
    ),
    stage: at(12, <SummaryMovie />),
    takeaway: 'Sample, fold, quantise, frame, transform, mel, log, model, collapse, score: one signal followed all the way.',
  },
];

void OPS_FFT;

export default function LcAudioFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
