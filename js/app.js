import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInAnonymously, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getDatabase, ref, onValue, set, get, update, remove, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";
import { firebaseConfig } from "./firebase-config.js";
import { CARD_BY_ID } from "./cards.js";
import * as G from "./game.js";

const fbApp = initializeApp(firebaseConfig);
const auth = getAuth(fbApp);
const db = getDatabase(fbApp);

const params = new URLSearchParams(location.search);
const S = {
  uid: null,
  code: (params.get("partie") || "").toUpperCase() || null,
  tv: params.get("ecran") === "1",
  room: undefined, // undefined = chargement, null = introuvable
  offset: 0,
  error: "",
  busy: false,
  unsub: null,
  confettiDone: false,
  hostOk: false, // cet appareil a entré le mot de passe d'hôte
  showHostLogin: false,
  showTvQr: false, // l'hôte affiche le code QR de l'écran télé
  animated: new Set(), // animations déjà jouées (voir render)
  muted: localStorage.getItem("muet") === "1",
};

const $app = document.getElementById("app");
const roomRef = (path = "") => ref(db, `rooms/${S.code}${path ? "/" + path : ""}`);
const serverNow = () => Date.now() + S.offset;
const joinUrl = (code) => `${location.origin}${location.pathname}?partie=${code}`;

// ---------- Utilitaires d'affichage ----------

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const CANNE = `<svg class="canne" viewBox="0 0 24 34" aria-hidden="true"><path d="M8 31V11a6 6 0 0 1 12 0v3" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round"/><path d="M8 31V11a6 6 0 0 1 12 0v3" fill="none" stroke="#d62828" stroke-width="5.5" stroke-dasharray="3.2 3.2"/></svg>`;

const KIND = {
  gain: { icon: "🎁", label: "Surprise !" },
  cible: { icon: "🎯", label: "À vous de viser" },
  choix: { icon: "🤔", label: "Dilemme" },
  prefere: { icon: "🤷", label: "Préféreriez-vous…" },
  aveu: { icon: "🙊", label: "Aveu sur l'honneur" },
  tous: { icon: "🌟", label: "Pour tout le monde" },
};

// Identifie la carte en cours, pour ne jouer son animation qu'une fois.
const cardKey = (room) => `${room.overtime || 0}-${room.turn?.index}-${room.current?.cardId}-${Object.keys(room.used || {}).length}`;

const nameOf = (id) => S.room?.players?.[id]?.name ?? "Lutin disparu";
const num = (n) => (n < 0 ? `−${-n}` : `${n}`);

function deltaChips(deltas) {
  const entries = Object.entries(deltas || {});
  if (!entries.length) return `<span class="chip chip-zero">Aucun changement</span>`;
  return entries
    .map(([id, d]) => `<span class="chip ${d > 0 ? "chip-plus" : "chip-minus"}">${esc(nameOf(id))} ${d > 0 ? "+" : "−"}${Math.abs(d)} ${CANNE}</span>`)
    .join("");
}

function qrSvg(text, cell = 5, alt = "Code QR pour rejoindre la partie") {
  if (typeof qrcode === "undefined") return "";
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag(cell, 2, alt);
}

function roles(room) {
  const t = room.turn || {};
  const isHost = room.hostUid === S.uid;
  const isPlayer = !!room.players?.[S.uid];
  const isTurn = !S.tv && t.uid === S.uid;
  const isSub = !S.tv && !isTurn && t.sub === S.uid;
  const idle = serverNow() - (t.activity || 0) > G.SUBSTITUTE_DELAY_MS;
  const canSub = !S.tv && !isTurn && !isSub && (isHost || (isPlayer && idle));
  return { isHost, isPlayer, isTurn, isSub, canSub, acting: isTurn || isSub };
}

// ---------- Vues ----------

function view() {
  if (!S.uid) return loading("Connexion au pôle Nord…");
  if (!S.code) return homeView();
  if (S.room === undefined) return loading("Recherche de la partie…");
  if (S.room === null) return notFoundView();
  if (S.tv) return tvView(S.room);
  if (S.room.status === "lobby") return lobbyView(S.room);
  if (S.room.status === "playing") return gameView(S.room);
  return endView(S.room);
}

const loading = (msg) => `<div class="center"><div class="spinner">🎄</div><p>${esc(msg)}</p></div>`;

