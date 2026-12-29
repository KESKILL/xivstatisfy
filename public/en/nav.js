/* ---------- Navigation ----------
   Contenu et Outils ont chacun un accueil avec toutes leurs pages. Une page ouverte n'affiche plus les cartes : juste un bandeau avec
   le retour à l'accueil, un menu pour aller ailleurs, son nom et ses boutons. Le bouton retour marche partout. */
const NAV_TABS = [["overview", "Overview"], ["jobs", "Jobs"], ["collections", "Collections"], ["logs", "Duties"], ["guides", "Guides"], ["activities", "Tools"], ["friends", "Friends"], ["live", "Live"]].filter(([k]) => !PHONE || k !== "live");
const $tabs = document.getElementById("tabs");
// Ouvrir un onglet montre sa page en cours ; seul un clic sur l'onglet (ou sur « ← ») montre son accueil
let navTab = state.tab, navHub = false;
Object.defineProperty(state, "tab", { get: () => navTab, set: (v) => { navTab = v; navHub = false; }, enumerable: true });
const navHome = (tab) => { state.tab = tab; navHub = tab === "logs" || tab === "activities"; if (tab === "guides") state.guide = ""; render(); scrollTo(0, 0); };

/* Accueils : [titre, [[adresse, nom, image, petite ligne]]] */
const navPages = {
  logs: () => {
    const v = (k) => { const x = LOGS_VIEWS.find(([a]) => a === k); return ["view:" + k, x[1], x[2]]; };
    return [["Fights and strats", [v("fights")]], ["Raid guides", [...Object.entries(RAID_CARDS).map(([k, [, name, , nb, img]]) => ["raid:" + k, name, img, nb])]],
      ["Exploration", [[...v("eureka"), "Guide, tracker, quests, Logos actions"], [...v("bozja"), "Guide, tracking, lost actions"], [...v("lunule"), "Guide, tracker, spots, phantom jobs"]]],
      ["Special dungeons and life in Eorzea", [[...v("sansfond"), "Guides and rewards"], [...v("variant"), "Guides and rewards"], [...v("isle"), "Guide and island management"], [...v("cosmique"), "Guide and rewards"]]]];
  },
  activities: () => ACT_GROUPS.map(([, l, pages]) => [noEmoji(l), pages.map(([k, n]) => ["tool:" + k, noEmoji(n), PIC_TOOL[k] || PIC_GROUP[k]])])
};
const navCur = () => state.tab === "activities" ? "tool:" + state.activity : logsView() === "guides" ? "raid:" + raidGuideKey() : "view:" + logsView();
// Une phrase par page, sur sa carte et dans son bandeau
const NAV_SUM = {
  "view:fights": "Strategies, timelines, plans and your logs, fight by fight.",
  "raid:ba": "The raid in Eureka Hydatos, 56 players at most.", "raid:drs": "Bozja's Savage raid, for 24 to 48 players.",
  "raid:ft": "The South Horn raid, for 24 to 48 players.", "raid:ftm": "The North Horn raid, for 12 to 48 players.", "raid:car": "The chaotic alliance raid, 24 players.",
  "view:eureka": "The guide, notorious monsters, quests and Logos actions.", "view:bozja": "The guide, fight timers and lost actions.", "view:lunule": "The guide, the encounter tracker, spots to find and phantom jobs.",
  "view:sansfond": "Palace of the Dead, Heaven-on-High, Eureka Orthos, Pilgrim's Traverse: guides and rewards.", "view:variant": "Sil'dih, Rokkon, Aloalo and the Merchant's Tale: every path and reward.",
  "view:isle": "The complete guide, the workshop, animals, gathering and buildings.", "view:cosmique": "The guide to the four planets, with every reward.",
  "tool:tresor": "Compare your parchment with the pictures and find the exact spot.", "tool:hunt": "Where hunt marks appear, when, and what they give.", "tool:pano": "Every vista, with the place, the weather and the emote to do.", "tool:quetes": "Every quest in the game: where you are, what is left and what they unlock.",
  "tool:ocean": "The next boats and the big fish, with their bait.", "tool:clock": "Where and when to gather each item, and your shopping list.", "tool:sim": "Try your rotations on a recipe before doing it in game.", "tool:artisanat": "What to craft with your stock, the crafting log, desynthesis and macros.", "tool:level": "What to craft, wear or turn in to level your crafters and gatherers.",
  "tool:market": "An item's price on every world of your data center.", "tool:devises": "What to buy with your currencies to get the most gil out of them.", "tool:retainer": "The retainer ventures that pay the most.", "tool:housing": "Free plots on your world, and where to sign up.", "tool:subs": "The best voyages and builds for your free company.", "tool:chocobo": "Which fruit to give to get the color you want.",
  "tool:khloe": "Your chances of making one, two or three lines.", "tool:faux": "Which tile to flip to find the swords, the coffers and the fox.", "tool:cactpot": "Which spot to scratch and which line to choose.", "tool:objets": "Search for any item: where to buy it, what to exchange for it, how to craft or find it.", "tool:modeles": "The game's mounts, minions, weapons and outfits to turn, photograph and film.", "tool:sites": "Sites that aren't rebuilt in the app."
};
/* Accueil : les thèmes à gauche, toutes les pages en cartes à droite */
function navHubHtml(tab) {
  const all = navPages[tab](), favs = tab === "activities" ? toolFavs() : [];
  const list = [...(favs.length ? [["My favorites", favs.map((k) => { const go = [`tool:${k}`, `view:${k}`]; return [...navPages.logs(), ...navPages.activities()].flatMap(([, l]) => l).find(([g]) => go.includes(g)); }).filter(Boolean)]] : []), ...all];
  return `<div class="gl nv-hub"><nav class="gl-nav gl-side" aria-label="Themes">${list.map(([l, p], i) => `<button data-toc="nh${i}">${esc(l)}<small>${p.length}</small></button>`).join("")}</nav>
    <div>${list.map(([l, p], i) => p[0]?.[0] === "view:fights" ? navFightsHtml(i) : `<section id="nh${i}">${p.length === 1 && p[0][1] === l ? "" : `<h2 class="gd-h">${esc(l)}</h2>`}<div class="gd-grid">${p.map(([go, n, img]) => guideCard(`data-nav-go="${go}"`, img, n, NAV_SUM[go] || "")).join("")}</div></section>`).join("")}</div></div>`;
}
/* Contenu : les combats et leurs strats, en grand, avec une entrée par type de combat */
const NAV_FIGHTS = [["raids", "Savage raids", "The current tier and older ones", 73], ["fatals", "Ultimate raids", "The hardest fights in the game", 76], ["defis", "Extreme trials", "Primals in their hard version", 72], ["autres", "Dungeons and alliance", "Dungeons, 24-player raids and the rest", 57]];
const NAV_ZONE_ENC = { 73: 103, 76: 1085, 72: 1084, 57: 4549 }; // image : celle d'un combat récent
const navFightsHtml = (i) => `<section id="nh${i}" class="nv-big"><button class="nv-hero" data-nav-go="view:fights">${picImg(112294, "", true)}<span><b>Fights and strategies</b><small>Strategies by role, timelines, plans and your logs, fight by fight.</small><em>See all fights</em></span></button>
  <div class="nv-four">${NAV_FIGHTS.map(([k, l, t, z]) => `<button data-nav-fight="${k}">${picImg(PIC_ENC[NAV_ZONE_ENC[z]], "", true)}<span><b>${l}</b><small>${t}</small></span></button>`).join("")}</div></section>`;
