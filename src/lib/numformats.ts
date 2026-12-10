// Floating-point formats used in training, and exact round-to-nearest-even
// rounding of a number into each. Ranges and precision are computed from the
// bit layout, not typed in. FP8 E4M3 has no infinities and uses its top
// exponent for ordinary numbers (Micikevicius et al., 2022).

export interface Format {
  id: string;
  name: string;
  exp: number; // exponent bits
  man: number; // mantissa (fraction) bits
  /** E4M3: no infinities; only the all-ones pattern is NaN, so the top exponent holds numbers. */
  noInf?: boolean;
}

export const FORMATS: Format[] = [
  { id: 'fp32', name: 'FP32', exp: 8, man: 23 },
  { id: 'bf16', name: 'BF16', exp: 8, man: 7 },
  { id: 'fp16', name: 'FP16', exp: 5, man: 10 },
  { id: 'e4m3', name: 'FP8 E4M3', exp: 4, man: 3, noInf: true },
  { id: 'e5m2', name: 'FP8 E5M2', exp: 5, man: 2 },
];

export function stats(f: Format) {
  const bias = 2 ** (f.exp - 1) - 1;
  const maxExp = f.noInf ? 2 ** f.exp - 1 - bias : 2 ** f.exp - 2 - bias;
  // E4M3's largest value uses mantissa 110 (111 is NaN).
  const maxMan = f.noInf ? 2 - 2 * 2 ** -f.man : 2 - 2 ** -f.man;
  return {
    bits: 1 + f.exp + f.man,
    max: maxMan * 2 ** maxExp,
    minNormal: 2 ** (1 - bias),
    minSubnormal: 2 ** (1 - bias - f.man),
    epsilon: 2 ** -f.man, // gap between 1 and the next number
    digits: (f.man + 1) * Math.log10(2),
  };
}

/** Round x to the nearest representable value (ties to even), with overflow and underflow. */
export function roundTo(f: Format, x: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const s = stats(f);
  const sign = Math.sign(x);
  const a = Math.abs(x);
  const bias = 2 ** (f.exp - 1) - 1;
  let e = Math.floor(Math.log2(a));
  e = Math.max(e, 1 - bias); // subnormals share the smallest exponent
  const step = 2 ** (e - f.man);
  const q = a / step;
  let r = Math.round(q);
  if (Math.abs(q - Math.floor(q) - 0.5) < 1e-12) r = Math.floor(q) % 2 === 0 ? Math.floor(q) : Math.ceil(q);
  const v = r * step;
  if (v > s.max) return f.noInf ? NaN : sign * Infinity;
  return sign * v;
}
