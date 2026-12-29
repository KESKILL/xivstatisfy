/* ---------- Onglet Guides : nos guides, écrits dans /data/guides.json ---------- */
const GUIDE_THEMES = [["debut", "Basics and progress"], ["metier", "Crafting, gathering and retainers"], ["loisir", "Leisure and life in Eorzea"], ["explo", "Exploration and limited jobs"], ["collec", "Collections"], ["relique", "Relic weapons and armor"], ["autre", "Fights, jobs and zones"]];
// Thème d'un guide dans le menu
const GUIDE_RELICS = ["reliques", "fatales", "rantique", "ranima", "reureka", "rresistance", "rmanderville", "relique", "routils", "rarmures"];
const guideTheme = (g) => GUIDE_RELICS.includes(g.id) ? "relique" : g.theme === "limite" ? "explo" : g.theme;
// Outil de l'appli -> guide à proposer sur sa page
const TOOL_GUIDE = { tresor: "cartes", hunt: "chasse", ocean: "peche", clock: "recolte", sim: "artisan", artisanat: "artisan",
  level: "niveaux", market: "gils", retainer: "servants", housing: "logement", subs: "compagnie", chocobo: "course", khloe: "routine", cactpot: "goldsaucer" };
// Page de Collections -> guide, puis catégorie et lignée de reliques -> guide
const COLL_GUIDE = { mounts: "montures", minions: "mascottes", achievements: "hautsfaits", orchestrions: "orchestrions", emotes: "emotes", hairstyles: "coiffures", facewear: "lunettes",
  fashions: "accessoires", bardings: "bardes", frames: "portraits", spells: "sortsbleus", beasts: "bestiaire", cards: "cartestt", events: "evenements", farms: "farmer" };
const RELIC_CAT_GUIDE = { weapons: "reliques", ultimate: "fatales", tools: "routils", armor: "rarmures" };
const RELIC_LINE_GUIDE = { "A Relic Reborn": "rantique", "Anima Weapons": "ranima", "Eureka Weapons": "reureka", "Resistance Weapons": "rresistance", "Manderville Weapons": "rmanderville",
  "Phantom Weapons": "relique", "Deep Dungeon Weapons": "sansfond", "Exquisite Weapons": "fatales", "Figmental Weapons": "cartes", "GARO Weapons": "rarmures", "GARO Armor": "rarmures",
  "Eureka Job Armor": "reureka", "Eureka Job Armor +1": "reureka", "Eureka Job Armor +2": "reureka", "Eureka Anemos Armor": "reureka", "Elemental Armor": "reureka", "Elemental Armor +1": "reureka", "Elemental Armor +2": "reureka" };
let guideData = null, guideErr = "", guideWait = null, guideSearch = "", guideBack = 0;

function loadGuides() {
  guideWait ||= getJson("/en/data/guides.json").then((d) => { guideData = d; guideErr = ""; }, (e) => { guideErr = e.message; guideWait = null; });
  return guideWait;
}
// Guides rangés dans l'onglet Contenu : leur vue là-bas
const guideView = (g) => g?.theme === "ddvar" ? (/^(sansfond|dd)/.test(g.id) ? "sansfond" : "variant") : g?.id === "ile" ? "isle" : ["cosmique", "eureka", "bozja", "lunule"].includes(g?.id) ? g.id : "";
// Contenus qui ont un guide (affiché en premier) et des pages d'outil : [nom, pages, contenu, branchement]
const CONTENT_TOOLS = {
  isle: ["Island Sanctuary", IL_VIEWS, () => isleHtml(), ($t) => bindIsle($t)],
  eureka: ["Eureka", [["nm", "Notorious monsters"], ["quests", "Quests"], ["logos", "Logos Actions"]], () => eurekaHtml(), ($t) => bindEureka($t)],
  bozja: ["Bozja", [["ce", "CE timers"], ["actions", "Lost actions"]], () => bozjaHtml(), ($t) => bindBozja($t)],
  lunule: ["Occult Crescent", [["ce", "Encounters and pots"], ["points", "Spots and quests"], ["jobs", "Phantom jobs"]], () => lunuleHtml(), ($t) => bindLunule($t)],
};
const toolView = (v) => v === "eureka" ? eurekaState.view : v === "bozja" ? bozjaState.view : v === "lunule" ? lunuleState.view : ilView();
function setToolView(v, page) {
  if (!CONTENT_TOOLS[v][1].some(([k]) => k === page)) return;
  if (v !== "isle") ({ eureka: eurekaState, bozja: bozjaState, lunule: lunuleState })[v].view = page;
  localStorage.setItem(v + "View", page);
}
// Outil affiché en ce moment, dans Outils ou dans Contenu
const curTool = () => navHub ? null : state.tab === "activities" ? state.activity : state.tab === "logs" && state.contentTool && CONTENT_TOOLS[logsView()] ? logsView() : null;
const toolOpen = (k) => curTool() === k, isleShown = () => toolOpen("isle");
const guideById = (id) => guideData?.guides.find((g) => g.id === id);
const guideText = (g) => norm([g.title, g.sum, ...g.need, ...g.body.map(([, x]) => [x].flat(9).join(" "))].join(" "));

