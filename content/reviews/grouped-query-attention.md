---
page: grouped-query-attention
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "each key-value head is simply repeated h / h_kv times" | This is what reference implementations do, but if the repeat is materialized it writes h/h_kv copies of the cache and reads them back, giving up much of the memory-traffic saving that is the point of GQA. Optimized decoding kernels index the shared head directly and read the cache once. The closing PyTorch sentence has the same issue. | Now: reference implementations repeat the heads; fast decoding kernels read the shared head directly, since copying would bring back the traffic; the PyTorch line says the same. |
| 2 | imprecise | "an intermediate number came close to multi-head quality at close to multi-query speed" | Ainslie et al. Section 2.2 claims only "higher quality than MQA but faster than MHA" for intermediate groups. The "close to MHA quality, comparable speed to MQA" result is for their GQA-8 uptrained T5 XXL. Not wrong, but the page drops the specific setting. | Now the abstract's claim: uptrained grouped-query models came close to multi-head quality at speed comparable to multi-query. |
| 3 | nit | "128 KB per token in 16-bit numbers" | Here KB means 1,024 bytes (131,072 bytes), while the MQA page's "41 KB" means 1,000 bytes. | Now 131 kB (131,072 bytes), decimal as on the MQA page; the code prints bytes. |
| 4 | nit | "heads 1 to 4 at the first table, 5 to 8" | Counts from 1, while the equation section says heads are counted from 0 (and the Check-yourself uses 0-based indexing). Also, Ainslie et al. do not specify consecutive grouping; it is the convention of common implementations (e.g. `repeat_interleave`), not a property of the method. | Now "heads 0 to 3 at the first table, 4 to 7 at the next (the usual convention)". |
| 5 | nit | GqaGroups note: "{full/per}× less than with 32 key-value heads" | At h_kv = 32 the widget prints "1× less than with 32 key-value heads". | GqaGroups hides the ratio clause when h_kv = h. |

Sources opened: ainslie-2023-gqa: arXiv PDF; checked the abstract (MQA quality degradation; uptrained GQA close to MHA quality at speed comparable to MQA), Section 2.2 (intermediate number of groups: higher quality than MQA, faster than MHA), mean-pooling conversion, alpha = 0.05 uptraining, GQA-8 on T5 XXL; the paper does not say how heads are assigned to groups; dubey-2024-llama3: arXiv PDF Section 3.2 and Table 3 (GQA with 8 KV heads to improve inference speed and shrink the KV cache; 32/64/128 heads, 8 KV heads at every size; 32/80/126 layers); llama3-8b-config: Hugging Face config (hidden 4,096, 32 heads, 8 KV heads, 32 layers, bfloat16); shazeer-2019-mqa: arXiv PDF (as for the MQA page).

Checks run: Python block with `python3 -I` from /tmp: output identical to the comments ((8, 5, 16) [0,0,0,0,1,1,1,1]; 512 KB / 68.7 GB; 128 KB / 17.2 GB; 8 2 16). `np.repeat(K, group, axis=0)` produces head order matching g(i) = ⌊i / (h/h_kv)⌋ with heads counted from 0. `kvBytesPerToken(MODELS['l3-8b'], hkv)` via `npx tsx` for h_kv = 32, 16, 8, 4, 2, 1: 512/256/128/64/32/16 KB, 68.7/34.4/17.2/8.6/4.3/2.1 GB, 1x to 32x, matching what GqaGroups prints; the widget defaults to 8 and its slider runs from 32 down to 1 as the hint says. KvHeadsCache numbers as on the MQA page; the caption's "an eighth" and "a sixty-fourth" match. Equation terms h and h_kv match notation.yaml. Check-yourself answers (group 2 for head 20; h_kv = h and h_kv = 1) are correct. Links resolve. No quotation of 15+ words found.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
