// Logique du jeu, sans dépendance à Firebase ni au DOM.
// Chaque fonction *Updates reçoit l'état de la partie (room) et retourne un objet
// de mises à jour multi-chemins, relatif à rooms/{CODE}, prêt pour update().
// `ts` est la valeur d'horodatage à écrire (serverTimestamp() en production).

import { CARDS, CARD_BY_ID } from "./cards.js";

export const SUBSTITUTE_DELAY_MS = 20000;
export const MAX_ROUNDS = 10;
export const MIN_SCORE = -3; // doit correspondre à database.rules.json

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function playerCount(room) {
  return Object.keys(room.players || {}).length;
}

// En prolongation, `order` ne contient que les meneurs à égalité et chacun joue une fois.
export function totalTurns(room) {
  const n = room.order ? room.order.length : 0;
  return room.overtime ? n : (room.rounds || 1) * n;
}

export function currentRound(room) {
  const n = room.order ? room.order.length : 1;
  return Math.floor((room.turn?.index || 0) / n) + 1;
}

export function isLastTurn(room) {
  return (room.turn?.index ?? 0) + 1 >= totalTurns(room);
}

// Dernière ronde (si la partie en compte au moins 2) et prolongation : tout compte double.
export function multiplier(room) {
  if (room.overtime) return 2;
  return (room.rounds || 1) >= 2 && currentRound(room) === room.rounds ? 2 : 1;
}

// Joueurs à égalité au premier rang (liste vide s'il y a un seul meneur).
export function tiedLeaders(room) {
  const ps = rankedPlayers(room);
  const top = ps.filter((p) => p.rank === 1);
  return top.length >= 2 ? top.map((p) => p.id) : [];
}

export function eligibleTargets(room, actorUid, rule) {
  const players = room.players || {};
  const me = players[actorUid];
  return Object.entries(players)
    .filter(([id, p]) => {
      if (id === actorUid) return false;
      if (rule === "plusJeune") return p.age < me.age;
      if (rule === "plusVieux") return p.age > me.age;
      return true;
    })
    .map(([id]) => id);
}

function logKey(rnd) {
  return `${Date.now()}_${Math.floor(rnd() * 1e6).toString().padStart(6, "0")}`;
}

// Applique des variations de score (sans descendre sous MIN_SCORE) et met à jour les stats.
// Retourne les variations réellement appliquées.
function applyDeltas(room, u, raw) {
  const actual = {};
  for (const [id, d] of Object.entries(raw)) {
    const p = room.players?.[id];
    if (!p || !d) continue;
    const old = p.score || 0;
    const next = Math.max(MIN_SCORE, old + d);
    const real = next - old;
    if (!real) continue;
    actual[id] = real;
    u[`players/${id}/score`] = next;
    const st = p.stats || {};
    if (real > 0) u[`players/${id}/stats/gained`] = (st.gained || 0) + real;
    else u[`players/${id}/stats/lost`] = (st.lost || 0) - real;
  }
  return actual;
}

// Petite image affichée avec le résultat, tirée une fois pour que tout le monde voie la même.
const EMOJIS = {
  redraw: ["🔁", "🃏", "🙈"],
  up: ["🎉", "🥳", "🤩", "🙌", "✨", "🍪", "🎊", "😎"],
  bigUp: ["🤑", "🏆", "🚀", "💰", "👑"],
  down: ["😱", "🙀", "😬", "🤦", "💸", "😭", "🫠"],
  mixed: ["😈", "🤝", "🎭", "⚔️", "🎯"],
  none: ["🤷", "😐"],
};

function pickEmoji(actual, player, redraw, rnd) {
  const vals = Object.values(actual);
  let pool;
  if (redraw) pool = EMOJIS.redraw;
  else if (!vals.length) pool = EMOJIS.none;
  else if (vals.length > 1 && vals.some((d) => d > 0) && vals.some((d) => d < 0)) pool = EMOJIS.mixed;
  else {
    const d = actual[player] ?? vals[0];
    pool = d >= 4 ? EMOJIS.bigUp : d > 0 ? EMOJIS.up : EMOJIS.down;
  }
  return pool[Math.floor(rnd() * pool.length)];
}

