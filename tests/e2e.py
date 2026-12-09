"""Test de bout en bout : pilote Chromium sans fenêtre avec plusieurs joueurs isolés
(chaque joueur a son propre contexte de navigation, donc sa propre identité Firebase).

ATTENTION : ce test utilise la VRAIE base Firebase du jeu. Chaque exécution crée une partie.

Prérequis : chromium, et le module Python `websockets` (déjà installé sur la machine).
Le mot de passe de l'hôte est lu dans la variable d'environnement JEU_MDP_HOTE, ou à défaut
dans le fichier tests/.mdp-hote (ignoré par git).

Usage :
    python3 tests/e2e.py <scenario> [url] [dossier_captures]
    scenario : home | e2e | secu
    url      : par défaut http://localhost:8765/ (lancer d'abord python3 -m http.server 8765)
               ou https://pdaigle1974.github.io/jeu-de-noel/ pour tester le site en ligne
    captures : par défaut un dossier temporaire (affiché à la fin)

    home : la page d'accueil s'affiche.
    e2e  : partie complète (3 joueurs + écran télé, 2 rondes) jusqu'au podium.
    secu : vérifie que les règles Firebase refusent les écritures de triche.
"""
import asyncio, base64, json, os, shutil, subprocess, sys, tempfile, time
import urllib.request
import websockets

FB = "https://www.gstatic.com/firebasejs/10.12.2"


def host_password():
    pw = os.environ.get("JEU_MDP_HOTE")
    if not pw:
        f = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".mdp-hote")
        if os.path.exists(f):
            pw = open(f, encoding="utf-8").read().strip()
    if not pw:
        sys.exit("Mot de passe de l'hôte introuvable : définir JEU_MDP_HOTE ou créer tests/.mdp-hote")
    return pw
PORT = 9333


class Browser:
    def __init__(self, ws):
        self.ws, self.n, self.pending, self.exceptions = ws, 0, {}, []

    async def reader(self):
        async for msg in self.ws:
            m = json.loads(msg)
            if "id" in m and m["id"] in self.pending:
                self.pending.pop(m["id"]).set_result(m)
            elif m.get("method") == "Runtime.exceptionThrown":
                self.exceptions.append(m["params"]["exceptionDetails"])

    async def send(self, method, params=None, session=None):
        self.n += 1
        fut = asyncio.get_event_loop().create_future()
        self.pending[self.n] = fut
        msg = {"id": self.n, "method": method, "params": params or {}}
        if session:
            msg["sessionId"] = session
        await self.ws.send(json.dumps(msg))
        r = await asyncio.wait_for(fut, 30)
        if "error" in r:
            raise RuntimeError(f"{method}: {r['error']}")
        return r.get("result", {})


class Page:
    def __init__(self, b, session, name, shots):
        self.b, self.s, self.name, self.shots = b, session, name, shots

    async def js(self, expr):
        r = await self.b.send("Runtime.evaluate", {"expression": expr, "awaitPromise": True, "returnByValue": True}, self.s)
        if "exceptionDetails" in r:
            raise RuntimeError(f"[{self.name}] {r['exceptionDetails']}")
        return r["result"].get("value")

    async def has(self, selector):
        return await self.js(f"!!document.querySelector({json.dumps(selector)})")

    async def wait(self, expr, timeout=20):
        t0 = time.time()
        while time.time() - t0 < timeout:
            try:
                if await self.js(expr):
                    return
            except RuntimeError:
                pass
            await asyncio.sleep(0.3)
        text = await self.js("document.getElementById('app')?.innerText")
        raise TimeoutError(f"[{self.name}] attente échouée : {expr}\n--- écran ---\n{text}")

    async def wait_text(self, text, timeout=20):
        await self.wait(f"document.body.innerText.includes({json.dumps(text)})", timeout)

    async def click(self, selector):
        sel = json.dumps(selector)
        await self.wait(f"!!document.querySelector({sel}) && !document.querySelector({sel}).disabled")
        await self.js(f"document.querySelector({sel}).click()")

    async def fill(self, selector, value):
        sel = json.dumps(selector)
        await self.wait(f"!!document.querySelector({sel})")
        await self.js(f"document.querySelector({sel}).value = {json.dumps(str(value))}")

    async def shot(self, fname):
        r = await self.b.send("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": True}, self.s)
        with open(os.path.join(self.shots, fname), "wb") as f:
            f.write(base64.b64decode(r["data"]))


