// The review queue: which pages need a person's attention, and when.
// Drafts wait for their first technical review; reviewed pages (stable,
// evolving, frontier) come due on the cadence in REVIEW_DAYS. Used by
// `npm run review` and the weekly review workflow.
import { REVIEW_DAYS, daysBetween, toDate } from './checks.mjs';

const DAY = 86_400_000;

/** Every non-stub page with its review state, most urgent first. */
export function reviewQueue(content, { today = new Date(), soon = 30 } = {}) {
  const pages = [
    ...content.concepts.map((p) => ({ ...p, kind: 'concept', url: `/concepts/${p.id}/` })),
    ...content.realityChecks.map((p) => ({ ...p, kind: 'reality check', url: `/reality-checks/${p.id}/` })),
    ...content.capstones.map((p) => ({ ...p, kind: 'capstone', url: `/capstones/${p.id}/` })),
  ].filter((p) => p.status && p.status !== 'stub');

  const rows = pages.map((p) => {
    const reviewed = toDate(p.last_reviewed);
    const limit = REVIEW_DAYS[p.status];
    if (limit == null || !reviewed) {
      return { id: p.id, title: p.title, kind: p.kind, url: p.url, status: p.status, reviewed: p.last_reviewed ?? null, due: null, daysLeft: null, state: 'awaiting first review', age: reviewed ? daysBetween(reviewed, today) : null };
    }
    const due = new Date(reviewed.getTime() + limit * DAY);
    const daysLeft = daysBetween(today, due);
    const state = daysLeft < 0 ? 'overdue' : daysLeft <= soon ? 'due soon' : 'up to date';
    return { id: p.id, title: p.title, kind: p.kind, url: p.url, status: p.status, reviewed: reviewed.toISOString().slice(0, 10), due: due.toISOString().slice(0, 10), daysLeft, state, age: daysBetween(reviewed, today) };
  });

  const rank = { overdue: 0, 'due soon': 1, 'awaiting first review': 2, 'up to date': 3 };
  return rows.sort((a, b) => rank[a.state] - rank[b.state] || (a.daysLeft ?? 0) - (b.daysLeft ?? 0) || (b.age ?? 0) - (a.age ?? 0) || a.id.localeCompare(b.id));
}

/** Markdown for the review issue and the console. */
export function reviewMarkdown(rows, { today = new Date(), site = '', maxRows = 150 } = {}) {
  const count = (s) => rows.filter((r) => r.state === s).length;
  const link = (r) => (site ? `[${r.title}](${site.replace(/\/$/, '')}${r.url})` : r.title);
  const out = [];
  out.push(`# Review queue, ${today.toISOString().slice(0, 10)}`);
  out.push('');
  out.push(`${count('overdue')} overdue, ${count('due soon')} due within 30 days, ${count('awaiting first review')} drafts awaiting their first technical review, ${count('up to date')} up to date.`);
  const section = (state, heading, cols, cells) => {
    const list = rows.filter((r) => r.state === state);
    if (!list.length) return;
    out.push('', `## ${heading}`, '', `| ${cols.join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`);
    for (const r of list.slice(0, maxRows)) out.push(`| ${cells(r).join(' | ')} |`);
    if (list.length > maxRows) out.push('', `…and ${list.length - maxRows} more; run \`npm run review\` for the full list.`);
  };
  section('overdue', 'Overdue', ['Page', 'Kind', 'Status', 'Last reviewed', 'Due', 'Days late'], (r) => [link(r), r.kind, r.status, r.reviewed, r.due, String(-r.daysLeft)]);
  section('due soon', 'Due within 30 days', ['Page', 'Kind', 'Status', 'Last reviewed', 'Due', 'Days left'], (r) => [link(r), r.kind, r.status, r.reviewed, r.due, String(r.daysLeft)]);
  section('awaiting first review', 'Drafts awaiting their first technical review (oldest first)', ['Page', 'Kind', 'Written or last edited'], (r) => [link(r), r.kind, r.reviewed ?? 'no date']);
  out.push('', 'Review cadence: stable pages every 12 months, evolving every 6, frontier every 3. A review that changes nothing still updates `last_reviewed`.');
  return out.join('\n') + '\n';
}
