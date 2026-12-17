// Models of training systems shared by the training-at-scale figures and
// widgets: the roofline, pipeline schedules, loss scaling against FP16's
// range, checkpointing memory, context-parallel load balance, MoE capacity,
// FP8 block scaling and the size of one μP update.

import { roundTo, FORMATS } from './numformats';
import { gaussian, rng } from './optimizers';

// ---------------------------------------------------------------------------
// GPUs (dense BF16 tensor-core peak; NVIDIA product pages)

export interface Gpu {
  id: string;
  name: string;
  peakTflops: number; // dense BF16
  bwTBs: number; // HBM bandwidth, TB/s
  memGB: number;
}

export const GPUS: Gpu[] = [
  { id: 'h100', name: 'H100 SXM', peakTflops: 989, bwTBs: 3.35, memGB: 80 },
  { id: 'a100', name: 'A100 80GB SXM', peakTflops: 312, bwTBs: 2.039, memGB: 80 },
];

/** Roofline: attainable TFLOP/s at arithmetic intensity I (FLOPs per byte). */
export const roofline = (g: Gpu, I: number) => Math.min(g.peakTflops, g.bwTBs * I);

/** The intensity at which a chip stops being memory-bound. */
export const ridge = (g: Gpu) => g.peakTflops / g.bwTBs;

/** FLOPs per byte of an (m × k) by (k × n) matrix multiply, reading both inputs and writing the output once. */
export const matmulIntensity = (m: number, k: number, n: number, bytes = 2) => (2 * m * k * n) / (bytes * (m * k + k * n + m * n));

// ---------------------------------------------------------------------------
// Pipeline schedules. Forward takes 1 time unit per micro-batch per stage,
// backward 2. Each stage runs its operations in a fixed order and starts each
// one as soon as the stage is free and its input has arrived.

export type Schedule = 'gpipe' | '1f1b';
export interface PipeOp {
  stage: number;
  mb: number;
  kind: 'F' | 'B';
  start: number;
  end: number;
}

export function pipelineSchedule(p: number, m: number, kind: Schedule) {
  const order: { kind: 'F' | 'B'; mb: number }[][] = [];
  for (let s = 0; s < p; s++) {
    const ops: { kind: 'F' | 'B'; mb: number }[] = [];
    if (kind === 'gpipe') {
      for (let j = 0; j < m; j++) ops.push({ kind: 'F', mb: j });
      for (let j = 0; j < m; j++) ops.push({ kind: 'B', mb: j });
    } else {
      const warm = Math.min(p - s - 1, m);
      let f = 0;
      let b = 0;
      for (; f < warm; f++) ops.push({ kind: 'F', mb: f });
      while (b < m) {
        if (f < m) ops.push({ kind: 'F', mb: f++ });
        ops.push({ kind: 'B', mb: b++ });
      }
    }
    order.push(ops);
  }
  const doneF = Array.from({ length: p }, () => new Array(m).fill(Infinity));
  const doneB = Array.from({ length: p }, () => new Array(m).fill(Infinity));
  const free = new Array(p).fill(0);
  const idx = new Array(p).fill(0);
  const out: PipeOp[] = [];
  let progress = true;
  while (progress) {
    progress = false;
    for (let s = 0; s < p; s++) {
      while (idx[s] < order[s].length) {
        const op = order[s][idx[s]];
        const ready = op.kind === 'F' ? (s === 0 ? 0 : doneF[s - 1][op.mb]) : Math.max(doneF[s][op.mb], s === p - 1 ? 0 : doneB[s + 1][op.mb]);
        if (!Number.isFinite(ready)) break;
        const start = Math.max(free[s], ready);
        const end = start + (op.kind === 'F' ? 1 : 2);
        (op.kind === 'F' ? doneF : doneB)[s][op.mb] = end;
        free[s] = end;
        out.push({ stage: s, mb: op.mb, kind: op.kind, start, end });
        idx[s]++;
        progress = true;
      }
    }
  }
  const total = Math.max(...free);
  const busy = p * m * 3;
  // Peak number of micro-batches whose activations a stage holds (forward done, backward not yet).
  const peakInFlight = Array.from({ length: p }, (_, s) => {
    const ev = out.filter((o) => o.stage === s).flatMap((o) => (o.kind === 'F' ? [[o.end, 1]] : [[o.end, -1]]));
    ev.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    let cur = 0;
    let peak = 0;
    for (const [, d] of ev) {
      cur += d;
      peak = Math.max(peak, cur);
    }
    return peak;
  });
  return { ops: out, total, idleFraction: 1 - busy / (p * total), peakInFlight };
}

/** Idle share of a pipeline's timeline: (p − 1)/(m + p − 1). */
export const bubbleFraction = (p: number, m: number) => (p - 1) / (m + p - 1);

// ---------------------------------------------------------------------------
// Loss scaling. Gradient magnitudes spread over many orders of magnitude
// (an illustrative log-normal); FP16 flushes the tiny ones to zero and
// overflows the huge ones.

const FP16 = FORMATS.find((f) => f.id === 'fp16')!;

