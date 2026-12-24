import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import { AsrMovie, BeamMovie, CosMovie, FuseMovie } from '../three/learn/SptMoviesA';
import { ClsMovie, DiarMovie, EerMovie, KwsMovie, VadMovie } from '../three/learn/SptMoviesB';
import { EnhMovie, LatMovie, MosMovie, SumMovie } from '../three/learn/SptMoviesC';
import { ASR, BEAM, BIG_PATHS, CLS, COSV, DER, DIAR, EER, ENH, FUSE, GREEDY, KWS, LAT, MOS, ROUND, TEXTS, VAD, nz } from '../three/learn/sptStoryData';

const FLOW = ['ASR designs', 'Beam search', 'LM fusion', 'Cosine', 'EER', 'VAD', 'Keywords', 'Diarisation', 'Classes', 'Enhancement', 'MOS', 'Latency', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="speech and audio tasks flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const c = (v: number) => v.toLocaleString('en-US');
const TASKS = '/docs/speech-audio/speech-audio-tasks', LESSON = '/lessons/lc-audio-fundamentals', ROAD = '/docs/speech-audio/roadmap';
const T = TEXTS[0];
const F = FUSE.rows;
const E = EER.best;
const spk = COSV;

const STEPS: LessonStep[] = [
  {
    title: 'Three ways to turn frames into text',
    body: (
      <>
        <p>Every task on the <a href={TASKS}>speech and audio tasks</a> page starts from the frames built in <a href={LESSON}>the audio fundamentals lesson</a>: about {ASR.fps} a second, each a vector of mel numbers. That lesson showed how CTC collapses a path and how word error rate scores a transcript, so here we only ask a different question: how many steps does each way of recognising speech take on one clip?</p>
        <p>{`Take ${ASR.secs} seconds of someone saying "${ASR.text}". At ${ASR.fps} frames a second that is ${ASR.frames} frames, and a typical encoder keeps every ${ASR.sub}th, leaving ${ASR.T} steps. The text has ${ASR.U} symbols counting spaces. CTC emits one symbol for each of its ${ASR.T} steps, so ${ASR.T} − ${ASR.U} = ${ASR.blankOrRepeat} of them must be blanks or repeats. An encoder-decoder writes the text one symbol at a time, ${ASR.U} symbols plus a stop, ${ASR.decSteps} steps, and each step looks back over all ${ASR.T} frames: ${ASR.decSteps} × ${ASR.T} = ${c(ASR.attW)} attention weights. A transducer walks a grid of ${ASR.T} frames by ${ASR.U + 1} text positions (${c(ASR.lattice)} cells), and any path through it takes ${ASR.T} + ${ASR.U} = ${ASR.pathLen} steps, a frame step or a text step each time.`}</p>
        <p>{`The practical difference is when text can appear. CTC and a transducer read frames as they arrive, so they can caption live speech. An encoder-decoder such as Whisper takes a ${30} s window, ${c(ASR.win)} frames, and writes after it has the lot. The ratio of 4 to 1 is a typical choice, not a law.`}</p>
      </>
    ),
    stage: at(0, <AsrMovie />),
    takeaway: `One clip, ${ASR.frames} frames, ${ASR.T} steps: CTC makes ${ASR.T} outputs, an encoder-decoder ${ASR.decSteps}, a transducer a ${ASR.pathLen}-step path.`,
  },
  {
    title: 'Greedy against beam search',
    body: (
      <>
        <p>A recogniser's output is a table: for each frame, a probability for every symbol. The cheapest way to read it is greedy: take the likeliest symbol in each frame, then collapse. It is fast, and it can be wrong, because the best single path is not the best text. Many paths collapse to the same text, and their probabilities add up.</p>
        <p>{`Use a table of 2 frames and symbols ε, a, b, with 0.4, 0.35 and 0.25 in both frames (made up). Greedy picks ε and ε: 0.4 × 0.4 = ${nz(GREEDY.p, 2)}, and the text is empty. Now add up the paths for the text "a": aε is ${nz(0.35 * 0.4, 2)}, εa is ${nz(0.4 * 0.35, 2)} and aa, which collapses to a single a, is ${nz(0.35 * 0.35, 4)}. Together ${nz(T.p, 4)}, far more than the ${nz(GREEDY.p, 2)} greedy believed in. The nine paths make five texts and their totals add to 1.`}</p>
        <p>{`A beam search finds the better answer without listing every path. After frame 1 it keeps the 2 likeliest prefixes, ε at ${nz(BEAM.hist[0][0].p, 2)} and a at ${nz(BEAM.hist[0][1].p, 2)}, extends each, and adds together the extensions that give the same text. It ends on "${BEAM.best.text}" at ${nz(BEAM.best.p, 4)}. Listing is hopeless at scale: 3 symbols over ${BIG_PATHS.T} frames already make a number of paths with ${BIG_PATHS.digits} digits. Width 1 is greedy; each extra unit of width costs another set of prefixes to extend.`}</p>
      </>
    ),
    stage: at(1, <BeamMovie />),
    takeaway: `Greedy took a path worth ${nz(GREEDY.p, 2)}; the text "a" is worth ${nz(T.p, 4)} once its paths are added, and a beam of 2 finds it.`,
  },
  {
    title: 'Adding a language model to the score',
    body: (
      <>
        <p>An acoustic model hears sounds, not sentences. Two texts can sound almost the same, and the acoustic score alone may prefer the odd one. A language model knows which word sequences people actually say. <b>Fusion</b> adds the two log scores, with a weight λ on the language model and a small bonus per word so that short texts do not win by default.</p>
        <p>{`Two candidates, with made-up natural-log scores. A, "${FUSE.hyps[0].text}": acoustic ${nz(FUSE.hyps[0].ac, 1)}, language model ${nz(FUSE.hyps[0].lm, 1)}, 4 words. B, "${FUSE.hyps[1].text}": acoustic ${nz(FUSE.hyps[1].ac, 1)}, language model ${nz(FUSE.hyps[1].lm, 1)}, 2 words. On sound alone A wins, ${nz(FUSE.noLm[0], 1)} against ${nz(FUSE.noLm[1], 1)}. With λ = ${FUSE.lam} and a bonus of ${FUSE.beta} per word, A scores ${nz(FUSE.hyps[0].ac, 1)} + (${nz(F[0].lmPart, 1)}) + ${nz(F[0].wordPart, 1)} = ${nz(F[0].total, 2)} and B scores ${nz(FUSE.hyps[1].ac, 1)} + (${nz(F[1].lmPart, 2)}) + ${nz(F[1].wordPart, 1)} = ${nz(F[1].total, 2)}. B wins by ${nz(F[1].total - F[0].total, 2)}.`}</p>
        <p>{`Sweep λ from 0 to 1 and the scores are straight lines in λ. They cross at λ = ${nz(FUSE.flip, 3)}: below it the ears win, above it the language model does. There is no right λ in advance; it and the word bonus are tuned on held-out speech. This also explains why the page says CTC models gain from an outside language model at decoding time.`}</p>
      </>
    ),
    stage: at(2, <FuseMovie />),
    takeaway: `Fusion = acoustic + λ × LM + bonus per word: B beats A by ${nz(F[1].total - F[0].total, 2)} though A sounded closer; the two tie at λ = ${nz(FUSE.flip, 3)}.`,
  },
  {
    title: 'Speaker embeddings and cosine',
    body: (
      <>
        <p>Speaker recognition turns a clip into an <b>embedding</b>, a list of numbers where the same voice lands in the same direction. Real embeddings have a few hundred numbers; we use two so we can draw them. The enrolled voice is e = (4, 3), and two test clips are g = (3, 4) and x = (−1, 5).</p>
        <p>{`Cosine similarity is the dot product divided by the two lengths. For g: e·g = 4×3 + 3×4 = ${spk.g.dot}, |e| = ${nz(spk.g.na, 0)}, |g| = ${nz(spk.g.nb, 0)}, so cosine = ${spk.g.dot} ÷ 25 = ${nz(spk.g.cos, 2)}. For x: e·x = ${spk.i.dot}, |x| = ${nz(spk.i.nb, 2)}, cosine = ${spk.i.dot} ÷ ${nz(spk.i.na * spk.i.nb, 2)} = ${nz(spk.i.cos, 2)}. With a threshold of ${spk.thr} (made up), g is accepted and x is rejected. Doubling g to (6, 8) leaves its cosine at ${nz(spk.scaled, 2)}: only direction counts, not loudness or length.`}</p>
        <p>{`That is verification, one cosine against one claim. Identification asks which enrolled speaker it is: compute the cosine against each and take the largest. With speakers e, (−1, 5) and (2, −4), the clip g scores ${spk.ident.map((v) => nz(v, 2)).join(', ')}, so it is speaker 1. Note that identification always names someone from the list, even for a stranger, which is why open-world systems also apply a threshold.`}</p>
      </>
    ),
    stage: at(3, <CosMovie />),
    takeaway: `Cosine of ${nz(spk.g.cos, 2)} is accepted and ${nz(spk.i.cos, 2)} rejected at a threshold of ${spk.thr}; verification is one cosine, identification the largest of several.`,
  },
  {
    title: 'The equal error rate, by hand',
    body: (
      <>
        <p>Any threshold makes two kinds of mistake: it lets an impostor in (a false accept) or turns the real speaker away (a false reject). The <b>equal error rate</b> is the error at the threshold where those two rates are the same, and it is the usual single number for comparing systems.</p>
        <p>{`Here are ten trials, all made up. Real speaker scores: $0.91, 0.84, 0.77, 0.62, 0.48. Impostor scores: 0.55, 0.41, 0.33, 0.27, 0.12. At threshold 0.5, the impostors at or above it are just 0.55, one of five, so the false accept rate is 0.2. The genuine scores below it are just 0.48, one of five, so the false reject rate is 0.2. The two are equal, so the EER is ${nz(E.far, 1)}, which is ${nz(E.far * 100, 0)}%.`}</p>
        <p>{`Move the threshold and one error buys the other: at 0.3, ${EER.table[1].fa} of 5 impostors get in and no real speaker is refused; at 0.7, nobody wrong gets in but ${EER.table[5].fr} of 5 real speakers are. Which point to run at depends on the cost of each mistake, not on the EER. And ten trials is far too few: real evaluations use thousands, which is why the page simulates 1,000 of each.`}</p>
      </>
    ),
    stage: at(4, <EerMovie />),
    takeaway: `At threshold 0.5 both error rates are 1 in 5, so the EER of this list is ${nz(E.far * 100, 0)}%.`,
  },
  {
    title: 'Voice activity detection',
    body: (
      <>
        <p>Before spending a recogniser on a recording, ask whether anyone is speaking. The simplest voice activity detector measures the energy of each frame, the mean of the squared samples, and compares it with a threshold set just above the background noise.</p>
        <p>{`Take 8 frames of 4 samples (made up). Frame 0 has samples ${VAD.frames[0].map((v) => nz(v, 2)).join(', ')}, so its energy is (${VAD.frames[0].map((v) => nz(v * v, 4)).join(' + ')}) ÷ 4 = ${nz(VAD.energy[0], 5)}. Frame 3 is loud, ${nz(VAD.energy[3], 3)}. Frames 0 and 1 are before anyone speaks, so their mean ${nz(VAD.floor, 5)} is the noise floor, and a threshold of ${VAD.mult} times that, ${nz(VAD.thr, 4)}, is a typical rule. Frames 2, 3 and 5 cross it. Frame 4 sits at ${nz(VAD.energy[4], 5)}, a short dip inside the speech, and counts as silence.`}</p>
        <p>{`Cutting speech into pieces at every dip is a nuisance, so detectors add a hangover: stay on for ${VAD.hang} frame after the last loud one. That bridges frame 4 and adds frame 6, giving frames ${VAD.smooth.map((v, i) => (v ? i : -1)).filter((i) => i >= 0).join(', ')}. VAD also protects the recogniser: the page notes that Whisper writes text during silence or music because its decoder has a language prior and nothing to listen to. Steady loud noise defeats a plain energy rule, so production systems use small trained models for the same job.`}</p>
      </>
    ),
    stage: at(5, <VadMovie />),
    takeaway: `Energy above ${VAD.mult} × the noise floor marks speech; a hangover of 1 frame bridges the dip at frame 4.`,
  },
  {
    title: 'Keyword spotting: smoothing a posterior',
    body: (
      <>
        <p>A device that waits for one phrase does not need full recognition. A small model gives, for each 10 ms frame, the probability that the keyword is being said, and a rule turns that stream into a yes or no. Doing this {KWS.perSec} times a second costs little, which is why it fits on tiny processors.</p>
        <p>{`Take 10 frames of probability (made up): ${KWS.real.join(', ')}. Single frames are noisy, so average the last ${KWS.W}. At frame 4 that is (${KWS.real[2]} + ${KWS.real[3]} + ${KWS.real[4]}) ÷ 3 = ${nz(KWS.sr[4], 3)}; at frame 5, ${nz(KWS.sr[5], 2)}; at frame 6, ${nz(KWS.sr[6], 3)}. Firing when the average passes ${KWS.thr} happens first at frame ${KWS.fire}. Now a click: one frame at ${KWS.spike[2]} and quiet around it. Its best 3-frame average is ${nz(KWS.maxSpike, 2)}, so nothing fires.`}</p>
        <p>{`The threshold is the knob. At 0.5 and 0.7 the word fires at frame ${KWS.fire}; at 0.9 the best average, ${nz(KWS.maxReal, 3)}, never reaches it and the word is missed. Lower thresholds fire sooner and make more false alarms; higher ones are quieter and miss real wake-ups.`}</p>
      </>
    ),
    stage: at(6, <KwsMovie />),
    takeaway: `A 3-frame average passes 0.7 at frame ${KWS.fire} for the word and peaks at ${nz(KWS.maxSpike, 2)} for a click; at 0.9 the word is missed.`,
  },
  {
    title: 'Diarisation: grouping speaker turns',
    body: (
      <>
        <p>Diarisation answers who spoke when, without knowing who they are or how many. After voice activity detection, each turn gets an embedding, and turns whose embeddings are close are grouped. The simplest grouping starts with every turn alone and repeatedly merges the closest pair of groups.</p>
        <p>{`Six turns with 2-number embeddings (made up): (1.0, 0.2), (0.9, 0.3), (−0.8, 1.0), (1.1, 0.1), (−0.9, 0.9), (−0.7, 1.1). Turns 0 and 1 are 0.141 apart, and 2 and 4 are as close. The merges go: {0}+{1}, {2}+{4}, then {3} joins {0,1} and {5} joins {2,4}, each at about ${nz(DIAR.merges[2].d, 2)}. Next the two groups would merge at an average distance of ${nz(DIAR.next, 2)}. We stop at 1.0, a knob, and the answer is ${DIAR.clusters.map((g) => `{${g.join(', ')}}`).join(' and ')}: two speakers.`}</p>
        <p>{`The stopping distance sets the count: stop at 0.1 and all 6 turns stay separate; at 0.3 or 1.0 you get 2; at 3.0 everyone becomes one. Overlapping speech breaks the picture, since a turn would need to be in two groups. To score a result, diarisation error rate adds missed speech, false alarms and speaker confusion over the speech time: (${DER.miss} + ${DER.fa} + ${DER.conf}) ÷ ${DER.ref} s = ${nz(DER.der, 2)} for these made-up counts.`}</p>
      </>
    ),
    stage: at(7, <DiarMovie />),
    takeaway: `Merging the closest turns until the gap passes 1.0 finds 2 speakers; the next merge would be at ${nz(DIAR.next, 2)}.`,
  },
  {
    title: 'Audio classification: softmax or sigmoid',
    body: (
      <>
        <p>Classifying a clip as a dog bark, breaking glass or speech starts the same way as image classification: treat the log-mel spectrogram as an image. The part worth working out by hand is how scores become probabilities, because the choice depends on whether a clip can have one label or several.</p>
        <p>{`Three labels, with made-up scores ${CLS.logits.map((v) => nz(v, 1)).join(', ')}. Softmax raises e to each score: ${CLS.ex.map((v) => nz(v, 2)).join(', ')}, which add to ${nz(CLS.z, 2)}. Dividing gives ${CLS.soft.map((v) => nz(v, 3)).join(', ')}: they sum to 1, so the labels compete and one wins. A sigmoid, 1 ÷ (1 + e^−x), judges each label on its own: ${CLS.sig.map((v) => nz(v, 3)).join(', ')}. Above 0.5, both dog bark and speech are present. Real recordings often hold several sounds, which is why a dataset such as AudioSet, with 527 classes, is labelled in the sigmoid style.`}</p>
        <p>{`For the model itself, a ${CLS.secs} s clip is ${c(CLS.secs * CLS.fps)} frames of ${CLS.mels} mel bands. Cut into ${CLS.P} × ${CLS.P} patches without overlap, that is ${CLS.tf} × ${CLS.fq} = ${CLS.patches} patches, each becoming one token for a transformer (real models overlap the patches, giving more). A CNN reads the same spectrogram as an image instead.`}</p>
      </>
    ),
    stage: at(8, <ClsMovie />),
    takeaway: `Softmax makes the labels compete (0.653 for dog bark); sigmoid lets dog bark (${nz(CLS.sig[0], 2)}) and speech (${nz(CLS.sig[2], 2)}) both be present.`,
  },
  {
    title: 'Speech enhancement: subtracting noise from a frame',
    body: (
      <>
        <p>Enhancement removes noise from speech. The oldest idea is also the easiest to do by hand: measure the noise during a pause, then subtract it from every frame's spectrum.</p>
        <p>{`One frame with 5 bins (made up): noisy magnitudes ${ENH.noisy.map((v) => nz(v, 1)).join(', ')}, and a noise estimate from a pause of ${ENH.noise.map((v) => nz(v, 1)).join(', ')}. Subtract bin by bin: ${ENH.raw.map((v) => nz(v, 1)).join(', ')}. Bin 3 is below zero, which cannot be a magnitude, so we floor it at ${ENH.floorFrac} of the noisy value, ${nz(ENH.floorFrac * ENH.noisy[3], 2)}. The cleaned frame is ${ENH.clean.map((v) => nz(v, 2)).join(', ')}, and its energy has gone from ${nz(ENH.eNoisy, 2)} to ${nz(ENH.eClean, 2)}.`}</p>
        <p>{`The same result is a mask: divide cleaned by noisy to get a gain per bin, ${ENH.mask.map((v) => nz(v, 2)).join(', ')}, and multiply the noisy frame by it. A neural enhancer predicts that mask, trained on clean speech with noise added, and the page's note on latency applies: a call can wait only tens of milliseconds, so the network cannot look far ahead.`}</p>
      </>
    ),
    stage: at(9, <EnhMovie />),
    takeaway: `Subtracting the noise estimate and flooring cut this frame's energy from ${nz(ENH.eNoisy, 2)} to ${nz(ENH.eClean, 2)}; the same result is a gain per bin.`,
  },
  {
    title: 'Judging synthetic speech: mean opinion score',
    body: (
      <>
        <p>{'The text-to-speech sizes were worked out in '}<a href={LESSON}>the audio fundamentals lesson</a>. How good the result sounds is measured by people. In a <b>mean opinion score</b> test, listeners rate naturalness from 1 to 5 and the ratings are averaged.</p>
        <p>{`Ten listeners rate system A: ${MOS.a.join(', ')}. The mean is ${MOS.a.reduce((a, b) => a + b, 0)} ÷ ${MOS.A.n} = ${nz(MOS.A.m, 1)}, the spread is ${nz(MOS.A.sd, 3)}, and a rough 95% range is the mean ± 1.96 × ${nz(MOS.A.sd, 3)} ÷ √${MOS.A.n} = ± ${nz(MOS.A.ci, 2)}, from ${nz(MOS.A.lo, 2)} to ${nz(MOS.A.hi, 2)}. System B, rated ${MOS.b.join(', ')}, has mean ${nz(MOS.B.m, 1)} and range ${nz(MOS.B.lo, 2)} to ${nz(MOS.B.hi, 2)}. The ranges do not touch, so on these ratings A is clearly better. A normal-curve range is rough for ten ratings, and every rating here is made up.`}</p>
        <p>{`A listener score says nothing about whether the words can be understood. For that, speak a sentence, recognise it, and compute word error rate as in the earlier lesson: "${ROUND.text}" heard as "${ROUND.heard}" is ${ROUND.edits} edit in ${ROUND.n} words, WER ${nz(ROUND.wer, 2)}. Naturalness and clarity are separate scores; a voice can be perfectly clear and still sound like a robot.`}</p>
      </>
    ),
    stage: at(10, <MosMovie />),
    takeaway: `MOS ${nz(MOS.A.m, 1)} (${nz(MOS.A.lo, 2)} to ${nz(MOS.A.hi, 2)}) against ${nz(MOS.B.m, 1)} (${nz(MOS.B.lo, 2)} to ${nz(MOS.B.hi, 2)}): separate ranges, so A is better; WER separately measures clarity.`,
  },
  {
    title: 'The streaming latency budget',
    body: (
      <>
        <p>For live captions or a voice call, how fast matters as much as how accurate. The page asks for under 300 ms. The delay is a sum of parts, and the biggest is usually waiting for audio to arrive.</p>
        <p>{`A streaming model reads ${LAT.chunkFrames} frames at a time, ${LAT.chunkFrames} × ${LAT.frameMs} ms = ${LAT.chunkFrames * LAT.frameMs} ms of waiting. Add 40 ms of encoder look-ahead, 30 ms of compute, 10 ms to emit and decode, and 50 ms of network (all made up): ${LAT.parts.map((p) => p[1]).join(' + ')} = ${LAT.total} ms. That is inside a ${LAT.budget} ms budget, with ${LAT.budget - LAT.total} ms to spare. The chunk is ${nz((LAT.chunkFrames * LAT.frameMs / LAT.total) * 100, 0)}% of it, so smaller chunks cut the most delay, at the price of less context for each guess.`}</p>
        <p>{`Compare designs. An encoder-decoder with a ${LAT.window / 1000} s window waits ${c(LAT.window)} ms before any text. A voice assistant built as a cascade adds ASR, a language model and synthesis: ${LAT.cascade.map((p) => p[1]).join(' + ')} = ${LAT.cascadeTotal} ms in this made-up example, where a speech-native model that starts answering sooner might take ${LAT.nativeMs}. Latency is a design constraint that shapes which model you pick, not something tuned afterwards. More on the surrounding topics is on the `}<a href={ROAD}>roadmap</a>.</p>
      </>
    ),
    stage: at(11, <LatMovie />),
    takeaway: `${LAT.parts.map((p) => p[1]).join(' + ')} = ${LAT.total} ms fits a ${LAT.budget} ms budget; the 160 ms chunk is the largest piece.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why can the best path give the wrong text in CTC?</dt><dd>{`Many paths collapse to one text and their probabilities add. In our table the best path was ε ε at ${nz(GREEDY.p, 2)} (an empty text), while "a" had three paths totalling ${nz(T.p, 4)}. A beam search merges paths with the same text.`}</dd></dl>
        <dl className="lsn-qa"><dt>What does a language model add at decoding time?</dt><dd>{`A second score for how plausible the word sequence is. The fused score is acoustic + λ × LM + a bonus per word, and with λ = ${FUSE.lam} the fluent text won by ${nz(F[1].total - F[0].total, 2)} even though it sounded slightly worse.`}</dd></dl>
        <dl className="lsn-qa"><dt>Verification against identification?</dt><dd>{`Verification checks one claim with one cosine against a threshold (${nz(spk.g.cos, 2)} accepted, ${nz(spk.i.cos, 2)} rejected at ${spk.thr}). Identification takes the largest cosine over enrolled speakers and always names someone.`}</dd></dl>
        <dl className="lsn-qa"><dt>What is the EER and why not run at it?</dt><dd>{`The error where false accepts equal false rejects (${nz(E.far * 100, 0)}% on our ten trials). A real system picks its threshold from the cost of each mistake: a bank wants almost no false accepts and accepts more rejections.`}</dd></dl>
        <dl className="lsn-qa"><dt>Why smooth a keyword detector's output?</dt><dd>{`A 3-frame average turns a one-frame click (best average ${nz(KWS.maxSpike, 2)}) into silence while a real word still passes 0.7. The threshold trades speed and false alarms against misses.`}</dd></dl>
        <dl className="lsn-qa"><dt>How does diarisation know how many speakers there are?</dt><dd>{`It does not; the stopping distance decides. Our 6 turns gave ${DIAR.clusters.length} speakers at 1.0 and 1 at 3.0. Error is scored by DER: missed speech, false alarms and confusion over total speech time.`}</dd></dl>
        <dl className="lsn-qa"><dt>When softmax, when sigmoid?</dt><dd>Softmax when exactly one label is right, because the probabilities compete and sum to 1. Sigmoid when several can be true at once, such as a dog and speech in one clip.</dd></dl>
        <dl className="lsn-qa"><dt>What does a latency budget look like?</dt><dd>{`A sum of parts: ${LAT.parts.map((p) => p[1]).join(' + ')} = ${LAT.total} ms against ${LAT.budget}. The chunk wait dominates, so streaming models use short chunks and CTC or transducer heads.`}</dd></dl>
      </>
    ),
    stage: at(12, <SumMovie />),
    takeaway: 'Count the steps, add the scores, compare with a threshold, and measure the cost of each mistake: that is most of speech tasks.',
  },
];

void BIG_PATHS;
export default function LcSpeechAudioTasks({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
