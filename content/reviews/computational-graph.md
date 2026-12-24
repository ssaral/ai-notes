---
page: computational-graph
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "That is why training needs far more memory than running the model" | Stored activations are one cause, not the whole difference. Training also holds gradients and optimizer state, which the site's own gpu-memory-and-bandwidth page lists together ("weights, gradients, optimizer state and activations"). For a large model with Adam these are about 16 bytes per parameter against 2 for inference. | Fixed: "a large part of why", with gradients and optimizer state named and the gpu-memory page linked. |
| 2 | imprecise | "A graph is a recipe written as a flowchart" | The checklist asks every Plain-words section to say where its analogy breaks, and this page does not. One real limit: a box's sensitivity is not a fixed property of the step, as it would be in a recipe. It depends on the values flowing through at that moment, so the backward walk gives the gradient only at the current inputs, and the forward values must be kept to compute it. | Fixed: added a where-the-analogy-breaks sentence (local derivatives depend on current values). |
| 3 | nit | "whether paths meet inside one example's graph ... or across steps" | "Across steps" is ambiguous: it could mean optimizer steps, but accumulation happens across backward() calls before an update. The sentence that follows explains this correctly. | Fixed as suggested. |

Sources opened: pytorch-backward-docs: the 2.16 page; checked "This function accumulates gradients in the leaves", with the advice to zero .grad or set it to None. baydin-2018: JMLR page and PDF (first ~100K characters); checked reverse mode, backpropagation as a special case, and stored intermediates. goodfellow-2016: chapter 6 HTML; the general back-propagation material was opened, but the page quotes no specific claim from it.

Checks run: Python block with `python3 -I` from /tmp: 6.0 8.0 64.0 / 16.0 16.0 32.0 64.0 / 64.0 32.0, matching the comments, the worked example and the closed forms (2x(w+1)² = 64, 2x²(w+1) = 32). I checked FanOutGraph's computed labels in dist/: the gradient sum is 16 · 3 + 16 = 64, and the value and gradient labels match the worked example. The caption matches the drawing. Eq symbols v̄_i and v_i come from the registry entry "v_i, v̇_i, v̄_i", with a compatible meaning (adjoint ∂L/∂v_i). The equation's sum over the arrows leaving i is correct. Both Check-yourself answers are correct (−6 and 12; 0.5 − 0.2 + 0.1 = 0.4).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
