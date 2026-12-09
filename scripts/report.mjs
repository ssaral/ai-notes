// Skeleton review report: the numbers behind the Phase 1 gate ("map reviewed
// for gaps and duplicates"). Prints markdown; `--out <file>` also writes it.
//   npm run report
//   npm run report -- --out docs/skeleton-report.md
import fs from 'node:fs';
import { loadContent } from './lib/content.mjs';

const asList = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const content = loadContent();
const concepts = content.concepts;
const byId = new Map(concepts.map((c) => [c.id, c]));
const regions = content.regions;
const lines = [];
const out = (s = '') => lines.push(s);

// Edges
const requires = new Map(concepts.map((c) => [c.id, asList(c.requires)]));
const dependents = new Map(concepts.map((c) => [c.id, []]));
for (const [id, reqs] of requires) for (const r of reqs) dependents.get(r)?.push(id);
const edgeCounts = { requires: 0, fixes: 0, same_idea_as: 0, generalizes: 0, alternative_to: 0, tension: 0 };
for (const c of concepts) {
  for (const k of Object.keys(edgeCounts)) edgeCounts[k] += asList(c[k]).length;
}

// Depth: length of the longest prerequisite chain ending at each concept.
const depth = new Map();
const chainPrev = new Map();
const depthOf = (id) => {
  if (depth.has(id)) return depth.get(id);
  let best = 0;
  let prev = null;
  for (const r of requires.get(id) ?? []) {
    const d = depthOf(r) + 1;
    if (d > best) [best, prev] = [d, r];
  }
  depth.set(id, best);
  chainPrev.set(id, prev);
  return best;
};
concepts.forEach((c) => depthOf(c.id));
const chainTo = (id) => {
  const chain = [];
  for (let cur = id; cur; cur = chainPrev.get(cur)) chain.unshift(cur);
  return chain;
};

// Possible duplicates: titles or summaries sharing most of their content words.
const STOP = new Set('a an and the of to in for on with by from as is are be it its or that this their into at'.split(' '));
const words = (s) => new Set(String(s).toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const jaccard = (a, b) => {
  const inter = [...a].filter((x) => b.has(x)).length;
  return inter / (a.size + b.size - inter || 1);
};
const dupes = [];
for (let i = 0; i < concepts.length; i++) {
  for (let j = i + 1; j < concepts.length; j++) {
    const a = concepts[i];
    const b = concepts[j];
    const t = jaccard(words(a.title), words(b.title));
    const s = jaccard(words(a.summary), words(b.summary));
    if (t >= 0.6 || s >= 0.45) dupes.push([a.id, b.id, Math.max(t, s)]);
  }
}
dupes.sort((x, y) => y[2] - x[2]);

out('# Skeleton review report');
out();
out(`${concepts.length} concepts, ${content.threads.length} threads, ${content.tracks.length} tracks, ${content.realityChecks.length} reality checks.`);
out(`Edges: ${Object.entries(edgeCounts).map(([k, v]) => `${v} ${k}`).join(', ')}.`);
out();

out('## Concepts by region');
out();
out('| # | Region | Concepts | Written | Roots (no prerequisites) |');
out('| --- | --- | --- | --- | --- |');
for (const r of regions) {
  const cs = concepts.filter((c) => c.region === r.id);
  const roots = cs.filter((c) => asList(c.requires).length === 0).map((c) => c.id);
  const written = cs.filter((c) => c.status !== 'stub').length;
  out(`| ${r.number} | ${r.title} | ${cs.length} | ${written} | ${roots.join(', ') || '—'} |`);
}
out();

out('## Most depended-on concepts');
out();
out('Concepts that the most other concepts list in `requires`. These pages carry the most weight and should be written early.');
out();
out('| Concept | Required by |');
out('| --- | --- |');
[...dependents.entries()]
  .sort((a, b) => b[1].length - a[1].length)
  .slice(0, 15)
  .forEach(([id, deps]) => out(`| ${byId.get(id).title} (\`${id}\`) | ${deps.length} |`));
out();

out('## Deepest concepts');
out();
out('The longest prerequisite chains: how many steps a reader needs from a root to reach the concept.');
out();
[...depth.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 5)
  .forEach(([id, d]) => out(`- **${byId.get(id).title}** (depth ${d}): ${chainTo(id).join(' → ')}`));
out();

const leaves = concepts.filter((c) => (dependents.get(c.id) ?? []).length === 0);
out('## Leaves');
out();
out(`${leaves.length} concepts are not a prerequisite of anything yet. Most are fine endpoints; a foundational concept here suggests a missing edge.`);
out();
for (const r of regions) {
  const ls = leaves.filter((c) => c.region === r.id).map((c) => `\`${c.id}\``);
  if (ls.length) out(`- **${r.title}:** ${ls.join(', ')}`);
}
out();

out('## Threads');
out();
out('| Thread | Concepts |');
out('| --- | --- |');
for (const t of content.threads) {
  const members = concepts.filter((c) => asList(c.threads).includes(t.id));
  out(`| ${t.title} | ${members.length} |`);
}
out();

out('## Tracks');
out();
for (const t of content.tracks) out(`- **${t.title}:** ${asList(t.concepts).length} concepts`);
out();

out('## Possible duplicates');
out();
if (dupes.length === 0) out('None found.');
else {
  out('Pairs whose titles or summaries share most of their words. Check each: merge, sharpen the summaries, or link them with an edge.');
  out();
  for (const [a, b, score] of dupes.slice(0, 25)) out(`- \`${a}\` and \`${b}\` (${Math.round(score * 100)}% overlap)`);
}
out();

const text = lines.join('\n');
console.log(text);
const at = process.argv.indexOf('--out');
if (at > -1 && process.argv[at + 1]) fs.writeFileSync(process.argv[at + 1], `${text}\n`);
