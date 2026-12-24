---
page: common-distributions
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "A Gaussian output gives squared error, a Bernoulli gives binary" | True only when the Gaussian's variance is fixed (not predicted or learned). The code's NLL is 0.5((y − μ)/σ)² + log(σ√(2π)); with σ learned, the loss is the squared error scaled by 1/σ² plus log σ, not squared error. The Check-yourself answer ("plus a constant") also silently assumes fixed σ. | Now "A Gaussian output with fixed variance" and "a term that does not depend on μ, so with σ fixed". |
| 2 | nit | "\ta{P}(x = 1) = \tb{\phi}" (Eq) | The Bernoulli parameter renders as bare φ, which notation.yaml (entry `φ`) reserves for "an activation function"; the registry entry `𝒩(μ, σ²), φ_b` also has latex `\phi`, so two registry entries render the same glyph with different meanings. It also bundles two unrelated symbols in one entry. | The Bernoulli parameter now renders as φ_b (registry latex updated). |
| 3 | nit | "with e^{-\|x - \mu\|} in place of the squared exponent" | Goodfellow eq. 3.26 has a scale: exp(−\|x − μ\|/γ)/(2γ). Dropping the scale is fine for the comparison with the squared exponent, but the Gaussian on the same page is written with σ. | Now e^{−∣x − μ∣/b}. |
| 4 | nit | "e^{-(x - \mu)^2 / 2\sigma^2}" (Eq) | Read literally, /2σ² divides by 2 and multiplies by σ². Conventional, but cheap to make unambiguous. | Now e^{−(x − μ)²/(2σ²)}. |

Sources opened: goodfellow-2016: chapter 3 (deeplearningbook.org/contents/prob.html), checked §3.9.1 Bernoulli mean φ and variance φ(1 − φ) (eqs. 3.19–3.20), §3.9.3 the normal as default (central limit theorem; maximum uncertainty for a given variance), §3.9.4 Laplace(x; μ, γ) = (1/2γ) exp(−\|x − μ\|/γ) (eq. 3.26); mml-book-2020: PDF opened, table of contents only for this page (§6.5 is "Gaussian Distribution"); the page cites it only in frontmatter.

Checks run: Python block with `python3 -I` from /tmp: all five printed lines match the comments and every number in the prose (0.299, 0.210, softmax 0.563 / 0.207 / 0.126 / 0.076 / 0.028, 68.3%, 95.4%, 0.1250 + 0.9189 = 1.0439, 0.5744). TwoDistributions.astro: σ = 0.5, 1, 2 densities (peak of σ = 0.5 is 0.798, inside yDomain 0.85) and softmax of logits 2, 1, 0.5, 0, −1: matches the caption. Eq terms: `P` → `P(·)` fits; `\phi` and `\mathcal{N}(\mu,\sigma^2)` → `𝒩(μ, σ²), φ_b` (meaning covers both): fits, but see finding 2. Linked ids exist; maximum-likelihood and weight-initialization are stubs.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
