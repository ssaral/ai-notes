---
page: autoregressive-decoding
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Where the analogy breaks: the model does not plan ahead." | This is stated as a fact, but it is contradicted by published interpretability evidence. Anthropic's "Tracing the thoughts of a large language model" (27 March 2025) reports that Claude plans ahead: it picks the rhyme word before writing the line and then writes toward it. The real limit is narrower: the model cannot revise tokens it has already written, and any plan exists only inside its internal state at each step. The page's next clause ("planning has to be implicit") is close to right, but the flat "does not plan ahead" leaves a false belief. | The analogy now says the model cannot go back and revise a token, and cites Anthropic (2025) for evidence of planning ahead (rhyme planning). |
| 2 | imprecise | "One forward pass per new token, however many GPUs are available" | The page itself lists speculative decoding a few lines later, which produces several tokens per target-model pass. "There is no shortcut: token t+1 cannot be predicted before token t has been chosen" is likewise true only of the exact sequential dependency, not of the number of passes. | The sentence now says "in plain decoding" and links speculative-decoding, which produces several tokens per pass. |
| 3 | imprecise | "Most chat models therefore sample" | None of the cited sources covers chat models. Holtzman et al. study GPT-2 Large continuing WebText. The reviewed record for most-likely-text (finding 3) dropped a similar chat-model clause for the same reason. | Replaced with "Holtzman et al. recommend sampling…"; no unsourced claim about what chat models do. |
| 4 | nit | "each position is processed once: 1,500 in total" | The two counts do not use the same convention. The 624,750 sums prompt + i for i = 0..499, so the last generated token is never fed back. Under that convention a KV cache processes 1,000 + 499 = 1,499 positions, not 1,500. | The KV-cache count is now 1,499 (the last token's keys and values are never needed); the code prints prompt + new - 1. |
| 5 | nit | "The loop has no other way to decide to stop." | The answer itself goes on to name a length limit, and stop sequences are another common way to end generation. | Vaswani et al. (2017) is now cited in the loop sentence. |
| 6 | nit | `sources: [radford-2019, vaswani-2017, holtzman-2020]` | vaswani-2017 is listed but never cited in the text. It does support the loop: Sec. 3 says the model consumes previously generated symbols as input. | Answer now: "Without one, the loop can only stop at a length limit or a stop string." |

Sources opened: radford-2019: GPT-2 PDF (Sec. 2 writes p(x) as the product of p(s_n | s_1..s_{n-1}); samples use top-k k = 40, greedy for CoQA and translation; vocab 50,257, context 1024): supports the attribution in "Why it exists"; vaswani-2017: arXiv PDF (Sec. 3: the model is auto-regressive, consuming previously generated symbols; Sec. 3.2.3 decoder masking keeps the auto-regressive property), but the page never cites it in its text; holtzman-2020: arXiv PDF (Fig. 2 per-token probability, beam vs human, one example; Table 1 perplexity human 12.38 vs beam b=16 1.48 over 5,000 passages, which supports "on average"; studies GPT-2 Large on WebText only, no chat models). Also opened for finding 1: Anthropic, "Tracing the thoughts of a large language model" (27 March 2025): reports that Claude plans the rhyme word before writing the line.

Checks run: Python block with `python3 -I` from /tmp: prints a sampled toy sentence, 624750 and 1500, as the comments say. Recomputed the counts: re-running on the whole text processes 1000 + 1001 + ... + 1499 = 624,750 positions, so the 500th generated token is never fed back (see finding 4). DecodeLoop figure: its hard-coded "mat 40% · floor 22%" matches softmaxT(NEXT_TOKENS, 1) in src/lib/inference.ts (40.1%, 22.0%). Equation checked symbol by symbol: x, T and P(·) exist in notation.yaml, the colour letters match the terms order, and the chain-rule factorization is exact.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
