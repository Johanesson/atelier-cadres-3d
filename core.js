// Frame Maker — géométrie (indépendante du DOM). Unités : mm.
// Repère : X droite, Y haut (plan du mur), Z vers l'avant (dos du cadre à z=0).

export const SIDE_NAMES = { bottom: 'bas', right: 'droite', top: 'haut', left: 'gauche' };

// ---------------------------------------------------------------- utilitaires
const hyp = Math.hypot;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const frac = x => x - Math.floor(x);
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function polyArea(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; } return a / 2; }
function ccw(p) { return polyArea(p) < 0 ? p.slice().reverse() : p; }

// ---------------------------------------------------------------- dimensions
// Calcule les dimensions dérivées à partir des paramètres.
export function derive(P) {
  const mat = P.mat && P.mat.on ? P.mat.border : 0;
  const cw = P.art.w + 2 * mat, ch = P.art.h + 2 * mat; // contenu (oeuvre + passe-partout)
  const st = P.stack;
  const stack = (st.glazing || 0) + (P.mat && P.mat.on ? (st.matT || 1.5) : 0) + (st.artT || 0.3) + (st.backT || 0);
  const pr = P.profile;
  const warnings = [];
  let D;
  if (pr.style === 'americaine') {
    const L = pr.ledge || 12, g = pr.gap || 5, t = pr.wall || 5, T = pr.ledgeT || 5;
    const depth = P.art.depth || 18;
    D = { kind: 'floater', cw, ch, ow: cw - 2 * L, oh: ch - 2 * L, L, g, t, T, depth,
      W: L + g + t, H: T + depth + (pr.proud ?? -2), stack: depth, r: L, Rd: T };
  } else {
    const ov = P.overlap, clr = P.clr;
    const r = ov + clr;
    const ret = P.retain.type;
    let Rd;
    if (ret === 'buttons') Rd = P.retain.flush ? stack + 2.0 - 0.3 : Math.max(1, stack - 0.3);
    else if (ret === 'springs') Rd = stack + 3.5;
    else if (ret === 'slide') Rd = stack + 0.8 + (pr.lipT || 1.6);
    else Rd = stack + 1;
    if (pr.rdOverride > 0) Rd = pr.rdOverride;
    let H = pr.H;
    const minLip = 2.0;
    if (H < Rd + minLip) { warnings.push(`Profil épaissi à ${(Rd + minLip).toFixed(1)} mm pour loger l'épaisseur (${stack.toFixed(1)} mm).`); H = Rd + minLip; }
    let W = pr.W;
    if (W < r + 6) { warnings.push(`Largeur portée à ${(r + 6).toFixed(0)} mm (feuillure + 6 mm de matière).`); W = r + 6; }
    D = { kind: 'std', cw, ch, ow: cw - 2 * ov, oh: ch - 2 * ov, r, Rd, H, W, stack };
  }
  D.warnings = warnings;
  D.outerW = D.ow + 2 * D.W; D.outerH = D.oh + 2 * D.W;
  if (P.shape.type === 'circle') { const m = Math.min(D.ow, D.oh); D.ow = D.oh = m; D.outerW = D.outerH = m + 2 * D.W; }
  return D;
}

// ---------------------------------------------------------------- profil (section)
// Renvoie un polygone CCW dans le plan (d, z) : d = distance vers l'extérieur depuis le bord de vue.
export function buildProfile(P, D, res = 1) {
  const pr = P.profile;
  const pts = [], front = [];
  const push = (d, z, f = false) => { pts.push([d, z]); front.push(f); };
  if (D.kind === 'floater') {
    const { L, g, t, T, H } = D, W = L + g + t, ro = Math.min(pr.ro || 0, t - 0.5);
    push(0, 0); push(W, 0);
    if (ro > 0.2) { const n = 6; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; push(W - ro + ro * Math.cos(a), H - ro + ro * Math.sin(a), i > 0); } }
    else push(W, H, true);
    push(L + g, H, true); push(L + g, T); push(0, T);
    return finishProfile(pts, front, D, P);
  }
  const { W, H, r, Rd } = D;
  const st = pr.style;
  const hiF = pr.hi ?? 0.7; // hauteur relative côté intérieur
  const Hi = Math.max(Rd + 2, H * hiF);
  const ci = Math.min(pr.ci || 0, Math.max(0, H - Rd - 1.5), W * 0.3);
  const ro = Math.min(pr.ro || 0, W * 0.45, H * 0.8);
  // fonction de surface avant z = f(d)
  let f;
  const x = d => d / W; // 0..1
  switch (st) {
    case 'biseau': f = d => Hi + (H - Hi) * clamp(x(d) / 0.65, 0, 1); break;
    case 'pente': f = d => H - (H - Hi) * x(d); break;
    case 'arrondi': f = d => Hi + (H - Hi) * Math.sqrt(Math.max(0, 1 - ((x(d) - 0.5) / 0.5) ** 2)); break;
    case 'gorge': f = d => Hi + (H - Hi) * (1 - Math.sqrt(Math.max(0, 1 - x(d) ** 2))); break;
    case 'doucine': f = d => Hi + (H - Hi) * (0.5 - 0.5 * Math.cos(Math.PI * clamp(x(d) / 0.85, 0, 1))); break;
    case 'etage': f = d => Hi + (H - Hi) * (x(d) < 0.33 ? 0 : x(d) < 0.66 ? 0.5 : 1); break;
    case 'jonc': f = d => { const c = 0.78, rr = 0.2; const t = (x(d) - c) / rr; return Math.abs(t) < 1 ? Hi + (H - Hi) * Math.sqrt(1 - t * t) : Hi; }; break;
    case 'creux': f = d => H - (H - Hi) * Math.sin(Math.PI * x(d)); break; // cuvette (scoop)
    default: f = () => H; // plat
  }
  // marches : rendre verticales en échantillonnant finement
  const step = Math.min(res, 1);
  const nS = Math.max(8, Math.ceil(W / step));
  const fz = d => {
    let z = f(d);
    if (ci > 0 && d < ci) z = Math.min(z, f(ci) - (ci - d));
    if (ro > 0 && d > W - ro) { const u = d - (W - ro); z = Math.min(z, f(W) - ro + Math.sqrt(Math.max(0, ro * ro - u * u))); }
    return Math.max(z, d < r + 0.5 ? Rd + 1.2 : 1.2);
  };
  // contour CCW : (r,0) -> (W,0) -> haut extérieur -> face avant (d décroissant) -> (0, f0) -> (0,Rd) -> (r,Rd) -> retour
  const slide = P.retain && P.retain.type === 'slide';
  const lipT = pr.lipT || 1.6, lipW = Math.min(3, r - 0.5);
  if (slide) push(r - lipW, 0); else push(r, 0);
  push(W, 0);
  const zOut = ro > 0 ? f(W) - ro : fz(W);
  push(W, Math.max(0.5, zOut));
  for (let i = nS; i >= 0; i--) {
    const d = W * i / nS;
    if (i === nS && ro <= 0) { push(W, fz(W), true); continue; }
    push(d, fz(d), true);
  }
  push(0, Rd);
  if (slide) { push(r, Rd); push(r, lipT + 0.6); push(r - lipW, lipT); }
  else push(r, Rd);
  return finishProfile(pts, front, D, P);
}
function finishProfile(pts, front, D, P) {
  // supprimer doublons consécutifs
  const P2 = [], F2 = [];
  for (let i = 0; i < pts.length; i++) {
    const q = P2[P2.length - 1];
    if (q && Math.abs(q[0] - pts[i][0]) < 1e-6 && Math.abs(q[1] - pts[i][1]) < 1e-6) { F2[F2.length - 1] ||= front[i]; continue; }
    P2.push(pts[i]); F2.push(front[i]);
  }
  if (Math.abs(P2[0][0] - P2.at(-1)[0]) < 1e-6 && Math.abs(P2[0][1] - P2.at(-1)[1]) < 1e-6) { P2.pop(); F2.pop(); }
  let Hmax = 0; for (const p of P2) Hmax = Math.max(Hmax, p[1]);
  const prof = { pts: P2, front: F2, Hmax };
  prof.core = coreRect(P2, D);
  return prof;
}
// plus grand rectangle (marges 1.2 mm) dans la zone pleine arrière du profil
function scanZ(poly, d) {
  const xs = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if ((a[0] <= d && b[0] > d) || (b[0] <= d && a[0] > d)) xs.push(a[1] + (d - a[0]) / (b[0] - a[0]) * (b[1] - a[1]));
  }
  xs.sort((p, q) => p - q);
  return xs.length >= 2 ? [xs[0], xs[1]] : null;
}
function coreRect(poly, D) {
  const m = 1.2, n = 60;
  let dmax = 0; for (const p of poly) dmax = Math.max(dmax, p[0]);
  const ds = [], lo = [], hi = [];
  for (let i = 0; i <= n; i++) { const d = dmax * (i + 0.5) / (n + 1); const z = scanZ(poly, d); ds.push(d); lo.push(z ? z[0] : 1e9); hi.push(z ? z[1] : -1e9); }
  let best = null;
  for (let i = 0; i < ds.length; i++) {
    let l = -1e9, h = 1e9;
    for (let j = i; j < ds.length; j++) {
      l = Math.max(l, lo[j]); h = Math.min(h, hi[j]);
      const w = ds[j] - ds[i] - 2 * m, hh = h - l - 2 * m;
      if (w <= 0 || hh <= 0) continue;
      const score = w * hh * Math.min(1, w / 8) * Math.min(1, hh / 6);
      if (!best || score > best.score) best = { score, d1: ds[i] + m, d2: ds[j] - m, z1: l + m, z2: h - m };
    }
  }
  if (!best) best = { d1: D.r + 1, d2: D.W - 1, z1: 1, z2: 3 };
  best.dc = (best.d1 + best.d2) / 2; best.zc = (best.z1 + best.z2) / 2;
  best.w = best.d2 - best.d1; best.h = best.z2 - best.z1;
  return best;
}

