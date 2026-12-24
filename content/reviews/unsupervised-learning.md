---
page: unsupervised-learning
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "and describe the aim as representations that keep the information" | Goodfellow 5.8 presents finding a simpler representation as "a classic unsupervised learning task", one task among several, not as the aim of unsupervised learning. | Fixed: "describe a classic task". |
| 2 | nit | "the simplest non-parametric kind, a sum of small bumps" | The same figure also shows a histogram, which is itself a non-parametric density estimate and simpler than a kernel estimate. | Fixed: both the histogram and the kernel estimate are named as non-parametric estimates; "simplest" dropped. |
| 3 | nit | "Cutting there splits the numbers into two groups" | The code searches for the valley only in (−1, 1.5), a window chosen knowing where the groups lie; the result does not depend on it (only one minimum exists), but the code does not show that it was found without that knowledge. | Fixed: the code finds the valley between the two highest peaks of the density, with no hand-chosen window. |

Sources opened: goodfellow-2016: deeplearningbook.org chapter 5, section 5.8 (tasks listed: density estimation, sampling, denoising, finding a manifold, clustering; "A classic unsupervised learning task is to find the 'best' representation", with low-dimensional, sparse and independent representations) and 5.8.2 (clustering ill posed; many clusterings can each match a real property). Also radford-2019 (GPT-2 PDF), which frames language modelling as unsupervised distribution estimation, supporting the first training bullet.

Checks run: Python block with `python3 -I` from /tmp: output 0.25 / 0.99, matches the comments and the prose (valley 0.25, 99%). Extra check: the Minimal code's KDE has exactly two local maxima (−1.65, 1.95) and one minimum (0.25), so the hand-chosen search window (−1, 1.5) does not change the answer. DensityHist.astro via `npx tsx` (mulberry32(14)): KDE maxima −1.50 and 2.10, single valley 0.25, 243 values left of it, all data inside [−4, 5], histogram peak 0.315 inside the 0.4 y-range; matches caption and rendered fig-note ("two peaks" is hard-coded text but true). Eq terms P(·), θ registered. Check-yourself answers correct. No quotation of 15+ words. "Where the analogy breaks" present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
