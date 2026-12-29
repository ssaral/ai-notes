// A Web Worker that runs a page's Python in the browser with Pyodide
// (CPython compiled to WebAssembly). Loaded only when a reader presses Run;
// Pyodide and NumPy come from the URL the page passes in (by default the
// official Pyodide CDN; set PUBLIC_PYODIDE_URL at build time to self-host).
// Running in a worker keeps the page responsive and lets Stop end a run.

type Req = { id: number; code: string; base: string };
type PyProxy = { set: (k: string, v: unknown) => void; destroy: () => void };
type Py = {
  loadPackagesFromImports: (code: string) => Promise<void>;
  setStdout: (o: { batched: (s: string) => void }) => void;
  setStderr: (o: { batched: (s: string) => void }) => void;
  runPythonAsync: (code: string, o: { globals: PyProxy }) => Promise<unknown>;
  globals: { get: (k: string) => () => PyProxy };
};

let py: Promise<Py> | null = null;
const post = (m: Record<string, unknown>) => (self as unknown as Worker).postMessage(m);

self.onmessage = async (e: MessageEvent<Req>) => {
  const { id, code, base } = e.data;
  try {
    if (!py) {
      post({ id, type: 'status', text: 'Loading Python (about 10 MB, once per visit)…' });
      py = import(/* @vite-ignore */ `${base}pyodide.mjs`).then((m) => m.loadPyodide({ indexURL: base }) as Promise<Py>);
    }
    const p = await py;
    post({ id, type: 'status', text: 'Loading packages…' });
    await p.loadPackagesFromImports(code);
    post({ id, type: 'status', text: 'Running…' });
    const emit = (text: string) => post({ id, type: 'out', text });
    p.setStdout({ batched: emit });
    p.setStderr({ batched: emit });
    const ns = p.globals.get('dict')();
    ns.set('__name__', '__main__');
    try {
      await p.runPythonAsync(code, { globals: ns });
    } finally {
      ns.destroy();
    }
    post({ id, type: 'done' });
  } catch (err) {
    if (py && String(err).includes('pyodide.mjs')) py = null;
    post({ id, type: 'error', text: err instanceof Error ? err.message : String(err) });
  }
};
