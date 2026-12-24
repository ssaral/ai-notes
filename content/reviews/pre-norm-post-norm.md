---
page: pre-norm-post-norm
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "and is harder to scale deep (Xiong et al., 2020" | Xiong et al. do not show that post-norm is harder to train deep. Their training runs use 6-layer encoder-decoders and BERT-base. Their only depth experiment is initial gradient norms. They credit the depth claim to Wang et al. (2019). | Fixed: "harder to scale deep" removed from the Xiong citation. |
| 2 | imprecise | "GPT-2 moved the normalization to the input of each block" | Literally true of GPT-2 compared with GPT-1, but a reader will take GPT-2 to be the origin of pre-norm. Xiong et al. list earlier uses: Baevski & Auli 2018, Child et al. 2019, Wang et al. 2019, and the tensor2tensor and OpenNMT implementations. | Fixed: pre-norm is introduced on its own, with Xiong et al.'s list of 2018 implementations, and GPT-2 adopting it. |
| 3 | imprecise | "can leave later layers with diminishing influence" | No source supports this. The page's figure shows only the update-to-stream ratio at initialization with random branches, which does not show that trained later layers matter less. The analogy-break sentence makes the same claim. | Fixed: the claim now says only that at initialization each later block changes the stream by a smaller fraction, which the figure shows; the analogy-break sentence says the same. |
| 4 | nit | "x_{\ell} = x_{\ell-1} + f_{\ell}\bigl(\mathrm{LN}(x_{\ell-1})\bigr)" | The two linked pages write the stream differently: residual-stream uses h_ℓ, residual-connections uses a_ℓ. Here it is x_ℓ, which notation.yaml registers as "an input" or token x_t. | Fixed: the stream is h_ℓ, as on the residual-stream page. |

Sources opened: vaswani-2017: not re-opened; LN(x + Sublayer(x)) is the paper's well-known form and matches the page. radford-2019: PDF Section 2.3 (layer normalization "moved to the input of each sub-block"; an extra layer normalization after the final self-attention block). xiong-2020: arXiv PDF (Theorem 1: Post-LN last-layer gradient O(d√ln d), independent of L; Pre-LN O(d√(ln d / L)); the warm-up "can be safely removed" for Pre-LN; depth tested only through initial gradient norms for 6-6 to 14-14 models, with the depth claim credited to Wang et al. 2019; Pre-LN credited to earlier works and systems: Baevski & Auli, Child et al., Wang et al., tensor2tensor, OpenNMT). touvron-2023-llama: PDF Section 2.2 (input of each sub-layer normalized, RMSNorm). olmo-2024 (OLMo 2): PDF (h = x + RMSNorm(Attention(x)); normalizes the outputs of attention and MLP, "to stabilize training").

Checks run: Python block with `python3 -I`: `post 1.0 0.91 1.19`, `pre 7.4 0.87 0.15`. These match the comments and the worked example. `normStack('post'|'pre')` run with npx tsx: the post-norm stream RMS is 1.00 at every block and its update ratios run 0.59 to 1.48 (1.08 at block 48); the pre-norm stream grows to 6.44 and its ratio is 0.15 at block 48. Update size ≈ ratio × stream stays near 1, as the fig-note says. Caption and fig-note match the code. Check-yourself answers are correct. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
