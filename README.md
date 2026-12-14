# Atelier de cadres 3D

Générateur paramétrique de cadres photo et tableaux imprimables en 3D, dans le navigateur.

- Formats papier, photo et toile (série A, raisin, châssis cm, Figure / Paysage / Marine…)
- Profil de moulure paramétrique, formes (arrondi, arche, ovale…), bord décoratif, motifs en relief (intégrés, SVG, photo)
- Découpe automatique ou manuelle selon le plateau, 7 assemblages (tenon caché, queue d'aronde au dos, clé papillon, goujons…)
- Trous de serrure, ponts pour cordelette, pieds chevalet, béquille clipsée, taquets (encastrés ou non), ressorts, dos coulissant
- Export 3MF (une pièce = un objet, couleurs pour l'AMS) et STL (pièces, ou cadre entier pour la CAO)
- Interface en français ou en anglais (bouton FR / EN en haut de la page)

## Utiliser

**En ligne (GitHub Pages)** : ouvrez l'adresse du site, puis dans Chrome ou Edge « Installer l'application » (Windows) ou « Ajouter à l'écran d'accueil » (Android). L'application fonctionne ensuite hors ligne.

**En local** : l'application doit être servie par un petit serveur web (un double-clic sur `index.html` ne suffit pas, le navigateur bloque le moteur 3D).
- Windows : double-cliquez sur `lancer-windows.bat` (Python requis), ou
- n'importe où : `python -m http.server 8000` dans ce dossier, puis ouvrez http://localhost:8000

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | page et styles |
| `app.js` | interface, vue 3D, fiche, export |
| `core.js` | géométrie : profils, balayage, découpe, assemblages, accessoires (sans DOM, testable sous Node) |
| `export.js` | orientation d'impression, plateaux, STL binaire, 3MF multi-objets |
| `worker.js` | calcul en arrière-plan (Web Worker) |
| `i18n.js` | traduction anglaise de l'interface, de la fiche et des exports (choix FR / EN en haut de la page) |
| `manifold.js`, `manifold.wasm` | moteur booléen [manifold-3d](https://github.com/elalish/manifold) 3.5.5 |
| `vendor.js` | three.js 0.187 + OrbitControls + fflate 0.8.2, regroupés par esbuild depuis `vendor-src.js` |
| `sw.js`, `manifest.webmanifest`, `icons/` | application installable (PWA), mode hors ligne |

Reconstruire `vendor.js` :
```
npm i three@0.187.0 fflate@0.8.2
npx esbuild vendor-src.js --bundle --format=esm --minify --outfile=vendor.js
```
(`vendor-src.js` attend `three.module.js`, `three.core.js`, `OrbitControls.js` et `fflate.js` copiés à côté.)

## In English

A browser app to design 3D-printable picture frames: paper, photo and canvas formats, a parametric moulding profile, shapes and decorative edges, relief patterns (built-in, SVG or photo), automatic or manual splitting to fit the print bed with seven joint types, hangers, stands and artwork retention, and export to 3MF (one object per part, AMS colours) or STL. Pick **EN** at the top of the page for the English interface. Run it from any static web server, for example `python -m http.server 8000` in this folder, then open http://localhost:8000.

## Licences

Code de l'application : © Adrian. Bibliothèques tierces : voir `LICENSES-tiers.txt` (three.js MIT, manifold-3d Apache-2.0, fflate MIT).
