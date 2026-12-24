---
page: context-extension
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | Eq term `b` mapped to symbol `R_m, θ_i` | In notation.yaml bare b is the bias (intercept), so using it for RoPE's base clashes with a registered meaning (CLAUDE.md rule 5). The rope page writes the base as "base" (θ_i = base^(−2i/d_k)). Mapping the base onto the R_m, θ_i entry is also loose, since the entry defines the rotation and the frequency, not the base. | Fixed: the base is written as "base", as on the rope page; the coloured term is now θ_i, which the R_m, θ_i entry defines. |
| 2 | imprecise | "$\theta_i = b^{-2i/d}$" and "$s_{\text{ctx}}^{\,d/(d-2)}$" | Here d is the head dimension (128 in the worked example). The registry defines bare d as the model width, with d_k for heads, and the rope page uses d_k. Peng et al.'s |D| is the head dimension, so the meaning is right but the letter conflicts. The page also writes the angle as t·θ_i, while the registry and the rope page use m·θ_i for position. | Fixed: d_k throughout and m for the position. |

Sources opened: chen-2023-pi: arXiv abstract. Checked LLaMA 7B to 65B, extension "up to 32768", "within 1000 steps", and an interpolation bound "at least ~600×" smaller than extrapolation's. peng-2023-yarn: arXiv PDF. Checked 10× fewer tokens and 2.5× fewer steps (abstract); Sec. 3.1, where PI reaches "roughly s = 8 before … outputs start to degrade"; NTK-aware b′ = b·s^(|D|/(|D|−2)), credited to bloc97 (App. A.2, Eq. 19); NTK-by-parts with r = L/λ, ramp γ, interpolation for r < α, no change for r > β, and α = 1, β = 32 for Llama (Sec. 3.2); temperature √(1/t) = 0.1 ln s + 1, applied by scaling q and k (Sec. 3.3, 1.208 at s = 8); Sec. 4.1, Llama 2 7B/13B, s = 16 for 400 steps to 64k, then s = 32 for 200 more to 128k. su-2021-roformer: arXiv abstract and PDF. Checked θ_i = 10000^(−2(i−1)/d), i = 1 … d/2 (Sec. 3.2.2), and 10000^(−2i/d) in Sec. 3.3. dubey-2024-llama3: arXiv PDF. Checked RoPE base 500,000 "to better support longer contexts", six stages from 8K to 128K on about 800B tokens, and the adaptation criteria (Sec. 3.4.2).

Checks run: Ran the Python block with `python3 -I` from /tmp. The output matches the comments (6.3 54410; 18; 0.473 3.784; 0.473; 82685 1.0 8.0; 1.208), and every worked-example number in the prose matches. Ran extensionFactors(128, 10000, 4096, 8) via `npx tsx`: wavelengths 6.28 and 54,410, first pair below one turn = 46 (64 − 46 = 18, agreeing with the prose), 21 pairs above 32 turns, NTK factor 1 → 8.000, parts factor 1 → 8. The rendered fig-note in dist matches. I checked the formulas in arch.ts against Peng et al.: the NTK base, the ramp, and parts = 1/((1 − γ)/s + γ), which is the inverse of h(θ) = (1 − γ)θ/s + γθ. The caption matches the plotted series. Check-yourself 1 (32,768/8,192 = 4, 20,000/4 = 5,000) is correct. There are no quotations of 15 words or more.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