// ---------------------------------------------------------------- chemin (bord de vue)
// Boucle CCW. Chaque sommet : position, abscisse curviligne s, vecteur d'onglet M (|M|>=1), coin ?
export function buildPath(P, D, step = 0) {
  const w = D.ow, h = D.oh, sh = P.shape;
  let raw = [], corner = [];
  const add = (x, y, c = false) => { raw.push([x, y]); corner.push(c); };
  const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; add(cx + r * Math.cos(a), cy + r * Math.sin(a), false); } };
  const t = sh.type;
  if (t === 'oval' || t === 'circle') {
    const a = w / 2, b = h / 2, n = Math.max(96, Math.ceil(Math.PI * (a + b) / 3));
    for (let i = 0; i < n; i++) { const th = -Math.PI / 2 + 2 * Math.PI * i / n; add(a * Math.cos(th), b * Math.sin(th)); }
  } else if (t === 'round') {
    const r = clamp(sh.r || 10, 0.5, Math.min(w, h) / 2 - 0.1), n = Math.max(8, Math.ceil(r / 2));
    arc(-w / 2 + r, -h / 2 + r, r, Math.PI, 1.5 * Math.PI, n);
    arc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, n);
    arc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, n);
    arc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, n);
  } else if (t === 'octa') {
    const c = clamp(sh.r || 20, 1, Math.min(w, h) / 2 - 1);
    add(-w / 2 + c, -h / 2, true); add(w / 2 - c, -h / 2, true); add(w / 2, -h / 2 + c, true); add(w / 2, h / 2 - c, true);
    add(w / 2 - c, h / 2, true); add(-w / 2 + c, h / 2, true); add(-w / 2, h / 2 - c, true); add(-w / 2, -h / 2 + c, true);
  } else if (t === 'arch') {
    const rise = clamp(sh.rise || w / 2, 5, Math.min(w / 2, h - 10));
    const yb = h / 2 - rise, R = (w * w / 4 + rise * rise) / (2 * rise), cy = h / 2 - R;
    const a0 = Math.atan2(yb - cy, w / 2), a1 = Math.PI - a0;
    add(-w / 2, -h / 2, true); add(w / 2, -h / 2, true);
    const n = Math.max(24, Math.ceil(R * (a1 - a0) / 3));
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; add(R * Math.cos(a), cy + R * Math.sin(a), i === 0 || i === n); }
  } else { // rect
    add(-w / 2, -h / 2, true); add(w / 2, -h / 2, true); add(w / 2, h / 2, true); add(-w / 2, h / 2, true);
  }
  // supprime doublons
  const pts0 = [], cor0 = [];
  for (let i = 0; i < raw.length; i++) { const q = pts0.at(-1); if (q && hyp(q[0] - raw[i][0], q[1] - raw[i][1]) < 1e-6) { cor0[cor0.length - 1] ||= corner[i]; continue; } pts0.push(raw[i]); cor0.push(corner[i]); }
  if (hyp(pts0[0][0] - pts0.at(-1)[0], pts0[0][1] - pts0.at(-1)[1]) < 1e-6) { pts0.pop(); cor0[0] ||= cor0.pop(); }
  // densification
  let pts = [], cor = [];
  for (let i = 0; i < pts0.length; i++) {
    const a = pts0[i], b = pts0[(i + 1) % pts0.length];
    pts.push(a); cor.push(cor0[i]);
    const L = hyp(b[0] - a[0], b[1] - a[1]);
    if (step > 0 && L > step * 1.5) { const k = Math.ceil(L / step); for (let j = 1; j < k; j++) { pts.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]); cor.push(false); } }
  }
  return finishPath(pts, cor);
}
function finishPath(pts, cor) {
  const n = pts.length, s = new Float64Array(n + 1), segN = [], M = [];
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const L = hyp(b[0] - a[0], b[1] - a[1]);
    s[i + 1] = s[i] + L;
    segN.push([(b[1] - a[1]) / L, -(b[0] - a[0]) / L]); // normale extérieure (CCW)
  }
  for (let i = 0; i < n; i++) {
    const n1 = segN[(i - 1 + n) % n], n2 = segN[i];
    let mx = n1[0] + n2[0], my = n1[1] + n2[1]; const l = hyp(mx, my); mx /= l; my /= l;
    const c = mx * n1[0] + my * n1[1];
    M.push([mx / c, my / c]);
    // coin automatique si angle > 25°
    if (n1[0] * n2[0] + n1[1] * n2[1] < Math.cos(25 * Math.PI / 180)) cor[i] = true;
  }
  const perim = s[n];
  // côtés : segments entre coins
  const cIdx = []; for (let i = 0; i < n; i++) if (cor[i]) cIdx.push(i);
  const sides = [];
  if (cIdx.length >= 2) {
    for (let k = 0; k < cIdx.length; k++) {
      const i0 = cIdx[k], i1 = cIdx[(k + 1) % cIdx.length];
      const t0 = s[i0], t1 = i1 > i0 ? s[i1] : s[i1] + perim;
      const nn = segN[i0];
      let name;
      if (Math.abs(i1 - i0) === 1 || (i1 === 0 && i0 === n - 1)) {
        name = nn[1] < -0.9 ? 'bas' : nn[1] > 0.9 ? 'haut' : nn[0] > 0.9 ? 'droite' : nn[0] < -0.9 ? 'gauche' : (nn[1] > 0 ? 'pan haut ' : 'pan bas ') + (nn[0] > 0 ? 'droit' : 'gauche');
      } else name = 'arc';
      sides.push({ name, t0, t1, len: t1 - t0, i0 });
    }
  } else sides.push({ name: 'pourtour', t0: 0, t1: perim, len: perim, i0: 0 });
  return { pts, cor, s, segN, M, n, perim, sides };
}
// point du chemin à l'abscisse t (mod périmètre)
export function pathAt(path, t) {
  const P = path.perim; t = ((t % P) + P) % P;
  let lo = 0, hi = path.n; // s[lo] <= t < s[lo+1]
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (path.s[m] <= t) lo = m; else hi = m; }
  const a = path.pts[lo], b = path.pts[(lo + 1) % path.n];
  const L = path.s[lo + 1] - path.s[lo], u = L > 0 ? (t - path.s[lo]) / L : 0;
  const N = path.segN[lo];
  const tan = [-N[1], N[0]];
  // à un sommet exact : onglet
  let dir = N, atVertex = -1;
  if (u < 1e-4 && L > 0) { atVertex = lo; } else if (u > 1 - 1e-4) { atVertex = (lo + 1) % path.n; }
  if (atVertex >= 0 && path.cor[atVertex]) dir = path.M[atVertex];
  return { p: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], dir, tan, seg: lo, vertex: atVertex, t };
}

