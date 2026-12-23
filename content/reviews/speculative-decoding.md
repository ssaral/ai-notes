---
page: speculative-decoding
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "multi-token prediction module drafts the next token: the second token" | In DeepSeek-V3 the main model predicts the next token. The MTP module (D = 1) predicts the token after it, at position i+2 (Section 2.2, Eq. 23). Section 5.4.3 reports the acceptance rate of that *second* token prediction (85% to 90%) and 1.8 times TPS. "Drafts the next token" contradicts the clause that follows it. Section 2.2 also says MTP is mainly a training objective and is only "repurposed" for speculative decoding. | DeepSeek's multi-token prediction module now predicts the token after next. |
| 2 | imprecise | "a step that drafts n_draft tokens produces on average:" | The speedup formula is Leviathan's Theorem 3.8. It assumes the target's γ+1 parallel evaluations cost no more wall time than one. The paper also calls i.i.d. acceptance a simplifying assumption (Section 3.1). The page states independence, and its first section says checking five tokens costs about the same as producing one. But the equation, the worked example ("2.80 times speedup") and the widget hint give these speedups with no such condition. Only a later bullet says the assumption fails at large batch. | The equation's assumptions (independent acceptance with the same rate per token) are now stated. |
| 3 | imprecise | "so nothing is lost but the draft model's time" | More is lost than the draft's time. The draft's weights and its KV cache take memory, and the target spends compute on positions after a rejection, which are thrown away. The method is free only while decode is memory-bound, as the page's own last bullet says. Chen et al. also qualify exactness as holding "within hardware numerics" (Theorem 1). | The cost now includes the draft model's memory and the compute spent on rejected tokens. |
| 4 | nit | "Text that is easy to predict, such as code, boilerplate" | This sentence has no citation, but the page's own sources support it. Chen Table 1 gives 2.46× on HumanEval against 1.92× on XSum (nucleus sampling). Leviathan Table 3 gives lower α at T = 1 than at T = 0, for example 0.75 against 0.62 for T5-small on EnDe. One exception in that table (the 6M GPT-like draft) runs the other way. | The easy-text claim now cites Chen et al. and Leviathan et al. |
| 5 | nit | "2 to 3 times faster T5-XXL inference with identical outputs" | Correct as summarized, but both figures depend on their setup. Leviathan: T5-XXL with a T5-small draft at batch size 1 on one TPU-v4, against the T5X implementation. Chen: Chinchilla 70B "in a distributed setup", with a 4B draft. Optional. | Now "2 to 3 times faster T5-XXL inference at batch size 1". |

Sources opened: leviathan-2023: arXiv abstract and PDF (Eq. 1, Definition 3.1, Corollary 3.6, Theorem 3.8, Algorithm 1, Tables 2 and 3) checked; chen-2023-speculative: PDF (abstract, Table 1, rejection rule, Theorem 1) checked; deepseek-2024-v3: PDF, Section 2.2 (MTP) and Section 5.4.3 (MTP evaluation) checked.

Checks run: Python block with `python3 -I` from /tmp: prints 3.36 2.8 / 4.33 3.09 / [0.501 0.3 0.149 0.05], all match the comments and the worked example. Widget hint reproduced with `specSpeedup` from src/lib/inference.ts over n = 1..16: α 0.8, c 0.05 gives best n = 8 at 3.092; α 0.5, c 0.05 gives best n = 3 at 1.630; α 0.8, c 0.3 gives best n = 3 at 1.554, and n = 4 gives 1.528 (more than 3 tokens no longer helps). All match the tryThis. SpecStep figure (4 drafted, 3 accepted, 1 replaced) matches its caption. Equation checked symbol by symbol against Leviathan Eq. 1 and Theorem 3.8 and against notation.yaml (α_acc, n_draft; c_draft): correct. Acceptance rule, Deeper proof and both Check-yourself answers checked by hand: correct. The `<C>` link targets all exist.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
