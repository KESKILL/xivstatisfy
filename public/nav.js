/* ---------- Navigation ----------
   Contenu et Outils ont chacun un accueil avec toutes leurs pages. Une page ouverte n'affiche plus les cartes : juste un bandeau avec
   le retour à l'accueil, un menu pour aller ailleurs, son nom et ses boutons. Le bouton retour marche partout. */
const NAV_TABS = [["overview", "Aperçu"], ["jobs", "Jobs"], ["collections", "Collections"], ["logs", "Contenu"], ["guides", "Guides"], ["activities", "Outils"], ["friends", "Amis"], ["live", "Live"]].filter(([k]) => !PHONE || k !== "live");
const $tabs = document.getElementById("tabs");
// Ouvrir un onglet montre sa page en cours ; seul un clic sur l'onglet (ou sur « ← ») montre son accueil
let navTab = state.tab, navHub = false;
Object.defineProperty(state, "tab", { get: () => navTab, set: (v) => { navTab = v; navHub = false; }, enumerable: true });
const navHome = (tab) => { state.tab = tab; navHub = tab === "logs" || tab === "activities"; if (tab === "guides") state.guide = ""; render(); scrollTo(0, 0); };

/* Accueils : [titre, [[adresse, nom, image, petite ligne]]] */
const navPages = {
  logs: () => {
    const v = (k) => { const x = LOGS_VIEWS.find(([a]) => a === k); return ["view:" + k, x[1], x[2]]; };
    return [["Combats et strats", [v("fights")]], ["Guides de raid", [...Object.entries(RAID_CARDS).map(([k, [, name, , nb, img]]) => ["raid:" + k, name, img, nb])]],
      ["Exploration", [[...v("eureka"), "Guide, suivi, quêtes, actions Logos"], [...v("bozja"), "Guide, suivi, actions perdues"], [...v("lunule"), "Guide, suivi, points, jobs fantômes"]]],
      ["Donjons spéciaux et vie en Éorzéa", [[...v("sansfond"), "Guides et récompenses"], [...v("variant"), "Guides et récompenses"], [...v("isle"), "Guide et gestion de l'île"], [...v("cosmique"), "Guide et récompenses"]]]];
  },
  activities: () => ACT_GROUPS.map(([, l, pages]) => [noEmoji(l), pages.map(([k, n]) => ["tool:" + k, noEmoji(n), PIC_TOOL[k] || PIC_GROUP[k]])])
};
const navCur = () => state.tab === "activities" ? "tool:" + state.activity : logsView() === "guides" ? "raid:" + raidGuideKey() : "view:" + logsView();
// Une phrase par page, sur sa carte et dans son bandeau
const NAV_SUM = {
  "view:fights": "Les strats, les timelines, les plans et tes logs, combat par combat.",
  "raid:ba": "Le raid d'Eurêka Hydatos, 56 joueurs au plus.", "raid:drs": "Le raid sadique de Bozja, de 24 à 48 joueurs.",
  "raid:ft": "Le raid de Lunule méridionale, de 24 à 48 joueurs.", "raid:ftm": "Le raid de Lunule septentrionale, de 12 à 48 joueurs.", "raid:car": "Le raid chaotique en alliance, 24 joueurs.",
  "view:eureka": "Le guide, les monstres notoires, les quêtes et les actions Logos.", "view:bozja": "Le guide, les minuteurs des combats et les actions perdues.", "view:lunule": "Le guide, le suivi des combats, les points à trouver et les jobs fantômes.",
  "view:sansfond": "Palais des morts, Pilier des cieux, Eurêka Orthos, Sanctuaire des pèlerins : guides et récompenses.", "view:variant": "Sildih, Rokkon, Aloalo et le Camelot : tous les chemins et les récompenses.",
  "view:isle": "Le guide complet, la fabrique, les animaux, la récolte et les constructions.", "view:cosmique": "Le guide des quatre planètes, avec toutes les récompenses.",
  "tool:tresor": "Compare ton parchemin avec les images et trouve l'endroit exact.", "tool:hunt": "Où apparaissent les monstres recherchés, quand, et ce qu'ils rapportent.", "tool:pano": "Tous les panoramas, avec l'endroit, la météo et l'émote à faire.", "tool:quetes": "Toutes les quêtes du jeu : où tu en es, ce qu'il te reste et ce qu'elles débloquent.",
  "tool:ocean": "Les prochains bateaux et les gros poissons, avec leurs appâts.", "tool:clock": "Où et quand récolter chaque objet, et ta liste de courses.", "tool:sim": "Essaie tes rotations sur une recette avant de la lancer en jeu.", "tool:artisanat": "Quoi fabriquer avec ton stock, le carnet, la désynthèse et les macros.", "tool:level": "Quoi fabriquer, porter ou rendre pour monter tes métiers.",
  "tool:market": "Le prix d'un objet sur tous les mondes de ton centre de données.", "tool:devises": "Quoi acheter avec tes devises pour en tirer le plus de gils.", "tool:retainer": "Les expéditions de servant qui rapportent le plus.", "tool:housing": "Les terrains libres sur ton monde, et où t'inscrire.", "tool:subs": "Les meilleurs trajets et les montages pour ta compagnie libre.", "tool:chocobo": "Quels fruits donner pour obtenir la couleur que tu veux.",
  "tool:khloe": "Tes chances de faire une, deux ou trois lignes.", "tool:faux": "La case à retourner pour trouver les épées, les coffres et le renard.", "tool:cactpot": "La case à gratter et la ligne à choisir.", "tool:objets": "Cherche n'importe quel objet : où l'acheter, contre quoi l'échanger, comment le fabriquer ou le trouver.", "tool:modeles": "Montures, mascottes, armes et tenues du jeu à tourner, photographier et filmer.", "tool:sites": "Les sites qui ne sont pas refaits dans l'appli."
};
/* Accueil : les thèmes à gauche, toutes les pages en cartes à droite */
function navHubHtml(tab) {
  const all = navPages[tab](), favs = tab === "activities" ? toolFavs() : [];
  const list = [...(favs.length ? [["Mes favoris", favs.map((k) => { const go = [`tool:${k}`, `view:${k}`]; return [...navPages.logs(), ...navPages.activities()].flatMap(([, l]) => l).find(([g]) => go.includes(g)); }).filter(Boolean)]] : []), ...all];
  return `<div class="gl nv-hub"><nav class="gl-nav gl-side" aria-label="Thèmes">${list.map(([l, p], i) => `<button data-toc="nh${i}">${esc(l)}<small>${p.length}</small></button>`).join("")}</nav>
    <div>${list.map(([l, p], i) => p[0]?.[0] === "view:fights" ? navFightsHtml(i) : `<section id="nh${i}">${p.length === 1 && p[0][1] === l ? "" : `<h2 class="gd-h">${esc(l)}</h2>`}<div class="gd-grid">${p.map(([go, n, img]) => guideCard(`data-nav-go="${go}"`, img, n, NAV_SUM[go] || "")).join("")}</div></section>`).join("")}</div></div>`;
}
/* Contenu : les combats et leurs strats, en grand, avec une entrée par type de combat */
const NAV_FIGHTS = [["raids", "Raids sadiques", "Le palier en cours et les anciens", 73], ["fatals", "Raids fatals", "Les combats les plus durs du jeu", 76], ["defis", "Défis extrêmes", "Les primordiaux en version difficile", 72], ["autres", "Donjons et alliance", "Donjons, raids à 24 et le reste", 57]];
const NAV_ZONE_ENC = { 73: 103, 76: 1085, 72: 1084, 57: 4549 }; // image : celle d'un combat récent
const navFightsHtml = (i) => `<section id="nh${i}" class="nv-big"><button class="nv-hero" data-nav-go="view:fights">${picImg(112294, "", true)}<span><b>Combats et strats</b><small>Les strats par rôle, les timelines, les plans et tes logs, combat par combat.</small><em>Voir tous les combats</em></span></button>
  <div class="nv-four">${NAV_FIGHTS.map(([k, l, t, z]) => `<button data-nav-fight="${k}">${picImg(PIC_ENC[NAV_ZONE_ENC[z]], "", true)}<span><b>${l}</b><small>${t}</small></span></button>`).join("")}</div></section>`;
