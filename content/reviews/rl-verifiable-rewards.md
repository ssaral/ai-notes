---
page: rl-verifiable-rewards
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "This is debated, ... AIME 2024 pass@1 rose from 15.6% to 77.9%" | This is offered as evidence against Yue et al., but it is not. Yue et al. agree that RLVR raises pass@1. Their claim is about pass@k at large k (coverage), and a pass@1 gain is exactly what their reading predicts. "longer RL runs and stronger base models may change it" also has no source. | Rewritten: R1-Zero's pass@1 gain is consistent with Yue et al.; whether longer RL widens large-k coverage is open. |
| 2 | imprecise | "PPO, or more often GRPO" | Of the sources cited on this page, the one that named RLVR (Tulu 3) used PPO, and R1 used GRPO. Nothing cited supports "more often". This is a claim about current practice that changes fast. | Now "PPO (as in Tulu 3) or GRPO (as in DeepSeek-R1)". |
| 3 | imprecise | "The KL term is often weakened or dropped, since there is no" | The sources on this page kept the KL term: Tulu 3's RLVR used β = 0.05/0.07, and R1 used β = 0.001, a small but nonzero value. DAPO, which this page does not cite (the kl-regularized-rl page does), dropped it for a different stated reason: in long chain-of-thought training the policy is expected to move far from its start. | Now: often made small (R1 used 0.001) or dropped (DAPO, Yu et al., 2025, added to sources), with DAPO's reason. |
| 4 | imprecise | "the reference answer, or a test suite for code" | The equation reads 𝟙[answer(y) = y*]. An extracted answer cannot "equal" a test suite, so for code the check is "all tests pass", not equality. | y*'s meaning: the reference answer; for code the check is "all tests pass". |
| 5 | nit | terms answer(y) and y* both mapped to symbol y | notation.yaml defines y as "the true target for an input". Here y is a sampled response, answer(y) is an extracted string, and y* is the reference answer, so three things share one registry entry. | Terms now say y is the sampled response and y* the target. |
| 6 | nit | `re.findall(r"\\boxed\{([^}]*)\}", response)` | `[^}]*` stops at the first closing brace, so `\boxed{\frac{1}{2}}` extracts `\frac{1` and a correct answer scores 0. The closing note mentions normalization, but not this. | Comment added: no nested braces; real checkers match them. |
| 7 | nit | "rose from 15.6% to 77.9% during RL" | 77.9% is from arXiv v2 (Jan 2026) and the Nature paper. v1, the version most widely cited, says 15.6% → 71.0%. sources.yaml links the unversioned abs page. | deepseek-2025-r1 now links arXiv v2. |

Sources opened: lambert-2024-tulu3: arXiv abstract and PDF (introduces the name RLVR; RLVR uses PPO, "We decide to use PPO primarily for RLVR"; KL kept with β = 0.05 for 8B and 0.07 for 70B); deepseek-2025-r1: arXiv abs (v1 22 Jan 2025, v2 4 Jan 2026) and both PDFs (no neural RM for R1-Zero because of reward hacking at scale plus retraining cost; format reward for think tags; AIME 2024 pass@1 15.6% → 77.9% in v2 but 15.6% → 71.0% in v1; KL coefficient 0.001 for R1-Zero); yue-2025-passk: arXiv abstract (RLVR beats base at small k, base higher at large k; RLVR's abilities are capped by the base model; distillation can add new patterns); baker-2025-monitoring: arXiv abstract and PDF (exit(0) to leave before all tests ran, raise SkipTest, editing unit tests or test files so they pass trivially, which the paper calls "the most easily learned exploit"; the CoT monitor caught these)

Checks run: Python block with python3 -I from /tmp (1.0 0.0 1.0, then pass@k 0.286/0.486, 0.523/0.606, 0.712/0.66, 0.904/0.817, which matches the comments, the caption's 0.29 → 0.49 and the worked example's 90% vs 82% at k = 256); passAtK and passAtKExample in src/lib/preference.ts via npx tsx give the same values; the figure's crossover sits between k = 8 (base −0.013) and k = 9.5 (base +0.004); checked math_reward on a nested-brace answer by reading the regex (finding 6)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
