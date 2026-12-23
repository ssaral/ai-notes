---
page: sinusoidal-positional-encoding
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "schemes that act on the attention scores instead keep position out of the values" | The linked page's founding scheme does not keep position out of the values. Shaw et al. (2018) add a learned relative vector a^V to the values as well as to the keys (their Eq. 3), and relative-position.mdx says so itself. Only score-bias schemes (T5, ALiBi) and RoPE leave the values without position. | Narrowed to schemes that only adjust the scores (T5, ALiBi) or rotate queries and keys (RoPE). |
| 2 | imprecise | "but that does not make a model work on longer sequences" | The claim is correct, but neither of the page's sources supports it. Vaswani et al. only hoped the encoding would extrapolate. The evidence that it does not is Press et al. (press-2022-alibi): the sinusoidal model "cannot extrapolate to more than a few dozen tokens beyond L" (they also report the perplexity degrading). | The bullet now cites Press et al. (2021): a sinusoidal model could not extrapolate more than a few dozen tokens past its training length; press-2022-alibi added to sources and its note extended. |
| 3 | imprecise | "Replaced in most current models by rotary embeddings" | No source on the page supports this. It is fair for current open-weight decoder LLMs (Llama, per touvron-2023-llama and dubey-2024-llama3), but "most current models" is broad and uncited. | Now "most current open-weight language models, Llama among them", citing Touvron et al. and Dubey et al. |
| 4 | nit | "the model learns to use different directions for each" | This is stated as a fact but has no source. Vaswani et al. do not show it. | Now "can learn to use different directions". |
| 5 | nit | Caption: "the dot product … depends only on how far apart they are" | The lower panel plots PE(0)·PE(k) only (`sinusoidSimilarity` fixes the first position at 0), although its legend says PE(p)·PE(p + k). The claim is true (the Python block checks it), but the figure does not show it. | Caption now says the lower panel is plotted from position 0 and is the same from any starting position. |
| 6 | nit | aliases: "absolute-positional-encoding" | Learned position embeddings are absolute too, so a `<C id="absolute-positional-encoding" />` link would wrongly point only to the sinusoidal page. | absolute-positional-encoding alias dropped. |

Sources opened: vaswani-2017: arXiv PDF; checked Section 3.5 (formula, wavelengths 2π to 10000·2π, the relative-offset and extrapolation motivation, encoding added to embeddings) and Table 3 row (E) (learned positions: 4.92 PPL / 25.7 BLEU against base 4.92 / 25.8, "nearly identical"). openai-gpt2-code: the repo page plus raw src/model.py; checked that `wpe` is a learned [n_ctx, n_embd] variable added to `wte` lookups. Not a page source, but used for one finding: press-2022-alibi (arXiv PDF): sinusoidal models extrapolate only a few dozen tokens beyond the training length.

Checks run: Python block with `python3 -I` from /tmp. It printed 6.3 47117 / 32.0 / [30.9 22.4 13.9] / True, which matches every comment and the worked example (2π ≈ 6.3, ≈ 47,000, 32, 30.9, 22.4, 13.9). Ran `sinusoid` and `sinusoidSimilarity` from src/lib/transformer.ts with `npx tsx`: the fig-note values are 32.0 / 30.9 / 22.4 / 13.9. PE(10)·PE(18) = PE(100)·PE(108) = 22.413912, so the result depends only on the distance. The curve rises locally at many k (6, 11, 12, 17, …), so "falls with distance, but not smoothly" is right, and its minimum on 0–128 is 9.08, inside yDomain [0, 32]. The heatmap code matches the caption (64 × 64, sin on even dimensions and cos on odd, fast pairs on the left). I checked the equation against Vaswani's Section 3.5 and against notation.yaml (PE(pos) and d are both registered). The Deeper angle-addition claim is right: (sin(a+b), cos(a+b)) is (sin a, cos a) rotated by −b. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
