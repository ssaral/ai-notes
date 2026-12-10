// The visual language for figures and widgets: one colour per optimizer, the
// same on every page, plus a short sequence for runs that differ by one knob.
import type { OptimizerId } from './optimizers';

export const OPTIMIZER_COLORS: Record<OptimizerId, string> = {
  gd: '#8a867d',
  momentum: '#e15759',
  nesterov: '#b07aa1',
  adagrad: '#d4a017',
  rmsprop: '#59a14f',
  adam: '#4e79a7',
};

/** Runs that differ by one setting (three learning rates, three batch sizes...). */
export const RUN_COLORS = ['#4e79a7', '#f28e2b', '#e15759', '#59a14f', '#b07aa1', '#9c755f'];
