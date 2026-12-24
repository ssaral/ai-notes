---
page: automatic-differentiation
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "There are three ways to get derivatives by computer" | Baydin et al., cited for this sentence, list four categories: manual differentiation, numerical, symbolic and automatic. | Fixed: "Besides working them out by hand, there are three ways". |
| 2 | imprecise | "the cost is a small multiple of running the program" | This is true per pass, or for reverse mode on a scalar output. A full gradient by forward-mode AD costs n passes, which the page's own figure shows (2,800 evaluations at n = 1000). Placed in a bullet that contrasts AD with numerical differentiation's n evaluations, it reads as a claim about any AD gradient. | Fixed: per pass, with reverse mode giving the whole gradient in one pass. |
| 3 | imprecise | "so reverse mode wins by a factor of the number of inputs" | The advantage grows in proportion to n, but it is not n. The page's Minimal code gives 579 at n = 1000 (about 0.58n), and its figure gives about 1,077. Each reverse pass costs a constant factor more than a forward-mode pass. | Fixed: "a factor that grows in proportion to the number of inputs". |
| 4 | imprecise | "the main reason training needs more memory than running the model" | Saved activations are one large term, but gradients and optimizer state (about 16 bytes per parameter with Adam, against 2 for inference weights) are another. The site's gpu-memory-and-bandwidth page lists all four, and activation-checkpointing says activations "can" exceed the rest (at long sequences), not that they always do. | Fixed: "a main reason, with gradients and optimizer state". |
| 5 | nit | "combining the two modes gives Hessian-vector products ... (second-order-methods)" | The claim is correct (Baydin et al., reverse-on-forward). But the linked page second-order-methods is a stub, so the link gives the reader nothing. The written page jacobian-hessian covers Hessian-vector products. | Fixed: jacobian-hessian linked as well. |
| 6 | nit | "each about as expensive as a forward pass" (Check yourself) | A forward-mode pass carries a tangent next to every value, so it costs a small multiple of a plain pass. In the page's own code (Dual), add costs 2 operations against 1 and multiply 4 against 1. | Fixed as suggested. |
| 7 | nit | "counted operation by operation while computing it four ways" (caption) | Only three of the four curves compute the gradient; the fourth is one plain evaluation, plotted as a reference. Also, `gradientCost` counts 1 − t² as one operation in forward mode but as two in reverse mode, which shifts the "2,800 times" figure slightly (to about 3,000 with consistent counting). | Fixed: caption says three ways against one plain evaluation; gradientCost now counts t² in forward mode too, consistently with reverse mode. |
| 8 | nit | "Run the program on a computational-graph. Forward mode asks..." | The checklist asks Plain-words to give one analogy and say where it breaks. This section has no analogy, so there is no limit to name. | Fixed: added an analogy (dyeing springs against tracing water back) and where it breaks. |

Sources opened: baydin-2018: JMLR page and PDF (first 100K of 125K characters). Checked: four categories of derivative methods (manual, numerical, symbolic, AD); the reverse-mode cost factor "c < 6 and typically c ∼ [2, 3]"; O(n) evaluations for a numerical gradient, with truncation and round-off error; reverse-mode storage proportional to the number of operations in the worst case; backpropagation as a special case of AD; Hessian-vector products by combining forward and reverse mode. goodfellow-2016: chapter 6 HTML (general back-propagation material; no specific claim on this page depends on it).

Checks run: Python block with `python3 -I` from /tmp: 2.5839 2.0 (twice), 2.5839; 10 1020 175 6; 100 109200 1885 58; 1000 10992000 18985 579. These match the comments and the prose ("579 times"). I checked the worked example by hand: 3 + cos 2 = 2.5839, cos 2 = −0.4161. GradientCost via `npx tsx` on `gradientCost` for n = 10 to 1000: evalOps = 5n − 3, reverse/eval = 2.6, forward/eval = 2,799.9 at n = 1000, maxDiff = 0. These match the rendered fig-note in dist/ ("2.6 times", "2,800 times", "identical gradients"). The caption's claim of n² growth for finite differences and forward mode holds (5.0M and 14.0M operations at n = 1000). Eq symbols v̇_i and v̄_i are in notation.yaml, and the forward and reverse sums are correct. The parameter-count-flops page's 2N + 4N supports "backward about twice the forward".

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
