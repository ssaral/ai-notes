// Tests for the reader tools (notebooks, flashcards). Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pythonBlocks, notebook, checkQuestions, ankiHtml, ankiDeck } from '../src/lib/readertools.mjs';
import { loadContent } from './lib/content.mjs';

const body = [
  '## Picture', '', '```python', 'print("not runnable here")', '```', '',
  '## Check yourself', '', '<details>', '<summary>What is $x^2$ at 3?</summary>', '', 'It is **9**; see <C id="mse-loss" />.', '</details>', '',
  '<details class="deeper">', '<summary>An aside</summary>', 'no', '</details>', '',
  '## Minimal code', '', '```python', 'import numpy as np', 'print(np.ones(2))', '# [1. 1.]', '```', '',
  '```python', '# no-run', 'while True: pass', '```', '',
].join('\n');

test('pythonBlocks takes only the Minimal code section, skipping # no-run', () => {
  assert.deepEqual(pythonBlocks(body), ['import numpy as np\nprint(np.ones(2))\n# [1. 1.]']);
  assert.equal(pythonBlocks(body, 'capstone').length, 2);
  assert.deepEqual(pythonBlocks('## Why it exists\n\ntext'), []);
});

test('notebook is valid nbformat 4 with one code cell per block', () => {
  const nb = notebook({ title: 'T', summary: 'S', url: 'https://x.org/concepts/t/', blocks: ['a = 1\nprint(a)', 'print(2)'] });
  assert.equal(nb.nbformat, 4);
  assert.equal(nb.cells.length, 3);
  assert.equal(nb.cells[0].cell_type, 'markdown');
  assert.match(nb.cells[0].source.join(''), /https:\/\/x\.org\/concepts\/t\//);
  assert.deepEqual(nb.cells[1].source, ['a = 1\n', 'print(a)']);
  assert.ok(nb.cells.every((c) => typeof c.id === 'string' && Array.isArray(c.source)));
  assert.deepEqual(nb.cells[2].outputs, []);
});

test('checkQuestions finds plain details in Check yourself only', () => {
  const qs = checkQuestions(body);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].q, 'What is $x^2$ at 3?');
});

test('ankiHtml converts math, concept links and markdown, and escapes HTML', () => {
  assert.equal(ankiHtml('What is $x^2$ at 3?'), 'What is \\(x^2\\) at 3?');
  assert.equal(ankiHtml('It is **9**; see <C id="mse-loss" />.', () => 'Mean squared error'), 'It is <b>9</b>; see <i>Mean squared error</i>.');
  assert.equal(ankiHtml('a < b and $a < b$'), 'a &lt; b and \\(a &lt; b\\)');
  assert.equal(ankiHtml('One.\n\n- x\n- *y*'), '<p>One.</p><ul><li>x</li><li><i>y</i></li></ul>');
  assert.equal(ankiHtml('$$\nE = mc^2\n$$'), '\\[E = mc^2\\]');
  assert.equal(ankiHtml('2 * 3 * 4'), '2 * 3 * 4');
});

test('ankiDeck writes Anki headers and quoted, single-line fields', () => {
  const txt = ankiDeck('Deck::Sub', [{ front: 'Q "one"', back: 'A\nline\ttwo', tags: ['t1', 'page::x'], guid: 'g1' }]);
  const lines = txt.trimEnd().split('\n');
  assert.ok(lines.includes('#separator:tab'));
  assert.ok(lines.includes('#deck:Deck::Sub'));
  assert.ok(lines.includes('#guid column:4'));
  assert.equal(lines.at(-1), '"Q ""one"""\t"A line two"\t"t1 page::x"\t"g1"');
});

test('every written concept page yields flashcards that convert cleanly', () => {
  const content = loadContent();
  const titles = new Map(content.concepts.map((c) => [c.id, c.title]));
  let cards = 0;
  for (const c of content.concepts) {
    if (c.status === 'stub') continue;
    const qs = checkQuestions(c._body);
    assert.ok(qs.length > 0, `${c._file}: no Check yourself questions found`);
    for (const { q, a } of qs) {
      for (const html of [ankiHtml(q, (id) => titles.get(id) ?? id), ankiHtml(a, (id) => titles.get(id) ?? id)]) {
        assert.ok(!/<C\s|\$/.test(html), `${c._file}: unconverted markup in ${html.slice(0, 80)}`);
        assert.ok(!/\u0000/.test(html), `${c._file}: placeholder left in card`);
      }
      cards++;
    }
  }
  assert.ok(cards > 500, `only ${cards} cards`);
});