const errorBox = () => (S.error ? `<div class="error" data-action="dismiss">${esc(S.error)} <small>(toucher pour fermer)</small></div>` : "");

function titleBlock(small = false) {
  return `<header class="title ${small ? "title-small" : ""}">
    <h1>${CANNE}Le Festival de Cannes${CANNE}</h1>
    ${small ? "" : `<p class="subtitle">Le jeu le plus sucré du réveillon</p>`}
  </header>`;
}

function homeView() {
  return `${titleBlock()}${errorBox()}
  <section class="panel">
    <h2>Rejoindre une partie</h2>
    <form data-form="join" class="row">
      <input id="joinCode" data-keep class="code-input" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters" required>
      <button class="btn">Entrer</button>
    </form>
    <p class="hint">Ou scannez le code QR affiché par l'hôte.</p>
  </section>
  ${hostPanel()}`;
}

function hostPanel() {
  if (S.hostOk) {
    return `<section class="panel panel-quiet">
      <h2>Vous êtes l'hôte 👑</h2>
      <button class="btn btn-gold" data-action="create">Créer une nouvelle partie</button>
    </section>`;
  }
  if (!S.showHostLogin) return `<button class="btn-link" data-action="hostlogin">👑 Je suis l'hôte</button>`;
  return `<section class="panel panel-quiet">
    <h2>Mot de passe de l'hôte</h2>
    <form data-form="hostlogin" class="row">
      <input id="hostPw" data-keep type="password" autocomplete="current-password" placeholder="Mot de passe" required>
      <button class="btn">OK</button>
    </form>
    <p class="hint">Seul l'hôte peut créer une partie. Les invités n'ont qu'à scanner le code QR.</p>
  </section>`;
}

const HOW_TO = `<section class="panel howto">
  <h2>Comment jouer ?</h2>
  <ul>
    <li>🎯 <b>Le but :</b> avoir le plus de cannes de Noël à la fin de la partie.</li>
    <li>🎅 Chacun son tour, dans un ordre tiré au hasard, on <b>pige une carte</b> sur son téléphone.</li>
    <li>🎁 La carte fait gagner ou perdre des cannes. Parfois, il faut faire un choix, avouer quelque chose… ou viser un autre joueur !</li>
    <li>⚡ <b>Dernière ronde :</b> tout compte double !</li>
    <li>🤝 Égalité au premier rang à la fin ? Une <b>prolongation</b> départage les meneurs.</li>
    <li>🥶 Attention : on peut descendre jusqu'à −3 cannes.</li>
  </ul>
</section>`;

function notFoundView() {
  return `${titleBlock()}<section class="panel"><h2>Partie introuvable 😕</h2>
    <p>Aucune partie ne porte le code <b>${esc(S.code)}</b>. Vérifiez le code auprès de l'hôte.</p>
    <button class="btn" data-action="home">Retour à l'accueil</button></section>`;
}

function registerForm(room, isHost) {
  return `<section class="panel">
    <h2>${isHost ? "Vous jouez aussi ?" : "Inscrivez-vous !"}</h2>
    <form data-form="register" class="stack">
      <label>Votre nom ou nom de lutin
        <input id="regName" data-keep maxlength="20" required autocomplete="off" placeholder="Ex. : Lutin Farceur">
      </label>
      <label>Votre âge
        <input id="regAge" data-keep type="number" inputmode="numeric" min="1" max="120" required placeholder="Ex. : 42">
      </label>
      <button class="btn btn-gold">Je joue !</button>
    </form>
  </section>`;
}

function playerList(room, { kick = false } = {}) {
  const ps = Object.entries(room.players || {}).sort((a, b) => (a[1].joinedAt || 0) - (b[1].joinedAt || 0));
  if (!ps.length) return `<p class="hint">Personne encore… Faites scanner le code QR !</p>`;
  return `<ul class="players">${ps
    .map(([id, p]) => `<li class="${id === S.uid ? "me" : ""}"><span>🧝 ${esc(p.name)} <small>${p.age} ans</small></span>${
      kick && id !== S.uid ? `<button class="btn-x" data-action="kick" data-value="${id}" aria-label="Retirer">✕</button>` : ""
    }</li>`)
    .join("")}</ul>`;
}

