---
page: sliding-window-attention
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "information can come from up to $n_{\text{win}} \times k$ positions back" | The page's mask is i − n_win < j ≤ i. The window includes the query itself, so one hop reaches at most n_win − 1 positions back, and k layers reach (n_win − 1)·k = 4,095 × 32 = 131,040, not 131,072. Mistral's window covers positions i − W to i, which is W + 1 keys, so W·k is right for Mistral's definition but not for the one this page uses. The same 131,072 appears in Check-yourself 1 and in the code (`W * layers`). | Fixed: reach is (n_win − 1) × layers = 131,040 under this page's mask, with Mistral's convention (131,072) explained; Check-yourself and the Minimal code print both. |
| 2 | imprecise | "which is why models usually keep some global layers" | An uncited claim about which models use what. The page's own example, Mistral 7B (Jiang et al.), uses the window in every layer, and Gemma 2 is the only cited model that keeps global layers. | Fixed: "some models, such as Gemma 2, keep some global layers". |
| 3 | nit | "A token at layer $k$ sees" | k for a layer index clashes with bold 𝐤 (keys) and with registered k (pass@k attempts). The registry uses ℓ for layers (h_ℓ, o_ℓ). | Fixed: layer index is ℓ. |
| 4 | nit | Figure kind="sketch", rendered "A sketch, not to scale." | WindowMasks.astro computes both masks exactly from causalMask in src/lib/arch.ts, and the pair counts in its labels are computed. It is not a sketch. | Fixed: kind="computed". |
| 5 | nit | "RoPE, grouped-query attention and FlashAttention all work with the windowed mask" | Mistral reports that it had to change FlashAttention and xFormers to get the speed-up from the window. The mask is compatible, but the efficient kernel needs window support. | Fixed: notes that FlashAttention needs a sliding-window option and that Mistral modified FlashAttention and xFormers (added to the jiang-2023-mistral note). |

Sources opened: beltagy-2020-longformer: arXiv abstract. Checked "scales linearly with sequence length" and that it "combines a local windowed attention with a task motivated global attention", for documents of thousands of tokens. jiang-2023-mistral: arXiv PDF. Checked that a hidden state at position i of layer k attends to positions "between i − W and i" of the previous layer; a theoretical span of about 131K tokens at W = 4,096 at the last layer; the rolling buffer (i mod W) with 8× less cache memory on 32k sequences "without impacting the model quality"; Table 1 (window 4,096, 32 layers, 32 heads, 8 KV heads, context_len 8,192); and the FlashAttention/xFormers changes. gemma-2024-gemma2: arXiv PDF. Checked that local and global layers alternate "in every other layer", with a window of 4,096 and a global span of 8,192.

Checks run: Ran the Python block with `python3 -I` from /tmp. The output matches the comments (78 42; ratios 1.0, 4.3, 16.3; 131072; [0, 1, 4095, 0, 1]), as do the prose's "4.3 times" and "16.3 times". Ran causalMask(12) and causalMask(12, 4) via `npx tsx`: 78 and 42 allowed pairs, and every row of the window mask has at most 4 entries, as the caption says. Check-yourself 2 (slot 0; the query at 4,096 sees 1 to 4,096) is correct under the page's mask. The Eq term n_win matches its registry entry ("itself included"). There are no quotations of 15 words or more.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
