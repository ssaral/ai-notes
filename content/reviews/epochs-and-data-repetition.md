---
page: epochs-and-data-repetition
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "In Muennighoff et al.'s study a 44-epoch run diverged" | The paper does not say that a single 44-epoch run's loss blew up. Section 6 describes the models trained for 44 epochs (plural, "not depicted") as "failing models where loss increases midway through training", and only the Figure 4 caption uses the word "diverge", for "too many epochs" in general. | Now "models trained for 44 epochs failed, their loss rising midway through training" (the same correction made on the data-repetition reality check). |
| 2 | imprecise | EffectiveData `kind="data"`, caption "a fit, not measurements" | With kind="data" the rendered caption appends "Published specifications or measurements; sources in the caption", which contradicts the page's own "a fit, not measurements". The curve is the site's code evaluating a published formula. | EffectiveData now uses kind="computed" here and on the data-repetition reality check. |
| 3 | nit | "Each extra pass is worth $e^{-1/15.39} \approx 0.94$" | 0.94 is not printed by the Minimal code or the figure, and the brief requires every number in the prose to be computed. (The value is right: e^(−1/15.39) = 0.937.) | The code now prints 0.937. |
| 4 | nit | "Smaller, trusted sources were repeated." | Books2 (55B tokens, the second-largest source) was seen only 0.43 times (Table 2.2), so being smaller is not what decided it. Brown et al. say they sampled the datasets they judged higher quality more often. | Now "Sources judged higher quality were repeated; the large crawl and Books2 were seen less than once". |
| 5 | nit | "repeated 0.1% of the data 100 times and an 800M-parameter model" | Correct, but leaves out the condition that gives the result its force: the other 90% of training tokens stayed unique (Hernandez et al. abstract). | Added "while the other 90% of tokens stayed unique". |

Sources opened: muennighoff-2023-data-constrained: arXiv PDF (Eq. 5, D' = U_D + U_D R*_D (1 − e^(−R_D/R*_D)), with R_D = D/U_D − 1; fitted R*_D ≈ 15.39 and R*_N ≈ 5.31 in Appendix A; up to 9B parameters and 900B tokens in the abstract, 8.7B in the body; up to 4 epochs give negligible loss change; extra compute should go to epochs rather than parameters; the Figure 4 caption says runs "diverge if too many epochs are used"; Section 6 calls the 44-epoch models "failing models where loss increases midway through training"; Figure 1 says 40 epochs is worthless); hernandez-2022-repeated-data: arXiv abstract (0.1% of data repeated 100 times degrades an 800M model to the performance of a 400M one, with 90% of tokens still unique); xue-2023-token-crisis: arXiv abstract (repeating data for more epochs causes overfitting and multi-epoch degradation); brown-2020-gpt3: arXiv PDF Table 2.2 (all five rows match GPT3_SOURCES in src/lib/datapipe.ts: 410B/60%/0.44, 19B/22%/2.9, 12B/8%/1.9, 55B/8%/0.43, 3B/3%/3.4); hoffmann-2022: arXiv PDF (the scaling runs were "all … trained on less than an epoch of data", although Chinchilla itself saw MassiveWeb 1.24 times and Wikipedia 3.4 times, Table A1).

Checks run: Python block with `python3 -I` from /tmp: all eight printed lines match the comments, and every number in the worked example and Check-yourself comes from them (1.97, 3.73, 6.62, 10.58; 0.39 and 0.08 as the last-epoch worth at 16 and 40; 0.527 at epoch 34; 0.069 / 0.995). EffectiveData.astro uses the same formula with R* = 15.39. Its rendered fig-note in dist ("4 epochs: 3.7 (93%) … ceiling 16.4 … 0.97 … 0.39 … 0.08") matches the code and the paper, and 93% supports the "about 7%" in Check-yourself. The Eq terms U_D, R*_D and R_D match the registry entry `U_D, R_D, R*_D`, and D' → `D` is consistent. The geometric-series answer is right: successive increments have ratio e^(−1/R*), and they sum to R*. No quotation of 15 or more words from a source.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
