// Prints the review queue: overdue pages, pages due soon, and drafts awaiting
// their first technical review.
//   npm run review
//   npm run review -- --markdown --out review.md   (what the weekly workflow posts)
//   npm run review -- --today 2027-06-01            (look ahead)
import fs from 'node:fs';
import { loadContent } from './lib/content.mjs';
import { reviewQueue, reviewMarkdown } from './lib/review.mjs';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const today = opt('--today') ? new Date(`${opt('--today')}T00:00:00Z`) : new Date();
const rows = reviewQueue(loadContent(), { today });
const site = process.env.SITE_URL ?? '';

if (args.includes('--markdown')) {
  const md = reviewMarkdown(rows, { today, site });
  if (opt('--out')) fs.writeFileSync(opt('--out'), md);
  else process.stdout.write(md);
} else {
  const count = (s) => rows.filter((r) => r.state === s).length;
  for (const r of rows.filter((x) => x.state === 'overdue' || x.state === 'due soon')) {
    console.log(`${r.state.padEnd(9)} ${r.due}  ${r.kind.padEnd(13)} ${r.id}`);
  }
  console.log(`${count('overdue')} overdue, ${count('due soon')} due within 30 days, ${count('awaiting first review')} awaiting first review, ${count('up to date')} up to date.`);
}
// Exit code 0 always: the queue is information, not a failure.
