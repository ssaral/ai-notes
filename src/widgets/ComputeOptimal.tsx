// Compute-optimal calculator: pick a training budget and see the loss of every
// model size you could train with it (an iso-FLOP curve), and where the
// optimum sits. Add an inference load to see the best model shrink. Uses the
// published Chinchilla-style fits (src/lib/scaling.ts).
import { useMemo, useState } from 'react';
import { FITS, loss, optimal, tokensFor, fmtCount, fmtFlops } from '../lib/scaling';
import { RUN_COLORS } from '../lib/palette';

interface Props {
  /** Show the inference-demand panel. */
  inference?: boolean;
}

const W = 340;
const H = 230;
const m = { l: 50, r: 14, t: 10, b: 38 };

function Chart({ title, xs, ys, xMark, yLabel, xLabel }: { title: string; xs: number[]; ys: number[]; xMark: number; yLabel: string; xLabel: string }) {
  const ok = ys.map((y, i) => [xs[i], y]).filter(([, y]) => Number.isFinite(y)) as [number, number][];
  const lx0 = Math.log10(xs[0]);
  const lx1 = Math.log10(xs[xs.length - 1]);
  const yMin = Math.min(...ok.map((p) => p[1]));
  const yMax = Math.min(Math.max(...ok.map((p) => p[1])), yMin * 2.2);
  const sx = (x: number) => m.l + ((Math.log10(x) - lx0) / (lx1 - lx0)) * (W - m.l - m.r);
  const sy = (y: number) => H - m.b - ((Math.min(y, yMax) - yMin) / (yMax - yMin || 1)) * (H - m.t - m.b);
  // Draw only the part of the curve inside the plotted range, so it leaves the frame instead of running flat along the top.
  const d = ok
    .map(([x, y], i) => {
      const inside = y <= yMax;
      const prevInside = i > 0 && ok[i - 1][1] <= yMax;
      return inside ? `${prevInside ? 'L' : 'M'}${sx(x).toFixed(1)} ${sy(y).toFixed(1)}` : '';
    })
    .join('');
  const ticks = [];
  for (let e = Math.ceil(lx0); e <= Math.floor(lx1); e++) ticks.push(10 ** e);
  const yTicks = [yMin, (yMin + yMax) / 2, yMax];
  return (
    <figure className="bse-chart">
      <p className="fig-panel-title">{title}</p>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={title}>
        {yTicks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={sy(t)} y2={sy(t)} className="fig-grid" />
            <text x={m.l - 6} y={sy(t) + 4} textAnchor="end" className="fig-tick">
              {t >= 100 ? fmtFlops(t).replace('×10^', 'e') : t.toFixed(2)}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text key={t} x={sx(t)} y={H - m.b + 16} textAnchor="middle" className="fig-tick">
            {fmtCount(t)}
          </text>
        ))}
        <text x={(m.l + W - m.r) / 2} y={H - 4} textAnchor="middle" className="fig-label">
          {xLabel}
        </text>
        <text x={12} y={(m.t + H - m.b) / 2} textAnchor="middle" className="fig-label" transform={`rotate(-90 12 ${(m.t + H - m.b) / 2})`}>
          {yLabel}
        </text>
        <path d={d} fill="none" stroke={RUN_COLORS[0]} strokeWidth={2.2} />
        <line x1={sx(xMark)} x2={sx(xMark)} y1={m.t} y2={H - m.b} stroke={RUN_COLORS[2]} strokeDasharray="4 3" />
      </svg>
    </figure>
  );
}

export default function ComputeOptimal(props: Props) {
  const [fitId, setFitId] = useState(FITS[0].id);
  const [logC, setLogC] = useState(Math.log10(5.76e23));
  const [logInf, setLogInf] = useState(12);
  const fit = FITS.find((f) => f.id === fitId)!;
  const C = 10 ** logC;
  const opt = optimal(fit, C);
  const Ns = useMemo(() => Array.from({ length: 81 }, (_, i) => opt.N * 10 ** (-2 + (i * 4) / 80)), [opt.N]);
  const iso = Ns.map((N) => loss(fit, N, C / (6 * N)));
  // Same quality as the compute-optimal model, for a smaller or larger model:
  // training compute 6·N·D(N) plus inference compute 2·N per token served.
  const served = props.inference ? 10 ** logInf : 0;
  const total = Ns.map((N) => {
    const D = tokensFor(fit, N, opt.loss);
    return Number.isFinite(D) ? 6 * N * D + 2 * N * served : Infinity;
  });
  let bestI = 0;
  total.forEach((t, i) => {
    if (t < total[bestI]) bestI = i;
  });
  const bestN = Ns[bestI];
  const bestD = tokensFor(fit, bestN, opt.loss);

  return (
    <div className="copt">
      <div className="opt-row">
        <label>
          Training compute <input type="range" min={19} max={26} step={0.05} value={logC} onChange={(e) => setLogC(Number(e.target.value))} />{' '}
          <output>{fmtFlops(C)} FLOPs</output>
        </label>
        <label>
          Fit{' '}
          <select value={fitId} onChange={(e) => setFitId(e.target.value)}>
            {FITS.map((f) => (
              <option key={f.id} value={f.id}>
                {f.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="bse-grid">
        <Chart title="Every model this budget can train" xs={Ns} ys={iso} xMark={opt.N} yLabel="predicted loss" xLabel="parameters N (tokens D = C / 6N)" />
        {props.inference ? (
          <Chart title="Same quality, counting inference" xs={Ns} ys={total} xMark={bestN} yLabel="total FLOPs" xLabel="parameters N" />
        ) : (
          <table className="opt-table">
            <tbody>
              <tr>
                <th scope="row">Best model size</th>
                <td>{fmtCount(opt.N)} parameters</td>
              </tr>
              <tr>
                <th scope="row">Training tokens</th>
                <td>{fmtCount(opt.D)}</td>
              </tr>
              <tr>
                <th scope="row">Tokens per parameter</th>
                <td>{opt.ratio.toFixed(1)}</td>
              </tr>
              <tr>
                <th scope="row">Predicted loss</th>
                <td>{opt.loss.toFixed(3)}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      {props.inference && (
        <>
          <div className="opt-row">
            <label>
              Tokens served after training <input type="range" min={9} max={15} step={0.1} value={logInf} onChange={(e) => setLogInf(Number(e.target.value))} />{' '}
              <output>{fmtCount(served)}</output>
            </label>
          </div>
          <p className="opt-note">
            Compute-optimal: {fmtCount(opt.N)} parameters on {fmtCount(opt.D)} tokens ({opt.ratio.toFixed(0)} per parameter). Cheapest once inference is counted:{' '}
            <strong>
              {fmtCount(bestN)} parameters on {fmtCount(bestD)} tokens ({(bestD / bestN).toFixed(0)} per parameter)
            </strong>
            , same predicted loss.
          </p>
        </>
      )}
      <p className="opt-about">
        Predictions from a fitted law, L = E + A/N^α + B/D^β with C ≈ 6ND. The two fits disagree: the published one implies more tokens per parameter than the
        rule of thumb of 20 that Chinchilla itself followed, and ever more as the budget grows.
      </p>
    </div>
  );
}