function invitePanel(room, big = false) {
  const url = joinUrl(S.code);
  return `<section class="panel invite">
    <div class="qr">${qrSvg(url, big ? 8 : 5)}</div>
    <div>
      <p>Code de la partie</p>
      <div class="code">${esc(S.code)}</div>
      <p class="hint url">${esc(url.replace(/^https?:\/\//, ""))}</p>
    </div>
  </section>`;
}

// Réservé à l'hôte : code QR à scanner avec l'appareil branché à la télé.
function tvPanel() {
  const url = `${joinUrl(S.code)}&ecran=1`;
  if (!S.showTvQr) {
    return `<p class="center-text"><button class="btn-link" data-action="tvqr">📺 Afficher l'écran télé sur un autre appareil</button></p>`;
  }
  return `<section class="panel invite tv-qr">
    <div class="qr">${qrSvg(url, 4, "Code QR de l'écran télé")}</div>
    <div>
      <h2>📺 Écran télé</h2>
      <p>Scannez ce code avec l'ordi, la tablette ou le téléphone branché à la télé. Il affichera la partie en grand, sans pouvoir jouer.</p>
      <p class="hint url">${esc(url.replace(/^https?:\/\//, ""))}</p>
      <p class="hint"><a href="${esc(url)}" target="_blank" rel="noopener">Ouvrir sur cet appareil</a> · <button class="btn-link" data-action="tvqr">Masquer</button></p>
    </div>
  </section>`;
}

function lobbyView(room) {
  const { isHost, isPlayer } = roles(room);
  const n = G.playerCount(room);
  let h = titleBlock(true) + errorBox();
  if (isHost) {
    h += invitePanel(room);
    h += `<section class="panel">
      <h2>Réglages de l'hôte</h2>
      <label class="row-label">Nombre de rondes
        <select id="rounds" data-change="rounds">${Array.from({ length: G.MAX_ROUNDS }, (_, i) => i + 1)
          .map((r) => `<option value="${r}" ${r === room.rounds ? "selected" : ""}>${r}</option>`)
          .join("")}</select>
      </label>
      <p class="hint">${n} joueur${n > 1 ? "s" : ""} × ${room.rounds} ronde${room.rounds > 1 ? "s" : ""} = ${n * room.rounds} tours</p>
      <button class="btn btn-gold btn-big" data-action="start" ${n < 2 ? "disabled" : ""}>${n < 2 ? "Il faut au moins 2 joueurs" : "🎅 Lancer la partie !"}</button>
    </section>`;
    h += tvPanel();
  }
  if (!isPlayer) h += registerForm(room, isHost);
  else if (!isHost) h += `<section class="panel"><p class="big-msg">C'est noté, ${esc(room.players[S.uid].name)} ! 🎉</p><p class="hint">En attente que l'hôte lance la partie…</p></section>`;
  h += `<section class="panel"><h2>Joueurs inscrits (${n})</h2>${playerList(room, { kick: isHost })}</section>`;
  h += HOW_TO;
  if (!isHost && isPlayer) h += invitePanel(room);
  return h;
}

