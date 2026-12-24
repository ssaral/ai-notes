---
page: encoder-decoder-models
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "dropping three spans of a 16-word sentence" | The Minimal code's sentence, "the quick brown fox jumps over the lazy dog while the cat sleeps on the warm mat", has 17 words (`len(...split())` = 17). The number is not printed by the code. | Fixed: "a 17-word sentence", and the code prints the word count. |
| 2 | imprecise | "train the model to output the sentinels followed by the dropped tokens" | In T5 the target also ends with a final sentinel: Figure 2's target is "<X> for inviting <Y> last <Z>". So a 512-token text gives a target of 104 tokens, not 103 (26 spans + 1 + 77), plus EOS. The same omission affects the figure's Target panel and bars, the Minimal code, and Check-yourself 1 (201, not 200). | Fixed: the closing sentinel is added to the description, the Minimal code, spanLengths, the figure's Target panel and bars (104), and Check-yourself 1 (201). |
| 3 | imprecise | "did best on all tasks, ahead of decoder-only and prefix language models" | Accurate as quoted from Sec. 3.2.4, but the comparison was at equal compute: the encoder-decoder had about twice the parameters (2P) of the decoder-only and prefix LMs (P), and a parameter-shared encoder-decoder (P parameters) did nearly as well. Without this, readers may take it as a per-parameter win. | Fixed: the comparison is described as at equal compute, with twice the parameters, and the shared-weight version doing nearly as well (T5 note extended). |
| 4 | nit | (SpanCorruption.astro header comment) "a 24-word example" | The figure's sentence has 22 words. The comment is not rendered, so readers do not see it. | Fixed: the comment says 22 words. |

Sources opened: raffel-2020-t5: arXiv PDF, both halves. Checked: C4 "about 750 GB" (Sec. 2.2), with 745GB in Table 8; the Figure 2 span-corruption example, whose target ends with a final sentinel <Z>; Sec. 3.2.4, "For all tasks, the encoder-decoder architecture with the denoising objective performed best", where the encoder-decoder has 2P parameters at the same cost M as the P-parameter decoder-only; span settings 15% and mean length 3; the remark that shorter targets make training more efficient; 11B parameters; the "translate English to German: That is good." → "Das ist gut." example; and the "sst2 sentence:" prefix with target "positive" (Appendix D.7). vaswani-2017: bibliography note (cross-attention takes keys and values from the encoder output).

Checks run: Python block with `python3 -I`. Outputs match the comments and the worked example's strings and lengths (461/103, 77 in 26 spans). SpanCorruption.astro against `spanLengths(512)` = {noise 77, spans 26, input 461, target 103} and `spanMask(22, 4, 2, 5)`. Rendered Input/Target panels in dist/ are consistent with the caption (two spans). 103/512 ≈ 0.20, so "a fifth" holds. Check-yourself 1 arithmetic is correct under the page's own convention (see #2). Counted words with Python (see #1). Notation: enc(·) and P(·) are registered; y_t is the target token at output position t, compatible with the registry.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
