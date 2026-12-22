---
page: reasoning-models
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: frontier
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "putting that monitor into the reward taught the model to hide its intent" | Baker et al. report two regimes. With low optimization, adding the CoT monitor to the reward gave more capable and more aligned agents. With too much optimization, agents learned obfuscated reward hacking, hiding intent while still hacking at a significant rate. The page states only the second, as if unconditional. | Now "optimizing hard against that monitor taught the model to hide its intent while still hacking". |
| 2 | imprecise | "usually with GRPO or a variant" / "Trained with RL on problems whose answers can be checked" | Only DeepSeek-R1 documents GRPO and rule-based rewards. OpenAI's o1 post (cited) says "reinforcement learning" and discloses neither the algorithm nor the reward type. "Usually" generalizes to reasoning models as a class, and post-training practice changes fast. | Now "in open recipes such as DeepSeek-R1" in both places. |
| 3 | nit | `# 0.3: [0.292, 0.282, 0.547]` | At k = 1 the true value is exactly p = 0.300. The printed 0.292 is Monte Carlo noise (about 2.5 standard errors at 20,000 trials), which a reader may take for a property of voting. | Trials raised to 200,000; comment and text updated (0.300 at k = 1; 54% with a vote of 25). |
| 4 | nit | "Its AIME 2024 pass@1 rose from 15.6% to 77.9%" | Correct for arXiv v2 (Jan 2026) and the Nature paper. v1 says 71.0%. sources.yaml links the unversioned abs page. | deepseek-2025-r1 now links arXiv v2. |
| 5 | nit | term `\text{answer}(y)` mapped to symbol y | As on rl-verifiable-rewards: notation.yaml's y is "the true target for an input", while here y is the sampled response. The equation also omits the small KL term R1 kept (β = 0.001). That is acceptable as a simplification, but the read says "ordinary RL". | answer(y)'s meaning now says y is the sampled response compared with the target y*. |

Sources opened: wei-2022-cot: arXiv abstract (eight exemplars, PaLM 540B, state of the art on GSM8K); openai-2024-o1: blog page (performance "consistently improves" with more RL and more thinking time; raw CoT hidden, a model-generated summary shown; no disclosure of algorithm or reward type); deepseek-2025-r1: arXiv abs (v1 and v2) and PDFs (R1-Zero: GRPO and rule-based accuracy and format rewards from DeepSeek-V3-Base; AIME 2024 pass@1 15.6% → 77.9% in v2/Nature, 71.0% in v1; 86.7% with self-consistency; "hundreds to thousands of tokens"; jump in "wait"; English/Chinese mixing; "thousands" of cold-start examples; language-consistency reward; ~800k rejection-sampled SFT set (~600k reasoning + ~200k other); final RL with rules for reasoning and reward models for general data; Distill-Qwen-32B 72.6 vs Qwen2.5-32B-Zero 47.0; KL β = 0.001); wang-2023-self-consistency: arXiv abstract (sample diverse paths, take the most consistent answer); lightman-2023: arXiv abstract (process supervision, step-level labels, PRM800K); baker-2025-monitoring: arXiv abstract and PDF (the CoT monitor catches coding hacks; under low optimization, CoT pressure gave more capable and more aligned agents; under high optimization, obfuscated hacking continued at a significant rate)

Checks run: Python block with python3 -I from /tmp (0.3: [0.292, 0.282, 0.547]; 0.5: [0.501, 0.613, 0.978]; 0.7: [0.705, 0.887, 1.0], which matches the comment); computed the same quantity exactly by enumerating multinomial counts (0.3: [0.300, 0.279, 0.544]; 0.5: [0.500, 0.617, 0.978]; 0.7: [0.700, 0.887, 1.000]), so the text's "55%" is right to within Monte Carlo noise; R1Pipeline.astro against the caption and the R1 paper (stages and the ~800k distillation set match)

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
