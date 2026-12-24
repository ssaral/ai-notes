---
page: activation-functions
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "A network whose units are squares is a quadratic in its inputs no matter how many units" | This is true only for one hidden layer. With two layers of square units the output is a quartic, and with L layers it has degree 2^L. By Weierstrass, deep square networks can approximate sin on a bounded interval. The Check-yourself question has the same problem: "a network with square units ... however many units it has" does not say one hidden layer, but its answer assumes one. Leshno et al. state the result for a standard one-hidden-layer network. | Fixed: now "one hidden layer of square units" in the text and the Check-yourself question, with a note that deeper square networks are polynomials of a degree fixed by depth. |
| 2 | imprecise | "being non-polynomial is exactly the condition for universal approximation" | Leshno et al. prove the iff only for locally bounded, piecewise continuous activations, in a one-hidden-layer network with a bias (threshold). The abstract says the result fails without the threshold. The Why-it-exists sentence ("almost any continuous function ... provided the activation is not a polynomial") also leaves out the bounded-domain condition. The source says any continuous function (on compact sets), not "almost any". | Fixed: Leshno et al.'s conditions stated (locally bounded, piecewise continuous activation, one hidden layer with biases, closed bounded region). |
| 3 | imprecise | "if any layer is narrower than the input, less" | The collapsed map's rank is limited by the narrowest layer, but that only costs expressiveness when the narrow layer is narrower than both the input and the output. For example, with a 1-dimensional output, a layer of width 2 on a 10-dimensional input loses nothing. | Fixed as suggested. |
| 4 | nit | "enough bent pieces, shifted and scaled, can follow any curve" | "Any curve" overstates. The guarantee covers continuous functions, approximately, on a bounded range. | Fixed as suggested. |
| 5 | nit | `tex="\ta{a} = \tb{\varphi}(...)"` | notation.yaml registers φ with latex `\phi`. This page renders `\varphi`, as do two other pages, while three pages use `\phi`, so the glyph differs from page to page. | Fixed: \varphi replaced by \phi on all neural-network pages, matching the registry. |
| 6 | nit | import of `Deeper` | `Deeper` is imported but never used. The template says to delete unused imports. | Fixed: unused import removed. |
| 7 | nit | fig-note "0.0949 with tanh and 0.14 with ReLU" | The two errors are printed with different precision (`toFixed(4)` against `toFixed(2)`), so they look less comparable than they are (0.095 against 0.138). | Fixed: both errors now shown to three decimals. |

Sources opened: shazeer-2020-glu: arXiv abstract and PDF; Table 1 checked (ReLU 1.677, GELU 1.679 at 524,288 steps; models matched for parameters and compute; T5 span-filling on C4). goodfellow-2016: chapter 6 HTML (first ~100K characters); ReLU as the default / "excellent default choice" for hidden units checked. leshno-1993: the DOI (Elsevier) page returned nothing and ScienceDirect failed; I read the abstract of the authors' NYU working-paper version (IS-92-13, archive.nyu.edu/handle/2451/14329): locally bounded, piecewise continuous activation; any continuous function; if and only if not a polynomial; threshold (bias) needed. The journal text itself was not opened.

Checks run: Python block with `python3 -I` from /tmp: prints True, linear 1.135, tanh 0.259, relu 0.451, all matching the comments. NonlinearityFits via `npx tsx` on `randomFeatureFit` (seed 5, 301-point grid): max error 1.1346 (linear), 0.0949 (tanh), 0.1376 (ReLU). These match the rendered fig-note in dist/ (1.13, 0.0949, 0.14). The linear error stays 1.1346 for n = 4, 16, 64 and 256, so "whatever the number of units" holds. The same seed is used for all three activations, so "the same layer" in the caption is true. Eq symbols a, φ, W and b are all in notation.yaml with compatible meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
