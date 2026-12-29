// A Jupyter notebook of each written concept page's Minimal code.
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { href } from '../../../lib/graph';
import { pythonBlocks, notebook } from '../../../lib/readertools.mjs';

export async function getStaticPaths() {
  const concepts = await getCollection('concepts');
  return concepts
    .filter((e) => e.data.status !== 'stub' && pythonBlocks(e.body ?? '').length > 0)
    .map((entry) => ({ params: { id: entry.id }, props: { entry } }));
}

export function GET({ props, site }: APIContext) {
  const { entry } = props as { entry: { id: string; body?: string; data: { title: string; summary: string } } };
  const url = site ? new URL(href(`/concepts/${entry.id}/`), site).href : undefined;
  const nb = notebook({ title: entry.data.title, summary: entry.data.summary, url, blocks: pythonBlocks(entry.body ?? '') });
  return new Response(JSON.stringify(nb, null, 1), { headers: { 'Content-Type': 'application/x-ipynb+json' } });
}
