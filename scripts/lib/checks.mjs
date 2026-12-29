// Every rule the build enforces. Pure functions over the loaded content, so
// they are easy to test (see checks.test.mjs). The rules come from
// docs/checklist.md; when a rule changes there, change it here too.

/** The comma-separated symbols of one notation entry; commas inside (), [] or {} do not split. */
export function symbolPieces(symbol) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of String(symbol)) {
    if ('([{'.includes(ch)) depth++;
    if (')]}'.includes(ch)) depth--;
    if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  out.push(cur.trim());
  return out.filter(Boolean);
}

export const STATUSES = ['stub', 'draft', 'stable', 'evolving', 'frontier'];
export const CONFIDENCE = ['established', 'likely', 'debated'];

// Section headings every non-stub concept page must contain, in this order.
// "Reality check" is optional; Connections and Sources are generated.
export const REQUIRED_SECTIONS = [
  'Why it exists',
  'Plain-words intuition',
  'Picture',
  'The equation, decoded',
  'What it does in training',
  'Check yourself',
  'Minimal code',
];

// Section headings every non-stub reality check must contain, in this order.
// The confidence line closes the Evidence section.
export const RC_SECTIONS = [
  'What actually happens',
  'Why',
  'The resolving picture',
  'When the textbook claim still holds',
  'Watch out for',
  'Evidence',
];

// Accepted alternative titles, read as the canonical section they stand for.
// Pages about running a trained model describe what the idea does at inference;
// pages about methods for studying a model (interpretability) say what it is used for.
export const SECTION_ALIASES = { 'What it does at inference': 'What it does in training', 'What it is used for': 'What it does in training' };

// Maximum days since last_reviewed, by status. Over the limit is an error for
// fast-moving material and a warning for stable pages.
export const REVIEW_DAYS = { evolving: 183, frontier: 92, stable: 366 };

// A page reaches one of these statuses only through an independent technical
// review, recorded in content/reviews/<id>.md (docs/review-protocol.md).
export const REVIEWED_STATUSES = ['stable', 'evolving', 'frontier'];
export const REVIEW_VERDICTS = ['pass', 'pass after fixes'];
const REVIEW_KINDS = { concept: 'concepts', 'reality check': 'realityChecks', capstone: 'capstones' };

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_REQUIRES = 5;

const asList = (value) => (value == null ? [] : Array.isArray(value) ? value : [value]);

export function daysBetween(a, b) {
  return Math.floor((b.getTime() - a.getTime()) / 86_400_000);
}

