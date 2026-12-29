/* ---------- Retour en arrière et haut de page ----------
   nav.js retient les pages ouvertes. Ici, on retient aussi ce qui est choisi dans une page (onglet, filtre, recherche, objet, modèle)
   et les fenêtres ouvertes l'une après l'autre. Les données du joueur (cases cochées, listes, notes) ne sont jamais touchées. */
const RT_OBJ = [
  [state, "filter sort query source reward patch relicCat collView duelFriend duelColl"], [state.logs, "expId zoneId diff cat"],
  [obS, "q cat how min max sort list cur hist"], [qt, "tab sec cat show blue q pick"], [m3S, "cat q cur"], [lgUi, "view q role show fq a b"], [pjUi, "view job q tag"],
  [lostUi, "view q cat role show from fq need"], [ptUi, "lu on"], [gaUi, "q job lv sel map coll collLv log todo"], [subUi, "map mode sel plan q sMap goal item itemQ limit sort rMap only bSort bRoute bT3 bOpt bFav"],
  [mkt, "q item data results err hq"], [gather, "q job kind"], [fishUi, "q patch show"], [ilUi, "wk first q aShow map gq kind"], [panoUi, "ex show q"], [bqUi, "cat show q"], [huUi, "ex zone mob q rank world"],
  [dvUi, "sort slow q all"], [asUi, "q max mine logJob logPage hide deJob deLv deMax kind hq cur from to trItem trMap trSel"], [lvUi, "job level exp goal"], [crUi, "q job list err"], [housing, "world data err size who"],
  [farm, "coll key data"], [eurekaState, "zone"], [lunuleState, "zone"], [bozjaState, "zone"], [oceanState, "route goal"], [lbState, "metric"], [soirUi, "time mode"], [bisPick, "*"]
].map(([o, k]) => [o, k.split(" ")]);
const RT_LOAD = new Set(["data", "results", "err", "list"]); // chargé tout seul : repris au retour, mais ne compte pas comme une action
const rtSkip = RT_OBJ.flatMap(([o, ks]) => ks.map((k) => RT_LOAD.has(k) && o !== obS));
const RT_LS = ["asView", "fishView", "gaView", "huntView", "huntWorld", "levelView", "subsTab", "qtTab", "devise", "panoEx", "eurekaZone", "bozjaZone", "lunuleZone", "oceanRoute", "oceanGoal", "soirMode", "soirTime"];
const rtLsKeys = () => [...RT_LS, "bisJob:" + state.charId, "guideJob:" + state.charId, ...Object.values(raidGuides()).map((g) => g.store)];
const rtPlain = (v) => Array.isArray(v) || (v && Object.getPrototypeOf(v) === Object.prototype);
const rtCopy = (v) => { try { return Array.isArray(v) ? [...v] : { ...v }; } catch { return v; } };
// Ce qui est choisi en ce moment : une liste de valeurs, toujours dans le même ordre
const rtSnap = () => [...RT_OBJ.flatMap(([o, ks]) => ks[0] === "*" ? [JSON.stringify(o)] : ks.map((k) => (Array.isArray(o[k]) || k === "collView") ? rtCopy(o[k]) : o[k])), guideSearch, ...rtLsKeys().map((k) => localStorage.getItem(k))];
const rtEq = (a, b) => a === b || Number.isNaN(a) && Number.isNaN(b) || (rtPlain(a) && rtPlain(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => a[k] === b[k]));
const rtSame = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => rtSkip[i] || rtEq(v, b[i]));
function rtPut(s) {
  let i = 0; const cur = obS.cur;
  for (const [o, ks] of RT_OBJ) {
    if (ks[0] === "*") { for (const k in o) delete o[k]; Object.assign(o, JSON.parse(s[i++])); continue; }
    for (const k of ks) { const v = s[i++]; o[k] = Array.isArray(v) || k === "collView" ? rtCopy(v) : v; }
  }
  if (obS.cur !== cur) obS.det = null;
  guideSearch = s[i++]; for (const k of rtLsKeys()) { const v = s[i++]; v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); }
}

