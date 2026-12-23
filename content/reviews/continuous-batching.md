---
page: continuous-batching
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "aliases: [iteration-level-scheduling, in-flight-batching, dynamic-batching]" | "Dynamic batching" is the established name for the request-level batching of Triton and TensorFlow Serving, which the Orca paper describes as the thing continuous batching replaces (batches of up to a maximum size, run until done). Forwarding "dynamic-batching" to this page tells readers the two are the same. | dynamic-batching removed from the aliases and named in the text as the predecessor (batching whole requests). |
| 2 | imprecise | "Orca reported 36.9 times the throughput of FasterTransformer on GPT-3 175B" | The bullet credits the gain to slot refilling, but 36.9x is for the whole Orca system (iteration-level scheduling plus selective batching and its distributed execution) against FasterTransformer behind Triton's request-level scheduler, measured at one latency point (about 190 ms per token median normalized latency: 6.81 vs 0.185 requests/s), where FasterTransformer was near saturation. | Orca's 36.9× now scoped to its setting (GPT-3 175B, against FasterTransformer, at the same latency). |
| 3 | imprecise | "Every serving engine now works this way." | Undated universal claim on a fast-moving topic, with no source. Orca (2022) does not support "every engine now". | Now dated "as of 2026". |
| 4 | nit | "\text{steps}_{\text{continuous}} \approx \frac{\sum_i T_i}{B}" | This is a lower bound, not an approximation in both directions: the page's own run gives 1,305 against 1,132 (15% above) because the last requests finish with slots empty. | The equation now uses ≥ for the static case. |
| 5 | nit | T_i "the number of tokens request i generates" | The linked paged-attention page reuses "the 64 requests from continuous-batching" with T_i meaning prompt plus output (200 more tokens). Both are fine under notation.yaml, but readers moving between the two pages meet the same symbol and same requests with different values. | paged-attention's T_i term now says it counts prompt plus output, while this page counts output only. |

Sources opened: yu-2022-orca: OSDI presentation page (abstract) and PDF (request-level scheduling in Triton + FasterTransformer; batching needs identically shaped inputs; selective batching runs non-attention ops on a flattened tensor and attention per request; initiation- and increment-phase requests in one iteration, Fig. 5; max_tokens KV slots reserved at admission; 36.9x on GPT-3 175B = 6.81 vs 0.185 req/s at about 190 ms median normalized latency; Triton's and TensorFlow Serving's "dynamic batching" described as forming request-level batches up to a maximum size); kwon-2023-vllm: arXiv abstract and PDF (reservation waste; PagedAttention); agrawal-2024-sarathi: arXiv abstract and PDF (chunked prefills, stall-free batching).

Checks run: Python block with `python3 -I` from /tmp: 3388 1305 1132 and 2.6, matching the comments, the worked example and the caption. BatchingBars via `npx tsx` on `batchingSteps(requestLengths(), 8, false|true)` and ceil(sum/8): 3,388 / 1,305 / 1,132 (match); `requestLengths` min 20, max 500, median 82 ("most short" holds); the Python lengths reproduce the TypeScript ones. Equation checked (T as tokens generated, B as slots, both registered; "equal lengths give the same" holds when the count divides by B). Check-yourself answers re-derived. No quotation of 15 or more words from a source.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
