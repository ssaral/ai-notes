---
page: convolutional-networks
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "only 76 are not zero and those 76 are copies" | The kernel is [−1, 0, 1], and its middle weight is zero. The band of the 38 × 40 matrix holds 38 × 3 = 114 kernel entries (copies of the 3 weights). Only 76 are nonzero because every middle entry is 0, and those 76 are copies of 2 numbers (−1 and 1), not 3. The code's `np.count_nonzero(M)` measures the zero weight, not the sharing. | Fixed: 114 band entries are copies of the 3 kernel weights; 76 non-zero because the middle weight is 0; the code prints the band count. |
| 2 | imprecise | "Locality and weight sharing are assumptions; where a task needs precise positions" | Goodfellow et al. attribute the precise-position failure to pooling ("using pooling on all features can increase the training error"). They attribute only the long-range case to the convolution prior. The page blames both on locality and weight sharing. | Fixed: pooling blamed for precise-position failures, the convolution prior for long-range interactions (Goodfellow et al.). |
| 3 | imprecise | "Vision transformers drop most of the prior... pays off with enough data" | A factual claim with no source. No ViT paper is in sources.yaml, and the linked vision-transformer page has no sources. | Fixed: softened to a description of what vision transformers do, linking the vision-transformer page, with no unsourced performance claim; the state-space remark was dropped. |
| 4 | nit | "a $k \times k$ patch summed over all input channels" | Bare k is registered as pass@k's attempts. This page has its own registered k_w. | Fixed: k_w × k_w. |
| 5 | nit | "needs tens of millions of weights" | A number not computed by code, and it depends on the unnamed "modest number" of features: 150,528 × 64 ≈ 9.6M, which is not tens of millions. | Fixed: 256 features, 38,535,168 weights, computed in the Minimal code. |
| 6 | nit | "Two stacked 3 × 3 layers see a 5 × 5 patch" | Numbers not produced by code and with no written-out arithmetic (CLAUDE.md exemptions). They are correct for stride 1. | Fixed: arithmetic written out (3 + (3 − 1) = 5, 5 + 2 = 7), stride 1 stated. |
| 7 | nit | "`nn.Conv2d(in_channels=1, out_channels=32, kernel_size=3, padding=1)`" | The PyTorch claims (padding 1 keeps 28 × 28; MaxPool2d(2) halves it) are correct but cite no PyTorch source. "Convolutions survive mainly inside some state-space and hybrid architectures" is also unsourced. | Fixed: the PyTorch line and the state-space remark were removed. |

Sources opened: goodfellow-2016: ch. 9 HTML. Checked: libraries implement cross-correlation and call it convolution; equivariance to translation; pooling is approximately invariant to small translations; the "infinitely strong prior"; and the underfitting attribution. Pooling is blamed for tasks needing precise spatial information, and convolution for tasks needing information from very distant locations. krizhevsky-2012: NeurIPS PDF. Checked "winning top-5 test error rate of 15.3%, compared to 26.2%" for ILSVRC-2012. he-2016: arXiv abstract and PDF. Checked "depth of up to 152 layers" on ImageNet, and that BN is adopted right after each convolution and before activation (sec. 3.4). lecun-1998: could not be opened (doi.org redirects to ieeexplore.ieee.org/document/726791, which returned an empty page, after one rate-limited try). The three ideas, the 0.95% error and the "about 60,000 free parameters" are unverified.

Checks run: Python block with `python3 -I`: output matches the comments ([8 9 16 17 20 21 23 24]; True; True 1520 76 3; 19,694,080 320 61544; 150,528). ConvShift.astro recomputed via npx tsx with conv1d: 38 outputs, and the shifted output equals the original shifted by 6, largest difference 0. This matches the rendered note and the caption. It uses a zero-filled shift while the Minimal code uses np.roll, which gives the same result here because x[34:40] = 0. Check-yourself 1: 3 × 3 × 64 × 128 = 73,728 (correct). Eq terms z, k_w and w_j exist in notation.yaml with matching meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
