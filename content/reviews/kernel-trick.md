---
page: kernel-trick
kind: concept
reviewed: 2026-12-25
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "at the cost of evaluating K (Cortes and Vapnik, 1995)" | The citation reads as the origin of the kernel trick. Cortes and Vapnik themselves credit the idea to Aizerman, Braverman and Rozonoer (1964) and its use in margin classifiers to Boser, Guyon and Vapnik (1992); their 1995 paper adds the soft margin. | Now: support-vector networks used it this way (Cortes and Vapnik, 1995), crediting the idea to Aizerman, Braverman and Rozonoer (1964) and its use in margin classifiers to Boser, Guyon and Vapnik (1992). |
| 2 | imprecise | "for example exp(−γ\|x − x′\|²)" (term K(x, x′)) | Bare γ is registered in notation.yaml as the RL discount factor; the RBF width has no registry entry. The project rule is one notation: symbols come from notation.yaml. | The RBF example is now written in words, exp(−∣x − x′∣² / (2 × width²)), with no bare γ. |
| 3 | nit | "a few hundred random cosine features" | Rahimi and Recht's Table 1 uses D = 50 to 5000 Fourier features (300, 500, 500, 5000, 50), so "a few hundred" fits three of five datasets. The paper also proposes random binning features, not only cosines. | Now "a few hundred to a few thousand random cosine features (they also propose random binning features)". |
| 4 | nit | "every matrix of its values on a set of points is positive semi-definite" | The condition also needs K symmetric, K(x, x′) = K(x′, x) (Mercer). A non-symmetric function can have a PSD symmetric part without being a kernel. | Now "when it is symmetric, K(x, x′) = K(x′, x), and every matrix of its values ... is positive semi-definite". |
| 5 | nit | "zero for most examples in an SVM" (term α_i) | It depends on C and on class overlap: in the SVM page's own Minimal code, 70 of 100 points sit inside the margin at C = 0.01, so most α_i are non-zero. | Now "zero in an SVM for every example outside the margin". |
| 6 | nit | Equation f(x) = Σ α_i y_i K(x_i, x) + b | f is registered (as "f, x̂") for sparse-autoencoder features; here it is an uncoloured generic predictor. The build does not check it, but it is a registry clash. | Kept: f(x) is an uncoloured generic function here, as on other pages outside the registry's coloured terms. |
| 7 | nit | KernelRings.astro header comment "src/lib/classic.ts kernelRings" | Functions are in src/lib/classicml.ts. | Figure header comment now names src/lib/classicml.ts (fixed in all thirteen Phase 7 figure files). |

Sources opened: cortes-vapnik-1995: DOI/Springer give the abstract only; full text read from a PDF copy (homepages.math.uic.edu/~lreyzin/papers/cortes95.pdf). It credits Aizerman, Braverman and Rozonoer (1964, "potential functions") for the convolution-of-dot-product idea and Boser, Guyon and Vapnik (1992) for using it in optimal-margin classifiers; it invokes Mercer's theorem (positive eigenvalues). rahimi-recht-2007: PDF opened; checked that kernel methods scale poorly with training-set size because of the Gram matrix, z(x) = √2 cos(ω'x + b) with ω from the kernel's Fourier transform and b uniform on [0, 2π], also random binning features, Table 1 Fourier-feature counts D = 300, 500, 500, 5000, 50, error bound D ~ 1/ε². katharopoulos-2020: arXiv abstract; confirms self-attention written as a linear dot product of kernel feature maps, O(N²) to O(N).

Checks run: Python block with `python3 -I` from /tmp: output matches comments and worked example (0.127915 both; 99.1%, 13 of 200). Figure via `npx tsx` (kernelRings, randomFeatureError): RBF SVM 100.0% test accuracy with 14 SVs on 160 points; linear SVM 51.8% (chance, as the fig-note says); random-feature error 0.279 (D = 5) falling to 0.027 (D = 1000), monotone, inside the chart's yDomain [0.01, 0.5]. Fig-note evaluated and consistent. Random-feature code checked: W ~ N(0, 2γI) is the correct spectral distribution for exp(−γ‖x − y‖²), and √(2/D) cos(Wx + b) is the right scaling. Check yourself 1 arithmetic verified (25 = 9 + 12 + 4).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
