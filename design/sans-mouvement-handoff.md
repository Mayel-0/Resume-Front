# Version sans mouvement : passation (MAEL-403)

Maquette : `design/sans-mouvement.html`. Depuis `Resume-Front/`, lancer `python3 -m http.server 8765` puis ouvrir `http://localhost:8765/design/sans-mouvement.html`. `?fond=clair` / `?fond=ardoise` force le thème. Captures dans `design/captures/sans-mouvement/` (ardoise, clair, mobile 390 px).

## L'idée

Même site, même identité, mais il se lit comme une page : on scrolle de haut en bas, rien ne bouge. Ce qui faisait l'identité de la version animée est gardé en version figée :

- **les quatre fils** deviennent une couture entre deux chapitres (`.seam`). Le fil du chapitre qui suit est plein, les trois autres sont à 30 % ;
- **la couleur par chapitre** reste : lagon pour À propos, menthe pour Parcours, mandarine pour Projets, soleil pour Contact ;
- **l'ombre colorée à trois couches** des panneaux est reprise à l'identique sur les cartes (`.lift`) ;
- **la ligne qui entoure « M'écrire »** reste, mais figée.

Les contenus sont centrés dans une colonne de lecture (46 rem), et les fiches projet dans une colonne un peu plus large (60 rem).

## Ordre de la page (mode `data-motion="off"`)

1. Header (sticky)
2. Hero : le composant actuel, dans son état final (pas d'intro, fils déjà tracés, pas de rideau)
3. Qui je suis : `briefs`
4. Parcours : `sections` (`parcours`) en intro, puis `timeline`
5. Compétences : `skill-categories` + `skill-items`
6. Projets : `projects` + `project-tags`
7. Micro-entreprise : textes + offres (voir `design/section-micro-entreprise-handoff.md`)
8. Contact : `socials` (couture avec les quatre fils pleins)
9. Footer

⚠️ Aujourd'hui `HomePage.tsx`, en mouvement réduit, affiche **la carte `World` (figée) ET** les anciennes sections classiques (`Marquee`, `ParcoursNarrative`, `Skills`, `Projects`, `Contacts`), donc en double. Dans ce mode, il faut rendre uniquement la liste ci-dessus. Le `Marquee` (bandeau qui défile) et `ParcoursNarrative` disparaissent.

## Composants (BEM)

| Bloc | Rôle | Notes |
| --- | --- | --- |
| `.header` | Logo, nav, outils | Nav : À propos, Parcours, Compétences, Projets, Contact. Fond `--bg` plein + filet bas `--border` |
| `.icon-btn` | Bouton mouvement + bouton thème | 44 × 44 px, rond, filet `--border-strong`. Icône lucide `Play` quand le mouvement est coupé (« Remettre les animations »), `Pause` sinon. `aria-label` obligatoire |
| `.seam` | Couture des quatre fils | SVG 1200 × 72, `preserveAspectRatio="none"`, `vector-effect: non-scaling-stroke`, pleine largeur. `data-tone` = couleur du chapitre suivant, `all` pour Compétences. Marges : `--chapter-gap` au-dessus, 3 rem en dessous. Tracés : voir le `<symbol id="seam">` de la maquette |
| `.chapter` | Section centrée | `__head` centré, `__kicker` (pastille 9 px couleur du chapitre + libellé), `__title` Clash 600 `clamp(2.6rem, 6vw, 4.6rem)`, `__lead` (36 rem max, `--text-2`). `--wide` pour Projets |
| `.lift` | Carte avec ombre de chapitre | Fond `--bg-2`, rayon `--radius-lg`, ombre : `0 50px 160px -40px` (tone × `--shadow-a`), `0 18px 60px -22px` (tone × `--shadow-b`), filet `0 0 0 1px` tone 18 %. Une seule déclaration, à mettre en mixin SCSS |
| `.about` + `.facts` | Qui je suis | Texte en Clash 500 centré, puis 3 faits côte à côte séparés par des filets verticaux |
| `.timeline` / `.step` | Parcours | Fil menthe vertical au centre (2 px, 50 %), pastille 13 px, cartes en quinconce gauche/droite (`margin-top: -4.5rem` entre deux étapes). Carte de gauche alignée à droite |
| `.skills__row` | Compétences | Même grammaire que la liste du hero : filets, pastille de couleur, catégorie en Clash, outils en `--text-2` séparés par « · ». Catégorie n°1 lagon, 2 menthe, 3 mandarine, 4 soleil (par ordre) |
| `.card` | Fiche projet | Reprend la fiche de l'hélice : image / corps 50-50, image à gauche puis à droite en alternance. Technos en mandarine, lien souligné mandarine 2 px |
| `.contact` | Contact | Centré. `__cta-wrap` : 4 ellipses SVG autour du bouton (soleil plein, les autres à 70 %) |

## États

- Liens de nav et liens de contact : `--text-2`, puis `--text` au survol.
- Boutons : plein `--text` sur `--bg` ; au survol, on mélange avec 12 % de fond. Bouton contour : voile 8 % au survol.
- `.card__link` : passe en mandarine au survol.
- Focus clavier partout : `outline 2px var(--lagon)`, décalage de 3 px.
- Images projet absentes : la zone `.card__media` garde son ratio, avec un voile à 4 %.
- Aucune transition, aucune animation (`transition: none` dans ce mode) et scroll natif.

## Responsive

| Largeur | Changements |
| --- | --- |
| ≥ 1025 px | Comme la maquette |
| ≤ 1024 px | Hero sur 2 colonnes, la liste « Ce site… » passe sous le hero |
| ≤ 768 px | Nav masquée (les deux boutons restent), hero empilé sans fils, faits empilés, frise : fil à gauche et cartes à droite, compétences sur une colonne, fiche projet image au-dessus (16/9) |
| 360 px | Vérifié à 390 px : rien ne déborde |

## Tokens

Ceux de `src/styles/abstracts/_variables.scss`, inchangés. Seuls ajouts, locaux à `_noMotion.scss` : `--read: min(46rem, 100% - 3rem)`, `--wide: min(60rem, 100% - 3rem)`, `--chapter-gap: clamp(6rem, 12vw, 10rem)`.

Polices : Clash Display (titres) et Supreme (texte), déjà dans `src/assets/fonts/`.

## Textes

Tout vient de l'API, rien en dur. Les nouveaux textes sont à ajouter dans `siteTexts` :

| Clé proposée | Texte |
| --- | --- |
| `chapter.about.kicker` | À propos |
| `chapter.parcours.kicker` | Parcours |
| `chapter.skills.kicker` | Compétences |
| `skills.title` | Ce que j'utilise |
| `chapter.projects.kicker` | Projets |
| `chapter.contact.kicker` | Contact |
| `motion.on` / `motion.off` (aria) | Remettre les animations / Couper les animations |

## Points ouverts (Maël)

- La section `objectifs` (table `sections`) n'apparaît nulle part. On la garde de côté, ou on la met en intro du Contact ?
- Lien LinkedIn et date de début d'alternance : toujours `[À PRÉCISER]`.

## Choix anti-générique

Pas de nouvelle palette ni de nouvelle police : on garde celles du site (ardoise neutre, quatre couleurs de chapitre, Clash + Supreme), parce que la version sans mouvement doit se reconnaître au premier coup d'œil. Pas de grille de cartes identiques : on a une frise en quinconce, une liste à filets pour les compétences (qui reprend le hero) et des fiches projet en alternance. Le décor se limite aux fils, qui sont la signature du site.

Maquette à valider par Maël. Après validation : Paul — intégration de `design/sans-mouvement`.