// ---------------------------------------------------------------- motifs
export const PATTERNS = {
  none: { label: 'Aucun' },
  reeds: { label: 'Cannelures (le long)', fn: (u, v, p, vn, bw) => { const n = Math.max(1, Math.round(bw / p)); return Math.abs(Math.sin(Math.PI * vn * n)) ** 0.7; } },
  flutes: { label: 'Stries transversales', fn: (u, v, p) => Math.abs(Math.sin(Math.PI * u / p)) ** 0.6 },
  chevrons: { label: 'Chevrons', fn: (u, v, p, vn, bw) => { const x = frac((u + Math.abs(v - bw / 2)) / p); return 1 - Math.abs(2 * x - 1); } },
  diamonds: { label: 'Pointes de diamant', fn: (u, v, p) => { const a = frac((u + v) / p) - 0.5, b = frac((u - v) / p) - 0.5; return 1 - 2 * Math.max(Math.abs(a), Math.abs(b)); } },
  hex: { label: "Nid d'abeille", fn: (u, v, p) => { const s = p, x = u / s, y = v / (s * 0.866); const r = Math.floor(y); const xo = x + (r & 1 ? 0.5 : 0); const cx = Math.floor(xo) + 0.5 - (r & 1 ? 0.5 : 0), cy = r + 0.5; let best = 9; for (const [ox, oy] of [[0, 0], [1, 0], [-1, 0], [0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1]]) { const dx = (x - (cx + ox)), dy = (y - (cy + oy)) * 0.866; best = Math.min(best, hyp(dx, dy)); } return best < 0.42 ? 1 - Math.max(0, best - 0.36) / 0.06 : 0; } },
  dots: { label: 'Pois', fn: (u, v, p) => { const dx = frac(u / p) - 0.5, dy = frac(v / p) - 0.5; const r = hyp(dx, dy) / 0.32; return r < 1 ? Math.sqrt(1 - r * r) : 0; } },
  waves: { label: 'Vagues', fn: (u, v, p, vn) => 0.5 + 0.5 * Math.sin(2 * Math.PI * u / p + 2.2 * Math.sin(Math.PI * vn)) },
  rope: { label: 'Corde torsadée', fn: (u, v, p, vn, bw) => { const x = frac((u + v * 0.9) / p); return Math.sqrt(Math.max(0, Math.sin(Math.PI * x))) * Math.sqrt(Math.max(0, Math.sin(Math.PI * vn))); } },
  beads: { label: 'Perles', fn: (u, v, p, vn, bw) => { const R = Math.min(p * 0.48, bw * 0.45); const dx = (frac(u / p) - 0.5) * p, dy = v - bw / 2; const r = hyp(dx, dy) / R; return r < 1 ? Math.sqrt(1 - r * r) : 0; } },
  hammered: { label: 'Martelé', fn: (u, v, p) => { const x = u / p, y = v / p, xi = Math.floor(x), yi = Math.floor(y); let d = 9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const cx = xi + i + hash2(xi + i, yi + j), cy = yi + j + hash2(yi + j + 7, xi + i + 3); d = Math.min(d, hyp(x - cx, y - cy)); } return Math.min(1, d * 1.4); } },
  wood: { label: 'Veinage bois', fn: (u, v, p) => { const n = vnoise(u / 60, v / 8) * 3 + vnoise(u / 15, v / 3) * 0.6; return 0.5 + 0.5 * Math.sin(2 * Math.PI * (v / p + n)); } },
  basket: { label: 'Vannerie', fn: (u, v, p) => { const cu = Math.floor(u / p), cv = Math.floor(v / p); const fu = frac(u / p), fv = frac(v / p); return ((cu + cv) & 1) ? Math.sin(Math.PI * fv) * (0.6 + 0.4 * Math.sin(Math.PI * fu)) : Math.sin(Math.PI * fu) * (0.6 + 0.4 * Math.sin(Math.PI * fv)); } },
  image: { label: 'Image / SVG importé' },
};
function sampleImg(img, x, y) { // x,y in [0,1], bilinéaire, répétition
  const w = img.w, h = img.h;
  x = frac(x) * (w - 1); y = clamp(y, 0, 1) * (h - 1);
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const x1 = Math.min(w - 1, xi + 1), y1 = Math.min(h - 1, yi + 1);
  const d = img.data;
  const a = d[yi * w + xi], b = d[yi * w + x1], c = d[y1 * w + xi], e = d[y1 * w + x1];
  return (a * (1 - xf) + b * xf) * (1 - yf) + (c * (1 - xf) + e * xf) * yf;
}
// Renvoie une fonction de déplacement dz(s, d, x, y) ou null
export function makeDisplacement(P, D, prof) {
  const pt = P.pattern;
  if (!pt || pt.type === 'none' || !pt.depth) return null;
  const def = PATTERNS[pt.type];
  if (!def || (pt.type === 'image' && !pt.img)) return null;
  // bande de la face avant
  let dmin = 1e9, dmax = -1e9;
  prof.pts.forEach((p, i) => { if (prof.front[i]) { dmin = Math.min(dmin, p[0]); dmax = Math.max(dmax, p[0]); } });
  const m0 = pt.marginIn ?? 2, m1 = pt.marginOut ?? 2;
  const v0 = dmin + m0, v1 = dmax - m1, bw = Math.max(1, v1 - v0);
  const per = Math.max(1, pt.period || 8), depth = pt.depth, fade = 0.8;
  const inv = !!pt.invert;
  const img = pt.img, aspect = img ? img.w / img.h : 1;
  const bx = D.outerW, by = D.outerH;
  return (s, d, x, y) => {
    if (d < v0 - 1e-6 || d > v1 + 1e-6) return 0;
    const v = d - v0, vn = v / bw;
    let h;
    if (pt.type === 'image') {
      if (pt.map === 'plan') h = sampleImg(img, (x + bx / 2) / bx, 1 - (y + by / 2) / by);
      else h = sampleImg(img, s / (bw * aspect * (pt.scale || 1)), 1 - vn);
    } else h = def.fn(s, v, per, vn, bw);
    h = clamp(h, 0, 1); if (inv) h = 1 - h;
    const e = Math.min(1, (d - v0) / fade + 0.0001, (v1 - d) / fade + 0.0001);
    return depth * h * Math.max(0, e);
  };
}

// ---------------------------------------------------------------- balayage
function sweepMesh(path, prof, disp, minZFront) {
  const n = path.n, m = prof.pts.length;
  const pos = new Float32Array(n * m * 3);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const [px, py] = path.pts[i], [mx, my] = path.M[i], s = path.s[i];
    for (let j = 0; j < m; j++) {
      const [d, z] = prof.pts[j];
      const x = px + mx * d, y = py + my * d;
      let zz = z;
      if (disp && prof.front[j]) { zz = Math.max(minZFront(d), z + disp(s, d, x, y)); }
      pos[k++] = x; pos[k++] = y; pos[k++] = zz;
    }
  }
  const tri = new Uint32Array(n * m * 6);
  k = 0;
  for (let i = 0; i < n; i++) {
    const i1 = (i + 1) % n;
    for (let j = 0; j < m; j++) {
      const j1 = (j + 1) % m;
      const a = i * m + j, b = i1 * m + j, c = i1 * m + j1, d = i * m + j1;
      tri[k++] = a; tri[k++] = d; tri[k++] = c;
      tri[k++] = a; tri[k++] = c; tri[k++] = b;
    }
  }
  return { pos, tri };
}

