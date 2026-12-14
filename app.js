import { THREE, OrbitControls, zipSync, strToU8 } from './vendor.js';
import { derive, buildProfile, buildPath, pathAt, autoCuts, miterCuts, PATTERNS, JOINTS, DECORS } from './core.js';
import { printReady, layoutPlates, toSTL, to3MF } from './export.js';
import { LANG, LOC, setLang, tr, trLines, translateTree, startTranslation } from './i18n.js';

{
// =============================================================== données
const F = (cat, name, w, h, extra = {}) => ({ cat, name, w, h, ...extra });
const FORMATS = [
  ...[['A6', 105, 148], ['A5', 148, 210], ['A4', 210, 297], ['A3', 297, 420], ['A2', 420, 594], ['A1', 594, 841]].map(([n, w, h]) => F('Papier série A', n, w, h)),
  ...[['Bloc 24×32', 240, 320], ['Bloc 32×41', 320, 410], ['Demi-raisin 32,5×50', 325, 500], ['Raisin 50×65', 500, 650], ['Bloc carré 30×30', 300, 300], ['Carnet 13×21', 130, 210]].map(([n, w, h]) => F('Papier dessin & aquarelle', n, w, h)),
  ...[[9, 13], [10, 15], [13, 18], [15, 20], [15, 21], [18, 24], [20, 25], [20, 30], [24, 30], [30, 40], [30, 45], [40, 50], [40, 60]].map(([w, h]) => F('Photo', `${w}×${h} cm`, w * 10, h * 10)),
  ...[[18, 24], [20, 20], [20, 30], [24, 30], [30, 30], [30, 40], [40, 40], [40, 50], [50, 50], [50, 60], [50, 70], [60, 80], [70, 100], [80, 100], [100, 100]].map(([w, h]) => F('Toile sur châssis (cm)', `${w}×${h} cm`, w * 10, h * 10, { canvas: true })),
  ...[[0, 18, 14], [1, 22, 16], [2, 24, 19], [3, 27, 22], [4, 33, 24], [5, 35, 27], [6, 41, 33], [8, 46, 38], [10, 55, 46], [12, 61, 50], [15, 65, 54], [20, 73, 60], [25, 81, 65], [30, 92, 73]].map(([n, h, w]) => F('Toile Figure (F)', `${n}F · ${w}×${h} cm`, w * 10, h * 10, { canvas: true })),
  ...[[1, 22, 14], [2, 24, 16], [3, 27, 19], [4, 33, 22], [5, 35, 24], [6, 41, 27], [8, 46, 33], [10, 55, 38], [12, 61, 46], [15, 65, 50], [20, 73, 54], [25, 81, 60], [30, 92, 65]].map(([n, w, h]) => F('Toile Paysage (P)', `${n}P · ${w}×${h} cm`, w * 10, h * 10, { canvas: true, land: true })),
  ...[[1, 22, 12], [2, 24, 14], [3, 27, 16], [4, 33, 19], [5, 35, 22], [6, 41, 24], [8, 46, 27], [10, 55, 33], [12, 61, 38], [15, 65, 46], [20, 73, 50], [25, 81, 54], [30, 92, 60]].map(([n, w, h]) => F('Toile Marine (M)', `${n}M · ${w}×${h} cm`, w * 10, h * 10, { canvas: true, land: true })),
  ...[['Carte postale 10,5×14,8', 105, 148], ['Carte carrée 15×15', 150, 150], ['Carré 20×20', 200, 200], ['Pochette vinyle 31,5×31,5', 315, 315], ['Pochette 45 tours 18×18', 180, 180], ['Carte d\'artiste 6,4×8,9', 64, 89], ['Puzzle 1000 p. 68×48', 680, 480]].map(([n, w, h]) => F('Cartes & objets', n, w, h)),
];
const OLD_PRINTERS = ['Bambu Lab A1 mini', 'Bambu Lab A1', 'Bambu Lab P1S / P1P / P2S', 'Bambu Lab X1 Carbon / X1E', 'Bambu Lab H2D (une buse)', 'Bambu Lab H2S', 'Prusa MINI+', 'Prusa MK4S', 'Prusa CORE One', 'Prusa XL', 'Creality Ender-3 V3', 'Creality K1C', 'Creality K1 Max', 'Creality K2 Plus', 'Elegoo Centauri Carbon', 'Elegoo Neptune 4 Pro', 'Anycubic Kobra 3', 'Anycubic Kobra S1', 'Qidi Q1 Pro', 'Sovol SV06 Plus', 'Voron 2.4 (350)', 'Personnalisée'];
const PRINTERS = [
  ['Bambu Lab A1 mini', 180, 180, 180, 11], ['Bambu Lab A1', 256, 256, 256, 12], ['Bambu Lab P1S / P1P / P2S', 256, 256, 256, 13], ['Bambu Lab X1 Carbon / X1E', 256, 256, 256, 14], ['Bambu Lab X2D + AMS (buse principale)', 256, 256, 260, 18], ['Bambu Lab X2D + AMS (deux buses)', 235, 256, 256, 16],
  ['Bambu Lab H2D (une buse)', 325, 320, 325, 15], ['Bambu Lab H2S', 340, 320, 340, 15],
  ['Prusa MINI+', 180, 180, 180, 7], ['Prusa MK4S', 250, 210, 220, 11], ['Prusa CORE One', 250, 220, 270, 12], ['Prusa XL', 360, 360, 360, 11],
  ['Creality Ender-3 V3', 220, 220, 250, 10], ['Creality K1C', 220, 220, 250, 12], ['Creality K1 Max', 300, 300, 300, 12], ['Creality K2 Plus', 350, 350, 350, 13],
  ['Elegoo Centauri Carbon', 256, 256, 256, 12], ['Elegoo Neptune 4 Pro', 225, 225, 265, 10], ['Anycubic Kobra 3', 250, 250, 260, 10], ['Anycubic Kobra S1', 250, 250, 250, 12],
  ['Qidi Q1 Pro', 245, 245, 240, 11], ['Sovol SV06 Plus', 300, 300, 340, 8], ['Voron 2.4 (350)', 350, 350, 340, 14], ['Personnalisée', 0, 0, 0, 10],
];
const MATERIALS = [
  ['PLA', 1.24, 0.15], ['PLA mat', 1.31, 0.15], ['PLA soie (silk)', 1.24, 0.2], ['PLA bois', 1.15, 0.2], ['PLA marbre', 1.24, 0.15], ['PETG', 1.27, 0.2], ['PLA-CF', 1.3, 0.2], ['ASA', 1.07, 0.2], ['ABS', 1.04, 0.2],
];
const GLAZING = [[0, 'Aucun'], [1, 'Film / plexi 1 mm'], [2, 'Verre ou plexi 2 mm'], [3, 'Plexi 3 mm']];
const BACKING = [[0, 'Aucun'], [1, 'Carton fin 1 mm'], [2, 'Carton gris 2 mm'], [3, 'MDF / Isorel 3 mm'], [5, 'Carton plume 5 mm']];
const STYLES = [['plat', 'Plat'], ['biseau', 'Biseau intérieur'], ['pente', 'Pente vers l\'extérieur'], ['arrondi', 'Demi-rond'], ['gorge', 'Gorge (concave)'], ['doucine', 'Doucine'], ['creux', 'Cuvette'], ['etage', 'Étagé'], ['jonc', 'Jonc extérieur'], ['americaine', 'Caisse américaine (toile)']];
const SHAPES = [['rect', 'Rectangle'], ['round', 'Coins arrondis'], ['octa', 'Pans coupés'], ['arch', 'Arche'], ['oval', 'Ovale'], ['circle', 'Rond']];

const DEFAULT = {
  fmt: 'Papier série A|A4', land: false,
  art: { w: 210, h: 297, depth: 18 }, mat: { on: false, border: 40 },
  stack: { glazing: 2, matT: 1.4, artT: 0.3, backT: 2 },
  overlap: 5, clr: 0.5,
  shape: { type: 'rect', r: 20, rise: 80 },
  profile: { style: 'doucine', W: 28, H: 16, hi: 0.6, ci: 1, ro: 2.5, ledge: 12, gap: 5, wall: 5, ledgeT: 5, proud: -2, lipT: 1.6 },
  decor: { type: 'none', amp: 3, period: 18 },
  pattern: { type: 'none', depth: 0.8, period: 8, map: 'rail', invert: false, marginIn: 2, marginOut: 2, blur: 1, scale: 1 },
  cutsAuto: true, cuts: [],
  joint: { type: 'tenon', clr: 0.15, len: 12, dowel: 'print' },
  hang: { keyholes: 2, cords: false },
  retain: { type: 'buttons', spacing: 140, flush: false },
  stand: { type: 'none', kickPos: 'bottom', angle: 15 },
  print: { printer: 4, printerName: 'Bambu Lab X2D + AMS (buse principale)', bed: [256, 256, 260], orient: 'auto', mat: 0, price: 22, res: 0.5 },
  colors: ['#c8a978', '#ff4f00'],
};
const clone = o => JSON.parse(JSON.stringify(o));
const LS = 'atelier-cadres.v1';
let S;
try { S = Object.assign(clone(DEFAULT), JSON.parse(localStorage.getItem(LS + '.state') || 'null') || {}); } catch (e) { S = clone(DEFAULT); }
for (const k of Object.keys(DEFAULT)) if (typeof DEFAULT[k] === 'object' && !Array.isArray(DEFAULT[k])) S[k] = Object.assign(clone(DEFAULT[k]), S[k] || {});
// migrations
if (!S.print.printerName) S.print.printerName = OLD_PRINTERS[S.print.printer] || 'Personnalisée';
S.print.printer = Math.max(0, PRINTERS.findIndex(p => p[0] === S.print.printerName));
if (S.stand.feet !== undefined) { if (S.stand.feet) S.stand.type = 'feet'; delete S.stand.feet; }
let IMG = null;      // carte de hauteur du motif {w,h,data}
let PREVIEW = null;  // image d'aperçu (texture)

const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
const set = (o, p, v) => { const ks = p.split('.'); const l = ks.pop(); ks.reduce((a, k) => a[k], o)[l] = v; };
const fmt1 = x => (Math.round(x * 10) / 10).toLocaleString(LOC);
const fmt0 = x => Math.round(x).toLocaleString(LOC);
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3500); }
function save() { try { localStorage.setItem(LS + '.state', JSON.stringify(S)); } catch (e) { } }