const scaleDeltas = (deltas, m) => Object.fromEntries(Object.entries(deltas).map(([id, d]) => [id, d * m]));

// `deltas` sont les valeurs de la carte ; on y applique le multiplicateur de la ronde
// (sauf si scaled: true, quand l'appelant l'a déjà fait).
function resolve(room, u, card, { resultText = "", deltas = {}, extra = {}, scaled = false, ts, rnd }) {
  const actual = applyDeltas(room, u, scaled ? deltas : scaleDeltas(deltas, multiplier(room)));
  const emoji = pickEmoji(actual, room.turn.uid, extra.redraw, rnd);
  u.current = { cardId: card.id, phase: "result", resultText, deltas: actual, emoji, ...extra };
  u[`log/${logKey(rnd)}`] = { player: room.turn.uid, type: card.type, deltas: actual, at: ts };
  return u;
}

export function drawUpdates(room, ts, rnd = Math.random) {
  const used = room.used || {};
  let pool = CARDS.filter((c) => !used[c.id]);
  const resetDeck = pool.length === 0;
  if (resetDeck) pool = CARDS;
  const card = pool[Math.floor(rnd() * pool.length)];

  const u = { "turn/activity": ts };
  if (resetDeck) u.used = { [card.id]: true };
  else u[`used/${card.id}`] = true;

  const player = room.turn.uid;
  switch (card.type) {
    case "gain":
      return resolve(room, u, card, { deltas: { [player]: card.delta }, ts, rnd });
    case "tous": {
      const deltas = Object.fromEntries(Object.keys(room.players).map((id) => [id, card.delta]));
      return resolve(room, u, card, { deltas, ts, rnd });
    }
    case "cible": {
      const targets = eligibleTargets(room, player, card.rule);
      if (targets.length === 0) {
        const fb = card.fallback || { soi: 0, text: "Personne à viser ! Rien ne se passe." };
        return resolve(room, u, card, { resultText: fb.text, deltas: { [player]: fb.soi }, ts, rnd });
      }
      u.current = { cardId: card.id, phase: "target", targets };
      return u;
    }
    default: // choix, prefere, aveu
      u.current = { cardId: card.id, phase: "question" };
      return u;
  }
}

export function chooseUpdates(room, choiceIndex, ts, rnd = Math.random) {
  const card = CARD_BY_ID[room.current.cardId];
  const player = room.turn.uid;
  const u = { "turn/activity": ts };
  if (card.type === "choix" || card.type === "prefere") {
    const option = card.options[choiceIndex];
    const outcome = option.outcomes[Math.floor(rnd() * option.outcomes.length)];
    return resolve(room, u, card, {
      resultText: `${option.label} : ${outcome.text}`,
      deltas: { [player]: outcome.delta },
      extra: { choice: choiceIndex },
      ts, rnd,
    });
  }
  // aveu : 0 = oui, 1 = non
  const effect = choiceIndex === 0 ? card.oui : card.non;
  return resolve(room, u, card, {
    resultText: `${choiceIndex === 0 ? "Oui" : "Non"} : ${effect.text}`,
    deltas: effect.redraw ? {} : { [player]: effect.delta || 0 },
    extra: { choice: choiceIndex, redraw: !!effect.redraw },
    ts, rnd,
  });
}

export function targetUpdates(room, targetUid, ts, rnd = Math.random) {
  const card = CARD_BY_ID[room.current.cardId];
  const player = room.turn.uid;
  const target = room.players[targetUid];
  const u = { "turn/activity": ts };
  const m = multiplier(room);
  const cible = card.cible * m;
  let soi = (card.soi || 0) * m;
  // Un vol ne rapporte que ce que la cible perd vraiment (elle ne descend pas sous MIN_SCORE).
  if (cible < 0 && soi > 0) {
    const old = target.score || 0;
    soi = Math.min(soi, old - Math.max(MIN_SCORE, old + cible));
  }
  const deltas = { [targetUid]: cible };
  if (soi) deltas[player] = soi;

  const tStats = target.stats || {};
  u[`players/${targetUid}/stats/targeted`] = (tStats.targeted || 0) + 1;
  if (cible > 0) {
    const pStats = room.players[player].stats || {};
    u[`players/${player}/stats/given`] = (pStats.given || 0) + cible;
  }
  return resolve(room, u, card, { deltas, scaled: true, extra: { target: targetUid }, ts, rnd });
}