export function toDate(value) {
  if (value instanceof Date) return value;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00Z`);
  return null;
}

// Returns the first cycle found in the `requires` graph as a list of ids, or null.
export function findCycle(edges) {
  const state = new Map(); // id -> 'visiting' | 'done'
  const stack = [];
  const visit = (id) => {
    state.set(id, 'visiting');
    stack.push(id);
    for (const next of edges.get(id) ?? []) {
      if (state.get(next) === 'visiting') return [...stack.slice(stack.indexOf(next)), next];
      if (!state.has(next)) {
        const found = visit(next);
        if (found) return found;
      }
    }
    stack.pop();
    state.set(id, 'done');
    return null;
  };
  for (const id of edges.keys()) {
    if (!state.has(id)) {
      const found = visit(id);
      if (found) return found;
    }
  }
  return null;
}

// Concept ids linked from a page body with <C id="..."> (ids or aliases).
export function conceptLinksOf(body) {
  return [...(body ?? '').matchAll(/<C\s+id="([^"]+)"/g)].map((m) => m[1]);
}

// A capstone must link at least this many distinct written concepts.
export const CAPSTONE_MIN_CONCEPTS = 30;

export function headingsOf(body) {
  return [...body.matchAll(/^##[ \t]+(.+?)[ \t]*#*[ \t]*$/gm)].map((m) => m[1].trim());
}

// The text of one `##` section, up to the next `##` heading.
export function sectionText(body, heading) {
  const parts = body.split(/^(?=##[ \t])/m);
  const part = parts.find((x) => headingsOf(x)[0] === heading);
  return part ?? '';
}

// The depth dial hides this section at its default (Intuition), so widgets placed there go unseen.
export const NO_WIDGET_SECTION = 'The equation, decoded';

export function runChecks(content, { today = new Date() } = {}) {
  const errors = [];
  const warnings = [];
  const err = (where, msg) => errors.push(`${where}: ${msg}`);
  const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

  const regionIds = new Set();
  for (const r of asList(content.regions)) {
    if (!r?.id || !ID_PATTERN.test(r.id)) err('content/regions.yaml', `bad region id "${r?.id}"`);
    else if (regionIds.has(r.id)) err('content/regions.yaml', `duplicate region id "${r.id}"`);
    else regionIds.add(r.id);
  }

  const sourceIds = new Set();
  for (const s of asList(content.sources)) {
    if (!s?.id || !ID_PATTERN.test(s.id)) err('content/sources.yaml', `bad source id "${s?.id}"`);
    else if (sourceIds.has(s.id)) err('content/sources.yaml', `duplicate source id "${s.id}"`);
    else sourceIds.add(s.id);
    if (s?.id && (!s.title || !s.year)) err('content/sources.yaml', `source "${s.id}" needs a title and a year`);
  }

  const threadIds = new Set();
  for (const t of content.threads) {
    if (!t.id || t.id !== t._stem) err(t._file, `id "${t.id}" must match the file name "${t._stem}"`);
    if (!t.title || !t.summary) err(t._file, 'needs a title and a summary');
    if (!STATUSES.includes(t.status)) err(t._file, `status must be one of ${STATUSES.join(', ')}`);
    if (t.id) threadIds.add(t.id);
  }

  const checkIds = new Set();
  for (const rc of content.realityChecks) {
    if (!rc.id || rc.id !== rc._stem) err(rc._file, `id "${rc.id}" must match the file name "${rc._stem}"`);
    if (!rc.title || !rc.summary || !rc.claim) err(rc._file, 'needs a title, a summary and a claim');
    if (!CONFIDENCE.includes(rc.confidence)) err(rc._file, `confidence must be one of ${CONFIDENCE.join(', ')}`);
    if (!STATUSES.includes(rc.status)) err(rc._file, `status must be one of ${STATUSES.join(', ')}`);
    for (const s of asList(rc.sources)) if (!sourceIds.has(s)) err(rc._file, `unknown source "${s}"`);
    if (rc.status && rc.status !== 'stub') {
      const headings = headingsOf(rc._body ?? '');
      const missing = RC_SECTIONS.filter((h) => !headings.includes(h));
      if (missing.length) err(rc._file, `missing sections: ${missing.join(', ')}`);
      const seen = headings.filter((h) => RC_SECTIONS.includes(h));
      if (!missing.length && seen.join('|') !== RC_SECTIONS.join('|')) err(rc._file, `sections out of order; expected ${RC_SECTIONS.join(' > ')}`);
      if (asList(rc.sources).length === 0) err(rc._file, 'non-stub reality checks need at least one source');
    }
    // The resolving picture is a picture: a reviewed reality check must show a figure or a widget there.
    if (REVIEWED_STATUSES.includes(rc.status) && !/<(Figure|WidgetFrame)\b/.test(sectionText(rc._body ?? '', 'The resolving picture'))) {
      err(rc._file, '"The resolving picture" needs a figure or a widget before the page can be marked reviewed');
    }
    if (rc.id) checkIds.add(rc.id);
  }

  // Concept ids and aliases share one namespace, so every link resolves to one page.
  const conceptIds = new Set();
  const names = new Map(); // id or alias -> file that claims it
  for (const c of content.concepts) {
    if (!c.id) {
      err(c._file, 'missing id');
      continue;
    }
    for (const name of [c.id, ...asList(c.aliases)]) {
      if (names.has(name)) err(c._file, `"${name}" is already used by ${names.get(name)}`);
      else names.set(name, c._file);
    }
    conceptIds.add(c.id);
  }

  const requiresEdges = new Map();
  const touched = new Set(); // concepts with at least one edge in or out

  for (const c of content.concepts) {
    if (!c.id) continue;
    const where = c._file;
    if (!ID_PATTERN.test(c.id)) err(where, `id "${c.id}" must be kebab-case (a-z, 0-9, hyphens)`);
    if (c.id !== c._stem) err(where, `id "${c.id}" must match the file name "${c._stem}"`);
    for (const field of ['title', 'summary', 'region', 'status']) if (!c[field]) err(where, `missing ${field}`);
    if (c.status && !STATUSES.includes(c.status)) err(where, `status must be one of ${STATUSES.join(', ')}`);
    if (c.region && !regionIds.has(c.region)) err(where, `unknown region "${c.region}"`);
    if (c.region && c._folder !== c.region) err(where, `file must live in content/concepts/${c.region}/`);
    for (const a of asList(c.aliases)) if (!ID_PATTERN.test(String(a))) err(where, `alias "${a}" must be kebab-case`);

    const requires = asList(c.requires);
    requiresEdges.set(c.id, requires.filter((r) => conceptIds.has(r)));
    if (requires.length > MAX_REQUIRES) warn(where, `${requires.length} prerequisites; more than ${MAX_REQUIRES} usually means the concept should be split`);

    const linkFields = ['requires', 'same_idea_as', 'generalizes', 'alternative_to'];
    for (const field of linkFields) {
      for (const target of asList(c[field])) {
        if (target === c.id) err(where, `${field} points to itself`);
        else if (!conceptIds.has(target)) err(where, `${field}: unknown concept "${target}"`);
        else touched.add(c.id).add(target);
      }
    }
    for (const fix of asList(c.fixes)) {
      if (!fix || typeof fix !== 'object' || !fix.node || !fix.problem) {
        err(where, 'each fixes entry needs a node and a problem');
      } else if (!conceptIds.has(fix.node)) {
        err(where, `fixes: unknown concept "${fix.node}"`);
      } else {
        touched.add(c.id).add(fix.node);
      }
    }
    for (const t of asList(c.tension)) if (!checkIds.has(t)) err(where, `tension: unknown reality check "${t}"`);
    for (const t of asList(c.threads)) if (!threadIds.has(t)) err(where, `threads: unknown thread "${t}"`);
    for (const s of asList(c.sources)) if (!sourceIds.has(s)) err(where, `unknown source "${s}"`);

    if (c.status && c.status !== 'stub') {
      const headings = headingsOf(c._body ?? '').map((h) => SECTION_ALIASES[h] ?? h);
      const missing = REQUIRED_SECTIONS.filter((h) => !headings.includes(h));
      if (missing.length) err(where, `missing sections: ${missing.join(', ')}`);
      const order = REQUIRED_SECTIONS.filter((h) => headings.includes(h));
      const seen = headings.filter((h) => REQUIRED_SECTIONS.includes(h));
      if (order.join('|') !== seen.join('|')) err(where, `sections out of order; expected ${REQUIRED_SECTIONS.join(' > ')}`);
      if (asList(c.sources).length === 0) err(where, 'non-stub pages need at least one source');
      if (/<WidgetFrame\b/.test(sectionText(c._body ?? '', NO_WIDGET_SECTION))) err(where, `a widget sits in "${NO_WIDGET_SECTION}", which the default depth hides; move it to a section that depth shows`);
    }

    const reviewed = toDate(c.last_reviewed);
    if (c.status !== 'stub' && !reviewed) err(where, 'last_reviewed must be a date (YYYY-MM-DD)');
    if (reviewed && REVIEW_DAYS[c.status] != null) {
      const age = daysBetween(reviewed, today);
      // A warning, never an error: the calendar must not block a deploy. The weekly
      // review workflow (npm run review) keeps overdue pages in front of a person.
      if (age > REVIEW_DAYS[c.status]) warn(where, `${c.status} page last reviewed ${age} days ago (limit ${REVIEW_DAYS[c.status]}); see npm run review`);
    }
  }

  const cycle = findCycle(requiresEdges);
  if (cycle) errors.push(`requires: cycle ${cycle.join(' -> ')}`);

  if (content.concepts.length > 1) {
    for (const c of content.concepts) {
      if (c.id && !touched.has(c.id)) warn(c._file, 'not linked to any other concept');
    }
  }

  for (const track of content.tracks) {
    const where = track._file;
    if (track.id !== track._stem) err(where, `id "${track.id}" must match the file name "${track._stem}"`);
    if (!track.title || !track.goal) err(where, 'needs a title and a goal');
    const list = asList(track.concepts);
    const position = new Map();
    list.forEach((id, i) => {
      if (!conceptIds.has(id)) err(where, `unknown concept "${id}"`);
      if (position.has(id)) err(where, `"${id}" appears twice`);
      position.set(id, i);
    });
    // A track must never show a concept before one of its own prerequisites.
    for (const id of list) {
      for (const pre of requiresEdges.get(id) ?? []) {
        if (position.has(pre) && position.get(pre) > position.get(id)) {
          err(where, `"${id}" comes before its prerequisite "${pre}"`);
        }
      }
    }
  }
  const trackIds = new Set(content.tracks.map((t) => t.id));
  const conceptStatus = new Map(content.concepts.map((c) => [c.id, c.status]));
  for (const track of content.tracks) {
    for (const e of asList(track.entry)) if (!trackIds.has(e)) err(track._file, `entry: unknown track "${e}"`);
    // A track is reviewed once every concept on it is: its status may not claim more than its pages.
    if (REVIEWED_STATUSES.includes(track.status)) {
      const unreviewed = asList(track.concepts).filter((id) => conceptStatus.has(id) && !REVIEWED_STATUSES.includes(conceptStatus.get(id)));
      if (unreviewed.length) err(track._file, `status "${track.status}" needs every concept reviewed; still unreviewed: ${unreviewed.join(', ')}`);
    }
  }

  // Capstones: long walkthroughs. Their concepts are the <C> links in the body.
  const aliasTarget = new Map();
  for (const c of content.concepts) for (const name of [c.id, ...asList(c.aliases)]) if (c.id) aliasTarget.set(name, c.id);
  const statusOf = new Map(content.concepts.map((c) => [c.id, c.status]));
  for (const cap of asList(content.capstones)) {
    const where = cap._file;
    if (!cap.id || cap.id !== cap._stem) err(where, `id "${cap.id}" must match the file name "${cap._stem}"`);
    if (!cap.title || !cap.summary) err(where, 'needs a title and a summary');
    if (!STATUSES.includes(cap.status)) err(where, `status must be one of ${STATUSES.join(', ')}`);
    if (cap.track && !trackIds.has(cap.track)) err(where, `track: unknown track "${cap.track}"`);
    for (const s of asList(cap.sources)) if (!sourceIds.has(s)) err(where, `unknown source "${s}"`);
    const linked = new Set();
    for (const name of conceptLinksOf(cap._body)) {
      if (!aliasTarget.has(name)) err(where, `links unknown concept "${name}"`);
      else linked.add(aliasTarget.get(name));
    }
    if (cap.status !== 'stub') {
      const written = [...linked].filter((id) => statusOf.get(id) !== 'stub');
      if (written.length < CAPSTONE_MIN_CONCEPTS) {
        err(where, `links ${written.length} written concepts; a capstone needs at least ${CAPSTONE_MIN_CONCEPTS}`);
      }
      if (headingsOf(cap._body).length < 3) err(where, 'needs at least three ## sections');
      if (asList(cap.sources).length === 0) err(where, 'non-stub capstones need at least one source');
      if (!toDate(cap.last_reviewed)) err(where, 'last_reviewed must be a date (YYYY-MM-DD)');
    }
  }

  // Each symbol is defined once. Entries list several symbols separated by
  // commas (pages may use any one of them, see Eq.astro), so every piece is
  // checked, not just the whole string; commas inside brackets do not split.
  // An entry may name pieces it deliberately reuses in `reuses`.
  const seenSymbols = new Map();
  for (const n of asList(content.notation)) {
    if (!n?.symbol || !n.latex || !n.meaning) err('content/notation.yaml', `entry "${n?.symbol}" needs symbol, latex and meaning`);
    if (!n?.symbol) continue;
    const reused = new Set(asList(n.reuses).map(String));
    for (const piece of new Set([String(n.symbol), ...symbolPieces(n.symbol)])) {
      const other = seenSymbols.get(piece);
      if (other && !reused.has(piece) && !other.reuses.has(piece)) {
        err('content/notation.yaml', `"${piece}" is defined twice (in "${other.symbol}" and "${n.symbol}"); give the new meaning its own symbol`);
      }
      if (!other) seenSymbols.set(piece, { symbol: n.symbol, reuses: reused });
    }
    if (n?.introduced_in && !conceptIds.has(n.introduced_in)) {
      err('content/notation.yaml', `"${n.symbol}" introduced_in unknown concept "${n.introduced_in}"`);
    }
  }

  // Independent review records.
  const records = new Map();
  for (const r of asList(content.reviews)) {
    const where = `content/${r._file?.replace(/^content\//, '') ?? 'reviews'}`;
    if (r.page !== r._stem) err(where, `page "${r.page}" must match the file name "${r._stem}"`);
    const list = REVIEW_KINDS[r.kind];
    const target = list && asList(content[list]).find((p) => p.id === r.page);
    if (!list) err(where, `kind must be one of: ${Object.keys(REVIEW_KINDS).join(', ')}`);
    else if (!target) err(where, `no ${r.kind} with id "${r.page}"`);
    if (!REVIEW_VERDICTS.includes(r.verdict)) err(where, `verdict must be one of: ${REVIEW_VERDICTS.join(', ')}`);
    if (!toDate(r.reviewed)) err(where, 'reviewed must be a date (YYYY-MM-DD)');
    if (!r.reviewer) err(where, 'reviewer is required');
    records.set(`${r.kind}:${r.page}`, r);
  }
  for (const [kind, list] of Object.entries(REVIEW_KINDS)) {
    for (const p of asList(content[list])) {
      if (!REVIEWED_STATUSES.includes(p.status)) continue;
      const rec = records.get(`${kind}:${p.id}`);
      if (!rec) err(p._file ?? p.id, `status "${p.status}" needs an independent review record at content/reviews/${p.id}.md`);
      else if (toDate(rec.reviewed) && toDate(p.last_reviewed) && toDate(p.last_reviewed) < toDate(rec.reviewed)) {
        err(p._file ?? p.id, `last_reviewed is earlier than its review record (${rec.reviewed})`);
      }
    }
  }

  return { errors, warnings };
}
