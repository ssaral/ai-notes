// Classifier playground: train logistic regression, softmax regression or a
// one-hidden-layer MLP on 2D toy data, live in the browser, and watch the
// decision boundary form. Uses the same model code as the static figures
// (src/lib/classifier.ts): full-batch gradient descent with backpropagation.
import { useEffect, useMemo, useRef, useState } from 'react';
import { DATASETS, DOMAIN, CLASS_COLORS, evaluate, initParams, predict, trainStep, type Activation, type ModelSpec, type Params } from '../lib/classifier';

interface Props {
  dataset?: string;
  /** Datasets offered in the menu. */
  datasets?: string[];
  /** Hidden units at first; 0 = a linear model. */
  hidden?: number;
  /** Hidden-unit choices offered; leave out to hide the control. */
  hiddenChoices?: number[];
  activation?: Activation;
  lr?: number;
  /** Offer squared error as an alternative loss (two-class data only). */
  lossChoice?: boolean;
}

const MAX_STEPS = 3000;
const PER_FRAME = 10;
const GRID = 56;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const RGB = CLASS_COLORS.map(hexToRgb);

export default function ClassifierPlayground(props: Props) {
  const offered = props.datasets ?? [props.dataset ?? 'blobs'];
  const [dataId, setDataId] = useState(props.dataset ?? offered[0]);
  const [hidden, setHidden] = useState(props.hidden ?? 0);
  const [activation, setActivation] = useState<Activation>(props.activation ?? 'tanh');
  const [lrExp, setLrExp] = useState(Math.log10(props.lr ?? 0.5));
  const [loss, setLoss] = useState<'ce' | 'mse'>('ce');
  const [seed, setSeed] = useState(3);
  const [running, setRunning] = useState(true);
  const [state, setState] = useState<{ p: Params; step: number; history: [number, number][] } | null>(null);
  const data = DATASETS[dataId] ?? DATASETS.blobs;
  const spec: ModelSpec = useMemo(
    () => ({ hidden, activation, classes: data.classes, loss: data.classes === 2 ? loss : 'ce' }),
    [hidden, activation, data.classes, loss],
  );
  const lr = 10 ** lrExp;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(320);

  // Restart whenever the problem, the model or the learning rate changes, so runs compare from the same start.
  useEffect(() => {
    const p = initParams(spec, seed);
    setState({ p, step: 0, history: [[0, evaluate(spec, p, data.points).loss]] });
    setRunning(true);
  }, [spec, seed, dataId, lrExp]);

  useEffect(() => {
    const ro = new ResizeObserver(() => {
      const w = wrapRef.current?.clientWidth ?? 640;
      setSize(Math.floor(Math.max(240, Math.min(360, w >= 600 ? w / 2 - 12 : w - 4))));
    });
    if (wrapRef.current) ro.observe(wrapRef.current);
    return () => ro.disconnect();
  }, []);

  // Training loop.
  useEffect(() => {
    if (!running || !state) return;
    if (state.step >= MAX_STEPS) {
      setRunning(false);
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const raf = requestAnimationFrame(() => {
      let p = state.p;
      const n = reduce ? MAX_STEPS - state.step : PER_FRAME;
      for (let i = 0; i < n; i++) p = trainStep(spec, p, data.points, lr);
      const step = state.step + n;
      const { loss: l } = evaluate(spec, p, data.points);
      const history = [...state.history, [step, l] as [number, number]];
      setState({ p, step, history });
    });
    return () => cancelAnimationFrame(raf);
  }, [running, state, spec, lr, data]);

  // Draw the decision regions and the data.
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || !state) return;
    const dpr = window.devicePixelRatio || 1;
    cv.width = size * dpr;
    cv.height = size * dpr;
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const [lo, hi] = DOMAIN;
    const cell = size / GRID;
    for (let i = 0; i < GRID; i++) {
      for (let j = 0; j < GRID; j++) {
        const x = lo + ((i + 0.5) / GRID) * (hi - lo);
        const y = hi - ((j + 0.5) / GRID) * (hi - lo);
        const pr = predict(spec, state.p, x, y);
        let r = 0;
        let g = 0;
        let b = 0;
        pr.forEach((q, k) => {
          r += q * RGB[k][0];
          g += q * RGB[k][1];
          b += q * RGB[k][2];
        });
        const conf = Math.max(...pr);
        const strength = 0.12 + 0.4 * ((conf - 1 / pr.length) / (1 - 1 / pr.length));
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${strength.toFixed(3)})`;
        const x0 = Math.round(i * cell);
        const y0 = Math.round(j * cell);
        ctx.fillRect(x0, y0, Math.round((i + 1) * cell) - x0, Math.round((j + 1) * cell) - y0);
      }
    }
    const sx = (v: number) => ((v - lo) / (hi - lo)) * size;
    const sy = (v: number) => size - ((v - lo) / (hi - lo)) * size;
    for (const pt of data.points) {
      ctx.beginPath();
      ctx.arc(sx(pt.x), sy(pt.y), 3.4, 0, 2 * Math.PI);
      ctx.fillStyle = CLASS_COLORS[pt.label];
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.stroke();
    }
  }, [state, size, spec, data]);

  const current = state ? evaluate(spec, state.p, data.points) : { loss: NaN, accuracy: NaN };
  const hist = state?.history ?? [];
  const W = 320;
  const Hh = 200;
  const m = { l: 46, r: 22, t: 10, b: 34 };
  const maxL = Math.max(...hist.map((h) => h[1]), 0.1);
  const px = (s: number) => m.l + (s / MAX_STEPS) * (W - m.l - m.r);
  const py = (l: number) => Hh - m.b - (Math.min(l, maxL) / maxL) * (Hh - m.t - m.b);
  const path = hist.map(([s, l], i) => `${i ? 'L' : 'M'}${px(s).toFixed(1)} ${py(l).toFixed(1)}`).join('');

  return (
    <div className="clf" ref={wrapRef}>
      <div className="bse-grid">
        <figure className="bse-chart">
          <canvas
            ref={canvasRef}
            style={{ width: size, height: size, borderRadius: 6, border: '1px solid var(--border)' }}
            role="img"
            aria-label={`Decision regions of the model on the ${data.title} data`}
          />
          <figcaption className="fig-panel-title">Shading: the predicted class, stronger where the model is more confident.</figcaption>
        </figure>
        <figure className="bse-chart">
          <p className="fig-panel-title">Training loss ({spec.loss === 'mse' ? 'squared error' : 'cross-entropy'})</p>
          <svg viewBox={`0 0 ${W} ${Hh}`} width="100%" role="img" aria-label="Training loss over steps">
            {[0, 0.5, 1].map((k) => (
              <g key={k}>
                <line x1={m.l} x2={W - m.r} y1={py(k * maxL)} y2={py(k * maxL)} className="fig-grid" />
                <text x={m.l - 6} y={py(k * maxL) + 4} textAnchor="end" className="fig-tick">
                  {(k * maxL).toFixed(2)}
                </text>
              </g>
            ))}
            {[0, 1000, 2000, 3000].map((s) => (
              <text key={s} x={px(s)} y={Hh - m.b + 16} textAnchor="middle" className="fig-tick">
                {s.toLocaleString('en')}
              </text>
            ))}
            <text x={(m.l + W - m.r) / 2} y={Hh - 4} textAnchor="middle" className="fig-label">
              gradient-descent step
            </text>
            <path d={path} fill="none" stroke={CLASS_COLORS[0]} strokeWidth={2.2} />
          </svg>
          <p className="opt-note">
            Step {state?.step.toLocaleString('en') ?? 0} · loss {Number.isFinite(current.loss) ? current.loss.toFixed(3) : '—'} · accuracy{' '}
            {Number.isFinite(current.accuracy) ? `${Math.round(current.accuracy * 100)}%` : '—'}
          </p>
        </figure>
      </div>
      <div className="opt-row">
        {offered.length > 1 && (
          <label>
            Data{' '}
            <select value={dataId} onChange={(e) => setDataId(e.target.value)}>
              {offered.map((id) => (
                <option key={id} value={id}>
                  {DATASETS[id].title}
                </option>
              ))}
            </select>
          </label>
        )}
        {props.hiddenChoices && (
          <label>
            Hidden units{' '}
            <select value={hidden} onChange={(e) => setHidden(Number(e.target.value))}>
              {props.hiddenChoices.map((h) => (
                <option key={h} value={h}>
                  {h === 0 ? 'none (a linear model)' : h}
                </option>
              ))}
            </select>
          </label>
        )}
        {props.hiddenChoices && hidden > 0 && (
          <label>
            Activation{' '}
            <select value={activation} onChange={(e) => setActivation(e.target.value as Activation)}>
              <option value="tanh">tanh</option>
              <option value="relu">ReLU</option>
            </select>
          </label>
        )}
        {props.lossChoice && data.classes === 2 && (
          <label>
            Loss{' '}
            <select value={loss} onChange={(e) => setLoss(e.target.value as 'ce' | 'mse')}>
              <option value="ce">cross-entropy</option>
              <option value="mse">squared error</option>
            </select>
          </label>
        )}
        <label>
          Learning rate <input type="range" min={-2} max={0.5} step={0.05} value={lrExp} onChange={(e) => setLrExp(Number(e.target.value))} />{' '}
          <output>{lr.toPrecision(2)}</output>
        </label>
      </div>
      <div className="opt-row">
        <button type="button" onClick={() => setRunning(!running)} disabled={!state || state.step >= MAX_STEPS}>
          {running ? 'Pause' : 'Resume'}
        </button>
        <button type="button" onClick={() => setSeed(seed + 1)}>
          New starting weights
        </button>
      </div>
      <p className="opt-about">{data.about}</p>
      <p className="opt-note">Full-batch gradient descent for up to {MAX_STEPS.toLocaleString('en')} steps, with gradients from backpropagation; the figures on these pages use the same code.</p>
    </div>
  );
}
