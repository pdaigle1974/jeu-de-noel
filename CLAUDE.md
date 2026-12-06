# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Communiquer avec l'utilisateur en français. Les textes du jeu sont en français québécois et vouvoient le joueur (« Vous avez gagné… »).

## Le projet

« Les cannes de Noël » est un jeu multijoueur pour le réveillon du **24 décembre 2026**. Chacun joue sur son téléphone, à tour de rôle, en pigeant des cartes qui font gagner ou perdre des cannes de Noël. `projet jeu.txt` contient la demande originale. Les décisions prises depuis sont résumées plus bas et **ont priorité** sur ce fichier. `README.md` est la documentation destinée à l'utilisateur (comment animer une partie, ajouter des cartes, etc.).

- Site en ligne : https://pdaigle1974.github.io/jeu-de-noel/ (GitHub Pages, branche `main`, racine). Un push sur `main` met le site en ligne en environ 1 minute.
- Dépôt : `github.com/pdaigle1974/jeu-de-noel`. Le remote est en HTTPS, et `git push` fonctionne avec les identifiants déjà enregistrés. `gh` est connecté au compte `pdaigle1974`, avec les permissions `repo` et `workflow`.
- Firebase : projet `jeu-de-noel-7a01e` (Realtime Database + authentification anonyme, forfait gratuit Spark). Les domaines autorisés sont `localhost` et `pdaigle1974.github.io`.

## Commandes

Il n'y a aucune étape de compilation, et Node n'est pas installé. Chromium et Python 3 (avec `websockets`) sont disponibles.

- Serveur local : `python3 -m http.server 8765`, puis ouvrir `http://localhost:8765/`. Utiliser `localhost` plutôt que `127.0.0.1`.
- **Logique du jeu, sans Firebase** (simule 400 parties de 2 à 20 joueurs ; le résultat doit contenir `"ok":true`) :
  `chromium --headless --virtual-time-budget=20000 --dump-dom http://localhost:8765/tests/simulation.html | grep -o '"ok":[a-z]*'`
- **Tests de bout en bout dans un vrai navigateur, contre la VRAIE base Firebase** (chaque exécution crée une partie) :
  `python3 tests/e2e.py e2e|secu|home [url] [dossier_captures]`
  - `e2e` : partie complète avec 3 joueurs et l'écran télé, jusqu'au podium.
  - `secu` : vérifie que les règles Firebase refusent la triche.
  - `home` : la page d'accueil s'affiche.

  L'URL par défaut est le serveur local. On peut passer `https://pdaigle1974.github.io/jeu-de-noel/` pour tester le site en ligne. Les captures d'écran (PNG) aident à vérifier visuellement l'interface.
- `chromium --screenshot` seul ne convient pas : il capture la page avant la connexion Firebase (écran « Connexion au pôle Nord… »). Il faut utiliser `tests/e2e.py`.

## Architecture

Le site est statique : `index.html`, `css/style.css` et des modules ES dans `js/`. Firebase v10.12.2 et `qrcode-generator` sont chargés par CDN.

- **`js/cards.js`** : le paquet de cartes. C'est des données pures, et le format de chaque type (`gain`, `cible`, `choix`, `aveu`, `tous`) est documenté en tête du fichier. Les `id` doivent être uniques et ne jamais être réutilisés : ils sont stockés dans l'état d'une partie (`current.cardId`, `used/`). Une carte `cible` avec une règle d'âge doit avoir un `fallback`.
- **`js/game.js`** : la logique pure, sans Firebase ni DOM. Chaque fonction `*Updates(room, ts)` retourne un objet de mises à jour **multi-chemins** relatif à `rooms/{CODE}`, appliqué tel quel par `update()`. Un même objet ne doit jamais contenir un chemin et son ancêtre (ex. `turn` et `turn/activity`) : Firebase le refuse, et la simulation le vérifie.
- **`js/app.js`** : l'interface et Firebase.
  - Tout l'état vient d'un seul `onValue` sur `rooms/{CODE}`. `view()` reconstruit le HTML de `#app` avec des gabarits de chaînes, et le DOM n'est remplacé que si le HTML change. Un `setInterval` d'une seconde fait apparaître le bouton de remplacement après 20 s.
  - Les champs `data-keep` conservent leur valeur entre deux rendus. Toujours passer les textes des joueurs par `esc()`.
  - Les événements passent par délégation : `data-action` → `ACTIONS`, `data-form` → `FORMS`, `data-change`.
  - Paramètres d'URL : `?partie=CODE` pour rejoindre, et `&ecran=1` pour l'écran télé en lecture seule.
  - Il n'existe pas d'émoji « canne de Noël ». L'icône est le SVG `CANNE` dans `app.js`.
