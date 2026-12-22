---
page: continued-pretraining
kind: concept
reviewed: 2026-12-22
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "{ tex: 'r', symbol: 'ω', meaning: 'the replay share..." | The equation renders the replay share as r, but tags it with symbol ω. In notation.yaml bare r is the reward (introduced in rl-basics) and ω is "data-mixture weights, the share of each data source", a vector summing to 1. The displayed letter clashes with the registry's r, and the term's symbol does not match the letter shown. | Replay share written ω_old, matching the ω symbol, in the equation and read text. |
| 2 | error | "Restarting at the original peak disturbs too much" (also caption: "warms it up again to a moderate peak") | Contradicted by the cited source. Ibrahim et al. pretrained with η_max = 3·10⁻⁴ and their continual-pretraining runs re-warm to that same η_max; it is the setting with which they match re-training from scratch. Their sweep (1.5·10⁻⁴, 3·10⁻⁴, 6·10⁻⁴) found a trade-off: higher η_max gives more forgetting and more adaptation, lower the opposite. They do not find the original peak too disruptive, nor recommend a "moderate" lower peak as the usual compromise. The figure re-warms to 0.5 of the original peak, which matches neither their recipe nor a sourced practice. | Rewritten as a trade-off (higher peak: more adaptation, more forgetting); Ibrahim et al. re-warmed to the original peak. The figure shows both the original peak and a lower one, with the caption updated. |
| 3 | misleading | "even for large models" | Gururangan et al. adapted an off-the-shelf RoBERTa-base (about 125M parameters). The paper makes no claim about large models and lists efficient adaptation of large pretrained models to distant domains as future work. On a site about LLMs, "large models" will be read as today's LLMs. | Now scoped to RoBERTa-base in four domains and eight tasks, with Ibrahim et al.'s 10B results for larger models. |
| 4 | misleading | "A few percent of original data in each batch reduces forgetting" | Ibrahim et al. used 5% replay for the weak English→English shift, but 25% for the stronger English→German shift (sweeps 0.5% to 50%). The page explicitly covers new languages, for which their recipe needed a quarter of the data, not a few percent. They advise testing replay fractions for each use case. | Now: 5% for a mild English shift, 25% for German; the share depends on distance. |
| 5 | misleading | "similar general-purpose data can stand in" | Unsourced, and the cited source treats it as an open question: for models whose data is undisclosed, Ibrahim et al. suggest synthetic data or distillation as a promising direction and leave it to future work. Their replay always uses the original dataset. | Now says what can stand in for the original data is an open question. |
| 6 | imprecise | "together match retraining from scratch on all the data" | The match is conditional: shown at 405M for a weak (Pile→SlimPajama) and a strong (English→German) shift, and at about 10B only for the weak shift (average loss 1.89 vs 1.87 for the union baseline, Table 4), measured by final loss and an average of LM benchmarks, on datasets of 200B to 300B tokens. | Added the conditions (405M for both shifts, 10B for the English one). |
| 7 | imprecise | "a large network has room for both, which is why" | An unsourced causal explanation presented as the reason modest replay works. Neither cited source makes this argument. | Hedged to "plausibly", with the sourced observation. |
| 8 | nit | `<Figure caption="The original run ends at a low...">` | The Figure has no `kind`, so it renders the default label "Computed from the equations on this page". The schedule is hand-drawn, not computed from the page's replay equation. | Figure marked kind="sketch". |

Sources opened: ibrahim-2024: arXiv PDF (first ~100K characters: method, learning-rate sweeps, replay sweeps, scales, Table 4, discussion of undisclosed data); gururangan-2020: arXiv abstract and PDF (model used, Table 1 corpus sizes, per-domain gains, TAPT after DAPT)

Checks run: Python block with `python3 -I` from /tmp (outputs 0.0 0.0 1.5 and 0.25 0.114 0.787 match the comments and the worked example); RewarmSchedule.astro read (original run warms to 1.0, cosine to 0.1; CPT re-warms 0.1 to 0.5 then decays to 0.1, matches caption wording but see #2); Eq terms checked against content/notation.yaml (r, ω, L); Figure kind checked against Figure.astro defaults; links checked against mid-training.mdx

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