async function fightGo(cat) {
  const L = state.logs, pick = () => { const x = L.zones?.find((e) => e.zones.some((z) => zoneCat(z) === cat)); if (x) { L.expId = x.id; setZone(x.zones.find((z) => zoneCat(z) === cat)); } };
  pick(); guideGo("view:fights");
  if (!L.zones) { for (let i = 0; i < 60 && (!L.zones || L.busy) && !L.error; i++) await new Promise((r) => setTimeout(r, 150)); pick(); if (state.tab === "logs" && !navHub && logsView() === "fights") renderTab(); }
}
/* Bandeau d'une page : retour, menu pour aller ailleurs, nom, boutons */
function navBarHtml(actions = "") {
  const tab = state.tab, cur = navCur(), groups = navPages[tab](), g = groups.find(([, l]) => l.some(([k]) => k === cur)), here = g?.[1].find(([k]) => k === cur) || ["", ""];
  const menu = `<select data-nav-sel aria-label="Go to another page"><option value="" selected disabled hidden>Go to…</option>${groups.map(([l, list]) => `<optgroup label="${esc(l)}">${list.map(([k, n]) => `<option value="${k}"${k === cur ? " disabled" : ""}>${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select>`;
  return gdHead(here[2], here[1], NAV_SUM[cur] || "", `<div class="nv-top"><button class="gp-crumb" data-nav-home="${tab}">← ${tab === "logs" ? "Duties" : "Tools"}${g && g[0] !== here[1] ? ` · ${esc(g[0])}` : ""}</button>${menu}</div>`, actions && `<div class="nv-act">${actions}</div>`, "nv-head");
}
function bindNav($tab) {
  $tab.querySelectorAll("[data-nav-go]").forEach((b) => b.addEventListener("click", () => guideGo(b.dataset.navGo)));
  $tab.querySelectorAll("[data-nav-fight]").forEach((b) => b.addEventListener("click", () => fightGo(b.dataset.navFight)));
  if (navHub) bindToc($tab);
  $tab.querySelector("[data-nav-home]")?.addEventListener("click", (e) => navHome(e.currentTarget.dataset.navHome));
  $tab.querySelector("[data-nav-sel]")?.addEventListener("change", (e) => guideGo(e.target.value));
}

/* Onglets, dans la barre du haut */
function navTabsHtml() {
  $tabs.innerHTML = rgTabs(NAV_TABS).filter(([k]) => !rgCfg().off.includes(k)).map(([k, l]) => `<button class="tab ${state.tab === k ? "active" : ""}" data-tab="${k}"${state.tab === k ? ` aria-current="page"` : ""}>${k === "live" ? `<span class="act-dot" data-s="${act.status}"></span>` : ""}${l}${k === "friends" && soTodo() ? `<i class="tab-n" title="To see">${soTodo()}</i>` : ""}</button>`).join("");
  $set.classList.toggle("on", state.tab === "settings");
  // Écran étroit : la rangée défile, on garde l'onglet actif visible
  const on = $tabs.querySelector(".active");
  if (on && $tabs.scrollWidth > $tabs.clientWidth) $tabs.scrollLeft = on.offsetLeft - $tabs.offsetLeft - ($tabs.clientWidth - on.offsetWidth) / 2;
  const c = state.char;
  $switch.innerHTML = `<img src="${esc(c.avatar)}" alt=""><span>${esc(c.name.split(" ")[0])}</span>`;
  $switch.title = `${c.name}: change character`; $switch.setAttribute("aria-label", $switch.title);
}
const $set = document.getElementById("navSet"); $set.addEventListener("click", () => navHome("settings"));
$tabs.addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) navHome(b.dataset.tab); });
// Hauteur de la barre du haut : elle a deux rangées sur un écran étroit
new ResizeObserver(([e]) => document.documentElement.style.setProperty("--top", `${Math.round(e.target.offsetHeight)}px`)).observe(document.querySelector(".topbar"));