- **`database.rules.json`** : les règles de sécurité. **Elles ne sont pas déployées automatiquement** : après chaque modification, l'utilisateur doit coller le fichier dans Console Firebase → Realtime Database → Règles → Publier. Ensuite, relancer `tests/e2e.py secu`.

### Modèle de données et sécurité

`rooms/{CODE}` contient : `hostUid`, `status` (`lobby` | `playing` | `done`), `rounds`, `players/{uid}` (`name`, `age`, `score`, `stats` : `gained`, `lost`, `targeted`, `given`), `order` (uids mélangés), `turn` (`index`, `uid`, `sub`, `activity`), `current` (`cardId`, `phase` `question` | `target` | `result`, `targets`, `resultText`, `deltas`, `redraw`, `choice`, `target`), `used`, `log`.

- Il n'y a pas de serveur : c'est le client du joueur actif qui tire les cartes et calcule les scores.
- Les règles limitent l'écriture de l'état de jeu à l'hôte (qui peut tout faire dans sa partie), au joueur du tour (`turn/uid`) et à son remplaçant (`turn/sub`).
- Un joueur inscrit peut se déclarer remplaçant seulement après 20 s d'inactivité (`turn/activity` comparé à `now` côté serveur). L'hôte peut toujours le faire.
- Les points d'une carte vont toujours au joueur du tour, même si c'est un remplaçant qui joue.
- Les scores ne descendent jamais sous 0, et un vol ne rapporte que ce que la cible possède.
- On ne peut s'inscrire que pendant la salle d'attente (`status: lobby`).
- Limite connue et acceptée : pendant son tour, un joueur qui utilise les outils de développeur pourrait modifier les scores.

## Décisions de l'utilisateur (2026-12-06)

- **Hasard pur** : l'idée d'avantager les aînés a été abandonnée. L'âge sert seulement aux cartes qui le mentionnent (« plus jeune que vous »…).
- Unité de pointage : les **cannes de Noël**.
- **Seul l'hôte** (l'utilisateur) crée la partie et choisit le nombre de rondes (1 à 10).
- L'ordre des tours est **aléatoire**. Si un joueur est absent, quelqu'un d'autre peut jouer à sa place.
- Un écran télé est **optionnel**, et le classement reste visible sur chaque téléphone.
- Taille des parties : 6 joueurs, et possiblement une deuxième session d'environ 20 joueurs.
- Les joueurs sont présumés savoir lire (surtout des adultes).
- Cartes génériques, comiques et de bon goût. **Pas de cartes personnalisées** pour la famille de l'utilisateur. Les cartes « Aveu » (« Avez-vous déjà fait brûler une dinde ? » → repiger) ont été demandées explicitement.
- Sons : **discrets**. Fin de partie : podium, confettis et prix humoristiques (prix citron, etc.).
- Coût : **gratuit** (GitHub Pages + Firebase Spark). Les participants ne paient jamais.

## Avancement (plan de match)

**Reprise de la prochaine session** : le 2026-12-06, l'utilisateur est parti essayer le jeu en ligne (ordinateur et téléphone). Il revient avec ses impressions : cartes drôles ou plates, irritants, idées de cartes. Commencer par recueillir ces commentaires, puis enchaîner avec les étapes 4 et 5.

1. ✅ Mise en place : dépôt, GitHub Pages et Firebase.
2. ✅ Prototype : salle d'attente avec code QR, tours, 5 types de cartes, classement en direct, écran télé, podium et prix. Le 2026-12-06, il a été testé de bout en bout sur le site en ligne.
3. ✅ Moteur de cartes et fin de partie.
4. ⏳ **Contenu** : passer de 42 à environ 80 à 100 cartes, en tenant compte des commentaires de l'utilisateur après son essai.
5. ⏳ **Look** : texte plus gros sur l'écran télé, effets sonores discrets avec un bouton pour couper le son. L'animation `pop` de la carte rejoue à chaque nouveau rendu (ex. quand le bouton de remplacement apparaît) : à corriger.
6. ⏳ Répétition générale avec de vrais téléphones, vers le 20 décembre.
