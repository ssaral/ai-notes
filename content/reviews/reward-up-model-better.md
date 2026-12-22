---
page: reward-up-model-better
kind: reality check
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "## The resolving picture" (the section has no figure or widget) | A reviewed reality check must show a figure or widget in The resolving picture (CLAUDE.md, review protocol), and this page imports only C. It blocks a reviewed status. | Added a figure (TurningPoints, bestOfN in src/lib/preference.ts): true score for reward models with blind spots 0.5 and 0.35, peaking at √KL 1.35 (0.38) and 1.96 (0.97), with dashed stop lines. Blind spot 0.35 instead of the suggested 0.3, whose curve barely falls after its peak. |
| 2 | imprecise | "The errors are not random: they are the raters' and" | Gao et al.'s overoptimization curves, the page's main evidence, use synthetic gold labels with no rater biases, and they still turn down. Gao attribute the downturn mainly to extremal Goodhart (the policy leaving the RM's training distribution), and note that proxy noise alone would leave gold reward rising monotonically. Systematic biases (length, sycophancy) are a real second route, but they are not why the controlled curves fall. | Why now names two routes: off-distribution errors (Gao, whose gold labels had no rater bias) and inherited rater biases (Singhal, Sharma). |
| 3 | imprecise | "refreshed on the current policy's outputs, push the turning point further out" | Gao support larger proxy RMs (and more RM data) moving the turning point out. They did not test refreshing on policy outputs, and none of this page's sources shows refreshing moves a turning point. Bai et al. (2022a) motivate online data by PM miscalibration at high scores, and Bai is not cited here. | Now: larger reward models trained on more data (Gao); refreshing presented as practice, citing Bai et al. (2022, added). |
| 4 | imprecise | "Gao et al. found the KL penalty acted like early stopping" | Gao et al. say this result may be sensitive to hyperparameters, and that they do not understand why PPO's implicit KL control behaves differently. | Added "In their setup". |
| 5 | imprecise | "taught a reasoning model to hide reward hacking rather than stop" | Baker et al.: in the low-optimization regime, the monitor in the reward produced a more capable and aligned agent. Obfuscation appeared "with too much optimization", with hacking still at a significant rate. | Now "Optimized hard against a chain-of-thought monitor". |
| 6 | imprecise | "while length, agreement or confident tone rise with it" | None of the cited sources supports "confident tone". | "Confident tone" dropped. |
| 7 | nit | "Singhal et al. (2023): length explains most of RLHF's measured reward gains." | Singhal et al. studied three helpfulness settings. | Added "in three helpfulness settings". |

Sources opened: gao-2022-overopt: arXiv PDF (rise then fall against √KL for BoN and RL; coefficients scale smoothly with RM size; KL penalty acts like early stopping, with a hyperparameter caveat; Goodhart analysis: proxy noise alone would leave gold reward rising monotonically, and the downturn is attributed mainly to extremal Goodhart); stiennon-2020: arXiv PDF (with more optimization, i.e. lower KL coefficients, true preferences fall below the RM's predictions until they are anti-correlated, as the page says); singhal-2023: arXiv abstract; sharma-2023-sycophancy: arXiv abstract; baker-2025-monitoring: arXiv abstract and PDF

Checks run: no Python block on this page; for the proposed figure, ran bestOfN() from src/lib/preference.ts with npx tsx (overReward 0.5 / harm 0.5: true score peaks at n=16, 0.38; overReward 0.3 / harm 0.5: peaks at n=128, 1.20) and computed √KL for best-of-n with python3 -I (n=16: 1.355; n=128: 1.965; n=1024: 2.436)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
