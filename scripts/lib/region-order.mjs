// The reading order of the concepts in each region, used by the map's region
// panel and the Contents page.
//
// Rules, in order:
// 1. A concept comes after every concept of the same region that it builds on
//    (its `requires`, followed transitively inside the region).
// 2. Among concepts that are ready, the tracks decide first: they are the
//    hand-made reading orders. Tracks are read in curriculum order (a track
//    after the tracks it lists as entry), and a concept takes the position of
//    its first appearance. A concept on no track that a tracked concept of the
//    region needs is read just before the first such concept.
// 3. The other concepts on no track come after the tracked ones, easier
//    first: fewer steps in the longest chain of prerequisites (over the whole
//    map), then fewer prerequisites in all, then by title.

/** @param {{nodes:{id:string,title:string,region:string}[], edges:{from:string,to:string,type:string}[], tracks:{id:string,entry?:string[],concepts:string[]}[], regions:{id:string}[]}} graph */
export function regionOrders(graph) {
  const ids = new Set(graph.nodes.map((n) => n.id));
  const req = new Map(graph.nodes.map((n) => [n.id, []]));
  for (const e of graph.edges) if (e.type === 'requires' && ids.has(e.from) && ids.has(e.to)) req.get(e.from).push(e.to);
  const title = new Map(graph.nodes.map((n) => [n.id, n.title]));

  // Longest chain of prerequisites, and the number of all prerequisites.
  const depthMemo = new Map();
  const depth = (id, seen = new Set()) => {
    if (depthMemo.has(id)) return depthMemo.get(id);
    if (seen.has(id)) return 0; // a cycle is reported by the checks; do not loop here
    seen.add(id);
    const d = req.get(id).length ? 1 + Math.max(...req.get(id).map((p) => depth(p, seen))) : 0;
    seen.delete(id);
    depthMemo.set(id, d);
    return d;
  };
  const ancestors = (id) => {
    const found = new Set();
    const stack = [...req.get(id)];
    while (stack.length) {
      const x = stack.pop();
      if (!found.has(x)) { found.add(x); stack.push(...req.get(x)); }
    }
    return found.size;
  };

  // Tracks in curriculum order, then each concept's first position.
  const trackIds = new Set(graph.tracks.map((t) => t.id));
  const placedTracks = new Set();
  const trackOrder = [];
  while (trackOrder.length < graph.tracks.length) {
    const next = graph.tracks.find((t) => !placedTracks.has(t.id) && (t.entry ?? []).every((e) => placedTracks.has(e) || !trackIds.has(e)))
      ?? graph.tracks.find((t) => !placedTracks.has(t.id));
    placedTracks.add(next.id);
    trackOrder.push(next);
  }
  const trackPos = new Map();
  let k = 0;
  for (const t of trackOrder) for (const c of t.concepts) if (!trackPos.has(c)) trackPos.set(c, k++);

  const orders = {};
  for (const r of graph.regions) {
    const members = graph.nodes.filter((n) => n.region === r.id).map((n) => n.id);
    const inRegion = new Set(members);
    const localReq = new Map(members.map((id) => [id, req.get(id).filter((p) => inRegion.has(p))]));

    // A concept on no track takes the position of the first tracked concept of
    // the region that needs it, so it is read just before it.
    const pos = new Map();
    for (const id of members) if (trackPos.has(id)) pos.set(id, trackPos.get(id));
    const tracked = members.filter((id) => trackPos.has(id)).sort((a, b) => trackPos.get(a) - trackPos.get(b));
    for (const id of tracked) {
      const stack = [...localReq.get(id)];
      const seen = new Set();
      while (stack.length) {
        const p = stack.pop();
        if (seen.has(p)) continue;
        seen.add(p);
        if (!pos.has(p)) pos.set(p, trackPos.get(id) - 0.5);
        stack.push(...localReq.get(p));
      }
    }

    const key = (id) => [pos.has(id) ? 0 : 1, pos.get(id) ?? 0, depth(id), ancestors(id), title.get(id)];
    const cmp = (a, b) => {
      const ka = key(a), kb = key(b);
      for (let i = 0; i < ka.length; i++) if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
      return 0;
    };
    const order = [];
    const done = new Set();
    while (order.length < members.length) {
      const ready = members.filter((id) => !done.has(id) && localReq.get(id).every((p) => done.has(p)));
      // A cycle inside the region would leave nothing ready: take the rest in key order.
      const pick = (ready.length ? ready : members.filter((id) => !done.has(id))).sort(cmp)[0];
      done.add(pick);
      order.push(pick);
    }
    orders[r.id] = order;
  }
  return orders;
}
