---
page: learned-positional-embeddings
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Mostly replaced in recent decoder models by rotary embeddings" | This claims which models use what, and the page cites no source for it. None of the four cited sources covers current decoders. touvron-2023-llama (Section 2.2) supports LLaMA dropping absolute positions for RoPE, but it is not cited here. | Fixed: narrowed to LLaMA (Touvron et al., 2023) and the models built on it; touvron-2023-llama added to sources. |
| 2 | imprecise | "ALiBi and RoPE, were designed partly to cope with longer inputs" | The only citation is Press et al., which supports this for ALiBi alone. Press et al. treat rotary as an existing method that extrapolates only a little. RoFormer's abstract lists "flexible sequence length" as a property, but it does not say RoPE was designed for inputs longer than training. | Fixed: ALiBi alone is described as designed for longer inputs (Press et al.); RoPE is credited only with putting relative position into the scores (Su et al., 2021), su-2021-roformer added. |
| 3 | nit | "and so did many models of that generation" | Uncited. Press et al. name GPT-3 as a learned-position model, so a source exists. | Fixed: names GPT-3 with Press et al. |
| 4 | nit | Eq term `W_{\text{pos}}` registered as symbol `W` | notation.yaml defines W as a weight matrix applied as W x or X W. W_pos is a lookup table indexed by position, like W_E. Similarly, x^{(0)}_t is the first layer's input vector, while the registry defines x_t on sequence pages as "the token at position t". The registered residual-stream symbol is h_ℓ. | Fixed: W_pos registered as its own symbol (a position table, [n_ctx, d]); the read text already calls x^(0)_t the first layer's input vector. |

Sources opened: openai-gpt2-code: src/model.py (raw GitHub). Checked default_hparams n_ctx 1,024, n_embd 768; wpe of shape [n_ctx × n_embd] initialised N(0, 0.01), wte N(0, 0.02); h = gather(wte, X) + gather(wpe, positions). devlin-2019-bert: arXiv PDF. Checked sum of token, segment and position embeddings, 512-token limit, length 128 for 90% of steps and 512 for the last 10% "to learn the positional embeddings", BERT-base width 768. vaswani-2017: arXiv PDF. Checked Section 3.5 "nearly identical results" for learned positions, and Table 3 row (E): 25.7 BLEU against 25.8 for the base model, perplexity 4.92 for both, on newstest2013 dev. press-2022-alibi: arXiv PDF. Checked that ALiBi was motivated by extrapolation. Also opened su-2021-roformer (abstract and PDF), which is not cited on this page, to check finding 2.

Checks run: Ran the Python block with `python3 -I` from /tmp. The output matches the comments: (3, 768); False; 786432 393216; IndexError for index 1024. The prose numbers 786,432 and 393,216 match, and Check-yourself 1 (2,048 × 1,024 = 2,097,152) is correct. PositionTable.astro is a hand-drawn sketch (kind="sketch"), and its caption matches what it draws: rows 0 to n_ctx − 1, a dashed missing row at n_ctx, and token row + position row = input. Eq terms: W_E and n_ctx are in notation.yaml with compatible meanings, and W_pos is registered under W (see finding 4). There are no quotations of 15 words or more.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
