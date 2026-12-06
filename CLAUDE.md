# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## État du projet

Le dépôt git est en place avec une structure de départ : `index.html`, `css/` et `js/`. La configuration Firebase est dans `js/firebase-config.js`. Les valeurs de configuration web de Firebase ne sont pas secrètes et peuvent être commitées. `projet jeu.txt` contient la demande originale (en français). Les décisions prises depuis sont dans les sections plus bas et ont priorité sur ce fichier. Dépôt distant prévu : `github.com/pdaigle1974/jeu-de-noel`, publié avec GitHub Pages à l'adresse `pdaigle1974.github.io/jeu-de-noel`.

Approche prévue : HTML, CSS et JavaScript simples, sans outil de compilation. Firebase est chargé par CDN. Les cartes sont dans un seul fichier de données facile à modifier. Node n'est pas installé sur la machine. Pour tester en local, lancer `python3 -m http.server`.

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