// =============================================================== paramètres pour le moteur
function engineParams() {
  const P = clone(S);
  if (S.land !== undefined) { /* w/h déjà orientés */ }
  P.print.bed = S.print.bed;
  P.pattern = { ...S.pattern, img: S.pattern.type === 'image' ? IMG : null };
  const { D, path } = pathInfo2(P);
  P.cuts = cutsToT(S.cuts, path);
  return P;
}
function pathInfo2(P) { const D = derive(P); return { D, path: buildPath(P, D, 0) }; }
function cutsToT(cuts, path) {
  return cuts.map(c => { const sd = path.sides[Math.min(c.si, path.sides.length - 1)]; return { t: sd.t0 + sd.len * c.f, miter: !!c.miter }; });
}
function tToCut(t, path, miter = false) {
  const P = path.perim; t = ((t % P) + P) % P;
  for (let i = 0; i < path.sides.length; i++) { const sd = path.sides[i]; let u = t - sd.t0; if (u < 0) u += P; if (u <= sd.len + 1e-6) return { si: i, f: +(u / sd.len).toFixed(5), miter }; }
  return { si: 0, f: 0, miter };
}
function jointExtra() { const t = S.joint.type; return ['tenon', 'dovetail', 'dovetailBack', 'puzzle', 'halflap'].includes(t) ? Math.min(S.joint.len, 18) + 2 : 2; }
function recomputeAutoCuts() {
  const P = clone(S); P.pattern = { ...S.pattern, img: null };
  const { D, path } = pathInfo2(P);
  S.cuts = autoCuts(P, D, path, S.print.bed, jointExtra()).map(c => tToCut(c.t, path, c.miter));
}

// =============================================================== interface : construction déclarative
const SEC = [];
const sec = (id, title, items, open = false) => SEC.push({ id, title, items, open });
const R = (k, l, min, max, step, u = 'mm', show) => ({ t: 'range', k, l, min, max, step, u, show });
const SEL = (k, l, opts, show, num = false) => ({ t: 'sel', k, l, opts, show, num });
const CHK = (k, l, show) => ({ t: 'chk', k, l, show });
const HTML = (html, show) => ({ t: 'html', html, show });
const isFloat = () => S.profile.style === 'americaine';

sec('fmt', 'Format', [
  { t: 'formats' },
  R('art.w', 'Largeur', 30, 1200, 1), R('art.h', 'Hauteur', 30, 1200, 1),
  R('art.depth', 'Épaisseur toile', 10, 50, 1, 'mm', () => isFloat() || curFmt()?.canvas),
  CHK('mat.on', 'Passe-partout', () => !isFloat()), R('mat.border', 'Marge p.-p.', 10, 120, 1, 'mm', () => S.mat.on && !isFloat()),
  SEL('stack.glazing', 'Vitrage', GLAZING, () => !isFloat(), true), SEL('stack.backT', 'Dos', BACKING, () => !isFloat(), true),
  R('stack.artT', 'Épaisseur œuvre', 0.1, 40, 0.1, 'mm', () => !isFloat()),
  R('overlap', 'Recouvrement', 2, 15, 0.5, 'mm', () => !isFloat()),
  R('clr', 'Jeu feuillure', 0, 2, 0.1, 'mm', () => !isFloat()),
  HTML('<p class="note" id="fmtNote"></p>'),
], true);
sec('prof', 'Profil de la moulure', [
  HTML('<svg id="profSvg" viewBox="0 0 100 50" preserveAspectRatio="xMidYMid meet" aria-label="Section du profil"></svg>'),
  { t: 'styles' },
  R('profile.W', 'Largeur', 10, 90, 0.5, 'mm', () => !isFloat()), R('profile.H', 'Épaisseur', 6, 60, 0.5, 'mm', () => !isFloat()),
  R('profile.hi', 'Hauteur côté vue', 0.3, 1, 0.01, '×', () => !isFloat() && S.profile.style !== 'plat'),
  R('profile.ci', 'Chanfrein intérieur', 0, 6, 0.1, 'mm', () => !isFloat()), R('profile.ro', 'Arrondi extérieur', 0, 12, 0.1),
  R('profile.ledge', 'Appui toile', 6, 25, 0.5, 'mm', isFloat), R('profile.gap', 'Ombre (jour)', 2, 15, 0.5, 'mm', isFloat),
  R('profile.wall', 'Paroi', 3, 12, 0.5, 'mm', isFloat), R('profile.ledgeT', 'Épaisseur appui', 3, 10, 0.5, 'mm', isFloat), R('profile.proud', 'Dépassement', -10, 5, 0.5, 'mm', isFloat),
]);
sec('shape', 'Forme et bord décoratif', [
  { t: 'shapes' },
  R('shape.r', 'Rayon / pan', 2, 150, 1, 'mm', () => ['round', 'octa'].includes(S.shape.type)),
  R('shape.rise', 'Flèche de l\'arche', 10, 400, 1, 'mm', () => S.shape.type === 'arch'),
  SEL('decor.type', 'Bord extérieur', Object.entries(DECORS), () => !isFloat()),
  R('decor.amp', 'Profondeur', 1, 12, 0.5, 'mm', () => S.decor.type !== 'none' && !isFloat()),
  R('decor.period', 'Pas', 6, 80, 1, 'mm', () => S.decor.type !== 'none' && S.decor.type !== 'lobes' && !isFloat()),
]);
sec('pat', 'Motif sur la face', [
  SEL('pattern.type', 'Motif', Object.entries(PATTERNS).map(([k, v]) => [k, v.label])),
  HTML('<div class="row2"><span class="lab">Fichier</span><input type="file" id="patFile" accept=".svg,image/svg+xml,image/png,image/jpeg,image/webp"></div><p class="note" id="patNote">SVG, PNG ou JPG : le noir devient relief (inversable). Une photo donne un bas-relief.</p>', () => S.pattern.type === 'image'),
  SEL('pattern.map', 'Placement', [['rail', 'Répété le long des montants'], ['plan', 'Étendu sur tout le cadre']], () => S.pattern.type === 'image'),
  R('pattern.scale', 'Échelle', 0.2, 5, 0.05, '×', () => S.pattern.type === 'image' && S.pattern.map === 'rail'),
  R('pattern.blur', 'Adoucir', 0, 6, 0.5, 'px', () => S.pattern.type === 'image'),
  R('pattern.depth', 'Relief', -1.5, 2, 0.05, 'mm', () => S.pattern.type !== 'none'),
  R('pattern.period', 'Pas du motif', 2, 40, 0.5, 'mm', () => !['none', 'image'].includes(S.pattern.type)),
  R('pattern.marginIn', 'Marge intérieure', 0, 20, 0.5, 'mm', () => S.pattern.type !== 'none'),
  R('pattern.marginOut', 'Marge extérieure', 0, 20, 0.5, 'mm', () => S.pattern.type !== 'none'),
  CHK('pattern.invert', 'Inverser (creux ↔ relief)', () => S.pattern.type !== 'none'),
  HTML('<p class="note">Un relief s\'imprime face vers le haut : la feuillure demande alors des supports « sur plateau uniquement ».</p>', () => S.pattern.type !== 'none'),
]);
sec('cut', 'Découpe et assemblage', [
  SEL('joint.type', 'Assemblage', Object.entries(JOINTS)),
  SEL('joint.dowel', 'Goujons', [['print', 'Imprimés'], ['filament', 'Filament 1,75 mm']], () => S.joint.type === 'dowels'),
  R('joint.clr', 'Jeu d\'emboîtement', 0, 0.6, 0.01, 'mm'),
  R('joint.len', 'Longueur', 6, 30, 0.5, 'mm', () => S.joint.type !== 'none'),
  { t: 'cuts' },
]);
sec('hang', 'Accroche, pied et maintien', [
  SEL('hang.keyholes', 'Trous de serrure', [[0, 'Aucun'], [1, 'Un, au centre'], [2, 'Deux']], null, true),
  CHK('hang.cords', 'Ponts pour cordelette (côtés)'),
  SEL('retain.type', 'Maintien du dos', [['buttons', 'Taquets tournants'], ['springs', 'Ressorts plats'], ['slide', 'Dos glissé par le haut'], ['none', 'Aucun (pointes, ruban)']], () => !isFloat()),
  CHK('retain.flush', 'Taquets encastrés, à fleur du dos', () => !isFloat() && S.retain.type === 'buttons'),
  R('retain.spacing', 'Espacement', 60, 300, 5, 'mm', () => !isFloat() && ['buttons', 'springs'].includes(S.retain.type)),
  HTML('<p class="note" id="retNote"></p>'),
  SEL('stand.type', 'Pour poser', [['none', 'Aucun support'], ['feet', 'Pieds chevalet (posés)'], ['kick', 'Béquille clipsée au dos']]),
  SEL('stand.kickPos', 'Position', [['bottom', 'Une, au milieu du bas'], ['sides', 'Deux, en bas à gauche et à droite']], () => S.stand.type === 'kick'),
  R('stand.angle', 'Inclinaison', 5, 30, 1, '°', () => S.stand.type !== 'none'),
  HTML('<p class="note">Les pieds ont leur longue semelle vers l\'arrière, du côté où penche le cadre ; sa longueur suit la taille du cadre. La béquille se clipse dans une mortaise au dos (deux griffes à ergots) et donne l\'inclinaison choisie.</p>', () => S.stand.type !== 'none'),
]);
sec('prt', 'Imprimante et matière', [
  { t: 'printer' },
  R('print.bed.0', 'Plateau X', 100, 600, 1, 'mm', () => PRINTERS[S.print.printer][1] === 0),
  R('print.bed.1', 'Plateau Y', 100, 600, 1, 'mm', () => PRINTERS[S.print.printer][1] === 0),
  R('print.bed.2', 'Hauteur Z', 50, 600, 1, 'mm', () => PRINTERS[S.print.printer][1] === 0),
  SEL('print.mat', 'Matière', MATERIALS.map((m, i) => [i, m[0]]), null, true),
  HTML('<div class="row2"><span class="lab">Couleurs (AMS)</span><div style="display:flex;gap:8px;align-items:center"><input type="color" id="col0" aria-label="Couleur du cadre"><span class="note">cadre</span><input type="color" id="col1" aria-label="Couleur des accessoires"><span class="note">accessoires</span></div></div>'),
  SEL('print.orient', 'Orientation', [['auto', 'Automatique'], ['face', 'Face sur le plateau'], ['back', 'Dos sur le plateau']]),
  R('print.price', 'Prix bobine', 5, 80, 1, '€/kg'),
  SEL('print.res', 'Finesse export', [[0.8, 'Rapide (0,8 mm)'], [0.5, 'Normale (0,5 mm)'], [0.35, 'Fine (0,35 mm)']], null, true),
]);

