---
page: expert-capacity
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | caption: "Even a perfectly fair router overflows some experts in every batch" | This holds only near a capacity factor of 1. The figure's own function gives an expected drop of 1.7e-17 at c_cap = 1.25 with 1,024 tokens per expert, and 2.5e-16 at 1.5 with 256, so overflow is practically absent there. | Fixed: "At a capacity factor of 1, even a perfectly fair router overflows some experts in almost every batch". |
| 2 | nit | equation: `c_cap · B · k_act / n_exp` (sources list GShard, text never cites it) | lepikhin-2020-gshard is in the frontmatter but never cited in the text. The k_act factor is GShard's form (2N/(G·E) per group for top-2); Switch's formula has no k because it routes to one expert. | Fixed: the formula is attributed to Switch with GShard's factor for two experts per token (Lepikhin et al., 2020), GShard note extended. |
| 3 | nit | fig-note: "A router that favours some experts drops far more." | CapacityNoise computes only uniform random routing, so the figure does not show this. No number is quoted, so it is not a rule violation, but the claim is not supported where it is made. | Fixed: the unsupported sentence is removed from the fig-note. |

Sources opened: fedus-2021-switch: arXiv PDF (first 100k of 102k characters); checked capacity = (tokens per batch / experts) × capacity factor, static tensor shapes at compile time with dynamic routing, overflow tokens passed on through the residual connection, and that Switch does better at the low factors 1.0 and 1.25. lepikhin-2020-gshard: arXiv PDF (first 100k of 124k characters); checked capacity O(N/E), 2N/(G·E) per group for top-2, overflow passed on through residual connections. deepseek-2024-v3: arXiv PDF; checked that no tokens are dropped in training or in inference, owing to its load balancing and deployment strategies.

Checks run: The Python block (`python3 -I`): output matches the comments exactly. The worked-example numbers (64, 80 and 128 slots; 9.8%, 2.2% and 0.3%) come from it. CapacityNoise: the rendered fig-note (9.8%, 4.9%, 2.5%, 1.2% at c = 1; 2.2% at 1.25 for 16 per expert) agrees with the Minimal code's Monte Carlo (0.098, 0.049, 0.025; 0.022). The exact sum uses binomial marginals, the code a multinomial, and both have the same expectation. randomDropShare(1024, 1.25) = 1.7e-17 and randomDropShare(256, 1.5) = 2.5e-16 via `npx tsx` (used in finding 1). Check-yourself 1.25 × 4,096 × 2 / 64 = 160 is correct. Notation: c_cap, B (tokens, stated), n_exp and k_act match notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
