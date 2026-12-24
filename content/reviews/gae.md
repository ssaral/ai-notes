---
page: gae
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "acts as a baseline and does not change the expected advantage" | False as worded. At λ = 1, Â_t = Σγ^l r_{t+l} − V̂(s_t), so E[Â_t ∣ s_t, a_t] = Q(s_t, a_t) − V̂(s_t), which does depend on the critic. What a state-only baseline leaves unchanged is the expected *policy gradient*; that is the sense of "unbiased" in Schulman et al. (2016, Section 3: GAE(γ, 1) is "γ-just regardless of the accuracy of V"). | Fixed: the answer now says the state-only baseline does not change the expected policy gradient. |
| 2 | imprecise | "unbiased whatever the critic but noisy" | Unbiased for the γ-discounted objective only. Schulman et al. (2016, Section 3) state that taking γ < 1 introduces bias into the policy gradient whatever the value function's accuracy; the page presents γ only as "how far ahead rewards count" and λ as the sole bias knob. | Fixed: the prose and the two-knobs bullet say λ = 1 is unbiased for the discounted objective and that γ < 1 is itself a source of bias. |
| 3 | imprecise | "with a single parameter λ, from the one-step estimate" | Bare λ is used throughout the prose, the backward recursion ($\hat{A}_t = \delta_t + \gamma\lambda\,\hat{A}_{t+1}$), the figure's x-axis and fig-note. CLAUDE.md rule 5 and notation.yaml: bare λ is weight decay; GAE's weight is λ_GAE (the Eq itself uses λ_GAE). | Fixed: first mention says λ_GAE (written λ below; not weight decay); the recursion and the figure axis use λ_GAE. |
| 4 | nit | "the total error is lowest, 9.86, at 0.99" | Lowest among the four values the Minimal code tries; the figure (exact) puts the minimum at λ = 0.993 with 9.6. Not wrong, but reads as the global minimum. | Fixed: "lowest of the four values tried, 9.86, at 0.99 (the figure's exact minimum is near 0.993)". |
| 5 | nit | "At λ = 0 the estimate leans entirely on the critic" (fig-note) | At λ = 0 the estimate still uses one real reward r₀; it leans on the critic for everything after the first step. | Fixed: the fig-note says the estimate leans on the critic for everything after the first reward. |

Sources opened: schulman-2016-gae (arXiv PDF: Section 3 on λ = 0 / λ = 1 and γ-justness, Section 3 on γ introducing bias, Section 6 experiment ranges, Section 7 "[0.9, 0.99]"); schulman-2017-ppo (arXiv PDF: Section 5 Eqs. 11-12 truncated GAE; Tables 3-5, γ = 0.99, λ = 0.95 for MuJoCo, Roboschool and Atari)

Checks run: Python block with `python3 -I` from /tmp: output matches the comments exactly (18.31/0.25, 15.02/1.18, 3.43/6.44, 0.01/12.62) and the Worked example. `gaeBiasVariance` from src/lib/feedback.ts with `npx tsx`: λ = 0 bias² 18.32, var 0.25; λ = 1 bias² 0, var 12.34; minimum total error 9.61 at λ = 0.993. Rendered fig-note in dist/concepts/gae/index.html matches (18.3, 0.25, 12.3, 0.993, 9.6). Checked by hand that the closed form is right: at λ = 1 the λ-return telescopes to Σγ^l r_l (V̂ at the terminal state is 0), so its bias is exactly 0; at λ = 0 the bias is −0.05·γ·V(s₁) = −4.28, squared 18.3. The figure's quantity (λ-return at s₀ against V(s₀)) has the same bias as Â₀ against the return minus V̂(s₀), so it is a fair picture of the advantage's bias. Check-yourself 1: 0.9¹⁰ = 0.349, correct. Notation: Â_t, γ, λ_GAE, δ_t all registered with matching meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
