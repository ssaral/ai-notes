---
page: entropy
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "Entropy is that average with the best possible strategy." | False in general. The best yes/no strategy for one outcome at a time (a Huffman code) averages between H and H + 1 questions, and equals H only when every probability is a power of 1/2. The page's own 0.9/0.1 coin has H = 0.469 bits but needs 1 question per toss. Shannon reaches H only by coding long blocks (Section 9: the average binary digits per symbol approach H as N grows). | Now "the best average achievable when you may ask about many outcomes at once". |
| 2 | misleading | "Entropy can be fractional, 1.5 bits per outcome, because a good code" | The example does not illustrate the stated limit: (0.5, 0.25, 0.25) is dyadic, so whole questions per outcome (1, 2, 2) already average exactly 1.5. A fractional average of whole numbers is not where the analogy breaks; the real break is item 1 (non-dyadic probabilities, e.g. 0.469 bits for the 0.9/0.1 coin, need block coding). | The analogy's limit now uses the 0.9/0.1 coin: 0.469 bits, yet one question per toss one at a time. |
| 3 | imprecise | "Shannon (1948) showed is also the fewest bits per outcome" | Supported only asymptotically and on average: Shannon's Theorem 9 is stated as a rate bound, and Section 9 shows the average per symbol approaching H for long blocks. Goodfellow ch. 3 states the lower-bound reading. | Now "the fewest bits per outcome, on average, that any code can achieve, approached by coding long sequences". |
| 4 | imprecise | "Guessing uniformly over GPT-2's 50,257 tokens costs 15.62 bits" | The vocabulary size 50,257 is a fact about GPT-2 with no cited source on this page (sources are shannon-1948 and goodfellow-2016). radford-2019 is in sources.yaml and its note gives the 50,257-token vocabulary. Also "the loss a language model starts from" holds only approximately (a randomly initialized model's logits are near, not exactly, uniform). | radford-2019 added and cited; now "roughly the loss an untrained language model starts from". |
| 5 | imprecise | "2.3 / ln 2 ≈ 3.32 bits, and a perplexity of e^2.3 ≈ 10" | Numbers in a Check-yourself answer are not produced by the Minimal code, against the project rule that every quoted number is computed (the KL page's Check-yourself does print its number). | The code now prints 3.32 bits and e^2.3 = 9.97, and the answer quotes 9.97. |
| 6 | nit | "a word Shannon credits to J. W. Tukey; with natural logs it is the nat" | Correct (Shannon Section 1; Goodfellow ch. 3 for nats), but Goodfellow also names the base-2 unit "shannons"; the sentence's single citation at the end reads as if Goodfellow supports the Tukey credit, which it does not. | Citations split: Shannon for Tukey's bit, Goodfellow for the nat. |

Sources opened: shannon-1948: opened the Harvard PDF (first ~100k of 152k characters); checked Tukey credited with the word "bit" (Section 1), H = 0 only when one outcome is certain and H maximal at log n for equal probabilities (Section 6, properties 1 and 2), Theorem 9 / Section 9 on coding (H' approaches H as block length N grows; no yes/no-question framing). goodfellow-2016: opened chapter 3 (deeplearningbook.org/contents/prob.html); checked nats with natural log, "bits or shannons" with base 2 (Tukey not mentioned there), entropy as a lower bound on average bits to encode, cross-entropy = entropy + KL.

Checks run: Python block with `python3 -I` from /tmp: all five output lines match the comments and the worked-example numbers (1.0, 0.469, 2.585, 0, 1.500, 1.750, 15.62 bits, 10.82 nats). BinaryEntropy.astro recomputed by reading its formula: fig note in dist/concepts/entropy/index.html shows H(0.5) = 1.000, H(0.9) = H(0.1) = 0.469, H(0.99) = 0.081, consistent with the caption. Eq terms: both point at notation entry "H(P), H(P, Q)", meaning fits. Claim "low temperature lowers entropy": checked numerically on (2, 1, 0.5, 0, −1) at τ = 0.25…4 (entropy rises monotonically, 0.110 → 1.579 nats). Check-yourself 2 arithmetic: 2.3/ln 2 = 3.318, e^2.3 = 9.97 (correct, but not printed by the page's code). No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
