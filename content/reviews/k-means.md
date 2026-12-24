---
page: k-means
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Each round can only shorten the total walking distance" | k-means moves each centre to the *mean* of its points, which minimizes the total *squared* distance, not the total distance. With the mean update the total walking distance can grow: households at 0, 0 and 10 with the office at 0 walk 10 in total; moved to the mean 3.33 they walk 13.3. (Moving to a median would shorten it, but that is k-medians.) The analogy teaches the wrong objective. | Fixed: the analogy now says squared walking distances, with a note that the middle is the average position. |
| 2 | imprecise | "first written down by Lloyd at Bell Labs in 1957" | Lloyd's paper treats one-dimensional quantization of a signal amplitude with a continuous probability distribution, not clustering finite sets of points in several dimensions; his alternation is midpoint boundaries and interval centroids. The page presents the point-cloud, nearest-centre algorithm as what Lloyd wrote down. | Fixed: Lloyd described the alternation for a one-dimensional quantizer; applied to points it is k-means. |
| 3 | imprecise | "and the algorithm stops, at a point where neither step changes anything (Lloyd, 1982)" | Lloyd shows the noise is non-increasing and that limit points satisfy both conditions (convergence if the stationary point is unique); for a continuous distribution there is no finite stopping. Finite termination comes from the finite number of assignments of a finite data set (the page's own Check-yourself argument), which is not in Lloyd. | Fixed: Lloyd cited only for non-increase and the stationary limit; stopping argued from finitely many assignments without citing him. |
| 4 | nit | "\bigl\lVert x_i - \mu_{c(i)} \bigr\rVert^2" | Notation: c(·) is registered as an n-gram count ("how many times a word sequence occurs"); here c(i) is the cluster assigned to point i. | Fixed: a(i) instead of c(i). |
| 5 | nit | "the objective, which always falls as k grows" | True of the best achievable objective (non-increasing in k), not of what Lloyd's algorithm returns: a run with larger k can end at a worse local minimum than a run with smaller k, as the page's own 230.3 vs 598.6 spread shows. | Fixed: "whose best value always falls". |
| 6 | nit | "there are only finitely many ways to assign the points" | The argument needs ties handled consistently (a point keeps its centre when another is equally near); otherwise assignments can change without the total falling, and the finiteness argument does not rule out cycling. | Fixed: strict switching rule added. |

Sources opened: lloyd-1982: the DOI and IEEE Xplore pages returned no text; read the full paper from the copy at stat.cmu.edu (LloydKMeans.pdf). Confirmed: Bell Labs draft, log date 31 July 1957, published 1982; the problem is quantizing a single real variable (a sample's amplitude) under a continuous distribution F; Method I alternates boundaries midway between levels and levels at interval centroids; the noise is non-increasing, limit points satisfy both conditions, and the sequence converges if the stationary point is unique; the conditions are necessary but not sufficient and there can be several local minima (examples in Appendix B). goodfellow-2016: deeplearningbook.org chapter 5, section 5.8.2 (the two-step algorithm; clustering is "inherently ill posed"; many clusterings can each match some real property).

Checks run: Python block with `python3 -I` from /tmp: output [2208.7 402.4 223.3 203.8] 203.2 True / centroids / 230.3 598.6 16, matches the comments and every prose number. KmeansSteps.astro via `npx tsx` on src/lib/classic.ts blobs/kmeans: SSE 2285, 375, 193, 174.0, 173.1 then constant (never increases; constant from iteration 5 on, as the fig-note says); first assignment counts 1/68/81; final centroids (−0.28, 0.28), (4.12, 0.89), (1.07, 4.16) near the true centres; matches caption and rendered fig-note. Check-yourself mean (1, 1) correct. Eq terms μ_j/k_cl registered. No quotation of 15+ words. "Where the analogy breaks" present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
