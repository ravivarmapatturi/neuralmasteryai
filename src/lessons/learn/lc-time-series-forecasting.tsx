import type { ReactNode } from 'react';
import LessonShell, { type LessonStep } from '../LessonShell';
import Tex from '../Tex';
import { DecompMovie, ForecastMovie, LeakMovie } from '../three/learn/TsHouse3D';
import { LEAK, MAE, REG_W } from '../three/learn/tsHouses';

const f1 = (v: number) => v.toFixed(1);
const FLOW = ['Order matters', 'Baselines', 'Trend + season', 'Smoothing', 'Splitting by time'];
const at = (i: number, movie: ReactNode) => (
  <div className="lsn-flow">
    <ol className="lsn-rail" aria-label="Time series flow">
      {FLOW.map((f, k) => <li key={f} data-state={k < i ? 'done' : k === i ? 'now' : 'todo'}><span>{k + 1}</span>{f}</li>)}
    </ol>
    {movie}
  </div>
);

const STEPS: LessonStep[] = [
  {
    title: 'What time-series forecasting is',
    body: (
      <>
        <p className="lsn-definition"><b>Time-series forecasting</b> predicts future values of a quantity measured over time (sales, demand, temperature, traffic) from its own past, and sometimes from other series, by modelling patterns such as <b>trend</b>, <b>seasonality</b> and short-term dependence.</p>
        <p><b>In plain words:</b> the order of the data now matters. Next month is related to this month and to the same month last year, and we can only learn from the past to predict the future.</p>
        <p>Our running example: the agency's new listings per month for 6 years. The first 5 years (blue) are used to build each forecast; the last 12 months (yellow area) are held back to check it.</p>
      </>
    ),
    stage: at(0, <ForecastMovie start="naive" />),
    takeaway: 'Time order matters: learn from the past, test on the future.',
  },
  {
    title: 'Start with dumb baselines',
    body: (
      <>
        <p>Before any model, try the simplest guesses and measure the <b>mean absolute error</b> (MAE) on the 12 held-out months:</p>
        <ul>
          <li>{`Naive: repeat the last month forever. MAE ${f1(MAE.naive)}.`}</li>
          <li>{`Moving average: the average of the last 12 months. MAE ${f1(MAE.ma)}.`}</li>
          <li>{`Seasonal naive: repeat the same month from last year. MAE ${f1(MAE.snaive)}: it knows spring is busy.`}</li>
        </ul>
        <p>Any real model must beat these. Surprisingly often, in practice, it does not.</p>
      </>
    ),
    stage: at(1, <ForecastMovie start="snaive" />),
    takeaway: 'Baselines first; seasonal naive is hard to beat.',
  },
  {
    title: 'Trend plus season',
    body: (
      <>
        <p>Pull the series apart into pieces you can name:</p>
        <Tex block>{String.raw`y_t = \underbrace{\text{trend}_t}_{\text{slow growth}} + \underbrace{\text{season}_{\text{month}(t)}}_{\text{same each year}} + \text{noise}_t`}</Tex>
        <p>{`Fit it as a regression with a straight line in time plus one effect per month. The trend is +${REG_W[1].toFixed(2)} listings per month; the season (bars) peaks in late spring and dips in winter. Extending both 12 months forward gives MAE ${f1(MAE.reg)}, the best of all methods here.`}</p>
        <p>This is the idea behind classic decomposition and models like Prophet; ARIMA models instead capture how each month depends on the previous ones and on past errors.</p>
      </>
    ),
    stage: at(2, <DecompMovie />),
    takeaway: 'Decompose into trend + season + noise, then extend the pieces.',
  },
  {
    title: 'Exponential smoothing: Holt-Winters',
    body: (
      <>
        <p>Holt-Winters keeps three running estimates and updates them every month: the current <b>level</b>, the <b>trend</b>, and a <b>seasonal</b> offset for each month. Each update blends the new observation with the old estimate, so recent months count more and old ones fade away exponentially.</p>
        <p>{`With fixed smoothing weights, it reaches MAE ${f1(MAE.hw)}, close to the regression. Its advantage: it adapts when the trend or season slowly changes, where a fixed regression would not.`}</p>
        <p>For many related series (thousands of products) and with outside information (prices, holidays), gradient-boosted trees on lag features or neural forecasters often take over.</p>
      </>
    ),
    stage: at(3, <ForecastMovie start="hw" />),
    takeaway: 'Holt-Winters: exponentially weighted level + trend + season.',
  },
  {
    title: 'Split by time, never at random',
    body: (
      <>
        <p>{`Choose 12 test months at random instead of the last 12, and a model can "predict" each one by averaging the months on either side, including months from its future. It reports an error of ${f1(LEAK.random)}, three times better than the honest naive forecast (${f1(LEAK.honest)}), but it could never work in real life: the future is not available when you forecast.`}</p>
        <p>Always split by date, and for model selection use <b>walk-forward validation</b>: train on months 1–36, test on 37–48; train on 1–48, test on 49–60; and so on.</p>
        <dl className="lsn-qa"><dt>Why not shuffle a time series?</dt><dd>It leaks the future into training and makes errors look far smaller than they will be.</dd></dl>
        <dl className="lsn-qa"><dt>What is seasonal naive?</dt><dd>Predict each period with the value from the same period one season ago; a strong baseline.</dd></dl>
        <dl className="lsn-qa"><dt>How is a time series decomposed?</dt><dd>Into trend, seasonal and residual components, additively or multiplicatively.</dd></dl>
      </>
    ),
    stage: at(4, <LeakMovie />),
    takeaway: 'Test on the future only: date splits and walk-forward validation.',
  },
];

export default function LcTimeSeriesForecasting({ next }: { next?: { href?: string; label: string } }) {
  return <LessonShell steps={STEPS} next={next} />;
}