function curFmt() { const [c, n] = (S.fmt || '').split('|'); return FORMATS.find(f => f.cat === c && f.name === n); }

function renderDesign() {
  const host = $('#tab-design');
  host.innerHTML = SEC.map(s => `<details id="sec-${s.id}" ${s.open ? 'open' : ''}><summary>${s.title}<small id="sum-${s.id}"></small></summary><div class="sec">${s.items.map((it, i) => itemHTML(s.id, it, i)).join('')}</div></details>`).join('');
  host.querySelectorAll('details').forEach(d => d.addEventListener('toggle', () => { const s = SEC.find(x => 'sec-' + x.id === d.id); s.open = d.open; }));
  bindDesign();
  refreshVisibility();
  fillValues();
}
function itemHTML(sid, it, i) {
  const id = `f-${sid}-${i}`;
  if (it.t === 'range') return `<div class="row" data-show="${sid}-${i}"><label for="${id}">${it.l}</label><input type="range" id="${id}" data-k="${it.k}" min="${it.min}" max="${it.max}" step="${it.step}"><input type="number" data-k="${it.k}" data-num min="${it.min}" max="${it.max}" step="${it.step}" aria-label="${it.l} (${it.u})" title="${it.u}"></div>`;
  if (it.t === 'sel') return `<div class="row2" data-show="${sid}-${i}"><label for="${id}">${it.l}</label><select id="${id}" data-k="${it.k}" ${it.num ? 'data-numsel' : ''}>${it.opts.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>`;
  if (it.t === 'chk') return `<label class="chk" data-show="${sid}-${i}"><input type="checkbox" data-k="${it.k}">${it.l}</label>`;
  if (it.t === 'html') return `<div data-show="${sid}-${i}" style="display:contents">${it.html}</div>`;
  if (it.t === 'formats') {
    const cats = [...new Set(FORMATS.map(f => f.cat))];
    return `<div class="row2"><label for="fcat">Catégorie</label><select id="fcat">${cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}<option value="Personnalisé">Personnalisé</option></select></div>
      <div class="row2"><label for="fname">Format</label><select id="fname"></select></div>
      <div class="row2"><span class="lab">Orientation</span><div class="seg" id="orient"><button data-o="0">Portrait</button><button data-o="1">Paysage</button></div></div>`;
  }
  if (it.t === 'styles') return `<div class="row2"><label for="fstyle">Style</label><select id="fstyle">${STYLES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select></div>`;
  if (it.t === 'shapes') return `<div class="seg" id="shapes">${SHAPES.map(([v, l]) => `<button data-sh="${v}">${l}</button>`).join('')}</div>`;
  if (it.t === 'printer') return `<div class="row2"><label for="fprinter">Imprimante</label><select id="fprinter">${PRINTERS.map((p, i) => `<option value="${i}">${esc(p[0])}${p[1] ? ` · ${p[1]}×${p[2]}` : ''}</option>`).join('')}</select></div>`;
  if (it.t === 'cuts') return `<div class="seg"><button id="cAuto">Découpe auto</button><button id="cMiter">Coins en onglet</button><button id="cAdd">Ajouter</button><button id="cClear">Aucune</button></div>
    <label class="chk"><input type="checkbox" id="cAutoChk">Recalculer automatiquement</label><div id="cutList" style="display:grid;gap:10px"></div>`;
  return '';
}
function bindDesign() {
  const host = $('#tab-design');
  host.addEventListener('input', onField);
  host.addEventListener('change', onField);
  const fcat = $('#fcat'), fname = $('#fname');
  const fillNames = () => {
    const c = fcat.value;
    fname.innerHTML = c === 'Personnalisé' ? '<option value="">Dimensions libres</option>' : FORMATS.filter(f => f.cat === c).map(f => `<option value="${esc(f.name)}">${esc(f.name)}</option>`).join('');
  };
  fcat.addEventListener('change', () => { fillNames(); applyFormat(); });
  fname.addEventListener('change', applyFormat);
  const cf = curFmt(); fcat.value = cf ? cf.cat : 'Personnalisé'; fillNames(); if (cf) fname.value = cf.name;
  $('#orient').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const land = b.dataset.o === '1'; if (land !== (S.art.w > S.art.h)) { const w = S.art.w; S.art.w = S.art.h; S.art.h = w; } S.land = land; changed(true); fillValues(); });
  $('#fstyle').addEventListener('change', e => { S.profile.style = e.target.value; if (S.profile.style === 'americaine') { S.retain.type = 'none'; } changed(true); refreshVisibility(); fillValues(); });
  $('#shapes').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.shape.type = b.dataset.sh; if (['oval', 'circle', 'arch', 'round'].includes(S.shape.type) && S.retain.type === 'slide') S.retain.type = 'buttons'; changed(true); refreshVisibility(); fillValues(); });
  $('#fprinter').addEventListener('change', e => { const i = +e.target.value; S.print.printer = i; S.print.printerName = PRINTERS[i][0]; const p = PRINTERS[i]; if (p[1]) S.print.bed = [p[1], p[2], p[3]]; changed(true); refreshVisibility(); fillValues(); });
  $('#col0').addEventListener('input', e => { S.colors[0] = e.target.value; recolor(); save(); });
  $('#col1').addEventListener('input', e => { S.colors[1] = e.target.value; recolor(); save(); });
  $('#cAuto').addEventListener('click', () => { S.cutsAuto = true; changed(true); fillValues(); });
  $('#cMiter').addEventListener('click', () => {
    S.cutsAuto = false;
    const P = clone(S); P.pattern.img = null; const { D, path } = pathInfo2(P);
    S.cuts = miterCuts(path).map(c => tToCut(c.t, path, true));
    if (!S.cuts.length) toast('Pas de coins vifs sur cette forme : utilisez la découpe auto.');
    changed(false); fillValues();
  });
  $('#cAdd').addEventListener('click', () => {
    S.cutsAuto = false;
    const P = clone(S); P.pattern.img = null; const { D, path } = pathInfo2(P);
    const ts = cutsToT(S.cuts, path).map(c => c.t).sort((a, b) => a - b);
    let t;
    if (!ts.length) t = path.sides[0].t0 + path.sides[0].len / 2;
    else { let best = 0, bt = 0; for (let i = 0; i < ts.length; i++) { const a = ts[i], b = i + 1 < ts.length ? ts[i + 1] : ts[0] + path.perim; if (b - a > best) { best = b - a; bt = (a + b) / 2; } } t = bt; }
    S.cuts.push(tToCut(t, path)); changed(false); fillValues();
  });
  $('#cClear').addEventListener('click', () => { S.cutsAuto = false; S.cuts = []; changed(false); fillValues(); });
  $('#cAutoChk').addEventListener('change', e => { S.cutsAuto = e.target.checked; changed(true); });
  $('#patFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) loadPatternFile(f); });
}
function onField(e) {
  const el = e.target; const k = el.dataset.k; if (!k) return;
  let v;
  if (el.type === 'checkbox') v = el.checked;
  else if (el.type === 'range' || el.type === 'number') { v = parseFloat(el.value); if (!isFinite(v)) return; }
  else if (el.hasAttribute('data-numsel')) v = parseFloat(el.value);
  else v = el.value;
  set(S, k, v);
  // synchronise le couple curseur/nombre
  document.querySelectorAll(`[data-k="${k}"]`).forEach(o => { if (o !== el && o.type !== 'checkbox') o.value = v; });
  if (k.startsWith('art.')) { S.fmt = ''; const fc = $('#fcat'); if (fc && e.type === 'change') { fc.value = 'Personnalisé'; $('#fname').innerHTML = '<option value="">Dimensions libres</option>'; } }
  const geomCuts = /^(art|mat|stack|overlap|clr|shape|profile|print\.bed|joint\.(type|len)|decor)/.test(k);
  if (k === 'pattern.blur' || k === 'pattern.invert') { if (S.pattern.type === 'image' && lastPatFile) loadPatternFile(lastPatFile); }
  refreshVisibility();
  changed(geomCuts && S.cutsAuto, e.type === 'input' && el.type === 'range');
}
function fillValues() {
  document.querySelectorAll('#tab-design [data-k]').forEach(el => {
    const v = get(S, el.dataset.k);
    if (el.type === 'checkbox') el.checked = !!v; else if (v !== undefined) el.value = v;
  });
  const st = $('#fstyle'); if (st) st.value = S.profile.style;
  document.querySelectorAll('#shapes button').forEach(b => b.classList.toggle('on', b.dataset.sh === S.shape.type));
  document.querySelectorAll('#orient button').forEach(b => b.classList.toggle('on', (b.dataset.o === '1') === (S.art.w > S.art.h)));
  const pr = $('#fprinter'); if (pr) pr.value = S.print.printer;
  $('#col0').value = S.colors[0]; $('#col1').value = S.colors[1];
  $('#cAutoChk').checked = S.cutsAuto;
  renderCutList();
}
function refreshVisibility() {
  SEC.forEach(s => s.items.forEach((it, i) => {
    const el = document.querySelector(`[data-show="${s.id}-${i}"]`);
    if (el && it.show) el.classList.toggle('hide', !it.show());
  }));
}
function applyFormat() {
  const c = $('#fcat').value, n = $('#fname').value;
  const f = FORMATS.find(x => x.cat === c && x.name === n);
  if (!f) { S.fmt = ''; changed(true); return; }
  S.fmt = c + '|' + n;
  let w = f.w, h = f.h;
  const wantLand = S.art.w > S.art.h;
  if ((w > h) !== wantLand && w !== h) { const t = w; w = h; h = t; }
  S.art.w = w; S.art.h = h;
  if (f.canvas) {
    S.stack.artT = S.art.depth || 18; S.stack.glazing = 0; S.stack.backT = 0; S.mat.on = false;
    if (S.art.depth >= 30 && S.profile.style !== 'americaine') toast('Toile épaisse : la « caisse américaine » (onglet Profil) est souvent plus adaptée.');
  } else if (S.stack.artT > 5) { S.stack.artT = 0.3; S.stack.glazing = 2; S.stack.backT = 2; }
  changed(true); fillValues(); refreshVisibility();
}

