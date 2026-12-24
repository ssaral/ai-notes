---
page: encoder-only-models
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "it matched or beat every model published after it" | "It" reads as RoBERTa, which would make the claim about models published after RoBERTa. RoBERTa's abstract says BERT, trained better, can match or exceed every model published after **BERT**, as of mid-2019. | Fixed: "BERT matched or beat every model published after it, as of mid-2019". |
| 2 | imprecise | "the same kind of head is applied at every position instead" | For span extraction, BERT does not apply a per-position class softmax. It learns a start vector S and an end vector E, takes a softmax *over positions* of S·Tᵢ (and E·Tⱼ), and picks the best span with j ≥ i (Sec. 4.2). Per-position class heads describe token labelling such as NER, not span finding. | Fixed: token labelling (a class head per position) and span extraction (start and end vectors, softmax over positions) are described separately (BERT note extended). |

Sources opened: devlin-2019-bert: arXiv PDF; checked BERT-base/large sizes (12/768/110M, 24/1024/340M), Table 1 GLUE averages (79.6, 82.1, GPT 75.1), the [CLS] classification layer (softmax(C Wᵀ), W ∈ R^{K×H}), the SQuAD start/end-vector head, and fine-tuning of all parameters. liu-2019-roberta: arXiv PDF; checked the abstract ("significantly undertrained", match or exceed every model published after it), batch sizes 256 vs 8K, 16 GB vs over 160 GB, 100K/300K/500K steps, dynamic masking, no NSP, and the 50K byte-level BPE. vaswani-2017: relied on the bibliography note for encoder/decoder structure; nothing on this page needs more than that.

Checks run: Python block with `python3 -I`. All outputs match the comments and the worked example (False/True; 600 vs 175,250; [0.648, 0.313, 0.039]). EncoderGeneration.astro against `generationPositions(100, 1000)` = {cached 1,100, recomputed 600,500}; 600,500/1,100 = 545.9, which rounds to 546, as the rendered fig-note says. The quadratic-growth claim follows from n_in·n_out + n_out(n_out+1)/2. Check-yourself 2: 768·3 + 3 = 2,307, correct. Notation: h_cls and W_cls are registered, with W_cls as [d, K], consistent with right-multiplication.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
