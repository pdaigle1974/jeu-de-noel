# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Communiquer avec l'utilisateur en français. Les textes du jeu sont en français québécois et vouvoient le joueur (« Vous avez gagné… »).

## Le projet

« Le Festival de Cannes » (anciennement « Les cannes de Noël ») est un jeu multijoueur pour le réveillon du **24 décembre 2026**. Chacun joue sur son téléphone, à tour de rôle, en pigeant des cartes qui font gagner ou perdre des cannes de Noël. `projet jeu.txt` contient la demande originale. Les décisions prises depuis sont résumées plus bas et **ont priorité** sur ce fichier. `README.md` est la documentation destinée à l'utilisateur (comment animer une partie, ajouter des cartes, etc.).

- Site en ligne : https://pdaigle1974.github.io/jeu-de-noel/ (GitHub Pages, branche `main`, racine). Un push sur `main` met le site en ligne en environ 1 minute.
- Dépôt : `github.com/pdaigle1974/jeu-de-noel`. Le remote est en HTTPS, et `git push` fonctionne avec les identifiants déjà enregistrés. `gh` est connecté au compte `pdaigle1974`, avec les permissions `repo` et `workflow`.
- Firebase : projet `jeu-de-noel-7a01e` (Realtime Database + authentification anonyme, forfait gratuit Spark). Les domaines autorisés sont `localhost` et `pdaigle1974.github.io`.

## Commandes

Il n'y a aucune étape de compilation, et Node n'est pas installé. Chromium et Python 3 (avec `websockets`) sont disponibles.

- Serveur local : `python3 -m http.server 8765`, puis ouvrir `http://localhost:8765/`. Utiliser `localhost` plutôt que `127.0.0.1`.
- **Logique du jeu, sans Firebase** (simule 400 parties de 2 à 20 joueurs ; le résultat doit contenir `"ok":true`) :
  `chromium --headless --virtual-time-budget=20000 --dump-dom http://localhost:8765/tests/simulation.html | grep -o '"ok":[a-z]*'`
