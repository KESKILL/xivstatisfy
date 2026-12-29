// Essai sur le téléphone simulé : installe l'appli, l'ouvre, choisit un personnage, visite des pages, puis teste le bouton retour
const { execFileSync } = require("child_process"), fs = require("fs");
const adb = (...a) => execFileSync("adb", a, { encoding: "utf8", maxBuffer: 1e8 });
const dors = (s) => new Promise((r) => setTimeout(r, s * 1000)), PKG = "fr.xivstatisfy";
const photo = (n) => fs.writeFileSync(`essai/${n}.png`, execFileSync("adb", ["exec-out", "screencap", "-p"], { maxBuffer: 1e8 }));
let faux = 0; const test = (nom, ok, info = "") => { console.log(ok ? "OK    " : "ECHEC ", nom, info); if (!ok) faux++; };
async function page() {
  for (let i = 0; i < 40; i++) {
    try {
      const pid = adb("shell", "pidof", PKG).trim(); adb("forward", "tcp:9222", `localabstract:webview_devtools_remote_${pid}`);
      const p = (await (await fetch("http://127.0.0.1:9222/json")).json()).find((x) => x.url.startsWith("http://localhost:8118/")); if (p) return p.webSocketDebuggerUrl;
    } catch { /* pas encore ouverte */ }
    await dors(1);
  }
  throw new Error("La page ne s'est pas ouverte");
}
async function js(code) {
  const ws = new WebSocket(await page()); await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error("devtools")); });
  try {
    return await new Promise((r, j) => {
      setTimeout(() => j(new Error("trop long : " + code.slice(0, 60))), 40000);
      ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id !== 1) return; d.result.exceptionDetails ? j(new Error(JSON.stringify(d.result.exceptionDetails).slice(0, 400))) : r(d.result.result.value); };
      ws.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: { expression: `(async()=>{${code}})()`, awaitPromise: true, returnByValue: true } }));
    });
  } finally { ws.close(); }
}
(async () => {
  fs.mkdirSync("essai", { recursive: true });
  try {
    adb("install", "android/app/build/outputs/apk/release/app-release.apk"); adb("logcat", "-c");
    const t = Date.now(); adb("shell", "am", "start", "-n", PKG + "/.MainActivity"); await page();
    test("ouverture", true, Math.round((Date.now() - t) / 1000) + " s"); await dors(4); photo("1-accueil");
    // Rien ne doit dépasser du premier écran, même caché par la fenêtre
    test("recherche dans l'écran", await js("return document.querySelector('#searchForm') && [...document.querySelectorAll('.search, .search *')].every(e => e.getBoundingClientRect().right <= innerWidth + 1)"));
    test("titre", await js("return document.title") === "XIVStatisfy");
    test("anglais sur un téléphone en anglais", await js("return location.pathname + document.documentElement.lang") === "/en/en");
    await js(`selectChar("62931311"); for (let i = 0; i < 60 && state.char?.id != "62931311"; i++) await new Promise(r => setTimeout(r, 500));`);
    test("personnage lu sur le Lodestone", (await js("return state.char?.name || ''")).length > 2); await dors(4); photo("2-apercu");
    test("Live et 3D masqués", await js(`return !document.querySelector('[data-tab="live"]') && !ACT_GROUPS.some(([k]) => k === "modeles")`));
    for (const v of ["tab:jobs", "tab:collections", "view:fights", "tab:guides", "tab:activities", "tool:hunt", "tool:market", "tab:settings"]) {
      const o = await js(`guideGo(${JSON.stringify(v)}); await new Promise(r => setTimeout(r, 2000)); return [document.documentElement.scrollWidth - innerWidth, document.getElementById("app").innerText.length]`);
      test(v, o[0] <= 0 && o[1] > 80, o.join(" / ")); photo("3-" + v.replace(":", "-"));
    }
    // Une version plus récente (inventée ici) doit être annoncée, puis se taire si on dit plus tard
    const faire = (n) => js(`const vrai = window.fetch; window.fetch = async (u, o) => u === MAJ_URL ? new Response(JSON.stringify({ tag_name: "v${n}", assets: [{ name: "XIVStatisfy.apk", browser_download_url: MAJ_DL + "v${n}/XIVStatisfy.apk" }] })) : vrai(u, o); await majCheck(); window.fetch = vrai; scrollTo(0, 0); return [document.querySelectorAll(".maj").length, document.documentElement.scrollWidth - innerWidth].join()`);
    test("pas d'avis pour une version plus ancienne", await faire("1.0.0") === "0,0");
    test("avis de nouvelle version", await faire("99.0.0") === "1,0"); photo("5-maj");
    await js('document.querySelector(".maj button").click()'); test("plus tard", await faire("99.0.0") === "0,0");
    // Passage au français dans les réglages : la page se recharge, le personnage reste
    await js("setTimeout(() => rgLang('fr'), 300)"); await dors(6);
    test("passage au français", await js("return location.pathname + document.documentElement.lang") === "/fr");
    test("personnage gardé", await js("for (let i = 0; i < 40 && !state.char; i++) await new Promise(r => setTimeout(r, 500)); return state.char?.id + ''") === "62931311");
    for (const v of ["tab:collections", "tab:guides", "tab:settings"]) {
      const o = await js(`guideGo(${JSON.stringify(v)}); await new Promise(r => setTimeout(r, 2000)); return [document.documentElement.scrollWidth - innerWidth, document.getElementById("app").innerText.length]`);
      test("en français, " + v, o[0] <= 0 && o[1] > 80, o.join(" / ")); photo("3-fr-" + v.replace(":", "-"));
    }
    // Trois retours de suite. Le téléphone simulé peut être lent : on attend le changement au lieu de compter les secondes
    for (let i = 1; i <= 3; i++) {
      const n = await js("return navN"), t0 = Date.now(); adb("shell", "input", "keyevent", "4");
      const m = await js(`for (let i = 0; i < 100 && navN >= ${n}; i++) await new Promise(r => setTimeout(r, 100)); return navN`);
      test("bouton retour du téléphone, " + i, m < n, `${n} → ${m} en ${Date.now() - t0} ms`); await dors(1);
    }
    await js("localStorage.setItem('essai', 'garde')"); await dors(3);
    adb("shell", "am", "force-stop", PKG); await dors(1); adb("shell", "am", "start", "-n", PKG + "/.MainActivity"); await dors(5);
    test("réglages gardés après fermeture", await js("return localStorage.getItem('essai')") === "garde"); photo("4-rouverte");
    adb("shell", "input", "keyevent", "3"); await dors(2); adb("shell", "am", "start", "-n", PKG + "/.MainActivity"); await dors(2);
    test("retour depuis l'arrière-plan", await js("return (await fetch('/manifest.webmanifest')).status") === 200);
  } catch (e) { test("déroulé", false, e.message); try { photo("erreur"); } catch { /* rien */ } }
  fs.writeFileSync("essai/journal.txt", adb("logcat", "-d", "-s", "XIVStatisfy:*", "AndroidRuntime:E", "DEBUG:*", "chromium:*"));
  console.log(fs.readFileSync("essai/journal.txt", "utf8").slice(-5000)); process.exit(faux ? 1 : 0);
})();