function guidesHtml() {
  if (!guideData) {
    if (guideErr) return `<p class="error">Guides can't be read: ${esc(guideErr)}</p><button class="ghost" data-guide-retry>Try again</button>`;
    loadGuides().then(() => { if (state.tab === "guides") renderTab(); });
    return `<p class="loading">Loading the guides…</p>`;
  }
  const g = guideById(state.guide);
  return g && !guideView(g) ? guidePageHtml(g) : `<div class="gl"><div class="gl-side"><input id="guideSearch" class="gd-search" type="search" placeholder="Search for a guide…" aria-label="Search the guides" value="${esc(guideSearch)}">
    <nav class="gl-nav" aria-label="Guide topics">${GUIDE_THEMES.map(([k, l]) => `<button data-guide-theme="${k}">${l}<small>${k === "autre" ? guideOther().length : guidesOf(k).length}</small></button>`).join("")}</nav></div>
    <div id="guideList">${guideListHtml()}</div></div>`;
}
const guidesOf = (k) => guideData.guides.filter((g) => guideTheme(g) === k && !guideView(g));
const guideCard = (attr, img, title, sum) => `<button class="gd-card" ${attr}>${picImg(img, "gd-pic", true)}<span><b>${esc(title)}</b><small>${esc(sum)}</small></span></button>`;
const guideCards = (list) => `<div class="gd-grid">${list.map((g) => guideCard(`data-open-guide="${g.id}"`, PIC_GUIDE[g.id], g.title, g.sum)).join("")}</div>`;
// Guides rangés dans les autres onglets
const guideOther = () => [["tab:jobs", 101373, "Job guides", "Basics, rotation, stats and actions of the 21 jobs."], ["raid:", 112586, "Raid guides", "Baldesion, Delubrum Reginae, the Forked Towers and the chaotic raid."],
  ...LOGS_VIEWS.slice(2).map(([k, l, img]) => ["view:" + k, img, l, guideById({ isle: "ile" }[k] || k)?.sum || "In the Duties tab."])];
// Contenu : donjons sans fond, donjons à embranchements, île et exploration cosmique
function contentGuideHtml(v) {
  const tool = CONTENT_TOOLS[v];
  const at = state.contentTool ? tool && toolView(v) : "";
  const top = tool ? navBarHtml(state.contentTool ? favBtn(v) + alBtn() : "") + opsSeg("data-content-tool", at, [["", "Guide"], ...tool[1]]) : "";
  if (tool && state.contentTool) return top + tool[2]();
  if (!guideData) {
    if (guideErr) return `<p class="error">Guides can't be read: ${esc(guideErr)}</p><button class="ghost" data-guide-retry>Try again</button>`;
    loadGuides().then(() => { if (state.tab === "logs" && !["fights", "guides"].includes(logsView())) renderTab(); });
    return `<p class="loading">Loading the guides…</p>`;
  }
  const g = guideById(v === "isle" ? "ile" : tool || v === "cosmique" ? v : state.contentGuide);
  // Un donjon choisi dans une liste a son propre bandeau ; sinon celui de la page suffit
  const sub = { sansfond: "Deep Dungeons", variant: "Variant Dungeons" }[v];
  if (g && guideView(g) === v) return sub ? guidePageHtml(g, sub) : (tool ? top : navBarHtml()) + guidePageHtml(g, "", false);
  return navBarHtml() + guideCards(guideData.guides.filter((x) => guideView(x) === v));
}
function bindContentGuide($tab) {
  bindGuideTab($tab); bindAlBtn($tab);
  $tab.querySelectorAll("[data-content-tool]").forEach((b) => b.addEventListener("click", () => { const p = b.dataset.contentTool; state.contentTool = !!p; if (p) setToolView(logsView(), p); renderTab(); }));
  if (state.contentTool) { bindFav($tab); CONTENT_TOOLS[logsView()]?.[3]($tab); }
}
function guideListHtml() {
  const words = norm(guideSearch).split(/\s+/).filter(Boolean);
  const hit = guideData.guides.filter((g) => { const t = words.length && guideText(g); return words.every((w) => t.includes(w)); });
  const other = () => `<div class="gd-grid">${guideOther().map(([go, img, t, sum]) => guideCard(`data-guide-go="${go}"`, img, t, sum)).join("")}</div>`;
  if (!words.length) {
    const k = guideThemeCur();
    return `<h2 class="gd-h">${GUIDE_THEMES.find(([x]) => x === k)[1]}</h2>${k === "autre" ? other() : guideCards(guidesOf(k))}`;
  }
  if (!hit.length) return `<p class="muted">No guide mentions “${esc(guideSearch)}”.</p>`;
  // Ceux dont le titre correspond d'abord
  const first = (g) => words.every((w) => norm(g.title).includes(w)) ? 0 : 1;
  return `<h2 class="gd-h">${hit.length} guide${hit.length > 1 ? "s" : ""} for “${esc(guideSearch.trim())}”</h2>${guideCards(hit.sort((x, y) => first(x) - first(y)))}`;
}
const guideThemeCur = () => GUIDE_THEMES.some(([k]) => k === state.guideTheme) ? state.guideTheme : "debut";

