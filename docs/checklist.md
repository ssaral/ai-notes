# AI field notes: design and content checklist

> **Mirror.** The live version of this checklist is the Claude Doc [AI field notes: design and content checklist](https://claude.ai/artifact/D1yE2SQzYsPpXeSNiXsDi9). When the two differ, the live doc wins: update this file from it in the same pull request as any rule change. Last mirrored 2026-12-18.

## How to use this checklist

This checklist is the single source of truth for how the AI notes are designed, written and built. Read it before starting any new concept, visual, track or region, and use it as the review list before anything is published.

The plan at a glance (region map, training stages, roadmap, open questions) lives on the [project plan whiteboard](https://claude.ai/artifact/5crh6KvZEJqhJfHbQEv8ii).

- **Before writing:** read Core principles, the Concept page template and the Workflow section.
- **Before building a visual:** read the Visuals section and fill in a widget spec.
- **Before changing structure** (new region, new edge type, renamed concept): check Linking and Tech stack, then record the change under Open decisions.
- **During review:** walk the Definition of done in the Workflow section, item by item.

Keeping it current:

- A rule changes only by editing this doc. Record the change and its date in the decision log at the end.
- Once the repository exists, this checklist is mirrored into it as `docs/checklist.md`. The repo's `CLAUDE.md` points to it, so every future work session starts from the same rules.
- Page counts are never a target. The structure must keep working however large the notes grow.

## Core principles

These eleven rules override any convenience. When a decision conflicts with one of them, the rule wins or the rule gets changed here first.

1. **The graph is the book.** The unit is a concept page. Chapters and tracks are paths through the graph, never containers of content.
2. **Every concept answers a problem the reader has already felt.** "Why it exists" comes before "what it is".
3. **Intuition, then math, then derivation.** Each page works at three depths, and the reader chooses how deep to go.
4. **Every link says how two ideas relate.** No untyped "related" lists anywhere.
5. **Theory versus practice is first-class content.** Reality checks are structured, sourced pages, never footnotes.
6. **One notation for the whole project.** A symbol means the same thing on every page.
7. **Visuals earn their place.** Interactive only when the reader needs to turn a knob; otherwise a clean static picture.
8. **Specifics beat adjectives.** Worked numbers, typical values, real loss-curve symptoms.
9. **Claims are sourced and dated.** Frontier material is labelled as such and reviewed on a schedule.
10. **Consistency beats cleverness.** Every page follows the same template, so a reader who knows one page knows them all.
11. **Scale is unbounded.** No page-count targets; every rule must still work when the notes are ten times larger.

## Architecture: three layers

The project keeps what is written, how it connects, and how readers move through it in three separate layers.

*Diagram (in the live doc):* **Content** (concept, thread and reality-check pages, track lists, notation registry; hand-written, one idea each) → *build* → **Structure** (graph.json: typed edges, threads and tracks, summaries and statuses, validation report; generated) → *feeds* → **Navigation** (zoomable map, tracks, progress and frontier, hover previews, search; views over the same graph).

Writers only touch the content layer. The build validates it and compiles the graph, and every view reads from that graph, so a new track or view never requires rewriting pages.

## Concept page template

Every concept page has the same ten sections in the same order. A page covers one idea that a reader can take in at one sitting; if it has two separate "why it exists" answers, split it.

**Depth dial.** Each page renders at three levels, chosen by the reader and remembered per reader:

- **L1, intuition:** sections 1, 2, 3, 5, 6 and 7. No equations beyond one plain-text line.
- **L2, working knowledge:** adds sections 4, 8 and 9 (equations, worked example, questions, code).
- **L3, depth:** expands derivations, proofs, edge cases and paper notes, all collapsible inside sections 4 and 6.

**The ten sections**

1. **Why it exists**
   - What goes in: the problem the earlier idea could not solve, told as a symptom the reader has already seen.
   - How: 2 to 4 sentences. Name the predecessor and record it as a `fixes` edge. Start from the failure ("SGD zig-zags across narrow valleys"), not the definition.
   - Done when: it names a concrete failure and links at least one earlier concept. Only root concepts are exempt.
2. **Plain-words intuition**
   - What goes in: the core idea with no symbols, plus one analogy.
   - How: at most about 150 words. Say where the analogy breaks, so it does not mislead later.
   - Done when: a reader with no math background could repeat the idea in one sentence.
3. **Picture**
   - What goes in: one primary visual, static or interactive (rules in the Visuals section).
   - How: the caption states the takeaway ("momentum cancels the zig-zag"), not the topic ("momentum diagram").
   - Done when: the picture plus its caption make sense without reading the page.
4. **The equation, decoded**
   - What goes in: the defining equation(s), every term colour-coded and explained in words; tensor shapes; one tiny worked example; the derivation collapsed under L3.
   - How: use the `<Eq>` component and only symbols from the notation registry. Keep the worked example small (2 to 3 dimensions, 3 to 5 tokens) and generate its numbers with a script, never by hand.
   - Done when: every symbol is defined, shapes are stated, and each equation has a one-line "read it aloud" sentence.
5. **What it does in training**
   - What goes in: what you would observe (loss-curve shape, speed, stability), typical values with sources, failure symptoms and their usual fixes.
   - How: write "if you see X, suspect Y" lines. Every typical value carries a source or a run it came from.
   - Done when: at least one symptom-to-cause line exists and feeds the symptom index.
   - Pages about running a trained model (decoding, serving, quantization) title this section “What it does at inference”, and interpretability pages “What it is used for”; the build accepts all three titles.
6. **Reality check** (only when theory and practice diverge)
   - What goes in: a short summary that links the full reality-check page (format in the Reality checks section).
   - Done when: the conditions under which each side holds are stated.
7. **Connections**
   - What goes in: comes from, leads to, same idea as, alternative to, threads, tracks.
   - How: generated from frontmatter. Never hand-write this list; edit the frontmatter instead.
8. **Check yourself**
   - What goes in: 2 to 3 predict-then-reveal questions and 2 to 3 flashcards for spaced repetition.
   - How: ask for predictions ("what happens to the loss curve if the learning rate doubles?"), not definitions.
9. **Minimal code**
   - What goes in: about 20 lines written from scratch in NumPy or PyTorch, then the one-line library equivalent.
   - How: runnable as is, no hidden helpers, executed by the build so it never rots.
10. **Sources and status**
    - What goes in: the original paper, the best explainer, status (stable, evolving or frontier) and a last-reviewed date.
    - How: one line per source saying what it contributes. Link the original, not a summary of it.

Every page also carries a one-line `summary` in its frontmatter. It powers hover previews, search results and the map.

## Linking: edges, threads, tracks and capstones

Links carry the understanding. Every link between two concepts has a type, and the type tells the reader why the two belong together.

**Edge types**

| Edge | Means | Rule | Example |
| --- | --- | --- | --- |
| `requires` | You need A to follow B | Only true prerequisites; no cycles; flag any concept with more than 5 | SGD requires gradient descent |
| `fixes` | B exists because A failed somewhere | The edge carries a `problem` field naming the failure | Momentum fixes SGD's zig-zag in narrow valleys |
| `same_idea_as` | A and B are one idea in different clothes | Both pages explain the mapping in one paragraph | MSE is maximum likelihood under Gaussian noise |
| `generalizes` | B contains A as a special case | State the setting that recovers A | Softmax regression generalizes logistic regression to many classes |
| `alternative_to` | Competing answers to the same problem | One shared comparison table, shown on every page in the group | RoPE, ALiBi and sinusoidal encodings |
| `tension` | A textbook claim versus what practice shows | Always points to a reality-check page | Batch size and the critical batch size |

**`requires` versus `fixes`.** Use `requires` only when a reader truly needs A to follow B. The story of where an idea came from goes in `fixes`, and a `fixes` target does not have to be a prerequisite. Attention exists because seq2seq models squeezed a whole input into one vector, so attention `fixes` seq2seq, but it does not `require` LSTMs: a reader can learn attention without them. This keeps prerequisite chains short and honest.

**Threads** are ideas that recur across regions. Each thread has its own page listing every appearance in learning order, with one paragraph per appearance on how the idea shows up there. A concept joins a thread only when the idea is central to it, not incidental.

Seed threads:

- **Moving averages:** momentum, RMSProp, Adam, EMA weights, BatchNorm running statistics, RL target networks.
- **Softmax with temperature:** classification, attention, sampling, MoE routing, distillation, contrastive losses.
- **KL divergence:** cross-entropy, distillation, VAEs, the RLHF penalty, DPO.
- **Likelihood:** MSE, cross-entropy, pretraining, SFT, policy gradients, DPO.
- **Normalization:** BatchNorm, LayerNorm, RMSNorm, QK-norm, and Adam's update denominator.
- **Low rank:** LoRA, MLA's compressed KV cache, attention heads.
- **Noise as a regularizer:** SGD noise, dropout, label smoothing.

**Tracks** are curated, ordered walks through the graph (the "stages" a reader clears). Each track has:

- a goal sentence ("by the end you can explain why AdamW plus warmup is the default");
- its entry prerequisites, which are links into other tracks;
- 8 to 20 concepts in order;
- a closing exercise or capstone.

Seed tracks: Optimizers from scratch; From regression to the transformer; Tokenization and data; Life of a training run; Post-training from SFT to GRPO; Scaling and pretraining at scale.

**Capstones** are long walkthroughs that touch 30 or more concepts and light them up on the map as the reader goes. Each lives in content/capstones/ as one page of ## sections. Its concepts are simply the concept links in its text, so there is no separate list to keep in sync; the build fails if a non-stub capstone links fewer than 30 written concepts. Beside the text, a small copy of the map lights each concept as the reader scrolls past the section that links it. "Life of a training run" (data mix to post-training) is written. Still planned: "Life of a token" (tokenizer to sampled output) and "Anatomy of a modern LLM" (every architectural choice, with its reason).

**Hover previews.** Every in-text link shows the target's one-line summary and picture thumbnail on hover. This lets a page lean on prerequisites without re-explaining them.

## Reality checks: theory versus practice

A reality check is its own page, linked from every concept it touches by a `tension` edge. It never says "the theory is wrong". It says under which conditions each claim holds.

**Required fields, in this order:**

1. **The textbook claim:** stated fairly, in one sentence (the page’s `claim` field).
2. **What actually happens:** in the setting where it breaks (for example, LLM pretraining with a fixed token budget).
3. **Why:** the mechanism, in plain words first, then the math.
4. **The resolving picture:** the one visual that makes the paradox disappear, as a figure or a widget. For batch size, the same runs plotted against steps and then against tokens, where the ranking flips. A reality check cannot be marked reviewed without it.
5. **When the textbook claim still holds:** the conditions under which each side holds.
6. **Watch out for:** the mistakes the paradox leads to in practice.
7. **Evidence:** papers, public training reports, or reproducible runs, each with a date.
8. **Confidence:** established, likely, or debated, saying which claim it rates; the last line of Evidence.

**Seed list**

| Topic | Textbook claim | What practice shows |
| --- | --- | --- |
| Batch size | Bigger batches converge faster | True per step, not per token. Past the critical batch size, extra examples barely cut the steps needed, so a fixed token budget gives fewer updates and a worse model (McCandlish et al., 2018). The critical size grows as loss falls, which motivates batch-size ramps. |
| Learning rate and batch | Compare batch sizes at the same learning rate | The best learning rate moves with batch size, so fixed-rate comparisons are confounded. |
| Weight decay | Prevents overfitting | Still helps in single-epoch pretraining, where there is little overfitting; it mainly shapes optimisation dynamics. |
| Dropout | Essential regularizer | Usually turned off in LLM pretraining. |
| Compute-optimal size | About 20 tokens per parameter (Chinchilla) | Production models train far longer because inference cost matters; Llama 3 8B saw about 15T tokens. |
| Adam convergence | Proven able to fail (Reddi et al., 2018) | AdamW still trains nearly every large model. |
| LR schedules | Convergence needs a steadily decaying rate | Warmup-stable-decay holds the rate flat; loss drops sharply only in the final cooldown. |
| Data repetition | Never repeat training data | Up to about 4 epochs is nearly as good as fresh data (Muennighoff et al., 2023). |
| Lower loss | Lower loss means a better model | Usually a stronger base model, but assistant behaviour is shaped largely by post-training. |
| Reward | Higher reward means a better policy | The policy exploits the reward model (reward hacking); the KL penalty is the leash. |
| DPO and RLHF | Same optimum, so interchangeable | Offline pairs versus online samples behave differently; chosen-response likelihood can fall under DPO. |
| Model size and overfitting | Bigger models overfit more | Double descent: past a point, scale improves generalization. |

Every row above becomes a full page during the slice where its concepts are written. Each row's sources are checked again at that point.

## Math and notation

Every equation is decoded, not just displayed. The reader should be able to say what each symbol is, what shape it has, and what the whole line means in plain words.

**How to present an equation**

- **Colour-code the terms.** Each symbol gets a colour, and the explanation beneath uses the same colours. Hovering a symbol shows its registry entry.
- **Read it aloud.** One sentence under every display equation. For Adam's update below: "step against the averaged gradient, scaled down where gradients have been large".
- **State shapes.** For example, W ∈ ℝ^(d×k) and x ∈ ℝ^d. Shape confusion is the most common block for learners.
- **Work one tiny example.** Use real numbers small enough to check by hand. A script generates the numbers so they cannot be wrong.
- **Derive step by step, collapsed under L3.** Each step gets a one-line reason ("apply the chain rule", "the expectation of noise is zero").
- **Map to the paper.** When the original paper uses different symbols, add a small "in the paper" note mapping its notation to ours.

```latex
\theta_{t+1} = \theta_t - \eta \, \frac{\hat m_t}{\sqrt{\hat v_t} + \epsilon}
```

**Notation registry**

One file, `content/notation.yaml`, defines every symbol: meaning, shape, and the concept that first introduces it. The `<Eq>` component refuses symbols that are not in the registry, so the build fails instead of the notation drifting.

| Symbol | Meaning | Note |
| --- | --- | --- |
| θ | model parameters | vector of all trainable weights |
| η | learning rate | scalar; η(t) when scheduled |
| g | gradient of the loss | same shape as θ |
| L | loss | scalar |
| B | batch size | in examples or tokens, always stated |
| T | sequence length | tokens |
| d | model width | d\_k, d\_v for heads |
| h | number of attention heads |  |
| V | vocabulary size |  |
| β₁, β₂ | Adam's moment decay rates | always subscripted |
| β | KL or preference coefficient (RLHF, DPO) | never subscripted, to avoid clashing with Adam |
| λ | weight decay |  |
| π, π\_ref | policy and frozen reference model |  |
| r | reward |  |
| 𝔼 | expectation | blackboard E, so plain E stays free for "examples processed" |

Collisions like the β and E cases are decided once, here, and recorded in the decision log. Hessian eigenvalues follow the β rule: always subscripted (λᵢ, λ\_max, λ\_min), because bare λ is weight decay; the condition number is κ.

Three more collisions were settled when the transformer pages were written. Attention's queries, keys and values are bold (𝐐, 𝐊, 𝐕), because plain V is the vocabulary size. A recurrent network's state is always written with its step (h\_t), because bare h is the number of heads. The sigmoid is always written with its argument, σ(·), because σ² is a variance.

The post-training pages settled five more. Value functions always carry their arguments, V(s) and Q(s, a), because plain V is the vocabulary size. The advantage is always written Â\_t, because A is a scaling-law constant. The temporal-difference error is δ\_t, because bare δ is backpropagation's error signal. GAE's mixing weight is λ\_GAE and PPO's clip range is ε\_clip, because bare λ is weight decay and bare ε is the optimizer's tiny constant.

The preference-learning pages added the rest. The softmax temperature is τ, because T is the sequence length. GRPO's group size is bare G, because a return is always written G\_t. The distance √KL that over-optimization is measured against is d\_KL, because bare d is the model width. Preference pairs are written (x, y\_w, y\_l), and Bradley–Terry scores ξᵢ.

The training-at-scale pages settled the systems symbols. Parallel degrees are n\_dp, n\_tp, n\_pp, n\_cp and n\_ep, and micro-batches n\_mb, because bare n is the number of best-of-n samples. The loss scale is S\_loss, an FP8 block scale s\_q and the MoE capacity factor c\_cap, because S counts steps, s is AdaGrad’s sum and C is compute. The online softmax’s running maximum, denominator and output are m̃, ℓ̃ and õ, because m is Adam’s moment and ℓᵢ a per-example loss.

The decoding and serving pages added k\_top and p\_top for the top-k and top-p cutoffs, n\_beam for the beam width, α\_acc and n\_draft for speculative decoding’s acceptance rate and draft length, and c\_draft for a draft pass’s relative cost. The KV cache uses h\_kv for key-value heads and n\_bytes or n\_bits for the size of a stored number; quantization adds z\_q for the zero-point. The subscripts keep them apart from k (attempts in pass@k), n (best-of-n samples) and h (attention heads).

The prompting and evaluation pages added PPL for perplexity; acc and conf for accuracy and stated confidence (acc\_m and conf\_m within a confidence bin); N\_eval and N\_m for questions evaluated and those in bin m; n\_s and c\_s for pass@k's samples and correct samples, because n is best-of-n; k\_ret for retrieved passages; and κ\_C for chance-corrected agreement (Cohen’s kappa), because bare κ is the condition number.

The interpretability and frontier pages added h\_ℓ for the residual stream after layer ℓ (h\_t stays an RNN state) and W\_U for the unembedding; n\_feat and p\_on for a toy model’s feature count and how often each feature is active; f and x̂ for a sparse autoencoder’s feature activations and reconstruction, with λ\_sp for its sparsity weight because bare λ is weight decay; F(·) and x′ for the output an attribution explains and its baseline; p\_i for one sample’s chance of solving problem i; and H\_next for the entropy of the next byte.

## Visuals

Make a visual interactive only when the intuition comes from changing something. Everything else is a clean static SVG, and most visuals should be static.

**Visual language (the same on every page)**

- **Colour by region:** foundations, optimization, architecture, training stages and so on, each with one hue. One accent colour marks "the thing this page explains".
- **Fixed glyphs:** a tensor is a rectangle labelled with its shape; a token is a pill; a parameter or weight is a circle; a module is a rounded box.
- **Fixed line meanings:** solid arrows for the forward pass and data flow, dashed arrows for gradients and the backward pass.
- **2D before 3D:** every 3D view sits beside a 2D contour or slice. 3D draws the eye; the 2D view is where understanding happens.
- **Accessible by default:** works in light and dark mode, has alt text, stays readable on a phone, and never relies on colour alone.

**Every interactive widget needs a spec before it is built:**

1. The question it answers, in one sentence.
2. The knobs (parameters the reader can change) and their ranges.
3. The "aha": what the reader should discover by turning them.
4. A default state and 2 to 3 presets ("show divergence", "show the critical batch size").
5. Fidelity: real computation, or an illustration (say which on the widget).
6. The concepts it serves, since one widget can appear on several pages.

**Planned widgets**

| Widget | Knobs | The aha |
| --- | --- | --- |
| Optimizer playground | learning rate, β₁, β₂, gradient noise, surface (narrow valley, saddle, Rosenbrock) | Momentum cancels zig-zag; Adam evens out badly scaled directions; too high a learning rate diverges |
| Batch size explorer | batch size, token budget | Loss against steps and against tokens rank the runs in opposite orders |
| LR schedule lab | warmup length, peak rate, decay shape | Why warmup prevents early blow-ups; where the cooldown drop happens |
| BPE tokenizer stepper | the text typed, number of merges | Merges build words from bytes; the same sentence costs more tokens in some languages than in others |
| Tokenizer comparison | the text, the tokenizer | Real tokenizers in the browser, side by side |
| RoPE rotator | position, frequency pair | Query-key dot products depend only on the distance between tokens |
| Positional encodings gallery | method (sinusoidal, learned, RoPE, ALiBi, NTK/YaRN scaling) | How each one encodes position, and what happens past the training length |
| Attention heatmap | the query token, the head, the temperature | What each token looks at and why softmax sharpens |
| Transformer block | click any box | Tensor shapes on every arrow; the residual stream as a shared highway |
| MoE router | top-k, balancing-loss weight, capacity factor | Turning off the balancing loss collapses tokens onto a few experts |
| Sampling lab | temperature, top-k, top-p | How each setting reshapes the next-token distribution |
| KV-cache calculator | model, grouped-query attention on or off, context length, concurrent requests, cache precision | At long contexts or large batches the cache, not the weights, decides how many GPUs a model needs |
| Speculative decoding explorer | acceptance rate, draft cost | There is a best number of tokens to draft, and a draft that is often wrong or costly is barely worth it |
| pass@k explorer | tuned model’s coverage and reliability, k | A model that solves fewer problems reliably wins at pass@1 and loses at large k |
| Arena simulator | number of votes, true gap between the top two, new votes | Close models need tens of thousands of votes to separate; overlapping intervals are ties |
| Calibration lab | temperature | Temperature scaling moves confidence onto the diagonal without changing a single answer |
| Superposition toy | how often each feature is active | Sparse features get packed into fewer dimensions; dense ones get dropped |
| Induction copier | any token sequence, random repeated sequences | Copying what followed the last occurrence is useless the first time through and near perfect on a repeat |
| Scaling-law explorer | parameters, tokens, compute | Compute-optimal versus inference-optimal choices |
| Loss-curve gallery | pick a symptom | Spikes, plateaus, divergence and overfitting, each linked to causes |

**Tools:** D3 or plain SVG for 2D, react-three-fiber (Three.js) for 3D, transformers.js for real tokenizers in the browser, and Manim only for a few pre-rendered animations.

## Training stages under one frame

Every training stage is described by the same five things: what it starts from, its data, its objective, what it mostly changes, and how it typically fails. This keeps pretraining, CPT, SFT, preference optimization and RL comparable at a glance.

| Stage | Starts from | Data | Objective | Mostly changes | Typical failure |
| --- | --- | --- | --- | --- | --- |
| Pretraining | random initialization | trillions of tokens across domains and languages | next-token cross-entropy | knowledge and general capability | loss spikes, instability, data-mix imbalance |
| Mid-training / annealing | pretrained checkpoint | upsampled high-quality, code, math, long-context data | same loss, decaying learning rate | quality, context length | overfitting the small high-quality set |
| Continued pretraining (CPT) | base model | new domain or language, plus replay of old data | same loss | domain or language coverage | catastrophic forgetting |
| SFT / instruction tuning | base model | prompt and response pairs | cross-entropy on response tokens only | format and instruction following | memorizing style, hallucinating confidently |
| Preference optimization (DPO, IPO, KTO) | SFT model | prompt with chosen and rejected answers | loss on log-probability ratios against a reference model | preferences and style | chosen-answer likelihood falling, length bias |
| RLHF with PPO | SFT model | the model's own samples, scored by a reward model | reward minus β × KL to the reference | the same, learned online | reward hacking, instability |
| RL with verifiable rewards (GRPO and similar) | SFT or base model | problems with checkable answers | verifiable reward, advantage computed within a group of samples | reasoning, long chains of thought | reward gaming, entropy collapse |
| Distillation | smaller student | teacher outputs or logits | cross-entropy or KL to the teacher | compresses capability into a smaller model | inheriting teacher errors |

**The likelihood lens** is the thread that ties the table together. Nearly every row means "make some sequences more likely". The rows differ only in which sequences, and how each one is weighted:

- pretraining weights all of the data roughly equally;
- SFT uses only curated responses;
- a policy gradient is SFT on the model's own samples, weighted by how good each one was;
- DPO pushes the chosen answer up and the rejected one down, relative to a frozen reference.

Every stage page uses the concept template, plus three extra fields: typical hyperparameters (with sources), how the stage is evaluated, and what it hands to the next stage.

## Regions and the skeleton

The map has fourteen regions. A region groups concepts for the map and for colour; it does not set reading order, because tracks and edges do that.

| # | Region | Covers |
| --- | --- | --- |
| 0 | Math toolkit | linear algebra, calculus and the chain rule, probability, information theory, numerical stability. Linked just in time from the concepts that need it, never front-loaded as a block. |
| 1 | Learning from data | regression, classification, MLE and MAP, bias and variance, generalization, train/validation/test splits |
| 2 | Losses | MSE, MAE and Huber, cross-entropy, focal loss, label smoothing, contrastive and InfoNCE, KL, ranking losses |
| 3 | Optimization | GD, SGD, momentum and Nesterov, AdaGrad and RMSProp, Adam and AdamW, Lion, Muon, gradient clipping, second-order ideas |
| 4 | Neural networks | MLPs, backpropagation, activations, initialization, normalization, residual connections, regularization |
| 5 | Hyperparameters and training dynamics | learning rate, batch size, warmup and schedules, weight decay, how they couple, hyperparameter transfer (µP), loss spikes, stability |
| 6 | Tokenization and data | BPE, WordPiece, Unigram, byte-level tokenizers, vocabulary size, multilingual token counts, filtering, deduplication, data mixtures, synthetic data |
| 7 | Sequence models and attention | what RNNs and LSTMs struggle with, attention, self-attention, the transformer block |
| 8 | Architecture variants | encoder, decoder and encoder-decoder; positional encodings; MHA, MQA, GQA and MLA; FlashAttention; pre- and post-norm, RMSNorm; SwiGLU; MoE; state-space models and hybrids; long context |
| 9 | Scaling and pretraining | scaling laws, compute-optimal training, data/tensor/pipeline parallelism and FSDP, mixed precision, checkpointing, mid-training, CPT |
| 10 | Post-training | SFT and instruction tuning, reward models, RLHF and PPO, the DPO family, RLVR and GRPO, reasoning, distillation |
| 11 | Inference and efficiency | KV cache, sampling, quantization, speculative decoding, batching and serving |
| 12 | Evaluation and interpretability | benchmarks, contamination, LLM-as-judge, probing, attribution, mechanistic interpretability |
| 13 | Frontier | the newest techniques, each dated and reviewed on a short cycle |

**Building the skeleton**

The skeleton is every concept as a stub file with frontmatter only (`status: stub`), in the final file format so nothing needs migrating later.

1. List the concepts per region: id, title, one-line summary.
2. Apply the granularity rule. One concept is one idea a reader can take in at one sitting. Split a concept with two separate "why it exists" answers; merge two that cannot stand apart.
3. Add `requires` and `fixes` edges for every stub.
4. Run the validator: no cycles, no orphans, every non-root concept has a prerequisite, and hubs with too many prerequisites get flagged.
5. Add `same_idea_as`, `generalizes` and `alternative_to` edges, then threads and tracks.
6. Review the map visually. Look for gaps (a `fixes` problem no concept explains) and duplicates (two stubs with the same summary).
7. Freeze skeleton v1. Writing starts from here, but the skeleton stays editable: new stubs are added whenever a gap appears.

## Tech stack and repo conventions

The site is a static Astro build from MDX files in one Git repository. The repository, not any chat or machine, is the source of truth.

| Need | Choice | Why |
| --- | --- | --- |
| Site framework | Astro with MDX, static output | Static pages; interactive components load only when scrolled into view, which keeps large sites fast |
| Interactive components | React | Largest ecosystem for D3 and Three.js integration |
| Math | KaTeX, plus a custom `<Eq>` component | Fast server-side rendering; colour-coded, registry-checked terms |
| Graph map | Sigma.js (WebGL) or Cytoscape.js | Handles thousands of nodes |
| 2D and 3D visuals | D3 / SVG, react-three-fiber | Standard, well documented |
| Real tokenizers | transformers.js | Runs real tokenizers in the browser |
| Search | Pagefind | Static, no server |
| Progress tracking | browser storage first, accounts later if needed | No backend to start |
| Authoring | plain Markdown with `[[wiki-links]]` | The same folder opens in Obsidian for backlinks and a graph view while writing |
| Checks | GitHub Actions | Build and validation run on every pull request, whatever the host |
| Hosting | Vercel, free Hobby plan | Deploys on every push; the static build moves to another host unchanged (rules below) |

Avoid docs frameworks built around a linear sidebar (Docusaurus, GitBook, mdBook): they fight the graph model.

**Hosting and portability**

Vercel's Hobby plan is free, with conditions worth knowing (from Vercel's [terms](https://vercel.com/terms) and [Hobby plan page](https://vercel.com/docs/plans/hobby), checked 2026-12-08):

- personal, non-commercial use only;
- Vercel may change or end the Hobby plan at any time, and may remove Hobby projects with or without notice;
- content on Hobby may be used to train AI models unless model training is turned off in the team's account settings;
- about 100 GB of data transfer and 1 million CDN requests a month are included; past a limit, that feature pauses for up to 30 days.

Portability rules, so the site can change host in an afternoon:

- Astro builds a plain static site (`output: 'static'`, no host adapter). `npm run build` writes `dist/`, which any static host serves.
- No host-specific features in the code: no serverless functions, edge middleware, image-optimization services, host key-value stores or host analytics SDKs.
- Host configuration lives in one small file (`vercel.json` today) and holds only headers and redirects that any host can reproduce.
- The site's address comes from one environment variable, `SITE_URL`, never hard-coded.
- GitHub Actions runs the build and every check on each pull request, independent of the host.
- Fallback hosts, in order: Cloudflare Pages, Netlify, GitHub Pages.
- A custom domain (open question) keeps every link working after a move; a `*.vercel.app` address would change.

**Folder layout**

```
ai-notes/
  CLAUDE.md                 rules for every work session; points to docs/checklist.md
  docs/checklist.md         mirror of this checklist
  docs/templates/           concept page template
  content/
    concepts/<region>/<id>.mdx
    threads/<id>.mdx
    tracks/<id>.yaml        track membership and order live here only
    reality-checks/<id>.mdx
    regions.yaml  notation.yaml  sources.yaml
  src/
    content.config.ts       frontmatter schemas
    lib/graph.ts            helpers over the compiled graph
    components/             Connections, Sources, ConceptLink (later: Eq, DepthDial, HoverPreview)
    widgets/                optimizer-playground, bpe-stepper, ... (from Phase 2)
    layouts/  pages/  styles/
  scripts/
    lib/content.mjs  lib/checks.mjs   loader and every content rule
    validate.mjs  build-graph.mjs     run before every build
    checks.test.mjs                   tests for the rules
  .github/workflows/check.yml        build and checks on every pull request
```

**Frontmatter schema** (every concept file)

```yaml
---
id: adamw                     # permanent; matches the file name; never renamed (use aliases)
title: AdamW
summary: Adam with weight decay applied directly to the weights, not through the loss.
region: optimization          # must match the folder: content/concepts/optimization/
status: stub                  # stub | draft | stable | evolving | frontier
requires: [adam, weight-decay]
fixes:
  - node: adam
    problem: The L2 penalty gets rescaled by Adam's denominator.
same_idea_as: []
generalizes: []
alternative_to: [lion, muon]
tension: [wd-without-overfitting]   # reality-check ids
threads: [moving-averages, normalization]
aliases: []
sources: [loshchilov-hutter-2019]   # ids from content/sources.yaml
last_reviewed: 2026-12-08
---
```

Track membership is not repeated in concept files: each `content/tracks/<id>.yaml` lists its concepts in order, and the page's Connections section shows the tracks it belongs to.

**Build checks (the build fails on any of these)**

- a link or edge points to a concept that does not exist;
- a cycle in `requires`;
- a non-stub page is missing a required template section;
- an `<Eq>` uses a symbol missing from the notation registry;
- a page has no `summary` or no sources;
- a page marked `stable`, `evolving` or `frontier` has no independent review record in `content/reviews/`, or a reviewed reality check shows no figure or widget in The resolving picture; or a track marked reviewed lists an unreviewed concept (a past review date only warns);
- a code snippet fails to run, or a widget fails to render.

**Conventions**

- Ids are kebab-case and permanent; renames go through `aliases` so old links keep working.
- One concept per file. Shared tables (for `alternative_to` groups) live in one place and are embedded on every page in the group.
- Every change goes through a pull request, even solo, so the build checks always run before anything goes live.
- Commits are small and grouped by change, never one commit per phase. A source or notation batch, a library with the widget built on it, or a page with the figures only it uses each get their own commit; files share a commit only when their changes depend on each other. Each message has a one-line subject, then one line per file saying what changed in it. Update bundles start from the last commit confirmed pushed to GitHub.

## Workflow: adding and reviewing a concept

Every concept goes from stub to published through the same nine steps. Each step ends in a state the build can check.

**Adding a concept**

1. **Search the map first.** If the idea already exists, extend that page or add an edge instead of a new page.
2. **Create or open the stub.** Fill `id`, `title`, `summary`, `region`, `requires` and `fixes`; set `status: draft`.
3. **Write L1 first:** why it exists, plain-words intuition, what it does in training. If L1 does not land, the math will not save it.
4. **Spec the picture.** Start static. Write a widget spec only if a knob is essential to the intuition.
5. **Add the math:** registry symbols only, shapes stated, read-aloud sentence, worked example generated by `scripts/gen-examples`.
6. **Add the reality check** if theory and practice diverge: create or link the reality-check page with a `tension` edge.
7. **Add questions, flashcards and minimal code.**
8. **Fill sources, status and `last_reviewed`.**
9. **Run the validator, preview locally, then review** against the definition of done below.

**Definition of done**

- The "why it exists" section names a concrete failure and links its predecessor.
- A non-expert could repeat the L1 intuition in one sentence.
- The picture's caption states a takeaway.
- Every symbol is in the registry, every shape is stated, every equation has a read-aloud line.
- The worked example and the code both run in the build.
- At least one "if you see X, suspect Y" line exists.
- All edges are typed, and no hand-written "related" list exists.
- Every factual claim and typical value has a source, and the sources were opened, not remembered.
- Status and review date are set.
- A fresh-eyes review has passed (below).

**Review**

- **Technical review:** checks correctness of claims, math and numbers against sources. Done by a separate reviewer who did not write the page: a fresh Claude session with only the page and the sources, or a human expert.
- **Fresh-reader review:** someone at the page's prerequisite level reads L1 only and explains it back. Anything they stumble on gets rewritten.
- **Drafted with AI:** every factual claim is checked against its source, every number is computed by code, and every equation is checked symbol by symbol. No exceptions.

**Freshness cadence**

| Status | Review at least every | What triggers an early review |
| --- | --- | --- |
| stable | 12 months | a reader reports an error |
| evolving | 6 months | a major paper or model release on the topic |
| frontier | 3 months | any significant new result; may be promoted to evolving or retired |

How the cadence runs: drafts wait for their first technical review and have no due date; once a page is stable, evolving or frontier, its next review falls due on this cadence. `npm run review` lists overdue pages, pages due within 30 days and drafts awaiting review. A weekly GitHub workflow posts that list to a single issue labelled `review`, edited in place and closed when nothing waits. Overdue pages are build warnings, never errors, so the calendar cannot block a deploy; each page shows its next review date, marked overdue in the reader’s browser once it passes.

## Roadmap

The work runs in six phases, each opened by a gate. No dates are set yet; the phases fix the order, not the timing.

*Diagram (in the live doc):*

1. **Phase 0, Setup:** repository, Astro scaffold, CLAUDE.md, checklist mirrored, deploy on push. *Gate: the site builds, validates and deploys on every push.*
2. **Phase 1, Skeleton:** every concept as a stub with edges, threads and tracks; map view live. *Gate: validator passes; map reviewed for gaps and duplicates; skeleton v1 frozen.*
3. **Phase 2, Vertical slice:** optimization track written in full, optimizer playground, batch-size reality check. *Gate: page template, visual language and widget spec approved before scaling.*
4. **Phase 3, Foundations to the transformer:** regions 0 to 8; tokenizer and attention widgets. *Gate: the regression-to-transformer track reads end to end.*
5. **Phase 4, Training at scale and post-training:** regions 9 and 10, training-stage pages, capstones. *Gate: the life-of-a-training-run capstone reads end to end.*
6. **Phase 5, Frontier and upkeep:** regions 11 to 13; review cadence running.

Phase 2 is the decisive gate: it fixes the page template, visual language and widget spec on about 15 concepts before anything scales. Once it passes, phases 3 to 5 can run in parallel.

**Progress, as of 2026-12-18:** All six phases are written as drafts and the site is live at [ai-notes-sable.vercel.app](https://ai-notes-sable.vercel.app). Phase 4 ran in three parts. Part 1, pretraining at scale: twelve pages, two reality checks and three widgets. Part 2, post-training: twenty pages from base models and SFT through PPO, RLHF, DPO and GRPO to reasoning models and distillation, two reality checks and six widgets. Part 3: the rest of the training-at-scale track (twelve pages from GPU memory through the five kinds of parallelism to FlashAttention, FP8 and μP, with three widgets), then the capstone page type and the Life of a training run capstone, which meets the Phase 4 gate. Phase 5, frontier and upkeep, ran in three parts: 5a, decoding and serving (thirteen pages from autoregressive generation and sampling to the KV cache, batching, speculative decoding and quantization, one reality check and three widgets), is written; 5b, prompting and evaluation (eleven pages from in-context learning, chain of thought and RAG to perplexity, benchmarks, pass@k, contamination, LLM judges, arenas and calibration, with three widgets), is written; 5c, interpretability (seven pages from mechanistic interpretability and superposition to sparse autoencoders, probes, the logit lens, induction heads and attribution), the frontier pages (test-time compute, agentic RL, tokenizer-free models) and the review-cadence tooling, with two widgets, is written. The technical review has begun: the Optimizers track (sixteen concepts and four reality checks) and the From regression to the transformer track (sixteen more concepts) passed independent review, with every finding fixed and recorded; the other tracks follow, and the site redesign comes last.

## Decisions, open questions and parking lot

Forty-nine decisions are made; six questions are still open.

**Decision log** (newest first)

| Date | Decision | Note |
| --- | --- | --- |
| 2026-12-18 | A track takes a reviewed status only when every concept on it is reviewed: stable if all are stable, otherwise evolving; the build checks it | The track page shows its status, so it may not claim more than its pages. Optimizers and From regression to the transformer are now evolving |
| 2026-12-18 | A page becomes stable, evolving or frontier only with an independent review record (content/reviews/\<id>.md: findings, resolutions, sources opened, checks run); the build checks it | First used for the Optimizers track: 20 pages reviewed by fresh agents, about 140 findings, all fixed. Process in docs/review-protocol.md |
| 2026-12-18 | Reality checks keep the section order in use (the resolving picture third, after Why); a reviewed one needs a figure or widget there | Every page already used this order; the picture reads best right after the mechanism. Reviewers found pages with no picture, so the build now enforces it |
| 2026-12-18 | Line charts clip values outside their range at the plot edge instead of pinning them to it | Pinned values drew a diverging run as a flat line along the top and hid steep early falls |
| 2026-12-18 | Phase 5 drafted: all six phases now have written drafts | Next: technical review of the drafts, the remaining stubs, and the site redesign |
| 2026-12-18 | Review cadence runs as a weekly review issue; overdue pages warn but never fail the build | Failing the build on a date would block unrelated deploys; the issue keeps overdue pages in front of a person instead |
| 2026-12-18 | Interpretability pages may title the fifth section “What it is used for” | They describe methods for studying a model, not something that happens in training or inference |
| 2026-12-18 | Each notation symbol is defined once; the build rejects a duplicate | Phase 5b reused κ, already the condition number, for Cohen’s kappa; it is now κ\_C |
| 2026-12-18 | The build rejects a widget placed in “The equation, decoded” | The placement rule was broken twice by hand, so it is now a check with a test |
| 2026-12-17 | Phase 5 runs in three parts: 5a decoding and serving, 5b prompting and evaluation, 5c interpretability, frontier pages and review cadence | 5a: thirteen inference pages; 5b: ten pages; 5c: seven interpretability and three frontier pages, plus the tooling that reports pages due for review |
| 2026-12-17 | Pages about running a trained model may title the fifth section “What it does at inference” | The build reads it as “What it does in training”; the rest of the template is unchanged |
| 2026-12-17 | Widgets go in a section the Intuition depth shows, never in “The equation, decoded” | The default depth hides that section, so a widget there would go unseen |
| 2026-12-17 | Phase 4 gate met in draft: the Life of a training run capstone reads end to end | Follows Llama 3 405B from budget to assistant, with reasoning RL and distillation; 64 concepts linked, 49 written |
| 2026-12-17 | Capstone page type: concepts are the links in the text; at least 30 written; a mini-map lights them as the reader scrolls | Capstones appear under Connections on every concept they link, on their track’s page, on the home page and in the navigation |
| 2026-12-17 | Phase 4 part 3 in two halves | 3a: the rest of the training-at-scale track (12 pages); 3b: the capstone page type and the life-of-a-training-run capstone, the Phase 4 gate |
| 2026-12-17 | A fourth figure kind, data, for published specifications and measurements | Hardware numbers are not computed or synthetic; the caption names their sources |
| 2026-12-17 | Systems notation: parallel degrees n\_dp, n\_tp, n\_pp, n\_cp, n\_ep; micro-batches n\_mb; S\_loss, s\_q, c\_cap; m̃, ℓ̃, õ for the online softmax | Bare n stays best-of-n, m Adam’s moment, ℓᵢ a per-example loss, C compute |
| 2026-12-16 | Preference notation: temperature τ; GRPO group size G; d\_KL for √KL; pairs (x, y\_w, y\_l); Bradley–Terry scores ξᵢ | T stays the sequence length, G\_t a return, bare d the model width |
| 2026-12-14 | Commits split by logical change, with a note per file | No single commit per phase; linked files share a commit; bundles start from the last commit confirmed on GitHub |
| 2026-12-14 | Phase 4 part 2 in two halves | 2a: SFT and the RL foundations up to PPO and KL-regularized RL; 2b: preference data, reward models, RLHF, DPO, verifiable rewards, GRPO, reasoning models, distillation |
| 2026-12-14 | RL notation: V(s) and Q(s, a) with arguments; Â\_t; δ\_t; λ\_GAE; ε\_clip | Plain V stays the vocabulary size, A a scaling-law constant, bare δ backprop's error signal, bare λ weight decay, bare ε the optimizer's constant |
| 2026-12-10 | Phase 4 in three parts | 1: pretraining at scale; 2: post-training, SFT to GRPO; 3: the capstone page type, the life-of-a-training-run capstone and the rest of training at scale |
| 2026-12-10 | Site redesign comes last, mostly the landing page | The user lists the design changes once the content phases are done |
| 2026-12-10 | Phase 3 gate passed: the regression-to-transformer track reads end to end | All 17 pages are drafts; review against the definition of done comes with the technical review |
| 2026-12-10 | Bold 𝐐, 𝐊, 𝐕 for attention; h\_t for RNN states; σ(·) with its argument | Plain V stays the vocabulary size, bare h the number of heads, σ² a variance |
| 2026-12-10 | Site live at ai-notes-sable.vercel.app | Deploys from main on every push; SITE\_URL set to that address; updates arrive as git bundles |
| 2026-12-10 | Phase 3 in two parts | Part 1: supervised learning to embeddings, with the classifier playground; part 2: language modelling to the decoder-only transformer, with the attention and tokenizer widgets |
| 2026-12-10 | Page template and equation style approved | Colour-coded terms with a plain-words reading; widget look and behaviour reviewed after deployment |
| 2026-12-10 | Pages open at the Intuition depth | Readers switch to Working or Deep with the depth dial, and the choice is remembered |
| 2026-12-10 | Page length set by the topic | No fixed length; the seven sections stay, and each runs as long as the idea needs |
| 2026-12-10 | Every number on a page is computed by code | Worked examples, captions and code comments come from the page's own code or figures, never from hand arithmetic |
| 2026-12-09 | Phase 2 in two parts | Part 1: components, both widgets and the first seven pages, for template approval; part 2: the other nine pages of the track |
| 2026-12-09 | Page components: `Eq`, `C`, `Figure`, `Deeper`, `WidgetFrame`, `RealityCheckNote`, depth dial | Equations colour-coded and checked against the notation registry; concept links fail the build if broken |
| 2026-12-09 | Code on pages is run in CI | `npm run check:code` runs every Python block in the Minimal code sections |
| 2026-12-09 | λᵢ always subscripted for Hessian eigenvalues; bare λ is weight decay | Same convention as β |
| 2026-12-09 | Image generation and classic ML beyond the basics: later | VAEs, GANs, diffusion, decision trees and SVMs are added after the core |
| 2026-12-09 | Skeleton v1 frozen | Reviewed and approved; new concepts can still be added as gaps appear |
| 2026-12-09 | `requires` means needed to follow; the story goes in `fixes` | A concept can point at the older idea it fixes without making it a prerequisite: attention fixes seq2seq but does not require LSTMs |
| 2026-12-09 | Skeleton v1: 277 concepts across 14 regions | Stub pages generated from an inventory; validator passes; numbers in `docs/skeleton-report.md` |
| 2026-12-09 | Map: Sigma.js with a layout computed at build time | Each region is its own cluster, placed in reading order; positions are deterministic |
| 2026-12-08 | Site language: English | Other languages are out of scope for now |
| 2026-12-08 | Hosting on Vercel's free Hobby plan, kept host-agnostic | Static output only, so the site can move to another host with no code changes |
| 2026-12-08 | Repository: [github.com/ssaral/ai-notes](https://github.com/ssaral/ai-notes) | Public for now; may go private later |
| 2026-12-07 | No page-count targets | Large size was only an argument against a book format, not a goal |
| 2026-12-07 | First full slice is the optimization track | Regression to batch size in pretraining, with the optimizer playground |
| 2026-12-07 | Skeleton before prose | All concepts as stubs with edges before writing pages |
| 2026-12-07 | Astro + MDX + React, content in Git | Graph data in frontmatter, validated at build time |
| 2026-12-07 | Graph-first architecture | Concept pages, typed edges, threads, tracks; chapters are views |
| 2026-12-07 | β₁, β₂ for Adam; bare β for KL and preference strength; 𝔼 for expectation | Notation collisions settled once |

**Open questions**

- [ ] An independent technical review of each written page before it moves from draft to stable: a fresh Claude session given only the page and its sources, or a human expert.
- [ ] Keep the repository public, or make it private, and when.
- [ ] A custom domain, so links survive any change of host.
- [ ] Code language for snippets: NumPy from scratch plus a PyTorch one-liner is the proposal.
- [ ] Licence for text and code (for example CC BY-SA for text, MIT for code).
- [ ] Human expert reviewers, and for which regions.

**Parking lot** (good ideas, not now)

- Runnable notebooks in the browser (Pyodide) or "open in Colab" links.
- Export flashcards to Anki.
- PDF export of a single track for offline reading.
- Contributions from other people, with a review flow.
- Search inside equations.
- A "compare two concepts" view that lines up two pages section by section.