function cardArea(room, r) {
  const cur = room.current;
  const turnName = esc(nameOf(room.turn.uid));
  const subBtn = r.canSub
    ? `<button class="btn-link" data-action="sub">${r.isHost ? "👑 " : "⏰ "}Jouer à la place de ${turnName}</button>`
    : "";
  const subNote = r.isSub ? `<p class="sub-note">Vous jouez à la place de ${turnName}</p>` : "";

  if (!cur) {
    if (r.acting) return `${subNote}<button class="btn-draw" data-action="draw" ${S.busy ? "disabled" : ""}><span class="gift">🎁</span>Piger une carte</button>`;
    return `<div class="waiting"><span class="gift wobble">🎁</span><p>${turnName} s'apprête à piger une carte…</p></div>${subBtn}`;
  }

  const card = CARD_BY_ID[cur.cardId];
  const k = KIND[card.type];
  const key = cardKey(room);
  const x2 = G.multiplier(room) > 1 ? `<span class="x2">×2</span>` : "";
  let h = `${subNote}<article class="game-card type-${card.type}" data-anim="card-${key}">
    <div class="kind">${k.icon} ${k.label}</div>${x2}
    <p class="card-text">${esc(card.text)}</p>`;

  if (cur.phase === "question") {
    const labels = card.options ? card.options.map((o) => o.label) : ["Oui, je l'avoue", "Non, jamais !"];
    h += r.acting
      ? `<div class="choices">${labels.map((l, i) => `<button class="btn" data-action="choose" data-value="${i}" ${S.busy ? "disabled" : ""}>${esc(l)}</button>`).join("")}</div>`
      : `<p class="thinking">${turnName} réfléchit… 🤔</p>`;
  } else if (cur.phase === "target") {
    h += r.acting
      ? `<div class="choices">${(cur.targets || []).map((id) => `<button class="btn btn-target" data-action="target" data-value="${id}" ${S.busy ? "disabled" : ""}>🧝 ${esc(nameOf(id))}</button>`).join("")}</div>`
      : `<p class="thinking">${turnName} choisit sa cible… 😈</p>`;
  } else {
    h += `<div class="result" data-anim="res-${key}">`;
    if (cur.emoji) h += `<div class="result-emoji">${esc(cur.emoji)}</div>`;
    if (cur.resultText) h += `<p class="result-text">${esc(cur.resultText)}</p>`;
    h += `<div class="chips">${deltaChips(cur.deltas)}</div></div>`;
    if (r.acting) {
      const last = G.isLastTurn(room);
      const label = cur.redraw ? "🎁 Piger une autre carte" : !last ? "Joueur suivant ➜" : G.tiedLeaders(room).length ? "⚡ Égalité ! Prolongation" : "🏆 Voir le podium";
      h += `<button class="btn btn-gold btn-big" data-action="${cur.redraw ? "draw" : "next"}" ${S.busy ? "disabled" : ""}>${label}</button>`;
    }
  }
  h += `</article>`;
  if (!r.acting) h += subBtn;
  return h;
}

function leaderboard(room, big = false) {
  const turnUid = room.status === "playing" ? room.turn?.uid : null;
  const medal = (rank) => ["🥇", "🥈", "🥉"][rank - 1] || `${rank}.`;
  return `<section class="panel leaderboard ${big ? "big" : ""}"><h2>Classement</h2><ol>${G.rankedPlayers(room)
    .map((p) => `<li class="${p.id === S.uid && !S.tv ? "me" : ""} ${p.id === turnUid ? "turn" : ""}">
      <span class="rank">${medal(p.rank)}</span>
      <span class="pname">${esc(p.name)}${p.id === turnUid ? " 🎅" : ""}</span>
      <span class="score ${p.score < 0 ? "neg" : ""}">${num(p.score)} ${CANNE}</span></li>`)
    .join("")}</ol></section>`;
}

function logPanel(room) {
  const entries = Object.entries(room.log || {}).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-5).reverse();
  if (!entries.length) return "";
  return `<section class="panel log"><h2>Derniers tours</h2><ul>${entries
    .map(([, e]) => `<li><span>${KIND[e.type]?.icon || "🎁"} ${esc(nameOf(e.player))}</span><span class="chips">${deltaChips(e.deltas)}</span></li>`)
    .join("")}</ul></section>`;
}

