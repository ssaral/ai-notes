---
page: value-functions
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "repeating the update until nothing changes (value iteration)" | The displayed equation is the Bellman equation for a fixed policy (an average over the policy's choices); repeating it is iterative policy evaluation. Value iteration repeats the optimality update with a max over actions: Sutton and Barto (4.10) is "identical to the policy evaluation update (4.5) except that it requires the maximum". The figure and the 1 / 0.9 / 0.81 numbers come from value iteration (max), the −0.31 / 0.27 numbers from policy evaluation (mean); the page uses one name for both. | Now distinguishes policy evaluation (the displayed equation) from value iteration (max over actions, as in the figure). |
| 2 | imprecise | "That critic is as large as the policy" | Not always: InstructGPT's value function was "initialized from the RM", a single 6B model used for all policy sizes including 175B (Ouyang et al., 2022, App. C), and the site's rlhf page says InstructGPT used a reward model "far smaller than the policy". Shao et al. (2024) support "typically of comparable size". The claim also carries no source on this page (only sutton-barto-2018 is cited), and "which is why PPO needs four models" mixes cause: four models are needed regardless of size. | Now "typically about as large as the policy (Shao et al., 2024), though InstructGPT used one 6B critic for policies up to 175B"; both sources added. |
| 3 | imprecise | "value of a cell 0.9 times the value of the best neighbour" | False for cells next to the goal: (0,2) is worth 1.0, while its best neighbour is the terminal goal whose value is 0 (or the cell (0,1) at 0.9). The answer's reasoning (no reward except at goal and pit) holds only for cells not adjacent to a terminal. | Question now "a cell not next to the goal or the pit". |
| 4 | imprecise | "it is the baseline that makes policy gradients practical" | Overstated: the linked advantage-baselines page lists batch-mean and group-mean baselines that need no value function, and GRPO is practical without one (this page's own Deeper says so). | Now "one common baseline for policy gradients". |
| 5 | nit | "the cell beside the pit −0.31" | Two cells are beside the pit: (1,2) at −0.31 and (2,3), below it, at −0.47 for the random walker. Also "points away from it": the arrow at (1,2) points up, towards the goal's neighbour, not away from the pit. | Now "the cell left of the pit", which "points up, not into the pit". |
| 6 | nit | "is a learned value-like judgment (reasoning-models)" | A process-reward-models page exists (status stub); the claim is about PRMs, so the link target should be that id. | Now links process-reward-models as well as reasoning-models. |

Sources opened: sutton-barto-2018: 2018 PDF copy, Ch. 3 to 4 (the Bellman equation for v_π is an expectation over the policy's actions; value iteration (4.10) is "identical to the policy evaluation update (4.5) except that it requires the maximum"; v_π in terms of q_π is Exercise 3.12). For claims the page makes without a source I also opened ouyang-2022 (value function initialized from the 6B RM and used with 1.3B, 6B and 175B policies) and shao-2024-deepseekmath (value model "of comparable size as the policy model"; last-token reward complicates value training)

Checks run: Python block with python3 -I from /tmp (best row [0.81 0.9 1. 0.], best[1,2] 0.9; random row [0.05 0.13 0.27 0.], rand[1,2] −0.31: matches the comments and the worked example); extended the block to print the full grids and greedy arrows (values agree with the GridworldValues figure code, 100 sweeps vs 500 give the same rounded values); equation checked against notation.yaml (V(s), Q(s, a), r, γ, 𝔼)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
