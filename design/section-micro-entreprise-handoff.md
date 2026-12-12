# Section micro-entreprise v2 : passation (MAEL-403)

Prototype : `design/section-micro-entreprise.html`. La version avec mouvement s'affiche par défaut. `?reduced=1` donne la version sans mouvement, `?fond=clair` force le thème clair, `?fin=1` montre directement la fin de la démo. Dans la page complète sans mouvement, la section est déjà en place : `design/sans-mouvement.html#services`. Captures : `design/captures/micro-entreprise/`.

Ce qui change par rapport à la v1 (retours de Maël) :
- plus de liste : une grande carte découpée en **blocs de tailles différentes**, chacun avec une étiquette, un petit titre, un texte et des détails ;
- l'éditeur porte son nom, **Go Panel**, et la démo montre une **boutique de démonstration**, plus le portfolio (le portfolio ne tourne pas sur Go Panel) ;
- les **sauvegardes** sont ajoutées à l'hébergement, avec l'historique des versions côté éditeur ;
- « Devis gratuit » disparaît : il n'y a plus qu'un bouton, « Me contacter ».

## Rôle

Placée juste avant le contact. Elle annonce la micro-entreprise (depuis 2026) et ses trois offres, puis renvoie vers le contact. Le bloc le plus grand est Go Panel, parce que c'est ce qui distingue l'offre d'un développeur classique. La démo le montre au lieu de l'expliquer.

## Structure (identique dans les deux versions)

| Bloc BEM | Contenu |
| --- | --- |
| `.services__head` | Pastille soleil + « Micro-entreprise », H2 « Votre site, je peux aussi m'en occuper » (`text-wrap: balance`), intro |
| `.services__panel` (`.lift`, ombre soleil) | Une carte, 74 rem max, grille `1.35fr / 1fr`, zones `"cms build" "cms host" "cta cta"`. Les blocs sont séparés par des filets `--border`, sans cartes imbriquées |
| `.block` + `.block--cms` / `--build` / `--host` | `__tag` : pastille + libellé dans la couleur du bloc (`--c`). `__title` : Clash 1,65 rem, 1,8 → 2,3 rem pour Go Panel. `__text` : `--text-2`, 34 rem max. `__details` : petites pastilles, fond = couleur du bloc à 12 % |
| Couleurs | Go Panel lagon, Refonte menthe, Hébergement mandarine |
| `.services__cta` | Bande du bas, sur toute la largeur : phrase en Clash 1,25 rem « Un site à refaire, à héberger ou à reprendre en main ? » + bouton plein « Me contacter » → `#contact` |
| `.editor` | Fenêtre de démo dans le bloc Go Panel : barre (« Site de démonstration », pastille lagon « Mode édition »), page boutique (bandeau promo, visuel produit, nom, description, prix), pied (« Version du jour, 14 h 32 », coche lucide `Check` + « Enregistré » en menthe) |
| `.field` / `.is-active` / `.field__chip` | Champ éditable : contour pointillé lagon 1,5 px décalé de 4 px, étiquette lagon (« Texte », « Image », « Promo »). Celle du prix se place **sous** le champ pour ne pas couvrir la description |

Les visuels produit de la démo sont dessinés en SVG (une tasse puis un bol, en aplats). Ce n'est pas une photo, et ni la boutique ni la marque ne sont inventées : la barre affiche « Site de démonstration ».

## Responsive

- **≤ 960 px** : les blocs s'empilent dans l'ordre Go Panel, Refonte, Hébergement, bouton, séparés par des filets horizontaux. En version animée, la ligne est masquée.
- **≤ 768 px** : padding des blocs 1,5 / 1,25 rem, bouton pleine largeur, visuel produit 6 rem.
- Vérifié à 390 px dans les deux versions.

## Version avec mouvement

### Place dans la carte (storyboard de `accueil-motion.md`)

Nouvel arrêt entre la sortie de l'hélice des projets et la vue d'ensemble :

| t | Séquence | Mouvement |
| --- | --- | --- |
| fin de l'hélice → + 1,15 | Vers Micro-entreprise | La caméra sort de l'hélice vers la droite et se pose. Le panneau est décalé de −3 % : la ligne arrive par la droite. `power2.inOut`, recul `sine` |
| + 1,1 | Micro-entreprise | Lecture ; la démo Go Panel se joue |
| ensuite | Vue d'ensemble → Contact | Inchangé |

La ligne longe le bord droit du panneau, toujours **sous** le panneau, puis repart vers le contact. Le défilement total augmente de 2,25 unités. Le HUD affiche « Micro-entreprise », avec la barre en soleil.

### Apparition

