---
page: sequence-packing
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "with these adjustments, packed training is mathematically equivalent" | "These adjustments" refers only to the mask and the position restart. Krell et al. also change the loss: they unpack logits and labels so each sequence's loss is averaged separately (Sec. 3.2.3, plus per-sequence NSP and accuracy). Without that, packed and unpacked training weight tokens differently. | Fixed: "plus averaging each document's loss separately". |
| 2 | imprecise | "In ordinary pretraining many runs leave them out" | This is a claim about common practice with no source on the page. Llama 3 used the mask, and its finding of limited impact in standard pretraining supports only "seems to cost little". | Fixed: "Leaving them out ... seems to cost little in ordinary pretraining (Llama 3 found the mask had limited impact there)". |
| 3 | imprecise | "for 3,000 documents of varied length (median 300 tokens)" | The caption does not state the toy's simplifications: lognormal lengths (σ = 0.9), one document per row truncated at the row length, long documents split into row-length pieces, and greedy first-fit, longest-first packing. | Fixed: the caption states lognormal lengths, truncation when one per row, row-sized pieces and greedy longest-first packing. |
| 4 | imprecise | "accept the document boundaries directly and skip the blocked squares" | The kernel capability (variable-length / document-boundary input) and "costs nothing extra" have no cited source. | Fixed: the bullet now says only that masking a full matrix wastes work and that code given the document boundaries can skip blocked blocks, with no claim about a particular kernel. |
| 5 | nit | "the loss is still computed only on the answer tokens of each" | Loss masking to the answer tokens is a common SFT choice, not a rule. "packing saves the most there" is also unsourced. | Fixed: "the loss is usually computed only on the answer tokens". |
| 6 | nit | "placing documents carefully so fewer are cut is an active refinement" | This is unsourced. | Fixed: cites Ding et al. (2024), Best-fit Packing, added to sources.yaml and the page. |
| 7 | nit | caption suffix "Computed from the equations on this page." (rendered) | The top panel (padding shares) comes from paddingShares in src/lib/longrun.ts, not from the page's mask equation. | Accepted: the caption now names what is computed, so the generic suffix stands. |

Sources opened: krell-2021-packing: arXiv abstract and PDF. Checked: up to 50% padding in common NLP datasets (89% for GLUE CoLA at 128); 2x speed-up for BERT phase 2 (theoretical; realized 1.91 in Table 1, over 2x in MLPerf); block-diagonal mask (Sec. 3.2.2); position ids reset per packed sequence (Sec. 3.2.1); per-sequence loss restored by unpacking (Sec. 3.2.3); mathematical equivalence claimed. dubey-2024-llama3: arXiv PDF Sec. 3.2. Checked: a mask prevents attention between documents in the same sequence; it had limited impact in standard pretraining and was important in continued pretraining on very long sequences.

Checks run: Python block with `python3 -I` from /tmp: output matches the comments and the worked example (79.3% padding, 3.6% cut off, 644 rows, 0.08%, 8×8 block mask). `paddingShares(512/2048/8192)` and `docMask([3,2,3])` via `npx tsx`: the figure's own numbers (e.g. 79% and 0.05% with 637 rows at 2,048) differ from the Minimal code because the generators differ. The prose correctly quotes only the Minimal code. The mask matches the code. Bar and legend colours match (RUN_COLORS[2] = #e15759, RUN_COLORS[0] = #4e79a7). Lognormal median = 300 is correct. Check-yourself 750/1000 = 75% is correct. The equation (0 if j ≤ i and doc(i) = doc(j), −∞ otherwise) is correct as an additive mask. Eq terms M_doc and doc(i) are registered. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
