# 🎄 Les cannes de Noël

Un petit jeu multijoueur pour le réveillon. Chacun joue sur son téléphone, à tour de rôle : on pige une carte au hasard, et on gagne (ou perd !) des cannes de Noël. La personne qui a le plus de cannes à la fin gagne.

**Pour jouer : https://pdaigle1974.github.io/jeu-de-noel/**

Le jeu est gratuit. Il n'y a rien à installer : un navigateur suffit (téléphone, tablette ou ordinateur).

## Animer une partie (pour l'hôte)

1. Sur votre téléphone ou votre ordinateur, ouvrez le lien et touchez **Créer une nouvelle partie**.
2. Si vous jouez aussi, inscrivez-vous avec votre nom et votre âge.
3. Les invités scannent le **code QR** avec l'appareil photo de leur téléphone. Ils peuvent aussi ouvrir le lien et entrer le **code à 4 lettres**. Chacun entre son nom (ou un nom de lutin) et son âge.
4. Choisissez le **nombre de rondes**. Chaque joueur joue une fois par ronde.
5. Touchez **Lancer la partie**.

Une fois la partie lancée, on ne peut plus ajouter de joueurs. Vous pouvez retirer un joueur avec le ✕ tant que la partie n'est pas lancée.

### Pendant la partie

- L'ordre des joueurs est tiré au hasard.
- Seul le joueur dont c'est le tour a le bouton **Piger une carte**. Tout le monde voit la carte et le classement en direct.
- **Si quelqu'un ne joue pas** (téléphone en veille, parti chercher du dessert…) : après 20 secondes, les autres voient un bouton **Jouer à la place de…**. L'hôte a toujours ce bouton. Les cannes vont quand même à la personne dont c'est le tour.
- L'hôte peut **terminer la partie** plus tôt (lien en bas de l'écran).
- À la fin, le jeu affiche un podium, des confettis et des prix spéciaux. L'hôte peut alors **rejouer avec les mêmes joueurs**.

### Écran télé (optionnel)

Dans la salle d'attente, l'hôte a un lien **Ouvrir l'écran télé**. Ouvrez-le sur un ordinateur branché à la télé. Il affiche le code QR, puis la carte en cours et le classement en grand. Cet écran sert seulement à regarder.

## Les types de cartes

| Type | Ce qui se passe |
|---|---|
| 🎁 Surprise | On gagne ou on perd des cannes, tout simplement. |
| 🎯 À vous de viser | On choisit un autre joueur pour lui enlever, lui voler ou lui offrir des cannes. Certaines cartes visent seulement quelqu'un de plus jeune (ou de plus vieux) que soi. Si personne ne correspond, l'effet se retourne contre le joueur. |
| 🤔 Dilemme | Deux choix (ex. poutine ou salade). Le résultat change d'une fois à l'autre : le même choix peut être bon une fois et mauvais la fois suivante ! |
| 🙊 Aveu | Une question sur l'honneur (« Avez-vous déjà fait brûler une dinde ? »). Selon la réponse, on gagne, on perd ou on pige une autre carte. |
| 🌟 Pour tout le monde | Tous les joueurs gagnent ou perdent des cannes. |

Le jeu repose sur le **hasard pur** : jeunes et vieux ont les mêmes chances. Les scores ne descendent jamais sous zéro.

## Modifier le jeu

### Ajouter ou modifier des cartes

Toutes les cartes sont dans **`js/cards.js`**. Pour en ajouter une, copiez une carte du même type, changez le texte et donnez-lui un **`id` unique** (ex. `g15`). Les explications de chaque type sont au début du fichier. Une fois le fichier envoyé sur GitHub, le site est mis à jour en environ une minute.

### Règles de sécurité Firebase

Le fichier `database.rules.json` empêche de jouer quand ce n'est pas son tour. Si on le modifie, il faut le recopier à la main dans **Console Firebase → Realtime Database → Règles**, puis cliquer sur **Publier**.

### Tester sur l'ordinateur

```
python3 -m http.server 8765
```

Ouvrez ensuite http://localhost:8765/ dans le navigateur. Les tests automatisés sont dans le dossier `tests/` (voir `CLAUDE.md`).

## Comment ça marche (technique)

- **Pages du jeu :** HTML, CSS et JavaScript, hébergés gratuitement par GitHub Pages.
- **Synchronisation en temps réel entre les téléphones :** Firebase Realtime Database (forfait gratuit), avec une connexion anonyme pour chaque appareil.
- **Fichiers principaux :**
  - `js/app.js` : l'affichage ;
  - `js/game.js` : les règles du jeu ;
  - `js/cards.js` : les cartes.