// ---------------------------------------------------------------- helpers manifold
function mkCS(M, polys) { return new M.CrossSection(polys.map(ccw), 'Positive'); }
function prism(M, poly, z0, z1) { const cs = mkCS(M, [poly]); const e = cs.extrude(z1 - z0).translate([0, 0, z0]); cs.delete(); return e; }
function box(M, x0, x1, y0, y1, z0, z1) { return M.Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]); }
// matrice locale -> monde au point de coupe : x = le long, y = d (profil), z
function localMat(o, a, D) { return [a[0], a[1], 0, 0, D[0], D[1], 0, 0, 0, 0, 1, 0, o[0], o[1], 0, 1]; }
function cylX(M, r, x0, x1, y, z, seg = 24) { // cylindre d'axe X
  return M.Manifold.cylinder(x1 - x0, r, r, seg).rotate([0, 90, 0]).translate([x0, y, z]);
}

// ---------------------------------------------------------------- assemblages
export const JOINTS = {
  tenon: 'Tenon caché (auto-aligné, invisible)',
  dovetailBack: "Queue d'aronde au dos (joint droit en façade)",
  butterfly: 'Clé papillon au dos (pièce séparée)',
  dowels: 'Goujons (pièces séparées ou filament 1,75)',
  halflap: 'Mi-bois (recouvrement à coller)',
  puzzle: 'Puzzle traversant',
  dovetail: "Queue d'aronde traversante",
  none: 'Bout à bout (colle seule)',
};
// renvoie {male, female, both, parts:[{name, man, mat}]} en coordonnées locales
function jointFeature(M, J, prof, D, ext) {
  const c = J.clr ?? 0.15, core = prof.core, H = prof.Hmax;
  const out = { male: null, female: null, both: null, parts: [] };
  const len = J.len || 12;
  const dIn = -4, dOut = D.W + 4;
  const t = J.type;
  if (t === 'tenon') {
    const tw = Math.max(3, core.w * 0.6), th = Math.max(2, core.h * 0.6);
    const L = Math.min(len, 18);
    const y0 = core.dc - tw / 2, z0 = core.zc - th / 2;
    out.male = box(M, -1, L, y0, y0 + tw, z0, z0 + th);
    out.female = box(M, -1, L + c + 0.3, y0 - c, y0 + tw + c, z0 - c, z0 + th + c);
  } else if (t === 'dovetailBack' || t === 'dovetail') {
    const wn = Math.max(4, core.w * 0.45), wt = Math.min(core.w + 1.6, wn * 1.6), L = Math.min(len, 16);
    const dc = core.dc;
    const poly = [[-1, dc - wn / 2], [0, dc - wn / 2], [L, dc - wt / 2], [L, dc + wt / 2], [0, dc + wn / 2], [-1, dc + wn / 2]];
    const zt = t === 'dovetail' ? H + 2 : Math.min(core.z2, Math.max(core.z1 + 2.5, H * 0.5));
    out.male = prism(M, poly, -2, zt);
    const cs = mkCS(M, [poly]), cs2 = cs.offset(c, 'Miter', 4);
    out.female = cs2.extrude(zt + 2 + (t === 'dovetail' ? 2 : c)).translate([0, 0, -2]);
    cs.delete(); cs2.delete();
  } else if (t === 'puzzle') {
    const R = Math.max(2.5, Math.min(core.w * 0.35, 6)), dc = core.dc, nw = R * 1.1;
    const circ = M.CrossSection.circle(R, 40).translate([R * 1.6 + 0.6, dc]);
    const neck = M.CrossSection.square([R * 1.6 + 1.6, nw]).translate([-1, dc - nw / 2]);
    const cs = circ.add(neck);
    out.male = cs.extrude(H + 4).translate([0, 0, -2]);
    const cs2 = cs.offset(c, 'Round', 2, 40);
    out.female = cs2.extrude(H + 4).translate([0, 0, -2]);
    [circ, neck, cs, cs2].forEach(x => x.delete());
  } else if (t === 'butterfly') {
    const kd = Math.min(core.z2, Math.max(3, H * 0.45)), Lk = Math.min(14, len), wt = Math.min(core.w, 12), wn = wt * 0.45, dc = core.dc;
    const poly = [[-Lk, dc - wt / 2], [0, dc - wn / 2], [Lk, dc - wt / 2], [Lk, dc + wt / 2], [0, dc + wn / 2], [-Lk, dc + wt / 2]];
    const cs = mkCS(M, [poly]), csp = cs.offset(c, 'Miter', 4);
    out.both = csp.extrude(kd + 1 + c).translate([0, 0, -1]);
    const csk = cs.offset(-0.05, 'Miter', 4);
    // pièce : à plat, centrée
    const key = csk.extrude(kd - 0.2);
    out.parts.push({ name: 'Clé papillon', man: key.translate([0, -dc, 0]), local: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, dc, 0, 1] });
    [cs, csp, csk].forEach(x => x.delete());
  } else if (t === 'dowels') {
    const fil = J.dowel === 'filament';
    const dia = fil ? 1.75 : clamp(core.h * 0.55, 2.5, 6), L = Math.min(len * 2, 24);
    const rh = fil ? 0.95 : dia / 2 + c;
    const pos = core.w > dia * 3.2 ? [core.d1 + core.w * 0.27, core.d2 - core.w * 0.27] : [core.dc];
    let both = null;
    for (const y of pos) {
      const cy = cylX(M, rh, -L / 2 - 1, L / 2 + 1, y, core.zc, 24);
      both = both ? both.add(cy) : cy;
      if (!fil) {
        const pin = M.Manifold.cylinder(L - 0.6, dia / 2, dia / 2, 24);
        out.parts.push({ name: 'Goujon', man: pin, local: [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, (L - 0.6) / 2, y, core.zc, 1] });
      }
    }
    out.both = both;
  } else if (t === 'halflap') {
    const L = Math.max(len, 15), zh = H * 0.5;
    out.male = box(M, -1, L, dIn, dOut, -2, zh);
    out.female = box(M, -1, L + c, dIn, dOut, -2, zh + 0.1);
  }
  return out;
}

// ---------------------------------------------------------------- bord décoratif
export const DECORS = { none: 'Aucun', scallop: 'Festons', waves: 'Ondulé', beads: 'Perlé', crenel: 'Créneaux', zigzag: 'Dents de scie', lobes: 'Lobes aux coins' };
function decorOutline(path, D, P) {
  const dc = P.decor; const amp = dc.amp || 4, per = Math.max(4, dc.period || 20);
  // contour extérieur (d = W) puis modulation vers l'intérieur
  const outer = path.pts.map((p, i) => [p[0] + path.M[i][0] * D.W, p[1] + path.M[i][1] * D.W]);
  const op = finishPath(outer.map(p => p.slice()), path.cor.slice());
  const res = [];
  const g = x => { // profondeur relative [0,1] pour x in [0,1)
    switch (dc.type) {
      case 'scallop': return 1 - Math.sqrt(Math.max(0, 1 - (2 * x - 1) ** 2));
      case 'waves': return 0.5 - 0.5 * Math.cos(2 * Math.PI * x);
      case 'beads': { const y = x < 0.85 ? x / 0.85 : 1; return x < 0.85 ? 1 - Math.sqrt(Math.max(0, 1 - (2 * y - 1) ** 2)) : 1; }
      case 'crenel': return x < 0.5 ? 0 : 1;
      case 'zigzag': return Math.abs(2 * x - 1);
      default: return 0;
    }
  };
  for (const sd of op.sides) {
    let nper = Math.max(1, Math.round(sd.len / per));
    if (dc.type === 'lobes') nper = 1;
    const pl = sd.len / nper;
    const k = Math.max(2, Math.ceil(sd.len / 0.8));
    for (let j = 0; j < k; j++) {
      const tt = sd.t0 + sd.len * j / k;
      const q = pathAt(op, tt);
      const x = ((tt - sd.t0) % pl) / pl;
      let inset;
      if (dc.type === 'lobes') { const e = Math.min(tt - sd.t0, sd.t1 - tt); inset = e < amp * 3 ? 0 : amp; }
      else inset = amp * g(x);
      // au coin exact : direction d'onglet
      const dir = q.vertex >= 0 && op.cor[q.vertex] ? op.M[q.vertex] : q.dir;
      res.push([q.p[0] - dir[0] * inset, q.p[1] - dir[1] * inset]);
    }
  }
  return res;
}

