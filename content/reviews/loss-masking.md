---
page: loss-masking
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "The same mechanism removes padding and separates examples that have been packed together." and "Packing needs the mask to respect boundaries." | A loss mask cannot separate packed examples: it only removes positions from the loss (including the one target that would be predicted across a boundary). Keeping example 2 from attending to example 1 needs an attention mask (block-diagonal / document mask, or reset position ids), which is what the linked sequence-packing page's summary describes. On a page whose "mask" means the loss mask, the bullet's "the mask ... attention should not cross" conflates two different masks. | Now: packed examples need the loss mask and a separate attention mask (sequence-packing); the bullet says the loss mask alone does not stop cross-attention. |
| 2 | imprecise | "2,000 of 3,000 reply tokens: two thirds of the loss" | Token averaging gives the long reply two thirds of the weight; its share of the loss value depends on the per-token losses, which the page's own worked example shows differ between examples. | Now "two thirds of the weight in the loss (and of the gradient, if per-token losses are similar)". |
| 3 | imprecise | "SFTConfig(completion_only_loss=True)` or `assistant_only_loss=True` builds the mask for you" | TRL docs: completion_only_loss applies only to prompt-completion datasets and is already on by default there (default None means completion-only for those); assistant_only_loss is for conversational datasets and needs {% generation %} markers in the chat template (patched automatically only for some families such as Qwen3). | Now: TRL masks prompts by default for prompt-completion data; assistant_only_loss for conversations needs generation tags in the template. |
| 4 | nit | "the next-token loss on token i; here every token is one example" | notation.yaml defines ℓᵢ as the loss on a single example i with L their average. Declaring each token "one example" clashes with the page's own Deeper section, which contrasts token averaging with example averaging. | ℓᵢ's meaning now "the next-token loss at position i (here i indexes tokens, not examples)". |
| 5 | nit | "so gradients come only from the assistant's reply" | Only the loss terms come from reply positions; prompt positions still receive gradient through attention, because the reply's predictions depend on them. | Caption now "only the reply's predictions produce loss, and so gradient". |
| 6 | nit | "sometimes only the last one, when earlier turns came from a different model" | Practice claim with no source. | The unsourced reason is dropped: "some recipes train only on the last one". |

Sources opened: shi-2024-im: arXiv abstract (instruction modelling helps with long instructions, short outputs and few examples, by reducing overfitting; first author Zhengyan Shi; NeurIPS 2024); ouyang-2022: arXiv PDF (does not state whether prompt tokens were masked in SFT, so it supports nothing specific on this page beyond SFT existing); TRL SFTTrainer docs (completion_only_loss, assistant_only_loss); linked page sequence-packing (stub; its summary says packed documents need masks so they do not attend to each other)

Checks run: Python block with python3 -I from /tmp prints "1.137 0.7" and "0.606", matching the comments and the worked example; hand check of counts: 16 tokens, 11 reply tokens (3 + 8), per-example reply means 0.4 and 0.8125; ChatTemplateMask.astro: 8 trained of 18; check-yourself arithmetic 2,000 / (2,000 + 50 x 20) = 2/3; equation terms against notation.yaml (L, 𝟙[·], ℓᵢ registered)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
