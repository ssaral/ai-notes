---
page: output-logits
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Sampling temperature, top-k and top-p all act on them before the softmax" | Temperature and top-k act on logits, but top-p is defined on probabilities: the nucleus is the smallest set whose softmax probabilities sum to p, so a softmax must be computed first (implementations then mask the logits and renormalize). As written, a reader would think top-p needs no softmax. | Now: temperature and top-k act on the logits; top-p uses their softmax probabilities to decide which tokens to keep. |
| 2 | imprecise | "Llama 3 does not tie them." / figure's 70B and 405B bars | The only cited evidence for untied matrices is the 8B config.json (tie_word_embeddings false). Dubey et al. (the part I could open) do not mention tying, yet CONFIGS marks 70B and 405B `tied: false` and the figure computes their shares on that basis. Likely true, but unsourced for two of the three sizes. | Untying is now claimed only for the released Llama 3 8B configuration; the caption says the 70B and 405B shares are computed with separate matrices as in that release. |
| 3 | imprecise | "Share of all weights in the input embedding and the output matrix, from published configurations." (caption, kind="data") | CLAUDE.md requires a data figure's caption to name its sources; this one names none (the numbers come from OpenAI's GPT-2 release and Llama 3's Table 3). | Caption now names its sources (OpenAI's GPT-2 release; Dubey et al., 2024, Table 3). |
| 4 | nit | "Press and Wolf (2017)" | sources.yaml gives year 2016 for press-wolf-2017-tied (arXiv submission 2016-08-20); the page says 2017 (the EACL version). Page and bibliography disagree. | Now Press and Wolf (2016), matching sources.yaml, with the EACL 2017 venue added there. |
| 5 | nit | "31% of its 124 million" / "13% of the model" | The totals 124.44e6 and 8.03e9 are hard-coded in the Minimal code, not computed or shown on a cited page (the GPT-2 README does not state 124M; Dubey's Table 3 has no total). The 8.03e9 is the total with the released 128,256 vocabulary while the numerator uses 128,000. Ratios are unaffected at the quoted precision. | The Minimal code now computes both totals from the published shapes (123.5 million, 8.03 billion) instead of hard-coding them. |
| 6 | nit | "\mathrm{LN}(\tc{h_L})" | L as the layer count is not defined on the page and in notation.yaml bare L is the loss (the layer count is n_layers). The residual-stream page uses the same h_L, so this is a shared convention gap. Also, Llama 3's final norm is RMSNorm, not LayerNorm. | h_L's meaning now defines L = n_layers; the text says the final norm is a LayerNorm in GPT-2 and an RMSNorm in Llama. |

Sources opened: openai-gpt2-code: README (parameter-count note: 117M/345M were wrong; 50,257 and 124M are not stated on the README page) and src/model.py (ln_f final norm, logits = h·wteᵀ, i.e. tied); press-wolf-2017-tied: arXiv abstract (output embedding is a valid word embedding; tying reduces perplexity; translation models under half their size without hurting performance; submitted 2016-08-20, v3 2017-02-21); vaswani-2017: PDF Section 3.4 (one shared matrix for both embeddings and the pre-softmax layer; √d_model scaling in the embedding layers only); dubey-2024-llama3: PDF Table 3 (vocabulary 128,000; d 4,096 / 8,192 / 16,384; layers 32 / 80 / 126) — the part I could read says nothing about tying; llama3-8b-config: config.json (vocab_size 128,256, tie_word_embeddings false, hidden 4,096).

Checks run: Python block with `python3 -I` from /tmp: outputs match comments ((1000,) 1.0 True; 38597376 0.31 1048576000 0.13) and the last line prints 77194752 1048576000, matching "77 million" and "1.05 billion". EmbeddingShare / paramBreakdown via `npx tsx`: GPT-2 small 38.6M of 123.5M = 31.2% (tied); Llama 3 8B 1,048.6M of 8.03B = 13.1%; 70B 3.0%; 405B 1.0%: caption's "13% at 8B to 1% at 405B" matches. Equation terms against notation.yaml (z, W_U [V × d], h_ℓ): consistent. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