// ---------------------------------------------------------------- calage plateau
export function fitBed(xy, bed, margin = 4) {
  // xy : liste [x,y] (enveloppe), bed [bx,by]
  const hull = convexHull(xy);
  let best = null;
  for (let a = 0; a < 180; a += 1) {
    const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of hull) { const u = x * c - y * s, v = x * s + y * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    const ex = x1 - x0, ey = y1 - y0;
    const ok = ex <= bed[0] - 2 * margin && ey <= bed[1] - 2 * margin;
    const over = Math.max(ex - (bed[0] - 2 * margin), 0) + Math.max(ey - (bed[1] - 2 * margin), 0);
    const score = ok ? -1e6 + (a % 90 === 0 ? 0 : 1) + ex * ey * 1e-6 : over;
    if (!best || score < best.score) best = { score, ok, angle: a, ex, ey, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 };
  }
  return best;
}
function convexHull(P) {
  const p = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (let i = p.length - 1; i >= 0; i--) { const q = p[i]; while (up.length >= 2 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// polygone de bande entre deux abscisses
function bandPoly(path, t1, t2, dIn, dOut) {
  const P = path.perim;
  if (t2 <= t1) t2 += P;
  const pts = [];
  const a = pathAt(path, t1);
  pts.push({ p: a.p, dir: a.dir });
  // sommets strictement entre
  for (let lap = 0; lap < 2; lap++) for (let i = 0; i < path.n; i++) {
    const s = path.s[i] + lap * P;
    if (s > t1 + 1e-6 && s < t2 - 1e-6) pts.push({ p: path.pts[i], dir: path.M[i], s });
  }
  pts.sort((u, v) => (u.s ?? -1) - (v.s ?? -1));
  const b = pathAt(path, t2);
  pts.push({ p: b.p, dir: b.dir });
  const inner = pts.map(q => [q.p[0] + q.dir[0] * dIn, q.p[1] + q.dir[1] * dIn]);
  const outer = pts.map(q => [q.p[0] + q.dir[0] * dOut, q.p[1] + q.dir[1] * dOut]);
  return inner.concat(outer.reverse());
}

// ---------------------------------------------------------------- positions sur les côtés
function sideByName(path, nm) { return path.sides.find(s => s.name === nm); }
// points répartis sur le pourtour, en évitant coins et coupes
function spreadPoints(path, nPerSide, avoid, edgeMargin, minLen = 0) {
  const out = [];
  for (const sd of path.sides) {
    if (sd.len < minLen) continue;
    const n = typeof nPerSide === 'function' ? nPerSide(sd) : nPerSide;
    for (let k = 0; k < n; k++) {
      let t = sd.t0 + sd.len * (k + 1) / (n + 1);
      for (let it = 0; it < 6; it++) {
        const near = avoid.find(c => Math.abs(((t - c + path.perim * 1.5) % path.perim) - path.perim / 2) < 16);
        if (near === undefined) break;
        t += 18;
      }
      if (t - sd.t0 < edgeMargin || sd.t1 - t < edgeMargin) continue;
      out.push({ t, side: sd });
    }
  }
  return out;
}
function topPoints(path, xs) {
  // points du haut aux abscisses x données (intersection verticale)
  const res = [];
  for (const X of xs) {
    let best = null;
    for (let i = 0; i < path.n; i++) {
      const a = path.pts[i], b = path.pts[(i + 1) % path.n];
      if ((a[0] - X) * (b[0] - X) > 0 || a[0] === b[0]) continue;
      if (path.segN[i][1] < 0.5) continue;
      const u = (X - a[0]) / (b[0] - a[0]);
      const y = a[1] + (b[1] - a[1]) * u;
      if (!best || y > best.y) best = { y, t: path.s[i] + (path.s[i + 1] - path.s[i]) * u };
    }
    if (best) res.push(best.t);
  }
  return res;
}

// ---------------------------------------------------------------- découpe automatique
export function autoCuts(P, D, path, bed, extra = 0) {
  const W = D.W, margin = 3 + extra / 2;
  const fits = (pts) => fitBed(pts, bed, margin).ok;
  const pieceOK = (t1, t2) => {
    const poly = bandPoly(path, t1, t2, 0, W);
    return fits(poly);
  };
  // pièce unique ?
  const whole = path.pts.map((p, i) => [p[0] + path.M[i][0] * W, p[1] + path.M[i][1] * W]);
  if (fits(whole)) return [];
  const sides = path.sides;
  const rectLike = sides.length >= 3 && sides.every(s => s.name !== 'arc' && s.name !== 'pourtour');
  const tryCuts = (cuts) => { cuts.sort((a, b) => a - b); for (let i = 0; i < cuts.length; i++) if (!pieceOK(cuts[i], cuts[(i + 1) % cuts.length] + (i + 1 === cuts.length ? path.perim : 0))) return false; return true; };
  if (rectLike) {
    // k coupes par côté, symétriques ; essayer d'abord sans coupes sur certains côtés
    let best = null;
    for (let total = 1; total <= 40 && !best; total++) {
      // distribuer
      const combos = [];
      const rec = (i, left, acc) => { if (i === sides.length) { if (left === 0) combos.push(acc.slice()); return; } for (let k = 0; k <= left; k++) { acc.push(k); rec(i + 1, left - k, acc); acc.pop(); } };
      if (sides.length > 8) break;
      rec(0, total, []);
      // préférence : symétrie haut/bas, gauche/droite
      combos.sort((a, b) => sym(b) - sym(a));
      for (const ks of combos) {
        const cuts = [];
        sides.forEach((sd, i) => { for (let k = 0; k < ks[i]; k++) cuts.push(sd.t0 + sd.len * (k + 1) / (ks[i] + 1)); });
        if (cuts.length < 2) continue;
        if (tryCuts(cuts.slice())) { best = cuts; break; }
      }
    }
    if (best) return best.map(t => ({ t: +t.toFixed(1), miter: false }));
  }
  for (let n = 2; n <= 60; n++) {
    for (let ph = 0; ph < 4; ph++) {
      const cuts = []; for (let i = 0; i < n; i++) cuts.push((path.perim * (i + ph / 4) / n) % path.perim);
      if (tryCuts(cuts.slice())) return cuts.sort((a, b) => a - b).map(t => ({ t: +t.toFixed(1), miter: false }));
    }
  }
  return [];
  function sym(ks) { let s = 0; const n = ks.length; for (let i = 0; i < n; i++) if (ks[i] === ks[(i + n / 2) % n]) s++; return s; }
}
export function miterCuts(path) {
  const out = [];
  for (let i = 0; i < path.n; i++) if (path.cor[i]) out.push({ t: +path.s[i].toFixed(3), miter: true });
  return out;
}

// ---------------------------------------------------------------- pièces annexes
function footPart(M, D, prof, P) {
  // Pied chevalet : berceau en U incliné ; la semelle s'étend surtout VERS L'ARRIÈRE,
  // côté où penche le cadre (là où passe son centre de gravité).
  const H = prof.Hmax, slot = H + 0.6, tilt = (P.stand.angle || 15) * Math.PI / 180;
  const depth = 14, wall = 3.2, base = 4;
  const c = Math.cos(tilt), s2 = Math.sin(tilt);
  const rot = ([y, z]) => [y * c - z * s2, y * s2 + z * c]; // rotation CCW : le haut du U part vers -x (= arrière)
  const U = [[0, 0], [slot + 2 * wall, 0], [slot + 2 * wall, depth + base], [slot + wall, depth + base], [slot + wall, base], [wall, base], [wall, depth + base], [0, depth + base]].map(rot);
  const inner = [[wall, base], [slot + wall, base], [slot + wall, depth + base + 6], [wall, depth + base + 6]].map(rot);
  const minz = Math.min(...U.map(p => p[1]));
  // centre de gravité du cadre : à mi-hauteur, décalé vers l'arrière de (H/2)·sin(tilt)
  const cog = (D.outerH / 2) * s2 + H / 2;
  const backLen = Math.max(35, cog * 1.6 + 10), frontLen = 14;
  const xs = U.map(p => p[0]);
  const x0 = Math.min(...xs) - backLen, x1 = Math.max(...xs) + frontLen;
  const baseP = [[x0, minz], [x1, minz], [x1, minz + 3.2], [x0, minz + 3.2]];
  const cs = M.CrossSection.union(mkCS(M, [U]), mkCS(M, [baseP]));
  // gousset entre semelle et berceau
  const hull = M.CrossSection.hull([mkCS(M, [U]), mkCS(M, [[[Math.min(...xs) - 12, minz], [Math.max(...xs) + 6, minz], [Math.max(...xs) + 6, minz + 3], [Math.min(...xs) - 12, minz + 3]]])]);
  const solid = cs.add(hull).subtract(mkCS(M, [inner]));
  const width = 22;
  const man = solid.extrude(width).translate([-x0, -minz, 0]);
  // point de référence : fond du berceau (milieu), dans les coordonnées de la pièce
  const sb = rot([wall + slot / 2, base]);
  [cs, hull, solid].forEach(x => x.delete());
  return { man, sb: [sb[0] - x0, sb[1] - minz] };
}
// Béquille clipsée au dos : 2 griffes à ergots dans une mortaise à contre-dépouille, angle fixé à la conception.
const KS = { prong: 1.5, gap: 1.4, depth: 6.5, gz0: 4.2, gz1: 5.6, barb: 0.5 };
function kickPart(M, A, tableC, tilt, w, Yb) {
  // profil dans le plan (u = Y du cadre, v = Z du cadre) ; dos à v=0, arrière = v<0
  const { prong, gap, depth } = KS;
  const yA = A, sl = 2 * prong + gap;
  const polys = [];
  // griffes (vers +v) avec ergots
  for (const sgn of [-1, 1]) {
    const yi = yA + sgn * gap / 2, yo = yA + sgn * (gap / 2 + prong);
    const lo = Math.min(yi, yo), hi = Math.max(yi, yo);
    polys.push([[lo, -0.5], [hi, -0.5], [hi, depth - 0.4], [lo, depth - 0.4]]);
    const out = sgn > 0 ? hi : lo, o = sgn * KS.barb;
    polys.push(sgn > 0 ? [[out - 0.01, KS.gz0 + 0.15], [out + o, KS.gz0 + 0.15], [out - 0.01, depth - 0.5]] : [[out + 0.01, KS.gz0 + 0.15], [out + 0.01, depth - 0.5], [out + o, KS.gz0 + 0.15]]);
  }
  // semelle d'appui contre le dos (empêche le balancement)
  { const lo = Math.max(yA - 9, Yb + 0.3), hi = yA + 9; polys.push([[lo, -2.4], [hi, -2.4], [hi, 0], [lo, 0]]); }
  // jambe : de A vers la table
  const dx = tableC[0] - yA, dz = tableC[1] - (-1.2), L = Math.hypot(dx, dz), nx = -dz / L * 3, nz = dx / L * 3;
  polys.push([[yA + nx, -1.2 + nz], [yA - nx, -1.2 - nz], [tableC[0] - nx, tableC[1] - nz], [tableC[0] + nx, tableC[1] + nz]]);
  // patin posé à plat sur la table : direction de la table dans le repère cadre = (sin t, -cos t)
  const tx = Math.sin(tilt), tz = -Math.cos(tilt), px = -tz, pz = tx; // normale à la table (vers le haut)
  const T = tableC;
  polys.push([[T[0] - tx * 10, T[1] - tz * 10], [T[0] + tx * 10, T[1] + tz * 10], [T[0] + tx * 10 + px * 3, T[1] + tz * 10 + pz * 3], [T[0] - tx * 10 + px * 3, T[1] - tz * 10 + pz * 3]]);
  // dessous plan, posé sur la table : enveloppe convexe de la semelle d'appui, de la jambe, du patin
  // et de l'arête basse arrière du cadre -> toute la face inférieure suit la ligne de table
  const Cb = [[Yb + 0.02, -0.02], [Yb + 0.3, -0.02], [Yb + 0.3, -0.3], [Yb + 0.02, -0.3]];
  const gus = M.CrossSection.hull([mkCS(M, [polys[polys.length - 3]]), mkCS(M, [polys[polys.length - 2]]), mkCS(M, [polys[polys.length - 1]]), mkCS(M, [Cb])]);
  const cs = M.CrossSection.union([...polys.map(p => mkCS(M, [p])), gus]);
  const man = cs.extrude(w); cs.delete();
  return man;
}
function buttonPart(M, arm, pinL = 4.2) {
  const plate = M.CrossSection.hull([M.CrossSection.circle(5, 32), M.CrossSection.circle(3, 24).translate([arm, 0])]);
  const p = plate.extrude(1.8);
  const pin = M.Manifold.cylinder(pinL, 1.5, 1.35, 20).translate([0, 0, 1.8]);
  const r = p.add(pin); plate.delete(); p.delete(); pin.delete();
  return r;
}
function springPart(M, zs, reach, lift) {
  // ressort plat : languette (insérée) + lame courbe ; profil dans le plan (x=d, y=z), extrudé sur 8 mm
  const pts = [];
  const N = 24;
  for (let i = 0; i <= N; i++) { const u = i / N; pts.push([-u * reach, lift * Math.sin(Math.PI * 0.5 * u) ** 1.3]); }
  const th = 1.0;
  const up = pts.map((p, i) => { const q = pts[Math.min(N, i + 1)], o = pts[Math.max(0, i - 1)]; const dx = q[0] - o[0], dy = q[1] - o[1], l = hyp(dx, dy); return [p[0] - dy / l * th, p[1] + dx / l * th]; });
  const leaf = pts.concat(up.reverse());
  const tab = [[0, 0], [6, 0], [6, 1.3], [0, 1.3]];
  const cs = M.CrossSection.union(mkCS(M, [leaf]), mkCS(M, [tab]));
  const m = cs.extrude(8); cs.delete();
  return m;
}

// ---------------------------------------------------------------- construction complète
export function buildModel(M, P, opt = {}) {
  const t0 = Date.now();
  const res = opt.res || 1.2;
  const D = derive(P);
  const warnings = D.warnings.slice();
  const garbage = [];
  const g = x => { if (x) garbage.push(x); return x; };
  const prof = buildProfile(P, D, Math.min(res, 1));
  const disp = makeDisplacement(P, D, prof);
  const path = buildPath(P, D, disp ? res : 0);
  // épaisseur mini sous le motif
  const minZFront = d => (D.kind === 'std' && d < D.r + 0.6 ? D.Rd + 1.2 : 1.0);
  const sm = sweepMesh(path, prof, disp, minZFront);
  let mesh = new M.Mesh({ numProp: 3, vertProperties: sm.pos, triVerts: sm.tri });
  mesh.merge();
  let frame = g(new M.Manifold(mesh));
  if (frame.status() !== 'NoError' || frame.volume() < 0) {
    // inversion d'orientation
    const t2 = sm.tri; for (let i = 0; i < t2.length; i += 3) { const x = t2[i + 1]; t2[i + 1] = t2[i + 2]; t2[i + 2] = x; }
    mesh = new M.Mesh({ numProp: 3, vertProperties: sm.pos, triVerts: t2 }); mesh.merge();
    frame = g(new M.Manifold(mesh));
  }
  if (frame.status() !== 'NoError') warnings.push('Géométrie du cadre invalide (' + frame.status() + ').');
  const Hm = prof.Hmax + (disp && P.pattern.depth > 0 ? P.pattern.depth : 0) + 2;
  // bord décoratif
  if (P.decor && P.decor.type !== 'none' && D.kind === 'std') {
    const ol = decorOutline(path, D, P);
    frame = g(frame.intersect(g(prism(M, ol, -5, Hm + 5))));
  }
  const parts = [];
  const addPart = (name, kind, man, local) => parts.push({ name, kind, man, local });
  const core = prof.core;
  const cuts = (P.cuts || []).map(c => ({ ...c, t: ((c.t % path.perim) + path.perim) % path.perim })).sort((a, b) => a.t - b.t);
  const cutT = cuts.map(c => c.t);
  // ---- soustractions globales
  const subs = [];
  const at = (t, forceDir) => { const q = pathAt(path, t); let a = q.tan; const dir = q.dir; const dl = hyp(dir[0], dir[1]); const dn = [dir[0] / dl, dir[1] / dl]; let ap = [-dn[1], dn[0]]; if (ap[0] * a[0] + ap[1] * a[1] < 0) ap = [-ap[0], -ap[1]]; return { o: q.p, a: ap, D: dir, q }; };
  // attaches murales
  const hang = P.hang || {};
  const yAxisUp = t => { const q = pathAt(path, t); return q.dir[1]; };
  if (D.kind === 'std' || D.kind === 'floater') {
    const needH = 6.8;
    if (hang.keyholes > 0) {
      if (core.h + 2.4 < needH || core.w < 12) warnings.push("Trous de serrure : section trop fine (il faut ≈ 7 mm d'épaisseur et 14 mm de large derrière la feuillure). Utilisez les ponts pour cordelette.");
      else {
        const xs = hang.keyholes === 1 ? [0] : [-D.ow * 0.3, D.ow * 0.3];
        for (const t of topPoints(path, xs)) {
          const L = at(t); const mat = localMat(L.o, L.a, L.D);
          const d0 = core.d1 + 4.6 - 1.2 + 0.2, slotEnd = Math.min(core.d2 + 1.2 - 2.6, d0 + 9);
          const z1 = 2.2, z2 = Math.min(z1 + 3.4, core.z2 + 1.2 - 1);
          const entry = g(M.Manifold.cylinder(z2 + 1, 4.6, 4.6, 32).translate([0, d0, -1]));
          const slot = g(box(M, -2.3, 2.3, d0, slotEnd, -1, z1 + 0.01));
          const slotEndC = g(M.Manifold.cylinder(z1 + 1.01, 2.3, 2.3, 20).translate([0, slotEnd, -1]));
          const ch = g(box(M, -4.6, 4.6, d0, slotEnd, z1, z2));
          const chC = g(M.Manifold.cylinder(z2 - z1, 4.6, 4.6, 32).translate([0, slotEnd, z1]));
          subs.push(g(M.Manifold.union([entry, slot, slotEndC, ch, chC]).transform(mat)));
        }
      }
    }
    if (hang.cords) {
      if (core.h + 2.4 < 6.4) warnings.push('Ponts pour cordelette : section trop fine.');
      else {
        // côtés gauche/droite à 1/4 du haut
        for (const nm of ['droite', 'gauche']) {
          const sd = sideByName(path, nm); if (!sd) continue;
          const t = nm === 'droite' ? sd.t0 + sd.len * 0.78 : sd.t0 + sd.len * 0.22;
          const L = at(t); const mat = localMat(L.o, L.a, L.D);
          const zb = 2.2, zc = Math.min(zb + 2.8, core.z2 + 1.2 - 1), hw = Math.min(2.4, core.w / 2);
          const h1 = g(box(M, -8, -3, core.dc - hw, core.dc + hw, -1, zc));
          const h2 = g(box(M, 3, 8, core.dc - hw, core.dc + hw, -1, zc));
          const ch = g(box(M, -8, 8, core.dc - hw, core.dc + hw, zb, zc));
          subs.push(g(M.Manifold.union([h1, h2, ch]).transform(mat)));
        }
      }
    }
  }
  // maintien du contenu
  const ret = P.retain || { type: 'none' };
  if (D.kind === 'floater') {
    // vis à travers la feuillure (support toile)
    const pts = spreadPoints(path, sd => Math.max(1, Math.round(sd.len / 250)), cutT, 25);
    for (const { t } of pts) {
      const L = at(t); const mat = localMat(L.o, L.a, L.D);
      const y = D.L - 6;
      const hole = g(M.Manifold.cylinder(D.T + 2, 1.9, 1.9, 20).translate([0, y, -1]));
      const cs = g(M.Manifold.cylinder(2.2, 3.8, 1.9, 24).translate([0, y, -0.01]));
      subs.push(g(hole.add(cs).transform(mat)));
    }
  } else if (ret.type === 'buttons') {
    const back = D.W - D.r, flush = !!ret.flush;
    if (back < 9 || core.h + 2.4 < (flush ? 7.2 : 5)) warnings.push('Taquets tournants : pas assez de matière derrière la feuillure (≈ 9 mm de large, 5 mm d\'épaisseur).');
    else {
      const pts = spreadPoints(path, sd => Math.max(1, Math.round(sd.len / (ret.spacing || 140))), cutT, Math.max(20, D.W * 0.8));
      const yp = D.r + Math.min(5.5, back / 2);
      for (const { t } of pts) {
        const L = at(t); const mat = localMat(L.o, L.a, L.D);
        const hole = g(M.Manifold.cylinder(flush ? 7.2 : 6, 1.5 + 0.05, 1.5 + 0.05, 20).translate([0, yp, -1]));
        subs.push(g(hole.transform(mat)));
        const arm = yp - (D.r - 5);
        if (flush) {
          // logement balayé par le taquet (de « ouvert », le long du montant, à « fermé », vers l'œuvre)
          const cir = [M.CrossSection.circle(5.4, 32)];
          for (let a = 0; a <= 90; a += 15) { const r = a * Math.PI / 180; cir.push(M.CrossSection.circle(3.4, 24).translate([Math.cos(r) * arm, Math.sin(r) * arm])); }
          const hcs = M.CrossSection.hull(cir); cir.forEach(x => x.delete());
          // le bras fermé pointe vers -d : rotation part->local identique au placement ci-dessous
          const pk = hcs.extrude(2.0 + 1).translate([0, 0, -1]); hcs.delete();
          subs.push(g(g(pk).transform(mul4(mat, [0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, yp, 0, 1]))));
        }
        const b = buttonPart(M, arm, flush ? 3.6 : 4.2);
        // position montée : à l'envers sous le dos, bras pointant vers le contenu
        const loc = mat; // local -> monde ; la pièce est placée via une matrice composée
        addPart(flush ? 'Taquet encastré' : 'Taquet tournant', 'button', b, { mat, place: [0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, yp, flush ? 0.2 : -1.8, 1] });
      }
    }
  } else if (ret.type === 'springs') {
    const pts = spreadPoints(path, sd => Math.max(1, Math.round(sd.len / (ret.spacing || 140))), cutT, Math.max(20, D.W * 0.8));
    const zs = 0.8, lift = Math.max(1.5, D.Rd - D.stack - zs + 0.8);
    if (D.W - D.r < 8) warnings.push('Ressorts : pas assez de matière derrière la feuillure.');
    else for (const { t } of pts) {
      const L = at(t); const mat = localMat(L.o, L.a, L.D);
      const slot = g(box(M, -4.3, 4.3, D.r - 0.5, D.r + 6.5, zs - 0.1, zs + 1.5));
      subs.push(g(slot.transform(mat)));
      const sp = springPart(M, zs, Math.min(12, D.r + 6), lift);
      // local : x=d (vers l'extérieur), y=z, z=le long  -> profil (d,z), le long
      addPart('Ressort de maintien', 'spring', sp, { mat, place: [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -4, D.r, zs, 1] });
    }
  } else if (ret.type === 'slide') {
    if (P.shape.type !== 'rect') warnings.push('Dos coulissant : disponible uniquement pour un cadre rectangulaire.');
    else {
      const lipT = P.profile.lipT || 1.6;
      const x0 = D.ow / 2 + D.r + 0.4, y0 = D.oh / 2 - 1;
      subs.push(g(box(M, -x0, x0, y0, D.oh / 2 + D.W + 5, lipT + 0.0, D.Rd)));
    }
  }
  if (subs.length) frame = g(frame.subtract(g(M.Manifold.union(subs))));
  const subs2 = [];
  // ---- pied
  const st = P.stand || {};
  const stype = st.type || (st.feet ? 'feet' : 'none');
  if (stype === 'feet') {
    for (const sx of [-1, 1]) {
      const { man: f, sb } = footPart(M, D, prof, P);
      // pièce : x = profondeur (−x = arrière), y = hauteur, z = largeur -> monde : x→+z… arrière = −z
      const x = sx * Math.min(D.outerW * 0.3, D.outerW / 2 - 20);
      // placement « table » (cadre incliné de tilt autour de l'arête basse arrière), puis ramené dans le repère du cadre droit
      const tl = (st.angle || 15) * Math.PI / 180, h = D.outerH / 2, Hh = prof.Hmax / 2;
      const Py = -h + Hh * Math.sin(tl), Pz = Hh * Math.cos(tl);
      const Wt = [0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, 0, x + 11, Py - sb[1], Pz - sb[0], 1];
      const c = Math.cos(tl), sn = Math.sin(tl);
      const Rx = [1, 0, 0, 0, 0, c, sn, 0, 0, -sn, c, 0, 0, 0, 0, 1];
      const Tp = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, -h, 0, 1], Tm = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, h, 0, 1];
      addPart('Pied', 'foot', f, { world: mul4(Tp, mul4(Rx, mul4(Tm, Wt))) });
    }
  } else if (stype === 'kick') {
    const tilt = (st.angle || 15) * Math.PI / 180;
    const sl = 2 * KS.prong + KS.gap + 2 * 0.15;
    const needZ = KS.depth + 1.2;
    const side = st.kickPos === 'sides';
    const w = 14;
    if (core.h + 2.4 < needZ || core.w + 2.4 < sl + 2.4) warnings.push(`Béquille : il faut ≈ ${needZ.toFixed(1)} mm d'épaisseur pleine derrière la feuillure. Épaississez le profil ou choisissez les pieds.`);
    else {
      const anchors = side ? [[-D.ow * 0.3, -(D.oh / 2 + core.dc)], [D.ow * 0.3, -(D.oh / 2 + core.dc)]] : [[0, -(D.oh / 2 + core.dc)]];
      const Yb = -D.outerH / 2;
      const cog = (D.outerH / 2) * Math.sin(tilt) + prof.Hmax / 2;
      for (const [x0, y0] of anchors) {
        // mortaise + rainures de clipsage (contre-dépouille)
        const pocket = g(M.Manifold.union([
          g(box(M, x0 - w / 2 - 0.2, x0 + w / 2 + 0.2, y0 - sl / 2, y0 + sl / 2, -1, KS.depth)),
          g(box(M, x0 - w / 2 - 0.2, x0 + w / 2 + 0.2, y0 - sl / 2 - KS.barb - 0.1, y0 + sl / 2 + KS.barb + 0.1, KS.gz0, KS.gz1)),
        ]));
        subs2.push(pocket);
        // pied de la béquille sur la ligne de table : C + s·(sin t, −cos t), C = arête arrière basse
        const s = Math.max(30, cog * 1.6 + 10);
        const T = [Yb + s * Math.sin(tilt), -s * Math.cos(tilt)];
        // remonter le patin de 3 mm vers l'intérieur pour qu'il pose à plat
        const k = kickPart(M, y0, T, tilt, w, Yb);
        addPart('Béquille', 'foot', k, { world: [0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, x0 - w / 2, 0, 0, 1] });
      }
    }
  }
  if (subs2.length) frame = g(frame.subtract(g(M.Manifold.union(subs2))));
  // ---- découpe
  const jFeats = cuts.map(c => {
    const L = at(c.t); const mat = localMat(L.o, L.a, L.D);
    const jf = jointFeature(M, P.joint, prof, D, {});
    const T = x => x ? g(x.transform(mat)) : null;
    const r = { male: T(g(jf.male)), female: T(g(jf.female)), both: T(g(jf.both)) };
    for (const pp of jf.parts) addPart(pp.name, pp.name === 'Goujon' ? 'pin' : 'key', pp.man, { mat, place: pp.local });
    return r;
  });
  const both = jFeats.map(j => j.both).filter(Boolean);
  if (both.length) frame = g(frame.subtract(g(M.Manifold.union(both))));
  const pieces = [];
  const dIn = -3, dOut = D.W + 3;
  if (cuts.length === 0) pieces.push({ man: frame, name: 'Cadre' });
  else {
    for (let i = 0; i < cuts.length; i++) {
      const c1 = cuts[i], c2 = cuts[(i + 1) % cuts.length];
      let t1 = c1.t, t2 = c2.t; if (cuts.length === 1) t2 = t1 + path.perim - 1e-3; else if (t2 <= t1) t2 += path.perim;
      const poly = bandPoly(path, t1 + (cuts.length === 1 ? 1e-3 : 0), t2, dIn, dOut);
      let region = g(prism(M, poly, -10, Hm + 10));
      const jm = jFeats[(i + 1) % cuts.length].male;
      if (jm) region = g(region.add(jm));
      const jfm = jFeats[i].female;
      if (jfm) region = g(region.subtract(jfm));
      pieces.push({ man: g(frame.intersect(region)), name: '' });
    }
  }
  // ---- sorties
  const bed = P.print.bed;
  const out = [];
  const toMesh = (man) => { const m = man.getMesh(); return { pos: m.vertProperties.slice(), idx: m.triVerts.slice() }; };
  const faceDown = D.kind === 'std' && (P.print.orient === 'face' || (P.print.orient === 'auto' && P.profile.style === 'plat' && !disp));
  pieces.forEach((pc, i) => {
    if (pc.man.isEmpty()) return;
    const m = toMesh(pc.man);
    // empreinte (pour le calage)
    const xy = []; for (let k = 0; k < m.pos.length; k += 9) xy.push([m.pos[k], m.pos[k + 1]]);
    const fit = fitBed(xy, bed, 3);
    const bb = pc.man.boundingBox();
    const zOK = bb.max[2] - bb.min[2] <= bed[2];
    out.push({ name: pieces.length > 1 ? `Cadre — pièce ${i + 1}/${pieces.length}` : 'Cadre', kind: 'frame', mesh: m,
      vol: pc.man.volume(), area: pc.man.surfaceArea(), fit: { ...fit, ok: fit.ok && zOK }, world: null, flip: faceDown, ntri: m.idx.length / 3 });
  });
  const cnt = {};
  for (const pp of parts) {
    cnt[pp.name] = (cnt[pp.name] || 0) + 1;
  }
  const idx = {};
  for (const pp of parts) {
    idx[pp.name] = (idx[pp.name] || 0) + 1;
    const m = toMesh(pp.man);
    // matrice d'assemblage
    let world;
    if (pp.local && pp.local.world) world = pp.local.world;
    else if (pp.local && pp.local.mat) world = mul4(pp.local.mat, pp.local.place);
    const xy = []; for (let k = 0; k < m.pos.length; k += 3) xy.push([m.pos[k], m.pos[k + 1]]);
    out.push({ name: cnt[pp.name] > 1 ? `${pp.name} ${idx[pp.name]}` : pp.name, kind: pp.kind, mesh: m, vol: pp.man.volume(), area: pp.man.surfaceArea(), fit: fitBed(xy, bed, 3), world, flip: false, ntri: m.idx.length / 3 });
    pp.man.delete();
  }
  // nettoyage
  for (const x of new Set(garbage)) { try { x.delete(); } catch (e) { } }
  return {
    faceDown, D, prof: { pts: prof.pts, core: prof.core, Hmax: prof.Hmax }, warnings,
    path: { perim: path.perim, sides: path.sides.map(s => ({ name: s.name, t0: s.t0, len: s.len })), pts: path.pts, M: path.M, cuts: cuts.map(c => { const q = pathAt(path, c.t); return { t: c.t, p: q.p, dir: q.dir }; }) },
    parts: out, ms: Date.now() - t0,
  };
}
export function mul4(a, b) { // colonne-major
  const r = new Array(16).fill(0);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + i] * b[j * 4 + k]; r[j * 4 + i] = s; }
  return r;
}
export function pathInfo(P) { // léger : pour l'interface
  const D = derive(P); const path = buildPath(P, D, 0);
  return { D, path };
}
