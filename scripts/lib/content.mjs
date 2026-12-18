// Loads everything under content/ into plain objects, with no Astro involved,
// so the validator and the graph builder run fast and on their own.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { load } from 'js-yaml';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CONTENT = path.join(ROOT, 'content');

// Recursively list files with one of the given extensions. Names starting
// with "_" are skipped, so drafts or partials can sit beside real content.
function listFiles(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, exts));
    else if (exts.includes(path.extname(entry.name))) out.push(full);
  }
  return out.sort();
}

export function parseFrontmatter(text, file) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n([\s\S]*))?$/);
  if (!match) throw new Error(`${rel(file)}: missing frontmatter block (--- ... ---) at the top`);
  let data;
  try {
    data = load(match[1]) ?? {};
  } catch (err) {
    throw new Error(`${rel(file)}: frontmatter is not valid YAML: ${err.message}`);
  }
  return { data, body: match[2] ?? '' };
}

function readYaml(file) {
  try {
    return load(fs.readFileSync(file, 'utf8')) ?? [];
  } catch (err) {
    throw new Error(`${rel(file)}: not valid YAML: ${err.message}`);
  }
}

export function rel(file) {
  return path.relative(ROOT, file);
}

function loadPages(dir) {
  return listFiles(dir, ['.mdx', '.md']).map((file) => {
    const { data, body } = parseFrontmatter(fs.readFileSync(file, 'utf8'), file);
    return {
      ...data,
      _file: rel(file),
      _stem: path.basename(file, path.extname(file)),
      _folder: path.basename(path.dirname(file)),
      _body: body,
    };
  });
}

export function loadContent(contentDir = CONTENT) {
  const tracks = listFiles(path.join(contentDir, 'tracks'), ['.yaml', '.yml']).map((file) => ({
    ...readYaml(file),
    _file: rel(file),
    _stem: path.basename(file, path.extname(file)),
  }));
  return {
    regions: readYaml(path.join(contentDir, 'regions.yaml')),
    notation: readYaml(path.join(contentDir, 'notation.yaml')),
    sources: readYaml(path.join(contentDir, 'sources.yaml')),
    concepts: loadPages(path.join(contentDir, 'concepts')),
    threads: loadPages(path.join(contentDir, 'threads')),
    realityChecks: loadPages(path.join(contentDir, 'reality-checks')),
    capstones: loadPages(path.join(contentDir, 'capstones')),
    // One record per independent technical review (content/reviews/<page id>.md).
    reviews: loadPages(path.join(contentDir, 'reviews')),
    tracks,
  };
}
