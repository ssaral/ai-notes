---
page: second-order-methods
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Near a minimum it converges quadratically, roughly doubling the number of correct digits" | B&V §9.5.3 prove quadratic convergence under strong convexity (Hessian ⪰ mI) and a Lipschitz-continuous Hessian. Near a degenerate minimum (zero curvature, as x⁴ has), Newton converges only linearly. The brief asks for Newton's properties to be stated with their conditions. | Fixed: quadratic convergence stated near a minimum where the Hessian is positive definite and changes smoothly. |
| 2 | imprecise | "it takes the same size of step in a steep direction" | Gradient descent uses the same learning rate in every direction, but its step η·∂L/∂θᵢ is *larger* in steep directions, not the same size. The problem is that the step is too large across steep directions and too small along gentle ones. The sentence as written says something false about step length. | Fixed: "with the same step size (learning rate) in a steep direction as in a gentle one". |
| 3 | nit | "That is why one Newton step solves a quadratic and why the method is affine invariant." | Affine invariance (B&V §9.5.1) does not follow from dividing by curvature per eigen-direction. It is a separate property: the step transforms with any invertible linear change of coordinates. | Fixed: affine invariance stated as a separate property. |
| 4 | nit | "solving with it would cost on the order of 10²⁹ operations" (Check yourself) | Correct ((7 × 10⁹)³ ≈ 3.4 × 10²⁹), but this arithmetic is not written out, unlike the 4.9 × 10¹⁹ entries. CLAUDE.md exempts Check-yourself numbers only when their arithmetic is written in full. | Fixed: (7 × 10⁹)³ ≈ 3.4 × 10²⁹ written out. |
| 5 | nit | "Shampoo keeps similar per-layer matrix statistics" | No Shampoo source is in the page's `sources`. The claim is fine and the linked page covers it. | Left: the claim is brief and the linked Shampoo page carries the source. |

Sources opened: boyd-vandenberghe-2004: free PDF opened, chapter 9 read; confirmed that §9.5 covers the Newton step as minimizer of the second-order Taylor model and affine invariance. §9.5.3's quadratic-convergence analysis assumes strong convexity (∇²f ⪰ mI) and an L-Lipschitz Hessian; "the number of correct digits doubles at each iteration" holds in the quadratically convergent stage; §9.7.2 gives a Cholesky cost of (1/3)n³; martens-grosse-2015: arXiv abstract opened; confirmed blocks of the Fisher approximated as "the Kronecker product of two much smaller matrices" and updates "only several times more expensive to compute" than plain stochastic gradient; dauphin-2014: arXiv PDF opened; confirmed that Newton makes saddles attractive, that damping removes negative curvature at the price of small steps, the trust-region framing, and saddle-free Newton with 1/|λᵢ|.

Checks run: Minimal code with `python3 -I`: outputs match the comments and the worked example ([0, 0]; 20 Newton iterations; 13,295 GD iterations; 1e12 entries / 2 TB; 1e18 / 2e6 TB). NewtonRosenbrock: ran `rosenbrockRuns(40, 20000)` from src/lib/landscape.ts with `npx tsx`. The fig-note's 20 and 13,295 match. Newton's last f values (7.8e-5, 2.8e-7, 8.5e-12, 3.7e-21) have log-ratios 1.6, 1.7, 1.8, which supports "roughly squares". The lib's Hessian matches the Minimal code's.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
