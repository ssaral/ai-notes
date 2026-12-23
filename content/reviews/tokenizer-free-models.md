---
page: tokenizer-free-models
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: frontier
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "the model decides where its "words" begin from its own uncertainty" | In BLT, boundaries come from a separately trained small byte-level LM. They are computed in a lightweight preprocessing step during data loading, not from the large model's own uncertainty. The equation section gets this right, so the analogy section contradicts the page. | Now "a small helper model decides where the 'words' begin". |
| 2 | imprecise | "Mainstream models still use subword tokenizers" | This is a dated, present-tense claim on a frontier page, with no date or source. | Dated: "as of December 2026". |
| 3 | imprecise | summary: "grouping them dynamically instead of using a fixed vocabulary" | The summary describes all tokenizer-free models with BLT's method. ByT5, which the page covers, reads bytes with no grouping. MEGABYTE groups bytes into "fixed-sized patches" (Yu et al., introduction). | Summary now "Models that read raw bytes, often grouping them into patches, instead of using a fixed vocabulary." |
| 4 | nit | "new patch at byte t+1 \iff H_next(t) > threshold" | This is BLT's global-threshold rule. BLT also uses a second rule, the approximate monotonic constraint: a new patch starts when entropy rises by more than θ_r over the previous byte. The page presents the first rule as the only one. | The read line notes this is one of BLT's two rules; the other cuts where uncertainty jumps from the previous byte. |
| 5 | nit | "while the rest follows almost deterministically" | BLT says the first bytes of words are typically the hardest to predict. It does not say the remaining bytes are nearly deterministic. | Now "the rest is much easier to predict". |
| 6 | nit | "which turn out to be its words" | The bigram model is fitted on the same 73 bytes it cuts. Every byte except the space has at most 1.75 bits of entropy, so the word-shaped patches come from this tiny text. Entropy patching does not generally produce words. | Now "which on this tiny text turn out to be its words". |

Sources opened: xue-2022-byt5: the arXiv abstract. Checked "standard Transformer … minimal modifications", competitive with token-level models, "significantly more robust to noise", spelling and pronunciation, and trade-offs in parameters, training FLOPs and inference speed. yu-2023-megabyte: the arXiv abstract and PDF. Checked patches with a local model within them and a global model between them, sub-quadratic self-attention, sequences of over one million bytes, and "fixed-sized patches" (introduction). pagnoni-2024-blt: the arXiv PDF. Checked the first FLOP-controlled scaling study (8B parameters, 4T bytes), matching tokenization-based LLMs, better scaling at fixed inference cost by growing patch and model size, the separately trained small entropy LM, the two boundary rules (global threshold, approximate monotonic), the latent transformer running once per patch, Llama 3 averaging 4.4 bytes per token, and the high entropy of the first bytes of words.

Checks run: Ran the Python block with `python3 -I` from /tmp. It prints 73 bytes, 18 patches and 4.1 bytes each, then ['the ', 'cat ', 'sat ', 'on ', 'the ', 'mat. '], which matches the comments and the worked example. With npx tsx, ran `byteEntropies` and `patchStarts(…, 2.0)` from src/lib/interp.ts. They give the same 18 starts, and all 18 patches are the text's words. Only the space exceeds 2 bits (2.66); 't' is 1.75, 'h' and 'e' 0.54, every other byte 0. The BytePatches figure (first 46 characters) therefore marks a boundary after each space, as its caption says. Checked H_next against notation.yaml: it is entropy in bits of a small byte model's next-byte prediction, which matches. Found no quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
