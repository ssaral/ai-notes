---
page: retrieval-augmented-generation
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "beat the classic keyword method BM25 by 9 to 19 points" | The 9-19 range is the abstract's summary, but it does not hold on every dataset. In Table 2 of Karpukhin et al., DPR wins on NQ, TriviaQA, WebQuestions and CuratedTREC (top-20 gains of about 9 to 20 points), but loses to BM25 on SQuAD (68.8 vs 63.2 single, 51.6 multi). The paper explains that SQuAD questions were written while looking at the passage, so they share many words with it, which favours BM25. That exception is exactly why "many systems combine both", and the hybrid BM25+DPR is the best system on SQuAD. | Now "on four of five open-domain QA datasets"; on SQuAD BM25 won, its questions sharing the passage's words. |
| 2 | imprecise | "P(d \| x) ∝ exp(E(x) · E(d))" and "E an encoder that maps text" | The equation uses one encoder E for both the question and the passage. Lewis et al. (Section 2.2) use two different BERT-base encoders, q(x) = BERT_q(x) and d(z) = BERT_d(z), initialized from DPR, which also has two independent encoders. During RAG training the document encoder and the index stay fixed and only the query encoder is fine-tuned. A single shared E misstates the architecture and hides why the index never needs re-embedding. | Two encoders, enc_q and enc_p, with the passage encoder and index fixed and the question encoder fine-tuned in Lewis et al. (2020). |
| 3 | imprecise | "Here d is a passage and E an encoder" | This clashes with notation.yaml, where bare d is the model width and E is "examples processed" (and also a scaling-law constant). CLAUDE.md requires every symbol in an equation to come from the registry. Neither the passage nor the encoder is registered (only k_ret is). Lewis et al. write the passage as z, but z is the logit in the registry. | The passage is now "doc" and the encoders enc_q / enc_p, uncoloured, so they do not clash with registered d and E. |
| 4 | nit | "found models use information best when it is at the start or end" | The abstract says performance is "often highest" at the start or end, which the page drops. The finding is also a 2023 measurement on the models tested then. On a fast-moving topic, a present-tense "Position in the prompt matters" reads as a standing fact about current models. | Now "the models they tested often used information best…", scoped to Liu et al. (2023). |
| 5 | nit | `requires: [in-context-learning, contrastive-learning]` | contrastive-learning is a stub. The page uses it for one clause on how the encoder is trained, and a reader can follow every section without it. Per the protocol, `requires` should mark a real prerequisite. | contrastive-learning dropped from requires; the link stays in the text. |

Sources opened: lewis-2020-rag: arXiv abstract and PDF (Section 2: RAG-Sequence and RAG-Token formulas, retriever p(z|x) ∝ exp(d(z)ᵀq(x)) with d = BERT_d and q = BERT_q, k ∈ {5, 10}, document encoder and index fixed, query encoder and generator fine-tuned); karpukhin-2020-dpr: arXiv abstract and PDF (abstract's 9%-19% absolute top-20 claim; Table 2 per-dataset top-20/top-100 accuracy; two separate BERT encoders; in-batch negatives); liu-2023-lost-middle: arXiv abstract.

Checks run: Python block with `python3 -I` from /tmp: prints `[0, 3] [0.65 0.35]` and the prompt, matching the comment and the worked example. RagPipeline.astro is a static sketch; its caption matches what it draws. Linked ids (in-context-learning, contrastive-learning, long-context, tool-use, supervised-fine-tuning, continued-pretraining) all exist. No quotation of 15+ words from any source.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
