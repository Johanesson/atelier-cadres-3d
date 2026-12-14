// Export : mise en orientation d'impression, plateaux, STL binaire, 3MF multi-objets.
import { fitBed, mul4 } from './core.js';

// transforme un maillage (pos Float32Array) par une fonction
function mapPos(pos, f) { const o = new Float32Array(pos.length); for (let i = 0; i < pos.length; i += 3) { const r = f(pos[i], pos[i + 1], pos[i + 2]); o[i] = r[0]; o[i + 1] = r[1]; o[i + 2] = r[2]; } return o; }
function bbox(pos) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i += 3) for (let k = 0; k < 3; k++) { b[k] = Math.min(b[k], pos[i + k]); b[k + 3] = Math.max(b[k + 3], pos[i + k]); } return b; }

// Place chaque pièce à plat, tournée pour tenir sur le plateau, centrée en (0,0), z>=0
export function printReady(part, bed) {
  let pos = part.mesh.pos;
  if (part.flip) pos = mapPos(pos, (x, y, z) => [x, -y, -z]);
  const xy = []; for (let i = 0; i < pos.length; i += 3) xy.push([pos[i], pos[i + 1]]);
  const fit = fitBed(xy, bed, 3);
  const a = fit.angle * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
  pos = mapPos(pos, (x, y, z) => [x * c - y * s, x * s + y * c, z]);
  const b = bbox(pos);
  const cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2;
  pos = mapPos(pos, (x, y, z) => [x - cx, y - cy, z - b[2]]);
  return { name: part.name, kind: part.kind, pos, idx: part.mesh.idx, w: b[3] - b[0], h: b[4] - b[1], z: b[5] - b[2], ok: fit.ok };
}

// Répartition en plateaux (rangées simples)
export function layoutPlates(items, bed, gap = 6) {
  const order = items.map((it, i) => i).sort((a, b) => items[b].h * items[b].w - items[a].h * items[a].w);
  const plates = [];
  const rot90 = it => { const p = it.pos, o = new Float32Array(p.length); for (let k = 0; k < p.length; k += 3) { o[k] = -p[k + 1]; o[k + 1] = p[k]; o[k + 2] = p[k + 2]; } it.pos = o; const w = it.w; it.w = it.h; it.h = w; };
  const tryPlace = (it) => {
    for (const pl of plates) {
      for (const row of pl.rows) if (row.x + it.w <= bed[0] - gap && it.h <= row.h + 1e-6) { it.px = row.x + it.w / 2; it.py = row.y + it.h / 2; row.x += it.w + gap; it.plate = pl.k; return true; }
      const y = pl.rows.length ? pl.rows.at(-1).y + pl.rows.at(-1).h + gap : gap;
      if (y + it.h <= bed[1] - gap && it.w <= bed[0] - 2 * gap) { pl.rows.push({ y, h: it.h, x: gap + it.w + gap }); it.px = gap + it.w / 2; it.py = y + it.h / 2; it.plate = pl.k; return true; }
    }
    return false;
  };
  const place = (i) => {
    const it = items[i];
    if (tryPlace(it)) return;
    rot90(it); if (tryPlace(it)) return; rot90(it); rot90(it); rot90(it);
    const pl = { k: plates.length, rows: [] }; plates.push(pl);
    pl.rows.push({ y: gap, h: it.h, x: gap + it.w + gap }); it.px = gap + it.w / 2; it.py = gap + it.h / 2; it.plate = pl.k;
  };
  for (const i of order) place(i);
  return plates.length;
}

