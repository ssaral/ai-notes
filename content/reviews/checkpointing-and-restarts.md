---
page: checkpointing-and-restarts
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Checkpointing every 3 hours instead would lose 49.1%, 51.3% and 59.6%" | A 3-hour interval is about equal to the 3.09-hour MTBF, far outside the condition the page itself states (interval ≪ M). With memoryless failures and no restart time, the exact expected loss is about 41%, 43% and 50%. The 5-minute case also strains the approximation (τ*/M = 0.23): the exact optimum loses 21.5%, not 23.2%. The page flags only the 20-minute case (exact 39.5% vs 46.4%). The qualitative lesson holds. | Fixed: the Minimal code adds the exact loss for random failures, 1 − τ/(M(e^((τ+c)/M) − 1)); the prose gives the exact values at the optimal intervals (10.0%, 21.5%, 39.9%) and reports the 3-hour case only from the exact expression (41.3%, 43.3%, 49.9%), saying it is far outside the rule's range. |
| 2 | imprecise | "\tau^{*} = \sqrt{2\, c_{\text{ckpt}} M_{\text{fail}}}" (also "the best interval $\tau^{*}$") | Bare τ is registered as the softmax temperature (CLAUDE.md rule 5). τ* is not a coloured term, so the build does not catch the clash. | Fixed: τ*_ckpt in the equation, prose and Check-yourself. |
| 3 | nit | "Sharded checkpoints ..., asynchronous writes ..., and keeping recent state in memory" | These techniques have no cited source. The only support on the page is Llama 3 Sec. 3.3.1/3.3.4, which says only that they aimed to minimize GPU pause time during checkpointing and reduced checkpointing time. | Fixed: the bullet now cites only Llama 3's effort to shorten the checkpoint pause and describes splitting or background-writing the save in general terms. |

Sources opened: dubey-2024-llama3: arXiv PDF Sec. 3.3.4. Checked: >90% effective training time; 54-day snapshot; 466 interruptions, 47 planned and 419 unexpected; about 78% from confirmed hardware issues or suspected hardware-related issues; significant manual intervention only three times. Sec. 3.3.1 on checkpointing pause time also read. zhang-2022-opt: arXiv PDF Sec. 2.5. Checked: at least 35 manual restarts, over 100 hosts cycled over 2 months, an estimated 70+ automatic restarts, flagged nodes cordoned off and training resumed from the last checkpoint, divergences handled by lowering the LR and restarting from an earlier checkpoint. young-1974-checkpoint: could not be opened (doi.org and dl.acm.org both returned client errors). The formula τ* = √(2cM) and its conditions match the bibliography note and the standard statement, but I could not check them against the paper itself.

Checks run: Python block with `python3 -I` from /tmp: all four lines match the comments and the worked example (3.09 h; 19/43/86 min; 10.4/23.2/46.4%; 49.1/51.3/59.6%). `bestInterval` and `lostFraction` via `npx tsx`: fig-note values in dist (19, 43, 86 min; 10.4, 23.2, 46.4%) match. Caption states first order, Llama 3's 419/54 days and that restart time is left out, which matches CheckpointCost.astro (rHours = 0). Derivative check: minimizing c/τ + τ/(2M) gives τ* = √(2cM), and the two terms are equal there, as the read text says. I also compared the first-order formula with the exact expected loss under memoryless failures (restart 0): finding 1. Check-yourself answer √0.5 ≈ 0.71 is correct. Eq terms W_lost, τ_ckpt, c_ckpt and M_fail are registered with matching meanings. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
