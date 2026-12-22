---
page: actor-critic
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "λ = 0.95 is a common default, including in LLM frameworks" | The page's own example framework contradicts this: verl's `verl/trainer/config/ppo_trainer.yaml` (main) sets `algorithm.lam: 1.0` and `gamma: 1.0`. NeMo RL's PPO guide does give `gae_gamma` 1 and `gae_lambda` 0.95, so the closing sentence about NeMo RL is correct. A reader who sees "λ = 0.95 ... including in LLM frameworks" and then the verl config key is likely to assume verl uses 0.95 too. The GAE paper reports λ in [0.92, 0.99] working best in its control tasks and calls [0.9, 0.99] usually best; PPO's MuJoCo setting is 0.95. | Now: λ_GAE = 0.95 is a common choice (the PPO paper's control tasks); LLM setups usually set γ = 1 and some use λ_GAE = 1. Framework defaults are no longer quoted. |
| 2 | imprecise | "With λ = 0 the advantages are the TD errors" | Notation: CLAUDE.md rule 5 and notation.yaml say GAE's mixing weight is always λ_GAE and that bare λ is weight decay. The prose, the Deeper box ("λ chooses between two errors", "λ = 0.95"), the second Check-yourself and the final sentence all use bare λ. The equation correctly uses λ_GAE. | λ_GAE throughout the prose, the Deeper box and Check yourself. |
| 3 | imprecise | "advantage Â = r + γV(s′) − V(s)" (diagram label) | ActorCriticDiagram labels the one-step TD error as "the advantage Â". The page's equation defines Âₜ as the GAE sum, which equals δₜ only when λ_GAE = 0. The label also drops the step index that notation.yaml requires on Â_t. | The diagram now labels δₜ = r + γV(sₜ₊₁) − V(sₜ), the one-step advantage. |
| 4 | imprecise | "minus the average reward of other responses to the same prompt" | The linked GRPO page defines Âᵢ = (rᵢ − mean(r₁…r_G)) / std(r₁…r_G). The mean includes the response itself, not only "other" responses (that is RLOO's leave-one-out baseline), and GRPO also divides by the group's standard deviation. | Now: the mean reward of a group of responses, divided by the group's standard deviation. |
| 5 | nit | "δ = 0 + 0.7 − 0.3 = 0.4" | Notation: CLAUDE.md says the TD error is δ_t and that bare δ is backprop's error signal. | Now δₜ. |
| 6 | nit | "runs often train the value head briefly before updating the policy" | No cited source supports "often". Both frameworks named on the page default to no warm-up: verl `trainer.critic_warmup: 0`, and NeMo RL `policy_training_start_step` 0, although NeMo's guide example uses 10 critic-only steps. Also, in LLM PPO the critic is usually initialized from the reward model or a language model, so it is not "random" (this page's own previous bullet says so). | Now "An untrained value head … some runs train the critic alone for a few steps". |
| 7 | nit | "the critic only acts as a baseline, which cannot bias the gradient" | This is true for complete episodes. If a rollout is truncated and bootstrapped with V at the cut, the critic still enters at λ_GAE = 1. The GAE paper's claim (γ-just "regardless of V's accuracy") is for the infinite sum. Fine for LLM episodes that end at EOS. | Added "for complete episodes". |
| 8 | nit | "NeMo RL's PPO defaults are γ = 1 and λ = 0.95" | Verified in the NeMo RL PPO guide, but neither framework is in content/sources.yaml (CLAUDE.md rule 4: facts are sourced). | Default values dropped; the tooling note says to check the version's default. |

Sources opened: schulman-2016-gae: full PDF; TD residual, GAE sum, lambda=0 and lambda=1 cases, bias statements and experimental lambda ranges all checked; sutton-barto-2018: book landing page opened, full PDF (incompleteideas.net/book/RLbook2020.pdf) could not be fetched (robots.txt unreachable, two tries), so nothing attributed only to the textbook was verified against it; extra, for the framework sentence: verl ppo_trainer.yaml on GitHub main (gamma, lam, adv_estimator, critic_warmup) and the NeMo RL PPO guide (gae_gamma, gae_lambda, warmup); ouyang-2022 PDF (value function initialized from the RM), opened for the PPO page and used here.

Checks run: Python block with python3 -I (both printed arrays match the comments and the worked-example text exactly); worked example re-derived by hand from the code (TD errors and return-minus-V); Check-yourself 1 arithmetic (0 + 0.7 - 0.3 = 0.4) correct; ActorCriticDiagram.astro read against the caption and the equation; equation symbols checked against notation.yaml (delta_t, r, gamma, V(s), lambda_GAE, A-hat_t); claims about linked pages grpo, advantage-baselines, value-functions, ppo checked.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
