---
page: parameter-efficient-fine-tuning
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "it is not a reliable way to teach large amounts of new knowledge" | A factual claim about what PEFT can learn, with no source on the page; none of the three cited papers tests knowledge acquisition (Houlsby: GLUE and text classification; Lester: SuperGLUE; Hu: GLUE, WikiSQL, MNLI, SAMSum, E2E). | Fixed: the analogy limit now says a PEFT method can only make the changes its small parameter set can express through the frozen network, and leaves how much new knowledge that allows as a separate question, without an unsourced claim. |

Sources opened: houlsby-2019-adapters: arXiv abstract (BERT, 26 tasks, within 0.4% of full fine-tuning on GLUE, 3.6% parameters per task; matches); lester-2021-prompt-tuning: arXiv abstract (soft prompts on a frozen T5, becomes competitive with scale and "closes the gap" with model tuning past billions of parameters; matches); hu-2021-lora: arXiv PDF (abstract, Sections 4.1, 4.2, 7.2; on par or better than fine-tuning on RoBERTa, DeBERTa, GPT-2, GPT-3; merged weights add no latency; matches).

Checks run: Python block with `python3 -I` from /tmp: all six output lines match the comments and every number in the Worked example (6,738,415,616; 4,194,304 = 0.0622%; 33,820,672; 81,920; 1,348 GB; 0.84 GB). `peftCounts()` in src/lib/finetune.ts run with `npx tsx`: identical counts (the figure's bars and percent labels follow). Formulas checked by hand: Llama-2-7B count (4d² + 3·d·d_ff + 2d per layer, plus two vocab×d matrices and the final norm) gives the known 6,738,415,616; LoRA r(d+k) per matrix; Houlsby adapter 2dm + m + d. Check-yourself arithmetic (1.3 TB, 1 GB, 26 GB) correct. Eq symbols θ_base, φ_peft are registered with a matching meaning. No quotation of 15+ words. "Where the analogy breaks" present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
