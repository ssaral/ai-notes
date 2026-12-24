---
page: multi-head-latent-attention
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "DeepSeek-V2 reported a 93.3% smaller cache and up to 5.76" | The paragraph presents these as what MLA's compression buys. The paper credits them to MLA plus deployment optimizations: FP8 weights and KV-cache quantization to about 6 bits per element (Section 3.2.3). They are measured against a different 95-layer GQA model. The 93.3% matches exactly only with the 6-bit cache: 25,920 B against 389,120 B per token. At 16 bits MLA alone would give 82.2%. The worked example explains the gap with 98.2% only as "a different model", which leaves out the quantization. | Fixed: the 93.3% and 5.76 times are attributed to MLA together with FP8 weights and about 6-bit cache quantization, and the worked example names the different 95-layer GQA model and the quantization (added to the DeepSeek-V2 note). |
| 2 | nit | "\mathbf{k}_{t,h} = W^{UK}_h\, c^{\text{KV}}_t" | h is used as the head index (k_{t,h}, W^UK_h, q_h, "for head h"). CLAUDE.md rule 5 reserves bare h for the number of heads; the paper uses i for the index. | Fixed: the head index is i. |
| 3 | nit | "\ta{c^{\text{KV}}_t} = W^{DKV} x_t" | The paper compresses h_t, the layer's input hidden state. The page writes x_t, which notation.yaml defines on sequence pages as "the token at position t". The read-aloud text says "hidden state", so only the symbol is loose. | Fixed: the read text says x_t is the layer's input for token t. |

Sources opened: deepseek-2024-v2: arXiv PDF (abstract: KV cache down 93.3%, maximum generation throughput 5.76x and training cost down 42.5% against DeepSeek 67B; n_h = 128, d_h = 128, d_c = 512, d_h^R = 64, query compression d_c' = 1536, 60 layers; c^KV_t = W^DKV h_t, k^C_t = W^UK c^KV_t, v^C_t = W^UV c^KV_t; W^UK absorbed into W^Q and W^UV into W^O; RoPE matrix between W^Q and W^UK breaks the absorption; decoupled per-head q^R and shared cached k^R; Table 1: MLA (d_c + d_h^R) l ≈ 4.5 d_h l, "equal to GQA with only 2.25 groups", stronger than MHA; Section 3.2.3: deployment converts parameters to FP8 and quantizes the KV cache to about 6 bits per element on average, and credits the gains to MLA plus these optimizations together). deepseek-2024-v3: arXiv abstract (adopts MLA). shazeer-2019-mqa, ainslie-2023-gqa: not re-opened; cited only for the general claim that MQA and GQA share keys and values at some cost in quality, which is their known result and is covered by the linked reviewed pages. Also opened, to check the 93.3% figure: the DeepSeek LLM paper (arXiv 2401.02954, Table 2: the 67B model has 95 layers and 8 KV heads with GQA; not a cited source on this page).

Checks run: Python block with `python3 -I`: `(100, 32)`, `True`, `32768 576 56.9 0.982`. These match the comments and the worked example. The absorbed and naive scores agree. MlaCache.astro computes inline: 32,768 for MHA, 2,048 for 8-group GQA, 576 for MLA and 256 for MQA. The rendered note (57 times, 2.25 groups) matches. Check-yourself 2: 576 / 256 = 2.25, correct. Reviewer arithmetic: DeepSeek 67B's cache per token is 95 × 2 × 8 × 128 × 2 bytes = 389,120 B. DeepSeek-V2's MLA cache is 60 × 576 = 34,560 elements: 69,120 B at 16 bits (82.2% smaller) or 25,920 B at 6 bits (93.3% smaller). The `c_kv, d_c` symbol is registered. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
