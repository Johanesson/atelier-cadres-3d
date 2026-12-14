import Module from './manifold.js';
import { buildModel } from './core.js';
let M = null;
const ready = Module().then(m => { m.setup(); M = m; });
self.onmessage = async (e) => {
  const { id, P, res } = e.data;
  try {
    await ready;
    const r = buildModel(M, P, { res });
    const tr = [];
    for (const p of r.parts) tr.push(p.mesh.pos.buffer, p.mesh.idx.buffer);
    self.postMessage({ id, ok: true, r }, tr);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.stack || err) });
  }
};
self.postMessage({ hello: true });