// ------------------------------------------------------------- liste des coupes
function renderCutList() {
  const host = $('#cutList'); if (!host) return;
  const P = clone(S); P.pattern.img = null; const { D, path } = pathInfo2(P);
  const from = { bas: 'depuis la gauche', droite: 'depuis le bas', haut: 'depuis la droite', gauche: 'depuis le haut' };
  if (!S.cuts.length) { host.innerHTML = '<p class="note">Aucune coupe : le cadre est imprimé d\'une pièce.</p>'; return; }
  host.innerHTML = S.cuts.map((c, i) => {
    const sd = path.sides[Math.min(c.si, path.sides.length - 1)];
    const mm = sd.len * c.f;
    return `<div class="cut" data-i="${i}"><span class="lab">Coupe ${i + 1} · ${esc(sd.name)}${c.miter ? ' · onglet au coin' : ' · ' + (from[sd.name] || 'depuis le début')}</span>
      <input type="range" min="0" max="${sd.len.toFixed(1)}" step="0.5" value="${mm.toFixed(1)}" aria-label="Position de la coupe ${i + 1}" ${c.miter ? 'disabled' : ''}>
      <input type="number" min="0" max="${sd.len.toFixed(1)}" step="0.5" value="${mm.toFixed(1)}" aria-label="Position (mm)" ${c.miter ? 'disabled' : ''}>
      <button aria-label="Supprimer la coupe ${i + 1}" title="Supprimer">✕</button></div>`;
  }).join('');
  host.querySelectorAll('.cut').forEach(row => {
    const i = +row.dataset.i, [rg, nb] = row.querySelectorAll('input');
    const upd = (v, live) => { const sd = path.sides[Math.min(S.cuts[i].si, path.sides.length - 1)]; S.cuts[i].f = Math.max(0, Math.min(1, v / sd.len)); S.cutsAuto = false; $('#cAutoChk').checked = false; rg.value = nb.value = v; changed(false, live); };
    rg.addEventListener('input', () => upd(+rg.value, true));
    nb.addEventListener('change', () => upd(+nb.value, false));
    row.querySelector('button').addEventListener('click', () => { S.cuts.splice(i, 1); S.cutsAuto = false; changed(false); fillValues(); });
  });
}

// ------------------------------------------------------------- motif importé
let lastPatFile = null;
function loadPatternFile(file) {
  lastPatFile = file;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const N = 512, ar = img.naturalWidth / img.naturalHeight || 1;
    const w = ar >= 1 ? N : Math.round(N * ar), h = ar >= 1 ? Math.round(N / ar) : N;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    if (S.pattern.blur > 0) ctx.filter = `blur(${S.pattern.blur}px)`;
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h).data, out = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) out[i] = 1 - (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
    IMG = { w, h, data: out };
    URL.revokeObjectURL(url);
    const n = $('#patNote'); if (n) n.textContent = `« ${file.name} » chargé (${w}×${h}).`;
    changed(false);
  };
  img.onerror = () => toast('Image illisible.');
  img.src = url;
}

// =============================================================== moteur (worker)
let worker = null, wReady = false, reqId = 0, pending = null, busy = false, last = null, lastP = null;
const waiters = new Map();
function startWorker() {
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = e => {
      const m = e.data;
      if (m.hello) { wReady = true; rebuild(); return; }
      const w = waiters.get(m.id); if (w) { waiters.delete(m.id); m.ok ? w.res(m.r) : w.rej(new Error(m.error)); }
    };
    worker.onerror = e => { status('Erreur du moteur : ' + (e.message || 'chargement impossible'), false); };
  } catch (e) { status('Web Worker indisponible : ' + e.message, false); }
}
function runEngine(P, res) {
  return new Promise((res2, rej) => { const id = ++reqId; waiters.set(id, { res: res2, rej }); worker.postMessage({ id, P, res }); });
}
function status(msg, b) { const s = $('#status'); s.textContent = msg; s.classList.toggle('busy', !!b); }
let tm = 0;
function changed(recut = false, live = false) {
  if (recut && S.cutsAuto) recomputeAutoCuts();
  if (recut && S.cutsAuto) renderCutList();
  save(); drawProfile(); updateNotes();
  clearTimeout(tm); tm = setTimeout(rebuild, live ? 220 : 60);
}
function previewRes(P) {
  const D = derive(P); const per = 2 * (D.ow + D.oh);
  return P.pattern.type !== 'none' ? Math.max(0.7, Math.min(2, per / 2200)) : 1;
}
async function rebuild() {
  if (!wReady) return;
  if (busy) { pending = true; return; }
  busy = true; pending = false;
  status('Calcul…', true);
  const P = engineParams();
  try {
    const r = await runEngine(P, previewRes(P));
    last = r; lastP = P;
    showModel(r);
    updateSheet(r);
    status(`${r.parts.filter(p => p.kind === 'frame').length} pièce(s) de cadre · ${r.ms} ms`, false);
  } catch (e) { console.error(e); status('Erreur : ' + e.message.split('\n')[0], false); }
  busy = false;
  if (pending) rebuild();
}

