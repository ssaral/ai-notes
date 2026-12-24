---
page: tool-use
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Toolformer's filter, with threshold 1.0, keeps a calculator call" | Toolformer used τ_f = 1.0 as its default, but 0.5 for the calculator (and machine translation), together with τ_s = 0 and more sampled positions and calls. The example's keep/discard outcome does not change, but the attribution of 1.0 to a calculator call is wrong. | Fixed: "threshold 1.0 (its default; it used 0.5 for the calculator, which gives the same outcome here)". |
| 2 | imprecise | "exact arithmetic, fresh facts, code execution (Schick et al., 2023)" | Toolformer had no code-execution tool (its tools: QA, Wikipedia search, calculator, translation, calendar), so the citation does not support "code execution". | Fixed: the cited list is now arithmetic, fresh facts, dates and translation (Schick et al., 2023), with running code attributed to later systems. |
| 3 | nit | "requires: [supervised-fine-tuning, special-tokens-chat-templates, constrained-decoding]" | Constrained decoding is described as one optional way to force valid calls; a reader does not need it to follow the page (review-protocol item 7: `requires` must be real prerequisites). | Fixed: constrained-decoding removed from requires; it stays as an inline link. |

Sources opened: schick-2023-toolformer (arXiv PDF: GPT-J 6.7B; five tools: QA, Wikipedia search, calculator, MT, calendar; 2-5 demonstrations per API; filter L⁻ − L⁺ ≥ τ_f with L⁻ = min(no call, call without result) and weights max(0, 1 − 0.2t); τ_f = 1.0 by default but 0.5 for the calculator and MT; calls written with "[", "]", "->" so the vocabulary is unchanged; Table 4: 40.4/29.4/44.0 vs GPT-3 175B 14.0/10.0/19.8); yao-2023-react (arXiv abstract: interleaves reasoning traces and actions, simple Wikipedia API on HotpotQA and Fever, overcomes hallucination and error propagation in chain-of-thought)

Checks run: Python block with `python3 -I`: output matches the comments exactly (7006652; drops 1.17 keep, 0.02 discard); 1234 × 5678 = 7,006,652 confirmed. ToolformerMath bars match Table 4. Notation: the "L⁺, L⁻, τ_f" registry entry exists and its meaning matches.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
