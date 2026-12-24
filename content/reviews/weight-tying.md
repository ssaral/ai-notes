---
page: weight-tying
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "a second copy would make the two tables 24%" | The code prints `V*d / (total + V*d)` = 0.237. That is one table's share of the untied model, as the code comment says ("one table's share, tied vs untied"). The two tables together would be 2 × 38,597,376 / 163,037,184 = 47.3%. | Fixed: the code now prints the two-table share (0.473) and each table's (0.237); the prose says the untied model would be 163 million with the two tables 47% of it, 24% each. |
| 2 | imprecise | "V, d, total = 50_257, 768, 124_439_808" | The total is hard-coded. It is neither computed by the code nor a published number from a cited source: the GPT-2 paper lists the small model as 117M. The number is correct (I recomputed it from the configuration), but CLAUDE.md requires it to be computed, and readers checking the source will see 117M. | Fixed: the total is computed from GPT-2 small's configuration, and the prose notes that the paper's 117M is an earlier count. |
| 3 | imprecise | "many recent models prefer the freedom of two" | No source is given for a claim about which models do what. A model cited elsewhere on the site goes the other way: Gemma 2 ties its embeddings at 2B, 9B and 27B (Gemma 2 report, Table 1). The bullet "Often untied at scale, as in Llama 3" has the same problem. | Fixed: "some large models, such as Llama 3, keep two", and Gemma 2 is cited as tying at 2B, 9B and 27B (added to the Gemma 2 note). |
| 4 | nit | Figure bar "Llama 3 8B" vs prose "128,256 × 4,096 = 525,336,576" | The figure uses vocab 128,000 (Llama 3 paper, Table 3) and draws 1,049M for the two tables. The prose uses 128,256 (config.json) and gets 1,050,673,152. The GPT-2 bar's 123.5M total leaves out position embeddings and biases, while the prose's 124.4M includes them. | Fixed: the caption says which counts the figure leaves out and that Llama 3 uses the paper's 128,000-token vocabulary. |
| 5 | nit | "# (p - one-hot) h^T for a uniform p" | The code computes `(one-hot − 1/1000) h`, which is minus (p − one-hot) h. The sign does not affect the count of nonzero rows. | Fixed: the expression now computes p − one-hot, matching the comment. |
| 6 | nit | "Press and Wolf (2017)" | sources.yaml gives the year as 2016 (the arXiv version). The page uses 2017 (the EACL version). | Fixed: the page uses 2016, matching sources.yaml. |
| 7 | nit | "logits} = W_U\, h_T" | notation.yaml registers h_t as a recurrent network's hidden state. Here h_T is a transformer's final hidden state at the last position. The term is not coloured, so it is not enforced. | Fixed: the read text says h_T is the last layer's output at the last position T. |

Sources opened: press-wolf-2017-tied: arXiv abstract (the output matrix is a valid word embedding; tying gives a significant perplexity drop across "a variety of" language models; translation models cut to "less than half" their size without harming performance; arXiv v1 2016, v3 2017). inan-2017-tying: arXiv abstract (a loss framework that leads to tying input embedding and output projection, greatly reducing the trainable variables). openai-gpt2-code: src/model.py (`logits = tf.matmul(h_flat, wte, transpose_b=True)`, so tied; n_ctx = 1024; learned `wpe`). llama3-8b-config: config.json (vocab_size 128256, hidden_size 4096, tie_word_embeddings false). radford-2019: PDF Table 2 (the smallest GPT-2 is listed as 117M). gemma-2024-gemma2 (not cited here; opened for another page): Table 1 lists tied embeddings for 2B, 9B and 27B.

Checks run: Python block with `python3 -I`: `38597376 0.31 0.237`, `525336576 1050673152`, `True`, `1000`. These match the comments. GPT-2 small's total recomputed from its configuration (V = 50,257, d = 768, n_ctx = 1,024, 12 layers with biases and LayerNorms) gives 124,439,808, so the hard-coded total is correct. EmbeddingShare (src/lib/transformer.ts `CONFIGS`, `paramBreakdown`) run with npx tsx: GPT-2 31.2% (38.6M of 123.5M, tied), Llama 3 8B 13.1%, 70B 3.0%, 405B 1.0%. These match the rendered bars and the caption. Check-yourself 1: 32,000 × 2,048 = 65,536,000, correct. Eq symbols W_E and W_U are registered (both V × d). No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