async function fightGo(cat) {
  const L = state.logs, pick = () => { const x = L.zones?.find((e) => e.zones.some((z) => zoneCat(z) === cat)); if (x) { L.expId = x.id; setZone(x.zones.find((z) => zoneCat(z) === cat)); } };
  pick(); guideGo("view:fights");
  if (!L.zones) { for (let i = 0; i < 60 && (!L.zones || L.busy) && !L.error; i++) await new Promise((r) => setTimeout(r, 150)); pick(); if (state.tab === "logs" && !navHub && logsView() === "fights") renderTab(); }
}
/* Bandeau d'une page : retour, menu pour aller ailleurs, nom, boutons */
function navBarHtml(actions = "") {
  const tab = state.tab, cur = navCur(), groups = navPages[tab](), g = groups.find(([, l]) => l.some(([k]) => k === cur)), here = g?.[1].find(([k]) => k === cur) || ["", ""];
  const menu = `<select data-nav-sel aria-label="Aller à une autre page"><option value="" selected disabled hidden>Aller à…</option>${groups.map(([l, list]) => `<optgroup label="${esc(l)}">${list.map(([k, n]) => `<option value="${k}"${k === cur ? " disabled" : ""}>${esc(n)}</option>`).join("")}</optgroup>`).join("")}</select>`;
  return gdHead(here[2], here[1], NAV_SUM[cur] || "", `<div class="nv-top"><button class="gp-crumb" data-nav-home="${tab}">← ${tab === "logs" ? "Contenu" : "Outils"}${g && g[0] !== here[1] ? ` · ${esc(g[0])}` : ""}</button>${menu}</div>`, actions && `<div class="nv-act">${actions}</div>`, "nv-head");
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
  $tabs.innerHTML = rgTabs(NAV_TABS).filter(([k]) => !rgCfg().off.includes(k)).map(([k, l]) => `<button class="tab ${state.tab === k ? "active" : ""}" data-tab="${k}"${state.tab === k ? ` aria-current="page"` : ""}>${k === "live" ? `<span class="act-dot" data-s="${act.status}"></span>` : ""}${l}${k === "friends" && soTodo() ? `<i class="tab-n" title="À voir">${soTodo()}</i>` : ""}</button>`).join("");
  $set.classList.toggle("on", state.tab === "settings");
  // Écran étroit : la rangée défile, on garde l'onglet actif visible
  const on = $tabs.querySelector(".active");
  if (on && $tabs.scrollWidth > $tabs.clientWidth) $tabs.scrollLeft = on.offsetLeft - $tabs.offsetLeft - ($tabs.clientWidth - on.offsetWidth) / 2;
  const c = state.char;
  $switch.innerHTML = `<img src="${esc(c.avatar)}" alt=""><span>${esc(c.name.split(" ")[0])}</span>`;
  $switch.title = `${c.name} : changer de personnage`; $switch.setAttribute("aria-label", $switch.title);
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
  ...NAV_TABS.map(([k, l]) => ["tab:" + k, l, "Onglet"]), ["tab:settings", "Paramètres", "Onglet"],
  ...["logs", "activities"].flatMap((t) => navPages[t]().flatMap(([g, l]) => l.map(([k, n, img]) => [k, n, `${t === "logs" ? "Contenu" : "Outils"} · ${g}`, img]))),
  ...Object.entries(CONTENT_TOOLS).flatMap(([k, t]) => t[1].map(([v, l]) => [`tool:${k}:${v}`, `${t[0]} : ${l}`, `Contenu · ${t[0]}`, PIC_TOOL[k]])),
  ...COLLECTIONS.map((c) => ["coll:" + c.key, c.label, "Collections", picColl(c.key)])
];
const searchPages = (nq) => navIndex().filter(([, l]) => norm(l).includes(nq)).sort((a, b) => norm(b[1]).startsWith(nq) - norm(a[1]).startsWith(nq)).slice(0, 6)
  .map(([go, label, sub, img]) => ({ kind: "page", go, label, sub, emoji: img ? "" : "📄", icon: img && picUrl(img) }));

// Démarrage : tous les fichiers de la page sont chargés
setupGlobalSearch();
state.charId ? loadChar() : renderSearch();