// ---------------------------------------------------------------- STL
export function toSTL(items, withOffset = true) {
  let ntri = 0; for (const it of items) ntri += it.idx.length / 3;
  const buf = new ArrayBuffer(84 + ntri * 50), dv = new DataView(buf);
  const head = 'Frame Maker STL'; for (let i = 0; i < head.length; i++) dv.setUint8(i, head.charCodeAt(i));
  dv.setUint32(80, ntri, true);
  let o = 84;
  for (const it of items) {
    const p = it.pos, id = it.idx;
    const ox = withOffset ? (it.ox || 0) : 0, oy = withOffset ? (it.oy || 0) : 0;
    for (let t = 0; t < id.length; t += 3) {
      const a = id[t] * 3, b = id[t + 1] * 3, c = id[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2];
      const vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
      dv.setFloat32(o, nx / l, true); dv.setFloat32(o + 4, ny / l, true); dv.setFloat32(o + 8, nz / l, true); o += 12;
      for (const v of [a, b, c]) { dv.setFloat32(o, p[v] + ox, true); dv.setFloat32(o + 4, p[v + 1] + oy, true); dv.setFloat32(o + 8, p[v + 2], true); o += 12; }
      dv.setUint16(o, 0, true); o += 2;
    }
  }
  return new Uint8Array(buf);
}

// ---------------------------------------------------------------- 3MF
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const num = x => { const r = Math.round(x * 1e4) / 1e4; return Object.is(r, -0) ? '0' : String(r); };
export function to3MF(items, colors, zipSync, strToU8, meta = {}) {
  // items : {name, pos, idx, ox, oy, color (index)}
  const out = [];
  out.push('<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="fr-FR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n');
  out.push(`<metadata name="Title">${esc(meta.title || 'Cadre')}</metadata>\n<metadata name="Application">Atelier de cadres 3D</metadata>\n<metadata name="Designer">${esc(meta.designer || '')}</metadata>\n<resources>\n<basematerials id="1">\n`);
  colors.forEach((c, i) => out.push(`<base name="${esc(meta.colorName || 'Couleur')} ${i + 1}" displaycolor="${esc(c.toUpperCase())}FF"/>\n`));
  out.push('</basematerials>\n');
  items.forEach((it, k) => {
    const id = k + 2;
    out.push(`<object id="${id}" type="model" name="${esc(it.name)}" pid="1" pindex="${it.color || 0}">\n<mesh>\n<vertices>\n`);
    const p = it.pos; const vs = [];
    for (let i = 0; i < p.length; i += 3) vs.push(`<vertex x="${num(p[i])}" y="${num(p[i + 1])}" z="${num(p[i + 2])}"/>`);
    out.push(vs.join('\n'), '\n</vertices>\n<triangles>\n');
    const id3 = it.idx; const ts = [];
    for (let t = 0; t < id3.length; t += 3) ts.push(`<triangle v1="${id3[t]}" v2="${id3[t + 1]}" v3="${id3[t + 2]}"/>`);
    out.push(ts.join('\n'), '\n</triangles>\n</mesh>\n</object>\n');
  });
  out.push('</resources>\n<build>\n');
  items.forEach((it, k) => out.push(`<item objectid="${k + 2}" transform="1 0 0 0 1 0 0 0 1 ${num(it.ox || 0)} ${num(it.oy || 0)} 0" printable="1"/>\n`));
  out.push('</build>\n</model>\n');
  // configuration PrusaSlicer (extrudeur par objet) — ignorée sans risque par les autres
  const cfg = ['<?xml version="1.0" encoding="UTF-8"?>\n<config>\n'];
  items.forEach((it, k) => {
    const nt = it.idx.length / 3;
    cfg.push(`<object id="${k + 2}" instances_count="1">\n<metadata type="object" key="name" value="${esc(it.name)}"/>\n<metadata type="object" key="extruder" value="${(it.color || 0) + 1}"/>\n<volume firstid="0" lastid="${nt - 1}">\n<metadata type="volume" key="name" value="${esc(it.name)}"/>\n<metadata type="volume" key="extruder" value="${(it.color || 0) + 1}"/>\n</volume>\n</object>\n`);
  });
  cfg.push('</config>\n');
  const files = {
    '[Content_Types].xml': strToU8('<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/><Default Extension="config" ContentType="text/xml"/></Types>'),
    '_rels/.rels': strToU8('<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'),
    '3D/3dmodel.model': strToU8(out.join('')),
    'Metadata/Slic3r_PE_model.config': strToU8(cfg.join('')),
  };
  return zipSync(files, { level: 6 });
}
