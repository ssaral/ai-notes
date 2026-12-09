# Skeleton review report

277 concepts, 10 threads, 6 tracks, 12 reality checks.
Edges: 478 requires, 55 fixes, 5 same_idea_as, 5 generalizes, 18 alternative_to, 19 tension.

## Concepts by region

| # | Region | Concepts | Written | Roots (no prerequisites) |
| --- | --- | --- | --- | --- |
| 0 | Math toolkit | 26 | 0 | derivatives, floating-point, probability-basics, vectors-and-matrices |
| 1 | Learning from data | 22 | 0 | supervised-learning, unsupervised-learning |
| 2 | Losses | 10 | 0 | — |
| 3 | Optimization | 21 | 1 | — |
| 4 | Neural networks | 21 | 0 | — |
| 5 | Hyperparameters and training dynamics | 17 | 0 | — |
| 6 | Tokenization and data | 17 | 0 | tokenization |
| 7 | Attention and the transformer | 24 | 0 | — |
| 8 | Architecture variants | 32 | 0 | — |
| 9 | Scaling and pretraining | 23 | 0 | — |
| 10 | Post-training | 31 | 0 | — |
| 11 | Inference and efficiency | 16 | 0 | — |
| 12 | Evaluation and interpretability | 14 | 0 | — |
| 13 | Frontier | 3 | 0 | — |

## Most depended-on concepts

Concepts that the most other concepts list in `requires`. These pages carry the most weight and should be written early.

| Concept | Required by |
| --- | --- |
| Expectation and variance (`expectation-variance`) | 9 |
| Multilayer perceptron (`mlp`) | 9 |
| Stochastic gradient descent (`sgd`) | 9 |
| The transformer block (`transformer-block`) | 8 |
| Cross-entropy loss (`cross-entropy-loss`) | 8 |
| Matrix multiplication (`matrix-multiplication`) | 8 |
| Probability and random variables (`probability-basics`) | 8 |
| The training loop (`training-loop`) | 8 |
| Supervised fine-tuning (SFT) (`supervised-fine-tuning`) | 8 |
| Backpropagation (`backpropagation`) | 7 |
| Self-attention (`self-attention`) | 6 |
| Autoregressive generation (`autoregressive-decoding`) | 6 |
| Logistic regression (`logistic-regression`) | 6 |
| Overfitting and underfitting (`overfitting-underfitting`) | 6 |
| The gradient (`gradient`) | 6 |

## Deepest concepts

The longest prerequisite chains: how many steps a reader needs from a root to reach the concept.

- **Test-time compute scaling** (depth 21): vectors-and-matrices → dot-product → linear-regression → logistic-regression → artificial-neuron → activation-functions → mlp → embedding-layer → attention-mechanism → query-key-value → scaled-dot-product-attention → self-attention → multi-head-attention → transformer-block → decoder-only-transformer → next-token-pretraining → base-vs-assistant-models → supervised-fine-tuning → preference-data → reward-model → best-of-n-sampling → test-time-compute
- **Reward hacking** (depth 21): vectors-and-matrices → dot-product → linear-regression → logistic-regression → artificial-neuron → activation-functions → mlp → embedding-layer → attention-mechanism → query-key-value → scaled-dot-product-attention → self-attention → multi-head-attention → transformer-block → decoder-only-transformer → next-token-pretraining → base-vs-assistant-models → supervised-fine-tuning → preference-data → reward-model → rlhf → reward-hacking
- **RL from AI feedback** (depth 21): vectors-and-matrices → dot-product → linear-regression → logistic-regression → artificial-neuron → activation-functions → mlp → embedding-layer → attention-mechanism → query-key-value → scaled-dot-product-attention → self-attention → multi-head-attention → transformer-block → decoder-only-transformer → next-token-pretraining → base-vs-assistant-models → supervised-fine-tuning → preference-data → reward-model → rlhf → rlaif
- **Safety training and refusals** (depth 21): vectors-and-matrices → dot-product → linear-regression → logistic-regression → artificial-neuron → activation-functions → mlp → embedding-layer → attention-mechanism → query-key-value → scaled-dot-product-attention → self-attention → multi-head-attention → transformer-block → decoder-only-transformer → next-token-pretraining → base-vs-assistant-models → supervised-fine-tuning → preference-data → reward-model → rlhf → safety-training
- **Best-of-n and rejection sampling** (depth 20): vectors-and-matrices → dot-product → linear-regression → logistic-regression → artificial-neuron → activation-functions → mlp → embedding-layer → attention-mechanism → query-key-value → scaled-dot-product-attention → self-attention → multi-head-attention → transformer-block → decoder-only-transformer → next-token-pretraining → base-vs-assistant-models → supervised-fine-tuning → preference-data → reward-model → best-of-n-sampling