/* ----- Bouton retour : chaque page ouverte s'ajoute à l'historique du navigateur ----- */
const NAV_LS = ["logsView", "raidGuide", "isleView"]; // pages gardées dans le navigateur
let navAt = "", navN = 0, navBusy = false, navY = 0;
function navSnap() {
  const s = { c: state.charId, tab: state.tab, hub: navHub }, ls = (k) => { s[k] = localStorage.getItem(k) || ""; };
  if (navHub) return s;
  if (s.tab === "collections") { s.coll = state.coll; if (s.coll === "relics") s.relicCat = state.relicCat || "weapons"; }
  if (s.tab === "friends") { s.so = soView(); s.who = soUi.who; s.ed = soUi.edit; s.gr = soUi.group; }
  if (s.tab === "guides") { s.guide = state.guide || ""; s.guideTheme = guideThemeCur(); }
  if (s.tab === "activities") s.activity = state.activity;
  if (s.tab === "logs") {
    s.logsView = logsView(); s.contentGuide = state.contentGuide || ""; s.contentTool = !!state.contentTool;
    if (s.logsView === "guides") s.raidGuide = raidGuideKey();
    if (s.contentTool) { s.eu = eurekaState.view; s.bz = bozjaState.view; s.lu = lunuleState.view; if (s.logsView === "isle") ls("isleView"); }
  }
  return s;
}
// Appelée après chaque affichage : si la page a changé, on l'ajoute à l'historique
function navTrack() {
  const s = navSnap(), k = JSON.stringify(s);
  if (k !== navAt) {
    if (!navAt || navBusy) history.replaceState({ ...history.state, nav: s, n: navN }, "");
    else { if (history.state?.nav) history.replaceState({ ...history.state, y: navY }, ""); history.pushState({ nav: s, n: ++navN }, ""); }
    navAt = k;
  }
  rtButtons(); ambSet();
}
function navApply(s) {
  state.tab = s.tab; navHub = !!s.hub;
  for (const k of ["coll", "relicCat", "guide", "guideTheme", "activity", "contentGuide", "contentTool"]) if (k in s) state[k] = s[k];
  for (const k of NAV_LS) if (s[k]) localStorage.setItem(k, s[k]);
  if (s.so) { Object.assign(soUi, { view: s.so, who: s.who, group: s.gr }); if (!s.ed) { soUi.edit = false; soUi.draft = null; } else if (soUi.draft) soUi.edit = true; }
  if (s.eu) { eurekaState.view = s.eu; bozjaState.view = s.bz; lunuleState.view = s.lu; }
  if ("coll" in s) resetFilters();
}
// Position dans la page, notée quand on défile, pour y revenir avec le retour
let navScrollT = 0;
history.scrollRestoration = "manual";
for (const ev of ["click", "change"]) document.addEventListener(ev, () => { navY = scrollY; }, true); // juste avant de changer de page
addEventListener("scroll", () => { navY = scrollY; clearTimeout(navScrollT); navScrollT = setTimeout(() => { if (history.state?.nav) history.replaceState({ ...history.state, y: scrollY }, ""); }, 150); }, { passive: true });
addEventListener("popstate", (e) => {
  clearTimeout(navScrollT);
  const st = e.state, box = document.querySelector(".lightbox, .live"), modal = !$modal.classList.contains("hidden");
  // Une fenêtre est ouverte : le retour la ferme et on reste sur la page
  if (box || modal) { history.pushState({ nav: navSnap(), n: navN, y: scrollY }, ""); return rtClose(); }
  if (!st?.nav || !state.char) return;
  // Écran « changer de personnage » : le retour ramène à la page d'où on vient
  if (state.screen !== "char") { history.pushState({ nav: navSnap(), n: navN }, ""); state.screen = "char"; $switch.classList.remove("hidden"); navAt = ""; return render(); }
  if (st.nav.c !== state.charId) st.nav.c = state.charId; // autre personnage choisi depuis : même page, pour lui
  navN = st.n || 0; navBusy = true;
  navApply(st.nav); rtRestore(navN); render(); navBusy = false; rtReopen(navN); rtButtons();
  const y = st.y || 0; scrollTo(0, y);
  if (y) setTimeout(() => { if (Math.abs(scrollY - y) > 40 && navAt === JSON.stringify(navSnap())) scrollTo(0, y); }, 400); // le temps que la page se charge
});
// Recharger l'appli garde la page ouverte
if (history.state?.nav?.c === state.charId && state.charId) { navN = history.state.n || 0; navApply(history.state.nav); }
else if (state.charId) { state.tab = NAV_TABS.some(([k]) => k === rgCfg().start) ? rgCfg().start : "overview"; navHub = ["logs", "activities"].includes(state.tab); }

