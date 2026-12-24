---
page: adafactor
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "matched Adam with momentum (25.9 against 25.6 BLEU for one of them)" | In Table 2 (BLEU with warmup), 25.6 is row (A): Adam with β₁ = 0, i.e. *without* momentum. Adam with momentum is row (B), β₁ = 0.9, at 25.4 (23.1 without warmup). 25.9 is row (N), which is β₁ = 0 with 1 − t^(−0.8) decay and clipping d = 1. In my most specific fetch its "factored" column was not marked, while row (J) was. The factored, momentum-free row is (J): 25.6 with warmup, 22.4 without. The conclusion that the momentum-free variants are comparable to Adam with momentum is right, but this number pair compares the wrong rows. | Fixed: rows J and B of Table 2 with warmup, 25.6 against 25.4 BLEU (checked row by row; the Adafactor note now records rows J, B and H). |
| 2 | error | "with a fast-adapting second moment, updates can be too large" | Shazeer and Stern (Section 5, Table 1) say the reverse. Without momentum, the instability comes from a *slow* second-moment decay (β₂ = 0.999), whose estimate goes out of date, so updates come out too large (25.6 with warmup, 0.1 without). A *fast* decay (β₂ = 0.9) is stable but converges poorly (18.4 / 15.6). Update clipping and the increasing schedule 1 − t^(−0.8) address the slow-decay case. | Fixed: the instability is attributed to a slowly decaying second moment going out of date, as in Section 5. |
| 3 | misleading | "Shazeer and Stern added update clipping to cap the damage" | This sentence sits in the analogy about errors of the factored estimate, so it implies clipping was added for factoring error. The paper motivates clipping by the out-of-date estimate of a slowly decaying β₂ (Section 6). Table 2 shows the same instability in the *unfactored* β₁ = 0 Adam (row A, 0.1 BLEU without warmup), and clipping fixes it there too (row H). | Fixed: the analogy no longer ties clipping to factoring error; clipping's real reason is given in the training bullet, factored or not. |
| 4 | imprecise | "Adafactor keeps only their diagonals' sums" | Shampoo's left statistic is L = Σ G Gᵀ, and its diagonal entry i is the accumulated sum of squares over row i. Adafactor's r_i is a moving average of exactly that row sum, so Adafactor keeps (moving averages of) the diagonals themselves, not sums of the diagonals. | Fixed: "keeps only moving averages of their diagonals, the row and column sums of the squared gradients". |
| 5 | nit | Eq: "\hat{V}_{ij} = …", "(G \circ G)" | The uncoloured letters clash with registered meanings: plain V is the vocabulary size, and plain G is GRPO's group size (G_W is registered only "on the Shampoo page"). CLAUDE.md rule 5 asks for one notation. | Fixed: the estimate is written v̂_ij and the gradient entries g_ij. |
| 6 | nit | "update clipping (if the update's root-mean-square exceeds 1…)" | This is correct for the recommended d = 1, but the paper's rule is Û = U / max(1, RMS(U)/d) with a threshold d. | Fixed: the threshold d is named, with d = 1 the paper's choice. |

Sources opened: shazeer-stern-2018: arXiv PDF (intro memory sentence, Section 3 factored estimator, Sections 4-8, Table 1, Table 2 rows (A)-(P) and Section 9.1, fetched three times to pin down Table 2); kingma-ba-2014: not opened (cited only for Adam itself).

Checks run: Python block with `python3 -I` (all four output lines match the comments; the worked-example numbers 160 vs 6,144, 0.264 vs 0.859, 134,217,728 and 20,480 match). `stateCounts(4096, 16384)` and `factoredError()` from src/lib/variants.ts with npx tsx: counts match the figure caption's ordering, and the rendered fig-note (67.1 million weights, 0.03%) matches. Check-yourself arithmetic is correct (4,194,304; 5,120; 0.12%), and the exactness derivation in answer 2 is correct. Notation: r_row, c_col registered; see finding 5. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
