# Page d'erreur v2 « Hors de la carte » + chargement « Le tracé » (MAEL-239)

Maquette : `design/page-erreur-carte.html`. Depuis `Resume-Front/`, `python3 -m http.server 8765` puis `http://localhost:8765/design/page-erreur-carte.html`. Paramètres : `?etat=404|api|500|offline`, `?fond=clair`, `?reduced=1`. Captures : `design/captures/v2-erreur-*.png`. Les boutons en bas à droite servent seulement à la maquette.

La v1 (`page-erreur.html`, reprise du hero) reste à côté pour comparer. Cette v2 ne reprend pas le hero : elle reprend **la carte** de `accueil-motion` (la ligne à quatre brins, la vue d'ensemble, la plongée de caméra, les panneaux à ombre colorée, le HUD).

## L'idée
Le site est une carte que la caméra parcourt. Le chargement et les erreurs se passent sur cette carte, vue de loin :
- **Chargement** : la ligne se trace d'Accueil à Contact au rythme des données, les arrêts s'allument quand elle les touche, le HUD compte de 000 à 100. Quand tout est là, la caméra plonge vers Accueil et le site prend le relais.
- **404** : la ligne est entière, mais l'adresse demandée n'est pas dessus. Un détour gris quitte la ligne et mène au panneau d'erreur, posé hors du tracé. Les cinq arrêts sont des liens : la carte sert de navigation.
- **Erreur de chargement** : la ligne s'arrête là où les données ont manqué. Ses brins s'effilochent à la coupure, et les arrêts non atteints restent en anneau vide. Le reste du trajet est en pointillé.

## Composants (BEM)
- `.site-map` : le cadre de la carte. `__trace` (SVG `aria-hidden`), `__ghost` (trajet complet en pointillé, 35 %), `__strand` (les 4 brins), `__fray` (point au bout d'un brin coupé), `__head` (tête de la ligne pendant le chargement), `__branch` (détour de la 404). Modificateur d'état `.is-plunge`.
- `.site-map__stops` : `<nav aria-label="Chapitres du site">` avec une liste de liens. `__stop` (modificateurs `--menthe`, `--mandarine`, `--soleil` ; lagon par défaut) et `.is-on` quand la ligne l'a atteint. Un texte masqué « (pas chargé) » est ajouté aux arrêts non atteints.
- `.error-card` : panneau `.lift` (ombre colorée en 3 couches, comme la maquette), `border-radius: 28px`. Contient `__title` (le `h1`), `__message`, `__actions`, `__detail`. Classe de ton `tone-*`.
- `.hud` : celui de la maquette (libellé + barre de 110 px, 60 px en mobile). Il sert de mini-chargement et d'indicateur d'état (`role="status"`, `aria-live="polite"`).

## La ligne
- Le trajet principal est une courbe lissée (Catmull-Rom) qui passe par les 5 arrêts. Positions en part du cadre, dans `STOPS` : desktop dans la bande haute, mobile en zigzag.
- Quatre brins comme dans la maquette : lagon 3 px (le principal), mandarine et menthe 2 px, soleil 1,5 px. Les secondaires ondulent autour du principal (amplitudes de 22 à 38 px, longueurs d'onde de 220 à 380 px, proportionnelles à la largeur jusqu'à 1 200 px). Ils se resserrent à la fin du trajet, comme avant le contact.
- Coupure : sur les 170 derniers px, les brins s'écartent (ils s'effilochent) et chacun finit par un point de sa couleur.
- Tracé progressif : `pathLength="1"` + `stroke-dashoffset`. Dans le site, utiliser le moteur de ligne d'`accueil-motion` (même échantillonnage, `vector-effect: non-scaling-stroke`).

## États
| Cas | Ligne atteinte | Ton du panneau | HUD | Réessayer |
|---|---|---|---|---|
| Route inconnue (404 routeur) | 100 % + détour | lagon (le chemin du retour) | « Hors carte · 404 » | non |
| `ApiRequestError` 404 | jusqu'après Parcours (60 %) | menthe | « Tracé interrompu » | oui |
| `ApiRequestError` ≥ 500 | jusqu'à À propos (32 %) | lagon | « Tracé interrompu · 500 » | oui |
| `TypeError` du fetch ou `!navigator.onLine` | rien, pointillé seul | gris (`--ink-2`) | « Hors ligne » | oui |

Règle : le ton du panneau est la couleur du dernier chapitre atteint. Dans le site, la ligne s'arrête au dernier chapitre dont les données sont arrivées (par exemple `/profile` ok et `/projects` en erreur : arrêt après Parcours). Les pourcentages du tableau sont ceux de la maquette.
Textes exacts : objet `STATES` du fichier HTML. Détails techniques : méthode, URL et statut issus de `ApiRequestError` (`status`, `endpoint`).

## Mouvement
| t | Erreur | Courbe |
|---|---|---|
| 0 → 1,5 s × part atteinte (minimum 0,5 s) | La ligne se trace, les arrêts s'allument à son passage, la barre du HUD suit | `power2.inOut` |
| fin du tracé | Points de coupure en fondu (0,4 s) | `cubic-bezier(.22,1,.36,1)` |
| + 0,6 s (404) | Détour tracé jusqu'au panneau, anneau à l'arrivée | `power3.out` |
| ensuite | Le panneau se découvre de haut en bas en montant de 28 px (0,9 s), avec la même révélation que les panneaux de la maquette (`clip-path` avec marge de 260 px pour ne pas couper l'ombre) | `cubic-bezier(.22,1,.36,1)` |

**Chargement** : la ligne entière se trace en 2,2 s (`power3.out`) ou au rythme réel des données, avec un minimum de 1,6 s. Le HUD affiche « Chargement · 064 » et la barre lagon se remplit. À 100 : pause de 0,25 s, puis la plongée (`.site-map` `scale(3.2)` centré sur Accueil, 0,9 s `power4.inOut`, fondu à mi-course). Ensuite, l'intro d'`accueil-motion` démarre.
« Réessayer » rejoue ce chargement. S'il réussit, on plonge vers le site ; sinon on réaffiche l'état d'erreur.
Pour le premier chargement du site, ce tracé remplace le rideau actuel (`TransitionProvider`).

Mouvement réduit : tout est en place sans animation, et pas de plongée (fondu simple).

## Comportement
- **900 px et plus** : la carte occupe l'écran sous le header. Le panneau est en bas à gauche (`min(500px, 40vw)`, 4,6 rem au-dessus du bas pour le HUD). Le tracé reste dans la bande haute.
- **899 px et moins** : la carte en haut (46 svh, minimum 300 px), points en zigzag, brins plus serrés. Le panneau est dessous, dans le flux, avec des boutons pleine largeur. Pas de détour en 404 (le panneau est juste sous la carte).
- Le HUD fixe peut chevaucher le bas du panneau au premier écran sur mobile, comme sur le site. À surveiller à l'intégration.

## Tokens et assets
Ceux de `design/accueil-motion.md` (ardoise et clair, `--shadow-a`, `--shadow-b`). Polices Clash Display et Supreme. Aucune image ni icône.

## Accessibilité
Un seul `h1` lié au `main`. Les arrêts sont de vrais liens (44 px de haut) dans un `nav`, avec l'état « pas chargé » en texte masqué. Ligne et détour sont `aria-hidden`. Le HUD est annoncé poliment. Focus lagon 2 px. Contrastes des tokens AA.

## Choix anti-générique
Pas de « 404 » géant ni d'illustration : l'erreur est racontée avec l'objet du site, sa carte. Les couleurs gardent leur sens (une par chapitre). Les formes viennent de la maquette (ligne à quatre brins, panneau à ombre colorée, HUD). Pas de dégradé, pas de halo décoratif.

## Points ouverts
1. Choisir entre la v1 (hero) et la v2 (carte), ou garder le chargement de l'une et l'erreur de l'autre.
2. Les textes sont des propositions à valider.
3. Un 503 (maintenance) pourrait réutiliser l'état « hors ligne » avec un autre texte.
4. Le chargement du site remplace-t-il le rideau actuel ? Je le recommande : un seul langage, la ligne.

Maquette à valider par Maël. Après validation : Paul — intégration de `design/page-erreur-carte.html` (skill web-animation).
