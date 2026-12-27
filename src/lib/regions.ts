// One colour per region, used by the map and its legend. Mid-tone colours,
// chosen to read on both light and dark backgrounds. The full visual language
// is settled in Phase 2; change colours here only.
export const REGION_COLORS: Record<string, string> = {
  'math-toolkit': '#8c8c8c',
  'learning-from-data': '#4e79a7',
  losses: '#f28e2b',
  optimization: '#e15759',
  'neural-networks': '#76b7b2',
  'training-dynamics': '#59a14f',
  'tokenization-data': '#d4b02a',
  attention: '#b07aa1',
  architectures: '#ff9da7',
  'scaling-pretraining': '#9c755f',
  'post-training': '#6b6ecf',
  inference: '#17becf',
  evaluation: '#a6a61e',
  frontier: '#d37295',
  'image-generation': '#b85c1a',
};

export const regionColor = (id: string) => REGION_COLORS[id] ?? '#888888';
