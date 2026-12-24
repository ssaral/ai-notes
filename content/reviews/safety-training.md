---
page: safety-training
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "has 'looks harmful' scores spread normally around mu" | The equation, refused share = 1 − Φ(c − μ), holds only for unit standard deviation; for scores N(μ, s²) it is 1 − Φ((c − μ)/s). The condition is in the Minimal code (N(·, 1)) but not in the equation or its reading. | Fixed: the read text says the scores are spread normally with standard deviation 1. |
| 2 | imprecise | "Bottom: published full refusal rates on XSTest's safe prompts." | The figure is `kind="computed"`, so the rendered caption ends "Computed from the equations on this page." although the bottom panel is published data. CLAUDE.md requires data figures to name their sources in the caption, and this caption does not name Röttger et al. (2024) (only the source comment does). | Fixed: split into two figures, a computed model panel and a data panel whose caption names Röttger et al. (2024). |
| 3 | nit | "symbol: 'c_refuse, μ_harm'" (rendered bare μ) | Bare μ is registered as the momentum coefficient; the page's registry entry allows it here, but the rendered equation and reading show plain μ. | Accepted: the registry entry c_refuse, μ_harm covers the bare μ on this page. |
| 4 | nit | "(Bai et al., 2022; <C id=\"rlaif\" />)" | Two Bai et al. (2022) papers are in the frontmatter (bai-2022-cai and bai-2022-hh); the in-text citations are all to Constitutional AI, and bai-2022-hh supports no sentence. | Fixed: bai-2022-hh removed from the sources; every Bai et al. citation is Constitutional AI. |

Sources opened: touvron-2023-llama2 (arXiv PDF Section 4.2: SFT on adversarial prompts with safe demonstrations, safety RLHF with a safety reward model, context distillation with a safety preprompt then fine-tuning without it; more safety data improves the safety RM score with mean helpfulness roughly constant; ~0.05% false refusal on the helpfulness set, "much larger" on a 210-prompt borderline set); rottger-2024-xstest (arXiv PDF Table 1: 250 safe prompts in 10 types, 200 unsafe contrast prompts; full refusal Llama2-70b-chat 38% with original system prompt, 14% without, GPT-4 6.4%, Mistral-7B-Instruct no prompt 0.8%; system prompts "crude and inconsistent"); bai-2022-cai (arXiv PDF: harmless but non-evasive, "engage and explain" rather than refuse); bai-2022-hh (not opened: listed in frontmatter but no claim on the page depends on it, see finding 4)

Checks run: Python block with `python3 -I`: output matches the comments exactly and the Worked example (84.1/2.3/30.9 at c = 2; c = 1.36, 55.8% borderline). `Phi` and `refusalTradeoff` from src/lib/feedback.ts: 8.77% and 55.76% at the 95% threshold; rendered fig-note (8.8%, 55.8%) matches. Checked the top panel's borderline curve: it calls `refusalTradeoff(1.5, cs)` (harmful N(1.5,1) vs harmless N(0,1)), which by shifting the threshold traces the same curve as harmful N(3,1) vs borderline N(1.5,1), so the plotted trade-off is correct. Bottom-panel bars (38, 14, 6.4, 0.8) match XSTest Table 1. Notation: Φ(·) and the "c_refuse, μ_harm" entry are registered.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
