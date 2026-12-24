---
page: instruction-data
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "InstructGPT's prompts were mostly generation (45.6% of its reward-model prompts)" | 45.6% is the largest category but not most of the prompts (Ouyang et al., Table 1: generation 45.6%, open QA 12.4%, brainstorming 11.2%, chat 8.4%, then smaller categories). | Fixed: "InstructGPT's largest category was generation". |
| 2 | imprecise | Figure caption: "Published sizes of four instruction datasets, on a log scale" | A `kind="data"` figure must name its sources in the caption (CLAUDE.md, Figure component); this caption names none, though the built page appends "sources in the caption". The sources are only in the component's code comment. | Fixed: the caption names the four sources in bar order. |
| 3 | imprecise | "the person-hours behind the three written ones: 167 for 1,000 examples" | LIMA's 1,000 training examples were not written for the dataset: 750 were taken from community forums (400 Stack Exchange, 200 wikiHow, 150 Reddit r/WritingPrompts), 200 were written by the authors and 50 came from Super-NaturalInstructions (Zhou et al., Table 1 and Section 2). InstructGPT's 13k prompts likewise come partly from API users, not only labelers. So "written" at 10 minutes each describes neither set. | Fixed: LIMA's composition (750 from forums, 50 from a task collection, 200 written by the authors) is stated, and the person-hours estimate is removed from prose and code (LIMA note extended). |

Sources opened: ouyang-2022: arXiv PDF (Section 3.2: about 13k SFT training prompts from the API and labeler-written; Table 1 percentages, which Section 3.2 says are for the RM dataset's API prompts). wang-2023-self-instruct: arXiv PDF (175 seed tasks; GPT-3 davinci; ROUGE-L below 0.7 to join the pool; Table 1 52,445 instructions; Table 2: 200 sampled, 92% valid tasks, 54% all fields valid). zhou-2023-lima: arXiv PDF (65B LLaMA on 1,000 curated examples, no RL; Superficial Alignment Hypothesis; Table 1 composition). touvron-2023-llama2: arXiv PDF (Section 3.1: stopped at 27,540 annotations; tens of thousands enough; loss zeroed on prompt tokens). wei-2022-flan: arXiv abstract (137B model instruction-tuned on over 60 NLP tasks verbalized via instruction templates). All numbers on the page match their sources.

Checks run: Python block with `python3 -I` from /tmp: output matches every comment and the Worked example (167, 2,167 and 4,590 person-hours; ROUGE-L 0.86 drop, 0.15 keep; hand check: 6 shared words of 7 gives 0.857). InstructionSizes.astro read: four bars with the published sizes (1,000; 13,000; 27,540; 52,445). Eq symbol P(·) registered; y matches its registered meaning (the target). Check-yourself answers checked (Llama 2 also zeroes the prompt loss; 0.7 threshold matches Self-Instruct). No quotation of 15+ words. "Where the analogy breaks" present.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
