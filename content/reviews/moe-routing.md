---
page: moe-routing
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "GShard (Lepikhin et al., 2020) and Mixtral (Jiang et al., 2024) use 2 experts per token" | GShard's top-2 gate does not always use the second expert. It dispatches to the second-best expert with probability proportional to its weight g2 (Algorithm 1 tests 2·g2 > rnd), and only if that expert still has capacity. Mixtral always uses 2. | Fixed: GShard picks 2 experts and uses the second with a probability that grows with its weight; Mixtral always uses 2 (GShard note extended). |
| 2 | nit | "This is Mixtral's form: the softmax is taken over the kept logits" | The page presents this as Mixtral's form, set against Switch's. It is also the original form: Shazeer et al. (2017) set the logits outside the top k to −∞ before the softmax. GShard's renormalized top-2 (g_i/(g1+g2) after a softmax over all experts) gives the same weights. | Fixed: "the form of Shazeer et al. (2017) and Mixtral". |
| 3 | nit | "Compute per token is set by k_act, not n_exp." | Only the feed-forward compute depends on k_act alone. The router costs d·n_exp multiply-adds per token, and dispatch work grows with n_exp. The Minimal code itself says "feed-forward compute". | Fixed: "Feed-forward compute per token is set by k_act", with the router's cost growing with n_exp. |
| 4 | nit | "Balancing is part of every recipe: a loss, … or routing biases" | "Every" is unsourced, and the list is not exhaustive. Some routers balance by construction, with no loss, cap or bias. | Fixed: "Most recipes add balancing". |

Sources opened: shazeer-2017-moe: arXiv PDF; checked noisy top-k gating (KeepTopK sets the rest to −∞ before the softmax), the self-reinforcing collapse in Section 4, k = 4 in the main experiments. fedus-2021-switch: arXiv PDF (first 100k of 102k characters); checked softmax over all N experts with the chosen expert's gate multiplying its output, the attribution of the k > 1 conjecture to Shazeer et al., float32 router input with bfloat16 elsewhere. lepikhin-2020-gshard: arXiv PDF (first 100k of 124k characters); checked top-2 gating, renormalization g1/(g1+g2), random dispatch of the second expert. jiang-2024-mixtral: arXiv abstract and PDF; checked G(x) = Softmax(TopK(x·W_g)) with the other logits set to −∞, 8 experts, K = 2. deepseek-2024-v3: arXiv PDF; checked sigmoid affinities normalized over the selected experts (Eqs. 12-15).

Checks run: The Python block (`python3 -I`): all six printed lines match the comments exactly, and the prose numbers (0.421; 0.629 and 0.371; weight 1.0 at k = 1; 25%) come from it. Check-yourself 28 = 8·7/2 is correct. RouterGates via `npx tsx` (routedOutput with the figure's slopes, offsets and values at 4,001 points): top-1 jumps by 0.20 at t = 0.45 and by 1.00 at t = 0.60; top-2 jumps by 0.10 at t = 0.45 and by 0.17 at t = 0.525; the dense 4-way mixture's largest step is 0.0003, so it is smooth. The caption and fig-note match. Right panel as rendered in dist: softmax-then-keep weights 0.19 + 0.34 = 0.53, keep-then-softmax 0.36 + 0.64 = 1, matching the fig-note. Notation: W (applied on the right, one column per output), z (logit), g_e(x), n_exp and k_act all match notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
