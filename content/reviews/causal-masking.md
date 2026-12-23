---
page: causal-masking
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Radford et al., 2019, for a decoder-only language model" | The GPT-2 paper does not describe a causal mask or decoder-only masking. Its architecture section says only that the models are Transformer-based and "largely follow the details of the OpenAI GPT model", then lists layer-norm, initialisation and vocabulary changes. The decoder-only masked language model predates GPT-2 (OpenAI GPT, Radford et al. 2018). | The decoder-only mask is now credited to GPT-2's released code (mask_attn_weights), with openai-gpt2-code added to sources and its note extended; the paper is no longer cited for it. |
| 2 | imprecise | "It is what makes training parallel." | What makes training parallel is attention with no recurrence, together with teacher forcing: an unmasked transformer also computes every position at once. The mask is what makes that parallel computation valid for next-token prediction, which the page's own "Where the analogy breaks" says correctly ("the mask is what makes that one pass equal to many separate guesses"). | Now "It is what makes parallel training valid". |
| 3 | nit | "gets T training signals per sequence from one pass" | The worked example on the same page counts T − 1 (1,023 predictions from 1,024 tokens). | Now T − 1 training signals, one per position that has a next token. |
| 4 | nit | "every position's prediction depends only on what came before it" | Each position also depends on itself (the page's own definition: "itself and … earlier positions"). The figure shows one layer and one changed token; the claim about every layer's prediction rests on the text, which is fine. | Caption now "depends only on itself and what came before it". |
| 5 | nit | "M_{ij} = … −∞ & j > i" | Correct as maths. Implementations use a large finite negative instead (GPT-2's released code uses −1e10), which gives the same zero weights in floating point. | The Deeper now notes that code uses a large negative number (GPT-2's −10¹⁰) instead of −∞. |

Sources opened: vaswani-2017: arXiv PDF, Sections 3.1 and 3.2.3 (the decoder masks illegal connections by setting softmax inputs to −∞: matches); radford-2019: the OpenAI PDF, architecture section and the context-size sentence (512 → 1,024 tokens: matches the 1,024-token worked example); haviv-2022: arXiv PDF (NoPos causal LMs competitive; probes find absolute position; mask-based explanation offered as a conjecture). Also read openai/gpt-2 src/model.py (not cited on this page): the mask uses −1e10, not −∞.

Checks run: Python block with `python3 -I`: row 2 weights [0.47 0.12 0.41 0 0 0], max change 0.0, counts 15 523776 1048576. All match the comments and the worked example (1024·1023/2 = 523,776 of 1,048,576). CausalLeak.astro recomputed with `npx tsx` (seed 5, T = 8, d = 16): with the mask, positions 1–7 change by exactly 0 and position 8 by 1.37; without it, every position changes (0.26 to 0.70 for positions 1–7, 1.37 for 8). The note's "exactly 0" and "up to 0.70" match, and so does the caption's "leaks into every position". AttentionExplorer: the causal checkbox and row clicks exist, so the tryThis is accurate. Notation: M matches notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
