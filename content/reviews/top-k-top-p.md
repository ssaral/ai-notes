---
page: top-k-top-p
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "found nucleus sampling closest to human text among the methods they compared" | True only on some measures. Holtzman et al. report nucleus closest in perplexity (13.13 vs human 12.38) and highest in HUSE (0.97). On repetition, top-k 640 matches human exactly (0.28%) and pure sampling is 0.22%, against nucleus 0.36%. On the Zipf fit the paper says pure sampling is closest, followed by nucleus. | Scoped to what Holtzman et al. measured (HUSE and perplexity closest to human text among the methods they compared). |
| 2 | imprecise | "\tc{V}^{(p)} = \text{smallest top-ranked set with}" (equation term V) | notation.yaml defines V as the vocabulary size, an integer. Here V^(p) is a set of tokens, and the term's meaning ("the kept part of the vocabulary") does not match the registry. The page also writes the cutoffs as p and k in the prose and as p_top and k_top in the equation. | The kept set is now \mathcal{S}, uncoloured, and the V^(p) term was removed from the legend. |
| 3 | imprecise | "the kept tokens all become a little more likely" | Not "a little" in the page's own example. In the uncertain distribution, top-k (k = 5) keeps 51.6% of the probability, so each kept token becomes 1.94 times as likely. | Now states the factor: each kept token's probability is divided by the kept probability mass. |
| 4 | nit | "so 3% of the time it still samples from 39 alternatives" | That is the upper bound. After renormalization the 39 alternatives get (their mass) / (0.97 + their mass), which is below 3% unless the top 40 hold all the probability. | Now "up to 3%". |
| 5 | nit | "When one act is a runaway favourite, top-p keeps only it" | This holds only if the favourite has at least p (90%) of the vote. The page's own figure has a 87% favourite, and top-p keeps 2. | Now "when one act holds at least 90% of the votes, top-p keeps only it". |

Sources opened: holtzman-2020: arXiv PDF. Nucleus defined as the smallest set with cumulative probability at least p. The Figure 9 caption says p is usually in [0.9, 1); the main comparison uses p = 0.95. Table 1 gives, for human / pure sampling / top-k 640 / nucleus 0.95: perplexity 12.38 / 22.73 / 13.82 / 13.13, repetition 0.28 / 0.22 / 0.28 / 0.36%, HUSE – / 0.67 / 0.94 / 0.97. The Zipf text says pure sampling is closest, then nucleus. Sec. 3.3 / 6.2: temperature before top-k is "commonly done". fan-2018: arXiv PDF ("We randomly sample from the k = 10 most likely candidates", with a temperature tuned per model). Also opened to check the Deeper claim: Hugging Face transformers `generation/utils.py` (main), whose `_get_logits_processor` appends Temperature, then TopK, then TopP when sampling.

Checks run: Python block with `python3 -I` from /tmp: [0.531 0.292 0.177], "5 7", "0.865 2 0.977" and "0.119 11 0.516", all matching the comments, the worked example and the caption (87% → 2 kept; 12% → 11 of 12 kept; top-5 holds 51.6%). TruncationCompare via npx tsx (softmaxT, topK, topP from src/lib/inference.ts): confident top-k 5, top-p 2; uncertain top-k 5, top-p 11. This matches the caption. Equation checked against notation.yaml (finding 2).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
