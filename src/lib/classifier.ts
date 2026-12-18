// Small classifiers on 2D toy data, shared by the build-time figures and the
// classifier playground: logistic regression, softmax regression and a
// one-hidden-layer MLP, trained by full-batch gradient descent with
// hand-written backpropagation. Every page that shows a decision boundary
// uses these same functions.
import { gaussian, rng } from './optimizers';

export type Point = { x: number; y: number; label: number };

export interface Dataset {
  id: string;
  title: string;
  about: string;
  classes: number;
  points: Point[];
}

export const DOMAIN: [number, number] = [-2.5, 2.5];

function blobs(centers: [number, number][], sd: number, perClass: number, seed: number): Point[] {
  const g = gaussian(seed);
  const out: Point[] = [];
  centers.forEach(([cx, cy], label) => {
    for (let i = 0; i < perClass; i++) out.push({ x: cx + sd * g(), y: cy + sd * g(), label });
  });
  return out;
}

function makeDatasets(): Record<string, Dataset> {
  const xor: Point[] = [];
  const gx = gaussian(11);
  for (const [cx, cy] of [
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ] as [number, number][]) {
    for (let i = 0; i < 40; i++) xor.push({ x: cx + 0.35 * gx(), y: cy + 0.35 * gx(), label: cx * cy > 0 ? 0 : 1 });
  }
  const circle: Point[] = [];
  const u = rng(21);
  for (let i = 0; i < 160; i++) {
    const inner = i < 80;
    const r = inner ? 0.75 * Math.sqrt(u()) : 1.3 + 0.5 * u();
    const a = 2 * Math.PI * u();
    circle.push({ x: r * Math.cos(a), y: r * Math.sin(a), label: inner ? 0 : 1 });
  }
  const spiral: Point[] = [];
  const gs = gaussian(31);
  for (let c = 0; c < 2; c++) {
    for (let i = 0; i < 90; i++) {
      const t = (i / 90) * 3.2 + 0.4;
      const r = 0.6 * t;
      const a = t * 1.9 + c * Math.PI;
      spiral.push({ x: r * Math.cos(a) + 0.08 * gs(), y: r * Math.sin(a) + 0.08 * gs(), label: c });
    }
  }
  return {
    blobs: {
      id: 'blobs',
      title: 'Two clusters',
      about: 'Two overlapping groups that a straight line separates fairly well.',
      classes: 2,
      points: blobs(
        [
          [-0.9, -0.6],
          [0.9, 0.6],
        ],
        0.6,
        80,
        1,
      ),
    },
    three: {
      id: 'three',
      title: 'Three clusters',
      about: 'Three groups: one score per class, turned into probabilities by softmax.',
      classes: 3,
      points: blobs(
        [
          [0, 1.3],
          [-1.15, -0.65],
          [1.15, -0.65],
        ],
        0.5,
        60,
        2,
      ),
    },
    xor: { id: 'xor', title: 'XOR', about: 'Opposite corners share a class: no single straight line can separate them.', classes: 2, points: xor },
    circle: { id: 'circle', title: 'Circle', about: 'One class inside, the other around it: the boundary has to bend all the way round.', classes: 2, points: circle },
    spiral: { id: 'spiral', title: 'Spiral', about: 'Two interleaved spirals, each just under one turn: a straight line fails, a few hidden units are enough.', classes: 2, points: spiral },
  };
}

export const DATASETS = makeDatasets();

export type Activation = 'tanh' | 'relu';

export interface ModelSpec {
  /** 0 hidden units = a linear model (logistic or softmax regression). */
  hidden: number;
  activation: Activation;
  classes: number;
  /** Binary models only: 'mse' trains the sigmoid output with squared error. */
  loss?: 'ce' | 'mse';
}

export interface Params {
  W1: number[][]; // [hidden][2]
  b1: number[];
  W2: number[][]; // [outputs][inputs to the output layer]
  b2: number[];
}

const outputsOf = (s: ModelSpec) => (s.classes === 2 ? 1 : s.classes);

export function initParams(spec: ModelSpec, seed = 3): Params {
  const g = gaussian(seed);
  const H = spec.hidden;
  const inOut = H > 0 ? H : 2;
  const scale1 = spec.activation === 'relu' ? Math.sqrt(2 / 2) : Math.sqrt(1 / 2);
  return {
    W1: Array.from({ length: H }, () => [g() * scale1, g() * scale1]),
    b1: Array.from({ length: H }, () => (spec.activation === 'relu' ? 0.1 : 0)),
    W2: Array.from({ length: outputsOf(spec) }, () => Array.from({ length: inOut }, () => g() * Math.sqrt(1 / inOut))),
    b2: Array.from({ length: outputsOf(spec) }, () => 0),
  };
}

