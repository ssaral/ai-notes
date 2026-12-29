// A Jupyter notebook of every Python block in a written capstone.
import type { APIContext } from 'astro';
import { getCollection } from 'astro:content';
import { href } from '../../../lib/graph';
import { pythonBlocks, notebook } from '../../../lib/readertools.mjs';

export async function getStaticPaths() {
  const capstones = await getCollection('capstones');
  return capstones
    .filter((e) => e.data.status !== 'stub' && pythonBlocks(e.body ?? '', 'capstone').length > 0)
    .map((entry) => ({ params: { id: entry.id }, props: { entry } }));
}

export function GET({ props, site }: APIContext) {
  const { entry } = props as { entry: { id: string; body?: string; data: { title: string; summary: string } } };
  const url = site ? new URL(href(`/capstones/${entry.id}/`), site).href : undefined;
  const nb = notebook({ title: entry.data.title, summary: entry.data.summary, url, blocks: pythonBlocks(entry.body ?? '', 'capstone') });
  return new Response(JSON.stringify(nb, null, 1), { headers: { 'Content-Type': 'application/x-ipynb+json' } });
}
