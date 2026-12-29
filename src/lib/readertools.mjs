// Shared helpers for the reader tools (Phase 9): runnable notebooks,
// flashcard decks and the print view. Plain JavaScript so the node tests in
// scripts/ can import it as well as the Astro pages.

/** Python blocks a reader can run: a concept's Minimal code section, or every block of a capstone. */
export function pythonBlocks(body, kind = 'concept') {
  const section = kind === 'capstone' ? body : body.split(/^## /m).find((s) => s.startsWith('Minimal code'));
  if (!section) return [];
  return [...section.matchAll(/```python\n([\s\S]*?)```/g)]
    .map((m) => m[1].replace(/\s+$/, ''))
    .filter((code) => !code.trimStart().startsWith('# no-run'));
}

/**
 * A Jupyter notebook (nbformat 4) for one page: a title cell with a link back,
 * then one code cell per block. The trailing `# ...` comments the site prints
 * as expected output stay in the cell, so a reader can compare.
 */
export function notebook({ title, summary, url, blocks }) {
  const lines = (text) => text.split('\n').map((l, i, a) => (i < a.length - 1 ? `${l}\n` : l));
  const intro = [
    `# ${title}`,
    '',
    summary,
    '',
    url ? `From AI field notes: ${url}` : 'From AI field notes.',
    '',
    'Each cell is a code block from the page. The comments at the end of a cell show the output the page was built with. The code needs Python 3 and NumPy.',
  ].join('\n');
  return {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: { name: 'python3', display_name: 'Python 3', language: 'python' },
      language_info: { name: 'python' },
    },
    cells: [
      { cell_type: 'markdown', id: 'intro', metadata: {}, source: lines(intro) },
      ...blocks.map((code, i) => ({
        cell_type: 'code',
        id: `block-${i + 1}`,
        metadata: {},
        execution_count: null,
        outputs: [],
        source: lines(code),
      })),
    ],
  };
}

/** The Check yourself questions of a page: each `<details><summary>Q</summary> A </details>` without a class. */
export function checkQuestions(body) {
  const section = body.split(/^## /m).find((s) => s.startsWith('Check yourself'));
  if (!section) return [];
  return [...section.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)].map((m) => ({
    q: m[1].trim(),
    a: m[2].trim(),
  }));
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * Markdown as used in questions and answers, turned into the small HTML that
 * Anki shows: paragraphs, lists, bold, italics, code, links, and math for
 * Anki's built-in MathJax (\( \) and \[ \]). `<C id="x" />` becomes the
 * concept's title through `titleOf`.
 */
export function ankiHtml(md, titleOf = (id) => id) {
  const math = [];
  const keep = (html) => `\u0000${math.push(html) - 1}\u0000`;
  let s = md
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => keep(`\\[${esc(t.trim())}\\]`))
    .replace(/\$([^$\n]+?)\$/g, (_, t) => keep(`\\(${esc(t)}\\)`))
    .replace(/<C\s+id="([^"]+)"\s*\/>/g, (_, id) => keep(`<i>${esc(titleOf(id))}</i>`));
  s = esc(s);
  const inline = (t) =>
    t
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*\w])\*(?=\S)([^*\n]+?)(?<=\S)\*(?!\w)/g, '$1<i>$2</i>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');
  const blocks = s.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const html = blocks
    .map((b) => {
      const ls = b.split('\n');
      if (ls.every((l) => /^\s*[-*] /.test(l))) return `<ul>${ls.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`).join('')}</ul>`;
      if (ls.every((l) => /^\s*\d+\. /.test(l))) return `<ol>${ls.map((l) => `<li>${inline(l.replace(/^\s*\d+\. /, ''))}</li>`).join('')}</ol>`;
      return blocks.length > 1 ? `<p>${inline(ls.join(' '))}</p>` : inline(ls.join(' '));
    })
    .join('');
  // eslint-disable-next-line no-control-regex
  return html.replace(/\u0000(\d+)\u0000/g, (_, i) => math[Number(i)]);
}

/** One field of a tab-separated Anki file: quoted, quotes doubled, no raw newlines or tabs. */
const field = (v) => `"${String(v).replace(/[\t\r\n]+/g, ' ').replace(/"/g, '""')}"`;

/**
 * A plain-text deck Anki imports directly (File > Import, Anki 2.1.55 or
 * later reads the header lines). Columns: front, back, tags, guid. The guid
 * is stable per page and question number, so importing a newer deck updates
 * cards instead of duplicating them.
 */
export function ankiDeck(deck, cards) {
  const head = ['#separator:tab', '#html:true', '#notetype:Basic', `#deck:${deck}`, '#tags column:3', '#guid column:4', '#columns:Front\tBack\tTags\tGUID'];
  return `${[...head, ...cards.map((c) => [c.front, c.back, c.tags.join(' '), c.guid].map(field).join('\t'))].join('\n')}\n`;
}
