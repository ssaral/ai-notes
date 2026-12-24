---
page: alibi
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Press et al. report faster training than the sinusoidal baseline." | At the same training length ALiBi is not faster. Press et al. Table 1 and the Figure 2 caption put the speed difference within 1% in training and 3% at inference, with "no runtime penalty" and 0–0.7% more memory. The 11% speed and memory gain in the abstract comes from training on 1,024 tokens instead of 2,048 and still matching the 2,048 model's perplexity. Calling ALiBi intrinsically "cheap" and "faster" will mislead the reader. Why it exists ("while training 11% faster and with 11% less memory") invites the same misreading. | Fixed: the Cheap bullet says ALiBi runs within about 1% of the sinusoidal baseline at the same length and that the 11% savings come from training on shorter inputs; the Why-it-exists sentence says the same. |
| 2 | imprecise | Eq `m_h = 2^{-8h/H}` | H is used as the number of heads. In notation.yaml bare H is the Hessian and bare h is the number of heads, so the equation reverses the registry: h is the index, H the count (CLAUDE.md rule 5). The term meaning repeats "for H heads". | Fixed: the slope formula with H was removed from the equation; the term meaning describes the geometric sequence in words, with no head-count letter. |
| 3 | imprecise | Eq term `i - j` mapped to symbol `b_rel, m_h` | The registry entry `b_rel, m_h` means a learned bias (T5) or ALiBi's slope. The distance i − j is neither, so the term's meaning does not match its registered symbol. | Fixed: i − j is no longer coloured; its meaning is given inside the slope term. |
| 4 | imprecise | Caption: "ALiBi's eight heads … would fall off with distance like this" | AlibiHeads.astro plots only four of the eight heads (shown = [0, 2, 4, 7], heads 1, 3, 5, 8). The fig-note names those four, but the caption suggests eight curves. | Fixed: caption says four of the eight heads (1, 3, 5 and 8). |
| 5 | imprecise | "which Llama and many later decoder models use instead" | Touvron et al. supports Llama only. "Many later decoder models" is a claim about which models use what, with no source. | Fixed: "which Llama uses instead (Touvron et al., 2023)". |
| 6 | nit | "It does not make far-away information *usable*" | Correct, and Press et al. support it: Appendix B.2 finds the extrapolation gains come from avoiding the early-token curse and that ALiBi "might not be using" longer contexts. The page does not attribute the claim. | Fixed: cites Press et al., 2021, Appendix B. |
| 7 | nit | Caption: "If all 128 earlier tokens were equally relevant" | The figure's distances are 0 to 127, and distance 0 is the query itself. That is 127 earlier tokens plus the query. | Fixed: "the query and its 127 predecessors". |
| 8 | nit | "multiplies the weight of a key $k$ positions back" | The prose uses k for a distance, but bold k on this page is the key vector, and bare k is registered for pass@k attempts. | Fixed: the distance is written Δ. |
| 9 | nit | "(Press et al., 2022)" | sources.yaml gives press-2022-alibi the year 2021, and the relative-position page cites "Press et al., 2021". Two pages disagree on the same source's year. | Fixed: both pages that cite Press et al. now use 2021, matching sources.yaml. |

Sources opened: press-2022-alibi: arXiv PDF. Checked the Section 3 equation, softmax(q_i Kᵀ + m·[−(i−1), …, 0]); footnote 10, that the bias is not multiplied by the √d_k scaling; slopes 2^(−8/n) geometric, 1/2 … 1/256 for 8 heads; the abstract's 1.3B, 1,024 → 2,048 tokens, 11% faster and 11% less memory against a sinusoidal model trained on 2,048; Table 1 and the Figure 2 caption, where speed at the same training length is within 1% (training) and 3% (inference), 28.3k vs 28.5k and 25.8k vs 26.0k WPS, with "no runtime penalty"; trainable slopes "did not yield strong extrapolation results"; Appendix B.2, "ALiBi might not be using contexts longer than the ones it was trained on". touvron-2023-llama: arXiv PDF, Section 2.2. Checked that LLaMA removes absolute positions and adds RoPE at each layer (Su et al., inspired by GPTNeo). The paper makes no claim about other models.

Checks run: Ran the Python block with `python3 -I` from /tmp. The output matches the comments: slopes; the 5 × 5 bias; half-reach [2, 3, 6, 12, 22, 37, 49, 57]; −39.0625. alibiSlopes(8) and softmax run via `npx tsx` give the same half-reach for all eight heads. The rendered fig-note in dist (2, 6, 22, 57 for heads 1, 3, 5, 8) matches. Check-yourself 1: (10 − 2)/4 = 2, e² ≈ 7.39, correct. Eq terms m_h and i − j are both mapped to registry entry `b_rel, m_h`; H in the exponent is not registered (findings 2–3). There are no quotations of 15 words or more.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