// =============================================================== vue 3D
const view = $('#view');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { console.warn(e); }
const noGL = !renderer;
if (noGL) {
  renderer = { domElement: document.createElement('div'), setSize() { }, render() { }, setPixelRatio() { }, setClearColor() { }, getBoundingClientRect() { } };
  renderer.domElement.style.cssText = 'display:grid;place-items:center;height:100%;padding:40px;text-align:center;color:var(--mut)';
  renderer.domElement.textContent = 'La vue 3D a besoin de WebGL, indisponible dans ce navigateur. Les réglages, la fiche et les exports fonctionnent quand même.';
}
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
view.prepend(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, 1, 1, 20000);
camera.up.set(0, 1, 0);
const controls = noGL ? { update() { }, target: new THREE.Vector3() } : new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.6));
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-0.6, 0.9, 1.2); scene.add(key);
const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(0.8, -0.4, -1); scene.add(rim);
const root = new THREE.Group(); scene.add(root);
let vmode = 'asm', vside = 'front', cutMode = false, meshes = [], framed = false;
function resize() { const r = view.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
new ResizeObserver(resize).observe(view);
window.__fm = { camera, controls };
(function loop() { controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); })();

function artTexture() {
  if (PREVIEW) return PREVIEW;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#f3d9b1'); g.addColorStop(0.55, '#f6b48c'); g.addColorStop(0.56, '#5f7f8f'); g.addColorStop(1, '#2f4a58'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.fillStyle = '#ff4f00'; x.beginPath(); x.arc(330, 230, 60, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 9; i++) x.fillRect(80 + i * 40, 320 + i * 14, 140 - i * 10, 3);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let artTex = null;
function geomOf(mesh, crease = 35) {
  // normales lissées sauf aux arêtes vives (angle > crease)
  const P = mesh.pos, I = mesh.idx, nt = I.length / 3;
  const pos = new Float32Array(nt * 9), nor = new Float32Array(nt * 9), fn = new Float32Array(nt * 3);
  for (let t = 0; t < nt; t++) {
    const a = I[3 * t] * 3, b = I[3 * t + 1] * 3, c = I[3 * t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1;
    fn[3 * t] = nx / l; fn[3 * t + 1] = ny / l; fn[3 * t + 2] = nz / l;
    for (let k = 0; k < 3; k++) { const v = I[3 * t + k] * 3; pos[9 * t + 3 * k] = P[v]; pos[9 * t + 3 * k + 1] = P[v + 1]; pos[9 * t + 3 * k + 2] = P[v + 2]; }
  }
  const nv = P.length / 3, start = new Uint32Array(nv + 1);
  for (let i = 0; i < I.length; i++) start[I[i] + 1]++;
  for (let i = 0; i < nv; i++) start[i + 1] += start[i];
  const fill = start.slice(0, nv), lst = new Uint32Array(I.length);
  for (let i = 0; i < I.length; i++) lst[fill[I[i]]++] = (i / 3) | 0;
  const cs = Math.cos(crease * Math.PI / 180);
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    const v = I[3 * t + k]; let sx = 0, sy = 0, sz = 0;
    for (let j = start[v]; j < start[v + 1]; j++) { const f = lst[j]; const d = fn[3 * f] * fn[3 * t] + fn[3 * f + 1] * fn[3 * t + 1] + fn[3 * f + 2] * fn[3 * t + 2]; if (d >= cs) { sx += fn[3 * f]; sy += fn[3 * f + 1]; sz += fn[3 * f + 2]; } }
    const l = Math.hypot(sx, sy, sz) || 1; nor[9 * t + 3 * k] = sx / l; nor[9 * t + 3 * k + 1] = sy / l; nor[9 * t + 3 * k + 2] = sz / l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
function shade(hex, k) { const c = new THREE.Color(hex); const hsl = {}; c.getHSL(hsl); c.setHSL(hsl.h, hsl.s, Math.max(0.06, Math.min(0.92, hsl.l + k))); return c; }
function showModel(r) {
  root.clear(); meshes = [];
  const D = r.D;
  const fr = r.parts.filter(p => p.kind === 'frame');
  r.parts.forEach((p, i) => {
    const fi = fr.indexOf(p);
    const col = p.kind === 'frame' ? shade(S.colors[0], fr.length > 1 ? (fi % 2 ? 0.07 : -0.02) : 0) : new THREE.Color(S.colors[1]);
    const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.62, metalness: 0.05, flatShading: false });
    if (!p.fit.ok) mat.emissive = new THREE.Color(0x550000);
    const m = new THREE.Mesh(geomOf(p.mesh), mat);
    m.userData = { part: p, idx: i };
    if (p.world) { const M4 = new THREE.Matrix4().fromArray(p.world); m.applyMatrix4(M4); }
    m.userData.base = m.position.clone();
    root.add(m); meshes.push(m);
  });
  // œuvre
  if (vmode !== 'bed') {
    artTex = artTex || artTexture();
    const zA = D.kind === 'floater' ? D.T + D.depth : D.Rd - (S.stack.glazing || 0) - 0.2;
    const off = D.kind === 'floater' ? D.L : D.r - S.clr;
    const ap = r.path.pts.map((q, i) => { const M = r.path.M[i]; return new THREE.Vector2(q[0] + M[0] * off, q[1] + M[1] * off); });
    const ag = new THREE.ShapeGeometry(new THREE.Shape(ap), 1);
    { const pa = ag.attributes.position, uv = ag.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getX(i) / D.cw + 0.5, pa.getY(i) / D.ch + 0.5); }
    const pl = new THREE.Mesh(ag, new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.9 }));
    pl.position.z = zA; pl.userData.art = true; root.add(pl);
    if (S.mat.on && D.kind === 'std') {
      const sh = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => new THREE.Vector2(a * D.cw / 2, b * D.ch / 2)));
      const hw = S.art.w / 2 - 3, hh = S.art.h / 2 - 3;
      sh.holes.push(new THREE.Path([[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => new THREE.Vector2(a * hw, b * hh))));
      const mm = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 1 }));
      mm.position.z = zA + 0.1; mm.userData.art = true; root.add(mm);
    }
    // repères de coupe
    for (const c of r.path.cuts) {
      const len = D.W + 8, d = Math.hypot(c.dir[0], c.dir[1]);
      const g = new THREE.BoxGeometry(len * d, 0.6, r.prof.Hmax + 4);
      const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff4f00, transparent: true, opacity: 0.55 }));
      const ang = Math.atan2(c.dir[1], c.dir[0]);
      b.position.set(c.p[0] + c.dir[0] * D.W / 2, c.p[1] + c.dir[1] * D.W / 2, r.prof.Hmax / 2);
      b.rotation.z = ang; b.userData.marker = true; b.visible = vmode === 'asm' && cutMode; root.add(b);
    }
  }
  applyViewMode(false);
  const sz = Math.round(D.outerW) + 'x' + Math.round(D.outerH);
  if (!framed || sz !== framed) { frameCamera(); framed = sz; }
  // légende
  const bad = r.parts.filter(p => !p.fit.ok);
  $('#legend').innerHTML = (bad.length ? `<span class="chip bad">${bad.length} pièce(s) trop grande(s) pour le plateau</span>` : `<span class="chip">Tout tient sur le plateau ${S.print.bed[0]}×${S.print.bed[1]}</span>`) + r.warnings.map(w => `<span class="chip bad">${esc(w)}</span>`).join('');
}
function recolor() { if (last) showModel(last); }
function frameCamera() {
  const box = new THREE.Box3().setFromObject(root); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const r = Math.max(s.x, s.y) * 0.62 / Math.tan(camera.fov * Math.PI / 360) + s.z;
  const dir = vmode === 'bed' ? new THREE.Vector3(0, -0.35, 1) : vside === 'back' ? new THREE.Vector3(0.25, -0.15, -1) : new THREE.Vector3(-0.25, -0.2, 1);
  camera.position.copy(c).add(dir.normalize().multiplyScalar(r * 1.05));
  controls.target.copy(c); camera.near = r / 100; camera.far = r * 20; camera.updateProjectionMatrix();
}
function applyViewMode(refr = true) {
  if (!last) return;
  const D = last.D;
  if (vmode === 'bed') {
    root.rotation.x = 0; root.position.set(0, 0, 0);
    // pièces à plat, réparties en plateaux
    const bed = S.print.bed;
    const items = last.parts.map(p => printReady(p, bed));
    const n = layoutPlates(items, bed);
    root.children.filter(o => o.userData.art || o.userData.marker || o.userData.bed).forEach(o => root.remove(o));
    items.forEach((it, i) => {
      const m = meshes[i]; m.geometry.dispose();
      m.geometry = geomOf({ pos: it.pos, idx: it.idx }); m.matrix.identity(); m.position.set(it.plate * bed[0] * 1.2 + it.px, it.py, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix();
    });
    for (let k = 0; k < n; k++) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(bed[0], bed[1]), new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 1 }));
      g.position.set(k * bed[0] * 1.2 + bed[0] / 2, bed[1] / 2, -0.3); g.userData.bed = true; root.add(g);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(bed[0], bed[1])), new THREE.LineBasicMaterial({ color: 0xff4f00 }));
      e.position.copy(g.position); e.userData.bed = true; root.add(e);
    }
    frameCamera();
    status(`${n} plateau(x) de ${bed[0]}×${bed[1]} mm`, false);
    return;
  }
  meshes.forEach(m => {
    const p = m.userData.part; m.position.copy(m.userData.base);
    if (vmode === 'exp') {
      const g = m.geometry; g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3());
      if (p.world) c.applyMatrix4(new THREE.Matrix4().fromArray(p.world));
      const v = new THREE.Vector3(c.x, c.y, 0); const L = v.length() || 1;
      m.position.add(v.multiplyScalar(18 / L));
      if (p.kind !== 'frame') m.position.z -= 30;
    }
  });
  root.children.forEach(o => { if (o.userData.art) o.visible = vmode === 'asm'; if (o.userData.marker) o.visible = vmode === 'asm' && cutMode; });
  // posé : on incline l'ensemble sur son support
  const th = vmode === 'asm' && S.stand.type !== 'none' ? -(S.stand.angle || 15) * Math.PI / 180 : 0, hh = D.outerH / 2;
  root.rotation.x = th; root.position.set(0, -hh + hh * Math.cos(th), hh * Math.sin(th));
  if (refr) frameCamera();
}
$('#vmode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vmode = b.dataset.v; document.querySelectorAll('#vmode button').forEach(x => x.classList.toggle('on', x === b)); if (last) { showModel(last); frameCamera(); } });
$('#vside').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; vside = b.dataset.s; document.querySelectorAll('#vside button').forEach(x => x.classList.toggle('on', x === b)); frameCamera(); });
$('#btCutMode').addEventListener('click', e => { cutMode = !cutMode; e.target.classList.toggle('on', cutMode); root.children.forEach(o => { if (o.userData.marker) o.visible = cutMode && vmode === 'asm'; }); toast(cutMode ? 'Cliquez sur le cadre pour placer une coupe.' : 'Mode coupe désactivé.'); });
// clic → coupe
let down = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!cutMode || vmode !== 'asm' || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect();
  const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
  const hit = ray.intersectObjects(meshes.filter(m => m.userData.part.kind === 'frame'))[0];
  if (!hit) return;
  const P = clone(S); P.pattern.img = null; const { D, path } = pathInfo2(P);
  // point du chemin le plus proche
  let best = null;
  for (let i = 0; i < path.n; i++) {
    const a = path.pts[i], b = path.pts[(i + 1) % path.n];
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
    const u = Math.max(0, Math.min(1, ((hit.point.x - a[0]) * dx + (hit.point.y - a[1]) * dy) / L2));
    const q = [a[0] + dx * u, a[1] + dy * u]; const d = Math.hypot(hit.point.x - q[0], hit.point.y - q[1]);
    if (!best || d < best.d) best = { d, t: path.s[i] + Math.sqrt(L2) * u };
  }
  const c = tToCut(best.t, path);
  const sd = path.sides[c.si];
  const m = (D.W + 6) / sd.len;
  if (path.sides.length > 1 && (c.f < m || c.f > 1 - m)) { toast('Trop près d\'un coin : utilisez « Coins en onglet » pour couper dans l\'angle.'); return; }
  S.cutsAuto = false; S.cuts.push(c); changed(false); fillValues();
  toast(`Coupe ajoutée (${sd.name}, ${fmt0(sd.len * c.f)} mm).`);
});

