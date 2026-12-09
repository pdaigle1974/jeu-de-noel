# 🎄 Le Festival de Cannes

Un petit jeu multijoueur pour le réveillon. Chacun joue sur son téléphone, à tour de rôle : on pige une carte au hasard, et on gagne (ou perd !) des cannes de Noël. La personne qui a le plus de cannes à la fin gagne.

**Pour jouer : https://pdaigle1974.github.io/jeu-de-noel/**

Le jeu est gratuit. Il n'y a rien à installer : un navigateur suffit (téléphone, tablette ou ordinateur).

## Animer une partie (pour l'hôte)

1. Sur votre téléphone ou votre ordinateur, ouvrez le lien. La première fois sur un appareil, touchez **Je suis l'hôte** et entrez le **mot de passe de l'hôte**. Touchez ensuite **Créer une nouvelle partie**. Les invités, eux, ne peuvent pas créer de partie.
2. Si vous jouez aussi, inscrivez-vous avec votre nom et votre âge.
3. Les invités scannent le **code QR** avec l'appareil photo de leur téléphone. Ils peuvent aussi ouvrir le lien et entrer le **code à 4 lettres**. Chacun entre son nom (ou un nom de lutin) et son âge.
4. Choisissez le **nombre de rondes**. Chaque joueur joue une fois par ronde.
5. Touchez **Lancer la partie**.

Une fois la partie lancée, on ne peut plus ajouter de joueurs. Vous pouvez retirer un joueur avec le ✕ tant que la partie n'est pas lancée.

### Pendant la partie

- L'ordre des joueurs est tiré au hasard.
- **Dernière ronde : tout compte double** (si la partie a au moins 2 rondes).
- **Égalité au premier rang à la fin ?** Les meneurs jouent une **prolongation** (un tour chacun, tout compte double), jusqu'à ce qu'il ne reste qu'un gagnant.
- Les scores peuvent descendre jusqu'à **−3 cannes**.
- Seul le joueur dont c'est le tour a le bouton **Piger une carte**. Tout le monde voit la carte et le classement en direct.
- **Si quelqu'un ne joue pas** (téléphone en veille, parti chercher du dessert…) : après 20 secondes, les autres voient un bouton **Jouer à la place de…**. L'hôte a toujours ce bouton. Les cannes vont quand même à la personne dont c'est le tour.
- L'hôte peut **terminer la partie** plus tôt (lien en bas de l'écran).
- À la fin, le jeu affiche un podium, des confettis et des prix spéciaux. L'hôte peut alors **rejouer avec les mêmes joueurs**.
- Le jeu fait des **sons discrets**. Le bouton 🔊 en haut à droite les coupe (ou les remet).

### Écran télé (optionnel)

L'hôte a un bouton **📺 Afficher l'écran télé sur un autre appareil**, dans la salle d'attente et pendant la partie. Il affiche un deuxième code QR : scannez-le avec l'ordi, la tablette ou le téléphone branché à la télé. On peut aussi taper l'adresse `https://pdaigle1974.github.io/jeu-de-noel/?partie=CODE&ecran=1` (remplacer `CODE` par le code de la partie). L'écran télé affiche le code QR d'invitation, puis la carte en cours et le classement en grand. Il sert seulement à regarder, et on peut l'ouvrir même si la partie est commencée. Pour entendre les sons sur la télé, cliquez une fois n'importe où sur cet écran. Le fichier `Instructions écran télé.txt` résume la marche à suivre, à partager avec la personne qui s'occupe de la télé.

### Combien de joueurs ?

Le jeu n'impose pas de maximum. Le forfait gratuit de Firebase accepte environ 100 appareils connectés en même temps (écran télé et téléphone de l'hôte compris). Le jeu a été testé jusqu'à 20 joueurs. Le paquet de 91 cartes est remélangé quand il est épuisé.

La vraie limite, c'est l'attente entre deux tours, qui s'allonge avec le nombre de joueurs. À environ 30 secondes par tour :

| Joueurs | Rondes | Durée approx. | Attente entre deux tours |
|---|---|---|---|
| 6 | 5 | 15 min | 3 min |
| 20 | 2 | 20 min | 10 min |
| 20 | 3 | 30 min | 10 min |

Pour une vingtaine de personnes, choisissez 2 ou 3 rondes et utilisez l'écran télé pour que tout le monde suive les cartes des autres.

## Les types de cartes

| Type | Ce qui se passe |
|---|---|
| 🎁 Surprise | On gagne ou on perd des cannes, tout simplement. |
| 🎯 À vous de viser | On choisit un autre joueur pour lui enlever, lui voler ou lui offrir des cannes. Certaines cartes visent seulement quelqu'un de plus jeune (ou de plus vieux) que soi. Si personne ne correspond, l'effet se retourne contre le joueur. |
| 🤔 Dilemme | Deux choix (ex. poutine ou salade). Le résultat change d'une fois à l'autre : le même choix peut être bon une fois et mauvais la fois suivante ! |
| 🤷 Préféreriez-vous… | Deux options loufoques (« vous faire chatouiller à vie ou avoir le hoquet à vie ? »). Comme pour les dilemmes, le résultat est tiré au hasard, avec une explication farfelue. |
| 🙊 Aveu | Une question sur l'honneur (« Avez-vous déjà fait brûler une dinde ? »). Selon la réponse, on gagne, on perd ou on pige une autre carte. |
| 🌟 Pour tout le monde | Tous les joueurs gagnent ou perdent des cannes. |

Le jeu repose sur le **hasard pur** : jeunes et vieux ont les mêmes chances.

## Modifier le jeu

### Ajouter ou modifier des cartes

Toutes les cartes sont dans **`js/cards.js`**. Pour en ajouter une, copiez une carte du même type, changez le texte et donnez-lui un **`id` unique** (ex. `g15`). Les explications de chaque type sont au début du fichier. Une fois le fichier envoyé sur GitHub, le site est mis à jour en environ une minute.

### Changer le mot de passe de l'hôte

Le mot de passe est rangé dans la base de données, à un endroit que personne ne peut lire. Pour le changer : **Console Firebase → Realtime Database → Données**, puis modifiez la valeur de `hostkey`. Chaque appareil de l'hôte devra ensuite entrer le nouveau mot de passe.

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
