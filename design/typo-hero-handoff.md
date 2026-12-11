# Typo du hero : 3 pistes (MAEL-337)

Maquettes : `design/typo-comparatif.html` (les 4 côte à côte) et `design/typo-hero.html?piste=0|1|2|3` (une piste en grand, intro animée).
Depuis `Resume-Front/` : `python3 -m http.server 8765`, puis `http://localhost:8765/design/typo-comparatif.html`.
Réglages : `?section=a-propos`, `?vue=mobile`, `?fond=clair`. Captures : `design/captures/typo/`.

Seules les polices changent. Le hero est le v5 (« Les quatre fils »), avec la même palette, la même grille et les mêmes fils. La section À propos sert à vérifier que la piste tient sur du texte courant.

## Les pistes

Rôles : **nom** = LLADO géant, **prénom** = Maël, **titre** = phrase principale et h2, **étiquette** = couches de la liste, logo, faits d'À propos, **texte** = le reste.

| | Nom | Prénom | Titre | Étiquette | Texte | Poids |
| --- | --- | --- | --- | --- | --- | --- |
| 0 · Actuelle | Clash Display 600 | Clash 400 | Clash 500, -0,015em | Clash 600 | Supreme 400 | 60 Ko |
| 1 · Grotesque d'ingénieur | Archivo 800, largeur 112 % | Archivo 300, largeur 112 % | Archivo 550, -0,022em, interligne 1,1 | Archivo 650, largeur 104 % | Archivo 400 | 90 Ko (≈ 55 Ko une fois les axes bornés) |
| 2 · Presse | Source Serif 4 560, opsz 60 | Source Serif 4 400, opsz 60 | Source Serif 4 500, opsz 48, -0,012em | Schibsted Grotesk 650 | Schibsted Grotesk 400 | 169 Ko (≈ 90 Ko en figeant l'opsz) |
| 3 · Lettrage fil | LLADO en SVG au trait (épaisseur 15/100, bouts ronds) | Familjen Grotesk 500 | Familjen 600, -0,02em | Familjen 700 | Familjen 400 | 19 Ko + 1 Ko de SVG |

Les tailles ne bougent pas (échelle v5), sauf le nom : en piste 1, `min(21.5vw, 38svh)` sur desktop et 17vw sur mobile, car Archivo est plus large. Sur mobile, les autres pistes passent à 20 à 21vw : avec les tailles actuelles, le O de LLADO est coupé à 390 px. Ce défaut existe déjà dans la maquette v5.

## Pourquoi chaque piste fait plus pro

- **1** : une seule famille, et c'est l'axe de largeur qui fait la hiérarchie. On retrouve la rigueur d'une plaque signalétique ou d'une doc technique, sans effet de mode.
- **2** : le serif donne de l'autorité à la phrase principale. Elle se lit comme une signature, et la grotesque de presse garde l'interface nette.
- **3** : le nom est tracé avec le même trait que les quatre fils, donc l'identité ne ressemble à aucune autre. Le texte reste très lisible.

## Recommandation : piste 1 (Archivo)

C'est celle qui sert le mieux « pro » : un recruteur lit d'abord une personne sérieuse et technique, et le site garde son caractère grâce aux fils et au portrait, pas grâce à la police. Une seule famille variable veut dire un seul fichier, aucun conflit d'accords entre deux polices, et le même rendu du hero jusqu'au footer.

Alternatives à trancher :
- **Piste 3**, si tu veux une vraie signature visuelle. Elle est plus marquante et plus légère, mais LLADO devient un dessin : il faut l'ajuster à la main dans tous les cas (taille, mobile, fond clair), et Familjen a un ton plus décontracté.
- **Mélange 3 + 1** (LLADO au trait, tout le texte en Archivo) : possible, mais je ne l'ai pas maquetté. Je le fais si tu hésites entre les deux.
- La piste 2 est la plus élégante, mais aussi la plus lourde. Elle tire le site vers l'éditorial alors que le contenu est technique.

## Licences et fichiers

Archivo (Omnibus-Type), Source Serif 4 (Adobe), Schibsted Grotesk (Schibsted), Familjen Grotesk (Familjen) : SIL OFL, usage commercial et auto-hébergement libres. Les fichiers woff2 (sous-ensemble latin, avec œ, « », ’ et toutes les lettres accentuées) sont dans `design/fonts-typo/`.

Aucune de ces polices n'a de glyphe `ᵉ`, et c'est déjà le cas de Clash et de Supreme. Pour « 2ᵉ année », il faut utiliser `2<sup>e</sup>` dans le front ou dans l'admin, sinon le navigateur prend une police de secours pour ce caractère.

## Choix anti-générique

Pas d'Inter, pas de Space Grotesk, pas de duo serif + crème. Chaque piste s'appuie sur une référence réelle (signalétique technique, presse norvégienne, les fils du site) et garde la palette v4.

## Après le choix

Intégration dans Resume-Front, sur un ticket séparé : remplacer les deux `@font-face` de `src/styles/base/_base.scss`, ajuster `.hero__last` et `.hero__first` dans `_hero.scss`, et précharger la police du nom.