## Leaves

93 concepts are not a prerequisite of anything yet. Most are fine endpoints; a foundational concept here suggests a missing edge.

- **Learning from data:** `cross-validation`, `double-descent`, `feature-scaling`, `k-means`, `map-estimation`, `normal-equations`, `pca`
- **Losses:** `focal-loss`, `huber-loss`, `label-smoothing`, `z-loss`
- **Optimization:** `adafactor`, `amsgrad`, `convex-optimization`, `ema-of-weights`, `lion`, `muon`, `nesterov-momentum`, `shampoo`, `sharp-flat-minima`
- **Neural networks:** `automatic-differentiation`, `dropout`, `early-stopping`, `universal-approximation`
- **Hyperparameters and training dynamics:** `batch-size-ramp`, `epochs-and-data-repetition`, `gradient-accumulation`, `gradient-clipping`, `grokking`, `lr-batch-scaling`, `mup`
- **Tokenization and data:** `sequence-packing`, `unigram-tokenizer`, `wordpiece`
- **Attention and the transformer:** `teacher-forcing`, `word-embeddings`
- **Architecture variants:** `alibi`, `aux-loss-free-balancing`, `encoder-decoder-models`, `encoder-only-models`, `expert-capacity`, `fine-grained-shared-experts`, `hybrid-architectures`, `learned-positional-embeddings`, `multi-head-latent-attention`, `multi-token-prediction`, `multimodal-models`, `pre-norm-post-norm`, `qk-norm`, `rmsnorm`, `sliding-window-attention`, `swiglu`, `weight-tying`
- **Scaling and pretraining:** `activation-checkpointing`, `checkpointing-and-restarts`, `context-parallelism`, `data-replay`, `emergent-abilities`, `expert-parallelism`, `fp8-training`, `mid-training`, `overtraining-for-inference`, `pipeline-parallelism`, `pretraining-run-anatomy`
- **Post-training:** `dpo-variants`, `gae`, `instruction-data`, `knowledge-distillation`, `loss-masking`, `model-merging`, `process-reward-models`, `qlora`, `reward-hacking`, `rlaif`, `safety-training`
- **Inference and efficiency:** `greedy-and-beam-search`, `paged-attention`, `retrieval-augmented-generation`, `speculative-decoding`, `top-k-top-p`, `weight-only-quantization`
- **Evaluation and interpretability:** `attribution-methods`, `calibration`, `data-contamination`, `human-preference-arenas`, `induction-heads`, `logit-lens`, `pass-at-k`, `probing`, `sparse-autoencoders`
- **Frontier:** `agentic-rl`, `test-time-compute`, `tokenizer-free-models`

## Threads

| Thread | Concepts |
| --- | --- |
| Trading compute for memory | 6 |
| KL divergence, everywhere | 6 |
| Likelihood | 7 |
| Low rank | 8 |
| Moving averages | 6 |
| Noise as a regularizer | 6 |
| Normalization | 8 |
| Numerical precision | 8 |
| The residual stream | 6 |
| Softmax and temperature | 7 |

## Tracks

- **Life of a training run:** 17 concepts
- **Optimizers from scratch:** 16 concepts
- **Post-training: from SFT to GRPO:** 19 concepts
- **From regression to the transformer:** 17 concepts
- **Tokenization and data:** 16 concepts
- **Training at scale:** 15 concepts

## Possible duplicates

Pairs whose titles or summaries share most of their words. Check each: merge, sharpen the summaries, or link them with an edge.

- `l1-regularization` and `l2-regularization` (100% overlap)
- `masked-language-modeling` and `language-modeling` (67% overlap)
- `self-supervised-learning` and `supervised-learning` (67% overlap)
- `gradient-descent` and `sgd` (67% overlap)
- `learning-rate` and `learning-rate-schedules` (67% overlap)
- `learning-rate` and `learning-rate-warmup` (67% overlap)
- `process-reward-models` and `reward-model` (67% overlap)
- `batch-size-ramp` and `batch-size` (67% overlap)
- `batch-size` and `critical-batch-size` (67% overlap)
- `aux-loss-free-balancing` and `load-balancing-loss` (60% overlap)
- `hybrid-architectures` and `state-space-models` (60% overlap)
- `multi-head-latent-attention` and `multi-head-attention` (60% overlap)
- `compute-optimal-training` and `overtraining-for-inference` (60% overlap)
- `multi-token-prediction` and `causal-masking` (53% overlap)