// =============================================================== profil (SVG)
function drawProfile() {
  const svg = $('#profSvg'); if (!svg) return;
  const P = clone(S); const D = derive(P); const pr = buildProfile(P, D, 0.5);
  let W = 0, H = 0; pr.pts.forEach(p => { W = Math.max(W, p[0]); H = Math.max(H, p[1]); });
  const pad = 4, sc = Math.min((100 - 2 * pad) / W, (50 - 2 * pad) / H);
  const X = d => pad + d * sc, Y = z => 50 - pad - z * sc;
  const path = pr.pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join('') + 'Z';
  const c = pr.core;
  let stack = '';
  if (D.kind === 'std') { const z1 = D.Rd - D.stack; stack = `<rect x="${X(-3)}" y="${Y(D.Rd)}" width="${(D.r + 3 - P.clr) * sc}" height="${D.stack * sc}" fill="#ff4f00" opacity=".35"/>`; }
  svg.innerHTML = `<line x1="0" x2="100" y1="${Y(0)}" y2="${Y(0)}" stroke="currentColor" stroke-opacity=".2" stroke-width=".3"/>${stack}<path d="${path}" fill="${S.colors[0]}" fill-opacity=".85" stroke="currentColor" stroke-width=".4"/><rect x="${X(c.d1)}" y="${Y(c.z2)}" width="${c.w * sc}" height="${c.h * sc}" fill="none" stroke="#ff4f00" stroke-dasharray="1 1" stroke-width=".35"/>
  <text x="${X(W) - 1}" y="${Y(0) - 1.5}" font-size="3.2" text-anchor="end" fill="currentColor" opacity=".7">${fmt1(W)} × ${fmt1(H)} mm</text>`;
}
function updateNotes() {
  const D = derive(S);
  const n = $('#fmtNote');
  if (n) n.textContent = D.kind === 'std' ? `Vue ${fmt0(D.ow)}×${fmt0(D.oh)} · feuillure ${fmt0(D.cw + 2 * S.clr)}×${fmt0(D.ch + 2 * S.clr)} × ${fmt1(D.Rd)} mm de profondeur · extérieur ${fmt0(D.outerW)}×${fmt0(D.outerH)} mm` : `Toile ${fmt0(D.cw)}×${fmt0(D.ch)}, ombre de ${fmt1(D.g)} mm · extérieur ${fmt0(D.outerW)}×${fmt0(D.outerH)} mm`;
  const rn = $('#retNote');
  if (rn) rn.textContent = isFloat() ? 'La toile se pose par l\'avant sur l\'appui et se visse par l\'arrière (trous fraisés prévus).' :
    ({ buttons: 'Petits verrous qu\'on tourne sur le dos : la feuillure est 0,3 mm moins profonde que l\'empilement pour presser doucement sans écraser.', springs: 'Lames souples glissées dans des fentes du bord de la feuillure : pression légère et répartie, idéale pour le papier.', slide: 'Fente sur le dessus : l\'œuvre et son dos se glissent par le haut dans une rainure, rien ne touche la face.', none: 'Feuillure seule : fixez avec des pointes souples, du ruban ou des agrafes de miroir.' })[S.retain.type];
  // résumés des sections
  const sum = (id, t) => { const e = $('#sum-' + id); if (e) e.textContent = t; };
  sum('fmt', `${fmt0(S.art.w)}×${fmt0(S.art.h)}`);
  sum('prof', STYLES.find(s => s[0] === S.profile.style)?.[1] || '');
  sum('shape', SHAPES.find(s => s[0] === S.shape.type)?.[1] + (S.decor.type !== 'none' ? ' · ' + DECORS[S.decor.type] : ''));
  sum('pat', PATTERNS[S.pattern.type]?.label || '');
  sum('cut', `${S.cuts.length} coupe(s)`);
  sum('prt', PRINTERS[S.print.printer][0].replace('Bambu Lab ', ''));
  sum('hang', [S.hang.keyholes ? S.hang.keyholes + ' serrure(s)' : '', { feet: 'pieds', kick: 'béquille' }[S.stand.type] || ''].filter(Boolean).join(' · '));
}

