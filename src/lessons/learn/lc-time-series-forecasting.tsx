import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import {
  TsAcfMovie, TsArMovie, TsBaselineMovie, TsDecompMovie, TsDiffMovie, TsHorizonMovie, TsHwMovie, TsLeakMovie, TsMetricsMovie, TsMlMovie, TsSesMovie, TsStoryMovie, TsWalkMovie,
} from '../three/learn/TsStory';
import {
  ACFS, AR, BASE_ERR, BOOST, BOOST_LR, BOOST_ROUNDS, DECOMP, EXAMPLE, FEAT_ROWS, HOLIDAY_BUMP, HW, HW_PARAMS, HZ, LEAK, LIN, MASE_SCALE_VALUE, METRICS, MONTHS, N, NTEST, NTRAIN, SES, SPIKE12, STAT, WF, WF_H, WF_START, Y, labelOf, BEST_BY,
} from '../three/learn/tsStoryData';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const FLOW = ['The series', 'Time split', 'Why not shuffle', 'Decomposition', 'Stationarity', 'Autocorrelation', 'Baselines', 'Smoothing', 'Holt-Winters', 'AR and ARIMA', 'ML approach', 'Walk-forward', 'Horizon', 'Metrics'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Time series flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);
const sesBest = SES.reduce((a, b) => (b.err < a.err ? b : a));
const ar2 = AR[1], ar3 = AR[2];
const hwR = HW.run;
const m = (id: string) => METRICS.find((q) => q.id === id)!;

