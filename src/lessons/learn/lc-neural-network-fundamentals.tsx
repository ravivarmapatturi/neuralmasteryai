import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { CollapseMovie, FailMovie, FwdMovie, LossMovie, NeuronMovie, WarpMovie } from '../three/learn/NnMovies';
import { BackpropMovie, BatchMovie, KnobMovie, OverMovie, SymMovie, TrainMovie, UnivMovie } from '../three/learn/NnMovies2';
import {
  BATCHES, BP, BP_LR, COLLAPSE, FWD, KNOBS, LOSSES, LRS, NEURONS, NET2, NET2_FINAL, ONE, OVER, SCAN_BEST, SYM, UNIV,
} from '../three/learn/nnStoryData';

const f2 = (v: number) => v.toFixed(2), f3 = (v: number) => v.toFixed(3), pc = (v: number) => `${Math.round(v * 100)}%`;
const FLOW = ['One neuron', 'Its limit', 'Linear stack', 'Hidden layer', 'Forward pass', 'Loss', 'Backprop', 'Training', 'Width, depth', 'Any curve', 'Overfitting', 'Batches', 'Starting weights'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Neural network flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const nc = NEURONS.find((n) => n.key === 'c')!, nd = NEURONS.find((n) => n.key === 'd')!;
const col2 = COLLAPSE[1];
const f0 = FWD[0], f1 = FWD[1];
const [lInit, lMid, lDone] = LOSSES;
const bp0 = BP[0];
const k = (key: string) => KNOBS.find((q) => q.key === key)!;
const u = (n: number) => UNIV.find((q) => q.n === n)!;
const o2 = OVER[0], o6 = OVER[1], o60 = OVER[2];
const bs = (n: number) => BATCHES.find((b) => b.bs === n)!;
const sm = SYM[0], sr = SYM[1];
const L1 = NET2.L[0], L2 = NET2.L[1];

const STEPS: LessonStep[] = [
  {
    title: 'One neuron: a weighted sum and a squash',
    body: (
      <>
        <p className="lsn-definition">A <b>neural network</b> is a function built from many copies of one small part, the <b>neuron</b>. A neuron multiplies each input by a weight, adds the results and a bias, and passes the total through an activation function. Training adjusts all the weights until the outputs are right.</p>
        <p>{`One puzzle runs through this whole lesson: 60 points in four clumps on a plane. The clumps in the top right and bottom left are class 1 (orange); the clumps in the top left and bottom right are class 0 (blue). Given a point's two coordinates x1 and x2, say which class it is. This is the classic XOR pattern, and it is small enough that every number can be shown.`}</p>
        <p>{`Start with a single neuron. It computes z = w1·x1 + w2·x2 + b, then squashes z through the sigmoid to a number between 0 and 1, which we read as the chance of class 1. The right-hand plot shows that squash: each point slides to its z on the horizontal axis and up to its output on the curve. On the left, the black line is where z = 0, so the output is exactly one half; the purple arrow is the weight vector, always at right angles to the line. Press the four neurons: with both weights equal and no bias the line cuts through the middle and gets ${pc(nc.acc)}; adding a bias of 1.5 slides the line away from the centre and the accuracy drops to ${pc(nd.acc)}. Weights set the direction of the line, the bias sets where it sits.`}</p>
        <Tex block>{String.raw`p = \sigma(w_1 x_1 + w_2 x_2 + b), \qquad \sigma(z) = \frac{1}{1+e^{-z}}`}</Tex>
      </>
    ),
    stage: at(0, <NeuronMovie />),
    takeaway: 'A neuron = weighted sum + bias, squashed. Its boundary is the line where the sum is zero.',
  },
  {
    title: 'Why one neuron fails on XOR',
    body: (
      <>
        <p>{`The boundary of a single neuron is a straight line, whatever the weights. Training can move the line but cannot bend it. Watch one neuron train for 400 epochs on our 60 points: the loss settles at 0.69, which is what you get by guessing 50/50, and the accuracy ends at ${pc(ONE.final.acc)}. The weights shrink toward zero because every push in one direction is cancelled by a push the other way.`}</p>
        <p>{`This is not a training failure, it is a shape failure. Press "try every line" and a line spins through every direction, each time placed at its best offset. The best accuracy any straight line reaches is ${pc(SCAN_BEST)}: one whole clump is always on the wrong side. To separate orange from blue here you would need a boundary with a bend in it, and a bend needs more than one neuron.`}</p>
      </>
    ),
    stage: at(1, <FailMovie />),
    takeaway: 'One neuron draws one straight line; XOR needs a bend, and no line beats 75%.',
  },
  {
    title: 'Stacking linear layers does not help',
    body: (
      <>
        <p>{`The obvious fix is to stack more neurons in a row. But if each neuron only does a weighted sum, the stack collapses. The first layer computes W1·x + b1; the second applies W2 to that; and the result is W2·W1·x + W2·b1 + b2, which is just one weighted sum with new numbers. Two, three or a hundred linear layers are one linear layer in disguise.`}</p>
        <p>{`Press the three stacks: each is a different random start, yet the picture is always one straight line, the product of its weight matrices. For two layers the card shows the collapse: the layers multiply down to w = (${f2(col2.w[0])}, ${f2(col2.w[1])}) and b = ${f2(col2.b)}. Trained for 400 epochs, all three stacks end at ${pc(col2.accDone)}, the same as one neuron. Depth alone adds nothing. Something between the layers has to be non-linear.`}</p>
      </>
    ),
    stage: at(2, <CollapseMovie />),
    takeaway: 'Linear layers multiply into one linear layer; depth needs a non-linear step in between.',
  },
  {
    title: 'A hidden layer with tanh bends the plane',
    body: (
      <>
        <p>{`Put a non-linear activation between the layers. Here two hidden neurons each compute a weighted sum of x1 and x2 and squash it with tanh, which pushes everything into the range −1 to 1. The output neuron then looks at those two numbers h1 and h2 instead of the raw coordinates. Each hidden neuron on its own is still a line (the violet and teal lines on the left), but together they re-describe every point by which side of each line it is on.`}</p>
        <p>{`The right plot shows that new space. The grid of the input plane is carried across by the two hidden neurons: lines bend and crowd into the corners of the square, because tanh flattens large sums. The two orange clumps, which sat at opposite corners of the input plane, are carried to opposite corners of the hidden square, (1, 1) and (−1, −1), while both blue clumps land together at the third corner, (−1, 1). In this new space one straight line, the output unit, separates the orange from the blue. Carried back to the input plane, that same line is the curved colour boundary on the left. A hidden layer learns a new coordinate system in which the problem is easy.`}</p>
        <Tex block>{String.raw`h_j = \tanh(w_{j1} x_1 + w_{j2} x_2 + b_j), \qquad p = \sigma(v_1 h_1 + v_2 h_2 + c)`}</Tex>
      </>
    ),
    stage: at(3, <WarpMovie />),
    takeaway: 'Hidden units re-draw the plane so that one line is enough.',
  },
  {
    title: 'The forward pass, with real numbers',
    body: (
      <>
        <p>{`Computing the output from the inputs, layer by layer, is the forward pass. Take the top-right point, x = (${f2(f0.x[0])}, ${f2(f0.x[1])}). Each edge carries a weight (orange positive, blue negative, thicker when larger). Hidden unit 1 sums ${f2(L1.W[0][0])}·${f2(f0.x[0])} + ${f2(L1.W[0][1])}·${f2(f0.x[1])} and the bias ${f2(L1.b[0])} to get z = ${f2(f0.z1[0])}, and tanh turns that into ${f2(f0.a1[0])}. Hidden unit 2 gives ${f2(f0.a1[1])}. The output unit combines the two with weights ${f2(L2.W[0][0])} and ${f2(L2.W[0][1])} and its bias ${f2(L2.b[0])}, and the sigmoid yields p = ${f3(f0.p)}: the network is ${pc(f0.p)} sure this point is class 1, and it is.`}</p>
        <p>{`Press the other three points. A top-left point, ${f2(f1.x[0])} and ${f2(f1.x[1])}, produces hidden values ${f2(f1.a1[0])} and ${f2(f1.a1[1])} and ends at p = ${f3(f1.p)}, correctly near 0. These are the weights of the trained network (accuracy ${pc(NET2_FINAL.acc)}); every prediction any network makes, from this one to a large language model, is exactly this computation repeated at scale.`}</p>
      </>
    ),
    stage: at(4, <FwdMovie />),
    takeaway: 'Forward pass: inputs, then each layer\'s weighted sum and activation, then the output.',
  },
  {
    title: 'The loss: how wrong is the network',
    body: (
      <>
        <p>{`To improve the weights we need one number that says how wrong the network is. For a point whose true class is 1 and where the network says p, the loss is −ln p; if the true class is 0 it is −ln(1 − p). The left plot draws both curves: when the network gives the truth probability 0.98 the loss is 0.02; at 0.5 it is 0.69; at 0.01 it is 4.6. Being confidently wrong is punished far harder than being unsure.`}</p>
        <p>{`Each of the 60 points is placed on its own curve and its loss drawn as a bar on the right. The untrained network has a mean loss of ${f3(lInit.mean)} and ${pc(lInit.acc)} accuracy, with a few huge bars from confidently wrong points. After 30 epochs the mean is ${f3(lMid.mean)}, and the trained network has ${f3(lDone.mean)}: all bars are tiny. The mean of all the bars, the dashed line, is the single number training will push down.`}</p>
        <Tex block>{String.raw`L = -\frac{1}{N}\sum_i \big[\,y_i \ln p_i + (1-y_i)\ln(1-p_i)\,\big]`}</Tex>
      </>
    ),
    stage: at(5, <LossMovie />),
    takeaway: 'Loss = −ln of the probability given to the truth; training minimises its mean.',
  },
  {
    title: 'Backpropagation: blame, edge by edge',
    body: (
      <>
        <p>{`The loss depends on six weights and three biases. To lower it we need each one's slope: how much does the loss change if this weight goes up a little? Backpropagation finds all of them in one backward sweep, using the chain rule from the calculus chapter. Take the untrained network and the top-right point. Its output is p = ${f3(bp0.beforeP)} for true class ${bp0.y}.`}</p>
        <p>{`Start at the output. The slope of the loss with respect to the output unit's sum is simply p − y = ${f3(bp0.g.dz[2][0])}. The two edges into the output get this multiplied by the hidden value they carry. Then the error is passed back: each hidden unit receives the output error times the edge weight, times the tanh slope 1 − h². Finally the four edges from the inputs get that hidden error times the input value. Every edge now holds the slope of the loss for its weight. Red edges mean the weight is too big, teal too small.`}</p>
        <p>{`The last phase takes one step: each weight moves against its slope by ${BP_LR} times the slope. The loss of this point falls from ${f3(bp0.before)} to ${f3(bp0.after)}, and the output moves from ${f3(bp0.beforeP)} to ${f3(bp0.afterP)}. As a check, the slowest method possible, nudging each weight by 0.00001 and re-running the forward pass, agrees with backprop to ${bp0.worst.toExponential(0)}.`}</p>
      </>
    ),
    stage: at(6, <BackpropMovie />),
    takeaway: 'Backprop: output error flows backwards; every edge gets its slope from the chain rule.',
  },
  {
    title: 'The training loop',
    body: (
      <>
        <p>{`Training is that step, repeated. Each epoch runs the forward pass on all 60 points, measures the loss, backpropagates every slope, and moves every weight a little downhill. On the left the colour regions are the network's predictions at that epoch; on the right the loss falls and the accuracy climbs. With rate ${LRS[1].lr} the regions start as a meaningless slab, then bend into the four-clump pattern; the loss falls from ${f2(LRS[1].hist[0].loss)} to ${f3(LRS[1].final.loss)} and the accuracy ends at ${pc(LRS[1].final.acc)}.`}</p>
        <p>{`The learning rate is the size of each step. At ${LRS[0].lr} the steps are so small that after 400 epochs the loss is still ${f3(LRS[0].final.loss)}; at 8 the same job is done in a few dozen epochs. Too large a rate can overshoot and bounce, so in practice you try a few values and watch the loss curve.`}</p>
      </>
    ),
    stage: at(7, <TrainMovie />),
    takeaway: 'Forward, loss, backprop, step: repeated until the loss stops falling.',
  },
  {
    title: 'Width and depth: how flexible the shape is',
    body: (
      <>
        <p>{`How many hidden units does it take? Press the sizes. One hidden unit has only ${k('h1').params} numbers to learn and manages ${pc(k('h1').acc)}: a single bend is not enough. Two units, ${k('h2').params} numbers, already reach ${pc(k('h2').acc)}, as in the picture earlier. With ${k('h12').params} numbers (12 units) the same data is fitted with a loss of ${f3(k('h12').loss)}, and a second layer of 4 reaches ${f3(k('d2').loss)}.`}</p>
        <p>{`Width gives the network more cuts to combine, so the boundary can follow more complicated shapes. Depth lets later layers combine the bends made by earlier layers, which is how modern networks build faces from edges and sentences from words. The price is more numbers to fit, so more data and more care are needed.`}</p>
      </>
    ),
    stage: at(8, <KnobMovie />),
    takeaway: 'More units give more cuts; more layers combine the cuts; both cost more parameters.',
  },
  {
    title: 'Any curve from bumps: universal approximation',
    body: (
      <>
        <p>{`Why can a network with one hidden layer, given enough units, fit almost any function? Because two sigmoid units make a bump. A sigmoid steps from 0 up to 1 at a point a (green); a second sigmoid stepping up at b, subtracted, brings it back to 0 (red). What is left is a flat-topped bump between a and b, and the output weight sets its height.`}</p>
        <p>{`Now cover the curve with bumps side by side, each as tall as the curve at its centre. With ${u(2).n} bumps (${u(2).hidden} hidden units) the sum is a rough staircase with a worst gap of ${f2(u(2).err)}; with ${u(8).n} bumps the worst gap is ${f2(u(8).err)}, and with ${u(32).n} bumps (${u(32).hidden} units) only ${f2(u(32).err)}. More units, thinner bumps, closer fit. Real networks do not place bumps by hand; training finds good ones. But this shows that nothing about the function is out of reach, as long as there are enough units.`}</p>
      </>
    ),
    stage: at(9, <UnivMovie />),
    takeaway: 'Two sigmoids make a bump; enough bumps approximate any curve.',
  },
  {
    title: 'Overfitting: too many units for too little data',
    body: (
      <>
        <p>{`The power to fit anything is also a danger. Here the network sees only 24 points from overlapping clumps, and 4 of the labels are wrong (ringed in black). The small dots are 150 fresh points it never trains on. A network with ${o2.h} units is too small: it gets ${pc(o2.trainAcc)} on the training points and ${pc(o2.testAcc)} on fresh ones. With ${o6.h} units it reaches ${pc(o6.trainAcc)} on training and ${pc(o6.testAcc)} on fresh points. With ${o60.h} units the training accuracy hits ${pc(o60.trainAcc)}: it has carved little islands around the 4 wrong labels, and the fresh-point accuracy slips to ${pc(o60.testAcc)}.`}</p>
        <p>{`The loss curves show it as it happens. The training loss keeps falling, but the loss on unseen points turns around and climbs, from the best value back up to ${f3(o60.testLoss)}. That widening gap is the signature of memorising the noise. Remedies are more data, a smaller network, stopping when the unseen loss starts to rise, or penalties on large weights, which later lessons cover.`}</p>
      </>
    ),
    stage: at(10, <OverMovie />),
    takeaway: 'Training loss falling while unseen loss rises means the network is memorising.',
  },
  {
    title: 'Mini-batches: many small steps instead of one big one',
    body: (
      <>
        <p>{`With 60 points the forward and backward pass over all of them is cheap, but with millions it is not. Instead the data is shuffled and cut into batches, and each batch gives one update. On the left the black rings mark the current batch moving through the data in epoch 1. Full-batch training makes one update per epoch; batches of 12 make five, batches of 4 make fifteen.`}</p>
        <p>{`The right plot compares the three from the same starting weights and the same rate. After ${20} epochs the full batch has a loss of ${f3(bs(60).final.loss)}, batches of 12 reach ${f3(bs(12).final.loss)} and batches of 4 reach ${f3(bs(4).final.loss)}. Each small-batch update uses a slightly noisy slope, so the curve wiggles, but it makes progress many more times per pass. This noise is also a feature: it helps the weights escape flat regions. Real training uses batches of tens to thousands, whatever the memory allows.`}</p>
      </>
    ),
    stage: at(11, <BatchMovie />),
    takeaway: 'Mini-batches trade a noisier slope for many more updates per pass.',
  },
  {
    title: 'Starting weights must differ',
    body: (
      <>
        <p>{`One last detail decides whether any of this works: where the weights start. Suppose every weight begins at the same value. Then both hidden units compute exactly the same thing, so they send back exactly the same error, so every update changes them identically. They stay copies of each other forever. Press "${sm.name}": the two hidden lines lie on top of each other (the violet line sits on the thick teal one), the weight curves coincide for 400 epochs, and the network behaves like a single neuron, stuck at ${pc(sm.acc)}.`}</p>
        <p>{`With small random starting weights ("${sr.name}") the two units get different slopes from the very first step, so they take on different jobs: their lines end up on opposite sides of the blue band, and the same network reaches ${pc(sr.acc)} with a loss of ${f3(sr.loss)}. This is why initialisation is random, and why its scale matters: too large saturates tanh, too small makes the signals vanish in deep stacks.`}</p>
        <dl className="lsn-qa"><dt>Why do we need activation functions?</dt><dd>Without them, stacked linear layers collapse into a single linear layer and the boundary stays a straight line.</dd></dl>
        <dl className="lsn-qa"><dt>What does a hidden layer do?</dt><dd>It re-describes each point in a new set of coordinates, one per hidden unit, where the problem becomes easier, often separable by a single line.</dd></dl>
        <dl className="lsn-qa"><dt>What does backpropagation compute?</dt><dd>The slope of the loss with respect to every weight, found by passing the output error backwards with the chain rule, one layer at a time.</dd></dl>
        <dl className="lsn-qa"><dt>What does the learning rate do?</dt><dd>It sets the step size: too small and training crawls, too large and it overshoots and bounces.</dd></dl>
        <dl className="lsn-qa"><dt>How do I tell overfitting from underfitting?</dt><dd>Underfitting has high loss on training and unseen data; overfitting has low training loss while the unseen loss is higher or rising.</dd></dl>
        <dl className="lsn-qa"><dt>Why mini-batches?</dt><dd>They give many cheap, slightly noisy updates per pass, which is faster than one exact update and fits in memory.</dd></dl>
        <dl className="lsn-qa"><dt>Why not start all weights at zero?</dt><dd>Units that start identical receive identical updates and never differ; random starts break the symmetry.</dd></dl>
      </>
    ),
    stage: at(12, <SymMovie />),
    takeaway: 'Identical units stay identical; random starting weights let each unit find its own job.',
  },
];

export default function LcNeuralNetworkFundamentals({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
