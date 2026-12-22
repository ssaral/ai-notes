---
page: rl-basics
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "RL for LLMs starts from an SFT model and stays close" | Stated as universal, but the site's own reasoning-models page says DeepSeek-R1-Zero was trained with GRPO "straight from the base model, with no SFT" (DeepSeek-AI, 2025), and the linked grpo page says DAPO "drops the KL term" (Yu et al., 2025). Ouyang 2022 supports SFT-then-RL with a KL penalty for InstructGPT only. The real reason exploration works is that RL starts from a pretrained model, not that it starts from SFT or uses a KL term. | Now: RL starts from a pretrained model, usually after SFT (Ouyang et al.), though R1-Zero started from the base model (deepseek-2025-r1 added); it often keeps the model close with a KL penalty. |
| 2 | imprecise | "exploring from a random policy over 100,000 tokens is hopeless" | Ambiguous: reads as sequences 100,000 tokens long. The intended quantity is vocabulary size, which varies (e.g. 32K to 256K) and is not given a source here. | Now "choosing among tens of thousands of tokens at every step". |
| 3 | imprecise | "Every update needs fresh responses from the current policy" | Not true of PPO, the main LLM RL method: the site's ppo page summary is "Reuse each batch of samples for several updates", and InstructGPT split each batch of 512 rollouts into 8 minibatch updates (Ouyang 2022, App. C). The cost claim "dominated by generation" is also not supported by either cited source. | Now: each batch of updates needs fresh responses from a recent policy (PPO reuses a batch), so generation is a large share of the cost. |
| 4 | imprecise | "for an LLM, typically zero until a score for the whole response" | The page's own source adds "a per-token KL penalty from the SFT model at each token" (Ouyang 2022), so in RLHF-with-PPO the per-token reward is nonzero at every token. True only of the task reward. | r's meaning now separates the task reward from a per-token KL penalty. |
| 5 | imprecise | "Each episode is a single response, the "moves" are tokens" | True of single-turn RLHF/RLVR; the site's agentic-rl page trains on multi-turn episodes with tool calls and environment observations. The check-yourself answer ("the episode is one complete response to one prompt") repeats this without qualification. | Now "in single-turn training" in both places, linking agentic-rl for multi-turn episodes. |
| 6 | nit | "adds up to infinity, so returns cannot be compared" | With γ = 1 an infinite stream of rewards can diverge (it need not: e.g. rewards that cancel or vanish). Also the code comment "10.0 at most" prints a rounded 9.9997 for 100 rewards. | Now "can add up to infinity"; the code comment says 9.9997, approaching the bound of 10. |
| 7 | nit | aliases: mdp, markov-decision-process | The aliases send readers searching "MDP" to this page, but the page never uses the term or states the Markov property. | Added a sentence naming the Markov decision process and the Markov property. |

Sources opened: sutton-barto-2018: book page and a 2018 PDF copy (Ch. 3 to 5 readable; checked returns, v_pi and q_pi definitions; the page makes no specific claim beyond "standard introduction"); ouyang-2022: arXiv PDF incl. Appendix C (bandit environment, per-token KL penalty, RL starts from the SFT model, no discount on GAE, single 6B RM/value function, one inner PPO epoch over 8 minibatches)

Checks run: Python block with python3 -I from /tmp (outputs [0.729, 0.81, 0.9, 1.0], [1.0, 1.0, 1.0, 1.0], 10.0: match comments and worked example); RlLoop figure SVG read against caption (consistent); equation checked symbol by symbol against notation.yaml (π, G_t, γ, r, 𝔼 all registered with matching meanings); cross-checked against linked/related pages grpo, reasoning-models, ppo, agentic-rl

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
