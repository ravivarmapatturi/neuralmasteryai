import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { EncDecMovie, TokenizeMovie, HeadMovie, ScopeMovie } from '../three/learn/BertcMoviesA';
import { RateMovie, BertRunMovie, ImbalanceMovie, MultiLabelMovie } from '../three/learn/BertcMoviesB';
import { F1Movie, CalibrationMovie, LengthMovie, SheetMovie } from '../three/learn/BertcMoviesC';
import {
  CAL, CURVES, IMB, LRS, RUN_EPOCHS, SEEDS, SIZES, WARM,
  S1_EXTRA, S1_N, S1_PAIRS, S2_MASKED, S2_N, S2_NOMASK, S2_PAD, S2_REAL, S2_SLOTS, S2_WASTE, S3, S3_DH, S3_HEAD, S3_LOSS, S3_LOSSN, S3_P, S3_PN,
  S4_LAYER, S4_SCOPES, S4_TOTAL, S5, S5_AREA_REL, S5_STEPS, S5_WARM, lrAt,
  S7, S7_EX, S7_N, S7_THR, S7_W, S8_BCEM, S8_CE, S8_SG, S8_SM, S9_MACRO, S9_MACRO_MAJ, S9_MICRO, S9_MICRO_MAJ, S9_PRF, S9_WEIGHTED,
  S10, S10_BEST, S10_GAP, S10_MEAN, S10_NLL, S10_T, S11_EX, S11_KEEP, S11_LEN, S11_LOSTSHARE, S11_MAX, S11_PAIRS, S11_TOTAL128, S11_TOTAL512,
  ci, f2, f3, nt, pc, GB,
} from '../three/learn/bertcStoryData';