/** Standard normal quantile (Acklam's approximation), for deterministic samples. */
function normInv(p: number) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q = p < 0.5 ? p : 1 - p;
  let x: number;
  if (q < 0.02425) {
    const r = Math.sqrt(-2 * Math.log(q));
    x = (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  } else {
    const r = q - 0.5;
    const s = r * r;
    x = ((((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r) / (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
    return p < 0.5 ? x : -x;
  }
  return p < 0.5 ? -x : x;
}

/** log10 of 2,000 gradient magnitudes, spread as N(mu, sd) in log10 space. */
export function gradientLog10(mu = -6, sd = 1.5, n = 2000) {
  return Array.from({ length: n }, (_, i) => mu + sd * normInv((i + 0.5) / n));
}

/** What happens to each gradient in FP16 after multiplying by the loss scale. */
export function lossScaleOutcome(log10s: number[], scale: number) {
  let zero = 0;
  let overflow = 0;
  let relErr = 0;
  for (const l of log10s) {
    const v = 10 ** l * scale;
    const r = roundTo(FP16, v);
    if (r === 0) zero++;
    else if (!Number.isFinite(r)) overflow++;
    else relErr += Math.abs(r - v) / v;
  }
  const kept = log10s.length - zero - overflow;
  return { zero: zero / log10s.length, overflow: overflow / log10s.length, meanRelErr: kept ? relErr / kept : 0 };
}

// ---------------------------------------------------------------------------
// Activation checkpointing: keep activations only at k segment boundaries,
// recompute one segment at a time in the backward pass.

export const checkpointMemory = (layers: number, segments: number) => segments + Math.ceil(layers / segments);

// ---------------------------------------------------------------------------
// Context parallelism with a causal mask: how much attention work each rank
// does when the sequence is split into contiguous chunks or into 2·n chunks
// paired from both ends (as in Llama 3).

export function causalWorkPerRank(ranks: number, tokens = 4096, zigzag = false): number[] {
  const chunks = zigzag ? 2 * ranks : ranks;
  const size = tokens / chunks;
  // Work of a query chunk c under a causal mask: sum over its rows of (row index + 1).
  const work = (c: number) => {
    const a = c * size;
    return size * a + (size * (size + 1)) / 2;
  };
  const total = (tokens * (tokens + 1)) / 2;
  return Array.from({ length: ranks }, (_, r) => (zigzag ? work(r) + work(chunks - 1 - r) : work(r)) / total);
}

// ---------------------------------------------------------------------------
// MoE capacity: tokens routed to experts; each expert takes at most
// capacity = factor × tokens / experts; the rest are dropped.

export function droppedFraction(factor: number, skew: number, experts = 8, tokens = 4096, trials = 50, seed = 3) {
  const u = rng(seed);
  // Router popularity: expert e gets weight exp(skew · z_e) with fixed z.
  const z = Array.from({ length: experts }, (_, e) => (e - (experts - 1) / 2) / ((experts - 1) / 2));
  const w = z.map((v) => Math.exp(skew * v));
  const W = w.reduce((a, b) => a + b, 0);
  const cum = w.map((_, i) => w.slice(0, i + 1).reduce((a, b) => a + b, 0) / W);
  const cap = Math.floor((factor * tokens) / experts);
  let dropped = 0;
  for (let t = 0; t < trials; t++) {
    const load = new Array(experts).fill(0);
    for (let i = 0; i < tokens; i++) {
      const x = u();
      load[cum.findIndex((c) => x <= c)]++;
    }
    dropped += load.reduce((s, l) => s + Math.max(0, l - cap), 0);
  }
  return dropped / (trials * tokens);
}

// ---------------------------------------------------------------------------
// FP8 E4M3 quantization of a tensor with one outlier: one scale for the whole
// tensor vs one scale per block of 128 values.

const E4M3 = FORMATS.find((f) => f.id === 'e4m3')!;

export function fp8BlockError(outlier: number, blockSize: number, n = 1024, seed = 5) {
  const g = gaussian(seed);
  const x = Array.from({ length: n }, () => g() * 0.01);
  const at = 17;
  x[at] = outlier;
  const max = 448;
  let err = 0;
  let ref = 0;
  let zeros = 0;
  for (let start = 0; start < n; start += blockSize) {
    const block = x.slice(start, start + blockSize);
    const s = Math.max(...block.map(Math.abs)) / max; // the block's largest value maps to E4M3's max
    block.forEach((v, i) => {
      if (start + i === at) return; // judge the ordinary values, not the outlier
      const q = roundTo(E4M3, v / s) * s;
      if (q === 0) zeros++;
      err += (q - v) ** 2;
      ref += v * v;
    });
  }
  return { relRmsError: Math.sqrt(err / ref), zeroFraction: zeros / (n - 1) };
}

// ---------------------------------------------------------------------------
// μP: how much one Adam step changes a hidden layer's output, as width grows.
// Adam's first step moves each weight by ±lr, so the output of a width-d
// layer moves by about lr · d · mean|x|.

export function oneStepChange(width: number, mup: boolean, lr = 1e-3, baseWidth = 256, seed = 11) {
  const g = gaussian(seed + width);
  const x = Array.from({ length: width }, () => g());
  const eta = mup ? (lr * baseWidth) / width : lr;
  // Gradient of a loss w.r.t. W is outer(delta, x); Adam's first update is eta · sign(delta_i · x_j).
  // The change in output i is eta · sign(delta_i) · sum_j |x_j|.
  const change = eta * x.reduce((s, v) => s + Math.abs(v), 0);
  // The output itself, with weights of variance 1/width: about the size of |x| / sqrt(width) · sqrt(width).
  const output = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / width);
  return change / output;
}