class Ctx:
    def __init__(self, b, base, shots):
        self.b, self.base, self.shots = b, base, shots

    async def page(self, query, name, w=420, h=860):
        b = self.b
        ctx = (await b.send("Target.createBrowserContext"))["browserContextId"]
        tid = (await b.send("Target.createTarget", {"url": "about:blank", "browserContextId": ctx}))["targetId"]
        s = (await b.send("Target.attachToTarget", {"targetId": tid, "flatten": True}))["sessionId"]
        await b.send("Runtime.enable", {}, s)
        await b.send("Page.enable", {}, s)
        await b.send("Emulation.setDeviceMetricsOverride", {"width": w, "height": h, "deviceScaleFactor": 1, "mobile": w < 600}, s)
        await b.send("Page.navigate", {"url": self.base + query}, s)
        return Page(b, s, name, self.shots)

    async def setup_game(self, players, host_plays=True):
        """Crée une partie, inscrit les joueurs. Retourne (code, hôte, [pages des joueurs])."""
        host = await self.page("", "hôte")
        await host.click("[data-action=hostlogin]")
        await host.fill("#hostPw", host_password())
        await host.click("form[data-form=hostlogin] button")
        await host.click("[data-action=create]")
        await host.wait("location.search.includes('partie=')")
        code = await host.js("new URLSearchParams(location.search).get('partie')")
        pages = []
        if host_plays:
            name, age = players[0]
            await host.fill("#regName", name)
            await host.fill("#regAge", age)
            await host.click("form[data-form=register] button")
            await host.wait_text("Joueurs inscrits (1)")
            host.name = name
            pages.append(host)
            players = players[1:]
        for name, age in players:
            p = await self.page(f"?partie={code}", name)
            await p.fill("#regName", name)
            await p.fill("#regAge", age)
            await p.click("form[data-form=register] button")
            await p.wait_text("En attente")
            pages.append(p)
        await host.wait_text(f"Joueurs inscrits ({len(pages)})")
        return code, host, pages


async def scenario_home(c):
    p = await c.page("", "accueil")
    await p.wait_text("Rejoindre une partie")
    await p.wait("!!document.querySelector('[data-action=hostlogin]')")
    assert not await p.has("[data-action=create]"), "un invité voit le bouton Créer"
    await p.shot("accueil.png")
    await p.click("[data-action=hostlogin]")
    await p.fill("#hostPw", "mauvais-mot-de-passe")
    await p.click("form[data-form=hostlogin] button")
    await p.wait_text("Mot de passe incorrect")
    await p.shot("accueil_mdp.png")
    print("Accueil OK (mauvais mot de passe refusé)")


async def scenario_e2e(c):
    code, host, players = await c.setup_game([("Pascal", 52), ("Mamie", 78), ("Léo", 9)])
    print("Partie créée :", code)
    tv = await c.page(f"?partie={code}&ecran=1", "télé", 1280, 800)
    await tv.wait_text("Joueurs inscrits (3)")
    await host.shot("salle_hote.png")
    await tv.shot("tele_salle.png")
    await host.click("[data-action=tvqr]")
    await host.wait("!!document.querySelector('.tv-qr svg')")
    href = await host.js("document.querySelector('.tv-qr a').getAttribute('href')")
    assert href.endswith(f"?partie={code}&ecran=1"), href
    await host.js("document.querySelector('.tv-qr').scrollIntoView()")
    await host.shot("salle_hote_qr_tele.png")
    await host.click(".tv-qr [data-action=tvqr]")
    await host.wait("!document.querySelector('.tv-qr')")

    await host.js("(() => { const s = document.getElementById('rounds'); s.value = '2'; s.dispatchEvent(new Event('change', {bubbles: true})); })()")
    await host.wait_text("3 joueurs × 2 rondes")
    await host.click("[data-action=start]")
    for p in players:
        await p.wait_text("Ronde 1 / 2")
    print("Partie lancée")

    for turn in range(20):  # 6 tours, plus une prolongation éventuelle
        await asyncio.sleep(0.8)
        if await players[0].js("document.body.innerText.includes('Bravo')"):
            break
        with_button = [p for p in players if await p.has("[data-action=draw]")]
        assert len(with_button) == 1, f"tour {turn + 1} : {len(with_button)} joueurs ont le bouton Piger (attendu : 1)"
        active = with_button[0]
        await active.click("[data-action=draw]")
        for _ in range(10):
            await asyncio.sleep(0.6)
            if await active.has("[data-action=choose]"):
                await active.click("[data-action=choose]")
            elif await active.has("[data-action=target]"):
                await active.click("[data-action=target]")
            elif await active.has("[data-action=draw]"):  # carte « repiger »
                await active.click("[data-action=draw]")
            elif await active.has("[data-action=next]"):
                if turn in (1, 5):
                    await active.shot(f"joueur_actif_{turn}.png")
                    await next(p for p in players if p is not active).shot(f"joueur_spectateur_{turn}.png")
                    await tv.shot(f"tele_partie_{turn}.png")
                await active.click("[data-action=next]")
                break
        else:
            raise RuntimeError(f"tour {turn + 1} bloqué")
        print(f"Tour {turn + 1} joué par {active.name}")

    for p in players:
        await p.wait_text("Bravo")
    await asyncio.sleep(1)
    await host.shot("fin_hote.png")
    await tv.shot("tele_fin.png")
    print("Fin de partie OK")


