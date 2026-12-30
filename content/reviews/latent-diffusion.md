---
page: latent-diffusion
kind: concept
reviewed: 2026-12-25
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Later systems raised the number of latent channels ... (Esser et al., 2024)" | The page cites Esser et al. (2024), but `sources:` lists only rombach-2022-ldm. The claim itself is right: SD3's Table 3 compares 4, 8 and 16 channels, and more channels improve reconstruction (FID 2.41 to 1.06, PSNR 25.12 to 28.62). | Added esser-2024-sd3 to the page's sources; the sentence now says SD3's autoencoder has 16 channels against 4 in earlier versions. |
| 2 | imprecise | "small text and faces suffer first" | No cited source says this. Rombach et al.'s Limitations section says only that reconstruction "can become a bottleneck for tasks that require fine-grained accuracy in pixel space". Esser et al. report reconstruction FID and PSNR and say nothing about text or faces. | Now: reconstructions become a bottleneck where fine detail must be exact (Rombach et al., 2022), in line with their limitations section; the text-and-faces claim is gone. |
| 3 | imprecise | "z = f_enc(x) ∈ ℝ^…" (equation) | Bare z is registered in notation.yaml as "a weighted sum before any nonlinearity; at the output, the logit". The latent is registered as z_lat ("a latent vector, the code a decoder ... turns into an image"). So the equation uses a registered symbol with a different meaning. | The equation and its read text now use z_lat. |
| 4 | nit | "spends most of its capacity and compute on details" | Rombach et al. say "excessive amounts of capacity (and thus compute resources)" go to imperceptible details. They do not say "most". Their "most bits" remark is about the bits of an image, not model capacity. | Now "spends much of its capacity". |
| 5 | nit | "a 512 × 512 × 3 image has 786,432 numbers" | The prose says this number comes from the Minimal code, but the code computes `pixels` without printing it. The project rule asks that every prose number be produced by code. | The Minimal code now prints the 786,432 pixel values. |
| 6 | nit | "shrinks height and width by f" (caption), "f = 8" | The prose, caption and read text use bare f, while the equation uses f_down. Bare f is registered for a sparse autoencoder's feature activations. | The prose and Check yourself now write f_down; the caption says f is f_down in the equation. |
| 7 | nit | "64 times fewer" (LatentSizes.astro fig-note) | The "64" is hard-coded in the template; the 4,096 values next to it are computed. It is correct (262,144 / 4,096), but it would go stale if `side` or the factors changed. | The fig-note now computes the 64-fold ratio. |
| 8 | nit | `requires: [diffusion-models, autoencoders, u-net]` | The page needs U-Nets only for one passing sentence ("a U-Net in their work"). A reader can follow latent diffusion without that page. | Dropped u-net from requires; the inline link stays. |

Sources opened: rombach-2022-ldm: full arXiv PDF (main text and appendix). Checked: capacity spent on "imperceptible details" (Sec. 1); autoencoder loss = L_rec + patch-based adversarial + L_reg (appendix Eq. 25) with perceptual loss (Sec. 3.1); KL-reg "slight KL-penalty" (weight about 1e-6) or VQ-reg; factors f in {1,2,4,8,16,32} with LDM-{4-16} a good balance (Sec. 4.1); autoencoder trained once and reused (Sec. 1); time-conditional U-Net with cross-attention conditioning (Sec. 3.2-3.3); Table 8 has KL f=4 c=3, f=8 c=4, f=16 c=16; Limitations (Sec. 5) on reconstruction as a bottleneck. esser-2024-sd3 (cited in the text, not in the page's sources): arXiv PDF; Table 3 compares 4/8/16 latent channels, more channels "significantly boosts reconstruction performance", d=16 chosen.

Checks run: Python block with `python3 -I` from /tmp: all three output lines match the comments exactly. `latentSizes()` from src/lib/imagegen.ts via `npx tsx`: positions 262,144 / 65,536 / 16,384 / 4,096 / 1,024 / 256 and pairs = positions², all inside the HBars log domain [1e2, 1e11]. I evaluated the fig-note template: "4,096 positions instead of 262,144, 64 times fewer, and 4,096 times fewer pairs", which is correct. Worked example (786,432; 16,384; 48x; 4,096 positions; 4,096x fewer pairs; f = 16 gives 1,024 positions) and Check yourself 1 (128² = 16,384; 262,144; 3,145,728) recomputed by hand: correct. Eq terms checked against notation.yaml (f_enc(·), f_down, c_lat, f_dec(·), H_img, W_img). Linked pages: text-to-image does describe cross-attention conditioning; diffusion-transformers does replace the U-Net.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
