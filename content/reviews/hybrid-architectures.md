---
page: hybrid-architectures
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: frontier
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "it fits on a single 80 GB GPU, handles contexts up to 256K" | Jamba fits on one 80GB GPU only "with int8 weights". The paper gives about 140K tokens as the context that fits, not 256K. Next to "up to 256K tokens", the sentence suggests 256K fits on a single GPU in normal precision. | Fixed: supports 256K; fits on a single 80 GB GPU with 8-bit weights and about 140K tokens of context (added to the Jamba note). |
| 2 | imprecise | "symbol: 'n_layers'" for $n_{\text{attn}}$ and $n_{\text{ssm}}$ | notation.yaml registers n_layers as latex `n_{\text{layers}}`, "the number of layers in the network". The two coloured terms are different symbols (n_attn, n_ssm) borrowing that entry, which goes against CLAUDE.md rule 5 (each symbol is registered once with its meaning). | Fixed: n_attn, n_ssm registered and the terms point to it. |
| 3 | nit | "\text{KV cache} = ... + n_ssm × (fixed state per layer)" | The left-hand side is labelled KV cache, but the right adds the SSM layers' states, which are not a key-value cache. The read-aloud text treats it as total inference memory. | Fixed: the left-hand side is "inference memory per sequence". |
| 4 | nit | "16-number state per channel at width 4,096 holds 131,072 bytes" | 131,072 bytes assumes 2 bytes per number, which the prose does not say. A Mamba layer also runs its SSM on an expanded width (E = 2 in the Mamba paper), and it keeps a small convolution state. The example is a chosen size, so this is only about stating its assumptions. | Fixed: "stored in 16 bits", and real Mamba layers run on twice the width with a small convolution state (added to the Mamba note). |
| 5 | nit | "sources: [lieber-2024-jamba, gu-dao-2023-mamba, gemma-2024-gemma2]" | No sentence cites Gu and Dao. | Fixed: Gu and Dao (2023) cited where Mamba layers are introduced. |

Sources opened: lieber-2024-jamba: arXiv PDF (l = 8 layers per block, a:m = 1:7, MoE every e = 2 layers, 4 blocks; fits a single 80GB GPU "with int8 weights", up to about 140K tokens; supports 256K, trained up to 1M; Table 1 KV cache at 256K in 16-bit: Llama-2 128GB, Mistral 32GB, Mixtral 32GB, Jamba 4GB; Table 6 at 1.3B and 250B tokens, IMDB: attention 84.1, Mamba 48.8, hybrid 90.9; pure Mamba fails the answer format; the hybrid learns in context with 1 attention layer in 8; framed as a hypothesis with "anecdotal evidence"). gemma-2024-gemma2: arXiv PDF (local sliding-window attention alternates with global attention every other layer; window 4096, global span 8192). gu-dao-2023-mamba: listed, not cited in the text; opened for the Mamba block's expansion factor E = 2.

Checks run: Python block with `python3 -I`: `32 32.0`, `4 4.0`, `0 0.0`, `0.125`, `131072`. These match the comments and the worked example. HybridCache.astro checked against `kvBytesPerToken` in src/lib/arch.ts; the rendered fig-note (32 GiB, 4 GiB) matches. Jamba's own 4 GB at 256K matches 4 attention layers × 2 × 8 KV heads × 128 × 2 bytes × 262,144 = 4 GiB. Mixtral's 32 GB matches the 32-layer all-attention row. Check-yourself 1 (8 of 48, one sixth) is correct. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
