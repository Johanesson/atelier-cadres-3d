// Traduction de l'interface (français -> anglais), appliquée au DOM.
// Le code produit les textes en français ; en mode anglais, chaque texte affiché passe par tr().
const KEY = 'atelier-cadres.lang';
let lang = 'fr';
try { lang = localStorage.getItem(KEY) || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en'); } catch (e) { }
export const LANG = lang;
export const LOC = lang === 'en' ? 'en-GB' : 'fr-BE';
export function setLang(l) { try { localStorage.setItem(KEY, l); } catch (e) { } location.reload(); }

const EN = {
  // en-tête, onglets, vue
  'Atelier de cadres': 'Frame workshop', 'Atelier de cadres 3D': '3D frame workshop', 'Chargement du moteur géométrique…': 'Loading the geometry engine…',
  'Exporter 3MF': 'Export 3MF', 'Concevoir': 'Design', 'Fiche': 'Summary', 'Modèles': 'Presets', 'Assemblé': 'Assembled', 'Éclaté': 'Exploded', 'Plateaux': 'Build plates',
  'Face': 'Front', 'Dos': 'Back', 'Couper au clic': 'Click to cut', 'Démarrage…': 'Starting…', 'Calcul…': 'Computing…', 'Extérieur': 'Outside', 'Pièces': 'Parts', 'Impression': 'Print time',
  'La vue 3D a besoin de WebGL, indisponible dans ce navigateur. Les réglages, la fiche et les exports fonctionnent quand même.': 'The 3D view needs WebGL, which this browser does not offer. Settings, summary and exports still work.',
  // sections
  'Format': 'Format', 'Profil de la moulure': 'Moulding profile', 'Forme et bord décoratif': 'Shape and decorative edge', 'Motif sur la face': 'Face pattern',
  'Découpe et assemblage': 'Splitting and joints', 'Accroche, pied et maintien': 'Hanging, stand and retention', 'Imprimante et matière': 'Printer and material',
  // format
  'Catégorie': 'Category', 'Orientation': 'Orientation', 'Portrait': 'Portrait', 'Paysage': 'Landscape', 'Largeur': 'Width', 'Hauteur': 'Height', 'Épaisseur toile': 'Canvas depth',
  'Passe-partout': 'Mat (passe-partout)', 'Marge p.-p.': 'Mat border', 'Vitrage': 'Glazing', 'Épaisseur œuvre': 'Artwork thickness', 'Recouvrement': 'Overlap', 'Jeu feuillure': 'Rebate clearance',
  'Personnalisé': 'Custom', 'Dimensions libres': 'Free size', 'Couleur': 'Colour',
  'Papier série A': 'A-series paper', 'Papier dessin & aquarelle': 'Drawing & watercolour paper', 'Photo': 'Photo', 'Toile sur châssis (cm)': 'Stretched canvas (cm)',
  'Toile Figure (F)': 'French canvas Figure (F)', 'Toile Paysage (P)': 'French canvas Paysage (P)', 'Toile Marine (M)': 'French canvas Marine (M)', 'Cartes & objets': 'Cards & objects',
  'Bloc 24×32': 'Pad 24×32', 'Bloc 32×41': 'Pad 32×41', 'Demi-raisin 32,5×50': 'Half raisin 32.5×50', 'Raisin 50×65': 'Raisin 50×65', 'Bloc carré 30×30': 'Square pad 30×30', 'Carnet 13×21': 'Sketchbook 13×21',
  'Carte postale 10,5×14,8': 'Postcard 10.5×14.8', 'Carte carrée 15×15': 'Square card 15×15', 'Carré 20×20': 'Square 20×20', 'Pochette vinyle 31,5×31,5': 'LP sleeve 31.5×31.5',
  'Pochette 45 tours 18×18': '7" single sleeve 18×18', "Carte d'artiste 6,4×8,9": 'Artist trading card 6.4×8.9', 'Puzzle 1000 p. 68×48': '1000-piece puzzle 68×48',
  'Aucun': 'None', 'Film / plexi 1 mm': 'Film / acrylic 1 mm', 'Verre ou plexi 2 mm': 'Glass or acrylic 2 mm', 'Plexi 3 mm': 'Acrylic 3 mm',
  'Carton fin 1 mm': 'Thin card 1 mm', 'Carton gris 2 mm': 'Grey board 2 mm', 'MDF / Isorel 3 mm': 'MDF / hardboard 3 mm', 'Carton plume 5 mm': 'Foam board 5 mm',
  // profil
  'Style': 'Style', 'Épaisseur': 'Depth', 'Hauteur côté vue': 'Height at sight edge', 'Chanfrein intérieur': 'Inner chamfer', 'Arrondi extérieur': 'Outer round-over',
  'Appui toile': 'Canvas ledge', 'Ombre (jour)': 'Shadow gap', 'Paroi': 'Wall', 'Épaisseur appui': 'Ledge thickness', 'Dépassement': 'Proud of canvas',
  'Plat': 'Flat', 'Biseau intérieur': 'Inner bevel', "Pente vers l'extérieur": 'Outward slope', 'Demi-rond': 'Half-round', 'Gorge (concave)': 'Cove (concave)', 'Doucine': 'Ogee',
  'Cuvette': 'Scoop', 'Étagé': 'Stepped', 'Jonc extérieur': 'Outer bead', 'Caisse américaine (toile)': 'Floater frame (canvas)',
  // forme
  'Rectangle': 'Rectangle', 'Coins arrondis': 'Rounded corners', 'Pans coupés': 'Cut corners', 'Arche': 'Arch', 'Ovale': 'Oval', 'Rond': 'Round',
  'Rayon / pan': 'Radius / cut', "Flèche de l'arche": 'Arch rise', 'Bord extérieur': 'Outer edge', 'Profondeur': 'Depth', 'Pas': 'Pitch',
  'Festons': 'Scallops', 'Ondulé': 'Wavy', 'Perlé': 'Beaded', 'Créneaux': 'Crenellated', 'Dents de scie': 'Sawtooth', 'Lobes aux coins': 'Corner lobes',
  // motif
  'Motif': 'Pattern', 'Fichier': 'File', 'Placement': 'Mapping', 'Répété le long des montants': 'Repeated along the rails', 'Étendu sur tout le cadre': 'Stretched over the whole frame',
  'Échelle': 'Scale', 'Adoucir': 'Soften', 'Relief': 'Relief', 'Pas du motif': 'Pattern pitch', 'Marge intérieure': 'Inner margin', 'Marge extérieure': 'Outer margin', 'Inverser (creux ↔ relief)': 'Invert (recess ↔ relief)',
  'SVG, PNG ou JPG : le noir devient relief (inversable). Une photo donne un bas-relief.': 'SVG, PNG or JPG: black becomes relief (can be inverted). A photo gives a bas-relief.',
  "Un relief s'imprime face vers le haut : la feuillure demande alors des supports « sur plateau uniquement ».": 'A relief prints face up: the rebate then needs “support on build plate only”.',
  'Cannelures (le long)': 'Reeding (lengthwise)', 'Stries transversales': 'Cross fluting', 'Chevrons': 'Chevrons', 'Pointes de diamant': 'Diamond points', "Nid d'abeille": 'Honeycomb',
  'Pois': 'Dots', 'Vagues': 'Waves', 'Corde torsadée': 'Twisted rope', 'Perles': 'Beads', 'Martelé': 'Hammered', 'Veinage bois': 'Wood grain', 'Vannerie': 'Basket weave', 'Image / SVG importé': 'Imported image / SVG',
  // découpe
  'Assemblage': 'Joint', 'Goujons': 'Dowels', 'Imprimés': 'Printed', 'Filament 1,75 mm': '1.75 mm filament', "Jeu d'emboîtement": 'Joint clearance', 'Longueur': 'Length',
  'Découpe auto': 'Auto split', 'Coins en onglet': 'Mitred corners', 'Ajouter': 'Add', 'Aucune': 'None', 'Recalculer automatiquement': 'Recompute automatically',
  "Aucune coupe : le cadre est imprimé d'une pièce.": 'No cuts: the frame prints in one piece.', 'Supprimer': 'Delete', 'Position (mm)': 'Position (mm)',
  'Tenon caché (auto-aligné, invisible)': 'Hidden tenon (self-aligning, invisible)', "Queue d'aronde au dos (joint droit en façade)": 'Dovetail at the back (straight seam on the front)',
  'Clé papillon au dos (pièce séparée)': 'Butterfly key at the back (separate part)', 'Goujons (pièces séparées ou filament 1,75)': 'Dowels (separate parts or 1.75 filament)',
  'Mi-bois (recouvrement à coller)': 'Half lap (glued overlap)', 'Puzzle traversant': 'Through puzzle', "Queue d'aronde traversante": 'Through dovetail', 'Bout à bout (colle seule)': 'Butt joint (glue only)',
  'onglet au coin': 'mitred at the corner', 'depuis la gauche': 'from the left', 'depuis la droite': 'from the right', 'depuis le bas': 'from the bottom', 'depuis le haut': 'from the top', 'depuis le début': 'from the start',
  'bas': 'bottom', 'haut': 'top', 'droite': 'right', 'gauche': 'left', 'arc': 'arc', 'pourtour': 'perimeter', 'pan haut droit': 'top-right cut', 'pan haut gauche': 'top-left cut', 'pan bas droit': 'bottom-right cut', 'pan bas gauche': 'bottom-left cut',
  // accroche
  'Trous de serrure': 'Keyholes', 'Un, au centre': 'One, centred', 'Deux': 'Two', 'Ponts pour cordelette (côtés)': 'Cord bridges (sides)', 'Maintien du dos': 'Back retention',
  'Taquets tournants': 'Turn buttons', 'Ressorts plats': 'Flat springs', 'Dos glissé par le haut': 'Slide-in back from the top', 'Aucun (pointes, ruban)': 'None (points, tape)',
  'Taquets encastrés, à fleur du dos': 'Recessed turn buttons, flush with the back', 'Espacement': 'Spacing', 'Pour poser': 'Free-standing', 'Aucun support': 'No stand',
  'Pieds chevalet (posés)': 'Easel feet (loose)', 'Béquille clipsée au dos': 'Clip-on kickstand at the back', 'Position': 'Position', 'Une, au milieu du bas': 'One, bottom centre',
  'Deux, en bas à gauche et à droite': 'Two, bottom left and right', 'Inclinaison': 'Tilt',
  "Les pieds ont leur longue semelle vers l'arrière, du côté où penche le cadre ; sa longueur suit la taille du cadre. La béquille se clipse dans une mortaise au dos (deux griffes à ergots) et donne l'inclinaison choisie.": 'The feet have their long base towards the back, the side the frame leans to; its length follows the frame size. The kickstand clips into a mortise at the back (two barbed prongs) and gives the chosen tilt.',
  "La toile se pose par l'avant sur l'appui et se visse par l'arrière (trous fraisés prévus).": 'The canvas sits on the ledge from the front and is screwed from the back (countersunk holes provided).',
  "Petits verrous qu'on tourne sur le dos : la feuillure est 0,3 mm moins profonde que l'empilement pour presser doucement sans écraser.": 'Small latches you turn on the back: the rebate is 0.3 mm shallower than the stack so it presses gently without crushing.',
  'Lames souples glissées dans des fentes du bord de la feuillure : pression légère et répartie, idéale pour le papier.': 'Flexible blades slid into slots in the rebate wall: light, even pressure, ideal for paper.',
  "Fente sur le dessus : l'œuvre et son dos se glissent par le haut dans une rainure, rien ne touche la face.": 'Slot on top: the artwork and its backing slide down into a groove; nothing touches the front.',
  'Feuillure seule : fixez avec des pointes souples, du ruban ou des agrafes de miroir.': 'Rebate only: secure with flexible points, tape or mirror clips.',
  // imprimante
  'Imprimante': 'Printer', 'Plateau X': 'Bed X', 'Plateau Y': 'Bed Y', 'Hauteur Z': 'Height Z', 'Matière': 'Material', 'Couleurs (AMS)': 'Colours (AMS)', 'cadre': 'frame', 'accessoires': 'accessories',
  'Couleur du cadre': 'Frame colour', 'Couleur des accessoires': 'Accessory colour', 'Automatique': 'Automatic', 'Face sur le plateau': 'Face on the bed', 'Dos sur le plateau': 'Back on the bed',
  'Prix bobine': 'Spool price', 'Finesse export': 'Export resolution', 'Rapide (0,8 mm)': 'Fast (0.8 mm)', 'Normale (0,5 mm)': 'Normal (0.5 mm)', 'Fine (0,35 mm)': 'Fine (0.35 mm)',
  'Bambu Lab H2D (une buse)': 'Bambu Lab H2D (single nozzle)', 'Bambu Lab X2D + AMS (buse principale)': 'Bambu Lab X2D + AMS (main nozzle)', 'Bambu Lab X2D + AMS (deux buses)': 'Bambu Lab X2D + AMS (both nozzles)',
  'H2D (une buse)': 'H2D (single nozzle)', 'X2D + AMS (buse principale)': 'X2D + AMS (main nozzle)', 'X2D + AMS (deux buses)': 'X2D + AMS (both nozzles)', 'Personnalisée': 'Custom',
  'PLA mat': 'Matte PLA', 'PLA soie (silk)': 'Silk PLA', 'PLA bois': 'Wood PLA', 'PLA marbre': 'Marble PLA',
  // fiche
  'Filament': 'Filament', 'estimation': 'estimate', 'Coût matière': 'Material cost', 'Pièces à imprimer': 'Parts to print', 'Pièce': 'Part', 'Qté': 'Qty', 'Emprise': 'Footprint', 'Poids': 'Weight',
  'Plateau': 'Bed', 'tient': 'fits', 'trop grand': 'too large', 'À découper': 'To cut', 'Montage': 'Assembly',
  'Estimations indicatives (15 % de remplissage, parois comptées pleines). Votre trancheur donnera le chiffre exact.': 'Rough estimates (15 % infill, walls counted solid). Your slicer will give the exact figure.',
  'Œuvre': 'Artwork', 'Œuvre (dans le passe-partout)': 'Artwork (inside the mat)', 'Passe-partout extérieur': 'Mat, outside', 'Fenêtre du passe-partout': 'Mat window', 'Ouverture visible': 'Visible opening',
  'Feuillure (logement)': 'Rebate (pocket)', 'Toile': 'Canvas', 'Vis': 'Screws', '3,5 × 16 mm à tête fraisée': '3.5 × 16 mm countersunk',
  // pièces
  'Cadre': 'Frame', 'Taquet tournant': 'Turn button', 'Taquet encastré': 'Recessed turn button', 'Ressort de maintien': 'Retaining spring', 'Pied': 'Foot', 'Béquille': 'Kickstand', 'Clé papillon': 'Butterfly key', 'Goujon': 'Dowel',
  // montage
  'Imprimez les pièces du cadre': 'Print the frame parts', 'face contre le plateau': 'face down on the bed', '(déjà orientées dans le 3MF) : aucune surface en surplomb, belle face lisse.': '(already oriented in the 3MF): no overhangs, a nice smooth face.',
  'dos sur le plateau': 'back down on the bed', '(déjà orientées) et activez les supports « sur le plateau uniquement » : ils ne se forment que sous la feuillure, invisibles une fois monté.': '(already oriented) and enable “support on build plate only”: supports form only under the rebate, invisible once assembled.',
  'Emboîtez les tenons dans les mortaises en poussant les pièces bout à bout.': 'Push the tenons into the mortises, pressing the parts end to end.',
  "Présentez chaque pièce par l'arrière : la queue d'aronde descend dans son logement, la face reste alignée.": 'Bring each part in from the back: the dovetail drops into its socket and the face stays aligned.',
  'Posez les pièces face contre la table, puis enfoncez les clés papillon dans leurs logements au dos.': 'Lay the parts face down on the table, then press the butterfly keys into their pockets at the back.',
  'Coupez des tronçons de filament 1,75 mm de la longueur indiquée et insérez-les dans les trous avant de rapprocher les pièces.': 'Cut pieces of 1.75 mm filament to length and insert them in the holes before bringing the parts together.',
  'Insérez les goujons dans une pièce, puis rapprochez la suivante.': 'Insert the dowels in one part, then bring the next one up to it.', 'Superposez les recouvrements à mi-bois.': 'Lay the half-lap overlaps on top of each other.',
  "Emboîtez les tenons puzzle par l'arrière.": 'Fit the puzzle tabs from the back.', "Faites glisser les queues d'aronde par l'arrière.": 'Slide the dovetails in from the back.', 'Aboutez les pièces.': 'Butt the parts together.',
  'Poncez légèrement les joints au grain 400 si besoin ; un trait de feutre de la couleur du filament masque le dernier liseré.': 'Lightly sand the joints with 400 grit if needed; a felt-tip line in the filament colour hides the last hairline.',
  "Enfoncez les taquets tournants dans les trous du dos, puis tournez-les vers l'œuvre pour la maintenir.": 'Press the turn buttons into the holes at the back, then turn them towards the artwork to hold it.',
  "Enfoncez les taquets dans leurs logements (ils restent à fleur du dos), puis tournez-les d'un quart de tour vers l'œuvre.": 'Press the buttons into their pockets (they stay flush with the back), then turn them a quarter turn towards the artwork.',
  'Glissez la languette de chaque ressort dans sa fente : la lame se pose sur le dos et presse doucement.': 'Slide each spring tab into its slot: the blade rests on the backing and presses gently.',
  "Glissez l'empilement (vitrage, œuvre, dos) par la fente du dessus jusqu'en butée.": 'Slide the stack (glazing, artwork, backing) in through the top slot until it stops.',
  "Posez la toile par l'avant sur l'appui en laissant l'ombre régulière, puis vissez par l'arrière à travers les trous fraisés.": 'Place the canvas on the ledge from the front with an even shadow gap, then screw from the back through the countersunk holes.',
  'Passez une cordelette ou un fil sous les ponts des côtés et nouez.': 'Thread a cord or wire under the side bridges and tie it.',
  "Posez le bas du cadre dans la fente des deux pieds, la longue semelle vers l'arrière.": 'Set the bottom of the frame in the slot of both feet, long base towards the back.',
  "Imprimez la béquille à plat. Pincez légèrement les deux griffes et enfoncez-les dans la mortaise du dos jusqu'au clic ; pour la retirer, pincez de nouveau.": 'Print the kickstand flat. Squeeze the two prongs slightly and push them into the mortise at the back until they click; squeeze again to remove it.',
  // modèles
  'Départs rapides': 'Quick starts', 'Mes modèles': 'My presets', 'Nom': 'Name', 'ex. Cadres salon 40×50': 'e.g. Living room frames 40×50', 'Enregistrer la configuration actuelle': 'Save the current configuration',
  "Aucun modèle enregistré pour l'instant.": 'No saved presets yet.', 'Maj+clic sur un modèle pour le supprimer.': 'Shift+click a preset to delete it.', 'Partager une configuration': 'Share a configuration',
  'Copier la configuration': 'Copy configuration', 'Fichier .json': '.json file', 'Importer': 'Import', "Revenir aux réglages d'origine": 'Reset to defaults',
  'Les modèles restent dans ce navigateur. Les images de motif ne sont pas enregistrées.': 'Presets stay in this browser. Pattern images are not saved.',
  'Photo 10×15, doucine, béquille': 'Photo 10×15, ogee, kickstand', 'A4 avec passe-partout, plat': 'A4 with mat, flat', 'Toile 30×40 en caisse américaine': 'Canvas 30×40 floater frame',
  'Aquarelle 24×32 cannelée': 'Watercolour 24×32, reeded', 'Miroir ovale festonné': 'Scalloped oval mirror', 'Arche style bistrot': 'Bistro-style arch',
  // export
  'Export STL': 'STL export', 'Le STL ne garde ni couleurs ni noms : pour la CAO, prenez le cadre entier non découpé.': 'STL keeps neither colours nor names: for CAD, take the whole uncut frame.',
  'Toutes les pièces, disposées (un fichier)': 'All parts, laid out (one file)', 'Une pièce par fichier (.zip)': 'One part per file (.zip)', 'Cadre entier non découpé (CAO)': 'Whole uncut frame (CAD)', 'Fermer': 'Close',
  "Calcul haute définition pour l'export…": 'High-resolution computation for export…', 'Calcul du cadre entier…': 'Computing the whole frame…', 'Export prêt': 'Export ready', 'Erreur export': 'Export error',
  // messages
  'Configuration chargée.': 'Configuration loaded.', 'Configuration copiée.': 'Configuration copied.', 'Copie refusée par le navigateur.': 'Copy refused by the browser.', 'Fichier invalide.': 'Invalid file.',
  'Image illisible.': 'Unreadable image.', 'Modèle enregistré.': 'Preset saved.', 'Modèle supprimé.': 'Preset deleted.', 'Stockage indisponible.': 'Storage unavailable.', 'Téléchargement annulé.': 'Download cancelled.',
  'Pas de coins vifs sur cette forme : utilisez la découpe auto.': 'No sharp corners on this shape: use auto split.', 'Cliquez sur le cadre pour placer une coupe.': 'Click the frame to place a cut.',
  'Mode coupe désactivé.': 'Cut mode off.', 'Cliquer sur le cadre pour ajouter une coupe': 'Click the frame to add a cut', 'Section du profil': 'Profile cross-section',
  'Toile épaisse : la « caisse américaine » (onglet Profil) est souvent plus adaptée.': 'Deep canvas: the “floater frame” (Profile section) is often a better fit.',
  "Trop près d'un coin : utilisez « Coins en onglet » pour couper dans l'angle.": 'Too close to a corner: use “Mitred corners” to cut in the corner.',
  // avertissements du moteur
  'Dos coulissant : disponible uniquement pour un cadre rectangulaire.': 'Slide-in back: only available for a rectangular frame.', 'Ponts pour cordelette : section trop fine.': 'Cord bridges: section too thin.',
  'Ressorts : pas assez de matière derrière la feuillure.': 'Springs: not enough material behind the rebate.',
  "Taquets tournants : pas assez de matière derrière la feuillure (≈ 9 mm de large, 5 mm d'épaisseur).": 'Turn buttons: not enough material behind the rebate (≈ 9 mm wide, 5 mm thick).',
  "Trous de serrure : section trop fine (il faut ≈ 7 mm d'épaisseur et 14 mm de large derrière la feuillure). Utilisez les ponts pour cordelette.": 'Keyholes: section too thin (≈ 7 mm thick and 14 mm wide needed behind the rebate). Use the cord bridges.',
  'le vitrage': 'the glazing', 'le passe-partout': 'the mat', "l'œuvre": 'the artwork', 'le dos': 'the backing',
};
const N = '([\\d\\s ,.]+)'; // nombre (formats fr)
const RULES = [
  [/^(\d+) pièce\(s\) de cadre · (\d+) ms$/, m => `${m[1]} frame part(s) · ${m[2]} ms`],
  [/^(\d+) plateau\(x\) de (.+)$/, m => `${m[1]} build plate(s) of ${m[2]}`],
  [/^(\d+) pièce\(s\) trop grande\(s\) pour le plateau$/, m => `${m[1]} part(s) too large for the bed`],
  [/^Tout tient sur le plateau (.+)$/, m => `Everything fits on the ${m[1]} bed`],
  [/^Cadre — pièce (\d+)\/(\d+)$/, m => `Frame — part ${m[1]}/${m[2]}`],
  [/^(Taquet tournant|Taquet encastré|Ressort de maintien|Pied|Béquille|Clé papillon|Goujon) (\d+)$/, m => `${EN[m[1]]} ${m[2]}`],
  [/^Coupe (\d+)$/, m => `Cut ${m[1]}`],
  [/^(\d+) coupe\(s\)$/, m => `${m[1]} cut(s)`],
  [/^(\d+) serrure\(s\)$/, m => `${m[1]} keyhole(s)`], [/^pieds$/, () => 'feet'], [/^béquille$/, () => 'kickstand'],
  [/^Position de la coupe (\d+)$/, m => `Position of cut ${m[1]}`], [/^Supprimer la coupe (\d+)$/, m => `Delete cut ${m[1]}`],
  [/^Coupe ajoutée \((.+), (.+) mm\)\.$/, m => `Cut added (${tr(m[1])}, ${m[2]} mm).`],
  [/^Vue (.+) · feuillure (.+) × (.+) mm de profondeur · extérieur (.+) mm$/, m => `Sight ${m[1]} · rebate ${m[2]} × ${m[3]} mm deep · outside ${m[4]} mm`],
  [/^Toile (.+), ombre de (.+) mm · extérieur (.+) mm$/, m => `Canvas ${m[1]}, ${m[2]} mm shadow gap · outside ${m[3]} mm`],
  [/^(.+) m de (.+)$/, m => `${m[1]} m of ${tr(m[2])}`], [/^à (.+) €\/kg$/, m => `at ${m[1]} €/kg`],
  [/^(.+) \(3 mm de recouvrement\)$/, m => `${m[1]} (3 mm overlap)`],
  [/^≈ (.+)$/, m => '≈ ' + m[1]],
  [/^Modèle (\d+)$/, m => `Preset ${m[1]}`],
  [/^« (.+) » chargé \((.+)\)\.$/, m => `“${m[1]}” loaded (${m[2]}).`], [/^« (.+) » enregistré\.$/, m => `“${m[1]}” saved.`], [/^« (.+) » prêt\.$/, m => `“${m[1]}” ready.`],
  [/^Export impossible : (.+)$/, m => `Export failed: ${m[1]}`], [/^Erreur : (.+)$/, m => `Error: ${m[1]}`], [/^Erreur du moteur : (.+)$/, m => `Engine error: ${m[1]}`],
  [/^Téléchargement impossible ici \((.+)\)\.$/, m => `Download not possible here (${m[1]}).`],
  [/^(.+) Une goutte de colle cyanoacrylate ou de colle PVA renforce l'assemblage ; serrez à plat sur une surface plane pendant le séchage\.$/, m => `${tr(m[1])} A drop of cyanoacrylate or PVA glue strengthens the joint; clamp flat on a level surface while it dries.`],
  [/^Retournez le cadre et placez dans la feuillure, dans l'ordre : (.+)\.$/, m => `Turn the frame over and place in the rebate, in this order: ${m[1].split(', ').map(tr).join(', ')}.`],
  [/^Au mur : vis à tête de 8 mm maximum ; engagez la tête dans le trou rond puis laissez descendre le cadre\.(?: Entraxe des deux vis : (.+) mm\.)?$/, m => 'On the wall: screws with heads of 8 mm max; put the head into the round hole, then let the frame slide down.' + (m[1] ? ` Spacing between the two screws: ${m[1]} mm.` : '')],
  [/^Profil épaissi à (.+) mm pour loger l'épaisseur \((.+) mm\)\.$/, m => `Profile deepened to ${m[1]} mm to fit the stack (${m[2]} mm).`],
  [/^Largeur portée à (.+) mm \(feuillure \+ 6 mm de matière\)\.$/, m => `Width increased to ${m[1]} mm (rebate + 6 mm of material).`],
  [/^Béquille : il faut ≈ (.+) mm d'épaisseur pleine derrière la feuillure\. Épaississez le profil ou choisissez les pieds\.$/, m => `Kickstand: ≈ ${m[1]} mm of solid depth is needed behind the rebate. Deepen the profile or choose the feet.`],
  [/^Géométrie du cadre invalide \((.+)\)\.$/, m => `Invalid frame geometry (${m[1]}).`],
  [/^(\d+)F · (.+)$/, m => m[0]], [/^(\d+)[PM] · (.+)$/, m => m[0]],
  [/^Extérieur : (.+)$/, m => `Outside: ${m[1]}`], [/^Ouverture visible : (.+)$/, m => `Visible opening: ${m[1]}`], [/^Imprimante : (.+) \(([^()]+ mm)\)$/, m => `Printer: ${tr(m[1])} (${m[2]})`],
  [/^Matière : (.+)$/, m => `Material: ${tr(m[1])}`], [/^Pièces :$/, () => 'Parts:'], [/^Montage :$/, () => 'Assembly:'], [/^ - (.+)$/, m => ' - ' + tr(m[1])], [/^(\d+)\. (.+)$/, m => `${m[1]}. ${tr(m[2])}`],
  [/^Atelier de cadres 3D — (.+)$/, m => `3D frame workshop — ${m[1]}`],
  // libellé suivi de son unité, ex. « Épaisseur (mm) »
  [/^(.+) \(([^()]*)\)$/, m => { const t = EN[m[1]]; return t === undefined ? m[0] : `${t} (${m[2]})`; }],
];
export function tr(s) {
  if (lang !== 'en' || !s) return s;
  if (EN[s] !== undefined) return EN[s];
  for (const [re, f] of RULES) { const m = s.match(re); if (m) return f(m); }
  if (s.includes(' · ')) { const p = s.split(' · '); if (p.length > 1) return p.map(tr).join(' · '); }
  return s;
}
// texte multi-ligne (export)
export function trLines(s) { return lang === 'en' ? s.split('\n').map(l => l.trim() ? tr(l) : l).join('\n') : s; }
function trNode(n) {
  const s = n.data, t = s.trim(); if (!t) return;
  const r = tr(t); if (r !== t) n.data = s.replace(t, r);
}
function trEl(el) {
  for (const a of ['aria-label', 'title', 'placeholder']) { const v = el.getAttribute && el.getAttribute(a); if (v) { const r = tr(v); if (r !== v) el.setAttribute(a, r); } }
}
export function translateTree(root) {
  if (lang !== 'en') return;
  if (root.nodeType === 3) return trNode(root);
  if (root.nodeType !== 1) return;
  if (root.tagName === 'SCRIPT' || root.tagName === 'STYLE') return;
  trEl(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let n; while ((n = w.nextNode())) { if (n.nodeType === 3) { const p = n.parentNode; if (p && (p.tagName === 'SCRIPT' || p.tagName === 'STYLE')) continue; trNode(n); } else trEl(n); }
}
export function startTranslation() {
  document.documentElement.lang = lang;
  if (lang !== 'en') return;
  document.title = tr(document.title);
  translateTree(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') trNode(m.target); else m.addedNodes.forEach(translateTree); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
}
