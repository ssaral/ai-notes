---
page: feed-forward-block
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "the second layer's matching rows push the output toward particular next tokens" | Geva et al. find this mainly in the upper layers. The agreement between a value's top token and the next token of its key's trigger is near zero in layers 1–10 and about 3.5% from layer 11 on, and 97 of the 100 highest-probability values sit in layers 11–16. The page states it as a general property, in the intuition and again in the Deeper ("the values as nudges toward the tokens that tend to follow"). | Now "mainly in the upper layers, the second layer's matching columns push the output toward the tokens that tend to come next", and the Deeper says "especially in upper layers"; source note records Figure 4. |
| 2 | imprecise | "Most of the compute and parameters." | This is true per layer, but the bullet and the summary read as true of the model. With embeddings counted, the FFN holds 45.8% of GPT-2 small's weights (paramBreakdown: 56.6M of 123.5M), less than half, in the page's own main example. For Llama 3 8B it is 70%. The FFN's compute share also leaves out the unembedding. | Now "Most of each layer's compute and parameters (embeddings aside…)", and the code prints 0.458 for GPT-2 small with the embeddings counted. |
| 3 | imprecise | φ: "a gated SiLU in Llama" | The displayed equation has two matrices and biases. Llama's block (SwiGLU) has three matrices, no biases, and an elementwise product of two projections, so it cannot be written by choosing φ in this equation. The worked example itself counts three matrices. | φ's meaning now says Llama replaces this form with a gated block (SwiGLU). |
| 4 | nit | "exactly two-thirds of the layer" | Exact only for the weight matrices. GPT-2's layers also have biases (conv1d b) and two layer norms. With those, the share is 0.6663. | Now "two-thirds of the layer's weight matrices". |
| 5 | nit | Figure labels "(5M)" and "(2M)" for GPT-2 small | toFixed(0) rounds 4.72M up to 5M and 2.36M down to 2M, which reads as 2.5:1 next to the stated 2:1. | FfnShare now shows one decimal for counts under 10M (4.7M, 2.4M). |
| 6 | nit | "the second layer's matching rows" vs Deeper "W_2's columns as values" | Under the page's W₂ ∈ ℝ^{d×d_ff}, values are columns, as the Deeper says. "Rows" is Geva's row-vector convention. The Deeper's Σ φ(k_i·x) v_i also drops b₁ and b₂ without saying so, which Geva states explicitly. | The intuition says "columns"; the Deeper adds "ignoring the biases". |
| 7 | nit | "Geva et al. (2021)" | sources.yaml gives year: 2020 for geva-2021-ffn-memories. The page and the bibliography disagree. The opened arXiv version is dated 2021. | sources.yaml's year for geva-2021-ffn-memories is now 2021. |

Sources opened: vaswani-2017: arXiv PDF; checked FFN(x) = max(0, xW₁ + b₁)W₂ + b₂, weights shared across positions but different per layer, d_model 512 and d_ff 2048. geva-2021-ffn-memories: arXiv PDF (v2, 5 Sep 2021); checked the key and value definitions (rows of K and V, biases omitted), keys as patterns (shallow in layers 1–9, semantic in 10–16), how the value-to-next-token agreement varies by layer, the 8d² against 4d² parameter split, and the model (16 layers, d 1024). openai-gpt2-code: src/model.py; checked n_embd 768, the MLP at 4·nx = 3072, GELU, and that the conv1d layers have biases. touvron-2023-llama: section 2.2; checked SwiGLU at 2/3·4d (no biases mentioned). dubey-2024-llama3: Table 3; checked layers 32/80/126, d 4096/8192/16384, FFN 14336/28672/53248, heads 32/64/128, KV heads 8, SwiGLU.

Checks run: ran the Python block with python3 -I from /tmp. Output was (5, 8) True / 4718592 2359296 0.667 / 176160768 41943040 0.808, which matches the comments and the worked example. Ran src/lib/transformer.ts paramBreakdown on CONFIGS with npx tsx, giving per-layer FFN shares of 67% (GPT-2 small), 81% (8B), 82% (70B) and 82% (405B). These match the caption's "two-thirds" and "about four-fifths". CONFIGS matches Llama 3 Table 3 and GPT-2's released hyperparameters. Also computed the FFN share of all parameters (embeddings included): 0.458 for GPT-2 small and 0.702 for Llama 3 8B. Checked the FfnShare labels and the equation symbols (φ, d_ff) against notation.yaml.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