const FLOW = ['Encoder or decoder', 'Word pieces', '[CLS] and the head', 'What to train', 'Learning rate', 'The run', 'Imbalance', 'Multi-label', 'F1', 'Calibration', 'Length', 'Check'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="BERT classifier fine-tuning flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const L = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/docs/${to}`}>{children}</a>;
const LL = ({ to, children }: { to: string; children: ReactNode }) => <a href={`/lessons/${to}`}>{children}</a>;
const d = (p: number) => nt(p).replace(/^0\./, '.');
const r3 = (v: number) => f3(v).replace(/^0/, '');
const g = (n: number) => SIZES.find((q) => q.n === n)!;
const e5 = (v: number) => `${f2(v * 1e5, 2)}e-5`;

const STEPS: LessonStep[] = [
  {
    title: 'Why an encoder for labels?',
    body: (
      <>
        <p className="lsn-definition">A <b>BERT-style classifier</b> is a pretrained <b>encoder</b> (a transformer whose every token reads every other token, before and after it) with a small <b>head</b> on top that turns one summary vector into class chances. Fine-tuning trains it on your labelled examples.</p>
        <p><b>In plain words:</b> the encoder has already learned to read; you add a small form to fill in and coach the reader on your own tickets.</p>
        <p>{`Take the sentence "the plot was not good" with the two special tokens, ${S1_N} tokens in all. In an encoder each token reads all ${S1_N}, so there are ${S1_N} × ${S1_N} = ${S1_PAIRS.enc} reading pairs. In a decoder (which may only read the past) token number i reads i tokens, so 1 + 2 + … + ${S1_N} = ${S1_PAIRS.dec} pairs. The ${S1_EXTRA} pairs that differ are all look-ahead, and one of them matters here: "not" can read "good" in an encoder, never in a decoder.`}</p>
        <p>{`The second scene draws the two masks. The third gives the general cost: an encoder reads about twice the pairs of a decoder as texts grow, but it needs a single pass and no tokens are written, which is why a 110M to 150M encoder is the cheap tool for a fixed list of labels (the page gives those sizes). How attention itself works is in `}<LL to="lc-attention-transformers">attention and transformers</LL>{`; the full chapter is `}<L to="training-fine-tuning/fine-tuning-bert-classifiers">Fine-tuning BERT for Classification</L>.</p>
      </>
    ),
    stage: at(0, <EncDecMovie />),
    takeaway: `Encoder ${S1_PAIRS.enc} pairs, decoder ${S1_PAIRS.dec}; the ${S1_EXTRA} look-ahead pairs are what let "not" see "good".`,
  },
  {
    title: 'Word pieces, [CLS], [SEP], padding and the mask',
    body: (
      <>
        <p>{`Words are cut into pieces that exist in a fixed vocabulary. The rule is longest match first: try the whole rest of the word, shorten it until it is in the vocabulary, then continue with the remainder, marking continuations with ##. With an assumed small vocabulary, "unbelievable" is not there, "un" is (after 10 tries), then "##believ" (5 tries) and "##able" (1 try): three pieces. The sentence "my refund never arrived , unbelievable" is 6 words and ${S2_N - 2} pieces.`}</p>
        <p>{`The encoder is given [CLS] first and [SEP] last, so ${S2_N} tokens. With a maximum length of 12 (assumed) there are ${S2_PAD} [PAD] slots, id 0, and the attention mask is ten 1s and two 0s. The ids 101, 102 and 0 are those of bert-base-uncased; the others are made up. The last-layer vector at [CLS] becomes the sentence vector the head reads.`}</p>
        <p>{`Padding is not free. Four tickets of lengths 10, 7, 12 and 5 padded to 12 need ${S2_SLOTS} slots for ${S2_REAL} real tokens: ${S2_WASTE} slots (${pc(S2_WASTE / S2_SLOTS, 1)}) are padding. And the mask is not decoration. Suppose one word scores 2.0, 1.0 and 0.5 on three real tokens and 1.5 on a padding slot (assumed). Without the mask the padding takes ${d(S2_NOMASK[3])} of the attention; with the mask its score is −∞ and the three real tokens get ${S2_MASKED.map(d).join(', ')}, summing to 1. The same trade between padding and packing is worked in `}<LL to="lc-supervised-fine-tuning">supervised fine-tuning</LL>{`.`}</p>
      </>
    ),
    stage: at(1, <TokenizeMovie />),
    takeaway: `${S2_N} tokens + ${S2_PAD} pads; mask ten 1s and two 0s; unmasked padding would take ${pc(S2_NOMASK[3], 1)} of the attention.`,
  },
  {
    title: 'The [CLS] vector, the head, softmax and cross-entropy',
    body: (
      <>
        <p className="lsn-definition">The <b>classification head</b> is one linear layer: it multiplies the [CLS] vector by a matrix W, adds a bias b, and a softmax turns the C scores (<b>logits</b>) into chances. Training minimises the <b>cross-entropy</b> −ln p(true class).</p>
        <Tex block>{String.raw`p = \operatorname{softmax}(W\,h_{\text{CLS}} + b),\qquad \mathcal{L} = -\ln p_{y},\qquad \frac{\partial \mathcal{L}}{\partial z} = p - \text{onehot}(y)`}</Tex>
        <p>{`Work it on one sentence. To keep the arithmetic visible we use a 4-number vector h = (0.8, −0.4, 1.2, 0.3) instead of 768, and three classes (all assumed). The three logits are ${S3_P.map((_, a) => nt(S3.W[a].reduce((s, w, k) => s + w * S3.h[k], 0) + S3.b[a])).join(', ')}, the chances ${S3_P.map(d).join(', ')}, and the true class is ${S3.names[S3.y]}, so the loss is −ln ${d(S3_P[S3.y])} = ${f3(S3_LOSS)}. A confident wrong guess is expensive: a blind guess would cost ln 3 = ${f3(Math.log(3))}.`}</p>
        <p>{`One gradient step shows how it learns. The gradient on the logits is just p − target. The head row of the true class moves toward h, the other rows away from it, and with a step of ${S3.lr} the chance of ${S3.names[S3.y]} goes from ${d(S3_P[S3.y])} to ${d(S3_PN[S3.y])} and the loss from ${f3(S3_LOSS)} to ${f3(S3_LOSSN)}. The same arithmetic also produces Wᵀ(p − target) = ${S3_DH.map((q) => nt(q)).join(', ')}, the signal that flows back into the encoder if its layers are unfrozen. At full size the head has 768 × C + C numbers: ${ci(S3_HEAD(2))} for two classes, ${ci(S3_HEAD(4))} for four.`}</p>
      </>
    ),
    stage: at(2, <HeadMovie />),
    takeaway: `Loss ${f3(S3_LOSS)} → ${f3(S3_LOSSN)} in one step; the head is ${ci(S3_HEAD(4))} numbers for 4 classes; Wᵀ(p − target) trains the body.`,
  },
  {
    title: 'What gets updated: head only, a few layers, everything',
    body: (
      <>
        <p>{`Count the model first, with the exact bert-base-uncased sizes (hidden size 768, 12 layers). One layer has attention 4 × (768 × 768 + 768) = 2,362,368, a feed-forward block of 4,722,432 and two layer norms of 3,072: ${ci(S4_LAYER)}. Add the embeddings (23,837,184), twelve layers, the pooler (590,592) and a two-class head (1,538) and the total is ${ci(S4_TOTAL)}.`}</p>
        <p>{`Now the choice. Training only the head touches ${ci(S4_SCOPES[0].train)} numbers (${pc(S4_SCOPES[0].share, 4)}), the top 2 layers with pooler and head ${ci(S4_SCOPES[1].train)} (${pc(S4_SCOPES[1].share, 1)}), everything all ${ci(S4_SCOPES[4].train)}. Head only is a fixed feature extractor plus a small classifier; opening more layers lets the encoder bend to your wording but gives the data more to pin down.`}</p>
        <p>{`It also changes memory. Assuming 32-bit numbers and Adam, a trained number needs 4 bytes of weight, 4 of gradient and 8 for Adam's two running averages, 16 in all, a frozen number only 4. So everything costs ${ci(S4_TOTAL)} × 16 = ${f2(GB(S4_SCOPES[4].bytes), 2)} GB, the top 2 layers ${f2(GB(S4_SCOPES[1].bytes), 2)} GB, head only ${f2(GB(S4_SCOPES[0].bytes), 2)} GB. When even that is too much, adapters are the next idea: see `}<LL to="lc-lora-and-peft">LoRA and PEFT</LL>{`.`}</p>
      </>
    ),
    stage: at(3, <ScopeMovie />),
    takeaway: `BERT-base ${ci(S4_TOTAL)}: head ${pc(S4_SCOPES[0].share, 4)}, top 2 ${pc(S4_SCOPES[1].share, 1)}; memory ${f2(GB(S4_SCOPES[0].bytes), 2)} to ${f2(GB(S4_SCOPES[4].bytes), 2)} GB.`,
  },
  {
    title: 'Learning rate: small for the body, warm-up first',
    body: (
      <>
        <p>{`The page's recipe: ${ci(S5.rows)} rows, batch ${S5.batch}, ${S5.epochs} epochs is ${S5_STEPS} steps; the first ${S5_WARM} (10%) climb linearly to a peak of ${e5(S5.peak)}, the rest fall linearly to 0. Halfway up, at step 38, the rate is ${e5(S5.peak)} × 38 / 75 = ${e5(lrAt(38))}; halfway down, at step 412, ${e5(S5.peak)} × (750 − 412) / 675 = ${e5(lrAt(412))}. The first step at ${f2(lrAt(1) * 1e7, 2)}e-7 shows why warm-up exists: the head starts as random noise, and a full-size first step would push that noise into the pretrained layers.`}</p>
        <p>{`How big is "small"? Adam moves a weight by about the learning rate per step, so the furthest a weight can travel is the area under the schedule, ½ × ${S5_STEPS} × ${e5(S5.peak)} = 7.5e-3. Against a typical weight of 0.04 (assumed) that is at most ${pc(S5_AREA_REL, 1)}. A peak of 5e-4 allows 25 times that, more than four times the weight itself. The new head has nothing to lose, so it may take a larger rate, such as 1e-3, 50 times the body's.`}</p>
        <p>{`The toy run (next step) has its own scale, so its rates are not 2e-5, but the U shape is the same. Full fine-tuning of 128 sentences gives test accuracy ${LRS.map((l) => r3(l.te)).join(', ')} for rates ${LRS.map((l) => l.lr).join(', ')}; from 0.01 up the training accuracy is ${r3(LRS[3].tr)} or more while the test loss climbs from ${f3(LRS[2].nll)} to ${f3(LRS[4].nll)}. Warm-up helped the loss at 0.03 (${f3(WARM[0].warm.nll)} against ${f3(WARM[0].cold.nll)} without) but hardly the accuracy (${r3(WARM[0].warm.te)} against ${r3(WARM[0].cold.te)}): a modest effect in this toy, not a dramatic one.`}</p>
      </>
    ),
    stage: at(4, <RateMovie />),
    takeaway: `Tent: ${S5_WARM} steps up to ${e5(S5.peak)}, ${S5_STEPS - S5_WARM} down; at most ${pc(S5_AREA_REL, 1)} drift; toy best 0.003, test loss ${f3(LRS[2].nll)} → ${f3(LRS[4].nll)} by 0.03.`,
  },
  {
    title: 'A seeded fine-tune: head only, one layer, everything',
    body: (
      <>
        <p>{`To see the choices in action we use a toy encoder small enough to run in the page's own numbers: 50 words with 8 numbers each, one hidden layer of 8, a 2-class head. A sentence is 6 words; its label depends on a hidden 4-number meaning of each word, the pretrained word vectors are a noisy view of that meaning, and 5% of labels are flipped. Counting what is trained: head only 8 × 2 + 2 = 18 numbers, plus the layer 90, plus the word vectors 490. Shuffles are Fisher-Yates, 10 worlds are averaged.`}</p>
        <p>{`Test accuracy by training size, head only, layer plus head, everything: ${[8, 64, 256].map((n) => `${n} rows ${r3(g(n).frozen.te)}, ${r3(g(n).top.te)}, ${r3(g(n).full.te)}`).join('; ')}. The textbook effect appears, but only with data. With 8 rows the three tie near ${r3(g(8).full.te)}; at 256 rows opening everything gains ${f3(g(256).full.te - g(256).frozen.te)} over a frozen encoder (spread over worlds ±${f3(g(256).full.teSd)}).`}</p>
        <p>{`The curves show why. With 128 rows, full fine-tuning reaches train accuracy ${r3(CURVES.full.tr[RUN_EPOCHS])} but test ${r3(CURVES.full.te[RUN_EPOCHS])}, a gap of ${f3(CURVES.full.tr[RUN_EPOCHS] - CURVES.full.te[RUN_EPOCHS])}; head only reaches ${r3(CURVES.frozen.tr[RUN_EPOCHS])} and ${r3(CURVES.frozen.te[RUN_EPOCHS])}, a gap of ${f3(CURVES.frozen.tr[RUN_EPOCHS] - CURVES.frozen.te[RUN_EPOCHS])}. More freedom fits the training set harder, and pays off on new data only when the data can carry it. This is a toy, not a benchmark of real encoders; the shape is the lesson.`}</p>
      </>
    ),
    stage: at(5, <BertRunMovie />),
    takeaway: `8 rows: all ≈ ${r3(g(8).full.te)}; 256 rows: head ${r3(g(256).frozen.te)}, everything ${r3(g(256).full.te)} (+${f3(g(256).full.te - g(256).frozen.te)}).`,
  },
  {
    title: 'Class imbalance: weights and a threshold',
    body: (
      <>
        <p>{`The page's ticket set has ${ci(S7_N)} tickets: ${S7.names.map((n, c) => `${ci(S7.n[c])} ${n}`).join(', ')}. A weight of N / (classes × class size) gives each class the same total vote: ${S7_W.map((w) => f3(w)).join(', ')}, and each class then sums to n × w = 250. A General ticket at p = .9 costs −ln .9 = ${f3(S7_EX[0].loss)}, weighted ${f3(S7_EX[0].wloss)}; a Security ticket at p = .1 costs ${f3(S7_EX[1].loss)}, weighted ${f3(S7_EX[1].wloss)}, ${f2(S7_EX[1].wloss / S7_EX[0].wloss, 0)} times as much.`}</p>
        <p>{`Weights are one dial, the threshold another. Ten tickets scored for the positive class (scores assumed), four truly positive: above 0.7 gives ${S7_THR[0].tp} hits, ${S7_THR[0].fp} false alarms and ${S7_THR[0].fn} misses, precision ${f2(S7_THR[0].p, 2)} and recall ${f2(S7_THR[0].r, 2)}; above 0.5 it is ${S7_THR[1].tp}, ${S7_THR[1].fp}, ${S7_THR[1].fn} (${f2(S7_THR[1].p, 2)} and ${f2(S7_THR[1].r, 2)}); above 0.3, ${S7_THR[2].tp}, ${S7_THR[2].fp}, ${S7_THR[2].fn} (${f2(S7_THR[2].p, 2)} and ${f2(S7_THR[2].r, 2)}). Lowering the bar buys recall with precision.`}</p>
        <p>{`Now the run, reported as it came out. In the toy, 256 training sentences with about 10% positive (the label flips lift the test share to ${pc(IMB.testPosMean / IMB.testN, 1)}): always predicting negative has accuracy ${r3(IMB.majAcc)} and macro-F1 ${r3(IMB.majMacro)}. The weighted loss raised recall of the rare class from ${r3(IMB.plain.thr05.rec)} to ${r3(IMB.weighted.thr05.rec)} but cut precision from ${r3(IMB.plain.thr05.prec)} to ${r3(IMB.weighted.thr05.prec)}, and macro-F1 fell from ${r3(IMB.plain.thr05.macro)} to ${r3(IMB.weighted.thr05.macro)}. A threshold chosen on validation data did not rescue it (${r3(IMB.plain.tuned.macro)} plain, ${r3(IMB.weighted.tuned.macro)} weighted). So in this toy neither recipe beat the plain 0.5 run on macro-F1; weights move the balance of precision and recall, and whether that is a win depends on what a miss costs you.`}</p>
      </>
    ),
    stage: at(6, <ImbalanceMovie />),
    takeaway: `Weights ${S7_W.map((w) => f2(w, 2)).join(', ')}; toy: recall ${r3(IMB.plain.thr05.rec)} → ${r3(IMB.weighted.thr05.rec)}, macro-F1 ${r3(IMB.plain.thr05.macro)} → ${r3(IMB.weighted.thr05.macro)} (no win).`,
  },
  {
    title: 'Multi-class or multi-label',
    body: (
      <>
        <p>{`The same three logits (Billing 2.0, Outage 1.2, Security −1.0, assumed) can be read two ways. Softmax makes the classes compete: e^z = 7.389, 3.320, 0.368, so ${S8_SM.map(d).join(', ')}, summing to 1. Sigmoid, 1 / (1 + e^−z), treats each label as its own yes-or-no: ${S8_SG.map(d).join(', ')}, summing to ${f3(S8_SG.reduce((a, b) => a + b, 0))}. Above 0.5, two labels switch on: Billing and Outage.`}</p>
        <p>{`The loss follows. For a ticket that is truly both Billing and Outage (labels 1, 1, 0) binary cross-entropy takes −ln ${d(S8_SG[0])} = 0.127, −ln ${d(S8_SG[1])} = 0.263 and −ln (1 − ${d(S8_SG[2])}) = 0.313 and averages them to ${f3(S8_BCEM)}. A softmax cannot say "both": its nearest target is half and half, which costs ${f3(S8_CE)} for these logits, and even a perfect softmax cannot go below ln 2 = 0.693.`}</p>
        <p>{`The head is the same size either way, 768 × 3 + 3 = ${ci(S3_HEAD(3))} numbers; only the activation, the loss and the decision rule change. One answer per text (which team owns the ticket) is softmax; several at once (topics, tags) is sigmoid, with its own bar for each label, lower for rare ones. Each label then gets its own precision and recall, which is the subject of the next step.`}</p>
      </>
    ),
    stage: at(7, <MultiLabelMovie />),
    takeaway: `Softmax sums to 1; sigmoid gave ${S8_SG.map(d).join(' ')}; BCE ${f3(S8_BCEM)}; same ${ci(S3_HEAD(3))}-number head.`,
  },
  {
    title: 'Precision, recall, F1: macro against micro',
    body: (
      <>
        <p>{`Read the page's confusion matrix of ${ci(1000)} tickets (rows true, columns predicted). Take Security: TP = ${S9_PRF[3].tp}; false positives are the rest of its column, 3 + 1 + 1 + ${S9_PRF[3].tp} − ${S9_PRF[3].tp} = ${S9_PRF[3].fp}; false negatives the rest of its row, ${S9_PRF[3].fn}. Precision ${S9_PRF[3].tp} / ${S9_PRF[3].tp + S9_PRF[3].fp} = ${f3(S9_PRF[3].p)}, recall ${S9_PRF[3].tp} / ${S9_PRF[3].tp + S9_PRF[3].fn} = ${f3(S9_PRF[3].r)}, and F1 = 2 TP / (2 TP + FP + FN) = ${f3(S9_PRF[3].f1)}.`}</p>
        <Tex block>{String.raw`F_1=\frac{2PR}{P+R}=\frac{2\,\mathrm{TP}}{2\,\mathrm{TP}+\mathrm{FP}+\mathrm{FN}}`}</Tex>
        <p>{`Do the same for each class: F1 of ${S9_PRF.map((q) => f3(q.f1)).join(', ')}. The macro mean (each class counts the same) is ${f3(S9_MACRO)}. The micro average pools all the counts; with one label per ticket it is just accuracy, ${f3(S9_MICRO)}. The weighted mean, by class size, is ${f3(S9_WEIGHTED)}, close to accuracy because General dominates.`}</p>
        <p>{`The contrast is the reason to care. "Always General" has accuracy ${f3(S9_MICRO_MAJ)} and macro-F1 ${f3(S9_MACRO_MAJ)}; the tuned model has ${f3(S9_MICRO)} and ${f3(S9_MACRO)}. Accuracy rose 10 points, macro-F1 by more than 0.6. Report macro-F1 and the per-class table whenever a rare class matters; the choice of metric is covered in `}<LL to="lc-model-evaluation-metrics">model evaluation metrics</LL>{`.`}</p>
      </>
    ),
    stage: at(8, <F1Movie />),
    takeaway: `Security F1 ${f3(S9_PRF[3].f1)}; macro ${f3(S9_MACRO)} against micro ${f3(S9_MICRO)}; "always General" ${f3(S9_MICRO_MAJ)} accuracy but ${f3(S9_MACRO_MAJ)} macro.`,
  },
  {
    title: 'Calibration: is 90% really 90%?',
    body: (
      <>
        <p className="lsn-definition">A classifier is <b>calibrated</b> when the cases it gives 90% are right about 90% of the time. <b>Temperature scaling</b> divides every logit by one number T before the softmax: T above 1 softens, and since the largest logit stays the largest, accuracy does not change.</p>
        <p>{`One wrong ticket first: margin z = 2.5 for class 1, truth class 0. At T = 1 the model says σ(2.5) = ${d(1 / (1 + Math.exp(-2.5)))} and pays −ln(1 − .924) = 2.58; at T = 2, σ(1.25) = ${d(1 / (1 + Math.exp(-1.25)))} and the loss is 1.50. Now four validation tickets (margins ${S10.z.join(', ')}, truths ${S10.y.join(', ')}, assumed): three are right, accuracy 0.75, mean confidence at T = 1 is ${d(S10_MEAN(1))}, overconfident by ${d(S10_GAP(1))}. The log-loss for T = ${S10_T.join(', ')} is ${S10_NLL.map((v) => f3(v)).join(', ')}, lowest at T = ${S10_T[S10_BEST]}, where the gap shrinks to ${d(S10_GAP(S10_T[S10_BEST]))}.`}</p>
        <p>{`The seeded run: 64 rows, everything fine-tuned at a larger body rate (0.01, the overfitted case), T fitted on 200 held-out sentences and applied to 400 new ones, ${SEEDS} worlds pooled. The top confidence bin said ${d(CAL.b1[4].conf)} and was right ${d(CAL.b1[4].acc)} of the time. The fitted T averaged ${f2(CAL.T, 2)} (spread ${f2(CAL.TSd, 2)}), the expected calibration error fell from ${f3(CAL.ece1)} to ${f3(CAL.eceT)} and the test log-loss from ${f3(CAL.nll1)} to ${f3(CAL.nllT)}, with accuracy untouched. Fit T on data the model did not train on, or it will fit the memorising.`}</p>
      </>
    ),
    stage: at(9, <CalibrationMovie />),
    takeaway: `T = ${S10_T[S10_BEST]} on four tickets; toy: T ≈ ${f2(CAL.T, 1)}, calibration error ${f3(CAL.ece1)} → ${f3(CAL.eceT)}, loss ${f3(CAL.nll1)} → ${f3(CAL.nllT)}.`,
  },
  {
    title: 'Maximum length: what truncation loses, what length costs',
    body: (
      <>
        <p>{`An encoder takes a fixed maximum, ${S11_MAX} here (the page notes 512 for BERT and 8,192 for ModernBERT). Two slots go to [CLS] and [SEP], so ${S11_KEEP} are left for text. A ${S11_EX.len}-token ticket keeps ${S11_KEEP} and loses ${S11_EX.len - S11_KEEP} (${pc((S11_EX.len - S11_KEEP) / S11_EX.len, 1)}). Keeping the first ${S11_EX.head} and the last ${S11_EX.tail} instead drops the middle; either way something is gone, so look at what your longest tickets say at the end before you choose. For eight assumed tickets of ${S11_LEN.join(', ')} tokens, ${ci(S11_LEN.reduce((a, b) => a + b, 0) * S11_LOSTSHARE)} of ${ci(S11_LEN.reduce((a, b) => a + b, 0))} tokens (${pc(S11_LOSTSHARE, 1)}) are cut at ${S11_MAX}.`}</p>
        <p>{`The reason not to simply use the longest setting is attention, which compares every token with every other: n × n pairs. 64, 128, 256, 512 give ${S11_PAIRS.slice(0, 4).map(ci).join(', ')}: doubling the length quadruples the work, and 512 against 128 is ${f2(S11_PAIRS[3] / S11_PAIRS[1], 0)} times. The other layers grow only with n, so the whole model sits between n and n².`}</p>
        <p>{`For the eight tickets the attention pairs add up to ${ci(S11_TOTAL128)} at 128 and ${ci(S11_TOTAL512)} at 512, ${f2(S11_TOTAL512 / S11_TOTAL128, 1)} times as much. The honest way to choose is empirical: train at 128, 256 and 512 and keep the shortest length where the F1 of step 9 stops improving. Sorting examples by length before batching trims the padding of step 2. For the long-context options see `}<L to="training-fine-tuning/fine-tuning-bert-classifiers">the chapter</L>{`; for a classical baseline that ignores length limits, see `}<LL to="lc-classical-nlp">classical NLP</LL>{`.`}</p>
      </>
    ),
    stage: at(10, <LengthMovie />),
    takeaway: `${S11_MAX} tokens cuts ${pc(S11_LOSTSHARE, 0)} of the text; 512 costs ${f2(S11_PAIRS[3] / S11_PAIRS[1], 0)}× the attention of 128 per ticket.`,
  },
  {
    title: 'Interview check',
    body: (
      <>
        <dl className="lsn-qa"><dt>Why an encoder rather than a decoder for a fixed set of labels?</dt><dd>Every token reads both ways ({S1_PAIRS.enc} pairs against {S1_PAIRS.dec} in our 7-token example) and one pass gives one [CLS] vector; nothing has to be generated.</dd></dl>
        <dl className="lsn-qa"><dt>What do [CLS], [SEP], [PAD] and the attention mask do?</dt><dd>[CLS] first (its vector feeds the head), [SEP] last, [PAD] fills to the batch length, and the mask keeps padding from taking attention (it would take {pc(S2_NOMASK[3], 0)} in our example).</dd></dl>
        <dl className="lsn-qa"><dt>How big is the head and what does it start as?</dt><dd>768 × C + C numbers ({ci(S3_HEAD(4))} for 4 classes), random at the start, which is why the first steps need warm-up.</dd></dl>
        <dl className="lsn-qa"><dt>Full fine-tune or frozen encoder?</dt><dd>Depends on the rows: in our toy they tied at 8 rows and full won by {f3(g(256).full.te - g(256).frozen.te)} at 256. Everything costs {f2(GB(S4_SCOPES[4].bytes), 2)} GB of training state in 32-bit Adam against {f2(GB(S4_SCOPES[0].bytes), 2)} for head only; <LL to="lc-lora-and-peft">LoRA</LL> sits between.</dd></dl>
        <dl className="lsn-qa"><dt>What learning rate and schedule?</dt><dd>About {e5(S5.peak)} for the body with 10% linear warm-up then decay to 0 ({S5_WARM} of {S5_STEPS} steps in the page's example), a larger rate for the head; at most {pc(S5_AREA_REL, 1)} drift for a typical weight.</dd></dl>
        <dl className="lsn-qa"><dt>Does class weighting fix imbalance?</dt><dd>It moves precision and recall against each other: in our toy recall went {r3(IMB.plain.thr05.rec)} → {r3(IMB.weighted.thr05.rec)} and macro-F1 fell {r3(IMB.plain.thr05.macro)} → {r3(IMB.weighted.thr05.macro)}. Measure it; do not assume.</dd></dl>
        <dl className="lsn-qa"><dt>Macro-F1 or accuracy?</dt><dd>Macro-F1 (and the per-class table) when a rare class matters: {f3(S9_MACRO)} against accuracy {f3(S9_MICRO)} here, and "always General" scores {f3(S9_MICRO_MAJ)} accuracy but {f3(S9_MACRO_MAJ)} macro. See <LL to="lc-model-evaluation-metrics">metrics</LL>.</dd></dl>
        <dl className="lsn-qa"><dt>Multi-label, calibration, length?</dt><dd>Sigmoid per label with a bar per label; one temperature fitted on held-out data (calibration error {f3(CAL.ece1)} → {f3(CAL.eceT)} in the toy); and a maximum length chosen by testing, since attention work grows with its square.</dd></dl>
      </>
    ),
    stage: at(11, <SheetMovie />),
    takeaway: 'Input, head, scope, rate, imbalance, multi-label, F1, calibration, length.',
  },
];

export default function LcFineTuningBertClassifiers({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
