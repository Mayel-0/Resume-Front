# Page d'erreur « La ligne coupée » + mini-chargement (MAEL-239)

Maquette : `design/page-erreur.html` (refonte, même langage que `accueil-motion.html` et `hero-handoff.md`). Depuis `Resume-Front/`, `python3 -m http.server 8765` puis `http://localhost:8765/design/page-erreur.html`. `?fond=clair` force le clair. Les boutons en bas à droite changent d'état : ils n'existent pas dans le site.

Elle remplace `NotFound.tsx` et `apiError.tsx` par **un seul composant** `ErrorPage`.

## L'idée
Le hero montre le site en quatre couches reliées par quatre fils (interface, API, données, serveur). L'erreur reprend ce dispositif : les quatre fils partent du bord gauche derrière le gros code, et **s'arrêtent à la couche qui a lâché** (fil coupé, bout en anneau). Les couches avant sont intactes, celles après ne sont « pas sollicitées » (fil en pointillé, pastille vide). Le visiteur voit où ça a cassé, et ça rappelle que le site est fait de bout en bout.

## Composants (BEM)
- `.error-page` : même grille 12 colonnes, `min-height` et `container-type` que `.hero`.
  - `__where` (col. 1-6) : phrase d'intro.
  - `__code` : code en `font: 600 min(27.4cqw,44svh)/.78 Clash Display`, une `span` par caractère, `justify-content: space-between`, couleur `--name`, `aria-hidden`. Même recette que `.hero__last`.
  - `__intro` (col. 1-5) : `__title` (le `h1`), `__message`, `__actions`, `__detail`.
- `.fils` : `<svg>` plein cadre, `aria-hidden`. Par couche : un `path.fils__ghost` (tracé complet en pointillé à 38 %), un `path.fils__live` (tracé réel, `pathLength="1"`) et un `circle.fils__end` (anneau à l'endroit de la coupure). Chemin : même courbe que `pathFor` du hero, du bord gauche jusqu'à la pastille de la ligne, calculée en JS et recalculée au `resize` et après `document.fonts.ready`.
- `.diag` (col. 9-12) : reprend `.stack` du hero. `.diag__row` (modificateurs `--mandarine`, `--menthe`, `--soleil` ; l'interface est lagon par défaut), `__layer`, `__status`, `__bar` (visible seulement en mobile). Attribut `data-s="ok|fail|idle"` sur la ligne.
- `.mini-loader` : `__count` + `__label`.

## États
Le composant reçoit la cause et en déduit la couche en défaut.

| Cas | Code | Couche en défaut | Statuts (interface / API / données / serveur) | Réessayer |
|---|---|---|---|---|
| Route inconnue du routeur | 404 | L'interface | Page introuvable / pas sollicitées | non |
| `ApiRequestError` 404 | API | L'API | Affichée / Contenu introuvable / pas sollicitées | oui |
| `ApiRequestError` ≥ 500 | 500 | Les données | Affichée / Répond / Erreur interne / pas sollicité | oui |
| `TypeError` du `fetch` ou `!navigator.onLine` | OFF | L'API | Affichée / Injoignable / pas sollicitées | oui |

Textes exacts dans l'objet `STATES` du fichier HTML. Le bloc « Détails techniques » (`<details>`) affiche méthode, URL et statut tirés de `ApiRequestError` (`status`, `endpoint`).
Le choix de la couche est une convention d'interface (le front ne sait pas vraiment quelle couche a échoué) : ce n'est pas un diagnostic réel.

## Mini-chargement
- Le compteur `000→100` (Clash Display 600, chiffres tabulaires) remplace le bloc de texte pendant que les quatre fils se retracent depuis zéro (`stroke-dasharray` de `0 1` à `fraction 1`, 1,5 s, décalage 0,14 s par fil, `cubic-bezier(.65,0,.35,1)` comme les fils du hero).
- Durée : 1,6 s (compteur en `power4.out`), minimum 1,2 s même si l'API répond avant. C'est le temps de charger les données : l'appel se fait pendant l'animation.
- Il se joue au clic sur « Réessayer » et au premier affichage d'une page dont le chargement a échoué. Si ça réussit, on retourne au site ; sinon on réaffiche l'état.
- `role="status"` + `aria-live="polite"` ; compteur `aria-hidden`.

## Mouvement
Un seul moment, comme le hero : le code monte caractère par caractère (1 s, `cubic-bezier(.16,1,.3,1)`, décalage 0,06 s), puis texte et liste montent de 24 px vers 0,9 s. Les fils se tracent à 0,55 s ; l'anneau de coupure apparaît après 1,6 s. Pas de boucle ni de parallaxe. Mouvement réduit : tout est en place, aucune animation. Modèle : la timeline du hero.

## Comportement
- **1100 px et plus** : la maquette telle quelle.
- **900–1099 px** : texte sur 6 colonnes, liste sur 5.
- **899 px et moins** : une colonne, code en haut, puis texte, puis liste. Les fils SVG sont masqués ; chaque ligne porte sa propre barre (`__bar`, variable `--f` : 1 / 0,58 / 0). Boutons pleine largeur.
- **360 px** : le code tient sur une ligne, zones tactiles ≥ 44 px.

## Tokens et assets
Ceux de `design/accueil-motion.md` (ardoise et clair) et `--name` du hero. Polices Clash Display et Supreme déjà dans `src/assets/fonts/`. Aucune icône ni image.

## Accessibilité
Un seul `h1` lié au `main` par `aria-labelledby` ; code et fils `aria-hidden` ; la couche en défaut est aussi dite en texte dans la liste ; focus lagon 2 px ; contrastes des tokens AA.

## Choix anti-générique
Pas de carte centrée avec icône et bouton. Structure du hero (code-affiche, fils, liste de couches), Clash Display et Supreme, les quatre couleurs de la ligne avec le sens qu'elles ont dans le hero, aucun dégradé ni halo.

## Points ouverts
1. Un 503 (maintenance) pourrait être un cinquième état avec « Le serveur » en défaut : à ajouter si utile.
2. Les textes (phrase d'intro, messages) sont des propositions à valider par Maël.
3. Rendu non vérifié dans un navigateur (outil de test indisponible pendant ce ticket) : à contrôler à l'intégration, surtout la position des fils entre 900 et 1100 px.