| Temps | Élément | Départ → arrivée | Durée | Courbe |
| --- | --- | --- | --- | --- |
| 0 | `.services__head` | `clip-path` fermé en bas, y + 28 px → ouvert, y 0 | 0,9 s | `cubic-bezier(.22,1,.36,1)` |
| 0,16 s | `.services__panel` | idem (marge de clip de 260 px pour garder l'ombre) | 0,9 s | idem |
| 0,5 s | contenu du bloc Go Panel | opacité 0, y + 24 → 1, 0, décalage de 60 ms | 0,45 s | idem |
| 0,7 s | contenu de Refonte puis d'Hébergement | idem, décalage de 50 ms | 0,45 s | idem |
| 1 s | bande « Me contacter » | idem | 0,45 s | idem |

### Démo Go Panel (le seul moment fort de la section)

Elle part 0,2 s après la fin de l'apparition, se joue **une fois**, puis se rejoue au survol de `.editor` si elle n'est pas en cours.

| Étape | Ce qui se passe |
| --- | --- |
| 1. Texte | Le champ du nom s'encadre, l'étiquette « Texte » monte. « Tasse en grès » sort vers le haut (−8 px), « Bol en grès émaillé » entre par le bas (+8 px) |
| 2. Image | Même chose sur le visuel : tasse → bol |
| 3. Promo | Le prix passe de « 24 € » à « 19 € ~~24 €~~ −20 % ». En même temps, le bandeau passe de « Nouvelle collection » à « −20 % sur tout le site ce week-end » |
| 4. Enregistré | « ✓ Enregistré » glisse de −6 px (0,2 s `power2.out`) |

Pour chaque étape : étiquette 0,18 s `power2.out`, pause 0,35 s, sortie 0,25 s `power2.in`, entrée 0,4 s (courbe du site), 0,35 s entre deux étapes. Durée totale : environ 3,6 s. On n'anime que l'opacité et `translate`, et une seule chose bouge à la fois.

### Garde-fous

- **Sans JS** : l'état final s'affiche (`.swap > .old { visibility: hidden }`), avec le champ Promo encadré.
- **Mouvement réduit / bouton ⏸** : ni apparition ni démo, état final figé. C'est la version sans mouvement.
- **Lecteurs d'écran** : la figure porte un `aria-label` qui la présente comme une démonstration, et les contenus masqués ne sont pas lus.
- **Mobile** : même démo, sans la ligne.

## Contenus (admin, rien en dur)

| Clé `siteTexts` proposée | Texte |
| --- | --- |
| `services.kicker` | Micro-entreprise |
| `services.title` | Votre site, je peux aussi m'en occuper |
| `services.lead` | Depuis 2026, je suis aussi micro-entrepreneur à Bordeaux. Je refais votre site, je l'héberge, et **vous le modifiez vous-même** avec l'éditeur que j'ai codé. |
| `services.cta.text` | Un site à refaire, à héberger ou à reprendre en main ? |
| `services.cta.button` | Me contacter |

Les offres vont dans une table éditable (`services` : `tag`, `title`, `text`, `details` en liste, `order`). La couleur et la taille suivent l'ordre : 1 = grand bloc lagon avec la démo, 2 = menthe, 3 = mandarine.

| Ordre | Étiquette | Titre | Texte | Détails |
| --- | --- | --- | --- | --- |
| 1 | Go Panel | Modifiez votre site sans m'appeler | Vous cliquez sur un texte, une image ou un prix, et vous le changez directement sur la page, un peu comme sur Shopify. Chaque modification est enregistrée comme une version : on peut toujours revenir en arrière. | (aucun, la démo suffit) |
| 2 | Refonte | Un site refait à neuf | Je reprends vos textes et vos photos et je refais le site en React. Il est d'abord pensé pour le téléphone, il charge vite et il est facile à trouver sur Google. | React · Mobile d'abord · Référencement |
| 3 | Hébergement | En ligne, et entretenu | Je mets le site sur mon serveur et je m'en occupe ensuite. Vous n'avez rien à gérer de technique. | Nom de domaine · HTTPS · Mises à jour · Sauvegardes |

Les contenus de la démo (textes, prix, visuels SVG) sont décoratifs : ils restent dans le composant.

## Points ouverts

- **Nom « Go Panel »** : provisoire, d'après Maël. Il n'apparaît qu'à un endroit (l'étiquette du bloc), donc on le change dans l'admin le jour où le nom est fixé.
- **Démo en ligne** : le jour où Go Panel a une démo publique, on ajoute un lien « Essayer la démo » sous la fenêtre de l'éditeur.

## Choix anti-générique

Pas de trois cartes identiques avec une icône : une seule carte, avec des blocs dont la taille suit l'importance (Go Panel d'abord), séparés par des filets comme dans le reste du site. L'élément visuel est la démo du produit vendu. Palette, polices et ombres sont celles du site.

Maquette à valider par Maël. Après validation : Paul — intégration de `design/section-micro-entreprise` (skill web-animation pour la version avec mouvement).
