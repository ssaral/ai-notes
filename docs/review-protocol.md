# Technical review protocol

Every written page starts as a `draft`. It becomes `stable`, `evolving` or `frontier` only
after an independent technical review: a reviewer who did not write the page checks it
against its sources, and the author resolves what the reviewer finds. The build enforces
this: a page with one of those statuses needs a record at `content/reviews/<page id>.md`.

## Who reviews

A reviewer who did not write the page: a human expert, or a fresh Claude agent that is
given only the page, the files it imports, the project rules and the sources. The reviewer
never edits the repository; it reports findings, and the author fixes them.

## What the reviewer checks

1. **Claims against sources.** Open every source the page cites (the URLs are in
   `content/sources.yaml`). Every factual claim, number, date and attribution must match
   what the source says. A source that cannot be opened is reported, not guessed.
2. **Numbers by computation.** Run the page's Python block (`python3 -I`), and compare its
   output with the comments and with every number quoted in the text. Check figure
   captions and widget hints against the code that draws them (`src/components/figures/`,
   `src/widgets/`, `src/lib/`), running it with `npx tsx -e` where needed.
3. **Equations symbol by symbol.** Signs, indices, factors of 2, what is summed over;
   every coloured term's symbol and meaning against `content/notation.yaml`.
4. **Correct at the Intuition level.** The plain-words sections may simplify, but must not
   state something false. "Where the analogy breaks" must name a real limit.
5. **Check-yourself answers** are correct and complete.
6. **Copyright.** No quotation of 15 words or more from any source; no close paraphrase of
   a whole passage.
7. **Links.** `requires` are real prerequisites; claims made about linked pages are true.

Style is out of scope unless it makes a statement wrong or misleading.

## Severity

- **error**: false, or contradicted by the cited source; a wrong number or equation.
- **misleading**: literally defensible but likely to leave a reader with a false belief.
- **imprecise**: correct in spirit, but loose where precision is cheap (units, conditions, attribution).
- **nit**: minor; fix if convenient.

A page **passes** with no errors or misleading findings; it **passes after fixes** once the
author has resolved them; it **fails** if it needs rewriting.

## Status after review

- `stable`: settled material that rarely changes (classic maths, long-established methods). Reviewed every 12 months.
- `evolving`: established but still moving (current training practice, recent methods). Every 6 months.
- `frontier`: active research where results change quickly. Every 3 months.

A track takes a reviewed status once every concept on it has one: `stable` if all its pages are stable, otherwise `evolving` (or `frontier` if any page is). The build refuses a reviewed track with an unreviewed concept on it.

## Record format

`content/reviews/<page id>.md`:

```markdown
---
page: adam
kind: concept            # concept | reality check | capstone
reviewed: 2026-12-18     # date the review and its fixes were completed
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes   # pass | pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "…a short quote locating it…" | what is wrong, with the source's evidence | what changed |

Sources opened: kingma-ba-2014 (arXiv abstract and PDF), …
Checks run: Python block (outputs match), figure captions against src/lib/…, …
```

After the fixes, set the page's `status` and `last_reviewed` (the review date or later).
