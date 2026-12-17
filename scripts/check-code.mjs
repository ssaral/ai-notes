// Runs every Python block in the "Minimal code" section of each written
// concept page, and every Python block in a written capstone, so code on the
// site never silently breaks.
//   npm run check:code             (needs python3 with numpy)
//   npm run check:code -- --show   (also print each block's output)
// A block whose first line is `# no-run` is skipped.
import { spawnSync } from 'node:child_process';
import { loadContent } from './lib/content.mjs';

const show = process.argv.includes('--show');
const content = loadContent();
let ran = 0;
let failed = 0;

for (const c of [...content.concepts, ...content.capstones]) {
  if (c.status === 'stub') continue;
  // Concept pages: the Minimal code section. Capstones: every Python block.
  const section = c._file.startsWith('content/capstones/')
    ? c._body
    : c._body.split(/^## /m).find((s) => s.startsWith('Minimal code'));
  if (!section) continue;
  const blocks = [...section.matchAll(/```python\n([\s\S]*?)```/g)].map((m) => m[1]);
  for (const [i, code] of blocks.entries()) {
    if (code.trimStart().startsWith('# no-run')) continue;
    ran++;
    const res = spawnSync('python3', ['-I', '-c', code], { encoding: 'utf8', timeout: 60_000 });
    const where = `${c._file} (block ${i + 1})`;
    if (res.status !== 0) {
      failed++;
      console.error(`✗ ${where}\n${res.stderr || res.error}`);
    } else if (show) {
      console.log(`── ${where}\n${res.stdout}`);
    }
  }
}

if (failed) {
  console.error(`\n${failed} of ${ran} code blocks failed.`);
  process.exit(1);
}
console.log(`✓ ${ran} code blocks ran without errors.`);
