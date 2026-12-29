# AI field notes

A connected map of AI concepts, from linear regression and gradient descent to
how frontier language models are pretrained and post-trained.

It is not a book. Every concept is one short page that says why it exists, what
it builds on, what problem it fixes and where it leads. Pages are linked by
typed edges, recurring ideas are followed as threads, and tracks give guided
paths through the map. Where practice disagrees with the textbook (bigger
batches are not always better, for example), a reality-check page says when
each side holds.

Live site: https://ai-notes-sable.vercel.app (deployed from `main` on every push).

## Run it locally

Requires Node.js 22 (22.23.4 or later).

```sh
npm install
npm run dev        # http://localhost:4321
```

## Check and build

```sh
npm test           # tests for the content rules
npm run validate   # links resolve, no prerequisite cycles, pages follow the template
npm run build      # validate + compile the graph + static site in dist/
npm run report     # skeleton review numbers (regions, hubs, chains, duplicates)
```

The interactive map is at `/map/`; every concept page is at `/concepts/<id>/`.

## Writing a concept

Copy `docs/templates/concept.mdx` to `content/concepts/<region>/<id>.mdx` and
follow `docs/checklist.md`, the full design and content checklist.

## Hosting

The site is plain static output in `dist/`, so it runs on any static host.
It is deployed on Vercel; Cloudflare Pages, Netlify and GitHub Pages work
unchanged with build command `npm run build` and output folder `dist`. Set
`SITE_URL` to the public address on whichever host serves it, and `BASE_PATH`
only if the host serves the site under a sub-path (see `.env.example`).
With `SITE_URL` set, flashcards and notebooks also link back to their pages.
The Run buttons load Pyodide from its official CDN when a reader presses one;
`PUBLIC_PYODIDE_URL` points them at a self-hosted copy instead.