/* ----- Pages dans la recherche ----- */
const navIndex = () => [
  ...NAV_TABS.map(([k, l]) => ["tab:" + k, l, "Tab"]), ["tab:settings", "Settings", "Tab"],
  ...["logs", "activities"].flatMap((t) => navPages[t]().flatMap(([g, l]) => l.map(([k, n, img]) => [k, n, `${t === "logs" ? "Duties" : "Tools"} · ${g}`, img]))),
  ...Object.entries(CONTENT_TOOLS).flatMap(([k, t]) => t[1].map(([v, l]) => [`tool:${k}:${v}`, `${t[0]}: ${l}`, `Duties · ${t[0]}`, PIC_TOOL[k]])),
  ...COLLECTIONS.map((c) => ["coll:" + c.key, c.label, "Collections", picColl(c.key)])
];
const searchPages = (nq) => navIndex().filter(([, l]) => norm(l).includes(nq)).sort((a, b) => norm(b[1]).startsWith(nq) - norm(a[1]).startsWith(nq)).slice(0, 6)
  .map(([go, label, sub, img]) => ({ kind: "page", go, label, sub, emoji: img ? "" : "📄", icon: img && picUrl(img) }));

// Démarrage : tous les fichiers de la page sont chargés
setupGlobalSearch();
state.charId ? loadChar() : renderSearch();
