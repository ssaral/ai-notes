// Colour-coding macros for equations. Wrap a term as \ta{...} through \tf{...};
// the term takes the matching colour (CSS classes eq-t1 to eq-t6), and the
// <Eq> legend uses the same colours, so each symbol is matched to its meaning.
export const KATEX_MACROS = {
  '\\ta': '\\htmlClass{eq-t1}{#1}',
  '\\tb': '\\htmlClass{eq-t2}{#1}',
  '\\tc': '\\htmlClass{eq-t3}{#1}',
  '\\td': '\\htmlClass{eq-t4}{#1}',
  '\\te': '\\htmlClass{eq-t5}{#1}',
  '\\tf': '\\htmlClass{eq-t6}{#1}',
};

// Only \htmlClass is trusted: it adds a CSS class and nothing else.
export const KATEX_OPTIONS = {
  macros: KATEX_MACROS,
  trust: (context) => context.command === '\\htmlClass',
  strict: false,
  throwOnError: true,
};
