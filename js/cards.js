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
//   aveu  : question Oui/Non sur l'honneur. Un effet peut être { redraw: true } (repiger).
//   tous  : effet sur tous les joueurs.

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
    non: { delta: 0, text: "Il n'est jamais trop tard pour commencer. Rien ne change." },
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

  // ---------- Pour tout le monde ----------
  { id: "t1", type: "tous", delta: -1, text: "Le Grinch passe en douce et vole 1 canne à tout le monde !" },
  { id: "t2", type: "tous", delta: 1, text: "Miracle de Noël ! Tout le monde reçoit 1 canne." },
  { id: "t3", type: "tous", delta: 1, text: "Tout le monde chante « Vive le vent » en chœur. Le Père Noël est ému : 1 canne pour chacun !" },
  { id: "t4", type: "tous", delta: -1, text: "Panne de courant ! Dans le noir, tout le monde échappe 1 canne." },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));