// =============================================================== fiche
function estimate(parts) {
  const m = MATERIALS[S.print.mat]; const flow = PRINTERS[S.print.printer][4];
  let eff = 0, vol = 0;
  for (const p of parts) { const shell = Math.min(p.vol, p.area * 0.95); const e = shell + 0.15 * (p.vol - shell); p.eff = e; eff += e; vol += p.vol; }
  const g = eff * m[1] / 1000, metres = eff / (Math.PI * 0.875 ** 2) / 1000;
  const minutes = eff / flow / 60 * 1.25 + parts.length * 2;
  return { g, metres, minutes, cost: g / 1000 * S.print.price };
}
function hm(min) { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} h ${String(m).padStart(2, '0')}` : `${m} min`; }
function updateSheet(r) {
  const D = r.D, est = estimate(r.parts);
  const frames = r.parts.filter(p => p.kind === 'frame');
  $('#readout').innerHTML = `<span>Extérieur <b>${fmt0(D.outerW)} × ${fmt0(D.outerH)} mm</b></span><span>Pièces <b>${r.parts.length}</b></span><span>Filament <b>${fmt0(est.g)} g</b></span><span>Impression <b>≈ ${hm(est.minutes)}</b></span>`;
  const m = MATERIALS[S.print.mat];
  const groups = {};
  for (const p of r.parts) { const k = p.kind === 'frame' ? p.name : p.name.replace(/ \d+$/, ''); (groups[k] ||= { n: 0, p, g: 0 }); groups[k].n++; groups[k].g += p.eff * m[1] / 1000; }
  const rows = Object.entries(groups).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${v.n}</td><td class="n">${fmt0(v.p.fit.ex)}×${fmt0(v.p.fit.ey)}</td><td class="n">${fmt0(v.g)} g</td><td>${v.p.fit.ok ? '<span style="color:var(--ok)">tient</span>' : '<span style="color:var(--bad)">trop grand</span>'}</td></tr>`).join('');
  const glazing = S.stack.glazing, back = S.stack.backT;
  const cut = D.kind === 'std' ? [
    [`Œuvre${S.mat.on ? ' (dans le passe-partout)' : ''}`, `${fmt0(S.art.w)} × ${fmt0(S.art.h)} mm`],
    ...(S.mat.on ? [['Passe-partout extérieur', `${fmt0(D.cw)} × ${fmt0(D.ch)} mm`], ['Fenêtre du passe-partout', `${fmt0(S.art.w - 6)} × ${fmt0(S.art.h - 6)} mm (3 mm de recouvrement)`]] : []),
    ...(glazing ? [[GLAZING.find(g => g[0] === glazing)[1], `${fmt0(D.cw)} × ${fmt0(D.ch)} mm`]] : []),
    ...(back ? [[BACKING.find(g => g[0] === back)[1], `${fmt0(D.cw)} × ${fmt0(D.ch)} mm`]] : []),
    ['Ouverture visible', `${fmt0(D.ow)} × ${fmt0(D.oh)} mm`],
    ['Feuillure (logement)', `${fmt1(D.cw + 2 * S.clr)} × ${fmt1(D.ch + 2 * S.clr)} × ${fmt1(D.Rd)} mm`],
  ] : [['Toile', `${fmt0(D.cw)} × ${fmt0(D.ch)} × ${fmt0(D.depth)} mm`], ['Vis', '3,5 × 16 mm à tête fraisée']];
  $('#tab-sheet').innerHTML = `<div class="sec" style="padding-top:16px">
    <div class="kpis"><div><small>Filament</small><span class="big">${fmt0(est.g)}</span> g<small>${fmt1(est.metres)} m de ${esc(m[0])}</small></div><div><small>Impression</small><span class="big">${hm(est.minutes)}</span><small>estimation</small></div><div><small>Coût matière</small><span class="big">${est.cost.toLocaleString(LOC, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span> €<small>à ${S.print.price} €/kg</small></div></div>
    <p class="note">Estimations indicatives (15 % de remplissage, parois comptées pleines). Votre trancheur donnera le chiffre exact.</p>
    <h3 style="margin:8px 0 0;font-size:16px">Pièces à imprimer</h3>
    <table><thead><tr><th>Pièce</th><th class="n">Qté</th><th class="n">Emprise</th><th class="n">Poids</th><th>Plateau</th></tr></thead><tbody>${rows}</tbody></table>
    <h3 style="margin:8px 0 0;font-size:16px">À découper</h3>
    <table><tbody>${cut.map(([a, b]) => `<tr><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table>
    <h3 style="margin:8px 0 0;font-size:16px">Montage</h3>
    <ol>${guide(r).map(s => `<li>${s}</li>`).join('')}</ol>
    ${r.warnings.map(w => `<p class="warn">${esc(w)}</p>`).join('')}
  </div>`;
}
function guide(r) {
  const D = r.D, frames = r.parts.filter(p => p.kind === 'frame');
  const s = [];
  const fd = r.faceDown;
  s.push(fd ? 'Imprimez les pièces du cadre <b>face contre le plateau</b> (déjà orientées dans le 3MF) : aucune surface en surplomb, belle face lisse.' : 'Imprimez les pièces du cadre <b>dos sur le plateau</b> (déjà orientées) et activez les supports « sur le plateau uniquement » : ils ne se forment que sous la feuillure, invisibles une fois monté.');
  if (frames.length > 1) {
    const j = S.joint.type;
    const how = { tenon: 'Emboîtez les tenons dans les mortaises en poussant les pièces bout à bout.', dovetailBack: 'Présentez chaque pièce par l\'arrière : la queue d\'aronde descend dans son logement, la face reste alignée.', butterfly: 'Posez les pièces face contre la table, puis enfoncez les clés papillon dans leurs logements au dos.', dowels: S.joint.dowel === 'filament' ? 'Coupez des tronçons de filament 1,75 mm de la longueur indiquée et insérez-les dans les trous avant de rapprocher les pièces.' : 'Insérez les goujons dans une pièce, puis rapprochez la suivante.', halflap: 'Superposez les recouvrements à mi-bois.', puzzle: 'Emboîtez les tenons puzzle par l\'arrière.', dovetail: 'Faites glisser les queues d\'aronde par l\'arrière.', none: 'Aboutez les pièces.' }[j];
    s.push(`${how} Une goutte de colle cyanoacrylate ou de colle PVA renforce l'assemblage ; serrez à plat sur une surface plane pendant le séchage.`);
    s.push('Poncez légèrement les joints au grain 400 si besoin ; un trait de feutre de la couleur du filament masque le dernier liseré.');
  }
  if (D.kind === 'std') {
    s.push(`Retournez le cadre et placez dans la feuillure, dans l'ordre : ${[S.stack.glazing ? 'le vitrage' : '', S.mat.on ? 'le passe-partout' : '', 'l\'œuvre', S.stack.backT ? 'le dos' : ''].filter(Boolean).join(', ')}.`);
    if (S.retain.type === 'buttons') s.push(S.retain.flush ? 'Enfoncez les taquets dans leurs logements (ils restent à fleur du dos), puis tournez-les d\'un quart de tour vers l\'œuvre.' : 'Enfoncez les taquets tournants dans les trous du dos, puis tournez-les vers l\'œuvre pour la maintenir.');
    if (S.retain.type === 'springs') s.push('Glissez la languette de chaque ressort dans sa fente : la lame se pose sur le dos et presse doucement.');
    if (S.retain.type === 'slide') s.push('Glissez l\'empilement (vitrage, œuvre, dos) par la fente du dessus jusqu\'en butée.');
  } else s.push('Posez la toile par l\'avant sur l\'appui en laissant l\'ombre régulière, puis vissez par l\'arrière à travers les trous fraisés.');
  if (S.hang.keyholes) s.push(`Au mur : vis à tête de 8 mm maximum ; engagez la tête dans le trou rond puis laissez descendre le cadre.${S.hang.keyholes === 2 ? ` Entraxe des deux vis : ${fmt0(D.ow * 0.6)} mm.` : ''}`);
  if (S.hang.cords) s.push('Passez une cordelette ou un fil sous les ponts des côtés et nouez.');
  if (S.stand.type === 'feet') s.push('Posez le bas du cadre dans la fente des deux pieds, la longue semelle vers l\'arrière.');
  if (S.stand.type === 'kick') s.push('Imprimez la béquille à plat. Pincez légèrement les deux griffes et enfoncez-les dans la mortaise du dos jusqu\'au clic ; pour la retirer, pincez de nouveau.');
  return s;
}

