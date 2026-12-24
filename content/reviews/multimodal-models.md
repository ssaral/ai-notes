---
page: multimodal-models
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "A fixed-size resampler keeps the cost at 64 tokens" (fig-note; also caption, code) | The figure plots Flamingo's 64 resampler outputs on the same "tokens per image" axis as LLaVA's in-context tokens, right after "a 4,096-token context holds 16, 7 or 1 such images". A reader will conclude that Flamingo puts 64 tokens per image into the LM's context. In Flamingo, the visual tokens are never in the LM's input sequence. They are keys and values for the gated cross-attention layers, and the text holds only an <image> marker. | Fixed: caption, figure label, fig-note, prose and code say Flamingo's 64 resampler vectors are read through cross-attention and take no positions in the context (Flamingo note extended). |
| 2 | misleading | "the new parts (a projection, or a resampler and cross-attention layers) are small" | True for LLaVA's projection (about 4M weights), false for Flamingo. Its trainable gated cross-attention layers are 1.2B parameters next to a 1.4B LM (Flamingo-3B), 1.6B next to 7.1B (9B), and 10B next to 70B (80B), plus a 194M resampler (Flamingo Table 5). | Fixed: the new parts are tiny in LLaVA but about 10 billion parameters beside a frozen 70B model in Flamingo-80B. |
| 3 | imprecise | "reads these visual tokens followed by the text" (also the Eq's read) | In LLaVA the sequence starts with a system message, and in the first turn the image tokens are placed before or after the question at random ([X_q, X_v] or [X_v, X_q]). The Eq "LLM input = [H_v; embedded text]" is a simplification the page does not flag. | Fixed: the visual tokens are placed among the text (before or after the question at random in LLaVA), and the equation's ordering is marked as a simplification (LLaVA note extended). |
| 4 | imprecise | "protecting what the frozen model already knows" | Flamingo's LM is frozen, so freezing is what protects its weights. The zero-initialized gates make the model start out exactly as the LM, which the authors say improves training stability and final performance. | Fixed: the zero-initialized gates are credited with improved stability and final performance; the frozen weights are what stay unchanged. |
| 5 | nit | summary: "(and sometimes audio)" | The page never mentions audio again and cites no source for it. | Fixed: audio dropped from the summary. |

Sources opened: liu-2023-llava: arXiv PDF. Checked CLIP ViT-L/14 and its grid features, H_v = W·Z_v, Vicuna (best model 13B), the input order (system message first; first turn randomly [X_q, X_v] or [X_v, X_q]), stage 1 (595K CC3M pairs, only W trained, "compatible visual tokenizer for the frozen LLM"), stage 2 (W and the LLM trained, encoder frozen), instruction data from text-only GPT-4/ChatGPT via captions and boxes, and 85.1% relative to GPT-4. alayrac-2022-flamingo: arXiv PDF, both halves. Checked the frozen NFNet-F6 encoder and frozen Chinchilla 70B, the Perceiver Resampler's fixed 64 tokens, that visual tokens are keys and values of the new cross-attention layers and are *not* inserted into the LM's input sequence, the tanh(α) gate with α = 0 at initialization (for stability and performance), and Table 5 parameter counts (trainable XATTN-DENSE 1.2B / 1.6B / 10B for the 3B / 9B / 80B models; resampler 194M). radford-2021-clip and dosovitskiy-2021-vit: see those reviews.

Checks run: Python block with `python3 -I`. All outputs match the comments and the worked example ((256, 4096), (276, 4096), 4,194,304; 576 tokens and 7 per context at 336 px; 2,304 at 672 px). ImageTokens.astro against `patchCount(r, r, 14)` = 256/576/2304. The rendered fig-note (16, 7, 1 images per 4,096 context) matches. Check-yourself 1: (448/14)² = 1,024, correct. Check-yourself 2: correct. Notation: g_vis, Z_v, H_v and W are registered and compatible.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