const STEPS: LessonStep[] = [
  {
    title: 'What time-series forecasting is',
    body: (
      <>
        <p className="lsn-definition"><b>Time-series forecasting</b> predicts future values of something measured over time (sales, demand, traffic, temperature) from its own past values, and sometimes from other series. <b>Order matters</b>: next month is tied to this month and to the same month last year, so the data can never be shuffled the way ordinary rows can.</p>
        <p><b>In plain words:</b> you stand at the end of the data, look back at the shape of what happened, and carry that shape forward.</p>
        <p>{`Our data: ${N} months of shop sales, January of year 1 to December of year 4, between ${f1(Math.min(...Y))} and ${f1(Math.max(...Y))} units. Watch it get drawn one month at a time. It has three visible habits: a slow rise (trend), a yearly wave (season), and a one-off bump (a holiday spike of about ${HOLIDAY_BUMP} units in ${labelOf(23)}).`}</p>
      </>
    ),
    stage: at(0, <TsStoryMovie phase={0} />),
    takeaway: 'A time series is values in time order: trend, season, noise, and the odd spike.',
  },
  {
    title: 'Split by time, not by row',
    body: <p>{`Cut the data at a date. The first ${NTRAIN} months (three years) are the only thing any model may learn from. The last ${NTEST} months (year 4) are the test: the future we pretend we cannot see. Every forecast in this lesson is built from the first three years and judged on the amber last year.`}</p>,
    stage: at(1, <TsStoryMovie phase={1} />),
    takeaway: 'Train on the past, test on the future: cut at a date.',
  },
  {
    title: 'Why a random split leaks the future',
    body: (
      <>
        <p>{`Try the usual habit instead: hold out ${NTEST} random months. A simple model can guess each held-out month by averaging the closest training month before it and the closest one after it. ${LEAK.peeks} of the ${NTEST} test months have a training month after them, so the model is looking at the future it is supposed to predict. Its mean error is only ${f1(LEAK.randMae)}.`}</p>
        <p>{`Now hold out the last ${NTEST} months instead and use the same idea: there is no "after" any more, only the past. The mean error becomes ${f1(LEAK.timeMae)}, about ${f1(LEAK.timeMae / LEAK.randMae)} times worse. Nothing about the data changed. The random split simply measured something that can never happen in real use.`}</p>
        <dl className="lsn-qa"><dt>Why not shuffle a time series?</dt><dd>It leaks the future into training, makes the error look far smaller than it will be, and breaks the order the patterns live in.</dd></dl>
      </>
    ),
    stage: at(2, <TsLeakMovie />),
    takeaway: 'Random splits peek at the future and report errors that real forecasting never gets.',
  },
  {
    title: 'Decomposition: trend, season, residual',
    body: (
      <>
        <p>Before modelling, pull the series apart into parts you can name:</p>
        <Tex block>{String.raw`y_t = \underbrace{T_t}_{\text{trend}} + \underbrace{S_{\text{month}(t)}}_{\text{season}} + \underbrace{R_t}_{\text{residual}}`}</Tex>
        <ol className="lsn-steps">
          <li>Trend: average each month with the 11 around it (half weight on both ends), which cancels the yearly wave.</li>
          <li>Season: subtract the trend, then average what is left for each calendar month.</li>
          <li>Residual: whatever the first two do not explain.</li>
        </ol>
        <p>{`Result: the trend rises about ${f2(DECOMP.slope)} units per month. The season peaks in ${MONTHS[DECOMP.peak]} and bottoms out in ${MONTHS[DECOMP.low]}, a swing of ${f1(DECOMP.seasonRange)} units. The residual spreads about ${f1(DECOMP.residSd)} units, and its biggest value is ${labelOf(DECOMP.spike.t)}: the holiday spike, now sitting alone in the residual where it belongs.`}</p>
        <p>When the wave gets bigger as the level rises, use the multiplicative form (trend × season × residual), or take logs first.</p>
      </>
    ),
    stage: at(3, <TsDecompMovie />),
    takeaway: 'Series = trend + season + residual; the residual holds the surprises.',
  },
  {
    title: 'Stationarity and differencing',
    body: (
      <>
        <p>A series is <b>stationary</b> when its average and spread do not drift over time. Ours is not: the average of the first half is {f1(STAT.raw[0])} and of the second half {f1(STAT.raw[1])}. Many classic models assume stationarity, so we make the series stationary by <b>differencing</b>:</p>
        <ul>
          <li><b>Difference 1</b>, <Tex>{String.raw`y_t - y_{t-1}`}</Tex>: removes the trend. The half averages become {f1(STAT.diff1[0])} and {f1(STAT.diff1[1])}.</li>
          <li><b>Difference 12</b>, <Tex>{String.raw`y_t - y_{t-12}`}</Tex>: compares each month with the same month a year ago, so it removes the yearly wave too. Half averages {f1(STAT.diff12[0])} and {f1(STAT.diff12[1])}: a steady yearly gain, no wave.</li>
        </ul>
        <p>Differencing is cheap and reversible: add the old value back to turn a forecast of the change into a forecast of the level. This is the "I" (integrated) in ARIMA.</p>
      </>
    ),
    stage: at(4, <TsDiffMovie />),
    takeaway: 'Difference away trend and season until the average stops drifting.',
  },
  {
    title: 'Autocorrelation: how a month echoes the past',
    body: (
      <>
        <p>The <b>autocorrelation function</b> (ACF) at lag k is the correlation between the series and itself k months earlier. Each bar is one lag; bars outside the grey band are larger than pure noise would make.</p>
        <p>{`On the raw series the bars start at ${f2(ACFS.raw[0])} and fade slowly, which is just the trend talking. After one difference the trend is gone and a clear shape appears: lag 6 is ${f2(SPIKE12.lag6)} (half a year apart, opposite ends of the wave) and lag 12 is ${f2(SPIKE12.lag12)} (one full year apart, same point of the wave). That spike at 12 is the signature of a yearly season.`}</p>
        <p>{`Use it to choose lags: a spike at 12 says "use the value a year ago". After the 12-month difference the bars are small (lag 1 is ${f2(ACFS.diff12[0])}), so the yearly pattern is mostly gone.`}</p>
      </>
    ),
    stage: at(5, <TsAcfMovie />),
    takeaway: 'A spike at lag 12 in the ACF means a yearly season.',
  },
  {
    title: 'Baselines first',
    body: (
      <>
        <p>Before any real model, three rules of thumb. Each is built from the training months only and scored on the test months with the mean absolute error (MAE):</p>
        <ul>
          <li>{`Naive: repeat the last value forever. MAE ${f1(BASE_ERR.naive)}. It ignores trend and season.`}</li>
          <li>{`Seasonal naive: use the same month last year. MAE ${f1(BASE_ERR.snaive)}. It knows the season but not the growth.`}</li>
          <li>{`Moving average: the mean of the last 12 months. MAE ${f1(BASE_ERR.ma)}. A flat line through the middle of last year.`}</li>
        </ul>
        <p>Any real model has to beat these. If it does not, it is not worth its complexity.</p>
      </>
    ),
    stage: at(6, <TsBaselineMovie />),
    takeaway: 'Naive, seasonal naive and a moving average set the bar to beat.',
  },
  {
    title: 'Exponential smoothing',
    body: (
      <>
        <p>Instead of averaging all months equally, weight recent months more and let old ones fade exponentially:</p>
        <Tex block>{String.raw`\ell_t = \alpha\, y_t + (1-\alpha)\,\ell_{t-1}`}</Tex>
        <p>{`The pills change α. A small α changes slowly and remembers a long past (one-step error inside training ${f1(SES[0].oneStep)} at α = ${SES[0].a}); a large α jumps after every new month (${f1(SES[3].oneStep)} at α = ${SES[3].a}). On the test, the best of these four is α = ${sesBest.a} with error ${f1(sesBest.err)}.`}</p>
        <p>{`But simple smoothing has no trend and no season, so its forecast is a flat line and it cannot do better than a flat line can. That is its limit, and the reason for the next step.`}</p>
      </>
    ),
    stage: at(7, <TsSesMovie />),
    takeaway: 'Exponential smoothing weights recent months more; alone it gives a flat forecast.',
  },
  {
    title: 'Holt-Winters: level, trend and season',
    body: (
      <>
        <p>Holt-Winters keeps three running estimates and updates all three every month, each with its own smoothing weight:</p>
        <ul>
          <li>{`level (α = ${HW_PARAMS.a}): where the series sits now, with the season removed.`}</li>
          <li>{`trend (β = ${HW_PARAMS.b}): how much it grows per month.`}</li>
          <li>{`season (γ = ${HW_PARAMS.g}): twelve numbers, one per calendar month; only the current month's value is refreshed.`}</li>
        </ul>
        <Tex block>{String.raw`\hat y_{t+h} = \ell_t + h\, b_t + s_{\text{month}(t+h)}`}</Tex>
        <p>{`The three weights were picked by trying a small grid and keeping the lowest one-step error inside the training months (${f1(HW.oneStep)}). By the end of year 3 the level is ${f1(hwR.level[NTRAIN - 1])} and the trend ${f2(hwR.trend[NTRAIN - 1])} per month. Forecasting year 4 gives an error of ${f1(HW.err)}, against ${f1(BASE_ERR.snaive)} for seasonal naive.`}</p>
      </>
    ),
    stage: at(8, <TsHwMovie />),
    takeaway: 'Holt-Winters: smoothed level + trend + one season value per month.',
  },
  {
    title: 'AR and ARIMA: predict from your own lags',
    body: (
      <>
        <p>An <b>autoregressive</b> model, AR(p), predicts a value as a weighted sum of its last p values plus a constant. Fitting it is ordinary least squares: each past month is one row, the last p values are the columns.</p>
        <Tex block>{String.raw`z_t = c + \varphi_1 z_{t-1} + \dots + \varphi_p z_{t-p}, \qquad z_t = y_t - y_{t-12}`}</Tex>
        <p>{`Here the model works on the yearly change z (differencing first, which is the "I" in ARIMA = AR + Integrated + Moving average). AR(2) fits a constant of ${f2(ar2.coef[0])} and weights φ1 = ${f2(ar2.coef[1])}, φ2 = ${f2(ar2.coef[2])}, and forecasts year 4 with an error of ${f1(ar2.err)}. AR(3) uses one more lag and its error is ${f1(ar3.err)}: more lags is not automatically better when there are only ${ar3.nRows} training rows.`}</p>
        <p>The <b>residual ACF</b> is the check: if the model caught the structure, the leftover errors should look like noise, with bars inside the grey band. The M in ARIMA adds past forecast errors as extra inputs; the idea stays the same: describe each value through its own history.</p>
      </>
    ),
    stage: at(9, <TsArMovie />),
    takeaway: 'AR fits lags by least squares; check that the residual ACF looks like noise.',
  },
  {
    title: 'The machine-learning approach: lag features',
    body: (
      <>
        <p>Any regression model can forecast once the series is turned into an ordinary table: each month becomes a row whose columns are the last month, two months ago, the same month last year and the calendar month, and the target is that month's sales.</p>
        <p>{`We trained two models on ${FEAT_ROWS.length} such rows. Linear regression reaches an error of ${f1(LIN.err)}. Boosting (${BOOST_ROUNDS} stumps, η = ${BOOST_LR}) is trained on the yearly change instead of the raw sales, because trees cannot extend a rising trend beyond what they saw; it reaches ${f1(BOOST.err)}. Holt-Winters got ${f1(HW.err)}.`}</p>
        <p>With a handful of years of one series the classic methods are hard to beat, as these numbers show. Machine learning shines when you have thousands of series and outside columns (price, promotion, holidays, weather): a single global model learns from all of them.</p>
        <p>To forecast several months ahead, feed each prediction back in as the next "last month", or train one model per horizon.</p>
      </>
    ),
    stage: at(10, <TsMlMovie />),
    takeaway: 'Lag + calendar features turn forecasting into regression; remove the trend for trees.',
  },
  {
    title: 'Walk-forward validation',
    body: (
      <>
        <p>One test year is one verdict, and it could be lucky. <b>Walk-forward</b> (expanding-window) validation repeats the test many times: train on the first {WF_START} months and forecast the next {WF_H}; then train on {WF_START + WF_H} months and forecast the next {WF_H}; and so on. The test is always in the future of its training data, never mixed in.</p>
        <p>{`That gives ${WF.folds.length} errors per method instead of one. Averaged: Holt-Winters ${f1(WF.hwMean)}, seasonal naive ${f1(WF.snMean)}. The worst Holt-Winters fold (training on ${WF.worst.origin} months) had ${f1(WF.worst.hwErr)}, because with two years of data it had little to learn the season from. Use the spread of the folds, not just the average, to judge how stable a method is.`}</p>
        <dl className="lsn-qa"><dt>Expanding or sliding window?</dt><dd>Expanding keeps all history; sliding keeps a fixed length, which suits a series whose behaviour changes over time.</dd></dl>
      </>
    ),
    stage: at(11, <TsWalkMovie />),
    takeaway: 'Walk-forward: repeat train-then-test along the timeline, then average the folds.',
  },
  {
    title: 'Horizon and prediction intervals',
    body: (
      <>
        <p>{`The further ahead you look, the less you know. Rolling Holt-Winters back through the data and measuring each horizon, the typical error (root mean square) is ${f1(HZ.sd[0])} one month ahead and ${f1(HZ.sd[11])} twelve months ahead. It bumps along the way because far horizons have fewer test points (${HZ.counts[0]} at month 1, ${HZ.counts[11]} at month 12).`}</p>
        <p>{`A forecast should say how unsure it is. Take the forecast and add and subtract ${f2(HZ.z)} times the typical error for that horizon: an 80% prediction interval that fans out. Its width is ${f1(HZ.hi[0] - HZ.lo[0])} at month 1 and ${f1(HZ.hi[11] - HZ.lo[11])} at month 12. On the real test year ${HZ.covered} of ${NTEST} months landed inside. Intervals are as good as the error estimate behind them, and ours comes from few points.`}</p>
        <dl className="lsn-qa"><dt>Point forecast or interval?</dt><dd>Plan stock or staffing from the interval, not only the middle: the cost of too little and too much are rarely equal.</dd></dl>
      </>
    ),
    stage: at(12, <TsHorizonMovie />),
    takeaway: 'Error grows with the horizon; show an interval that widens with it.',
  },
  {
    title: 'Metrics, and what to ask in an interview',
    body: (
      <>
        <p>Five common scores, all computed on the same 12 test months for six methods (pills on the figure):</p>
        <ul>
          <li><b>MAE</b>: average size of the miss, in sales units. Easy to explain.</li>
          <li><b>RMSE</b>: squares the misses first, so a few big ones hurt more.</li>
          <li><b>MAPE</b>: error as a percent of the actual. Intuitive, but blows up when actuals are near zero and punishes over-forecasts and under-forecasts unevenly.</li>
          <li><b>sMAPE</b>: error as a percent of the average of actual and forecast, which tames that.</li>
          <li><b>MASE</b>: error divided by what the last-year-repeat rule scores on training ({f1(MASE_SCALE_VALUE)}); under 1 means better than that rule, and it works across series of different sizes.</li>
        </ul>
        <p>{`Here, lowest MAE: ${BEST_BY('MAE')} (${f1(Math.min(...METRICS.map((q) => q.v.MAE)))}); lowest RMSE: ${BEST_BY('RMSE')}. Worked by hand, ${EXAMPLE.label}: actual ${f1(EXAMPLE.a)}, forecast ${f1(EXAMPLE.f)}, error ${f1(EXAMPLE.abs)}, which is ${f1(EXAMPLE.pct)}% of actual. Seasonal naive scores MASE ${f2(m('snaive').v.MASE)} and Holt-Winters ${f2(m('hw').v.MASE)}.`}</p>
        <dl className="lsn-qa"><dt>What is seasonal naive and why use it?</dt><dd>Predict each month with the same month a year ago. It is a strong, free baseline that any model must beat.</dd></dl>
        <dl className="lsn-qa"><dt>How do you validate a forecasting model?</dt><dd>With date-ordered splits and walk-forward folds, never a random split; report the average and the spread of the fold errors.</dd></dl>
        <dl className="lsn-qa"><dt>What does stationary mean and why difference?</dt><dd>Stable mean and spread over time. Differencing removes trend and season so models like ARIMA can learn stable relationships.</dd></dl>
        <dl className="lsn-qa"><dt>What does a spike at lag 12 in the ACF mean?</dt><dd>A yearly season in monthly data: each month resembles the same month a year earlier.</dd></dl>
        <dl className="lsn-qa"><dt>When pick ML over ARIMA or Holt-Winters?</dt><dd>With many related series, many outside features, or non-linear effects. For one short series, classic methods are usually as good and simpler.</dd></dl>
      </>
    ),
    stage: at(13, <TsMetricsMovie />),
    takeaway: 'Score on the future with MAE/RMSE and a scale-free metric like MASE, against baselines.',
  },
];

export default function LcTimeSeriesForecasting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