- **Tests de bout en bout dans un vrai navigateur, contre la VRAIE base Firebase** (chaque exécution crée une partie) :
  `python3 tests/e2e.py e2e|secu|home [url] [dossier_captures]` (mot de passe de l'hôte : variable `JEU_MDP_HOTE` ou fichier `tests/.mdp-hote`, ignoré par git)
  - `e2e` : partie complète avec 3 joueurs et l'écran télé, jusqu'au podium.
  - `secu` : vérifie que les règles Firebase refusent la triche.
  - `home` : la page d'accueil s'affiche, sans bouton « Créer » pour un invité, et un mauvais mot de passe est refusé.

  L'URL par défaut est le serveur local. On peut passer `https://pdaigle1974.github.io/jeu-de-noel/` pour tester le site en ligne. Les captures d'écran (PNG) aident à vérifier visuellement l'interface.
- `chromium --screenshot` seul ne convient pas : il capture la page avant la connexion Firebase (écran « Connexion au pôle Nord… »). Il faut utiliser `tests/e2e.py`.

## Architecture

Le site est statique : `index.html`, `css/style.css` et des modules ES dans `js/`. Firebase v10.12.2 et `qrcode-generator` sont chargés par CDN.

- **`js/cards.js`** : le paquet de cartes (91). C'est des données pures, et le format de chaque type (`gain`, `cible`, `choix`, `prefere`, `aveu`, `tous`) est documenté en tête du fichier. Éviter les effets à 0 (la simulation les refuse). Les `id` doivent être uniques et ne jamais être réutilisés : ils sont stockés dans l'état d'une partie (`current.cardId`, `used/`). Une carte `cible` avec une règle d'âge doit avoir un `fallback`.
- **`js/game.js`** : la logique pure, sans Firebase ni DOM. Chaque fonction `*Updates(room, ts)` retourne un objet de mises à jour **multi-chemins** relatif à `rooms/{CODE}`, appliqué tel quel par `update()`. Un même objet ne doit jamais contenir un chemin et son ancêtre (ex. `turn` et `turn/activity`) : Firebase le refuse, et la simulation le vérifie.
- **`js/app.js`** : l'interface et Firebase.
  - Tout l'état vient d'un seul `onValue` sur `rooms/{CODE}`. `view()` reconstruit le HTML de `#app` avec des gabarits de chaînes, et le DOM n'est remplacé que si le HTML change. Un `setInterval` d'une seconde fait apparaître le bouton de remplacement après 20 s.
  - Les champs `data-keep` conservent leur valeur entre deux rendus. Toujours passer les textes des joueurs par `esc()`.
  - Les éléments `data-anim="clé"` reçoivent la classe `pop` (animation) seulement la première fois qu'une clé apparaît, pour que les rendus suivants ne rejouent pas l'animation.
  - Sons : objet `Sound` (Web Audio, synthétisés, aucun fichier). `soundsFor(prev, room)` les déclenche selon les changements d'état. Bouton 🔊 / 🔇 mémorisé dans `localStorage` (`muet`).
  - Les événements passent par délégation : `data-action` → `ACTIONS`, `data-form` → `FORMS`, `data-change`.
  - Paramètres d'URL : `?partie=CODE` pour rejoindre, et `&ecran=1` pour l'écran télé en lecture seule. L'hôte peut afficher le code QR de l'écran télé (`tvPanel()`, bouton `data-action="tvqr"`) dans la salle d'attente et pendant la partie, pour l'ouvrir sur un autre appareil.
  - Il n'existe pas d'émoji « canne de Noël ». L'icône est le SVG `CANNE` dans `app.js`.
- **`database.rules.json`** : les règles de sécurité. **Elles ne sont pas déployées automatiquement** : après chaque modification, l'utilisateur doit coller le fichier dans Console Firebase → Realtime Database → Règles → Publier. Ensuite, relancer `tests/e2e.py secu`.

### Modèle de données et sécurité

À la racine : `hostkey` (mot de passe de l'hôte, illisible, modifiable seulement dans la console) et `hosts/{uid}` (mot de passe entré par un appareil ; il doit égaler `hostkey` pour créer une partie).

`rooms/{CODE}` contient : `hostUid`, `status` (`lobby` | `playing` | `done`), `rounds`, `overtime` (numéro de prolongation, absent sinon), `players/{uid}` (`name`, `age`, `score`, `stats` : `gained`, `lost`, `targeted`, `given`), `order` (uids mélangés), `turn` (`index`, `uid`, `sub`, `activity`), `current` (`cardId`, `phase` `question` | `target` | `result`, `targets`, `resultText`, `deltas`, `emoji`, `redraw`, `choice`, `target`), `used`, `log`.

- Il n'y a pas de serveur : c'est le client du joueur actif qui tire les cartes et calcule les scores.
- Les règles limitent l'écriture de l'état de jeu à l'hôte (qui peut tout faire dans sa partie), au joueur du tour (`turn/uid`) et à son remplaçant (`turn/sub`).
- Un joueur inscrit peut se déclarer remplaçant seulement après 20 s d'inactivité (`turn/activity` comparé à `now` côté serveur). L'hôte peut toujours le faire.
- Les points d'une carte vont toujours au joueur du tour, même si c'est un remplaçant qui joue.
- Les scores ne descendent jamais sous `MIN_SCORE` (−3, aussi dans les règles), et un vol ne rapporte que ce que la cible perd vraiment.
- Dernière ronde (si `rounds` ≥ 2) et prolongation : `multiplier()` vaut 2, appliqué à toutes les variations.
- Prolongation : à la fin du dernier tour, s'il y a égalité au premier rang, `nextUpdates` remplace `order` par les meneurs, remet `turn/index` à 0 et incrémente `overtime`. Le joueur du tour peut donc écrire `order` et `overtime`.
- Seul un appareil qui connaît le mot de passe de l'hôte peut créer une partie.
- On ne peut s'inscrire que pendant la salle d'attente (`status: lobby`).
- Limite connue et acceptée : pendant son tour, un joueur qui utilise les outils de développeur pourrait modifier les scores.

## Décisions de l'utilisateur (2026-12-06)

- **Hasard pur** : l'idée d'avantager les aînés a été abandonnée. L'âge sert seulement aux cartes qui le mentionnent (« plus jeune que vous »…).
- Unité de pointage : les **cannes de Noël**. Nom du jeu (2026-12-09) : **« Le Festival de Cannes »**.
- **Seul l'hôte** (l'utilisateur) crée la partie et choisit le nombre de rondes (1 à 10).
- L'ordre des tours est **aléatoire**. Si un joueur est absent, quelqu'un d'autre peut jouer à sa place.
- Un écran télé est **optionnel**, et le classement reste visible sur chaque téléphone.
- Taille des parties : 6 joueurs, et possiblement une deuxième session d'environ 20 joueurs.
- Les joueurs sont présumés savoir lire (surtout des adultes).
- Cartes génériques, comiques et de bon goût. **Pas de cartes personnalisées** pour la famille de l'utilisateur. Les cartes « Aveu » (« Avez-vous déjà fait brûler une dinde ? » → repiger) ont été demandées explicitement.
- Sons : **discrets**. Fin de partie : podium, confettis et prix humoristiques (prix citron, etc.).
- Coût : **gratuit** (GitHub Pages + Firebase Spark). Les participants ne paient jamais.

## Décisions de l'utilisateur (2026-12-09, après son essai)

- Couleurs plus festives et vivantes ; une émoticône accompagne chaque résultat.
- Limiter les tours où rien ne change : scores jusqu'à **−3**, aucune carte à effet nul.
- **Dernière ronde : tout compte double**, gains et pertes. La prolongation aussi.
- **Égalité au premier rang à la fin → prolongation** entre les meneurs, jusqu'à un seul gagnant.
- Nouveau type de carte **« Préféreriez-vous… »** avec des explications loufoques.
- Une courte explication « Comment jouer ? » avant la première carte.
- **Mot de passe d'hôte** : les invités qui ont le lien ne peuvent pas créer de partie.

## Avancement (plan de match)

**Reprise de la prochaine session** : le 2026-12-09, les commentaires de l'utilisateur (`nouvelles idees.txt`) ont été intégrés, les règles ont été publiées et le mot de passe de l'hôte a été créé (clé `hostkey`, tout en minuscules). Il reste la répétition générale (étape 6). Recueillir les impressions de l'utilisateur sur la nouvelle version. Ajouté le 2026-12-09 et mis en ligne : code QR de l'écran télé pour l'hôte (`tvPanel()`), fichier `Instructions écran télé.txt` à partager, section « Combien de joueurs ? » du README (pas de maximum ; environ 100 connexions avec Firebase Spark ; testé jusqu'à 20 ; 2 ou 3 rondes conseillées pour 20 joueurs).

1. ✅ Mise en place : dépôt, GitHub Pages et Firebase.
2. ✅ Prototype : salle d'attente avec code QR, tours, 5 types de cartes, classement en direct, écran télé, podium et prix. Le 2026-12-06, il a été testé de bout en bout sur le site en ligne.
3. ✅ Moteur de cartes et fin de partie.
4. ✅ **Contenu** : 91 cartes (2026-12-09). L'utilisateur pourra signaler les cartes plates à la répétition.
5. ✅ **Look** : couleurs festives, guirlande, émoticônes, texte plus gros à la télé, sons discrets avec bouton 🔊, animation `pop` corrigée.
6. ⏳ Répétition générale avec de vrais téléphones, vers le 20 décembre.