async def scenario_secu(c):
    code, host, players = await c.setup_game([("Mamie", 78), ("Léo", 9)], host_plays=False)
    await host.click("[data-action=start]")
    for p in players:
        await p.wait_text("Ronde 1")
    attempt = f"""(async (path, val) => {{
      const {{ getApp }} = await import('{FB}/firebase-app.js');
      const {{ getDatabase, ref, set }} = await import('{FB}/firebase-database.js');
      try {{ await set(ref(getDatabase(getApp()), 'rooms/{code}/' + path), val); return true; }} catch (e) {{ return false; }}
    }})"""
    failures = []
    for p in players:
        active = await p.has("[data-action=draw]")
        uid = await p.js(f"(async () => (await import('{FB}/firebase-auth.js')).getAuth().currentUser.uid)()")
        # (chemin, valeur, accepté attendu pour le joueur actif) — un joueur en attente doit toujours être refusé.
        cases = [
            (f"players/{uid}/score", 99, True),
            (f"players/{uid}/score", -4, False),
            ("overtime", 5, False),
            (f"hosts/{uid}", "devine", False),
            ("current", {"cardId": "g3", "phase": "result"}, True),
            ("status", "lobby", False),
            ("turn/sub", uid, True),
            ("hostUid", uid, False),
        ]
        for path, val, ok_if_active in cases:
            accepted = await p.js(f"({attempt})({json.dumps(path)}, {json.dumps(val)})")
            expected = ok_if_active and active
            label = "actif" if active else "en attente"
            print(f"{p.name} ({label}) écrit {path.replace(uid, 'moi')} : {'accepté' if accepted else 'refusé'}")
            if accepted != expected:
                failures.append(f"{p.name} {path}")
    intrus = f"""(async () => {{
      const {{ getApp }} = await import('{FB}/firebase-app.js');
      const {{ getDatabase, ref, set }} = await import('{FB}/firebase-database.js');
      const {{ getAuth }} = await import('{FB}/firebase-auth.js');
      try {{ await set(ref(getDatabase(getApp()), 'rooms/ZZ' + Date.now()), {{ hostUid: getAuth().currentUser.uid, status: 'lobby', rounds: 1 }}); return true; }} catch (e) {{ return false; }}
    }})()"""
    created = await players[0].js(intrus)
    print(f"Un invité crée une partie : {'accepté' if created else 'refusé'}")
    if created:
        failures.append("création de partie par un invité")
    assert not failures, f"règles inattendues : {failures}"
    print("Sécurité OK")


async def main():
    scen = sys.argv[1] if len(sys.argv) > 1 else "e2e"
    base = sys.argv[2] if len(sys.argv) > 2 else "http://localhost:8765/"
    shots = sys.argv[3] if len(sys.argv) > 3 else tempfile.mkdtemp(prefix="jeu-noel-captures-")
    os.makedirs(shots, exist_ok=True)
    profile = tempfile.mkdtemp(prefix="jeu-noel-chrome-")
    proc = subprocess.Popen(
        ["chromium", "--headless", "--disable-gpu", f"--remote-debugging-port={PORT}", f"--user-data-dir={profile}", "about:blank"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    try:
        for _ in range(50):
            try:
                ver = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json/version"))
                break
            except Exception:
                time.sleep(0.2)
        async with websockets.connect(ver["webSocketDebuggerUrl"], max_size=50_000_000) as ws:
            b = Browser(ws)
            reader = asyncio.create_task(b.reader())
            await {"home": scenario_home, "e2e": scenario_e2e, "secu": scenario_secu}[scen](Ctx(b, base, shots))
            reader.cancel()
            if b.exceptions:
                print("Exceptions JavaScript :", *[json.dumps(e)[:300] for e in b.exceptions[:5]], sep="\n")
                sys.exit(1)
        print("Captures :", shots)
    finally:
        proc.terminate()
        shutil.rmtree(profile, ignore_errors=True)


asyncio.run(main())
