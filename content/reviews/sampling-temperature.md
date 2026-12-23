---
page: sampling-temperature
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "An API documents \"temperature 0\" as deterministic." | The mathematical answer (the argmax) is right. But the question's premise invites the belief that temperature 0 gives repeatable outputs, which served models usually do not. Thinking Machines (September 2025, via Willison's post) find that most inference endpoints are nondeterministic, mainly because batch size varies with server load. Floating-point results then differ, and so can the argmax. The page's "the same prompt always gives the same reply" (Why it exists) has the same gap. | The answer now adds that served models can still vary run to run because numerics change with batching (He, 2025, Thinking Machines, September 2025); he-2025-nondeterminism added to sources. |
| 2 | imprecise | "Low temperature for answers with one right form (facts, code, extraction)" | No source is given, and it is too broad for long reasoning outputs. The reviewed reality check most-likely-text narrowed the same advice to short single-sample answers (its record, finding 5, cites DeepSeek-R1's report that greedy decoding of long reasoning outputs repeats, and that it evaluated at temperature 0.6). The pass@k bullet on this same page also relies on sampled diversity for code. | Advice narrowed to short single answers, pointing to the reality check for long reasoning outputs. |
| 3 | nit | "The same eight candidate next tokens at three temperatures." | The probabilities and entropies are computed over twelve tokens; the figure shows only the first eight. At τ = 2 the four hidden tokens hold 7.9% of the probability, part of the "fatter tail" the caption describes. The worked example says "twelve candidate tokens". | Caption now "Eight of the twelve candidate tokens…". |

Sources opened: holtzman-2020: arXiv PDF. Sec. 1 calls pure sampling "incoherent and almost unrelated to the context" and blames the "unreliable tail". Table 1 gives pure sampling perplexity 22.73 against human 12.38. Sec. 3.3 / 6.2 call shaping the distribution with temperature before top-k "commonly done". This supports the "tail is the risk" bullet. Also opened for finding 1: Simon Willison's link post of 11 September 2025 on Thinking Machines' "Defeating Nondeterminism in LLM Inference". It reports that the varying load, and so the varying batch size, is the main reason most LLM inference endpoints are nondeterministic. Its code makes Qwen3-8B deterministic under vLLM.

Checks run: Python block with `python3 -I` from /tmp: outputs 0.5 0.668 1.47 / 1.0 0.401 2.49 / 2.0 0.233 3.15, matching the comments and the worked example (40.1%, 66.8%, 23.3%; 1.47, 2.49, 3.15 bits). TemperatureBars via npx tsx (softmaxT, entropyBits on NEXT_TOKENS): top token 66.8 / 40.1 / 23.3%; entropy 1.47 / 2.49 / 3.15. These match the caption's 67% and 23%. The eight bars shown hold 100.0%, 98.7% and 92.1% of the probability (finding 3). SamplingLab tryThis: at τ = 1.5 with top-p 0.9 the widget keeps 7 tokens (mat 31.5, floor 21.1, sofa 15.1, bed 10.8, chair 9.5, roof 6.8, table 5.2%) and cuts keyboard, moon, idea, banana and seventeen. So "the cutoff removes the absurd tail" holds. τ = 0 gives a one-hot distribution with no "cut" labels. Equation: z, τ, P(·) and V match notation.yaml (τ is the softmax temperature, V the vocabulary size); the colour letters match the terms order; the two limits (τ → 0 is the argmax, τ → ∞ is uniform) are correct.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