/* Page d'un guide : grande image, sommaire, une carte par partie */
const gdHead = (img, title, sum, crumb = "", foot = "", cls = "") => `<header class="gp-head ${cls}">${img ? `<i style="background-image:url('${picUrl(img, true)}')"></i>${picImg(img, "", true)}` : ""}<div>${crumb}<h2>${esc(title)}</h2>${sum ? `<p>${esc(sum)}</p>` : ""}${foot}</div></header>`;
function guidePageHtml(g, back = "Guides", head = true) {
  const theme = GUIDE_THEMES.find(([k]) => k === guideTheme(g))?.[1], secs = [];
  for (const b of g.body) { if (b[0] === "h" || !secs.length) secs.push([b[0] === "h" ? b[1] : "In short", []]); if (b[0] !== "h") secs.at(-1)[1].push(b); }
  const see = g.see.map(guideById).filter(Boolean);
  const same = guideView(g) ? guideData.guides.filter((x) => guideView(x) === guideView(g)) : guidesOf(guideTheme(g)), at = same.indexOf(g);
  const step = (x, cls, l) => x ? `<button class="gp-step ${cls}" data-open-guide="${x.id}"><small>${l}</small><b>${esc(x.title)}</b></button>` : "<span></span>";
  const crumb = back ? `<button class="gp-crumb" data-guide-list>← ${back}${back === "Guides" && theme ? ` · ${theme}` : ""}</button>` : "";
  return `<article class="gp">${head ? gdHead(PIC_GUIDE[g.id], g.title, g.sum, crumb) : ""}
    ${gdToc(secs.map(([t], i) => [`gs${i}`, t]))}
    <div class="gp-body gd-page">
      <section class="gp-need"><h3>What you need</h3><ul>${g.need.map((n) => `<li>${gdTxt(n)}</li>`).join("")}</ul>
        ${g.go.length ? `<div class="gd-links">${g.go.map(([t, k, l]) => `<button class="primary small" data-guide-go="${t}:${k}">${esc(l)} →</button>`).join("")}</div>` : ""}</section>
      ${secs.map(([t, b], i) => `<section class="gp-sec" id="gs${i}"><h3>${esc(t)}</h3>${guideBodyHtml(b)}</section>`).join("")}
      ${see.length ? `<h3 class="gp-see">Read next</h3>${guideCards(see)}` : ""}
      ${same.length > 1 && same.length < 26 ? `<div class="gp-steps">${step(same[at - 1], "", "← Previous guide")}${step(same[at + 1], "next", "Next guide →")}</div>` : ""}
      <p class="muted small gp-credit">Guide written for the app, patch ${esc(guideData.patch)} (${esc(guideData.maj)}). Facts checked on <a href="https://ffxiv.consolegameswiki.com/wiki/${encodeURIComponent(g.src)}" target="_blank" rel="noopener">Console Games Wiki ↗</a>, which goes into more detail.</p></div></article>`;
}
// Sommaire : à gauche sur un grand écran, à dérouler sur un petit
const gdToc = (list) => `<details class="gp-toc"${innerWidth > 900 ? " open" : ""}><summary>In this guide</summary><nav>${list.map(([id, t]) => `<button data-toc="${id}">${esc(t)}</button>`).join("")}</nav></details>`;
function bindToc($tab) {
  gdTocNow = null;
  const $t = $tab.querySelector(".gp-toc, .nv-hub .gl-side"), hub = !!$t?.closest(".nv-hub"), btns = $t ? [...$t.querySelectorAll("[data-toc]")] : [];
  if (!btns.length) return;
  const mark = (id) => btns.forEach((b) => { const on = b.dataset.toc === id; b.classList.toggle("on", on); if (on && $t.scrollHeight > $t.clientHeight) $t.scrollTop = b.offsetTop - $t.clientHeight / 2; });
  let now = "", hold = 0;
  btns.forEach((b) => b.addEventListener("click", () => {
    if (innerWidth <= 900) $t.open = false;
    if (hub) { mark(now = b.dataset.toc); hold = Date.now() + 900; }
    document.getElementById(b.dataset.toc).scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }));
  // Partie en cours : la dernière dont le titre est passé sous la barre du haut (tout en bas : la dernière)
  const secs = btns.map((b) => document.getElementById(b.dataset.toc));
  gdTocNow = () => {
    if (!$t.isConnected) return gdTocNow = null;
    if (Date.now() < hold) return;
    const end = innerHeight + scrollY > document.documentElement.scrollHeight - 4;
    const s = end && scrollY ? secs.findLast((x) => x.getBoundingClientRect().top < innerHeight) : secs.findLast((x) => x.getBoundingClientRect().top < 180);
    const id = (s || secs[0]).id; if (id !== now) mark(now = id);
  };
  gdTocNow();
}
let gdTocNow = null;
addEventListener("scroll", () => gdTocNow?.(), { passive: true });
async function openGuide(id) {
  if (!guideData) await loadGuides();
  const v = guideView(guideById(id));
  if (v) {
    guideBack = state.tab === "logs" && !state.contentGuide ? window.scrollY : 0;
    state.tab = "logs"; localStorage.setItem("logsView", v); state.contentGuide = id; state.contentTool = false;
    render(); return window.scrollTo(0, 0);
  }
  if (state.tab === "guides" && !state.guide) guideBack = window.scrollY;
  state.tab = "guides"; state.guide = id; if (guideById(id)) state.guideTheme = guideTheme(guideById(id));
  render(); window.scrollTo(0, 0);
}
function guideGo(target) {
  const [type, key, sub] = target.split(":");
  if (type === "view" || (type === "tool" && CONTENT_TOOLS[key])) { state.tab = "logs"; localStorage.setItem("logsView", key); state.contentGuide = ""; state.contentTool = type === "tool"; }
  else if (type === "tool") { state.tab = "activities"; state.activity = key; }
  else if (type === "raid") { state.tab = "logs"; localStorage.setItem("logsView", "guides"); if (key) localStorage.setItem("raidGuide", key); }
  else if (type === "coll") { const [coll, cat] = key.split("_"); state.tab = "collections"; state.coll = coll; if (cat) state.relicCat = cat; else if (coll === "relics") state.relicCat = "weapons"; resetFilters(); }
  else return navHome(key);
  if (type === "tool" && sub && CONTENT_TOOLS[key]) setToolView(key, sub);
  render(); window.scrollTo(0, 0);
}
function bindGuideOpen($root) {
  $root.querySelectorAll("[data-open-guide]").forEach((b) => b.addEventListener("click", () => openGuide(b.dataset.openGuide)));
  $root.querySelectorAll("[data-guide-go]").forEach((b) => b.addEventListener("click", () => guideGo(b.dataset.guideGo)));
}
function bindGuideTab($tab) {
  bindGuideOpen($tab); bindDonjon($tab); bindToc($tab);
  const $l = document.getElementById("guideList"), mark = () => $tab.querySelectorAll("[data-guide-theme]").forEach((b) => { const on = !guideSearch.trim() && b.dataset.guideTheme === guideThemeCur(); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
  const list = () => { $l.innerHTML = guideListHtml(); bindGuideOpen($l); mark(); };
  if ($l) mark();
  $tab.querySelectorAll("[data-guide-theme]").forEach((b) => b.addEventListener("click", () => { state.guideTheme = b.dataset.guideTheme; guideSearch = ""; $tab.querySelector("#guideSearch").value = ""; list(); navTrack(); scrollTo(0, 0); }));
  $tab.querySelector("[data-guide-retry]")?.addEventListener("click", () => { guideErr = ""; renderTab(); });
  $tab.querySelector("[data-guide-list]")?.addEventListener("click", () => { state.tab === "logs" ? state.contentGuide = "" : state.guide = ""; renderTab(); window.scrollTo(0, guideBack); });
  $tab.querySelector("#guideSearch")?.addEventListener("input", (e) => {
    guideSearch = e.target.value;
    list();
  });
}
const collGuideHtml = () => { const id = state.coll === "relics" ? RELIC_CAT_GUIDE[state.relicCat || "weapons"] : COLL_GUIDE[state.coll]; return id ? `<p class="gd-tool"><button class="ghost small" data-open-guide="${id}">Read the guide</button></p>` : ""; };
const toolGuideHtml = (tool) => TOOL_GUIDE[tool] ? `<button class="ghost small" data-open-guide="${TOOL_GUIDE[tool]}">Read the guide</button>` : "";
async function searchGuides(nq) {
  await loadGuides();
  return (guideData?.guides || []).filter((g) => norm(g.title + " " + g.sum).includes(nq)).slice(0, 4)
    .map((g) => ({ kind: "guide", id: g.id, label: g.title, sub: "Guide", emoji: g.icon }));
}
