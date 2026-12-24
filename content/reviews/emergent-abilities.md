---
page: emergent-abilities
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "going from 1B to 10B parameters raises per-token accuracy from 0.50" | The worked example quotes accuracies at real-sounding model sizes, but they come from made-up constants (CE = (3×10⁸/N)^0.3). Only the figure caption says the constants are illustrative, so a reader of the prose alone may take 0.50 and 0.71 as measured. | Fixed: the worked example says the constants are illustrative and states the power law. |
| 2 | nit | "per-token accuracy" (worked example, code output, figure legend) | p = exp(−CE) is the geometric-mean probability the model assigns to the correct token. Schaeffer et al. use it as the chance of a correct token. It is not a measured greedy accuracy. The Eq term ("the chance of getting one answer token right") is fine. | Fixed: the worked example says per-token accuracy here means the probability of the right token, e^(−loss). |
| 3 | nit | caption suffix "Computed from the equations on this page." (rendered) | The figure also uses the cross-entropy power law (Nc/N)^α, which is not one of the page's equations. It appears only in the Minimal code and the component. | Fixed: the caption says per-token loss falls as an illustrative power law in model size. |

Sources opened: wei-2022-emergent: arXiv abstract and PDF. Checked: definition (not present in smaller models, present in larger, not predictable by extrapolation); examples include BIG-Bench and GPT-3 arithmetic (few-shot) and chain-of-thought (augmented prompting); near-random until a critical scale. schaeffer-2023-mirage: arXiv PDF. Checked: Sec. 2 model (CE power law, p = exp(−CE), accuracy ≈ p^L, edit distance ≈ L(1−p), independence assumed, with a footnote that it is not exactly true); Sec. 3 InstructGPT/GPT-3 arithmetic, smooth under token edit distance, above chance with more test data; induced emergence in vision (CIFAR100 autoencoders, Omniglot); the authors do not claim models cannot have emergent abilities. kaplan-2020: arXiv abstract, loss as a power law in model size, data and compute, checked.

Checks run: Python block with `python3 -I` from /tmp: all six lines match the comments and the worked example (0.50 → 0.71, ×1.4; 0.0009 → 0.0304, ×32). `metricView(1e9,10)` and `metricView(1e10,10)` via `npx tsx`: fig-note (50% → 71%, 0.1% → 3.0%) matches the dist render. Caption ("three scores", 5- and 10-token exact match, illustrative constants, Schaeffer's argument) matches MetricMirage.astro. Check-yourself 0.9²⁰ = 0.1216 ≈ 12% is correct. Eq terms EM, p_tok and L_ans are registered with matching meanings. The equation states its independence condition. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
