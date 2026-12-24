---
page: log-sum-exp
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Every cross-entropy, log-softmax and attention kernel in a modern framework uses it" | The citation (Goodfellow et al., 2016, chapter 4) supports the trick for softmax and log-softmax only; the chapter says nothing about frameworks or attention kernels (it names only Theano). "Every" is also unsupported. | Goodfellow is cited for the trick only; framework and kernel use is stated as standard, pointing to the flash-attention page. |
| 2 | imprecise | "With logits in the hundreds, $e^{1000}$ overflows to infinity" | Depends on the format: exp overflows above about 88.7 in float32 but only above about 709.8 in float64, so logits "in the hundreds" (say 300) overflow in float32, not float64. | Now "Above about 89 in 32-bit floats (710 in 64-bit)". |
| 3 | imprecise | "10 + log 4 ≈ 11.386" (Check yourself) | Not produced by the Minimal code (which prints the (1, 1, 1, 1) case, 2.3863), against the rule that every quoted number is computed. | The code now prints LSE(10, 10, 10, 10) = 11.3863. |
| 4 | nit | "m + \log \sum_j e^{z_j - m}, \qquad m = \max_j z_j" | Bare m is registered as the momentum buffer / Adam's first moment; the online softmax's running maximum is m̃ in notation.yaml. Not a coloured term, so the build accepts it, but it reuses a reserved symbol. | The maximum is now written z_max. |
| 5 | nit | "Its value is monitored." | The bullet's heading says monitored but the text describes a penalty (the z-loss adds 10⁻⁴·LSE² to the loss). | Now "Its value is penalized". |
| 6 | nit | "which is both stable and faster" | "Faster" is asserted without source or measurement. | "and faster" removed. |
| 7 | nit | "the gradient of LSE matches the softmax (0.090031)" | Does not say which input or component: it is ∂LSE/∂x₀ at (1, 2, 3). | Now "for (1, 2, 3) the derivative of LSE with respect to the first entry equals the first softmax probability". |

Sources opened: goodfellow-2016: chapter 4 (deeplearningbook.org/contents/numerical.html); checked the max-subtraction trick for softmax, the "at least one term in the denominator has a value of 1" argument, and that log-softmax needs its own stable implementation. The chapter does not name log-sum-exp, does not state its gradient, and says nothing about modern frameworks, cross-entropy implementations or attention kernels.

Checks run: Python block with `python3 -I` from /tmp: all eight output lines match the comments and the worked example (3.407606 twice, inf / 1001.313262, −inf / −999.686738, 0.6931, 5.0067, 2.3863, log-softmax (−0.3133, −1.3133, −10.3133), gradient 0.090031 = softmax). Check-yourself 10 + ln 4 = 11.386 checked in Python (correct, but not printed by the page's code). SmoothMax.astro: the stable form max(x, 0) + log(1 + e^−|x|) equals log(eˣ + 1); dist fig note shows log 2 = 0.693 and 0.0181 at x = 4 (ln(1 + e⁻⁴) = 0.0181). Eq terms: "LSE(·)" and "z" registry entries fit. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
