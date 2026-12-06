# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## État du projet

Le prototype jouable est écrit. `projet jeu.txt` contient la demande originale (en français). Les décisions prises depuis sont dans les sections plus bas et ont priorité sur ce fichier. Dépôt distant : `github.com/pdaigle1974/jeu-de-noel`, publié avec GitHub Pages (branche `main`, racine) à l'adresse `pdaigle1974.github.io/jeu-de-noel`. Un push sur `main` met le site à jour.

## Commandes

- Serveur local : `python3 -m http.server 8765`, puis ouvrir `http://localhost:8765/`. Utiliser `localhost` plutôt que `127.0.0.1` : c'est le domaine autorisé dans Firebase.
- Tester la logique du jeu (simule 400 parties complètes, sans Firebase) : ouvrir `http://localhost:8765/tests/simulation.html`. Le résultat JSON doit contenir `"ok":true`. En ligne de commande : `chromium --headless --virtual-time-budget=20000 --dump-dom http://localhost:8765/tests/simulation.html`.
- Node n'est pas installé et il n'y a aucune étape de compilation. Chromium et Python 3 sont disponibles.

## Architecture

Le site est statique : HTML, CSS et modules ES chargés directement, sans compilation. Firebase (v10, chargé par CDN gstatic) fournit l'authentification anonyme et la Realtime Database.

- `js/cards.js` : le paquet de cartes. C'est des données pures, et le format de chaque type est documenté en tête du fichier. Ne jamais réutiliser un `id` : les ids servent à éviter les répétitions (`used/`) et sont stockés dans l'état de la partie.
- `js/game.js` : la logique pure, sans Firebase ni DOM. Chaque fonction `*Updates(room, ts)` retourne un objet de mises à jour **multi-chemins** relatif à `rooms/{CODE}`, appliqué tel quel par `update()`. Un même objet ne doit jamais contenir un chemin et son ancêtre (ex. `turn` et `turn/activity`) : Firebase le refuse. La simulation le vérifie.
- `js/app.js` : l'interface et Firebase. Tout l'état de la partie vient d'un seul `onValue` sur `rooms/{CODE}`. Chaque changement reconstruit le HTML de `#app` avec des gabarits de chaînes, et le DOM n'est remplacé que si le HTML change. Les champs marqués `data-keep` conservent leur valeur. Les clics passent par délégation : `data-action` → `ACTIONS`, `data-form` → `FORMS`.
- Paramètres d'URL : `?partie=CODE` pour rejoindre, et `&ecran=1` pour l'écran télé en lecture seule.
- `database.rules.json` : les règles de sécurité. Elles ne sont **pas déployées automatiquement**. L'utilisateur doit les coller dans Console Firebase → Realtime Database → Règles à chaque modification.

### Modèle de données et tours

`rooms/{CODE}` contient : `hostUid`, `status` (`lobby` | `playing` | `done`), `rounds`, `players/{uid}` (`name`, `age`, `score`, `stats`), `order` (uids mélangés), `turn` (`index`, `uid`, `sub`, `activity`), `current` (carte en cours : `cardId`, `phase` `question` | `target` | `result`, `deltas`, `redraw`…), `used`, `log`.

Ce sont les clients qui exécutent la logique. Les règles garantissent que seuls l'hôte, le joueur actif (`turn/uid`) ou son remplaçant (`turn/sub`) peuvent écrire l'état de jeu. Un joueur peut se déclarer remplaçant (`turn/sub`) seulement après 20 s d'inactivité (`turn/activity`, comparé à `now` côté serveur). Les points d'une carte vont toujours au joueur du tour, même si c'est un remplaçant qui joue. Les scores ne descendent jamais sous 0.

Communiquer avec l'utilisateur en français. Les textes du jeu sont en français québécois (ex. « poutine », « rondes »).

## Concept : jeu de Noël multijoueur pour le réveillon

- Chaque joueur se connecte avec son téléphone ou sa tablette et entre un **nom (ou avatar)** et son **âge**.
- On joue **chacun son tour**. Tout le monde voit le tour en cours, mais **seul le joueur actif peut appuyer** sur le bouton qui tire une carte au hasard.
- Le pointage (points, cadeaux, bonbons ou étoiles) se met à jour automatiquement, avec un **classement en temps réel** visible par tous.
- Minimum 2 joueurs, **au moins 6 obligatoires**, idéalement jusqu'à **20**.
- Le **nombre de rondes** est choisi au début de la partie (chaque joueur joue N fois).
- Look festif de Noël, humoristique, style cartoon.

## Types de cartes (exemples tirés de la demande, liste à compléter)

1. **Gain/perte simple** : « Félicitations, vous avez cumulé deux points. »
2. **Cibler un autre joueur, avec une règle d'âge** : enlever 2 points à un joueur *plus jeune* que soi. Si le joueur actif est le plus jeune, c'est lui qui perd les points. Il faut donc que le joueur actif puisse choisir une cible, avec un filtre selon l'âge.
3. **Choix au résultat aléatoire** : ex. poutine ou salade. Le résultat d'une option n'est **pas fixe** d'une fois à l'autre (la salade peut faire gagner ou perdre des points). Il faut une petite histoire humoristique pour chaque résultat.

4. **Carte « Aveu »** (ajoutée le 2026-12-06) : une question générique sur l'honneur, ex. « Si vous avez déjà fait brûler une dinde, pigez une autre carte ». Le joueur répond Oui/Non. L'effet peut être un gain, une perte, ou **repiger une carte dans le même tour**. Ces cartes restent génériques : pas de blagues propres à la famille de l'utilisateur.

Les scénarios doivent être variés, comiques et de bon goût. On présume que tous les joueurs savent lire.

**Équilibrage** : **hasard pur**. L'utilisateur a abandonné l'idée d'avantager les aînés : jeunes et vieux ont les mêmes chances. L'âge sert seulement aux cartes qui le mentionnent (type 2).

## Décisions prises (2026-12-06)

- Synchronisation : **Firebase** (Realtime Database + authentification anonyme). Les pages sont hébergées sur GitHub Pages.
- Unité de pointage : **cannes de Noël** 🍭.
- **Seul l'utilisateur (l'hôte)** crée la partie et choisit le nombre de rondes.
- Ordre des tours : **aléatoire**.
- Si le joueur actif est absent (téléphone en veille), **quelqu'un d'autre peut jouer à sa place**.
- Un **écran partagé optionnel** (télé ou portable) affiche le classement. Le classement reste aussi visible sur chaque téléphone.
- Taille des parties : session de 6 joueurs, et possiblement une deuxième d'environ 20 joueurs.
- Sons : discrets.
- Fin de partie : podium avec confettis, plus des « prix citron » humoristiques (ex. le plus malchanceux).
- Échéance : le réveillon, le **24 décembre 2026**.

## Contraintes d'hébergement et de coût

- Si c'est un site web, il doit être hébergé **gratuitement**, de préférence sur le compte **GitHub** de l'utilisateur (GitHub Pages = statique seulement). La synchronisation en temps réel entre appareils demandera donc un service externe gratuit (ex. Firebase Realtime DB/Firestore, Supabase Realtime, PartyKit) ou une architecture équivalente.
- Les participants ne doivent jamais payer. Une solution payante très abordable est acceptable seulement si aucune option gratuite efficace n'existe, et l'utilisateur paie lui-même.
