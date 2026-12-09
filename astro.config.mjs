// Host-agnostic on purpose: static output, no host adapter. `npm run build`
// writes dist/, which any static host can serve. See docs/checklist.md,
// "Hosting and portability".
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeSections from './src/lib/rehype-sections.mjs';
import { KATEX_OPTIONS } from './src/lib/katex-macros.mjs';

export default defineConfig({
  // The public address comes from one environment variable, never hard-coded.
  site: process.env.SITE_URL || undefined,
  // Only needed on hosts that serve the site under a sub-path, such as
  // GitHub Pages without a custom domain (BASE_PATH=/ai-notes).
  base: process.env.BASE_PATH || '/',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [mdx(), react()],
  vite: {
    // The map page bundles the WebGL renderer and the graph; that is expected.
    build: { chunkSizeWarningLimit: 900 },
  },
  markdown: {
    // The remark/rehype pipeline, for $...$ and $$...$$ math rendered by KaTeX at build time.
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [[rehypeKatex, KATEX_OPTIONS], rehypeSections],
    }),
  },
});