// =============================================================== modèles (presets)
const PRESETS = {
  'Photo 10×15, doucine, béquille': { fmt: 'Photo|10×15 cm', art: { w: 100, h: 150 }, profile: { style: 'doucine', W: 22, H: 14 }, stand: { type: 'kick', kickPos: 'bottom', angle: 15 }, hang: { keyholes: 0 }, mat: { on: false } },
  'A4 avec passe-partout, plat': { fmt: 'Papier série A|A4', art: { w: 210, h: 297 }, mat: { on: true, border: 45 }, profile: { style: 'plat', W: 20, H: 14, ci: 1, ro: 0.5 } },
  'Toile 30×40 en caisse américaine': { fmt: 'Toile sur châssis (cm)|30×40 cm', art: { w: 300, h: 400, depth: 18 }, profile: { style: 'americaine' }, retain: { type: 'none' }, hang: { keyholes: 0, cords: false }, stack: { glazing: 0, backT: 0, artT: 18 } },
  'Aquarelle 24×32 cannelée': { fmt: 'Papier dessin & aquarelle|Bloc 24×32', art: { w: 240, h: 320 }, profile: { style: 'arrondi', W: 30, H: 16 }, pattern: { type: 'reeds', depth: 0.6, period: 3 } },
  'Miroir ovale festonné': { art: { w: 300, h: 400 }, shape: { type: 'oval' }, decor: { type: 'scallop', amp: 4, period: 30 }, profile: { style: 'gorge', W: 35, H: 16 } },
  'Arche style bistrot': { art: { w: 210, h: 297 }, shape: { type: 'arch', rise: 105 }, profile: { style: 'biseau', W: 26, H: 14 }, pattern: { type: 'rope', depth: 0.7, period: 9 } },
};
function renderPresets() {
  let mine = {};
  try { mine = JSON.parse(localStorage.getItem(LS + '.presets') || '{}'); } catch (e) { }
  $('#tab-presets').innerHTML = `<div class="sec" style="padding-top:16px">
    <h3 style="margin:0;font-size:16px">Départs rapides</h3>
    <div class="seg">${Object.keys(PRESETS).map(k => `<button data-pre="${esc(k)}">${esc(k)}</button>`).join('')}</div>
    <h3 style="margin:8px 0 0;font-size:16px">Mes modèles</h3>
    <div class="row2"><label for="pName">Nom</label><input type="text" id="pName" placeholder="ex. Cadres salon 40×50"></div>
    <button id="pSave">Enregistrer la configuration actuelle</button>
    <div class="seg" id="pMine">${Object.keys(mine).length ? Object.keys(mine).map(k => `<button data-mine="${esc(k)}">${esc(k)}</button>`).join('') : '<p class="note">Aucun modèle enregistré pour l\'instant.</p>'}</div>
    ${Object.keys(mine).length ? '<p class="note">Maj+clic sur un modèle pour le supprimer.</p>' : ''}
    <h3 style="margin:8px 0 0;font-size:16px">Partager une configuration</h3>
    <div class="seg"><button id="pCopy">Copier la configuration</button><button id="pExport">Fichier .json</button></div>
    <div class="row2"><label for="pImp">Importer</label><input type="file" id="pImp" accept=".json,application/json"></div>
    <button id="pReset">Revenir aux réglages d'origine</button>
    <p class="note">Les modèles restent dans ce navigateur. Les images de motif ne sont pas enregistrées.</p></div>`;
  const apply = (o) => { const base = clone(DEFAULT); S = deepMerge(base, o); if (!o.cuts) S.cutsAuto = true; changed(true); renderDesign(); toast('Configuration chargée.'); };
  $('#tab-presets').querySelectorAll('[data-pre]').forEach(b => b.addEventListener('click', () => apply(deepMerge(clone(S), PRESETS[b.dataset.pre]))));
  $('#tab-presets').querySelectorAll('[data-mine]').forEach(b => b.addEventListener('click', e => {
    const k = b.dataset.mine;
    if (e.shiftKey) { delete mine[k]; localStorage.setItem(LS + '.presets', JSON.stringify(mine)); renderPresets(); toast('Modèle supprimé.'); return; }
    apply(mine[k]);
  }));
  $('#pSave').addEventListener('click', () => { const n = $('#pName').value.trim() || `Modèle ${Object.keys(mine).length + 1}`; mine[n] = clone(S); try { localStorage.setItem(LS + '.presets', JSON.stringify(mine)); } catch (e) { toast('Stockage indisponible.'); } renderPresets(); toast('Modèle enregistré.'); });
  $('#pCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(JSON.stringify(S)); toast('Configuration copiée.'); } catch (e) { toast('Copie refusée par le navigateur.'); } });
  $('#pExport').addEventListener('click', () => saveFile('cadre-config.json', new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })));
  $('#pImp').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { apply(JSON.parse(await f.text())); } catch (err) { toast('Fichier invalide.'); } });
  $('#pReset').addEventListener('click', () => apply({}));
}
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]); else a[k] = b[k]; } return a; }

// =============================================================== export
let dlNS;
const dlReady = (window.claude && window.claude.use) ? window.claude.use('downloads').then(x => dlNS = x).catch(() => dlNS = null) : Promise.resolve(null);
async function saveFile(name, blob) {
  await Promise.race([dlReady, new Promise(r => setTimeout(r, 1500))]);
  if (dlNS) {
    try { await dlNS.save({ filename: name, data: blob }); toast(`« ${name} » enregistré.`); return true; }
    catch (e) {
      if (e && e.code === 'rejected_extension') return 'ext';
      if (e && e.code === 'declined') { toast('Téléchargement annulé.'); return false; }
      toast('Téléchargement impossible ici (' + (e.code || e.message) + ').'); return false;
    }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast(`« ${name} » prêt.`); return true;
}
function baseName() { const D = derive(S); return `${LANG === 'en' ? 'frame' : 'cadre'}-${Math.round(S.art.w)}x${Math.round(S.art.h)}-${S.profile.style}`.replace(/[^\w.-]+/g, '-'); }
async function buildExport(opts = {}) {
  const P = engineParams();
  if (opts.uncut) { P.cuts = []; P.stand = { type: 'none' }; P.retain = { ...P.retain }; }
  status('Calcul haute définition pour l\'export…', true);
  const r = await runEngine(P, S.print.res);
  const bed = S.print.bed;
  let items = r.parts.filter(p => !opts.uncut || p.kind === 'frame').map(p => printReady(p, bed));
  layoutPlates(items, bed);
  items.forEach(it => { it.ox = it.plate * bed[0] * 1.2 + it.px; it.oy = it.py; it.color = it.kind === 'frame' ? 0 : 1; it.name = tr(it.name); });
  status('Export prêt', false);
  return { r, items };
}
function guideText(r) {
  const tmp = document.createElement('div'); tmp.innerHTML = guide(r).map((s, i) => `${i + 1}. ${s}`).join('\n'); translateTree(tmp);
  const D = r.D;
  return trLines(`Atelier de cadres 3D — ${baseName()}\n\nExtérieur : ${fmt0(D.outerW)} × ${fmt0(D.outerH)} mm\nOuverture visible : ${fmt0(D.ow)} × ${fmt0(D.oh)} mm\nImprimante : ${PRINTERS[S.print.printer][0]} (${S.print.bed.join(' × ')} mm)\nMatière : ${MATERIALS[S.print.mat][0]}\n\nPièces :\n${r.parts.map(p => ' - ' + p.name).join('\n')}\n\nMontage :\n`) + tmp.textContent + '\n';
}
$('#bt3mf').addEventListener('click', async () => {
  try {
    const { r, items } = await buildExport();
    const data = to3MF(items, S.colors, zipSync, strToU8, { title: baseName(), colorName: tr('Couleur') });
    const name = baseName();
    const blob3 = new Blob([data], { type: 'model/3mf' });
    const r1 = await saveFile(name + '.3mf', blob3);
    if (r1 === 'ext') {
      const files = { [name + '.3mf']: data, [LANG === 'en' ? 'README-assembly.txt' : 'LISEZMOI-montage.txt']: strToU8(guideText(r)) };
      items.forEach(it => files[`stl/${it.name.replace(/[^\wÀ-ÿ -]+/g, '').replace(/\s+/g, '-')}.stl`] = toSTL([{ ...it, ox: 0, oy: 0 }], false));
      await saveFile(name + '-3mf-et-stl.zip', new Blob([zipSync(files, { level: 6 })], { type: 'application/zip' }));
    }
  } catch (e) { console.error(e); toast('Export impossible : ' + e.message); status('Erreur export', false); }
});
$('#btStl').addEventListener('click', () => { stlDlg(); });
function stlDlg() {
  const d = $('#stlDlg') || Object.assign(document.createElement('dialog'), { id: 'stlDlg' });
  d.style.cssText = 'border:1px solid var(--line);border-radius:12px;background:var(--panel);color:var(--ink);max-width:420px;padding:20px';
  d.innerHTML = `<h3 style="margin:0 0 6px;font-size:18px">Export STL</h3><p class="note">Le STL ne garde ni couleurs ni noms : pour la CAO, prenez le cadre entier non découpé.</p>
  <div style="display:grid;gap:8px;margin-top:12px"><button data-x="all">Toutes les pièces, disposées (un fichier)</button><button data-x="each">Une pièce par fichier (.zip)</button><button data-x="uncut">Cadre entier non découpé (CAO)</button><button data-x="close">Fermer</button></div>`;
  document.body.append(d); d.showModal();
  d.onclick = async e => {
    const x = e.target.dataset?.x; if (!x) return; d.close(); if (x === 'close') return;
    try {
      const name = baseName();
      if (x === 'all') { const { items } = await buildExport(); await saveFile(name + '.stl', new Blob([toSTL(items)])); }
      if (x === 'each') { const { items } = await buildExport(); const files = {}; items.forEach(it => files[it.name.replace(/[^\wÀ-ÿ -]+/g, '').replace(/\s+/g, '-') + '.stl'] = toSTL([{ ...it }], false)); await saveFile(name + '-pieces-stl.zip', new Blob([zipSync(files, { level: 6 })])); }
      if (x === 'uncut') {
        const P = engineParams(); P.cuts = []; P.stand = { type: 'none' };
        status('Calcul du cadre entier…', true);
        const r = await runEngine(P, S.print.res);
        const fr = r.parts.find(p => p.kind === 'frame');
        status('Export prêt', false);
        await saveFile(name + '-entier.stl', new Blob([toSTL([{ pos: fr.mesh.pos, idx: fr.mesh.idx }], false)]));
      }
    } catch (err) { console.error(err); toast('Export impossible : ' + err.message); }
  };
}

// =============================================================== onglets & démarrage
document.querySelector('.tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  for (const t of ['design', 'sheet', 'presets']) $('#tab-' + t).classList.toggle('hide', t !== b.dataset.tab);
  if (b.dataset.tab === 'presets') renderPresets();
});
startTranslation();
$('#lang').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.l !== LANG) setLang(b.dataset.l); });
$('#lang').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.l === LANG));
renderDesign();
if (S.cutsAuto) recomputeAutoCuts();
renderCutList(); drawProfile(); updateNotes();
startWorker();
// PWA : mode hors ligne quand l'application est servie hors de Claude (ignoré là où c'est refusé)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('claudeusercontent.com')) navigator.serviceWorker.register('./sw.js').catch(() => { });
}
