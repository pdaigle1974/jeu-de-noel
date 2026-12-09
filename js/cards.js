// Paquet de cartes du jeu. Pour ajouter une carte, copier un exemple du même type
// et lui donner un `id` unique (ne jamais réutiliser un id).
//
// Types :
//   gain  : effet immédiat sur le joueur actif (delta positif ou négatif).
//   cible : le joueur actif choisit un autre joueur.
//           rule : "plusJeune" | "plusVieux" | "nimporte"
//           cible : delta appliqué à la personne choisie, soi : delta appliqué au joueur actif.
//           fallback : utilisé si personne n'est admissible (ex. le joueur actif est le plus jeune).
//   choix : deux options ; chaque option a plusieurs issues tirées au hasard à chaque fois.
//   prefere : « Préféreriez-vous… ? » ; même format que choix (options, issues au hasard).
//   aveu  : question Oui/Non sur l'honneur. Un effet peut être { redraw: true } (repiger).
//   tous  : effet sur tous les joueurs.
//
// Éviter les effets à 0 : un tour où rien ne change est décevant.

export const CARDS = [
  // ---------- Gain / perte ----------
  { id: "g1", type: "gain", delta: 2, text: "Le Père Noël vous a vu faire la vaisselle sans qu'on vous le demande. Bravo !" },
  { id: "g2", type: "gain", delta: 1, text: "Vous trouvez une canne de Noël oubliée dans la poche de votre manteau d'hiver de l'an passé." },
  { id: "g3", type: "gain", delta: 3, text: "Vous avez glissé sur la glace devant la porte… avec énormément de style. Les juges vous donnent 3 cannes." },
  { id: "g4", type: "gain", delta: -2, text: "Un lutin a mangé vos cannes en cachette. Il a l'air désolé. Pas tant que ça." },
  { id: "g5", type: "gain", delta: 1, text: "Vous déballez un cadeau… des bas. Encore. Une canne pour vous consoler." },
  { id: "g6", type: "gain", delta: 2, text: "Votre tourtière est la meilleure de la soirée. Tout le monde le dit (surtout vous)." },
  { id: "g7", type: "gain", delta: -1, text: "Le chien a mangé votre part de bûche. Il vous regarde sans aucun remords." },
  { id: "g8", type: "gain", delta: 3, text: "Vous avez démêlé les lumières de Noël du premier coup. C'est un miracle de Noël !" },
  { id: "g9", type: "gain", delta: -1, text: "Vous chantez « Petit Papa Noël » faux. Très faux. Les rennes ont quitté la pièce." },
  { id: "g10", type: "gain", delta: 2, text: "Rodolphe vous prête son nez rouge pour la soirée. Vous brillez de mille feux !" },
  { id: "g11", type: "gain", delta: -2, text: "Vous avez oublié un cadeau ! Course au dépanneur : 2 cannes de moins." },
  { id: "g12", type: "gain", delta: 2, text: "Tempête de neige : excuse parfaite pour rester ici à manger. Victoire !" },
  { id: "g13", type: "gain", delta: -1, text: "Vous avez installé le sapin tout croche. Personne n'ose vous le dire, mais le Père Noël l'a vu." },
  { id: "g14", type: "gain", delta: 2, text: "Vous avez volé le meilleur cadeau de l'échange trois fois de suite. Cruel, mais efficace." },

  { id: "g15", type: "gain", delta: 2, text: "Vous avez trouvé la fève dans le gâteau des Rois… avec un mois d'avance. Personne ne comprend comment." },
  { id: "g16", type: "gain", delta: -2, text: "Vous avez dit « je vais juste goûter » au plateau de sucre à la crème. Il est maintenant vide. Le Père Noël a tout vu." },
  { id: "g17", type: "gain", delta: 3, text: "Vous avez emballé un cadeau en forme de ballon de soccer sans utiliser un rouleau complet de papier collant. Exploit historique !" },
  { id: "g18", type: "gain", delta: -1, text: "Vous avez répondu « Joyeux Noël à vous aussi ! » au répondeur téléphonique de matante." },
  { id: "g19", type: "gain", delta: 1, text: "Vous avez gratté un billet de loterie dans votre bas de Noël : 2 $ ! On fête ça avec une canne." },
  { id: "g20", type: "gain", delta: -2, text: "Vos bottes ont laissé une rivière de slush dans toute l'entrée. Quelqu'un vient de marcher dedans en bas de laine." },
  { id: "g21", type: "gain", delta: 2, text: "Vous avez réussi à faire une sieste digestive pendant que les autres faisaient la vaisselle. Stratégie de champion." },
  { id: "g22", type: "gain", delta: -1, text: "Vous avez accroché la nappe en vous levant. Les atocas ont pris leur envol." },
  { id: "g23", type: "gain", delta: 3, text: "Un lutin a laissé une note : « Vous êtes sur la liste des sages. Pour l'instant. » Ça vaut 3 cannes." },
  { id: "g24", type: "gain", delta: -2, text: "Vous avez démarré l'auto à distance… celle du voisin. Il est sorti en pyjama." },
  { id: "g25", type: "gain", delta: 1, text: "Vous avez deviné le contenu de votre cadeau juste en le secouant. Talent rare et un peu louche." },
  { id: "g26", type: "gain", delta: -1, text: "Vous avez lancé la musique de Noël… mais c'était la liste d'entraînement de votre ado. Ambiance brisée." },
  { id: "g27", type: "gain", delta: 2, text: "Vous avez pelleté l'entrée sans qu'on vous le demande. Le Père Noël a pris une photo." },
  { id: "g28", type: "gain", delta: -3, text: "Vous avez dévoilé la fin du film de Noël à tout le monde. Même le chien vous boude." },

  // ---------- Cibler un autre joueur ----------
  {
    id: "c1", type: "cible", rule: "plusJeune", cible: -2, soi: 0,
    text: "Enlevez 2 cannes à une personne plus jeune que vous. Le respect des aînés, ça se mérite !",
    fallback: { soi: -2, text: "Personne n'est plus jeune que vous… c'est donc vous qui perdez 2 cannes !" },
  },
  {
    id: "c2", type: "cible", rule: "plusVieux", cible: -1, soi: 1,
    text: "Volez 1 canne à une personne plus âgée que vous. Elle ne court plus aussi vite !",
    fallback: { soi: 1, text: "Personne n'est plus âgé que vous ! Votre sagesse vous rapporte 1 canne." },
  },
  {
    id: "c3", type: "cible", rule: "nimporte", cible: 2, soi: 0,
    text: "Esprit des Fêtes : offrez 2 cannes à la personne de votre choix. Elles sortent du sac du Père Noël, pas du vôtre.",
  },
  {
    id: "c4", type: "cible", rule: "nimporte", cible: -1, soi: 0,
    text: "Bataille de boules de neige ! Choisissez votre victime : elle perd 1 canne.",
  },
  {
    id: "c5", type: "cible", rule: "nimporte", cible: 1, soi: -1,
    text: "Vous partagez votre bûche : donnez 1 de vos cannes à la personne de votre choix. C'est beau, le partage.",
  },
  {
    id: "c6", type: "cible", rule: "nimporte", cible: -2, soi: 2,
    text: "Le Grinch vous engage comme complice : volez 2 cannes à la personne de votre choix.",
  },
  {
    id: "c7", type: "cible", rule: "nimporte", cible: -2, soi: 0,
    text: "Dénoncez au Père Noël quelqu'un qui a brassé ses cadeaux pour deviner ce qu'il y avait dedans. Cette personne perd 2 cannes.",
  },
  {
    id: "c8", type: "cible", rule: "plusJeune", cible: -1, soi: 1,
    text: "Une personne plus jeune que vous doit vous apporter un verre de lait de poule… et 1 canne.",
    fallback: { soi: -1, text: "Vous êtes la plus jeune personne de la partie : c'est vous le serveur ce soir ! Vous perdez 1 canne." },
  },

  {
    id: "c9", type: "cible", rule: "nimporte", cible: -1, soi: 1,
    text: "Vous jouez au « cadeau volé » : prenez 1 canne à la personne de votre choix. Elle ne l'a pas vu venir.",
  },
  {
    id: "c10", type: "cible", rule: "nimporte", cible: 2, soi: 1,
    text: "Vous trinquez avec la personne de votre choix. Santé ! Elle gagne 2 cannes et vous, 1.",
  },
  {
    id: "c11", type: "cible", rule: "plusVieux", cible: 2, soi: 0,
    text: "Offrez 2 cannes à une personne plus âgée que vous pour la remercier de toutes ces années de bons conseils (même ceux que vous n'avez pas suivis).",
    fallback: { soi: 2, text: "Personne n'est plus âgé que vous ! Le doyen de la soirée mérite bien 2 cannes." },
  },
  {
    id: "c12", type: "cible", rule: "plusJeune", cible: 1, soi: 0,
    text: "Glissez 1 canne en douce à une personne plus jeune que vous. C'est ce que font les bons matantes et mononcles.",
    fallback: { soi: 1, text: "Vous êtes la plus jeune personne de la partie ! On vous gâte : 1 canne." },
  },
  {
    id: "c13", type: "cible", rule: "nimporte", cible: -3, soi: 0,
    text: "Vous avez surpris quelqu'un en train de piger dans les cadeaux sous le sapin. Dénoncez cette personne : elle perd 3 cannes.",
  },
  {
    id: "c14", type: "cible", rule: "nimporte", cible: -1, soi: 2,
    text: "Vous trouvez le meilleur siège près du foyer. Choisissez la personne que vous délogez : elle perd 1 canne, vous en gagnez 2.",
  },

  // ---------- Dilemmes (résultat différent d'une fois à l'autre) ----------
  {
    id: "ch1", type: "choix", text: "Vous avez faim ! Poutine ou salade ?",
    options: [
      { label: "Poutine", outcomes: [
        { delta: 2, text: "Le fromage fait squick-squick. Bonheur total !" },
        { delta: -2, text: "Trois poutines plus tard, vous dormez sur le divan pendant l'ouverture des cadeaux." },
      ] },
      { label: "Salade", outcomes: [
        { delta: 2, text: "Vous vous sentez léger comme un flocon. Excellent choix !" },
        { delta: -2, text: "Vous étiez d'humeur maussade : la poutine vous aurait fait du bien." },
      ] },
    ],
  },
  {
    id: "ch2", type: "choix", text: "Le Père Noël est coincé dans la cheminée ! Que faites-vous ?",
    options: [
      { label: "Je tire sur ses bottes", outcomes: [
        { delta: 2, text: "Pop ! Il sort comme un bouchon de champagne et vous remercie." },
        { delta: -1, text: "Vous restez avec une botte dans les mains. Elle sent très, très fort." },
      ] },
      { label: "J'allume le foyer", outcomes: [
        { delta: 1, text: "Il ressort à la vitesse de l'éclair, mais avec le sourire. Ho ho ho !" },
        { delta: -2, text: "Il a le derrière roussi et vous inscrit sur la liste des tannants." },
      ] },
    ],
  },
  {
    id: "ch3", type: "choix", text: "Il est 23 h 59. Vous ouvrez un cadeau tout de suite ou vous attendez minuit ?",
    options: [
      { label: "Je l'ouvre !", outcomes: [
        { delta: 2, text: "Personne ne vous a vu. Mission accomplie !" },
        { delta: -2, text: "Toute la famille vous a vu. Honte éternelle." },
      ] },
      { label: "J'attends", outcomes: [
        { delta: 1, text: "La patience est récompensée." },
        { delta: -1, text: "Pendant que vous attendiez, quelqu'un a mangé tous les chocolats." },
      ] },
    ],
  },
  {
    id: "ch4", type: "choix", text: "Pour le réveillon : chandail de Noël quétaine ou tenue chic ?",
    options: [
      { label: "Chandail quétaine", outcomes: [
        { delta: 3, text: "Vous remportez le concours du chandail le plus laid !" },
        { delta: -1, text: "Personne d'autre n'en porte un. Malaise." },
      ] },
      { label: "Tenue chic", outcomes: [
        { delta: 2, text: "Vous êtes la vedette de la soirée." },
        { delta: -2, text: "Vous renversez de la sauce aux canneberges sur votre chemise blanche." },
      ] },
    ],
  },
  {
    id: "ch5", type: "choix", text: "Les rennes sont fatigués. Lequel prenez-vous pour la tournée ?",
    options: [
      { label: "Rodolphe", outcomes: [
        { delta: 2, text: "Son nez guide le traîneau dans la tempête. Livraison réussie !" },
        { delta: -1, text: "Son nez a sauté. On ne voit plus rien. Vous atterrissez à Rimouski." },
      ] },
      { label: "Tornade", outcomes: [
        { delta: 2, text: "Il file comme le vent. Record de vitesse !" },
        { delta: -2, text: "Il file comme le vent… dans la mauvaise direction." },
      ] },
    ],
  },
  {
    id: "ch6", type: "choix", text: "Au buffet : tourtière ou dinde ?",
    options: [
      { label: "Tourtière", outcomes: [
        { delta: 2, text: "La meilleure tourtière au monde. Vous en reprenez trois fois." },
        { delta: -1, text: "Elle est encore gelée au milieu." },
      ] },
      { label: "Dinde", outcomes: [
        { delta: 2, text: "Dorée, juteuse, parfaite." },
        { delta: -1, text: "Sèche comme le désert. Vous buvez trois verres d'eau." },
      ] },
    ],
  },
  {
    id: "ch7", type: "choix", text: "Il neige à plein ciel. Qu'est-ce que vous faites ?",
    options: [
      { label: "Un bonhomme de neige", outcomes: [
        { delta: 2, text: "Votre bonhomme est magnifique. Il a même une carotte bio pour nez." },
        { delta: -2, text: "Toute la neige du toit vous tombe sur la tête." },
      ] },
      { label: "Je reste en dedans", outcomes: [
        { delta: 1, text: "Chocolat chaud, doudou et film de Noël. Le bonheur." },
        { delta: -1, text: "Finalement, vous êtes de corvée de vaisselle." },
      ] },
    ],
  },
  {
    id: "ch8", type: "choix", text: "Échange de cadeaux : la grosse boîte ou la petite ?",
    options: [
      { label: "La grosse", outcomes: [
        { delta: 3, text: "Une machine à pop-corn ! Le gros lot." },
        { delta: -1, text: "Une boîte dans une boîte dans une boîte… avec une paire de bas." },
      ] },
      { label: "La petite", outcomes: [
        { delta: 3, text: "Une carte-cadeau généreuse. Petite, mais puissante !" },
        { delta: -1, text: "Un porte-clés en forme de sapin. Merci… je suppose." },
      ] },
    ],
  },

  {
    id: "ch9", type: "choix", text: "La tourtière est prête, mais il reste une place au four. Vous ajoutez les pâtés à la viande ou la tarte au sucre ?",
    options: [
      { label: "Pâtés à la viande", outcomes: [
        { delta: 2, text: "Ils sont parfaits. Mononcle vous demande la recette." },
        { delta: -2, text: "Vous les oubliez dans le four. On les retrouve le 26." },
      ] },
      { label: "Tarte au sucre", outcomes: [
        { delta: 3, text: "Elle est tellement bonne que tout le monde vous pardonne vos péchés de l'année." },
        { delta: -1, text: "Trop sucrée. Même pour une tarte au sucre. Il fallait le faire." },
      ] },
    ],
  },
  {
    id: "ch10", type: "choix", text: "C'est le temps des photos de famille. Où vous placez-vous ?",
    options: [
      { label: "En avant", outcomes: [
        { delta: 2, text: "Vous êtes magnifique. Cette photo ira sur le frigo pendant 10 ans." },
        { delta: -2, text: "Vous aviez les yeux fermés sur les 47 photos." },
      ] },
      { label: "Caché en arrière", outcomes: [
        { delta: 1, text: "Stratégie parfaite : on ne voit que votre tuque. Mystérieux et photogénique !" },
        { delta: -1, text: "Personne ne s'est rendu compte que vous n'étiez pas sur la photo." },
      ] },
    ],
  },
  {
    id: "ch11", type: "choix", text: "Une partie de cartes s'organise. Vous jouez ou vous regardez ?",
    options: [
      { label: "Je joue !", outcomes: [
        { delta: 3, text: "Vous ramassez tous les sous noirs de la table. Grand Chelem !" },
        { delta: -2, text: "Vous avez joué en équipe avec mononcle. Il vous en veut encore." },
      ] },
      { label: "Je regarde", outcomes: [
        { delta: 1, text: "Vous donnez des conseils à tout le monde. Ils sont même bons." },
        { delta: -1, text: "On vous a confié la tâche de compter les points. Vous vous êtes trompé." },
      ] },
    ],
  },
  {
    id: "ch12", type: "choix", text: "Il est 2 h du matin. Vous partez ou vous restez pour le dernier café ?",
    options: [
      { label: "Je pars", outcomes: [
        { delta: 2, text: "Vous arrivez frais et dispos au brunch du 25. Respect." },
        { delta: -1, text: "Votre auto est prise derrière cinq autres autos. Vous restez finalement." },
      ] },
      { label: "Je reste", outcomes: [
        { delta: 2, text: "C'est là que les meilleures histoires de famille sortent. Ça valait la peine !" },
        { delta: -2, text: "Le café était un décaféiné. Vous vous endormez dans le vestibule." },
      ] },
    ],
  },
  {
    id: "ch13", type: "choix", text: "Vous devez emballer un cadeau en 2 minutes. Papier ou sac cadeau ?",
    options: [
      { label: "Papier", outcomes: [
        { delta: 2, text: "Coins parfaits, ruban frisé. Vous êtes un artiste." },
        { delta: -2, text: "Il manque 5 cm de papier. Vous complétez avec une page de circulaire." },
      ] },
      { label: "Sac cadeau", outcomes: [
        { delta: 1, text: "Rapide, efficace, élégant. Le sac de l'an passé fait encore la job." },
        { delta: -1, text: "Il y avait encore l'étiquette « Pour vous, de Ginette » de l'année dernière." },
      ] },
    ],
  },
  {
    id: "ch14", type: "choix", text: "Vous entendez du bruit sur le toit la nuit de Noël. Que faites-vous ?",
    options: [
      { label: "Je vais voir", outcomes: [
        { delta: 3, text: "C'est bien le Père Noël ! Il vous signe un autographe." },
        { delta: -2, text: "C'est un raton laveur. Il garde votre tuque." },
      ] },
      { label: "Je fais semblant de dormir", outcomes: [
        { delta: 2, text: "Bonne décision : le Père Noël ne livre qu'aux enfants qui dorment." },
        { delta: -1, text: "Vous ronflez tellement fort que les rennes ont eu peur." },
      ] },
    ],
  },

  // ---------- Préféreriez-vous… ----------
  {
    id: "p1", type: "prefere", text: "Préféreriez-vous vous faire chatouiller pour le reste de votre vie, ou avoir le hoquet pour le reste de votre vie ?",
    options: [
      { label: "Me faire chatouiller", outcomes: [
        { delta: 2, text: "Votre rire est tellement contagieux qu'il suscite la générosité des gens. Voici 2 cannes !" },
        { delta: -2, text: "Vous riez si fort que vous échappez vos cannes partout. 2 de perdues !" },
      ] },
      { label: "Avoir le hoquet", outcomes: [
        { delta: 2, text: "Votre hoquet donne le rythme parfait aux chansons de Noël. Le band vous engage : 2 cannes." },
        { delta: -1, text: "Hic ! Une canne vous a glissé des mains à chaque hoquet. Il en manque une." },
      ] },
    ],
  },
  {
    id: "p2", type: "prefere", text: "Préféreriez-vous manger de la dinde à tous les repas pendant un an, ou ne plus jamais manger de dessert des Fêtes ?",
    options: [
      { label: "Dinde à l'année", outcomes: [
        { delta: 2, text: "Vous devenez l'expert mondial de la dinde. Les restaurants s'arrachent vos conseils : 2 cannes." },
        { delta: -2, text: "Au mois de mars, vous commencez à glouglouter. Ça inquiète votre entourage." },
      ] },
      { label: "Plus de dessert", outcomes: [
        { delta: 1, text: "Votre dentiste vous envoie une carte de remerciement… avec une canne dedans." },
        { delta: -2, text: "Vous fixez la bûche avec tellement d'envie que tout le monde est mal à l'aise." },
      ] },
    ],
  },
  {
    id: "p3", type: "prefere", text: "Préféreriez-vous être un lutin du Père Noël, ou un renne du Père Noël ?",
    options: [
      { label: "Un lutin", outcomes: [
        { delta: 2, text: "Vous fabriquez des jouets plus vite que tout le monde. Employé du mois : 2 cannes !" },
        { delta: -1, text: "Vous vous êtes collé les doigts avec le fusil à colle. Pause forcée." },
      ] },
      { label: "Un renne", outcomes: [
        { delta: 3, text: "Vous volez au-dessus du monde entier en une nuit. Prime de kilométrage : 3 cannes !" },
        { delta: -2, text: "On vous place en arrière du traîneau. La vue n'est pas belle et ça sent le renne." },
      ] },
    ],
  },
  {
    id: "p4", type: "prefere", text: "Préféreriez-vous chanter tous vos messages en chanson de Noël, ou parler seulement en rimes jusqu'au jour de l'An ?",
    options: [
      { label: "Tout chanter", outcomes: [
        { delta: 2, text: "Votre version de « Je suis allé à l'épicerie » sur l'air de « Vive le vent » fait fureur. 2 cannes !" },
        { delta: -2, text: "Après trois jours, plus personne ne répond à vos appels. Même pas votre mère." },
      ] },
      { label: "Parler en rimes", outcomes: [
        { delta: 2, text: "Vous êtes un poète né, on vous donne deux cannes, c'est mérité !" },
        { delta: -1, text: "Rien ne rime avec « tourtière » à part « cimetière ». Malaise au souper." },
      ] },
    ],
  },
  {
    id: "p5", type: "prefere", text: "Préféreriez-vous avoir le nez rouge et lumineux de Rodolphe, ou la barbe du Père Noël ?",
    options: [
      { label: "Le nez de Rodolphe", outcomes: [
        { delta: 2, text: "Vous servez de lampe de poche pendant la panne de courant. Héros de la soirée : 2 cannes." },
        { delta: -2, text: "Vous êtes incapable de jouer à la cachette. On vous trouve à chaque fois." },
      ] },
      { label: "La barbe du Père Noël", outcomes: [
        { delta: 2, text: "Les enfants du centre commercial vous offrent leurs biscuits. Et 2 cannes." },
        { delta: -2, text: "La sauce à spaghetti reste prise dedans jusqu'au printemps." },
      ] },
    ],
  },
  {
    id: "p6", type: "prefere", text: "Préféreriez-vous recevoir 100 paires de bas, ou un seul chandail de Noël qui joue de la musique sans arrêt ?",
    options: [
      { label: "100 paires de bas", outcomes: [
        { delta: 2, text: "Vous n'aurez plus jamais froid aux pieds. Ni vos petits-enfants. 2 cannes !" },
        { delta: -1, text: "Aucune paire n'est pareille. Vous passez le 26 décembre à les trier." },
      ] },
      { label: "Le chandail musical", outcomes: [
        { delta: 3, text: "Vous devenez une vedette TikTok. Les commanditaires vous envoient 3 cannes." },
        { delta: -2, text: "Il n'y a pas de bouton pour l'éteindre. Vous dormez dans le garage." },
      ] },
    ],
  },
  {
    id: "p7", type: "prefere", text: "Préféreriez-vous passer Noël sur une plage au soleil, ou dans un chalet perdu dans la neige ?",
    options: [
      { label: "À la plage", outcomes: [
        { delta: 2, text: "Vous faites un bonhomme de sable avec une tuque. Original ! 2 cannes." },
        { delta: -2, text: "Un coup de soleil en forme de bonnet de Père Noël. Les photos sont gênantes." },
      ] },
      { label: "Au chalet", outcomes: [
        { delta: 2, text: "Feu de foyer, chocolat chaud, pas de réseau. Le bonheur ! 2 cannes." },
        { delta: -1, text: "La neige bloque la porte. Vous sortez par la fenêtre de la salle de bain." },
      ] },
    ],
  },
  {
    id: "p8", type: "prefere", text: "Préféreriez-vous devoir démêler toutes les lumières de Noël du quartier, ou emballer tous les cadeaux de la famille ?",
    options: [
      { label: "Démêler les lumières", outcomes: [
        { delta: 3, text: "Vous trouvez la technique secrète. La NASA vous appelle : 3 cannes !" },
        { delta: -2, text: "Vous êtes maintenant emmêlé dedans. Les voisins vous ont décoré." },
      ] },
      { label: "Emballer les cadeaux", outcomes: [
        { delta: 2, text: "Vous découvrez tous les cadeaux en avance. Avantage stratégique : 2 cannes." },
        { delta: -2, text: "Vous vous êtes emballé vous-même avec le dernier cadeau. Ça a pris une heure avant qu'on vous trouve." },
      ] },
    ],
  },
  {
    id: "p9", type: "prefere", text: "Préféreriez-vous avoir toujours de la neige dans vos bottes, ou toujours les lunettes embuées en entrant quelque part ?",
    options: [
      { label: "Neige dans les bottes", outcomes: [
        { delta: 1, text: "Vos pieds sont toujours frais. Vous ne savez pas pourquoi, mais ça vaut 1 canne." },
        { delta: -2, text: "Squish, squish, squish. Tout le monde vous entend arriver." },
      ] },
      { label: "Lunettes embuées", outcomes: [
        { delta: 2, text: "Dans la brume, vous serrez la main du Père Noël. Ou du portemanteau. Dans le doute : 2 cannes." },
        { delta: -1, text: "Vous avez embrassé le mauvais cousin en arrivant. Oups." },
      ] },
    ],
  },
  {
    id: "p10", type: "prefere", text: "Préféreriez-vous pouvoir parler aux animaux du réveillon (chien, chat, dinde…), ou pouvoir arrêter le temps pendant le souper ?",
    options: [
      { label: "Parler aux animaux", outcomes: [
        { delta: 2, text: "Le chien vous révèle qui a mangé le dernier biscuit. Ces informations valent 2 cannes." },
        { delta: -2, text: "La dinde a beaucoup de choses à vous reprocher. Le souper devient gênant." },
      ] },
      { label: "Arrêter le temps", outcomes: [
        { delta: 3, text: "Vous prenez trois portions de dessert pendant que tout le monde est figé. 3 cannes !" },
        { delta: -1, text: "Vous oubliez comment repartir le temps. Le souper refroidit." },
      ] },
    ],
  },
  {
    id: "p11", type: "prefere", text: "Préféreriez-vous que vos cadeaux soient toujours trop grands, ou toujours trop petits ?",
    options: [
      { label: "Trop grands", outcomes: [
        { delta: 2, text: "Votre chandail géant sert aussi de couverture. Deux pour un : 2 cannes !" },
        { delta: -1, text: "Vos nouvelles pantoufles sont si grandes que vous déboulez l'escalier." },
      ] },
      { label: "Trop petits", outcomes: [
        { delta: 2, text: "Tout vous va… à vos neveux. Vous êtes leur personne préférée : 2 cannes." },
        { delta: -2, text: "Vous avez forcé pour mettre la tuque. Elle est maintenant soudée à votre tête." },
      ] },
    ],
  },
  {
    id: "p12", type: "prefere", text: "Préféreriez-vous être pogné dans un ascenseur avec un Père Noël qui fait des blagues plates, ou avec un lutin qui chante faux ?",
    options: [
      { label: "Le Père Noël", outcomes: [
        { delta: 2, text: "Ses blagues sont tellement plates que vous riez quand même. Il vous donne 2 cannes pour vous remercier." },
        { delta: -2, text: "Il raconte celle du renne qui entre dans un bar… 14 fois. Vous perdez 2 cannes et un peu de dignité." },
      ] },
      { label: "Le lutin chanteur", outcomes: [
        { delta: 2, text: "Vous chantez avec lui. En harmonie. C'est magnifique ! 2 cannes." },
        { delta: -1, text: "Il connaît les 12 couplets de « Les douze jours de Noël ». Il les chante tous." },
      ] },
    ],
  },
  {
    id: "p13", type: "prefere", text: "Préféreriez-vous ne manger que des cannes de Noël pendant une semaine, ou ne plus jamais en manger ?",
    options: [
      { label: "Une semaine de cannes", outcomes: [
        { delta: 3, text: "Vous avez maintenant l'haleine la plus fraîche du Québec. 3 cannes en prime !" },
        { delta: -2, text: "Au jour 3, vous voyez des rayures rouges et blanches partout. Vous en perdez 2 en chemin." },
      ] },
      { label: "Plus jamais", outcomes: [
        { delta: 1, text: "Vous les gardez donc toutes pour le jeu. Malin ! 1 canne." },
        { delta: -2, text: "Le Festival de Cannes vous retire 2 cannes pour manque d'enthousiasme." },
      ] },
    ],
  },
  {
    id: "p14", type: "prefere", text: "Préféreriez-vous être réveillé à 5 h le matin de Noël par des enfants excités, ou par le chien qui veut sortir dans la tempête ?",
    options: [
      { label: "Les enfants", outcomes: [
        { delta: 2, text: "Leurs cris de joie valent toutes les grasses matinées du monde. 2 cannes !" },
        { delta: -1, text: "Ils ont tout déballé… y compris vos cadeaux." },
      ] },
      { label: "Le chien", outcomes: [
        { delta: 2, text: "Vous voyez le plus beau lever de soleil sur la neige. Le chien vous remercie : 2 cannes." },
        { delta: -2, text: "Le chien a vu un écureuil. Vous avez fait le tour du quartier en pantoufles." },
      ] },
    ],
  },

  // ---------- Aveux (sur l'honneur !) ----------
  {
    id: "a1", type: "aveu", text: "Avez-vous déjà fait brûler une dinde (ou n'importe quel plat des Fêtes) ?",
    oui: { redraw: true, text: "Ça sent encore le brûlé d'ici ! Pigez une autre carte pour vous faire pardonner." },
    non: { delta: 1, text: "Un vrai chef ! Vous gagnez 1 canne." },
  },
  {
    id: "a2", type: "aveu", text: "Avez-vous déjà offert un cadeau que vous aviez vous-même reçu ?",
    oui: { delta: -1, text: "Recycler, c'est écologique… mais c'est 1 canne de moins quand même." },
    non: { delta: 1, text: "Honnêteté récompensée : 1 canne." },
  },
  {
    id: "a3", type: "aveu", text: "Avez-vous déjà ouvert un cadeau en cachette avant Noël, puis refermé l'emballage ?",
    oui: { delta: -2, text: "Petit coquin ! Vous perdez 2 cannes." },
    non: { delta: 1, text: "Le Père Noël vous croit… pour l'instant. 1 canne." },
  },
  {
    id: "a4", type: "aveu", text: "Avez-vous déjà chanté une chanson de Noël avant le 1er décembre ?",
    oui: { delta: 2, text: "Ça, c'est l'esprit des Fêtes ! 2 cannes." },
    non: { delta: -1, text: "Un petit côté Grinch, peut-être ? 1 canne de moins. Il n'est jamais trop tard pour fredonner." },
  },
  {
    id: "a5", type: "aveu", text: "Avez-vous déjà fait semblant d'aimer un cadeau ?",
    oui: { redraw: true, text: "Quel talent d'acteur ! Pigez une autre carte." },
    non: { delta: 1, text: "Vraiment ? Même les bas ? Bon, on vous croit. 1 canne." },
  },
  {
    id: "a6", type: "aveu", text: "Avez-vous déjà mangé le biscuit laissé pour le Père Noël ?",
    oui: { delta: -2, text: "Le Père Noël avait faim et il est fâché ! 2 cannes de moins." },
    non: { delta: 2, text: "Le Père Noël vous remercie pour la collation. 2 cannes !" },
  },
  {
    id: "a7", type: "aveu", text: "Avez-vous déjà emballé un cadeau dans du papier journal ou un sac d'épicerie ?",
    oui: { redraw: true, text: "Débrouillard ! Pigez une autre carte." },
    non: { delta: 1, text: "Emballage de luxe : 1 canne." },
  },
  {
    id: "a8", type: "aveu", text: "Avez-vous déjà oublié un cadeau caché… pour le retrouver l'été suivant ?",
    oui: { delta: 2, text: "Noël en juillet ! 2 cannes." },
    non: { delta: 1, text: "Une mémoire d'éléphant. 1 canne." },
  },

  {
    id: "a9", type: "aveu", text: "Avez-vous déjà mangé des chocolats du calendrier de l'Avent en avance ?",
    oui: { delta: -1, text: "Le 24 décembre est arrivé le 3 chez vous. 1 canne de moins." },
    non: { delta: 2, text: "Une discipline de moine ! 2 cannes." },
  },
  {
    id: "a10", type: "aveu", text: "Avez-vous déjà fait semblant de dormir pour éviter de faire la vaisselle ?",
    oui: { redraw: true, text: "Technique éprouvée. Réveillez-vous et pigez une autre carte !" },
    non: { delta: 1, text: "Un modèle pour la famille. 1 canne." },
  },
  {
    id: "a11", type: "aveu", text: "Avez-vous déjà laissé vos décorations de Noël en place jusqu'en mars (ou plus tard) ?",
    oui: { delta: 2, text: "L'esprit de Noël 365 jours par année ! 2 cannes." },
    non: { delta: 1, text: "Rangé le 2 janvier ? Efficace. 1 canne." },
  },
  {
    id: "a12", type: "aveu", text: "Avez-vous déjà oublié le nom de quelqu'un pendant un party de famille ?",
    oui: { delta: -1, text: "« Salut… toi ! » Classique. 1 canne de moins." },
    non: { delta: 2, text: "Une mémoire d'éléphant ! 2 cannes." },
  },
  {
    id: "a13", type: "aveu", text: "Avez-vous déjà acheté un cadeau pour vous-même en magasinant pour les autres ?",
    oui: { redraw: true, text: "Un pour toi, un pour moi… Pigez une autre carte !" },
    non: { delta: 1, text: "Quel altruisme ! 1 canne." },
  },
  {
    id: "a14", type: "aveu", text: "Avez-vous déjà regardé le même film de Noël plus de 5 fois ?",
    oui: { delta: 2, text: "Vous connaissez les répliques par cœur. 2 cannes, champion !" },
    non: { delta: -1, text: "Pas encore ? Il vous reste quelques jours pour vous rattraper. 1 canne de moins." },
  },

  // ---------- Pour tout le monde ----------
  { id: "t1", type: "tous", delta: -1, text: "Le Grinch passe en douce et vole 1 canne à tout le monde !" },
  { id: "t2", type: "tous", delta: 1, text: "Miracle de Noël ! Tout le monde reçoit 1 canne." },
  { id: "t3", type: "tous", delta: 1, text: "Tout le monde chante « Vive le vent » en chœur. Le Père Noël est ému : 1 canne pour chacun !" },
  { id: "t4", type: "tous", delta: -1, text: "Panne de courant ! Dans le noir, tout le monde échappe 1 canne." },
  { id: "t5", type: "tous", delta: 2, text: "Le Père Noël passe en avance et vide sa poche de cannes sur la table. 2 cannes pour tout le monde !" },
  { id: "t6", type: "tous", delta: -1, text: "Quelqu'un a laissé la porte ouverte et toutes les cannes sont gelées. Tout le monde en perd 1." },
  { id: "t7", type: "tous", delta: 1, text: "Toast général ! Levez votre verre : 1 canne pour chacun." },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
