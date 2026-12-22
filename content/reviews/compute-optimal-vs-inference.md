---
page: compute-optimal-vs-inference
kind: reality check
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "very large models where data, not compute, is the constraint" | Listed as a case where "train with about 20 tokens per parameter" still holds, but when data is the binding constraint the 20-to-1 split cannot be followed and is not the optimum: Hoffmann et al. (App. C) state their result holds only when no data is repeated for more than one epoch. Data limits are a reason the textbook claim fails, not a regime where it holds. No source supports the bullet. | The data-limited case is now a note that neither rule applies when data runs out, since the compute-optimal split assumes no repetition. |
| 2 | misleading | "quality kept improving up to 10,000 tokens per parameter in their experiments" | Only Sardana et al.'s 150M-parameter model was trained to 10,000 tokens per parameter; their larger models (370M to 2.5B) stopped at 250–1,000, and the 6B model was trained only at 20 (Table 4). | Now: 10,000 tokens per parameter for a 150M model, 250–1,000 for larger ones. |
| 3 | imprecise | "But the models people actually deploy are trained far past it." | The cited evidence is one model family (LLaMA / Llama 3). Token counts of most deployed closed models are not public, so "the models people actually deploy" in general is not supported; the summary's "Widely used models" has the same scope problem. | Now "widely used open models, such as Meta's Llama 3"; the summary says "open models". |
| 4 | imprecise | "Confidence: established. Practice across open-model families and published scaling analyses agree." | The line does not name the claim it rates, and the evidence listed covers one open-model family (two Meta releases) and one scaling analysis (Sardana et al.), not "families" and "analyses". "established" fits the narrower claim (counting inference moves the optimum to smaller, longer-trained models; Llama-family models are trained far past 20). | Confidence line now names the claims it rates and where the evidence is thinner. |
| 5 | imprecise | "a large model would need more unique high-quality text than exists" | Unsourced, and the size of "large" and "high-quality" is not stated, so it cannot be checked (a 70B model at 1,000 tokens per parameter needs 70T tokens). | Now gives a checkable number: a 70B model at 1,000 tokens per parameter needs 70 trillion tokens. |
| 6 | nit | "every generated token costs about 2N FLOPs" | Prompt tokens cost about 2N too, and Sardana et al.'s D_inf counts input and output tokens; the inference-aware page has the same wording. | Now "every token it processes at inference". |
| 7 | nit | "around a billion requests, the best model is smaller" | Sardana et al.'s ~1B requests figure comes from their dollar-cost model (A100 pricing, 70 input and 215 output tokens per request, 1% MFU for generation); in FLOPs alone the threshold differs. | Now "in their cost model". |
| 8 | nit | "about two orders of magnitude beyond the roughly 200 billion" | 15T / 200B = 75, about 1.9 orders of magnitude. The blog says performance improves after two orders of magnitude more data, which is not quite the same statement. | Now "about 75 times the roughly 200 billion". |

Sources opened: hoffmann-2022: arXiv PDF (equal scaling of N and D; no explicit "20 tokens per parameter" rule, Table 3 gives ~20; App. C conditions the result on not training more than one epoch); sardana-2024: arXiv PDF (objective, ~1B requests, extreme-ratio experiments by model size in Table 4, typical-ratio fits overestimate gains, Sec. 6 cost assumptions); meta-2024-llama3-blog: blog post (~200B Chinchilla-optimal for 8B, two orders of magnitude more data, log-linear improvement of 8B and 70B to 15T); touvron-2023-llama: arXiv abstract page and PDF (7B improving after 1T tokens)

Checks run: structure (six sections in order, confidence line last, widget in The resolving picture: present); ComputeOptimal inference panel re-run via npx tsx on src/lib/scaling.ts at the default budget (refit: 18 tokens per parameter with few tokens served, 128 at 1e13, 709 at 1e14, 2,622 at 1e15; the tryThis hint holds); 15T / 200B = 75 (about 1.9 orders of magnitude)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