const act = (a: Activation, z: number) => (a === 'tanh' ? Math.tanh(z) : Math.max(0, z));
const actGrad = (a: Activation, z: number, h: number) => (a === 'tanh' ? 1 - h * h : z > 0 ? 1 : 0);
export const sigmoid = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));

/** Class probabilities for one input. */
export function predict(spec: ModelSpec, p: Params, x: number, y: number): number[] {
  const hid = spec.hidden > 0 ? p.W1.map((w, j) => act(spec.activation, w[0] * x + w[1] * y + p.b1[j])) : [x, y];
  const logits = p.W2.map((w, k) => w.reduce((s, wi, i) => s + wi * hid[i], p.b2[k]));
  if (spec.classes === 2) {
    const q = sigmoid(logits[0]);
    return [1 - q, q];
  }
  const m = Math.max(...logits);
  const e = logits.map((l) => Math.exp(l - m));
  const s = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / s);
}

/** Mean loss and accuracy over the data. */
export function evaluate(spec: ModelSpec, p: Params, data: Point[]) {
  let loss = 0;
  let correct = 0;
  for (const pt of data) {
    const pr = predict(spec, p, pt.x, pt.y);
    if (spec.loss === 'mse') loss += (pr[1] - pt.label) ** 2;
    else loss -= Math.log(Math.max(pr[pt.label], 1e-12));
    if (pr.indexOf(Math.max(...pr)) === pt.label) correct++;
  }
  return { loss: loss / data.length, accuracy: correct / data.length };
}

/**
 * One full-batch gradient-descent step, with the gradients computed by
 * backpropagation. For cross-entropy, the gradient at the logits is simply
 * (predicted probability − one-hot target), for sigmoid and softmax alike.
 */
export function trainStep(spec: ModelSpec, p: Params, data: Point[], lr: number): Params {
  const H = spec.hidden;
  const K = outputsOf(spec);
  const inOut = H > 0 ? H : 2;
  const gW1 = Array.from({ length: H }, () => [0, 0]);
  const gb1 = new Array(H).fill(0);
  const gW2 = Array.from({ length: K }, () => new Array(inOut).fill(0));
  const gb2 = new Array(K).fill(0);
  for (const pt of data) {
    // forward
    const z1 = p.W1.map((w, j) => w[0] * pt.x + w[1] * pt.y + p.b1[j]);
    const hid = H > 0 ? z1.map((z) => act(spec.activation, z)) : [pt.x, pt.y];
    const logits = p.W2.map((w, k) => w.reduce((s, wi, i) => s + wi * hid[i], p.b2[k]));
    // backward: gradient of the loss with respect to the logits
    let dz2: number[];
    if (spec.classes === 2) {
      const q = sigmoid(logits[0]);
      dz2 = spec.loss === 'mse' ? [2 * (q - pt.label) * q * (1 - q)] : [q - pt.label];
    } else {
      const m = Math.max(...logits);
      const e = logits.map((l) => Math.exp(l - m));
      const s = e.reduce((a, b) => a + b, 0);
      dz2 = e.map((v, k) => v / s - (k === pt.label ? 1 : 0));
    }
    for (let k = 0; k < K; k++) {
      gb2[k] += dz2[k];
      for (let i = 0; i < inOut; i++) gW2[k][i] += dz2[k] * hid[i];
    }
    if (H > 0) {
      for (let j = 0; j < H; j++) {
        let dh = 0;
        for (let k = 0; k < K; k++) dh += dz2[k] * p.W2[k][j];
        const dz1 = dh * actGrad(spec.activation, z1[j], hid[j]);
        gb1[j] += dz1;
        gW1[j][0] += dz1 * pt.x;
        gW1[j][1] += dz1 * pt.y;
      }
    }
  }
  const n = data.length;
  return {
    W1: p.W1.map((w, j) => [w[0] - (lr * gW1[j][0]) / n, w[1] - (lr * gW1[j][1]) / n]),
    b1: p.b1.map((b, j) => b - (lr * gb1[j]) / n),
    W2: p.W2.map((w, k) => w.map((wi, i) => wi - (lr * gW2[k][i]) / n)),
    b2: p.b2.map((b, k) => b - (lr * gb2[k]) / n),
  };
}

export function train(spec: ModelSpec, data: Point[], lr: number, steps: number, seed = 3) {
  let p = initParams(spec, seed);
  for (let t = 0; t < steps; t++) p = trainStep(spec, p, data, lr);
  return p;
}

/** Class colours, the same in every figure and widget. */
export const CLASS_COLORS = ['#4e79a7', '#f28e2b', '#59a14f'];
