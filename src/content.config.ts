// Content collections. The schema mirrors the frontmatter rules in
// docs/checklist.md; scripts/lib/checks.mjs enforces the cross-file rules
// (links resolve, no cycles, required sections) before Astro runs.
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const status = z.enum(['stub', 'draft', 'stable', 'evolving', 'frontier']);
const idList = z.array(z.string()).default([]);

const concepts = defineCollection({
  loader: glob({
    pattern: '**/[^_]*.{md,mdx}',
    base: './content/concepts',
    generateId: ({ data }) => String(data.id),
  }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    summary: z.string(),
    region: z.string(),
    status,
    requires: idList,
    fixes: z.array(z.object({ node: z.string(), problem: z.string() })).default([]),
    same_idea_as: idList,
    generalizes: idList,
    alternative_to: idList,
    tension: idList,
    threads: idList,
    aliases: idList,
    sources: idList,
    last_reviewed: z.coerce.date().optional(),
  }),
});

const threads = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './content/threads', generateId: ({ data }) => String(data.id) }),
  schema: z.object({ id: z.string(), title: z.string(), summary: z.string(), status }),
});

const realityChecks = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './content/reality-checks', generateId: ({ data }) => String(data.id) }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    summary: z.string(),
    claim: z.string(),
    confidence: z.enum(['established', 'likely', 'debated']),
    status,
    sources: idList,
    last_reviewed: z.coerce.date().optional(),
  }),
});

// Capstones: long walkthroughs that link 30 or more concepts. The concepts are
// not listed in frontmatter; they are the <C id="..."> links in the body.
const capstones = defineCollection({
  loader: glob({ pattern: '**/[^_]*.{md,mdx}', base: './content/capstones', generateId: ({ data }) => String(data.id) }),
  schema: z.object({
    id: z.string(),
    title: z.string(),
    summary: z.string(),
    status,
    track: z.string().optional(),
    sources: idList,
    last_reviewed: z.coerce.date().optional(),
  }),
});

export const collections = { concepts, threads, realityChecks, capstones };
