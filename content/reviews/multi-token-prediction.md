---
page: multi-token-prediction
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "found the gains grew with model size and were strongest on code" | Gloeckle et al. found multi-token prediction *worse* than the baseline for small models (Fig. 3: "worse than the baseline for small model sizes, but outperform the baseline at scale"). On natural-language multiple-choice benchmarks, 4-token prediction "regresses a bit" and 2-token is on par. "Gains grew" hides that the gains are negative at small scale and can be absent outside code. | Fixed: worse than the baseline for small models, better at scale and most on code, about neutral or slightly worse on natural-language multiple-choice benchmarks (Gloeckle note extended). |
| 2 | nit | "\text{loss}_{\text{main}} + \lambda_{\text{mtp}} \cdot \text{loss}_{\text{MTP}}" | In DeepSeek-V3, L_MTP is defined with λ already inside (L_MTP = (λ/D) Σ_k L^k_MTP), and the total is L_main + L_MTP. The page's form is equivalent only if loss_MTP is the average over depths. | Fixed: loss_MTP is described as averaged over prediction depths. |
| 3 | nit | "the gain is in what the shared trunk learns, not in the later guesses" | This conflicts slightly with the page's own point that the later guesses are useful as drafts for speculative decoding. | Fixed: "the training gain is in what the shared trunk learns". |

Sources opened: gloeckle-2024-mtp: arXiv PDF. Checked the abstract (13B model: 12% more on HumanEval, 17% more on MBPP; up to 3× faster with 4-token prediction; higher sample efficiency; increasingly useful at larger sizes; strongest on coding), the architecture (shared trunk; n independent heads, each a transformer layer; shared unembedding), the loss, n = 4 in several runs, Fig. 3 (worse than baseline for small models), the natural-language results (4-token "regresses a bit" on multiple-choice), and self-speculative decoding (about 3.0× on code, 2.5 of 3 drafts accepted). deepseek-2024-v3: arXiv PDF, first 100K characters. Checked Sec. 2.2: sequential MTP modules that keep the causal chain, conditioned on the embedding of the actual future token; depth D = 1; L_MTP = (λ/D) Σ L^k; λ = 0.3 for the first 10T tokens and 0.1 for the remaining 4.8T; modules can be discarded or reused for speculative decoding.

Checks run: Python block with `python3 -I`. All outputs match the comments and the worked example (head targets; 2.183; 1.80 and 2.95 at a = 0.8). MtpSpeedup.astro against `tokensPerPass(n, 0.8)` = 1.80, 2.952, 4.161, which matches the rendered fig-note "1.80, 2.95, 4.16". The closed form Σ aⁱ matches the caption's "kept one after another until the first rejection". Check-yourself 1: 1 + 0.5 + 0.25 + 0.125 = 1.875, correct. Notation: n_fut, λ_mtp registered; P_i used as a probability; x_{t+i} is a token at a position, as the registry allows.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