function turnBanner(room, r) {
  const name = esc(nameOf(room.turn.uid));
  const msg = r.isTurn ? `C'est votre tour, ${name} !` : `C'est le tour de <b>${name}</b>`;
  const ronde = room.overtime ? `⚡ Prolongation${room.overtime > 1 ? ` no ${room.overtime}` : ""}` : `Ronde ${G.currentRound(room)} / ${room.rounds}`;
  let special = "";
  if (room.overtime) {
    const names = room.order.map((id) => esc(nameOf(id)));
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} et ${names.at(-1)}` : names[0];
    special = `<div class="double">🤝 Égalité au premier rang ! Prolongation entre ${list}. Tout compte double !</div>`;
  } else if (G.multiplier(room) > 1) {
    special = `<div class="double">⚡ Dernière ronde : tout compte double !</div>`;
  }
  return `<div class="topbar"><span>${ronde}</span><span>Partie ${esc(S.code)}</span></div>
    <div class="turn-banner ${r.isTurn ? "mine" : ""}">🎅 ${msg}</div>${special}`;
}

function gameView(room) {
  const r = roles(room);
  let h = turnBanner(room, r) + errorBox();
  h += `<section class="stage">${cardArea(room, r)}</section>`;
  if (!room.overtime && room.turn.index === 0 && !room.current) h += HOW_TO;
  if (!r.isPlayer) h += `<p class="hint center-text">Vous regardez la partie en spectateur.</p>`;
  h += leaderboard(room) + logPanel(room);
  if (r.isHost) h += tvPanel();
  if (r.isHost) h += `<p class="center-text"><button class="btn-link danger" data-action="endnow">Terminer la partie maintenant</button></p>`;
  return h;
}

function podium(room) {
  const ps = G.rankedPlayers(room);
  const top = [ps[1], ps[0], ps[2]];
  return `<div class="podium">${top
    .map((p, i) => (p ? `<div class="step step-${[2, 1, 3][i]}"><div class="pname">${esc(p.name)}</div><div class="score">${num(p.score)} ${CANNE}</div><div class="block">${["🥈", "🥇", "🥉"][i]}</div></div>` : `<div class="step"></div>`))
    .join("")}</div>`;
}

function awardsPanel(room) {
  const list = G.awards(room);
  if (!list.length) return "";
  return `<section class="panel awards"><h2>Prix spéciaux</h2><ul>${list
    .map((a) => `<li><span class="aicon">${a.icon}</span><div><b>${esc(a.title)}</b><br>${esc(a.who)} <small>— ${esc(a.why)}</small></div></li>`)
    .join("")}</ul></section>`;
}

function endView(room) {
  const { isHost } = roles(room);
  const winner = G.rankedPlayers(room)[0];
  let h = titleBlock(true) + errorBox();
  h += `<section class="panel end"><h2>🏆 Bravo ${esc(winner?.name || "")} !</h2>${podium(room)}</section>`;
  h += awardsPanel(room) + leaderboard(room);
  if (isHost) {
    h += `<section class="panel"><button class="btn btn-gold btn-big" data-action="restart">🔁 Rejouer avec les mêmes joueurs</button>
      <button class="btn-link" data-action="home">Créer une toute nouvelle partie</button></section>`;
  }
  return h;
}

function tvView(room) {
  if (room.status === "lobby") {
    return `<div class="tv">${titleBlock()}<div class="tv-grid">${invitePanel(room, true)}
      <section class="panel"><h2>Joueurs inscrits (${G.playerCount(room)})</h2>${playerList(room)}</section></div>${HOW_TO}</div>`;
  }
  if (room.status === "playing") {
    const r = roles(room);
    return `<div class="tv">${turnBanner(room, r)}<div class="tv-grid">
      <section class="stage">${cardArea(room, r)}</section>${leaderboard(room, true)}</div></div>`;
  }
  return `<div class="tv">${titleBlock(true)}<div class="tv-grid">
    <section class="panel end"><h2>🏆 Bravo ${esc(G.rankedPlayers(room)[0]?.name || "")} !</h2>${podium(room)}</section>
    ${awardsPanel(room)}</div></div>`;
}

// ---------- Rendu ----------

let lastHtml = "";
function render() {
  const html = view() + (S.tv || S.code ? `<button class="sound-toggle" data-action="mute" aria-label="${S.muted ? "Activer le son" : "Couper le son"}">${S.muted ? "🔇" : "🔊"}</button>` : "");
  if (html !== lastHtml) {
    const saved = {};
    $app.querySelectorAll("input[data-keep]").forEach((i) => (saved[i.id] = i.value));
    const focusId = document.activeElement?.id;
    $app.innerHTML = html;
    lastHtml = html;
    for (const [id, v] of Object.entries(saved)) {
      const el = document.getElementById(id);
      if (el) el.value = v;
    }
    if (focusId) document.getElementById(focusId)?.focus();
    // Le DOM est reconstruit à chaque changement : on n'anime qu'à la première apparition.
    $app.querySelectorAll("[data-anim]").forEach((el) => {
      if (S.animated.has(el.dataset.anim)) return;
      S.animated.add(el.dataset.anim);
      el.classList.add("pop");
    });
  }
  if (S.room?.status === "done") {
    if (!S.confettiDone) {
      S.confettiDone = true;
      confetti();
    }
  } else S.confettiDone = false;
}

// ---------- Actions ----------

// Erreur dont le message s'adresse directement au joueur.
class UserError extends Error {}

function friendlyError(err) {
  const msg = String(err?.message || err);
  if (err instanceof UserError) return msg;
  if (/permission/i.test(msg)) return "Action refusée : ce n'est peut-être plus votre tour.";
  if (/network|offline/i.test(msg)) return "Problème de connexion Internet. Réessayez.";
  return "Oups ! " + msg;
}

async function run(fn) {
  if (S.busy) return;
  S.busy = true;
  S.error = "";
  render();
  try {
    await fn();
  } catch (err) {
    console.error(err);
    S.error = friendlyError(err);
  } finally {
    S.busy = false;
    render();
  }
}

function openRoom(code) {
  S.code = code;
  S.room = undefined;
  history.replaceState(null, "", `?partie=${code}${S.tv ? "&ecran=1" : ""}`);
  if (S.unsub) S.unsub();
  S.unsub = onValue(
    roomRef(),
    (snap) => {
      const prev = S.room;
      S.room = snap.val();
      soundsFor(prev, S.room);
      render();
    },
    (err) => {
      S.error = friendlyError(err);
      render();
    },
  );
  render();
}

const CODE_LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ";
const randomCode = () => Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join("");

const ACTIONS = {
  mute: () => {
    S.muted = !S.muted;
    localStorage.setItem("muet", S.muted ? "1" : "0");
    if (!S.muted) Sound.play("up");
    render();
  },
  tvqr: () => {
    S.showTvQr = !S.showTvQr;
    render();
  },
  hostlogin: () => {
    S.showHostLogin = true;
    render();
    document.getElementById("hostPw")?.focus();
  },
  dismiss: () => {
    S.error = "";
    render();
  },
  home: () => {
    location.href = location.pathname;
  },
  create: () =>
    run(async () => {
      let code;
      for (let i = 0; i < 10; i++) {
        code = randomCode();
        if (!(await get(ref(db, `rooms/${code}/hostUid`))).exists()) break;
      }
      try {
        await set(ref(db, `rooms/${code}`), { hostUid: S.uid, status: "lobby", rounds: 3, createdAt: serverTimestamp() });
      } catch (err) {
        if (!/permission/i.test(String(err?.message))) throw err;
        S.hostOk = false;
        S.showHostLogin = true;
        throw new UserError("Le mot de passe de l'hôte a changé. Entrez-le de nouveau.");
      }
      openRoom(code);
    }),
  kick: (id) => run(() => remove(roomRef(`players/${id}`))),
  start: () => run(() => update(roomRef(), G.startUpdates(S.room, serverTimestamp()))),
  draw: () => run(() => update(roomRef(), G.drawUpdates(S.room, serverTimestamp()))),
  choose: (v) => run(() => update(roomRef(), G.chooseUpdates(S.room, Number(v), serverTimestamp()))),
  target: (id) => run(() => update(roomRef(), G.targetUpdates(S.room, id, serverTimestamp()))),
  next: () => run(() => update(roomRef(), G.nextUpdates(S.room, serverTimestamp()))),
  sub: () => run(() => update(roomRef(), G.substituteUpdates(S.uid, serverTimestamp()))),
  endnow: () => {
    if (confirm("Terminer la partie maintenant et afficher le podium ?")) run(() => update(roomRef(), { status: "done", current: null }));
  },
  restart: () => run(() => update(roomRef(), G.restartUpdates(S.room))),
};

const FORMS = {
  hostlogin: (f) =>
    run(async () => {
      const pw = f.hostPw.value;
      try {
        await set(ref(db, `hosts/${S.uid}`), pw);
      } catch (err) {
        if (/permission/i.test(String(err?.message))) throw new UserError("Mot de passe incorrect.");
        throw err;
      }
      S.hostOk = true;
      S.showHostLogin = false;
    }),
  join: (f) => {
    const code = f.joinCode.value.trim().toUpperCase();
    if (code.length === 4) openRoom(code);
  },
  register: (f) =>
    run(async () => {
      const name = f.regName.value.trim().slice(0, 20);
      const age = Math.round(Number(f.regAge.value));
      if (!name || !(age >= 1 && age <= 120)) throw new UserError("Entrez un nom et un âge valides.");
      await set(roomRef(`players/${S.uid}`), { name, age, score: 0, joinedAt: serverTimestamp() });
    }),
};

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-action]");
  if (el && !el.disabled) ACTIONS[el.dataset.action]?.(el.dataset.value);
});
document.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-form]");
  if (!f) return;
  e.preventDefault();
  FORMS[f.dataset.form]?.(f);
});
document.addEventListener("change", (e) => {
  if (e.target.dataset.change === "rounds") run(() => update(roomRef(), { rounds: Number(e.target.value) }));
});

// ---------- Sons (discrets, synthétisés : aucun fichier à charger) ----------

const Sound = {
  ctx: null,
  unlock() {
    // Les navigateurs exigent un geste de l'utilisateur avant de jouer un son.
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx?.state === "suspended") this.ctx.resume();
  },
  note(freq, start, dur, { type = "sine", vol = 0.07 } = {}) {
    const c = this.ctx;
    const t = c.currentTime + start;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  },
  play(name) {
    if (S.muted || !this.ctx || this.ctx.state !== "running") return;
    const seq = {
      draw: [[1319, 0, 0.12], [1760, 0.07, 0.18]],
      up: [[523, 0, 0.15], [659, 0.09, 0.15], [784, 0.18, 0.3]],
      down: [[392, 0, 0.2, "triangle"], [311, 0.16, 0.4, "triangle"]],
      turn: [[880, 0, 0.5], [1320, 0, 0.5, "sine", 0.03]],
      end: [[523, 0, 0.15], [659, 0.12, 0.15], [784, 0.24, 0.15], [1047, 0.36, 0.6]],
    }[name];
    for (const [f, t, d, type, vol] of seq || []) this.note(f, t, d, { type, vol });
  },
};
["pointerdown", "keydown"].forEach((ev) => document.addEventListener(ev, () => Sound.unlock(), { capture: true }));

function soundsFor(prev, room) {
  if (!prev || !room) return; // pas de son au chargement de la page
  if (prev.status !== "done" && room.status === "done") return Sound.play("end");
  if (room.status !== "playing") return;
  const cur = room.current;
  const pcur = prev.current;
  if (cur?.phase === "result" && !(pcur?.phase === "result" && pcur.cardId === cur.cardId)) {
    const vals = Object.values(cur.deltas || {});
    const mine = cur.deltas?.[room.turn.uid];
    const good = mine !== undefined ? mine > 0 : vals.some((d) => d > 0);
    return Sound.play(cur.redraw ? "draw" : good ? "up" : "down");
  }
  if (cur && cur.cardId !== pcur?.cardId) return Sound.play("draw");
  const newTurn = prev.turn?.index !== room.turn?.index || prev.overtime !== room.overtime || prev.status !== "playing";
  if (newTurn && room.turn?.uid === S.uid && !S.tv) Sound.play("turn");
}

// ---------- Confettis ----------

function confetti() {
  const c = document.createElement("canvas");
  c.className = "confetti";
  document.body.appendChild(c);
  const ctx = c.getContext("2d");
  const W = (c.width = innerWidth);
  const H = (c.height = innerHeight);
  const colors = ["#d62828", "#f7b801", "#2a9d8f", "#ffffff", "#e76f51"];
  const bits = Array.from({ length: 160 }, () => ({
    x: Math.random() * W, y: -20 - Math.random() * H, s: 6 + Math.random() * 6,
    vy: 2 + Math.random() * 3, vx: -1 + Math.random() * 2, a: Math.random() * 6, va: -0.2 + Math.random() * 0.4,
    color: colors[Math.floor(Math.random() * colors.length)],
  }));
  const t0 = performance.now();
  (function frame(t) {
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.x += b.vx; b.y += b.vy; b.a += b.va;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.a);
      ctx.fillStyle = b.color; ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      ctx.restore();
    }
    if (t - t0 < 6000) requestAnimationFrame(frame);
    else c.remove();
  })(t0);
}

// ---------- Démarrage ----------

onValue(ref(db, ".info/serverTimeOffset"), (s) => (S.offset = s.val() || 0));
setInterval(() => S.room?.status === "playing" && render(), 1000);

onAuthStateChanged(auth, (user) => {
  if (!user) return;
  S.uid = user.uid;
  get(ref(db, `hosts/${user.uid}`))
    .then((snap) => {
      S.hostOk = snap.exists();
      render();
    })
    .catch(() => {});
  if (S.code && !S.unsub) openRoom(S.code);
  else render();
});
signInAnonymously(auth).catch((err) => {
  S.error = friendlyError(err);
  render();
});
render();
