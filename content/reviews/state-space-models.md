---
page: state-space-models
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Because it is linear, the same computation can be run" | The convolution form needs the recurrence to be time-invariant as well as linear. A linear recurrence whose matrices change with the step has no convolution form. The Mamba paper makes this point: time-varying SSMs "cannot use convolutions". As written, the sentence predicts that Mamba, which is still linear in h, could be run as a convolution, and the page later says it cannot. | Fixed: "linear and the same at every step (time-invariant)". |
| 2 | imprecise | "S4 starts from the continuous-time system $x'(t) = Ax(t) + Bu(t)$" | In S4's notation x(t) is the state and u(t) the input. On this page x_t is the input and h_t the state. The parenthetical only says h_t is the state, so a reader will take S4's x as the input. | Fixed: notes that S4 writes the state as x(t) and the input as u(t). |
| 3 | imprecise | "discretizes it into this recurrence" | The A and B of the discrete recurrence are not the continuous A and B. They are discretized matrices (Ā, B̄, computed from A, B and a step size Δ). Mamba's selectivity works through Δ: a large Δ resets the state. Using the same letters for both hides where the input-dependence enters. | Fixed: the discrete matrices are said to come from the continuous ones and a step size Δ, and Mamba is said to make Δ, B and C depend on the input. |
| 4 | imprecise | "an input at step 40 sets the decay to 0" (figure caption) | SsmMemory computes `ssmRun(twoSpikes, (t) => (t === 40 ? 0 : 0.99))`: the decay is set by the step index. The input at step 40 is 0, so nothing in the input causes the reset. The Minimal code does the same (`lambda t: 0.0 if t == 40`). The caption describes an input-driven mechanism that the code does not compute. | Fixed: the caption, the panel title and the component comment say the reset is placed at step 40 by hand and that in Mamba the input would decide it. |
| 5 | nit | "keeps 0, 0, 0.0769 and 0.605 of an input" | 0.8^50 = 1.4e-5, not 0. The figure note on the same page says 1e-5 for a = 0.8, so prose and figure disagree. | Fixed: "essentially nothing (under 10⁻⁴)" for the first two channels. |
| 6 | nit | "requires: [rnn, attention-cost, linear-attention]" | The page uses linear attention only in a closing "related to" bullet. A reader can follow it without that page, and linear-attention is still a draft. katharopoulos-2020 is listed as a source but cited nowhere in the text. | Fixed: linear-attention dropped from requires; Katharopoulos et al. cited in the related bullet. |

Sources opened: gu-2022-s4: arXiv abstract (LRA state of the art on every task; Path-X at length 16k that all earlier work failed; the continuous system x'(t) = Ax(t) + Bu(t), y = Cx + Du, where x is the state and u the input). gu-dao-2023-mamba: arXiv abstract and PDF (5x inference throughput; Mamba-3B matches Transformers twice its size; state of the art on language, audio, genomics; input-dependent parameters fix the weakness on discrete data; hardware-aware parallel algorithm in recurrent mode; diagonal A, "which we also use"; time-varying SSMs "cannot use convolutions"; a large Δ resets the state). katharopoulos-2020: listed in frontmatter but no sentence on the page cites it, so nothing to check. lieber-2024-jamba (cited through the hybrid link): PDF, pure Mamba lags on in-context learning and the hybrid fixes it (checked under hybrid-architectures).

Checks run: Python block with `python3 -I` from /tmp: prints `True`, `[0. 0. 0.0769 0.605]`, `1.605 1.0`. These match the comments and the prose. SsmMemory.astro read and checked against `ssmRun` in src/lib/arch.ts. The rendered fig-note in dist gives 1e-5, 0.077, 0.61, 1.61 and 1.00, which matches the closed forms (0.8^50 = 1.4e-5, 0.95^50 = 0.0769, 0.99^50 = 0.605). Check-yourself 1: 0.9^20 = 0.1216, so "about an eighth" holds. The Eq symbol `A_s, B_s, C_s` exists in notation.yaml with a matching meaning. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
