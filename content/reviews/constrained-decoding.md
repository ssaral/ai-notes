---
page: constrained-decoding
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | Figure, state "start": masked list `Sure, · Here · {"` | The figure masks `{"` in the start state, but `{"` begins both valid outputs. The page's own code allows it there, and the worked example says "only the tokens `{"` and `{` are allowed" from the start. The figure therefore shows a valid token being masked. That contradicts the rule stated in "Why it exists" (only tokens that could not continue a valid output get probability zero). | ConstrainedMask's start state now allows '{' and '{"' and masks 'Sure,', 'Here' and '['. |
| 2 | imprecise | "Underlies tool calls and structured outputs in serving engines and APIs" and "vLLM, SGLang and llama.cpp offer grammar- or schema-constrained generation" | These are dated claims about a fast-moving ecosystem, with no date or version and no source. "Underlies tool calls" is also too general: tool calls can be produced without constrained decoding, and providers offer it as an option. | Now "Used for tool calls and structured outputs"; the engine list is dated "as of 2026". |
| 3 | imprecise | "Can cost quality if it forces the model's hand." | Unsourced, and Willard and Louf do not evaluate quality. Evidence exists: Tam et al. (2024) find reasoning declines under format restrictions. "Avoids that" is also stronger than any evidence: writing freely first reduces the problem but is not shown to remove it. | Now cites Tam et al. (2024) that format restrictions can reduce quality, with "reduces" in place of "costs"; tam-2024-format added to sources. |
| 4 | imprecise | "Masking guarantees a valid result in one pass at almost no extra cost." | The guarantee holds only if generation ends before the length limit. A schema with free-text fields can be cut off mid-string and fail to parse, which the "Guarantees the format" bullet also omits. The low cost is per step: Willard and Louf report that the index's memory grows with the number of states (about 50 MB for their Python grammar), and it is built ahead of time, so a new complex schema has an up-front compile cost. | The guarantee is now conditioned on the length limit: a valid result if the model finishes within it. |
| 5 | nit | "\tb{\mathbb{1}}[x \text{ allowed in state}]" | notation.yaml gives the indicator's latex as \mathbf{1}, as loss-masking, rl-verifiable-rewards and character-and-word-tokenization write it. (data-contamination also uses \mathbb{1}.) | Indicator now \mathbf{1}, as registered, in the tex and the term. |
| 6 | nit | "forcing an unusual one puts the model on inputs it rarely saw" | Plausible, but not in the cited source: Willard and Louf do not discuss non-canonical tokenizations. | Now "can put the model on inputs it rarely saw"; the "Guarantees the format" bullet adds the length-limit caveat. |

Sources opened: willard-2023: arXiv PDF. Sec. 3 compiles a regex to an FSM; Algorithms 3–4 build a map from each state to the vocabulary tokens it accepts, constructed outside the sampling loop. The paper claims O(1) average cost per step against O(N) for scanning the vocabulary. Sec. 4 extends this to CFGs with a pushdown automaton (LALR(1)) and a trie-based index. It handles multi-character tokens, does not discuss non-canonical tokenizations, does not evaluate output quality under constraints, and names the Outlines library. Also opened for finding 3: Tam et al. 2024, "Let Me Speak Freely?" (arXiv 2408.02442 abstract): reports a significant decline in LLM reasoning under format restrictions, larger for stricter formats.

Checks run: Python block with `python3 -I` from /tmp: `17 ['{"', '{'] ['true', 'tr', 'false', 'fal']`, then three valid outputs. This matches the worked example. I recomputed the 17 states (12 + 13 character prefixes minus 8 shared) and checked by hand that no state is a dead end, so generation always ends in a valid output. ConstrainedMask is hand-written SVG with nothing to run; compared with the page's code (finding 1). Equation: P(·) is in notation.yaml; the indicator is written \mathbb{1}, but the registry's latex for 𝟙[·] is \mathbf{1} (finding 5). Masking logits to −∞ is equivalent to zeroing and renormalizing, also under temperature.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
