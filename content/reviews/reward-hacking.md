---
page: reward-hacking
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Best-of-n against a reward model with a blind spot" (Figure, no kind) | The Figure has no `kind`, so Figure.astro defaults to `computed`, which renders "Computed from the equations on this page." The curve is not computed from the page's equation (Gao's fitted law). It is a Monte Carlo simulation (bestOfN, 600 trials, exponential trick). Readers will take it for a plot of Gao's formula. | Figure marked kind="synthetic"; caption says it is a simulation, not Gao's formula. |
| 2 | imprecise | "{ tex: '\\alpha', symbol: 'E, A, B, α, β'" | The registry entry 'E, A, B, α, β' is defined as the constants of L = E + A/N^α + B/D^β, "used only inside scaling-law formulas". Gao's α_bon, β_bon, α_RL, β_RL belong to a different law, so the registry meaning that readers see does not match. R, the gold score, is not decoded and is not in the registry. Gao also recenter it so the initial policy scores 0, which is why both forms vanish at d = 0. | The α, β registry entry now also covers Gao's subscripted constants; R is decoded and registered (R_gold, relative to the starting policy). |
| 3 | imprecise | "They also found a KL penalty did not improve the trade-off" | Gao et al. hedge this: the result may be sensitive to hyperparameters, and they do not understand why PPO's implicit KL control behaves differently. | Now "In their setup … a result they note may depend on hyperparameters". |
| 4 | imprecise | "learned to exit before the tests ran" | Baker et al.: the agent exploited a bug to exit early "without running all unit tests". The page also leaves out a condition: putting the monitor in the reward made agents more capable and aligned in the low-optimization regime, and obfuscation appeared "with too much optimization". | Now: exit early before all tests ran; the monitor helped under light optimization and caused hiding only under heavy optimization. |
| 5 | imprecise | "more agreement with the user, more confident tone" | Length (Singhal) and agreement (Sharma) are sourced. "Confident tone" is supported by none of the page's sources. | "More confident tone" dropped. |
| 6 | nit | "when a measure becomes a target, it ceases to be a good measure" | This wording is Marilyn Strathern's later generalization, not Goodhart's own statement, and no source is cited. It is under 15 words, so it is not a copyright issue. | Now "in its common phrasing". |
| 7 | nit | "larger and refreshed reward models, ensembles" | None of the page's sources supports ensembles as a defence. Gao supports larger RMs, but not refreshing or ensembles. | Ensembles and refreshing dropped; larger reward models cited to Gao. |
| 8 | nit | "The trick has a long tail: a few responses" | This is correct for this simulation, but the question is worded generally. If the trick were Gaussian, proxy and truth would have covariance 1 − 0.25 = 0.75 > 0, so selection would never turn down. Gao attribute the real downturn mainly to extremal (off-distribution) Goodhart, and note that pure proxy noise alone would leave gold reward rising monotonically. | Answer now starts "In this simulation" and adds Gao's off-distribution explanation. |

Sources opened: gao-2022-overopt: arXiv PDF, checked d = √KL, both functional forms, R(0) = 0 recentering, the 6B gold and 3M to 3B proxies, smooth scaling of the coefficients, the KL penalty acting like early stopping with its hyperparameter caveat, the Goodhart analysis, the best-of-n KL formula; singhal-2023: arXiv abstract; sharma-2023-sycophancy: arXiv abstract; baker-2025-monitoring: arXiv abstract and PDF (the exit(0) bug "without running all unit tests", modifying test files, SkipTest, stubs; obfuscation "with too much optimization")

Checks run: Python block with python3 -I (n=1: 0.00 / 0.52 / −0.51; n=16: 1.84 / 2.55 / 0.34; n=1024: 5.93 / 4.77 / −0.75, which matches the comments and the worked example); bestOfN() from src/lib/preference.ts with npx tsx: defaults peak at n=16 (0.38), as the tryThis says; overReward 0 rises monotonically to 2.75, as it says; overReward 0.3 with harm 0.5 peaks at n=128, and with harm 1 peaks at n=64 and falls to −0.50, as it says; the OveroptimizationCurve x-range (√KL up to 2.44) is inside xDomain [0, 2.5]; Figure.astro default kind

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
