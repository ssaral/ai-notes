// Runs every content rule. Exits with code 1 on any error, so the build fails
// before a broken page can go live. Warnings are printed but do not fail.
import { loadContent } from './lib/content.mjs';
import { runChecks } from './lib/checks.mjs';

let content;
try {
  content = loadContent();
} catch (error) {
  console.error(`✗ ${error.message}`);
  process.exit(1);
}

const { errors, warnings } = runChecks(content);

for (const w of warnings) console.warn(`! ${w}`);
for (const e of errors) console.error(`✗ ${e}`);

const counts = `${content.concepts.length} concepts, ${content.threads.length} threads, ${content.tracks.length} tracks, ${content.realityChecks.length} reality checks, ${content.capstones.length} capstones`;
if (errors.length) {
  console.error(`\nValidation failed: ${errors.length} error(s), ${warnings.length} warning(s) across ${counts}.`);
  process.exit(1);
}
console.log(`✓ Validation passed: ${counts}; ${warnings.length} warning(s).`);