/* ----- Une action : on compare avant et après ; si un choix a changé, c'est une étape de plus ----- */
const rtMem = []; // par étape : { ui, win }, gardé en mémoire tant que l'appli est ouverte
let rtAct = null, rtLast = null; // action en cours ; dernière saisie dans un champ (toute la saisie = une seule étape)
const rtOpen = () => !$modal.classList.contains("hidden");
function rtCheck(a) {
  if (rtAct !== a || !navAt || state.screen !== "char") return;
  if (rtOpen()) rtStratStep(a);
  const ui = rtSnap(), at = rtMem[navN];
  if (navN !== a.n || a.done) { rtMem[navN] = { ...at, ui }; return; } // la page a changé : ses réglages de départ
  if (!at || rtSame(ui, at.ui)) return;
  a.done = true;
  if (a.field && rtLast?.field === a.field && rtLast.n === navN) { at.ui = ui; return; }
  history.replaceState({ ...history.state, y: a.y }, ""); history.pushState({ nav: navSnap(), n: ++navN, y: scrollY }, "");
  rtMem.length = navN; rtMem[navN] = { ui }; rtLast = a.field ? { field: a.field, n: navN } : null; rtButtons();
}
function rtBefore(e) {
  if (!navAt || state.screen !== "char" || e.target.closest?.("#rtBar") || (e.type === "keydown" && e.key !== "Enter")) return;
  if (rtAct) rtCheck(rtAct);
  const field = e.type === "input" && e.target.matches("input, textarea") ? e.target.id || e.target.name || "champ" : "", typing = field && rtLast?.field === field && rtLast.n === navN;
  if (!field && e.type !== "change") rtLast = null;
  if (!typing) rtMem[navN] = { ui: rtSnap(), win: rtOpen() ? { cur: rtWin && { ...rtWin, top: rtCard().scrollTop }, stack: [...rtStack] } : null };
  const a = rtAct = { n: navN, y: scrollY, field, strat: { ...stratUi }, win: rtWin?.k };
  for (const t of [0, 80, 450, 1200]) setTimeout(() => rtCheck(a), t);
}
for (const ev of ["click", "change", "input", "keydown"]) document.addEventListener(ev, rtBefore, true);

/* ----- Fenêtres : ouvrir une fiche depuis une autre garde la première dessous ----- */
let rtWin = null, rtStack = [], rtBusy = false;
const rtCard = () => $modal.querySelector(".modal__card");
function rtWrap(name) {
  const f = window[name];
  window[name] = function (...a) {
    const k = name + ":" + a.map((x) => x?.id ?? x).join(":");
    if (!rtBusy && rtOpen() && rtWin && rtWin.k !== k) rtStack.push({ ...rtWin, top: rtCard().scrollTop });
    rtWin = { k, go: () => f(...a) }; const r = f(...a); rtButtons(); return r;
  };
}
["showItem", "qtOpen", "dutyOpen", "showStrat", "showAnalyse", "showGuide", "panoOpen", "showAlertes", "showKhloe", "showFaux"].forEach((n) => { if (typeof window[n] === "function") rtWrap(n); });
// Onglet changé dans la fiche d'un combat
function rtStratStep(a) {
  const s = a.strat, t = stratUi; if (a.strat2 || !rtWin?.k.startsWith("showStrat") || s.encId !== t.encId || (s.tab === t.tab && s.strat === t.strat && s.role === t.role)) return;
  a.strat2 = true; if (rtBusy || rtWin.k !== a.win) return; rtStack.push({ k: rtWin.k, top: 0, go: () => { Object.assign(stratUi, s); renderStrat(); } }); rtButtons();
}
async function rtShow(w) {
  rtBusy = true; try { rtWin = { k: w.k, go: w.go }; await w.go(); } finally { rtBusy = false; }
  for (const t of [0, 350]) setTimeout(() => { if (rtWin?.k === w.k && w.top) rtCard().scrollTop = w.top; }, t); rtButtons();
}
// Ferme la dernière chose ouverte par-dessus la page ; faux s'il n'y a rien
function rtClose() {
  const box = document.querySelector(".lightbox, .live"); rtAct = null;
  if (box) { box.querySelector(".lightbox__close, .live__close").click(); return true; }
  if (!rtOpen()) return false;
  const w = rtStack.pop(); w ? rtShow(w) : $modal.querySelector(".modal__close").click(); return true;
}
// Appelée par nav.js quand on revient sur une étape : ses choix, puis sa fenêtre
const rtRestore = (n) => { rtAct = rtLast = null; if (rtMem[n]?.ui) rtPut(rtMem[n].ui); };
const rtReopen = (n) => { const w = rtMem[n]?.win; if (w?.cur) { rtShow(w.cur).then(() => { rtStack = [...w.stack]; }); rtMem[n].win = null; } };

/* ----- Les deux boutons, toujours à l'écran ----- */
const $rtBack = document.getElementById("navBack"), $rtTop = document.getElementById("navTop");
const rtScroller = () => rtOpen() ? rtCard() : document.scrollingElement;
function rtButtons() {
  $rtBack.disabled = navN < 1 && !rtOpen(); $rtTop.disabled = rtScroller().scrollTop < 60;
  document.getElementById("rtBar").classList.toggle("hidden", !navAt);
}
$rtBack.addEventListener("click", () => { if (!rtClose()) history.back(); });
// Bouton retour du téléphone (appli Android) ; faux quand il n'y a plus rien derrière : l'appli passe à l'arrière-plan
function phoneBack() { if (rtClose()) return true; if (navN < 1) return false; history.back(); return true; }
$rtTop.addEventListener("click", () => rtScroller().scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
document.addEventListener("scroll", () => rtButtons(), { passive: true, capture: true });
new MutationObserver(() => { if (!rtOpen()) { rtWin = null; rtStack = []; } rtButtons(); }).observe($modal, { attributes: true, attributeFilter: ["class"] });