export function nextUpdates(room, ts, rnd = Math.random) {
  const index = room.turn.index + 1;
  if (index >= totalTurns(room)) {
    const tied = tiedLeaders(room);
    if (!tied.length) return { status: "done", current: null, "turn/activity": ts };
    // Égalité au premier rang : prolongation, chaque meneur rejoue une fois.
    const order = shuffle(tied, rnd);
    return {
      overtime: (room.overtime || 0) + 1,
      order,
      turn: { index: 0, uid: order[0], activity: ts },
      current: null,
    };
  }
  return {
    turn: { index, uid: room.order[index % room.order.length], activity: ts },
    current: null,
  };
}

export function substituteUpdates(uid, ts) {
  return { "turn/sub": uid, "turn/activity": ts };
}

function resetScores(room, u) {
  for (const id of Object.keys(room.players || {})) {
    u[`players/${id}/score`] = 0;
    u[`players/${id}/stats`] = null;
  }
}

export function startUpdates(room, ts, rnd = Math.random) {
  const order = shuffle(Object.keys(room.players), rnd);
  const u = {
    status: "playing",
    order,
    turn: { index: 0, uid: order[0], activity: ts },
    current: null,
    overtime: null,
    used: null,
    log: null,
  };
  resetScores(room, u);
  return u;
}

export function restartUpdates(room) {
  const u = { status: "lobby", order: null, turn: null, current: null, overtime: null, used: null, log: null };
  resetScores(room, u);
  return u;
}

export function rankedPlayers(room) {
  const list = Object.entries(room.players || {})
    .map(([id, p]) => ({ id, ...p, score: p.score || 0, stats: p.stats || {} }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, "fr"));
  let rank = 0;
  list.forEach((p, i) => {
    if (i === 0 || p.score !== list[i - 1].score) rank = i + 1;
    p.rank = rank;
  });
  return list;
}

const cannes = (n) => `${n} canne${n > 1 ? "s" : ""}`;

// Prix humoristiques de fin de partie.
export function awards(room) {
  const ps = rankedPlayers(room);
  const best = (key) => {
    let b = null;
    for (const p of ps) if ((p.stats[key] || 0) > 0 && (!b || p.stats[key] > b.stats[key])) b = p;
    return b;
  };
  const out = [];
  const lucky = best("gained");
  if (lucky) out.push({ icon: "🍀", title: "Trèfle à quatre feuilles", who: lucky.name, why: `${cannes(lucky.stats.gained)} gagnée${lucky.stats.gained > 1 ? "s" : ""} en cours de partie` });
  const unlucky = best("lost");
  if (unlucky) out.push({ icon: "🍋", title: "Prix citron du plus malchanceux", who: unlucky.name, why: `${cannes(unlucky.stats.lost)} perdue${unlucky.stats.lost > 1 ? "s" : ""} en cours de route` });
  const target = best("targeted");
  if (target) out.push({ icon: "🎯", title: "Cible préférée", who: target.name, why: `prise pour cible ${target.stats.targeted} fois` });
  const generous = best("given");
  if (generous) out.push({ icon: "💝", title: "Cœur sur la main", who: generous.name, why: `${cannes(generous.stats.given)} offerte${generous.stats.given > 1 ? "s" : ""}` });
  if (ps.length >= 3) {
    const last = ps[ps.length - 1];
    out.push({ icon: "🐢", title: "Lanterne rouge", who: last.name, why: "il y a toujours l'an prochain !" });
  }
  return out;
}
