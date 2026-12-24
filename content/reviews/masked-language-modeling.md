---
page: masked-language-modeling
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "which put BERT ahead of OpenAI's left-to-right GPT on the GLUE benchmark" | The 79.6 vs 75.1 gap is not a controlled comparison of one-sided vs two-sided context. BERT also used next-sentence prediction and more data: BooksCorpus plus Wikipedia, where GPT used BooksCorpus only (BERT appendix). The paper attributes the gain to bidirectionality *and* the two pretraining tasks. Its controlled evidence is Table 5: same architecture, left-to-right without NSP vs MLM without NSP, MNLI 82.1 vs 83.9 and SQuAD F1 77.8 vs 87.9. | Fixed: the GLUE gap is said to also reflect next-sentence prediction and more data, and Devlin et al.'s controlled ablation is cited for masked over left-to-right training (note extended with Table 5). |
| 2 | imprecise | "comparable to or slightly better than masking once in preprocessing" | RoBERTa's static baseline was not one mask per sequence. Following BERT, the data was duplicated 10 times, so each sequence had 10 different masks over 40 epochs and each mask was seen 4 times (Sec. 4.1). Dynamic masking was "comparable or slightly better" than that. | Fixed: compared with reusing a few fixed masks; BERT duplicated its data 10 times with different masks (RoBERTa note extended). |
| 3 | imprecise | "so it never learns how the hidden tokens depend on each other" | Overstated. Across many random masks, any pair of tokens is sometimes one visible and one hidden, so the model does learn how tokens depend on each other. What the objective never models is the *joint* distribution of tokens hidden together: they are predicted independently given the visible text. | Fixed: "it does not model how tokens hidden together depend on each other". |
| 4 | nit | "0.8 × 77 ≈ 61" | 0.8 × 77 = 61.6, which rounds to 62. The 61 comes from 0.8 × 76.8 = 61.4. | Fixed: 0.8 × 76.8 ≈ 61. |

Sources opened: devlin-2019-bert: arXiv PDF; checked the 15% and 80/10/10 recipe and the reason given for it, the Table 1 GLUE averages (GPT 75.1, BERT-base 79.6), the GPT-comparison appendix (GPT used BooksCorpus only; BERT used BooksCorpus plus Wikipedia), Table 5 ablations, and the note that MLM converges slightly slower. liu-2019-roberta: arXiv PDF; checked Section 4.1 and Table 1 on static vs dynamic masking. raffel-2020-t5: arXiv PDF; checked span corruption with sentinels.

Checks run: Python block with `python3 -I` from /tmp. All three printed lines match the comments and the worked example (1467/1177/150/140; 0.147; 2.78/1.55/0.83 bits). ContextBits.astro against `contextEntropies(markovChain(8))` run with tsx: none 2.87, before 1.87, after 1.87, both 1.08 bits. These match the rendered fig-note in dist/, and the claim that before and after are equally informative holds for any stationary chain. The prose quotes the code's chain, not the figure's, and says so. Notation: ℳ, P(·), x are registered with compatible meanings. "Where the analogy breaks" is present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
