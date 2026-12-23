---
page: perplexity
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "For comparison, Shannon (1951) estimated that people ... about one bit per letter" | Set right after "0.846 bits per byte", this invites the reader to conclude that a model at a loss of 2.0 predicts English better than people do. The two numbers are not comparable. Shannon's figure is for a 27-symbol alphabet (26 letters plus space, no case, digits or punctuation), on his chosen English texts, given as bounds of 0.6 to 1.3 bits per letter at 100 letters of context. The 0.846 is a hypothetical loss converted with the Pile's tokens-per-byte ratio over raw UTF-8 bytes of a mixed corpus that includes code and LaTeX. | Shannon now given as 0.6–1.3 bits per letter on a 27-symbol alphabet with 100 letters of context, stated as not directly comparable. |
| 2 | nit | "With the Pile's 0.29335 GPT-2 tokens per byte" | 0.29335 is the ratio for the GPT-2 tokenizer on the Pile (Gao et al., Section 3.1). The conversion is right only if the 2.0-nat loss is per GPT-2 token on Pile text. The sentence leaves that condition implicit, though the whole point of the section is that the ratio depends on the tokenizer and the text. | Now "For a model using GPT-2's tokenizer and evaluated on the Pile". |
| 3 | nit | "Only if they use the same tokenizer and the same text." | The answer is incomplete next to the page's own rule, "Same tokenizer, same evaluation text, same context length". Perplexity also depends on the context length and window/stride used in evaluation. | Now "the same tokenizer, the same text and the same context length". |

Sources opened: jelinek-1977: the DOI redirects to the JASA abstract page (silverchair copy), which I could read. It confirms perplexity as a measure of the difficulty of speech-recognition tasks, offered in place of vocabulary size and static/dynamic branching factors. gao-2020-pile: arXiv PDF, Section 3.1 (BPB = (L_T/L_B)·ℓ/ln 2; 0.29335 GPT-2 tokens per byte "across the Pile"; BPB preferred for its invariance to tokenization). shannon-1951: the DOI and IEEE Xplore pages would not open (one rate limit, one empty page). I read the paper from a copy hosted at sites.socsci.uci.edu: with N = 100 letters of context the bounds are 0.6 to 1.3 bits per letter, on a 27-symbol alphabet (26 letters plus space), and the summary says "of the order of one bit per letter".

Checks run: Python block with `python3 -I` from /tmp: `1.243 3.47`, `7.39`, `0.846`, `250 16.0 1.0`, `500 4.0 1.0`, all matching the comments and the text. TokenizerPerplexity.astro computes exp(1000·ln2/250) = 16 and exp(1000·ln2/500) = 4 with 1.00 bit per byte, matching the caption. Equation checked symbol by symbol: PPL, T, P(·), x (token, as on language-modeling) and L are all registered and used with their registry meanings. The BPB formula matches the Pile's. Check-yourself 2 (uniform model gives PPL = V) is correct. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
