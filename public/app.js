// XIVStatisfy — fiche et jobs via notre serveur (Lodestone), collections via l'API FFXIV Collect.
const COLLECT = "https://ffxivcollect.com/api";
const LEVEL_CAP = 100;
const DEFAULT_WORLD = "Lich";
const PAGE = 300; // éléments affichés à la fois dans une collection

const COLLECTIONS = [
  { key: "mounts", label: "Montures" },
  { key: "minions", label: "Mascottes" },
  { key: "achievements", label: "Hauts faits" },
  { key: "orchestrions", label: "Orchestrions" },
  { key: "emotes", label: "Émotes" },
  { key: "hairstyles", label: "Coiffures" },
  { key: "facewear", label: "Lunettes" },
  { key: "fashions", label: "Accessoires de mode" },
  { key: "bardings", label: "Bardes de chocobo" },
  { key: "frames", label: "Cadres de portrait" },
  { key: "spells", label: "Sorts de Mage bleu" },
  { key: "relics", label: "Reliques" },
  { key: "beasts", label: "Bêtes du Dresseur" },
  { key: "cards", label: "Cartes Triple Triad" },
];
// Catalogues qui ne sont pas à l'adresse habituelle sur FFXIV Collect
const CATALOG_PATH = { cards: "triad/cards" };
// Menu de Collections, rangé par thème
const COLL_GROUPS = [
  ["Essentiels", ["mounts", "minions", "achievements", "relics"]],
  ["Apparence", ["hairstyles", "facewear", "fashions", "frames", "bardings"]],
  ["Loisirs", ["emotes", "orchestrions", "cards"]],
  ["Jobs limités", ["spells", "beasts"]],
  ["Suivi", ["events", "farms"]],
];
const EXTRA_COLLS = { events: "Événements saisonniers", farms: "Mes farms" }; // pages spéciales, pas des collections FFXIV Collect
const collLabel = (key) => COLLECTIONS.find((k) => k.key === key)?.label || EXTRA_COLLS[key] || key;

// Reliques : rangées par catégorie puis par lignée (armes antiques, anima, Eurêka...)
const RELIC_CATS = [["weapons", "Armes reliques"], ["ultimate", "Armes fatales"], ["tools", "Outils d'artisan"], ["armor", "Armures"]];
const EXPANSIONS = { 2: "A Realm Reborn", 3: "Heavensward", 4: "Stormblood", 5: "Shadowbringers", 6: "Endwalker", 7: "Dawntrail" };

const state = {
  charId: localStorage.getItem("charId"),
  char: null,
  collect: undefined, // undefined = pas chargé, null = personnage absent de FFXIV Collect
  tab: "overview",
  coll: "mounts",
  filter: "all",
  sort: "order",
  query: "",
  shown: PAGE,
  lists: {}, // cache des listes : { mounts: { items: [...] } | { error } }
  friends: JSON.parse(localStorage.getItem("friends") || "[]"), // [{ id, name, world, avatar }]
  duelFriend: null,
  duelColl: "mounts",
  collView: {}, // vue choisie par collection (grille / guide)
  source: "", // filtre par type de source dans le guide
  logs: { status: null, zones: null, expId: null, zoneId: null, diff: null, results: {} },
};
const people = {}; // id -> { char, collect } pour les amis
const ownedSets = {}; // "id/collection" -> Promise<Set d'ids possédés>
const saveFriends = () => localStorage.setItem("friends", JSON.stringify(state.friends));

const catalogs = {}; // catalogues FFXIV Collect en français, partagés entre personnages
const $app = document.getElementById("app");
const $switch = document.getElementById("switchChar");
const $modal = document.getElementById("modal");
const $modalBody = document.getElementById("modalBody");

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const num = (n) => Number(n || 0).toLocaleString("fr-FR");

async function getJson(url) {
  // Le serveur de l'appli peut redémarrer : on réessaie avant d'annoncer une panne
  const own = url.startsWith("/"), again = (ms) => (e) => { if (!own) throw e; return new Promise((r) => setTimeout(r, ms)).then(() => fetch(url)); };
  const res = await fetch(url).catch(again(1500)).catch(again(3000)).catch((e) => { throw own ? new Error("l'appli a perdu son serveur. Ferme-la complètement, puis rouvre-la avec son icône.") : e; });
  if (!res.ok) throw Object.assign(new Error((await res.json().catch(() => ({}))).error || "Erreur " + res.status), { status: res.status });
  return res.json();
}

/* ---------- Recherche de personnage ---------- */
// Personnages déjà ouverts, pour passer de l'un à l'autre en un clic
const getRecent = () => JSON.parse(localStorage.getItem("recentChars") || "[]");
function rememberChar(c) {
  const list = [{ id: c.id, name: c.name, world: c.world, avatar: c.avatar }, ...getRecent().filter((r) => r.id !== c.id)];
  localStorage.setItem("recentChars", JSON.stringify(list.slice(0, 6)));
}

function renderSearch(message) {
  state.screen = "search"; // empêche un chargement en retard de réafficher la fiche par-dessus
  $switch.classList.add("hidden");
  const current = state.char; // personnage affiché avant d'ouvrir cet écran
  const recent = getRecent().filter((r) => r.id !== current?.id);
  $app.innerHTML = `
    ${current ? `<button class="ghost back" id="back">← Retour à ${esc(current.name)}</button>` : ""}
    ${recent.length ? `
      <section class="search panel">
        <h1>Tes personnages</h1>
        <div class="results">${recent.map((c) => `
          <div class="recent">
            <button class="result" data-id="${esc(c.id)}">
              <img src="${esc(c.avatar)}" alt="">
              <span><b>${esc(c.name)}</b><br><span class="muted">${esc(c.world)}</span></span>
            </button>
            <button class="remove" data-forget="${esc(c.id)}" title="Retirer de la liste">×</button>
          </div>`).join("")}
        </div>
      </section>` : ""}
    <section class="search panel">
      <h1>${recent.length || current ? "Chercher un autre personnage" : "Trouve ton personnage"}</h1>
      <p class="muted">Tape le nom de ton personnage et son serveur. Les infos viennent du Lodestone et de FFXIV Collect.</p>
      <form id="searchForm">
        <input name="name" placeholder="Prénom Nom" required minlength="2" autocomplete="off">
        <input name="world" placeholder="Serveur" value="${esc(DEFAULT_WORLD)}">
        <button class="primary">Chercher</button>
      </form>
      ${message ? `<p class="error">${esc(message)}</p>` : ""}
      <div class="results" id="results"></div>
    </section>
    <p class="lang-pick">${RG_LANGS.map(([k, n]) => `<button class="ghost small" data-lang="${k}" aria-pressed="${(k === "en") === RG_EN}">${n}</button>`).join("")}</p>`;
  $app.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => rgLang(b.dataset.lang)));
  const form = document.getElementById("searchForm");
  document.getElementById("back")?.addEventListener("click", () => {
    state.screen = "char";
    $switch.classList.remove("hidden");
    render();
  });
  $app.querySelectorAll(".recent [data-id]").forEach((b) => b.addEventListener("click", () => selectChar(b.dataset.id)));
  $app.querySelectorAll("[data-forget]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("recentChars", JSON.stringify(getRecent().filter((r) => r.id !== b.dataset.forget)));
    renderSearch(message);
  }));
  if (!recent.length) form.name.focus();
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const $r = document.getElementById("results");
    $r.innerHTML = `<p class="loading">Recherche sur le Lodestone…</p>`;
    try {
      const list = await getJson(`/api/search?name=${encodeURIComponent(form.name.value)}&world=${encodeURIComponent(form.world.value)}`);
      if (!list.length) return ($r.innerHTML = `<p class="muted">Aucun personnage trouvé.</p>`);
      $r.innerHTML = list.map((c) => `
        <button class="result" data-id="${esc(c.id)}">
          <img src="${esc(c.avatar)}" alt="">
          <span><b>${esc(c.name)}</b><br><span class="muted">${esc(c.world)}</span></span>
        </button>`).join("");
      $r.querySelectorAll(".result").forEach((b) => b.addEventListener("click", () => selectChar(b.dataset.id)));
    } catch (err) {
      $r.innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  });
}

function selectChar(id) {
  localStorage.setItem("charId", id);
  Object.assign(state, { charId: id, char: null, collect: undefined, lists: {}, tab: "overview" });
  loadChar();
}

/* ---------- Chargement ---------- */
async function loadChar() {
  state.screen = "char";
  const id = state.charId;
  $switch.classList.remove("hidden");
  $app.innerHTML = `<p class="loading">Chargement du personnage…</p>`;
  let char;
  try {
    char = await getJson(`/api/character/${id}`);
  } catch (err) {
    if (id === state.charId && state.screen === "char") renderSearch("Impossible de charger le personnage : " + err.message);
    return;
  }
  if (id !== state.charId) return; // un autre personnage a été choisi entre-temps
  state.char = char;
  rememberChar(char);
  render();
  let collect;
  try {
    collect = await getJson(`${COLLECT}/characters/${id}`);
  } catch (err) {
    collect = null;
  }
  if (id !== state.charId) return;
  state.collect = collect;
  snapshot(); // historique : une photo par jour
  render();
}

// Catalogue complet d'une collection, en français (partagé entre tous les personnages)
function getCatalog(key) {
  if (!catalogs[key])
    catalogs[key] = getJson(`${COLLECT}/${CATALOG_PATH[key] || key}?language=fr`).then((r) => key === "orchestrions" ? r.results.map((i) => ({ ...i, icon: picUrl(ICO_COLL.orchestrions, true) })) : r.results) // image du site absente
      .catch((e) => { delete catalogs[key]; throw e; });
  return catalogs[key];
}

/* ---------- Données perso par personnage : notes, objets cochés à la main, compteurs ---------- */
const perso = (name) => JSON.parse(localStorage.getItem(`${name}:${state.charId}`) || "{}");
const persoSave = (name, v) => localStorage.setItem(`${name}:${state.charId}`, JSON.stringify(v));
const getNote = (coll, id) => perso("notes")[`${coll}:${id}`] || "";
function setNote(coll, id, text) {
  const n = perso("notes"), k = `${coll}:${id}`;
  text.trim() ? (n[k] = text) : delete n[k];
  persoSave("notes", n);
}
const manualSet = (coll) => new Set(perso("manual")[coll] || []);
function setManual(coll, id, on) {
  const m = perso("manual"), set = new Set(m[coll] || []);
  on ? set.add(id) : set.delete(id);
  set.size ? (m[coll] = [...set]) : delete m[coll];
  persoSave("manual", m);
  delete ownedSets[state.charId + "/" + coll]; delete state.lists[coll]; // tout se recalcule avec le cochage
}
const getCounters = () => perso("counters");
const saveCounters = (c) => persoSave("counters", c);

// Ids des objets possédés par un personnage dans une collection (pour soi : + ce qu'on a coché à la main)
async function getOwned(id, key) {
  const api = await fetchOwned(id, key);
  if (id !== state.charId) return api;
  const man = manualSet(key);
  return man.size ? new Set([...api, ...man]) : api;
}
function fetchOwned(id, key) {
  const k = id + "/" + key;
  if (!ownedSets[k])
    ownedSets[k] = getJson(`${COLLECT}/characters/${id}/${key}/owned`).then((l) => new Set(l.map((i) => i.id)))
      .catch((e) => { delete ownedSets[k]; throw e; });
  return ownedSets[k];
}

async function loadList(key) {
  if (state.lists[key]) return;
  state.lists[key] = { loading: true };
  try {
    // Les listes du personnage sont toujours en anglais : on prend le catalogue en français
    // et on y coche ce que le personnage possède.
    let secret = false; // collection privée : on montre le catalogue, sans savoir ce que tu as
    const [apiIds, catalog] = await Promise.all([fetchOwned(state.charId, key).catch((e) => { if (e.status !== 403) throw e; secret = true; return new Set; }), getCatalog(key)]);
    // Cochés à la main : on les retire tout seuls dès que FFXIV Collect les voit
    const man = manualSet(key);
    const seen = [...man].filter((id) => apiIds.has(id));
    if (seen.length) { const m = perso("manual"); m[key] = (m[key] || []).filter((id) => !apiIds.has(id)); if (!m[key].length) delete m[key]; persoSave("manual", m); seen.forEach((id) => man.delete(id)); }
    const notes = perso("notes");
    state.lists[key] = { secret, items: catalog.map((i) => ({ ...i, _owned: apiIds.has(i.id) || man.has(i.id), _manual: man.has(i.id), _note: !!notes[`${key}:${i.id}`] })) };
  } catch (err) {
    state.lists[key] = { error: err.status === 404 ? "absent" : err.message };
  }
  if (state.tab === "collections" && state.coll === key) renderTab();
}

/* ---------- Page personnage ---------- */
function render() {
  const c = state.char;
  if (!c || state.screen !== "char") return;
  $app.innerHTML = `
    ${state.tab === "overview" ? `<section class="hero">
      ${picImg(112614, "hero-bg", true)}
      <img src="${esc(c.avatar)}" alt="">
      <div>
        <h1>${esc(c.name)}${starHtml(c.id)}</h1>
        <div class="sub">${c.title ? esc(c.title) + " · " : ""}${esc(c.world)}${c.freeCompany ? " · " + esc(c.freeCompany.name) : ""}</div>
      </div>
      <div id="heroLv"></div>
    </section>` : ""}
    <section id="tab"></section>
    <section id="tabExtra"></section>
    ${["overview", "settings"].includes(state.tab) ? backupHtml() : ""}`;
  bindBackup();
  navTabsHtml();
  renderTab();
  if (state.tab === "overview") { lvGet(state.charId); lvHero(); }
  if (so.for !== soKey()) soLoad();
}

function renderTab() {
  const $tab = document.getElementById("tab");
  if (!$tab) return;
  if (state.tab === "overview") { $tab.innerHTML = overviewHtml(); bindOverview($tab); }
  if (state.tab === "jobs") { $tab.innerHTML = jobsHtml(); bindGuides($tab); bindBis($tab); }
  if (state.tab === "collections") { $tab.innerHTML = collectionsHtml(); bindCollections(); bindGuideOpen($tab); }
  if (state.tab === "friends") { $tab.innerHTML = soHtml(); bindSo($tab); }
  if (state.tab === "settings") { $tab.innerHTML = reglagesHtml(); bindReglages($tab); }
  if (state.tab === "logs") { $tab.innerHTML = logsHtml(); bindLogs(); }
  if (state.tab === "live") { $tab.innerHTML = actHtml(); bindAct($tab); }
  if (state.tab === "guides") { $tab.innerHTML = guidesHtml(); bindGuideTab($tab); }
  if (state.tab === "activities") { $tab.innerHTML = activitiesHtml(); bindActivities($tab); bindGuideOpen($tab); }
  renderLynn(); bindNav($tab); navTrack();
  picPanels($tab);
  $tab.querySelectorAll("[data-goto]").forEach((el) =>
    el.addEventListener("click", () => { state.tab = "collections"; state.coll = el.dataset.goto; resetFilters(); render(); }));
  $tab.querySelectorAll("[data-retry]").forEach((el) =>
    el.addEventListener("click", () => {
      state.collect = undefined; state.lists = {};
      for (const k in ownedSets) if (k.startsWith(state.charId + "/")) delete ownedSets[k];
      loadChar();
    }));
}

function collectNotice() {
  if (state.collect === undefined) return `<p class="loading">Chargement des collections…</p>`;
  if (state.collect === null)
    return `<div class="notice">
      <b>Ton personnage n'est pas encore sur FFXIV Collect.</b><br>
      Pour voir tes collections, va sur <a href="https://ffxivcollect.com" target="_blank" rel="noopener">ffxivcollect.com</a>,
      cherche « ${esc(state.char.name)} » sur ${esc((state.char.world || "").split(" ")[0])} et sélectionne-le. Il faut aussi que tes
      hauts faits soient publics sur le Lodestone.<br><br>
      <button class="ghost" data-retry>Réessayer</button>
    </div>`;
  return "";
}

// Classement : serveur si dispo, sinon centre de données, sinon mondial
function rankKpi(rank, label) {
  if (!rank) return "";
  const [value, where] = rank.server ? [rank.server, "sur le serveur"]
    : rank.data_center ? [rank.data_center, "sur le centre de données"]
    : rank.global ? [rank.global, "dans le monde"] : [];
  return value ? `<div class="kpi"><b>#${num(value)}</b><span>${label} ${where}</span></div>` : "";
}

function overviewHtml() {
  const c = state.char, col = state.collect;
  const infos = c.infos.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("");
  let stats = collectNotice();
  if (col) {
    const ach = col.achievements || {};
    const r = col.rankings || {};
    stats = `
      <div class="kpis">
        ${ach.points ? `<div class="kpi"><b>${num(ach.points)}</b><span>points de hauts faits</span></div>` : ""}
        ${rankKpi(r.mounts, "montures")}
        ${rankKpi(r.minions, "mascottes")}
        ${rankKpi(r.achievements, "hauts faits")}
      </div>
      <div class="stats">
        ${COLLECTIONS.filter((k) => col[k.key]).map((k) => {
          const s = col[k.key], p = pct(s.count, s.total);
          return `<button class="stat${s.count ? "" : " zero"}" data-goto="${k.key}">${picImg(ICO_COLL[k.key], "stat-ico")}
            <span class="label">${k.label}</span><span class="value">${s.public === false && !s.count ? `<small>privé</small>` : `${num(s.count)} <small>/ ${num(s.total)}</small>`}</span>
            <span class="bar"><span style="width:${p}%"></span></span></button>`;
        }).join("")}
      </div>
      <p class="muted small" style="margin:12px 0 0">Mis à jour sur FFXIV Collect ${col.last_parsed ? "le " + new Date(col.last_parsed).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "à une date inconnue"}</p>`;
  }
  return `
    ${rgSec("soir", soirHtml())}
    <div class="overview${["semaine", "souhaits", "objectifs", "compteurs"].every((k) => rgCfg().secOff.includes(k)) ? " no-side" : ""}${rgCfg().secOff.includes("perso") ? " no-info" : ""}">
      <div class="panel ov-info">
        <div class="ov-vis">
        ${c.portrait ? `<img class="portrait" src="${esc(c.portrait)}" alt="Portrait de ${esc(c.name)}">` : ""}
        ${a3OvHtml()}
        </div>
        <dl class="infos">${infos}
          ${c.freeCompany ? `<div><dt>Compagnie libre</dt><dd><a href="https://fr.finalfantasyxiv.com/lodestone/freecompany/${esc(c.freeCompany.id)}/" target="_blank" rel="noopener">${esc(c.freeCompany.name)}</a></dd></div>` : ""}
        </dl>
      </div>
      <div class="ov-side">${rgSec("semaine", weeklyHtml())}<div class="stack">${rgSec("souhaits", wishHtml())}${rgSec("objectifs", goalsHtml())}${rgSec("compteurs", countersHtml())}</div></div>
      <div class="panel ov-coll"${rgCfg().secOff.includes("coll") ? " hidden" : ""}>
        <h2>Collections</h2>
        ${stats}
      </div>
    </div>
    ${rgSec("news", newsHtml())}
    ${rgSec("histo", historyHtml())}`;
}

function jobsHtml() {
  const all = state.char.roles.flatMap((r) => r.jobs);
  const unlocked = all.filter((j) => j.level > 0);
  const maxed = all.filter((j) => j.level >= LEVEL_CAP);
  const best = unlocked.reduce((m, j) => (j.level > (m?.level || 0) ? j : m), null);
  return `
    ${gdHead(112294, "Jobs", `${unlocked.length} jobs débloqués sur ${all.length}, ${maxed.length} au niveau ${LEVEL_CAP}. ${best ? `Le plus avancé : ${best.name}, niveau ${best.level}.` : ""}`, "", "", "pg-head")}
    ${gearHtml()}
    ${guidesPanelHtml()}
    ${bisPanelHtml()}
    <div class="roles">
      ${state.char.roles.map((r) => `
        <div class="panel">
          <h2>${esc(r.role)}</h2>
          ${r.jobs.map((j) => `
            <div class="job ${j.level ? "" : "locked"} ${j.level >= LEVEL_CAP ? "max" : ""}" title="${esc(j.exp)}">
              <img src="${esc(j.icon)}" alt="">
              <div>${esc(j.name)}<div class="bar"><span style="width:${pct(j.level, LEVEL_CAP)}%"></span></div></div>
              <div class="lvl">${j.level || "–"}</div>
              ${BALANCE[j.name] ? `<button class="job-guide" data-guide="${esc(j.name)}" title="Guide : ${esc(j.name)}" aria-label="Guide ${esc(j.name)}">Guide</button>` : bisHas(j.name) ? `<button class="job-guide" data-bis="${esc(j.name)}" title="Équipement : ${esc(j.name)}" aria-label="Équipement ${esc(j.name)}">💎</button>` : ""}
            </div>`).join("")}
        </div>`).join("")}
    </div>
    ${fieldLevelsHtml()}
    <div class="overview-extras">${raidJobHtml()}${toLevelHtml()}</div>`;
}

// Niveaux d'Eurêka, de Bozja et de Lunule, lus sur le Lodestone (max : null quand il n'est pas connu avec certitude)
const FIELD_LEVELS = [["eureka", "Eurêka", "Niveau élémentaire", 60], ["bozja", "Bozja", "Niveau de résistant", 25], ["lunule", "Île de Lunule", "Niveau de savoir", null]];
function fieldLevelsHtml() {
  const F = state.char.fields;
  if (!F) return "";
  // "19 346 / 1 373 769" -> [19346, 1373769] ; "--" quand il n'y a plus rien à gagner
  const xp = (t) => { const n = (t || "").split("/").map((x) => parseInt(x.replace(/\D/g, ""), 10)); return n[0] >= 0 && n[1] > 0 ? n : null; };
  const row = (name, lvl, max, exp, icon) => {
    const x = xp(exp);
    return `<div class="job ${max ? "max" : ""} ${icon ? "" : "field-main"}">${icon ? `<img src="${esc(icon)}" alt="">` : ""}
      <div>${esc(name)}<div class="bar"><span style="width:${max ? 100 : x ? pct(x[0], x[1]) : 0}%"></span></div>
        ${max || x ? `<small class="muted">${max || `${num(x[0])} / ${num(x[1])} vers le niveau ${lvl + 1}`}</small>` : ""}</div>
      <div class="lvl">${lvl}</div></div>`;
  };
  return `<h2 class="field-title">Eurêka, Bozja et Lunule</h2><div class="roles">${FIELD_LEVELS.map(([key, title, label, max]) => {
    const f = F[key];
    return `<div class="panel"><h2>${title}</h2>${f ? row(label, f.level, max && f.level >= max ? "Niveau maximum" : "", f.exp) : `<p class="muted">Pas encore commencé.</p>`}
      ${f?.jobs?.length ? `<h3>Jobs fantômes</h3>${f.jobs.map((j) => row(j.name, j.level, j.master ? "Maîtrisé" : "", j.exp, j.icon)).join("")}` : ""}</div>`;
  }).join("")}</div>`;
}

// Vue de la collection : "grid" (icônes) ou "guide" (où obtenir chaque objet). Les bêtes s'ouvrent en guide.
const collView = () => state.collView[state.coll] || (state.coll === "beasts" ? "guide" : "grid");
// Collections liées à un job limité : on compare le niveau requis à ton niveau dans ce job
const LEVEL_JOBS = { beasts: /Dresseur|Beastmaster/i, spells: /Mage bleu|Blue Mage/i };

function resetFilters() {
  state.query = ""; state.shown = PAGE; state.source = ""; state.patch = ""; state.reward = "";
  if (collView() === "guide") { state.filter = "missing"; state.sort = LEVEL_JOBS[state.coll] ? "level" : "easy"; }
  else { state.filter = "all"; state.sort = "order"; }
}

// Menu latéral (PC) / liste déroulante (téléphone), avec ta progression dans chaque collection
function collNavHtml() {
  const col = state.collect;
  const stat = (key) => {
    const s = col?.[key];
    if (!s) return { txt: "", p: 0 };
    return { txt: s.public === false ? "privé" : `${num(s.count)} / ${num(s.total)}`, p: pct(s.count, s.total) };
  };
  return `
    <nav class="coll-nav" aria-label="Collections">
      <select id="collSelect" class="coll-select" aria-label="Collection">
        ${COLL_GROUPS.map(([g, keys]) => `<optgroup label="${esc(g)}">${keys.map((k) =>
          `<option value="${k}" ${k === state.coll ? "selected" : ""}>${esc(collLabel(k))}${stat(k).txt ? " · " + stat(k).txt : ""}</option>`).join("")}</optgroup>`).join("")}
      </select>
      <div class="coll-menu">
        ${COLL_GROUPS.map(([g, keys]) => `
          <div class="coll-group">${esc(g)}</div>
          ${keys.map((k) => {
            const s = stat(k);
            return `<button class="coll-link ${k === state.coll ? "active" : ""}" data-coll="${k}">
              ${picImg(ICO_COLL[k], "coll-pic")}<span class="coll-name">${esc(collLabel(k))}</span>
              <span class="coll-count">${s.txt}</span>
              <span class="bar"><span style="width:${s.p}%"></span></span>
            </button>`;
          }).join("")}`).join("")}
      </div>
    </nav>`;
}

function collectionsHtml() {
  return `<div class="coll-layout">${collNavHtml()}<div class="coll-main">
    ${collHeadHtml()}${collectionBodyHtml()}</div></div>`;
}

// Bandeau d'une collection : son image, son nom, où tu en es et son guide
function collHeadHtml() {
  const l = state.lists[state.coll]?.items, items = l && (state.coll === "relics" ? l.filter((i) => i.type?.category === (state.relicCat || "weapons")) : l), n = items?.filter((i) => i._owned).length, p = items ? pct(n, items.length) : 0;
  return `<header class="coll-heading">${picImg(picColl(state.coll), "", true)}<div><h2>${esc(collLabel(state.coll))}</h2>${items?.length ? `<p><b>${num(n)}</b> sur ${num(items.length)}, ${p} %</p><div class="bar"><span style="width:${p}%"></span></div>` : ""}</div>${collGuideHtml()}</header>`;
}

function collectionBodyHtml() {
  const notice = collectNotice();
  let chips = "";
  if (notice) return chips + notice;
  if (state.coll === "events") return eventsHtml();
  if (state.coll === "farms") return farmsLogHtml();

  const list = state.lists[state.coll];
  if (!list || list.loading) { loadList(state.coll); return chips + `<p class="loading">Chargement…</p>`; }
  if (list.error) return chips + `<p class="error">${esc(list.error === "absent" ? "Collection introuvable." : list.error)}</p>`;
  if (state.coll === "relics") return relicsHtml(list);
  if (list.secret) chips += `<div class="notice">Cette collection est privée sur FFXIV Collect : l'appli ne sait pas ce que tu as déjà. Tu peux quand même tout parcourir et lire les guides.
    Pour voir ta progression, synchronise-la avec le plugin FFXIV Collect, ou coche tes objets à la main dans leur fiche.</div>`;
  const view = collView();
  const viewToggle = `<div class="picker-row view-toggle"><div class="seg">
    <button class="${view === "grid" ? "active" : ""}" data-coll-view="grid">▦ Grille</button>
    <button class="${view === "guide" ? "active" : ""}" data-coll-view="guide">☰ Liste</button>
  </div></div>`;
  if (state.coll === "achievements" && state.reward) { loadToolData("recompenses"); }
  if (view === "guide") return chips + guideHtml(list, viewToggle);

  const q = state.query.trim().toLowerCase();
  const patchOk = (i) => !state.patch || (state.patch.endsWith(".x") ? String(i.patch || "").startsWith(state.patch.slice(0, -1)) : String(i.patch || "") === state.patch);
  let items = list.items.filter((i) =>
    (state.filter === "all" || (state.filter === "owned") === i._owned) && patchOk(i) && rewardOk(i) &&
    (!q || (i.name || "").toLowerCase().includes(q) || (i.category?.name || "").toLowerCase().includes(q)));
  const rarity = (i) => parseFloat(i.owned) || 0;
  const sorters = {
    order: (a, b) => (a.order ?? a.id) - (b.order ?? b.id),
    rare: (a, b) => rarity(a) - rarity(b),
    name: (a, b) => (a.name || "").localeCompare(b.name || "", "fr"),
    patch: (a, b) => parseFloat(b.patch || 0) - parseFloat(a.patch || 0),
  };
  items.sort(sorters[state.sort]);
  const cardsHint = state.coll === "cards" && !list.items.some((i) => i._owned && !i._manual)
    ? `<div class="notice">Aucune carte vue pour l'instant : FFXIV Collect ne connaît tes cartes que si tu les synchronises avec son plugin
        (ou si tu les coches sur leur site). En attendant, tu peux cocher une carte à la main en cliquant dessus.</div>` : "";
  const cardsLink = state.coll === "cards" ? `<p class="muted small">🃏 Où trouver chaque carte, PNJ et règles :
      <a href="https://arrtripletriad.com/fr/obtention" target="_blank" rel="noopener">ARR: Triple Triad ↗</a></p>` : "";
  return chips + cardsHint + cardsLink + `
    <div class="toolbar coll-bar">
      <input id="q" placeholder="Rechercher…" value="${esc(state.query)}">
      <select id="filter">
        <option value="all">Tous</option><option value="owned">Obtenus</option><option value="missing">Manquants</option>
      </select>
      <select id="sort">
        <option value="order">Ordre du jeu</option><option value="rare">Les plus rares</option>
        <option value="name">Nom</option><option value="patch">Patch récent</option>
      </select>
      ${rewardSelectHtml()}${patchSelectHtml(list.items)}
      ${viewToggle}
    </div>
    <p class="muted small coll-n">${num(items.length)} résultat${items.length > 1 ? "s" : ""}</p>
    <div class="grid">
      ${items.slice(0, state.shown).map((i) => `
        <div class="item ${i._owned ? "owned" : "missing"}" data-id="${i.id}" title="${esc(i.name)}">
          ${parseFloat(i.owned) < 5 ? `<span class="rare">★</span>` : ""}${itemBadges(i)}${rewardBadge(i)}
          <img src="${esc(i.icon || i.image)}" alt="" loading="lazy">
          <div class="name">${esc(i.name)}</div>
        </div>`).join("")}
    </div>
    ${items.length > state.shown ? `<p style="text-align:center"><button class="ghost" id="more">Afficher plus</button></p>` : ""}`;
}

// Choix du patch : « Tout 7.x » puis chaque patch, du plus récent au plus ancien
const EXP_NAMES = { 2: "A Realm Reborn", 3: "Heavensward", 4: "Stormblood", 5: "Shadowbringers", 6: "Endwalker", 7: "Dawntrail" };
function patchSelectHtml(items) {
  const patches = [...new Set(items.map((i) => i.patch).filter(Boolean))].sort((a, b) => parseFloat(b) - parseFloat(a) || String(b).localeCompare(String(a)));
  if (!patches.length) return "";
  const majors = [...new Set(patches.map((p) => String(p).split(".")[0]))];
  return `<select id="patch" title="Patch">
    <option value="">Tous les patchs</option>
    ${majors.map((m) => `<optgroup label="${m}.x${EXP_NAMES[m] ? " · " + EXP_NAMES[m] : ""}">
      <option value="${m}.x" ${state.patch === m + ".x" ? "selected" : ""}>Tout ${m}.x</option>
      ${patches.filter((p) => String(p).split(".")[0] === m).map((p) => `<option value="${esc(p)}" ${state.patch === String(p) ? "selected" : ""}>Patch ${esc(p)}</option>`).join("")}
    </optgroup>`).join("")}
  </select>`;
}
const itemBadges = (i) => (i._manual || i._note) ? `<span class="item-badges">${i._manual ? `<span title="Coché à la main">✋</span>` : ""}${i._note ? `<span title="Une note">📝</span>` : ""}</span>` : "";
const itemHtml = (i) => `
  <div class="item ${i._owned ? "owned" : "missing"}" data-id="${i.id}" title="${esc(i.name)}">
    ${parseFloat(i.owned) < 5 ? `<span class="rare">★</span>` : ""}${itemBadges(i)}
    <img src="${esc(i.icon || i.image)}" alt="" loading="lazy">
    <div class="name">${esc(i.name)}</div>
  </div>`;

function relicsHtml(list) {
  const cat = state.relicCat || "weapons";
  const inCat = list.items.filter((i) => i.type?.category === cat);
  const q = state.query.trim().toLowerCase();
  // Une lignée = un type FFXIV Collect (ex. « Armes antiques »)
  const lines = new Map();
  for (const i of inCat) {
    const k = i.type.name;
    if (!lines.has(k)) lines.set(k, { type: i.type, items: [] });
    lines.get(k).items.push(i);
  }
  const sorted = [...lines.values()].sort((a, b) =>
    (b.type.expansion ?? -1) - (a.type.expansion ?? -1) || (a.type.order ?? 0) - (b.type.order ?? 0));
  return `
    ${picCards(RELIC_CATS.map(([k, l]) => [k, l, PIC_GUIDE[RELIC_CAT_GUIDE[k]]]), "relic-cat", cat)}
    <p class="muted">${sorted.filter((l) => l.items.some((i) => i._owned)).length} lignées commencées sur ${sorted.length}</p>
    <div class="toolbar">
      <input id="q" placeholder="Rechercher une arme…" value="${esc(state.query)}">
      <select id="filter">
        <option value="all">Toutes</option><option value="owned">Obtenues</option><option value="missing">Manquantes</option>
      </select>
    </div>
    ${sorted.map((l) => {
      const owned = l.items.filter((i) => i._owned).length;
      const shown = l.items
        .filter((i) => (state.filter === "all" || (state.filter === "owned") === i._owned) && (!q || i.name.toLowerCase().includes(q)))
        .sort((a, b) => (a.order ?? a.id) - (b.order ?? b.id));
      if (!shown.length) return "";
      return `
        <details class="panel relic-line" ${owned || q || state.filter !== "all" ? "open" : ""}>
          <summary>
            ${picImg(PIC_GUIDE[RELIC_LINE_GUIDE[l.type.name]], "relic-pic")}<span class="relic-title"><b>${esc(l.type.name)}</b>
              <span class="muted small">${esc(EXPANSIONS[l.type.expansion] || "Hors extension")} · ${l.type.jobs} jobs</span></span>
            <span class="relic-progress"><b>${owned} / ${l.items.length}</b>
              <span class="bar"><span style="width:${pct(owned, l.items.length)}%"></span></span></span>
          </summary>
          ${RELIC_LINE_GUIDE[l.type.name] ? `<p class="gd-tool"><button class="ghost small" data-open-guide="${RELIC_LINE_GUIDE[l.type.name]}">📖 Comment l'obtenir</button></p>` : ""}
          <div class="grid">${shown.map(itemHtml).join("")}</div>
        </details>`;
    }).join("") || `<p class="muted">Aucun résultat.</p>`}
    <p class="muted">Les lignées commencées sont ouvertes ; clique sur une lignée pour l'ouvrir ou la fermer.</p>
    ${relicChainHtml(inCat)}`;
}

/* ---------- Mode Guide : où obtenir chaque objet ---------- */
const OWNED_WORD = { beasts: "domptées", spells: "appris", achievements: "obtenus" };

// Sources d'un objet ; les hauts faits et les cadres n'en ont pas chez FFXIV Collect
function itemSources(i) {
  if (i.sources?.length) return i.sources;
  if (i.category?.name && i.description) return [{ type: i.category.name, text: i.description }];
  if (i.item_name) return [{ type: "Objet", text: i.item_name }];
  return [];
}
// Niveau requis lu dans le texte des sources (« Lv 4 Wild Dodo - ... »)
function itemLevel(i) {
  const lv = itemSources(i).map((s) => parseInt((s.text.match(/\bLv\.?\s*(\d+)/i) || [])[1], 10)).filter((n) => !isNaN(n));
  return lv.length ? Math.min(...lv) : null;
}

function guideHtml(list, viewToggle = "") {
  const key = state.coll;
  const jobRe = LEVEL_JOBS[key];
  const job = jobRe ? state.char.roles.flatMap((r) => r.jobs).find((j) => jobRe.test(j.name)) : null;
  const myLv = job?.level || 0;
  const q = state.query.trim().toLowerCase();
  const all = list.items.map((i) => ({ ...i, _src: itemSources(i), _lv: itemLevel(i) }));
  const hasLevels = all.some((i) => i._lv !== null);
  const owned = all.filter((i) => i._owned).length;
  const reach = (i) => !i._owned && i._lv !== null && i._lv <= myLv;

  // Types de source, avec le nombre d'objets qu'il te manque dans chacun
  const types = new Map();
  for (const i of all) for (const t of new Set(i._src.map((s) => s.type))) {
    const c = types.get(t) || { total: 0, missing: 0 };
    c.total++; if (!i._owned) c.missing++;
    types.set(t, c);
  }
  const typeList = [...types.entries()].sort((a, b) => b[1].missing - a[1].missing || a[0].localeCompare(b[0], "fr"));

  const rarity = (i) => parseFloat(i.owned) || 0;
  const sorters = {
    easy: (a, b) => rarity(b) - rarity(a),
    rare: (a, b) => rarity(a) - rarity(b),
    level: (a, b) => (a._lv ?? 999) - (b._lv ?? 999) || rarity(b) - rarity(a),
    patch: (a, b) => parseFloat(b.patch || 0) - parseFloat(a.patch || 0),
    name: (a, b) => (a.name || "").localeCompare(b.name || "", "fr"),
  };
  const items = all.filter((i) => {
    if (!rewardOk(i)) return false;
    if (state.filter === "owned" && !i._owned) return false;
    if (state.filter === "missing" && i._owned) return false;
    if (state.filter === "reach" && !reach(i)) return false;
    if (state.source && !i._src.some((s) => s.type === state.source)) return false;
    return !q || (i.name || "").toLowerCase().includes(q) || i._src.some((s) => s.text.toLowerCase().includes(q));
  }).sort(sorters[state.sort] || sorters.easy);
  const shown = items.slice(0, state.shown);
  const ownedWord = OWNED_WORD[key] || "obtenus";

  return `
    ${job ? `<div class="kpis coll-kpis">
      <div class="kpi"><img class="kpi-icon" src="${esc(job.icon)}" alt=""><b>${myLv || "–"}</b><span>ton niveau de ${esc(job.name)}</span></div>
      ${hasLevels ? `<div class="kpi"><b>${num(all.filter(reach).length)}</b><span>à ta portée (niveau ≤ ${myLv})</span></div>` : ""}
    </div>` : ""}
    ${key === "beasts" && !owned ? `<div class="notice">FFXIV Collect ne sait quelles bêtes tu as domptées que si tu les synchronises
      avec son plugin (ou si tu les coches sur ffxivcollect.com). En attendant, le guide te montre où trouver chaque bête et à quel niveau.</div>` : ""}
    <div class="toolbar coll-bar">
      <input id="q" placeholder="Rechercher un nom ou un lieu…" value="${esc(state.query)}">
      <select id="source" aria-label="Type de source">
        <option value="">Toutes les sources</option>
        ${typeList.map(([t, c]) => `<option value="${esc(t)}" ${t === state.source ? "selected" : ""}>${esc(t)} (${c.missing} à obtenir)</option>`).join("")}
      </select>
      <select id="filter" aria-label="Statut">
        <option value="missing">À obtenir</option>
        ${job && hasLevels ? `<option value="reach">À ma portée</option>` : ""}
        <option value="owned">Déjà ${ownedWord}</option><option value="all">Tout</option>
      </select>
      <select id="sort" aria-label="Tri">
        <option value="easy">Les plus faciles d'abord</option><option value="rare">Les plus rares d'abord</option>
        ${hasLevels ? `<option value="level">Par niveau</option>` : ""}
        <option value="patch">Patch récent</option><option value="name">Nom</option>
      </select>${rewardSelectHtml()}
      ${viewToggle}
    </div>
    <p class="muted small coll-n">${num(items.length)} résultat${items.length > 1 ? "s" : ""} · « les plus faciles » = ceux que le plus de joueurs possèdent</p>
    <div class="guide">${shown.map((i) => {
      const tooHigh = job && i._lv !== null && i._lv > myLv && !i._owned;
      return `
        <div class="guide-card ${i._owned ? "owned" : ""} ${tooHigh ? "too-high" : ""}" data-id="${i.id}">
          <img src="${esc(i.icon || i.image)}" alt="" loading="lazy">
          <div class="guide-info">
            <div class="guide-head"><b>${esc(i.name)}</b>${i._owned ? `<span class="tag ok">✓</span>` : ""}</div>
            <ul class="guide-src">${i._src.slice(0, 3).map((s) =>
              `<li><span class="src-type">${esc(s.type)}</span> ${esc(s.text.trim())}</li>`).join("")}
              ${i._src.length > 3 ? `<li class="muted">+ ${i._src.length - 3} autre(s) source(s)</li>` : ""}</ul>
            <div class="guide-meta muted small">
              ${i.owned ? `${esc(i.owned)} des joueurs` : ""}${i.patch ? ` · patch ${esc(i.patch)}` : ""}${i.tradeable ? " · échangeable" : ""}${i.points ? ` · ${i.points} pts` : ""}${achReward(i) ? ` · 🎁 ${esc(achReward(i).name)}` : ""}
            </div>
          </div>
          ${i._lv !== null ? `<div class="guide-lv ${tooHigh ? "" : job ? "ok" : ""}" title="Niveau indiqué dans la source"><small>Niv.</small>${i._lv}</div>` : ""}
        </div>`;
    }).join("") || `<p class="muted">Rien à afficher avec ces filtres.</p>`}</div>
    ${items.length > state.shown ? `<p style="text-align:center"><button class="ghost" id="more">Afficher plus (${num(items.length - state.shown)} restants)</button></p>` : ""}`;
}

function bindCollections() {
  const $tab = document.getElementById("tab");
  document.getElementById("collSelect")?.addEventListener("change", (e) => { state.coll = e.target.value; resetFilters(); renderTab(); });
  $tab.querySelectorAll(".guide-card").forEach((el) =>
    el.addEventListener("click", () => showItem(state.lists[state.coll].items.find((i) => String(i.id) === el.dataset.id))));
  $tab.querySelectorAll("[data-coll-view]").forEach((b) => b.addEventListener("click", () => {
    state.collView[state.coll] = b.dataset.collView; resetFilters(); renderTab();
  }));
  document.getElementById("reward")?.addEventListener("change", (e) => { state.reward = e.target.value; state.shown = PAGE; renderTab(); });
  document.getElementById("source")?.addEventListener("change", (e) => { state.source = e.target.value; state.shown = PAGE; renderTab(); });
  $tab.querySelectorAll("[data-coll]").forEach((b) =>
    b.addEventListener("click", () => { state.coll = b.dataset.coll; resetFilters(); renderTab(); }));
  $tab.querySelectorAll("[data-relic-cat]").forEach((b) =>
    b.addEventListener("click", () => { state.relicCat = b.dataset.relicCat; renderTab(); }));
  if (state.coll === "events") bindMiniItems($tab);
  if (state.coll === "farms") bindFarmsLog($tab);
  const $q = document.getElementById("q");
  if (!$q) return;
  document.getElementById("filter").value = state.filter;
  const $sort = document.getElementById("sort");
  if ($sort) $sort.value = state.sort;
  let t;
  $q.addEventListener("input", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      state.query = $q.value; state.shown = PAGE; renderTab();
      const n = document.getElementById("q"); n.focus(); n.setSelectionRange(n.value.length, n.value.length);
    }, 200);
  });
  document.getElementById("filter").addEventListener("change", (e) => { state.filter = e.target.value; state.shown = PAGE; renderTab(); });
  $sort?.addEventListener("change", (e) => { state.sort = e.target.value; renderTab(); });
  document.getElementById("patch")?.addEventListener("change", (e) => { state.patch = e.target.value; state.shown = PAGE; renderTab(); });
  document.getElementById("more")?.addEventListener("click", () => { state.shown += PAGE; renderTab(); });
  $tab.querySelectorAll(".item").forEach((el) =>
    el.addEventListener("click", () => showItem(state.lists[state.coll].items.find((i) => String(i.id) === el.dataset.id))));
}

/* ---------- Amis : comparaison ---------- */
async function loadPerson(id) {
  if (people[id]) return;
  people[id] = { loading: true };
  const [char, collect] = await Promise.all([
    getJson(`/api/character/${id}`).catch(() => null),
    getJson(`${COLLECT}/characters/${id}`).catch(() => null),
  ]);
  people[id] = { char, collect };
  if (state.tab === "friends") renderTab();
}

function jobStats(char) {
  const all = char.roles.flatMap((r) => r.jobs);
  return {
    unlocked: all.filter((j) => j.level > 0).length,
    maxed: all.filter((j) => j.level >= LEVEL_CAP).length,
    best: Math.max(0, ...all.map((j) => j.level)),
  };
}

const COMPARE_ROWS = [
  { label: "Jobs débloqués", get: (p) => p.char && jobStats(p.char).unlocked },
  { label: `Jobs niveau ${LEVEL_CAP}`, get: (p) => p.char && jobStats(p.char).maxed },
  { label: "Meilleur niveau", get: (p) => p.char && jobStats(p.char).best },
  { label: "Points de hauts faits", get: (p) => p.collect?.achievements?.points },
  ...COLLECTIONS.map((k) => ({
    label: k.label,
    key: k.key,
    get: (p) => p.collect?.[k.key]?.count,
    total: (p) => p.collect?.[k.key]?.total,
  })),
];

function friendsHtml() {
  const me = { id: state.charId, char: state.char, collect: state.collect, me: true };
  const cols = [me, ...state.friends.map((f) => ({ ...f, ...(people[f.id] || {}) }))];
  state.friends.forEach((f) => loadPerson(f.id));

  const head = cols.map((p) => `
    <th>
      <div class="who">
        <img src="${esc(p.char?.avatar || p.avatar)}" alt="">
        <span>${esc(p.char?.name || p.name)}${p.me ? " (toi)" : ""}</span>
        ${p.me ? "" : `<button class="remove" data-remove="${esc(p.id)}" title="Retirer">×</button>`}
      </div>
      ${p.loading ? `<div class="muted small">chargement…</div>` : ""}
      ${!p.me && !p.loading && !p.collect ? `<div class="muted small">pas sur FFXIV Collect</div>` : ""}
    </th>`).join("");

  const rows = COMPARE_ROWS.map((row) => {
    const vals = cols.map((p) => (p.loading ? null : row.get(p)));
    const best = Math.max(0, ...vals.filter((v) => typeof v === "number"));
    const cells = vals.map((v, i) => {
      if (typeof v !== "number") return `<td class="muted">–</td>`;
      const total = row.total?.(cols[i]);
      return `<td class="${v === best && best > 0 && cols.length > 1 ? "lead" : ""}">
        <b>${num(v)}</b>${total ? `<div class="bar"><span style="width:${pct(v, total)}%"></span></div>` : ""}
      </td>`;
    }).join("");
    return `<tr${row.key ? ` class="clickable" data-duel-coll="${row.key}"` : ""}><th scope="row">${row.key ? picImg(ICO_COLL[row.key], "row-ico") : ""}${esc(row.label)}</th>${cells}</tr>`;
  }).join("");

  return `
    <div class="panel">
      <h2>Ajouter un ami</h2>
      <form id="friendForm" class="inline-form">
        <input name="name" placeholder="Prénom Nom" required minlength="2" autocomplete="off">
        <input name="world" placeholder="Serveur" value="${esc((state.char.world || DEFAULT_WORLD).split(" ")[0])}">
        <button class="primary">Chercher</button>
      </form>
      <div class="results" id="friendResults"></div>
    </div>
    ${state.friends.length ? "" : `<p class="muted">Ajoute un ami pour comparer vos personnages. En vert : le meilleur de chaque ligne.</p>`}
    <div class="panel compare-wrap">
      <table class="compare">
        <thead><tr><th></th>${head}</tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    ${state.friends.length ? leaderboardHtml() + duelHtml() + farmHtml() : ""}
    ${planHtml()}
    ${fcHtml()}`;
}

/* ---------- Duel : ce que l'un a et pas l'autre ---------- */
function duelHtml() {
  if (!state.friends.some((f) => f.id === state.duelFriend)) state.duelFriend = state.friends[0].id;
  const friend = state.friends.find((f) => f.id === state.duelFriend);
  const fName = people[friend.id]?.char?.name || friend.name;
  return `
    <div class="panel" id="duel">
      <h2>Duel de collections</h2>
      <div class="toolbar">
        <select id="duelFriend">${state.friends.map((f) =>
          `<option value="${esc(f.id)}" ${f.id === state.duelFriend ? "selected" : ""}>${esc(people[f.id]?.char?.name || f.name)}</option>`).join("")}
        </select>
        <select id="duelColl">${COLLECTIONS.map((k) =>
          `<option value="${k.key}" ${k.key === state.duelColl ? "selected" : ""}>${k.label}</option>`).join("")}
        </select>
      </div>
      <div id="duelBody" data-friend-name="${esc(fName)}"><p class="loading">Comparaison…</p></div>
    </div>`;
}

async function loadDuel() {
  const $body = document.getElementById("duelBody");
  if (!$body) return;
  const friendId = state.duelFriend, key = state.duelColl, fName = $body.dataset.friendName;
  let mine, theirs, catalog;
  try {
    [mine, theirs, catalog] = await Promise.all([getOwned(state.charId, key), getOwned(friendId, key), getCatalog(key)]);
  } catch (err) {
    if (friendId !== state.duelFriend || key !== state.duelColl) return;
    $body.innerHTML = `<p class="muted">${err.status === 403 ? "Cette collection est privée pour l'un de vous deux."
      : err.status === 404 ? "L'un de vous deux n'est pas sur FFXIV Collect." : esc(err.message)}</p>`;
    return;
  }
  if (friendId !== state.duelFriend || key !== state.duelColl) return; // l'utilisateur a changé entre-temps
  const rare = (a, b) => (parseFloat(a.owned) || 0) - (parseFloat(b.owned) || 0);
  const onlyThem = catalog.filter((i) => theirs.has(i.id) && !mine.has(i.id)).sort(rare);
  const onlyMe = catalog.filter((i) => mine.has(i.id) && !theirs.has(i.id)).sort(rare);
  const both = catalog.filter((i) => mine.has(i.id) && theirs.has(i.id)).length;
  const grid = (items, owned) => items.length
    ? `<div class="grid">${items.slice(0, 120).map((i) => `
        <div class="item ${owned ? "owned" : "missing"}" data-duel-id="${i.id}" title="${esc(i.name)}">
          ${parseFloat(i.owned) < 5 ? `<span class="rare">★</span>` : ""}
          <img src="${esc(i.icon || i.image)}" alt="" loading="lazy">
          <div class="name">${esc(i.name)}</div>
        </div>`).join("")}</div>${items.length > 120 ? `<p class="muted">… et ${items.length - 120} autres</p>` : ""}`
    : `<p class="muted">Rien.</p>`;
  $body.innerHTML = `
    <div class="kpis">
      <div class="kpi"><b>${num(mine.size)}</b><span>toi</span></div>
      <div class="kpi"><b>${num(theirs.size)}</b><span>${esc(fName)}</span></div>
      <div class="kpi"><b>${num(both)}</b><span>en commun</span></div>
    </div>
    <h3 class="duel-title">${esc(fName)} a, mais pas toi <span class="muted">(${onlyThem.length})</span></h3>
    ${grid(onlyThem, false)}
    <h3 class="duel-title">Tu as, mais pas ${esc(fName)} <span class="muted">(${onlyMe.length})</span></h3>
    ${grid(onlyMe, true)}`;
  $body.querySelectorAll("[data-duel-id]").forEach((el) => el.addEventListener("click", () => {
    const item = catalog.find((i) => String(i.id) === el.dataset.duelId);
    showItem({ ...item, _owned: mine.has(item.id) }, state.duelColl);
  }));
}

function bindFriends() {
  const form = document.getElementById("friendForm");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const $r = document.getElementById("friendResults");
    $r.innerHTML = `<p class="loading">Recherche sur le Lodestone…</p>`;
    try {
      const list = (await getJson(`/api/search?name=${encodeURIComponent(form.name.value)}&world=${encodeURIComponent(form.world.value)}`))
        .filter((c) => c.id !== state.charId);
      if (!list.length) return ($r.innerHTML = `<p class="muted">Aucun personnage trouvé.</p>`);
      $r.innerHTML = list.map((c) => {
        const already = state.friends.some((f) => f.id === c.id);
        return `<button class="result" data-add="${esc(c.id)}" ${already ? "disabled" : ""}>
          <img src="${esc(c.avatar)}" alt="">
          <span><b>${esc(c.name)}</b><br><span class="muted">${esc(c.world)}${already ? " · déjà ajouté" : ""}</span></span>
        </button>`;
      }).join("");
      $r.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
        const c = list.find((x) => x.id === b.dataset.add);
        state.friends.push({ id: c.id, name: c.name, world: c.world, avatar: c.avatar });
        saveFriends();
        renderTab();
      }));
    } catch (err) {
      $r.innerHTML = `<p class="error">${esc(err.message)}</p>`;
    }
  });
  document.querySelectorAll("[data-remove]").forEach((b) => b.addEventListener("click", () => {
    state.friends = state.friends.filter((f) => f.id !== b.dataset.remove);
    saveFriends();
    renderTab();
  }));
  document.querySelectorAll("[data-duel-coll]").forEach((tr) => tr.addEventListener("click", () => {
    state.duelColl = tr.dataset.duelColl;
    renderTab();
    document.getElementById("duel")?.scrollIntoView({ behavior: "smooth" });
  }));
  document.getElementById("duelFriend")?.addEventListener("change", (e) => { state.duelFriend = e.target.value; renderTab(); });
  document.getElementById("duelColl")?.addEventListener("change", (e) => { state.duelColl = e.target.value; renderTab(); });
  loadDuel();
  bindFarm();
  bindPlan();
  bindLeaderboard();
  bindFc();
}

/* ---------- Contenu : FF Logs ---------- */
const SPECS = {
  Paladin: "Paladin", Warrior: "Guerrier", DarkKnight: "Chevalier noir", Gunbreaker: "Pistosabreur",
  WhiteMage: "Mage blanc", Scholar: "Érudit", Astrologian: "Astromancien", Sage: "Sage",
  Monk: "Moine", Dragoon: "Chevalier dragon", Ninja: "Ninja", Samurai: "Samouraï", Reaper: "Faucheur", Viper: "Rôdeur vipère",
  Bard: "Barde", Machinist: "Machiniste", Dancer: "Danseur",
  BlackMage: "Mage noir", Summoner: "Invocateur", RedMage: "Mage rouge", Pictomancer: "Pictomancien", BlueMage: "Mage bleu",
};
const DIFFICULTIES = { 100: "Normal", 101: "Sadique", 10: "Normal", 20: "Extrême" };
const specName = (s) => SPECS[s] || s || "–";
// Couleurs de parse habituelles de FF Logs
const parseColor = (p) => p >= 100 ? "#e5cc80" : p >= 99 ? "#e268a8" : p >= 95 ? "#ff8000" : p >= 75 ? "#a335ee"
  : p >= 50 ? "#0070ff" : p >= 25 ? "#1eff00" : "#8a8a8a";
const parseCell = (p) => typeof p === "number" ? `<b style="color:${parseColor(p)}">${Math.floor(p)}</b>` : `<span class="muted">–</span>`;
const duration = (ms) => {
  if (!ms) return "–";
  const s = Math.floor(ms / 1000);
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${String(Math.floor(s / 60) % 60).padStart(2, "0")}`;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
async function loadLogs() {
  const L = state.logs;
  if (L.busy) return; // un chargement est déjà en cours : il réaffichera l'onglet à la fin
  L.busy = true;
  try {
    if (!L.status) L.status = await getJson("/api/logs/status");
    if (L.status.configured && !L.zones) {
      L.zones = await getJson("/api/logs/zones");
      pickDefaultZone();
    }
    if (L.status.configured && L.zoneId) {
      const key = `${state.charId}/${L.zoneId}/${L.diff || ""}`;
      if (!L.results[key]) {
        L.results[key] = { loading: true };
        try {
          L.results[key] = { data: await getJson(`/api/logs/character/${state.charId}?zone=${L.zoneId}${L.diff ? "&difficulty=" + L.diff : ""}`) };
        } catch (err) {
          L.results[key] = { error: err.message, code: err.status === 404 ? "no_logs" : "" };
        }
      }
    }
  } catch (err) {
    L.error = err.message;
  }
  L.busy = false;
  renderLogsIfOpen();
}
const renderLogsIfOpen = () => { if (state.tab === "logs" && logsView() === "fights") { const $t = document.getElementById("tab"); if ($t) { $t.innerHTML = logsHtml(); bindLogs(true); } } };

function currentZone() {
  const L = state.logs;
  const exp = L.zones?.find((e) => e.id === L.expId);
  return { exp, zone: exp?.zones.find((z) => z.id === L.zoneId) };
}

// Raid Sadique (on saute les contenus de terrain comme Forked Tower / Delubrum, qui ont aussi un mode Sadique)
const isRaid = (z) => z.difficulties?.some((d) => d.id === 101) && !/Forked Tower|Delubrum|Deep Dungeon/i.test(z.name);

function pickDefaultZone() {
  // Par défaut : dernière extension, premier raid qui a un mode Sadique
  const L = state.logs, exp = L.zones[0];
  if (!exp) return;
  L.expId = exp.id;
  const zone = exp.zones.find(isRaid) || exp.zones[0];
  setZone(zone);
}
// Catégories de contenu, pour ne pas afficher 20 zones d'un coup
const CATS = [["raids", "Raids"], ["fatals", "Fatals"], ["defis", "Défis"], ["autres", "Autres"]];
function zoneCat(z) {
  if (/Ultimate/i.test(z.name) || (z.encounters.length === 1 && !/Trial|Dungeon|Alliance|Deep|Unreal/i.test(z.name))) return "fatals";
  if (isRaid(z) || /Savage/i.test(z.name)) return "raids";
  if (/Extreme|Unreal/i.test(z.name)) return "defis";
  return "autres";
}

function setZone(zone) {
  state.logs.zoneId = zone?.id ?? null;
  if (zone) state.logs.cat = zoneCat(zone);
  const diffs = zone?.difficulties || [];
  state.logs.diff = (diffs.find((d) => d.id === 101) || diffs[diffs.length - 1])?.id ?? null;
}

function logsSetupHtml() {
  const L = state.logs;
  if (!L.status.canConfigure)
    return `<div class="notice">L'analyse FF Logs n'est pas encore activée. Elle se règle depuis le PC qui fait tourner l'appli.</div>`;
  return `
    <div class="panel setup">
      <h2>Activer l'analyse FF Logs</h2>
      <p class="muted">FF Logs demande une clé d'API gratuite, liée à ton compte. Elle reste sur ton appareil (dans le fichier config.json),
      elle n'est jamais envoyée ailleurs qu'à FF Logs.</p>
      <ol>
        <li>Connecte-toi sur <a href="https://www.fflogs.com/api/clients/" target="_blank" rel="noopener">fflogs.com/api/clients</a>
          (crée un compte FF Logs si tu n'en as pas).</li>
        <li>Clique sur <b>Create Client</b>. Nom : <code>XIVStatisfy</code>. Redirect URL : <code>http://localhost:8080</code>.
          Laisse <b>Public Client</b> décoché.</li>
        <li>Copie le <b>Client ID</b> et le <b>Client Secret</b> dans les cases ci-dessous.</li>
      </ol>
      <form id="logsConfig" class="setup-form">
        <input name="clientId" placeholder="Client ID" required autocomplete="off">
        <input name="clientSecret" placeholder="Client Secret" required autocomplete="off" type="password">
        <button class="primary">Enregistrer</button>
      </form>
      <p id="logsConfigMsg"></p>
    </div>`;
}

// Les vues de Contenu : combats (classements et strats), guides de raid, puis les contenus rangés ici avec leurs guides
const LOGS_VIEWS = [["fights", "Combats et strats", 112294], ["guides", "Guides de raid", 101503], ["eureka", "Eurêka", 112275], ["bozja", "Bozja et Zadnor", 112432], ["lunule", "Île de Lunule", 112593], ["sansfond", "Donjons sans fond", 112175], ["variant", "Donjons à embranchements", 112645], ["isle", "Félicité insulaire", 101184], ["cosmique", "Exploration cosmique", 101444]];
const logsView = () => { const v = localStorage.getItem("logsView"); return LOGS_VIEWS.some(([k]) => k === v) ? v : "fights"; };
// Contenus FF Logs qui ont un guide complet dans l'appli : [zones, difficulté (0 = toutes), guide]
const ZONE_GUIDES = [[[77], 101, "ftm"], [[69], 0, "ft"], [[60, 48, 39], 101, "drs"], [[66], 0, "car"]];
const zoneGuide = (zone, diff) => ZONE_GUIDES.find(([ids, d]) => ids.includes(zone?.id) && (!d || d === diff))?.[2];
// Fiche de strat pour ce combat ? (les fiches des raids sont faites pour le mode Sadique)
const hasStrat = (encId, zone) => !!WTFDIG_BY_ENCOUNTER[encId] && !(zone?.difficulties?.some((d) => d.id === 101) && state.logs.diff !== 101);
const stratBtn = (e, zone) => hasStrat(e.id, zone)
  ? `<button class="primary strat-btn" data-strat="${e.id}" title="Strats par rôle, timeline et tes notes">Strat</button>`
  : `<button class="ghost strat-btn" data-strat="${e.id}" title="Pas de fiche de strat pour ce combat : timeline et tes notes">⏱️ Timeline et notes</button>`;
const noteDot = (e) => getStratNote(e.id) ? ` <span class="note-dot" title="Tu as des notes sur ce combat">✎</span>` : "";
// Liste simple des combats, quand il n'y a pas de classement à montrer : les strats restent accessibles
const stratListHtml = (zone) => `<div class="panel strat-list">${(zone?.encounters || []).map((e) =>
  `<div><b>${picEnc(e)}${esc(e.name)}${noteDot(e)}</b>${stratBtn(e, zone)}</div>`).join("")}</div>`;
function logsHtml() {
  const v = logsView();
  if (navHub) return navHubHtml("logs");
  return v === "guides" ? navBarHtml() + raidGuidesHtml() : v === "fights" ? navBarHtml() + fightsHtml() : contentGuideHtml(v);
}
function fightsHtml() {
  const L = state.logs;
  if (L.error) return `<p class="error">${esc(L.error)}</p>`;
  if (!L.status) { loadLogs(); return `<p class="loading">Chargement…</p>`; }
  if (!L.status.configured) return logsSetupHtml();
  if (!L.zones) { loadLogs(); return `<p class="loading">Chargement des contenus FF Logs…</p>`; }

  return rankingsHtml();
}

function noLogsHtml() {
  return `<div class="notice">Aucun log trouvé pour ${esc(state.char.name)} sur FF Logs. Les logs n'existent que si quelqu'un
    de ton groupe (ou toi) envoie ses combats sur FF Logs avec l'uploader, depuis ACT ou IINACT.</div>`;
}

function rankingsHtml() {
  const L = state.logs;
  const { exp, zone } = currentZone();
  const zones = exp?.zones || [];
  const cats = CATS.filter(([k]) => zones.some((z) => zoneCat(z) === k));
  const inCat = zones.filter((z) => zoneCat(z) === L.cat);
  const seg = (items, attr, current) => `<div class="seg">${items.map(([v, label]) =>
    `<button class="${v === current ? "active" : ""}" data-${attr}="${v}">${esc(label)}</button>`).join("")}</div>`;
  const zonePicker = picCards(inCat.map((z) => [z.id, z.name, picZone(z)]), "zone", L.zoneId, { label: "Contenus" });
  const diffs = [...(zone?.difficulties || [])].sort((a, b) => a.id - b.id);
  const controls = `
    <div class="picker">
      <div class="picker-row">
        <select id="logsExp" aria-label="Extension">${L.zones.map((e) => `<option value="${e.id}" ${e.id === L.expId ? "selected" : ""}>${esc(e.name)}</option>`).join("")}</select>
        <select id="logsCat" aria-label="Type de contenu">${cats.map(([k, l]) => `<option value="${k}" ${k === L.cat ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>
        ${diffs.length > 1 ? seg(diffs.map((d) => [d.id, DIFFICULTIES[d.id] || d.name]), "diff", L.diff) : ""}
      </div>
      ${zonePicker}
    </div>`;

  const key = `${state.charId}/${L.zoneId}/${L.diff || ""}`;
  const res = L.results[key];
  let body;
  if (!res || res.loading) { if (!res) loadLogs(); body = stratListHtml(zone) + `<p class="loading">Lecture de tes logs…</p>`; }
  else if (res.code === "no_logs") body = stratListHtml(zone) + noLogsHtml();
  else if (res.error) body = stratListHtml(zone) + `<p class="error">${esc(res.error)}</p>`;
  else body = logsTableHtml(res.data, zone);
  const g = zoneGuide(zone, L.diff);
  const guide = g ? `<div class="panel zone-guide"><span>On a un guide complet pour ce contenu : <b>${raidGuides()[g].name}</b></span>
    <button class="primary" data-zone-guide="${g}">📖 Ouvrir le guide</button></div>` : "";
  return controls + guide + body;
}

function logsTableHtml(c, zone) {
  const zr = c.zoneRankings || {};
  const rankings = zr.rankings || [];
  const byId = new Map(rankings.map((r) => [r.encounter?.id, r]));
  // On garde l'ordre des combats de la zone, même ceux sans log
  const rows = (zone?.encounters || rankings.map((r) => r.encounter)).map((e) => ({ e, r: byId.get(e.id) || {} }));
  const cleared = rows.filter(({ r }) => r.totalKills > 0).length;
  const kills = rows.reduce((s, { r }) => s + (r.totalKills || 0), 0);
  const stars = (zr.allStars || []).sort((a, b) => (b.points || 0) - (a.points || 0))[0];
  return `
    ${c.hidden ? `<div class="notice">Ton profil FF Logs est caché : seules les données publiques s'affichent.</div>` : ""}
    ${matchedByNameHtml(c)}
    <div class="kpis">
      <div class="kpi"><b>${cleared} / ${rows.length}</b><span>combats terminés</span></div>
      <div class="kpi"><b>${num(kills)}</b><span>kills au total</span></div>
      <div class="kpi"><b>${parseCell(zr.bestPerformanceAverage)}</b><span>moyenne des meilleurs parses</span></div>
      <div class="kpi"><b>${parseCell(zr.medianPerformanceAverage)}</b><span>moyenne des parses médians</span></div>
      ${stars ? `<div class="kpi"><b>${num(Math.round(stars.points))}</b><span>points All Stars (${esc(specName(stars.spec))})</span></div>` : ""}
    </div>
    <div class="panel compare-wrap">
      <table class="compare logs">
        <thead><tr><th>Combat</th><th>Strat</th><th>Kills</th><th>Meilleur %</th><th>Médian %</th><th>Meilleur rDPS</th><th>Kill le + rapide</th><th>Job</th><th></th></tr></thead>
        <tbody>${rows.map(({ e, r }) => `
          <tr class="${r.totalKills ? "" : "not-cleared"}">
            <th scope="row">${picEnc(e)}${esc(e.name)}${noteDot(e)}</th>
            <td>${stratBtn(e, zone)}</td>
            <td>${r.totalKills ? num(r.totalKills) : `<span class="muted">pas encore</span>`}</td>
            <td>${parseCell(r.rankPercent)}</td>
            <td>${parseCell(r.medianPercent)}</td>
            <td>${r.bestAmount ? num(Math.round(r.bestAmount)) : "–"}</td>
            <td>${duration(r.fastestKill)}</td>
            <td>${esc(specName(r.bestSpec || r.spec))}</td>
            <td class="row-btns"><button class="ghost small-btn" data-ana="${e.id}">Analyse</button></td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>
    <p class="muted">Classements calculés par FF Logs (rDPS). Seuls les kills classés comptent (Extrême, Sadique, Fatal…).
      <a href="https://www.fflogs.com/character/id/${esc(c.id)}" target="_blank" rel="noopener">Voir le profil complet sur FF Logs</a></p>
    ${staticHtml(zone)}`;
}

/* ---------- Strats d'un combat, affichées dans l'appli ----------
   Fiches wtfdig.info (timeline + strats par phase et par rôle), converties par update-strats.js dans public/strats/.
   Si wtfdig n'a pas de timeline, on la construit depuis un des kills les plus rapides sur FF Logs. */
const stratKey = (encId) => `strat:${encId}:${state.logs.diff || 0}`;
const getStratNote = (encId) => localStorage.getItem(stratKey(encId)) || "";
const linkify = (text) => esc(text).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);

// Combat FF Logs (id) -> fiche wtfdig
const WTFDIG_BY_ENCOUNTER = {
  93: "m1s", 96: "m4s", 97: "m5s", 98: "m6s", 99: "m7s", 100: "m8s",
  101: "m9s", 102: "m10s", 103: "m11s", 104: "m12s", 105: "m12s",
  1071: "ex1", 1072: "ex2", 1078: "ex3", 1080: "ex4", 1081: "ex5", 1082: "ex6", 1083: "ex7", 1084: "ex8",
  2061: "chaotic", 1079: "fru", 1085: "umad", 1073: "ucob", 1074: "uwu", 1075: "tea",
};
const ROLE_SLOTS = [["MT", "Tank", 1], ["OT", "Tank", 2], ["H1", "Healer", 1], ["H2", "Healer", 2],
  ["M1", "Melee", 1], ["M2", "Melee", 2], ["R1", "Ranged", 1], ["R2", "Ranged", 2]];
const MECH_TYPES = { Raidwide: "Dégâts de zone", Tankbuster: "Tankbuster", Mechanic: "Mécanique", Start: "Début",
  Enrage: "Enrage", Phase: "Phase", Adds: "Adds", Stack: "Package", Spread: "Dispersion" };
const fightCache = {};
const timelineCache = {};
const stratUi = { encId: null, fight: null, tab: "timeline", strat: null, role: localStorage.getItem("stratRole") || "MT" };

const mmss = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
// Les textes wtfdig sont parfois des variantes (par option de strat) : on les montre toutes
const txt = (v) => !v ? "" : typeof v === "string" ? trLines(v)
  : Object.entries(v).filter(([, x]) => typeof x === "string" && x).map(([k, x]) => `${variantName(k)} : ${trLines(x)}`).join("\n");

/* Fiches wtfdig en français : public/strats/fr.json donne, ligne par ligne, notre traduction (noms officiels du jeu
   quand ils existent). Les fiches restent en anglais sur le disque : la traduction ne se fait qu'à l'affichage. */
let stratFr = null, stratFrLoad = null;
let stratLang = localStorage.getItem("stratLang") || "fr";
const loadStratFr = () => stratFrLoad ||= fetch("/strats/fr.json").then((r) => r.ok ? r.json() : null)
  .then((j) => { stratFr = j; if (!j) stratFrLoad = null; }).catch(() => { stratFrLoad = null; });
const inFr = () => stratLang === "fr" && !!stratFr;
// Icônes de debuff de wtfdig ({{entropy}}…) : on écrit leur nom, sauf si le texte le dit juste après
const TOKEN_EN = { "xmas-tether": "House Arrest", "blue-tether": "Restraining Order", "forsaken-stack": "Stack", "forsaken-cone": "Cone",
  "forsaken-circle": "Circle", "kefka-fake": "Fake", "kefka-real": "Real", "accel-bomb": "Accel Bomb",
  "forked-lightning": "Lightning", "compressed-water": "Water", "cursed-shriek": "Shriek" };
const tokenEn = (s) => s.replace(/\{\{([\w-]+)\}\}\s*/g, (m, k, at) => {
  const name = TOKEN_EN[k] || k.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
  const after = s.slice(at + m.length).toLowerCase(), next = after.replace(/\{\{[\w-]+\}\}\s*/g, "").split(/[^a-z]+/).slice(0, 2);
  return name.toLowerCase().split(" ").some((w) => next.includes(w)) ? "" : name + (/^[)/,.:]/.test(after) ? "" : " ");
});
// Texte sans balises, une consigne par ligne
const stratLines = (s) => String(s || "").replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, "")
  .replace(/<br\s*\/?>|<\/?(?:li|ul|p|div)\b[^>]*>/gi, "\n").replace(/<\/?[a-z][^>]*>/gi, "").replace(/&amp;/g, "&")
  .split("\n").map((l) => l.trim());
const trLines = (s) => stratLines(s).map((l) => (inFr() && stratFr.lines[l]) || tokenEn(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
const trName = (s) => stratLines(s).map((l) => (inFr() && stratFr.names[l]) || l).join(" ").trim();
const VARIANT_FR = { supports: "Tanks/heals", dps: "DPS", dpsin: "DPS dedans", relative: "Relatif", color: "Couleurs", ns: "Nord/sud", we: "Ouest/est",
  tn: "Vrai nord", lb3: "LB3", normal: "Normale", uptime: "Au contact", alt: "Variante", static: "Places fixes", fixed: "Places fixes", clock: "Horloge",
  quad: "Quarts", cleave: "Cleave", original: "D'origine", raidplan: "RaidPlan", caroUptime: "Caro au contact" };
const variantName = (k) => (stratLang === "fr" && VARIANT_FR[k]) || k;
// Nom affiché d'une étape de timeline : fiche wtfdig, ou nom français du sort donné par le serveur
const stepName = (t) => (stratLang === "fr" && t.fr) || trName(t.name);
const imgOf = (v) => !v ? "" : typeof v === "string" ? v : v.default || Object.values(v).find((x) => typeof x === "string" && x) || "";
const maskOf = (v) => v && v.type ? v : v && typeof v === "object" ? Object.values(v).find((x) => x && x.type) : null;

async function getFight(key) {
  if (!fightCache[key]) fightCache[key] = fetch(`/strats/${key}.json`).then((r) => r.ok ? r.json() : null).catch(() => null);
  return fightCache[key];
}

async function showStrat(encId) {
  $modalBody.dataset.ana = "";
  stratUi.encId = encId;
  stratUi.tab = hasStrat(encId, currentZone().zone) ? "strats" : "timeline";
  stratUi.strat = null;
  const key = WTFDIG_BY_ENCOUNTER[encId];
  stratUi.fight = key ? (await Promise.all([getFight(key), loadStratFr()]))[0] : null;
  document.querySelector(".modal__card").classList.add("wide");
  $modal.classList.remove("hidden");
  renderStrat();
}

function renderStrat() {
  const encId = stratUi.encId;
  const { exp, zone } = currentZone();
  const enc = zone?.encounters.find((e) => e.id === encId);
  if (!enc) return;
  const diff = state.logs.diff;
  const f = stratUi.fight;
  const modeFr = diff === 101 ? "Sadique" : zoneCat(zone) === "fatals" ? "Fatal" : /Extreme/i.test(zone.name) ? "Extrême" : "Normal";
  const tabs = [["timeline", "Timeline"], ["strats", "Strats"], ["notes", "Mes notes" + (getStratNote(encId) ? " ✎" : "")]];
  const fflogsTop = `https://www.fflogs.com/zone/rankings/${zone.id}?boss=${encId}${diff ? "&difficulty=" + diff : ""}`;

  $modalBody.innerHTML = `
    <h3 style="margin:0 0 4px">${esc(enc.name)}</h3>
    <p class="muted" style="margin:0 0 12px">${esc(exp.name)} · ${esc(zone.name)} · ${modeFr}
      · <a href="${fflogsTop}" target="_blank" rel="noopener">Meilleurs logs ↗</a></p>
    <div class="picker-row"><div class="seg">${tabs.map(([k, l]) =>
      `<button class="${stratUi.tab === k ? "active" : ""}" data-stab="${k}">${l}</button>`).join("")}</div>
      ${stratUi.tab === "notes" ? "" : `<div class="seg strat-lang">${[["fr", "Français"], ["en", "English"]].map(([k, l]) =>
        `<button class="${stratLang === k ? "active" : ""}" data-slang="${k}">${l}</button>`).join("")}</div>`}</div>
    <div id="stratBody">${stratUi.tab === "timeline" ? (liveTimeline(encId, diff, f)?.length ? `<p><button class="primary" id="liveStart">▶ Mode combat (timeline en direct)</button></p>` : "") + timelineTabHtml(encId, diff, f)
      : stratUi.tab === "strats" ? stratsTabHtml(f, diff) : notesTabHtml(encId)}</div>
    ${f ? `<p class="muted small strat-credit">Timeline et strats : <a href="${esc(f.url)}" target="_blank" rel="noopener">wtfdig.info</a>
      (projet communautaire en anglais, licence MIT). Traduction française faite pour l'appli, avec les noms officiels du jeu
      quand ils existent. Le texte écrit dans les schémas reste en anglais. Un doute sur une consigne ? Compare avec « English ».</p>` : ""}`;

  $modalBody.querySelectorAll("[data-stab]").forEach((b) => b.addEventListener("click", () => { stratUi.tab = b.dataset.stab; renderStrat(); }));
  $modalBody.querySelectorAll("[data-slang]").forEach((b) => b.addEventListener("click", () => {
    stratLang = b.dataset.slang; localStorage.setItem("stratLang", stratLang); renderStrat();
  }));
  $modalBody.querySelectorAll("[data-srole]").forEach((b) => b.addEventListener("click", () => {
    stratUi.role = b.dataset.srole; localStorage.setItem("stratRole", stratUi.role); renderStrat();
  }));
  document.getElementById("stratPick")?.addEventListener("change", (e) => { stratUi.strat = e.target.value; renderStrat(); });
  document.getElementById("liveStart")?.addEventListener("click", () => openLive(encId, diff, f, enc.name));
  document.getElementById("stratSave")?.addEventListener("click", () => {
    const val = document.getElementById("stratNote").value.trim();
    if (val) localStorage.setItem(stratKey(encId), val); else localStorage.removeItem(stratKey(encId));
    renderTab(); // ✎ à côté du combat dans le tableau
    renderStrat();
    document.getElementById("stratSaved").textContent = "Enregistré ✓";
  });
  // Timeline FF Logs chargée à la demande
  if (stratUi.tab === "timeline" && !f?.timeline?.length) {
    const k = `${encId}:${diff || 0}`;
    if (!timelineCache[k]) {
      timelineCache[k] = { loading: true };
      fetch(`/api/logs/timeline/${encId}${diff ? "?difficulty=" + diff : ""}`).then((r) => r.json())
        .then((j) => { timelineCache[k] = j; })
        .catch(() => { timelineCache[k] = { error: "Impossible de charger la timeline." }; })
        .finally(() => { if (stratUi.encId === encId && stratUi.tab === "timeline" && !$modal.classList.contains("hidden")) renderStrat(); });
    }
  }
}

function timelineTabHtml(encId, diff, f) {
  if (f?.timeline?.length) {
    return `<p class="muted small">Timeline de wtfdig · les temps sont indicatifs (ils dépendent de votre DPS).</p>
      <ol class="timeline">${f.timeline.map((t) => `
        <li class="tl-${esc((t.type || "").toLowerCase())}">
          <span class="tl-time">${mmss(t.ms)}</span>
          <span class="tl-name">${esc(stepName(t))}</span>
          ${t.type && t.type !== "Mechanic" ? `<span class="tl-type">${esc(MECH_TYPES[t.type] || t.type)}</span>` : ""}
        </li>`).join("")}</ol>`;
  }
  const tl = timelineCache[`${encId}:${diff || 0}`];
  if (!tl || tl.loading) return `<p class="loading">Construction de la timeline depuis FF Logs…</p>`;
  if (tl.error) return `<p class="error">${esc(tl.error)}</p>`;
  return `<p class="muted small">Sorts lancés par le boss pendant un des kills les plus rapides classés sur FF Logs
      (${mmss(tl.source.duration)}, <a href="${esc(tl.source.url)}" target="_blank" rel="noopener">voir le log</a>).${stratLang === "fr" ? "" : "\n      Noms en anglais, tels qu'enregistrés dans le log."}</p>
    <ol class="timeline">${tl.timeline.map((t) => `
      <li><span class="tl-time">${mmss(t.ms)}</span><span class="tl-name">${esc(stepName(t))}</span>
        ${t.count > 1 ? `<span class="tl-type">×${t.count}</span>` : ""}</li>`).join("")}</ol>`;
}

function maskSvg(m) {
  if (!m) return "";
  // Coordonnées en % comme sur wtfdig (un rayon en % reste un cercle, même sur une image large)
  const holes = m.type === "rect"
    ? `<rect x="${m.x1}%" y="${m.y1}%" width="${m.x2 - m.x1}%" height="${m.y2 - m.y1}%" fill="black"/>`
    : m.circles.map(([x, y, r]) => `<circle cx="${x}%" cy="${y}%" r="${r}%" fill="black"/>`).join("");
  const rings = m.type === "rect" ? "" : m.circles.map(([x, y, r]) =>
    `<circle cx="${x}%" cy="${y}%" r="${r}%" fill="none" stroke="#fff" stroke-width="3"/>`).join("");
  const id = "m" + Math.random().toString(36).slice(2, 8);
  return `<svg class="strat-mask">
    <defs><mask id="${id}"><rect width="100%" height="100%" fill="white"/>${holes}</mask></defs>
    <rect width="100%" height="100%" fill="rgba(0,0,0,.55)" mask="url(#${id})"/>${rings}</svg>`;
}
const stratImg = (url, mask) => url ? `<div class="strat-img" title="Cliquer pour agrandir"><img src="${esc(url)}" alt="" loading="lazy">${maskSvg(mask)}<span class="zoom-hint">⤢</span></div>` : "";

// Agrandir un schéma en plein écran (clic n'importe où ou Échap pour fermer)
function openLightbox(fig) {
  const box = document.createElement("div");
  box.className = "lightbox";
  box.innerHTML = `<button class="lightbox__close" aria-label="Fermer">×</button><div class="lightbox__fig"></div>`;
  const clone = fig.cloneNode(true);
  clone.querySelector(".zoom-hint")?.remove();
  clone.querySelector("img").removeAttribute("loading");
  // Les masques SVG ont un id : on le change pour que la copie ne pointe pas sur l'original
  clone.querySelectorAll("mask").forEach((m) => {
    const id = m.id + "z";
    clone.querySelector(`[mask="url(#${m.id})"]`)?.setAttribute("mask", `url(#${id})`);
    m.id = id;
  });
  box.querySelector(".lightbox__fig").appendChild(clone);
  const close = () => { box.remove(); document.removeEventListener("keydown", onKey, true); };
  const onKey = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); close(); } };
  box.addEventListener("click", close);
  document.addEventListener("keydown", onKey, true);
  document.body.appendChild(box);
}
$modalBody.addEventListener("click", (e) => {
  const fig = e.target.closest(".strat-img");
  if (fig) openLightbox(fig);
});
const raidplanLink = (u) => typeof u === "string" && u ? `<a class="small" href="${esc(u)}" target="_blank" rel="noopener">RaidPlan ↗</a>` : "";

function mechHtml(m, slot) {
  const mine = (m.strats || []).find((s) => s.role === slot[1] && s.party === slot[2]);
  const mineTxt = txt(mine?.description);
  return `
    <div class="mech">
      <div class="mech-head"><b>${esc(trName(m.mechanic))}</b>${raidplanLink(typeof m.url === "string" ? m.url : m.url && Object.values(m.url)[0])}</div>
      ${txt(m.description) ? `<p class="mech-desc">${esc(txt(m.description))}</p>` : ""}
      ${txt(m.action) ? `<p class="mech-desc">${esc(txt(m.action))}</p>` : ""}
      ${mineTxt ? `<p class="mech-mine"><span class="src-type">${slot[0]}</span> ${esc(mineTxt)}</p>` : ""}
      ${txt(m.notes) ? `<p class="muted small">${esc(txt(m.notes))}</p>` : ""}
      ${stratImg(imgOf(mine?.imageUrl) || imgOf(m.imageUrl), maskOf(mine?.mask))}
    </div>`;
}

function stratsTabHtml(f, diff) {
  if (!f) return `<div class="notice">Pas de fiche wtfdig pour ce combat (wtfdig couvre les Sadiques, Extrêmes, le Raid chaotique
    et les Fatals de Dawntrail). Tu peux noter les strats de ton groupe dans « Mes notes ».</div>`;
  const strat = f.strats.find((s) => s.name === stratUi.strat) || f.strats.find((s) => s.name === f.defaultStrat) || f.strats[0];
  if (!strat) return `<p class="muted">Aucune strat dans cette fiche.</p>`;
  const slot = ROLE_SLOTS.find((r) => r[0] === stratUi.role) || ROLE_SLOTS[0];
  const links = Object.entries(typeof strat.links === "string" ? { Guide: strat.links } : strat.links || {})
    .filter(([, u]) => typeof u === "string" && /raidplan\.io/i.test(u));
  return `
    ${diff === 100 && /s$/.test(f.key) ? `<div class="notice">Fiche du mode Sadique : en Normal, les mécaniques sont plus simples.</div>` : ""}
    <div class="picker-row">
      ${f.strats.length > 1 ? `<select id="stratPick" aria-label="Strat">${f.strats.map((s) =>
        `<option value="${esc(s.name)}" ${s === strat ? "selected" : ""}>${esc(f.stratLabels[s.name] || s.name)}</option>`).join("")}</select>` : ""}
      <div class="seg roles">${ROLE_SLOTS.map(([r]) => `<button class="${r === slot[0] ? "active" : ""}" data-srole="${r}">${r}</button>`).join("")}</div>
    </div>
    ${links.length ? `<p class="small">Plans RaidPlan de cette strat : ${links.map(([l, u]) =>
      `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)} ↗</a>`).join(" · ")}</p>` : ""}
    ${txt(strat.description) ? `<p>${esc(txt(strat.description))}</p>` : ""}
    ${strat.phases.map((p, i) => {
      const groups = Array.isArray(p.mechs) ? [["", p.mechs]] : Object.entries(p.mechs || {});
      return `
      <details class="phase" ${i === 0 ? "open" : ""}>
        <summary><b>${esc(trName(p.phaseName) || `Phase ${i + 1}`)}</b><span class="muted small">${groups.reduce((n, [, m]) => n + (m?.length || 0), 0) || ""}</span></summary>
        ${txt(p.description) ? `<p class="mech-desc">${esc(txt(p.description))}</p>` : ""}
        ${stratImg(imgOf(p.imageUrl), maskOf(p.mask))}
        ${groups.map(([g, mechs]) => `${g ? `<div class="coll-group">${esc(trName(g))}</div>` : ""}${(mechs || []).map((m) => mechHtml(m, slot)).join("")}`).join("")}
      </details>`;
    }).join("")}`;
}

function notesTabHtml(encId) {
  const note = getStratNote(encId);
  return `
    <p class="muted small">Placements, ordre des mécaniques, lien RaidPlan de ton statique… Enregistré sur cet appareil.</p>
    <textarea id="stratNote" rows="8" placeholder="Ex. : Marqueurs A/B/C/D = MT/OT/H1/H2. Tours : les DPS à gauche…">${esc(note)}</textarea>
    <div class="strat-actions"><span id="stratSaved" class="muted small"></span><button class="primary" id="stratSave">Enregistrer</button></div>
    ${note ? `<div class="strat-preview">${linkify(note)}</div>` : ""}`;
}

/* ---------- Mode combat : la timeline défile en direct, avec ta consigne ---------- */
function liveTimeline(encId, diff, f) {
  if (f?.timeline?.length) return f.timeline.filter((t) => t.type !== "Start").map((t) => ({ name: t.name, type: t.type, ms: t.ms }));
  const tl = timelineCache[`${encId}:${diff || 0}`];
  return tl?.timeline?.map((t) => ({ name: t.name + (t.count > 1 ? ` ×${t.count}` : ""), fr: t.fr && t.fr + (t.count > 1 ? ` ×${t.count}` : ""), ms: t.ms })) || null;
}

// Retrouve dans la strat wtfdig la consigne liée à une mécanique de la timeline (même nom de mécanique ou de phase)
function liveHint(f, name, slot) {
  const strat = f && (f.strats.find((s) => s.name === stratUi.strat) || f.strats.find((s) => s.name === f.defaultStrat) || f.strats[0]);
  if (!strat) return null;
  // « 1st Cleaves » = « First Cleave » : ordinaux en chiffres, pluriels retirés
  const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
  const norm = (s) => String(s || "").toLowerCase()
    .replace(/\b(\d+)(st|nd|rd|th)\b/g, "$1").replace(/\b(first|second|third|fourth|fifth)\b/g, (w) => ORD[w])
    .replace(/[^a-z0-9]+/g, " ").split(" ").map((w) => w.length > 3 ? w.replace(/s$/, "") : w).join(" ").trim();
  const n = norm(name.replace(/ ×\d+$/, ""));
  if (!n) return null;
  for (const p of strat.phases) {
    const mechs = Array.isArray(p.mechs) ? p.mechs : Object.values(p.mechs || {}).flat();
    for (const m of mechs) {
      if (!m || norm(m.mechanic) !== n) continue;
      const mine = (m.strats || []).find((s) => s.role === slot[1] && s.party === slot[2]);
      return { text: txt(mine?.description) || txt(m.description) || txt(m.action), img: imgOf(mine?.imageUrl) || imgOf(m.imageUrl), mask: maskOf(mine?.mask) };
    }
    if (norm(p.phaseName) === n) return { text: txt(p.description), img: imgOf(p.imageUrl), mask: maskOf(p.mask) };
  }
  return null;
}

function openLive(encId, diff, f, title) {
  const items = liveTimeline(encId, diff, f);
  if (!items?.length) return;
  const slot = ROLE_SLOTS.find((r) => r[0] === stratUi.role) || ROLE_SLOTS[0];
  const hints = items.map((t) => liveHint(f, t.name, slot));
  const live = { start: null, offset: 0, paused: 0, beep: localStorage.getItem("liveBeep") === "1", beeped: new Set(), voice: localStorage.getItem("liveVoice") === "1", spoken: new Set(), raf: 0, lock: null };
  const box = document.createElement("div");
  box.className = "live";
  box.innerHTML = `
    <div class="live__top">
      <b>${esc(title)}</b><span class="muted">${slot[0]}</span>
      <button class="live__close" aria-label="Fermer">×</button>
    </div>
    <div class="live__clock" id="liveClock">0:00</div>
    <div class="live__controls">
      <button class="primary" id="liveGo">▶ Pull</button>
      <button class="ghost" data-shift="-5000">−5 s</button>
      <button class="ghost" data-shift="5000">+5 s</button>
      <button class="ghost" id="liveReset">↺</button>
      <button class="ghost" id="liveBeep">${live.beep ? "🔔 Bip" : "🔕 Bip"}</button>
      <button class="ghost" id="liveVoice">${live.voice ? "🗣 Voix" : "🤐 Voix"}</button>
    </div>
    <p class="live__auto small" id="liveAuto" hidden>🔗 ACT connecté : le chrono démarre au pull et se remet à zéro tout seul.</p>
    <div class="live__next" id="liveNext"></div>
    <ol class="live__list" id="liveList"></ol>
    <p class="muted small live__help">Lance le chrono au pull. Les temps viennent d'un autre groupe : décale avec −5 s / +5 s si
      ton groupe est en avance ou en retard. Espace = pull / pause, Échap = fermer.</p>`;
  document.body.appendChild(box);

  const now = () => live.start === null ? live.paused : Date.now() - live.start;
  const elapsed = () => now() + live.offset;
  let audio;
  const beep = () => {
    try {
      audio = audio || new AudioContext();
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; g.gain.value = .15; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + .15);
    } catch {}
  };
  // Annonce vocale : "Tankbuster dans 5 secondes" (types connus en français, sinon le nom de la mécanique)
  const say = (it, sec) => {
    try {
      const what = it.type && it.type !== "Mechanic" && MECH_TYPES[it.type] ? MECH_TYPES[it.type] : stepName(it);
      const u = new SpeechSynthesisUtterance(`${what} dans ${sec} secondes`);
      u.lang = "fr-FR"; u.rate = 1.15;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch {}
  };
  let lastIdx = -2;
  const draw = () => {
    const t = elapsed();
    box.querySelector("#liveClock").textContent = mmss(Math.max(0, t));
    const idx = items.findIndex((it) => it.ms > t); // prochaine mécanique
    if (live.beep && idx >= 0 && items[idx].ms - t < 3000 && !live.beeped.has(idx) && live.start !== null) { live.beeped.add(idx); beep(); }
    if (live.voice && idx >= 0 && items[idx].ms - t < 5000 && !live.spoken.has(idx) && live.start !== null) { live.spoken.add(idx); say(items[idx], Math.max(1, Math.round((items[idx].ms - t) / 1000))); }
    const next = items[idx];
    const h = idx >= 0 ? hints[idx] : null;
    box.querySelector("#liveNext").innerHTML = next ? `
      <div class="live__in">dans <b>${Math.max(0, Math.ceil((next.ms - t) / 1000))} s</b></div>
      <div class="live__name ${next.type ? "tl-" + esc(next.type.toLowerCase()) : ""}">${esc(stepName(next))}</div>
      ${next.type && next.type !== "Mechanic" ? `<div class="tl-type">${esc(MECH_TYPES[next.type] || next.type)}</div>` : ""}
      ${idx === lastIdx ? box.querySelector(".live__hint")?.outerHTML || "" : h?.text || h?.img ? `<div class="live__hint">
        ${h.text ? `<p><span class="src-type">${slot[0]}</span> ${esc(h.text)}</p>` : ""}${stratImg(h.img, h.mask)}</div>` : ""}`
      : `<div class="live__name">Fin de la timeline 🎉</div>`;
    if (idx !== lastIdx) {
      lastIdx = idx;
      const from = Math.max(0, (idx < 0 ? items.length : idx) - 1);
      box.querySelector("#liveList").innerHTML = items.slice(from, from + 6).map((it, k) => `
        <li class="${from + k < idx || idx < 0 ? "past" : from + k === idx ? "current" : ""} ${it.type ? "tl-" + esc(it.type.toLowerCase()) : ""}">
          <span class="tl-time">${mmss(it.ms)}</span><span>${esc(stepName(it))}</span></li>`).join("");
    }
    live.raf = requestAnimationFrame(draw);
  };
  const toggle = async () => {
    if (live.start === null) {
      live.start = Date.now() - live.paused;
      box.querySelector("#liveGo").textContent = "⏸ Pause";
      try { live.lock = await navigator.wakeLock?.request("screen"); } catch {} // l'écran ne s'éteint pas pendant le combat
    } else {
      live.paused = Date.now() - live.start; live.start = null;
      box.querySelector("#liveGo").textContent = "▶ Reprendre";
    }
  };
  const close = () => {
    cancelAnimationFrame(live.raf); live.lock?.release?.(); box.remove(); offAct();
    document.removeEventListener("keydown", onKey, true);
  };
  const onKey = (e) => {
    if (e.key === "Escape") { e.stopImmediatePropagation(); close(); }
    if (e.code === "Space") { e.preventDefault(); toggle(); }
  };
  box.querySelector("#liveGo").addEventListener("click", toggle);
  const reset = () => {
    live.start = null; live.paused = 0; live.offset = 0; live.beeped.clear(); live.spoken.clear(); lastIdx = -2;
    box.querySelector("#liveGo").textContent = "▶ Pull";
  };
  box.querySelector("#liveReset").addEventListener("click", reset);
  // Avec ACT : le chrono part tout seul au pull et revient à zéro à la fin du combat (wipe ou kill)
  const offAct = actOnCombat((inCombat) => {
    if (inCombat && live.start === null && live.paused === 0) toggle();
    if (!inCombat && (live.start !== null || live.paused)) reset();
  });
  const $auto = box.querySelector("#liveAuto");
  if ($auto) $auto.hidden = act.status !== "on";
  box.querySelectorAll("[data-shift]").forEach((b) => b.addEventListener("click", () => { live.offset += Number(b.dataset.shift); lastIdx = -2; }));
  box.querySelector("#liveBeep").addEventListener("click", (e) => {
    live.beep = !live.beep; localStorage.setItem("liveBeep", live.beep ? "1" : "0");
    e.target.textContent = live.beep ? "🔔 Bip" : "🔕 Bip";
    if (live.beep) beep();
  });
  box.querySelector("#liveVoice").addEventListener("click", (e) => {
    live.voice = !live.voice; localStorage.setItem("liveVoice", live.voice ? "1" : "0");
    e.target.textContent = live.voice ? "🗣 Voix" : "🤐 Voix";
    if (live.voice) say({ name: "Test" }, 5);
  });
  box.querySelector(".live__close").addEventListener("click", close);
  box.addEventListener("click", (e) => { const fig = e.target.closest(".strat-img"); if (fig) openLightbox(fig); });
  document.addEventListener("keydown", onKey, true);
  draw();
}

/* ---------- Analyse d'un combat : ta prog (wipes) + toi face aux meilleurs de ton job ---------- */
const anaCache = {}; // clé -> { loading | data | error }
const C_SERIES = "#338ced", C_BEST = "#e76624"; // palette validée sur le fond sombre de l'appli

function anaGet(key, url, rerender) {
  if (!anaCache[key]) {
    anaCache[key] = { loading: true };
    getJson(url).then((d) => { anaCache[key] = { data: d }; }).catch((e) => { anaCache[key] = { error: e.message }; }).finally(rerender);
  }
  return anaCache[key];
}

function showAnalyse(encId) {
  const L = state.logs;
  const res = L.results[`${state.charId}/${L.zoneId}/${L.diff || ""}`]?.data;
  const { zone } = currentZone();
  const enc = zone?.encounters.find((e) => e.id === encId);
  if (!res || !enc) return;
  const r = (res.zoneRankings?.rankings || []).find((x) => x.encounter?.id === encId) || {};
  const spec = r.bestSpec || r.spec;
  const diff = L.diff;
  const open = () => !$modal.classList.contains("hidden") && $modalBody.dataset.ana === String(encId);
  const rerender = () => { if (open()) draw(); };
  const draw = () => {
    const prog = anaGet(`prog:${res.id}:${encId}:${diff}`, `/api/logs/prog/${res.id}?encounter=${encId}${diff ? "&difficulty=" + diff : ""}`, rerender);
    const deaths = anaGet(`deaths:${res.id}:${encId}:${diff}`, `/api/logs/deaths/${res.id}?encounter=${encId}${diff ? "&difficulty=" + diff : ""}`, rerender);
    const opener = r.totalKills ? anaGet(`opener:${res.id}:${encId}:${diff}`, `/api/logs/opener/${res.id}?encounter=${encId}${diff ? "&difficulty=" + diff : ""}`, rerender) : null;
    const top = spec ? anaGet(`top:${encId}:${diff}:${spec}`, `/api/logs/top/${encId}?spec=${encodeURIComponent(spec)}${diff ? "&difficulty=" + diff : ""}`, rerender) : null;
    $modalBody.innerHTML = `
      <h3 style="margin:0 0 4px">${esc(enc.name)}</h3>
      <p class="muted" style="margin:0 0 14px">${esc(zone.name)} · ${DIFFICULTIES[diff] || ""} · ${esc(res.name)}</p>
      <h2>Ta progression</h2>${progHtml(prog)}
      <h2 style="margin-top:22px">Toi face aux meilleurs ${spec ? `(${esc(specName(spec))})` : ""}</h2>${vsTopHtml(r, spec, top)}
      <h2 style="margin-top:22px">Tes wipes : ce qui vous tue</h2>${deathsHtml(deaths)}
      <h2 style="margin-top:22px">Ta rotation face au n°1</h2>${openerHtml(opener)}`;
    bindChartHover($modalBody);
  };
  $modalBody.dataset.ana = String(encId);
  document.querySelector(".modal__card").classList.add("wide");
  $modal.classList.remove("hidden");
  draw();
}

function progHtml(p) {
  if (!p || p.loading) return `<p class="loading">Lecture de tes essais sur FF Logs…</p>`;
  if (p.error) return `<p class="error">${esc(p.error)}</p>`;
  const pulls = p.data.pulls;
  if (!pulls.length) return `<p class="muted">Aucun essai trouvé dans tes rapports publics récents.</p>`;
  const firstKill = pulls.findIndex((x) => x.kill);
  const beforeKill = firstKill < 0 ? pulls : pulls.slice(0, firstKill);
  const bestWipe = Math.min(...beforeKill.filter((x) => typeof x.pct === "number").map((x) => x.pct), 100);
  const totalMs = pulls.reduce((s, x) => s + (x.dur || 0), 0);
  // Par soirée (jour local)
  const days = new Map();
  for (const x of pulls) {
    const d = new Date(x.t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
    const g = days.get(d) || { pulls: 0, kills: 0, best: 100, ms: 0 };
    g.pulls++; g.ms += x.dur || 0; if (x.kill) g.kills++; else if (typeof x.pct === "number") g.best = Math.min(g.best, x.pct);
    days.set(d, g);
  }
  return `
    <div class="kpis">
      <div class="kpi"><b>${num(pulls.length)}</b><span>essais</span></div>
      <div class="kpi"><b>${num(pulls.filter((x) => x.kill).length)}</b><span>kills</span></div>
      <div class="kpi"><b>${firstKill < 0 ? "–" : num(firstKill + 1)}</b><span>${firstKill < 0 ? "pas encore de kill" : "essais pour le 1er kill"}</span></div>
      <div class="kpi"><b>${firstKill < 0 ? bestWipe.toFixed(1) + " %" : duration(totalMs)}</b><span>${firstKill < 0 ? "meilleur essai (PV restants)" : "temps passé dessus"}</span></div>
    </div>
    ${progChart(pulls)}
    <details class="table-view"><summary>Par soirée (tableau)</summary>
      <table class="compare"><thead><tr><th>Soirée</th><th>Essais</th><th>Kills</th><th>Meilleur wipe</th><th>Temps</th></tr></thead>
      <tbody>${[...days.entries()].map(([d, g]) => `<tr><th scope="row">${esc(d)}</th><td>${g.pulls}</td><td>${g.kills || "–"}</td>
        <td>${g.best < 100 ? g.best.toFixed(1) + " %" : "–"}</td><td>${duration(g.ms)}</td></tr>`).join("")}</tbody></table>
    </details>
    <p class="muted small">Essais trouvés dans tes rapports publics récents sur FF Logs (les 200 derniers rapports au plus).</p>`;
}

// Nuage d'essais : PV restants du boss à chaque wipe (0 = kill) + meilleur essai jusqu'ici
function progChart(pulls) {
  const W = 640, H = 220, m = { l: 40, r: 12, t: 10, b: 26 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const n = pulls.length;
  const x = (i) => m.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);
  const y = (v) => m.t + ih - (v / 100) * ih;
  let best = 100;
  const bestPts = pulls.map((p, i) => { best = Math.min(best, p.kill ? 0 : p.pct ?? best); return [x(i), y(best)]; });
  const step = bestPts.map(([px, py], i) => (i ? `H${px.toFixed(1)}V${py.toFixed(1)}` : `M${px.toFixed(1)},${py.toFixed(1)}`)).join("");
  const grid = [0, 25, 50, 75, 100].map((v) => `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" class="grid"/>
    <text x="${m.l - 6}" y="${y(v) + 4}" class="axis" text-anchor="end">${v} %</text>`).join("");
  const ticks = [...new Set([0, Math.round((n - 1) / 2), n - 1])].map((i) =>
    `<text x="${x(i)}" y="${H - 6}" class="axis" text-anchor="middle">${i + 1}</text>`).join("");
  const dots = pulls.map((p, i) => {
    const cx = x(i), cy = y(p.kill ? 0 : p.pct ?? 100);
    const tip = `Essai ${i + 1} · ${new Date(p.t).toLocaleDateString("fr-FR")}<br>${p.kill ? "<b>Kill</b>" : `<b>${(p.pct ?? 0).toFixed(1)} %</b> de PV restants`} · ${duration(p.dur)}`;
    const mark = p.kill
      ? `<rect x="${cx - 5}" y="${cy - 5}" width="10" height="10" transform="rotate(45 ${cx} ${cy})" fill="${C_BEST}" stroke="var(--panel)" stroke-width="2"/>`
      : `<circle cx="${cx}" cy="${cy}" r="4" fill="${C_SERIES}" stroke="var(--panel)" stroke-width="2"/>`;
    return `<g>${mark}<circle cx="${cx}" cy="${cy}" r="9" fill="transparent" class="hit" data-tip="${esc(tip)}" data-url="${esc(p.url)}"/></g>`;
  }).join("");
  return `
    <div class="legend">
      <span><i class="dot" style="background:${C_SERIES}"></i>Wipe (PV restants du boss)</span>
      <span><i class="dash" style="background:${C_BEST}"></i>Meilleur essai jusqu'ici</span>
      <span><i class="diamond" style="background:${C_BEST}"></i>Kill</span>
    </div>
    <div class="chart">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Progression : PV restants du boss à chaque essai">
        ${grid}${ticks}
        <text x="${W - m.r}" y="${H - 6}" class="axis" text-anchor="end">essai n°</text>
        <path d="${step}" fill="none" stroke="${C_BEST}" stroke-width="2"/>
        ${dots}
      </svg>
      <div class="tip hidden"></div>
    </div>`;
}

function bindChartHover(root) {
  root.querySelectorAll(".chart").forEach((ch) => {
    const tip = ch.querySelector(".tip");
    ch.querySelectorAll(".hit").forEach((h) => {
      h.addEventListener("mouseenter", () => {
        tip.innerHTML = h.dataset.tip; tip.classList.remove("hidden");
        const r = h.getBoundingClientRect(), cr = ch.getBoundingClientRect();
        tip.style.left = Math.min(cr.width - 180, Math.max(0, r.left - cr.left - 80)) + "px";
        tip.style.top = (r.top - cr.top - tip.offsetHeight - 6) + "px";
      });
      h.addEventListener("mouseleave", () => tip.classList.add("hidden"));
      if (h.dataset.url) h.addEventListener("click", () => window.open(h.dataset.url, "_blank", "noopener"));
    });
  });
}

function vsTopHtml(r, spec, top) {
  if (!r.totalKills) return `<p class="muted">Pas encore de kill classé sur ce combat : la comparaison viendra après ton premier kill.</p>`;
  if (!top || top.loading) return `<p class="loading">Lecture du classement…</p>`;
  if (top.error) return `<p class="error">${esc(top.error)}</p>`;
  const t = top.data;
  const mine = r.bestAmount || 0;
  const rows = [["Toi (meilleur kill)", mine, true], ["Moyenne du top 100", t.top100], ["Moyenne du top 10", t.top10],
    [`N°1 : ${t.top1.name}${t.top1.server ? " (" + t.top1.server + ")" : ""}`, t.top1.amount]];
  const max = Math.max(...rows.map((x) => x[1]));
  const gap = t.top10 ? Math.round((1 - mine / t.top10) * 100) : 0;
  return `
    <div class="bars">${rows.map(([label, v, me]) => `
      <div class="bar-row ${me ? "me" : ""}">
        <span class="bar-label">${esc(label)}</span>
        <span class="bar-track"><span style="width:${(v / max) * 100}%; background:${me ? C_BEST : C_SERIES}"></span></span>
        <span class="bar-val">${num(Math.round(v))}</span>
      </div>`).join("")}</div>
    <p class="small">${gap > 0 ? `Il te manque environ <b>${gap} %</b> de rDPS pour atteindre la moyenne du top 10.` : "Tu es au niveau du top 10 🎉"}
      Ton parse : ${parseCell(r.rankPercent)} · ${num(r.totalKills)} kill(s).</p>
    <p class="muted small">rDPS (FF Logs), sur ${t.count} joueurs classés.
      <a href="https://www.fflogs.com/character/id/${esc(state.logs.results[`${state.charId}/${state.logs.zoneId}/${state.logs.diff || ""}`]?.data?.id)}" target="_blank" rel="noopener">ton profil FF Logs ↗</a></p>`;
}

/* ---------- Fiche statique : toi et tes amis sur le contenu affiché ---------- */
function staticHtml(zone) {
  const L = state.logs;
  if (!state.friends.length) return `<div class="panel static-empty"><b>Ton groupe</b>
    <p class="muted small">Ajoute tes coéquipiers dans l'onglet Amis pour voir ici leurs parses sur ce contenu.</p></div>`;
  const people = [{ id: state.charId, name: state.char.name, me: true }, ...state.friends];
  const rows = people.map((p) => {
    const key = `${p.id}/${L.zoneId}/${L.diff || ""}`;
    if (!L.results[key]) {
      L.results[key] = { loading: true };
      getJson(`/api/logs/character/${p.id}?zone=${L.zoneId}${L.diff ? "&difficulty=" + L.diff : ""}`)
        .then((d) => { L.results[key] = { data: d }; })
        .catch((e) => { L.results[key] = { error: e.status === 404 ? "pas de logs" : e.message }; })
        .finally(() => renderLogsIfOpen());
    }
    return { p, res: L.results[key] };
  });
  const encs = zone?.encounters || [];
  return `
    <h2 style="margin-top:26px">Ton groupe sur ${esc(zone.name)}</h2>
    <div class="panel compare-wrap"><table class="compare logs">
      <thead><tr><th>Joueur</th>${encs.map((e) => `<th>${esc(e.name)}</th>`).join("")}<th>Kills</th></tr></thead>
      <tbody>${rows.map(({ p, res }) => {
        const rk = new Map((res.data?.zoneRankings?.rankings || []).map((r) => [r.encounter?.id, r]));
        const kills = [...rk.values()].reduce((s, r) => s + (r.totalKills || 0), 0);
        return `<tr class="${p.me ? "me" : ""}"><th scope="row">${esc(p.name)}${p.me ? " (toi)" : ""}</th>${res.loading
          ? `<td colspan="${encs.length + 1}" class="muted">chargement…</td>`
          : res.error ? `<td colspan="${encs.length + 1}" class="muted">${esc(res.error)}</td>`
          : encs.map((e) => { const r = rk.get(e.id); return `<td>${r?.totalKills ? `${parseCell(r.rankPercent)} <span class="muted small">${esc(specName(r.bestSpec || r.spec))}</span>` : `<span class="muted">–</span>`}</td>`; }).join("") + `<td>${num(kills)}</td>`}</tr>`;
      }).join("")}</tbody></table></div>
    <p class="muted small">Meilleur parse de chacun sur chaque combat (rDPS), avec le job joué.</p>`;
}

/* ---------- Aperçu : objectifs de la semaine, liste de souhaits, historique ---------- */
const GOAL_COLLS = ["mounts", "minions", "emotes", "orchestrions", "hairstyles"];
// Sources faisables à tout moment (pas les événements saisonniers ni la boutique)
const GOAL_SOURCES = new Set(["Donjon", "Quête", "Défi", "Raid", "Hauts faits", "Chasse aux trésors", "Donjon sans fond",
  "ALEA", "Achetable", "Gold Saucer", "Peuples alliés", "Chasse", "Donjon à embranchements", "Récolte", "Artisanat"]);
const extras = { goals: null, goalsFor: null, wish: null, wishFor: null };
const weekNumber = () => Math.floor((Date.now() / 86400000 + 3) / 7); // change chaque lundi

async function loadPublicList(key) {
  try {
    const [owned, cat] = await Promise.all([getOwned(state.charId, key), getCatalog(key)]);
    return cat.map((i) => ({ ...i, _owned: owned.has(i.id), _coll: key }));
  } catch { return null; } // collection privée ou absente
}

async function loadGoals() {
  const id = state.charId;
  extras.goalsFor = id;
  extras.goals = { loading: true };
  const lists = (await Promise.all(GOAL_COLLS.map(loadPublicList))).filter(Boolean);
  if (state.charId !== id) return;
  // Par collection : les plus faciles (possédés par le plus de joueurs), avec une source faisable n'importe quand.
  // On prend un objet de chaque collection à tour de rôle, et la sélection tourne chaque semaine.
  const pools = lists.map((l) => l.filter((i) => !i._owned && (i.sources || []).some((s) => GOAL_SOURCES.has(s.type)))
    .sort((a, b) => (parseFloat(b.owned) || 0) - (parseFloat(a.owned) || 0)).slice(0, 12)).filter((l) => l.length);
  const w = weekNumber();
  const picks = [];
  for (let round = 0; picks.length < 5 && round < 12; round++)
    for (const pool of pools) if (picks.length < 5 && pool.length > round) picks.push(pool[(w + round) % pool.length]);
  extras.goals = { items: [...new Map(picks.map((i) => [i._coll + i.id, i])).values()] };
  if (state.tab === "overview") renderTab();
}

const wishKey = () => `wish:${state.charId}`;
const getWish = () => JSON.parse(localStorage.getItem(wishKey()) || "[]"); // [{ coll, id }]
const inWish = (coll, id) => getWish().some((w) => w.coll === coll && w.id === id);
function toggleWish(coll, id) {
  const w = getWish();
  const i = w.findIndex((x) => x.coll === coll && x.id === id);
  if (i >= 0) w.splice(i, 1); else w.push({ coll, id });
  localStorage.setItem(wishKey(), JSON.stringify(w));
  extras.wish = null;
}

async function loadWish() {
  const id = state.charId;
  extras.wishFor = id;
  extras.wish = { loading: true };
  const w = getWish();
  const byColl = {};
  for (const x of w) (byColl[x.coll] ||= []).push(x.id);
  const items = [];
  for (const [coll, ids] of Object.entries(byColl)) {
    const cat = await getCatalog(coll).catch(() => []);
    const owned = await getOwned(id, coll).catch(() => new Set());
    for (const i of cat.filter((c) => ids.includes(c.id))) items.push({ ...i, _coll: coll, _owned: owned.has(i.id) });
  }
  if (state.charId !== id) return;
  extras.wish = { items };
  if (state.tab === "overview") renderTab();
}

const miniItem = (i) => {
  const src = (i.sources || [])[0] || itemSources(i)[0];
  return `<div class="mini-item ${i._owned ? "owned" : ""}" data-mini="${esc(i._coll)}:${i.id}">
    ${i.icon || i.image ? `<img src="${esc(i.icon || i.image)}" alt="" loading="lazy">` : `<span class="mini-ph">🎵</span>`}
    <div class="mini-info"><b>${esc(i.name)}</b>${i._owned ? ` <span class="tag ok">✓</span>` : ""}
      <div class="muted small">${esc(collLabel(i._coll))}${src ? ` · ${esc(src.type)} : ${esc(src.text)}` : ""}</div></div>
  </div>`;
};

function goalsHtml() {
  if (extras.goalsFor !== state.charId || !extras.goals) loadGoals();
  const g = extras.goals;
  const body = !g || g.loading ? `<p class="loading">Recherche d'objectifs…</p>`
    : !g.items.length ? `<p class="muted">Rien à proposer (collections privées ou tout est déjà obtenu 🎉).</p>`
    : `<div class="mini-list">${g.items.map(miniItem).join("")}</div>`;
  return `<div class="panel"><h2>Objectifs de la semaine</h2>
    <p class="muted small">5 objets faciles qu'il te manque (possédés par beaucoup de joueurs, obtenables à tout moment). Nouvelle sélection chaque lundi.</p>
    ${body}</div>`;
}

function wishHtml() {
  if (extras.wishFor !== state.charId || !extras.wish) loadWish();
  const w = extras.wish;
  const body = !getWish().length ? `<p class="muted small">Ouvre un objet dans Collections et clique sur « ☆ Ajouter à mes souhaits » pour l'épingler ici.</p>`
    : !w || w.loading ? `<p class="loading">Chargement…</p>`
    : `<div class="mini-list">${w.items.sort((a, b) => a._owned - b._owned).map(miniItem).join("")}</div>`;
  return `<div class="panel"><h2>Ma liste de souhaits</h2>${body}</div>`;
}

/* Historique : une photo de tes compteurs par jour, enregistrée sur cet appareil */
const histKey = () => `hist:${state.charId}`;
const getHist = () => JSON.parse(localStorage.getItem(histKey()) || "[]");
function snapshot() {
  const c = state.char, col = state.collect;
  if (!c) return;
  const jobs = c.roles.flatMap((r) => r.jobs);
  const day = new Date().toISOString().slice(0, 10);
  const snap = {
    d: day,
    jobsMax: jobs.filter((j) => j.level >= LEVEL_CAP).length,
    levels: jobs.reduce((s, j) => s + (j.level || 0), 0),
    mounts: col?.mounts?.count, minions: col?.minions?.count,
    ach: col?.achievements?.public === false ? undefined : col?.achievements?.points, // privé = inconnu, pas 0
  };
  const h = getHist().filter((x) => x.d !== day);
  h.push(snap);
  localStorage.setItem(histKey(), JSON.stringify(h.slice(-365)));
}
const HIST_METRICS = [["mounts", "Montures"], ["minions", "Mascottes"], ["ach", "Points de hauts faits"],
  ["levels", "Niveaux cumulés (tous jobs)"], ["jobsMax", `Jobs niveau ${LEVEL_CAP}`]];

function sparkline(points, label) {
  const W = 260, H = 70, m = { l: 4, r: 4, t: 8, b: 8 };
  const ys = points.map((p) => p.v);
  const min = Math.min(...ys), max = Math.max(...ys), span = max - min || 1;
  const x = (i) => m.l + (points.length === 1 ? (W - m.l - m.r) / 2 : (i / (points.length - 1)) * (W - m.l - m.r));
  const y = (v) => m.t + (H - m.t - m.b) * (1 - (v - min) / span);
  const path = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)} dans le temps">
      <path d="${path}" fill="none" stroke="${C_SERIES}" stroke-width="2"/>
      ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="${i === points.length - 1 ? 4 : 0}" fill="${C_SERIES}"/>
        <circle cx="${x(i)}" cy="${y(p.v)}" r="9" fill="transparent" class="hit" data-tip="${esc(new Date(p.d).toLocaleDateString("fr-FR"))} : <b>${num(p.v)}</b>"/>`).join("")}
    </svg><div class="tip hidden"></div></div>`;
}

function historyHtml() {
  const h = getHist();
  const first = h[0];
  const cards = HIST_METRICS.map(([k, label]) => {
    const pts = h.filter((x) => typeof x[k] === "number").map((x) => ({ d: x.d, v: x[k] }));
    if (!pts.length) return "";
    const delta = pts[pts.length - 1].v - pts[0].v;
    return `<div class="hist-card">
      <div class="hist-head"><span>${label}</span><b>${num(pts[pts.length - 1].v)}</b>
        ${pts.length > 1 ? `<span class="hist-delta ${delta > 0 ? "up" : ""}">${delta > 0 ? "+" : ""}${num(delta)}</span>` : ""}</div>
      ${pts.length > 1 ? sparkline(pts, label) : ""}
    </div>`;
  }).join("");
  return `<div class="panel"><h2>Ta progression dans le temps</h2>
    <p class="muted small">${h.length > 1
      ? `Depuis le ${new Date(first.d).toLocaleDateString("fr-FR")} (${h.length} jours enregistrés). Une photo par jour où tu ouvres l'appli, gardée sur cet appareil.`
      : "Première photo enregistrée aujourd'hui : reviens les prochains jours pour voir tes courbes. Une photo par jour où tu ouvres l'appli, gardée sur cet appareil."}</p>
    <div class="hist-grid">${cards}</div></div>`;
}

function bindOverview($tab) {
  a3Overview();
  document.getElementById("wondrousBtn")?.addEventListener("click", showKhloe);
  document.getElementById("fauxBtn")?.addEventListener("click", showFaux);
  $tab.querySelectorAll("[data-cnt-plus]").forEach((b) => b.addEventListener("click", () => {
    const all = getCounters(), c = all[b.dataset.cntPlus]; if (!c) return;
    c.cur += 1; saveCounters(all); renderTab();
  }));
  $tab.querySelectorAll("[data-mini]").forEach((el) => el.addEventListener("click", async () => {
    const [coll, id] = el.dataset.mini.split(":");
    const cat = await getCatalog(coll);
    const owned = await getOwned(state.charId, coll).catch(() => new Set());
    const it = cat.find((i) => String(i.id) === id);
    if (it) showItem({ ...it, _owned: owned.has(it.id) }, coll);
  }));
  bindChartHover($tab);
  bindWeekly($tab);
  bindNews($tab);
  bindSoir($tab); bindAlBtn($tab);
}

/* ---------- Jobs : ce qu'il reste à monter + ton meilleur job en raid ---------- */
const LIMITED_JOBS = /Mage bleu|Blue Mage|Dresseur|Beastmaster/i; // jobs limités : niveau max différent, on les met à part
const CRAFT_ROLES = /main|terre|Hand|Land/i;
// Suggestions générales pour monter, par tranche de niveau
const LEVEL_TIPS = [
  [1, 15, "Quêtes de classe et quêtes annexes, ALEA de la zone"],
  [16, 60, "Roulette Leveling (gros bonus 1 fois par jour), donjons de ton niveau, Palais des morts (niv. 1 à 60)"],
  [61, 70, "Roulette Leveling, donjons de Stormblood, Pilier des cieux (niv. 61 à 70)"],
  [71, 80, "Roulette Leveling, donjons de Shadowbringers, Front (JcJ)"],
  [81, 90, "Roulette Leveling, Eurêka Orthos (niv. 81 à 90), donjons d'Endwalker"],
  [91, 99, "Roulette Leveling, donjons et ALEA de Dawntrail, Front (JcJ)"],
];
const CRAFT_TIP = "Mandats, objets de collection, livraisons spéciales et quêtes de tribus";
const parseExp = (s) => { const m = String(s || "").replace(/[\s\u202f\u00a0]/g, "").match(/^(\d+)\/(\d+)$/); return m ? [Number(m[1]), Number(m[2])] : null; };

function toLevelHtml() {
  const rows = state.char.roles.flatMap((r) => r.jobs.map((j) => ({ ...j, role: r.role })))
    .filter((j) => j.level > 0 && j.level < LEVEL_CAP && !LIMITED_JOBS.test(j.name))
    .sort((a, b) => b.level - a.level);
  if (!rows.length) return `<div class="panel"><h2>Jobs à monter</h2><p class="muted">Tous tes jobs débloqués sont au niveau ${LEVEL_CAP} 🎉</p></div>`;
  return `<div class="panel"><h2>Jobs à monter <span class="muted small">(du plus proche du max au plus loin)</span></h2>
    <div class="tolevel">${rows.map((j) => {
      const e = parseExp(j.exp);
      const into = e && e[1] ? Math.round((e[0] / e[1]) * 100) : 0;
      const tip = CRAFT_ROLES.test(j.role) ? CRAFT_TIP : (LEVEL_TIPS.find(([a, b]) => j.level >= a && j.level <= b) || [])[2] || "";
      return `<div class="tolevel-row">
        <img src="${esc(j.icon)}" alt="">
        <div class="tolevel-main">
          <div><b>${esc(j.name)}</b> <span class="muted">niv. ${j.level} → ${LEVEL_CAP}</span>
            <span class="muted small">· ${LEVEL_CAP - j.level} niveau(x) restant(s)${e ? ` · ${into} % du niveau ${j.level}` : ""}</span></div>
          <div class="bar"><span style="width:${pct(j.level, LEVEL_CAP)}%"></span></div>
          ${tip ? `<div class="muted small">Pour monter : ${esc(tip)}</div>` : ""}
          <div class="lv-go"><button class="ghost small" data-lv-open="gear" data-lv-name="${esc(j.name)}">🛡️ Équipement</button>${/main|Hand/i.test(j.role) || /p[êe]cheur/i.test(j.name) ? `<button class="ghost small" data-lv-open="leves" data-lv-name="${esc(j.name)}">📜 Mandats</button>` : ""}</div>
        </div>
      </div>`;
    }).join("")}</div>
    <p class="muted small">Suggestions générales selon ton niveau. Les jobs limités (Mage bleu, Dresseur) sont à part.</p></div>`;
}

// Le job conseillé en raid : All Stars FF Logs sur le dernier raid Sadique, parmi tes jobs au niveau max
function raidJobHtml() {
  const L = state.logs;
  if (L.status && !L.status.configured) return "";
  if (!L.zones || !L.zoneId) {
    if (!L.busy) loadLogs().then(() => { if (state.tab === "jobs") renderTab(); });
    return `<div class="panel"><h2>Ton meilleur job en raid</h2><p class="loading">Lecture de FF Logs…</p></div>`;
  }
  const { zone } = currentZone();
  const res = L.results[`${state.charId}/${L.zoneId}/${L.diff || ""}`];
  if (!res || res.loading) {
    if (!res && !L.busy) loadLogs().then(() => { if (state.tab === "jobs") renderTab(); });
    return `<div class="panel"><h2>Ton meilleur job en raid</h2><p class="loading">Lecture de FF Logs…</p></div>`;
  }
  if (res.error) return `<div class="panel"><h2>Ton meilleur job en raid</h2><p class="muted">${res.code === "no_logs" ? "Pas de logs FF Logs pour ce personnage." : esc(res.error)}</p></div>`;
  const zr = res.data.zoneRankings || {};
  const stars = [...(zr.allStars || [])].sort((a, b) => (b.points || 0) - (a.points || 0));
  const counts = {};
  for (const r of zr.rankings || []) if (r.totalKills && (r.bestSpec || r.spec)) counts[r.bestSpec || r.spec] = (counts[r.bestSpec || r.spec] || 0) + 1;
  const maxed = state.char.roles.flatMap((r) => r.jobs).filter((j) => j.level >= LEVEL_CAP && !CRAFT_ROLES.test(state.char.roles.find((x) => x.jobs.includes(j))?.role || ""));
  const best = stars[0];
  return `<div class="panel"><h2>Ton meilleur job en raid</h2>
    <p class="muted small">D'après tes classements FF Logs sur ${esc(zone.name)} (${DIFFICULTIES[L.diff] || ""}) — change de raid dans l'onglet Contenu.</p>
    ${best ? `<div class="kpis"><div class="kpi"><b>${esc(specName(best.spec))}</b><span>ton job le plus fort ici · ${num(Math.round(best.points))} points All Stars</span></div>
      ${stars[1] ? `<div class="kpi"><b>${esc(specName(stars[1].spec))}</b><span>2e · ${num(Math.round(stars[1].points))} points</span></div>` : ""}</div>`
      : `<p class="muted">Pas encore de kill classé sur ce raid.</p>`}
    ${stars.length > 2 ? `<div class="bars">${stars.slice(0, 6).map((s, k) => `
      <div class="bar-row ${k === 0 ? "me" : ""}"><span class="bar-label">${esc(specName(s.spec))}${counts[s.spec] ? ` <span class="muted small">(meilleur parse sur ${counts[s.spec]} combat(s))</span>` : ""}</span>
        <span class="bar-track"><span style="width:${(s.points / stars[0].points) * 100}%; background:${k === 0 ? C_BEST : C_SERIES}"></span></span>
        <span class="bar-val">${num(Math.round(s.points))}</span></div>`).join("")}</div>` : ""}
    <p class="small">Jobs de combat prêts pour le raid (niveau ${LEVEL_CAP}) : ${maxed.map((j) => esc(j.name)).join(", ") || "aucun"}.</p></div>`;
}

function matchedByNameHtml(c) {
  if (!c.matchedByName) return "";
  return `<div class="notice">FF Logs ne connaît pas ton ID Lodestone : ce profil a été trouvé par nom et serveur
    (ID Lodestone enregistré chez FF Logs : ${esc(c.lodestoneID || "aucun")}). Si ce n'est pas toi, c'est un homonyme.</div>`;
}

function bindLogs(fromLoad) {
  const L = state.logs, view = (v) => { localStorage.setItem("logsView", v); state.contentGuide = ""; state.contentTool = false; renderTab(); };
  if (navHub) return;
  document.querySelector("[data-zone-guide]")?.addEventListener("click", (e) => { localStorage.setItem("raidGuide", e.currentTarget.dataset.zoneGuide); view("guides"); });
  if (logsView() === "guides") return bindRaidGuides(document.getElementById("tab"));
  if (logsView() !== "fights") return bindContentGuide(document.getElementById("tab"));
  const form = document.getElementById("logsConfig");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const $msg = document.getElementById("logsConfigMsg");
    $msg.className = "muted"; $msg.textContent = "Vérification de la clé auprès de FF Logs…";
    try {
      const res = await fetch("/api/logs/config", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: form.clientId.value, clientSecret: form.clientSecret.value }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      L.status = null; L.zones = null; L.results = {};
      renderTab();
    } catch (err) {
      $msg.className = "error"; $msg.textContent = err.message;
    }
  });
  document.getElementById("logsExp")?.addEventListener("change", (e) => {
    L.expId = Number(e.target.value);
    const exp = L.zones.find((x) => x.id === L.expId);
    // On reste dans la même catégorie si la nouvelle extension en a une
    setZone(exp.zones.find((z) => zoneCat(z) === L.cat) || exp.zones.find(isRaid) || exp.zones[0]);
    renderTab();
  });
  const pickZone = (id) => { setZone(currentZone().exp.zones.find((z) => z.id === Number(id))); renderTab(); };
  document.querySelectorAll("[data-zone]").forEach((b) => b.addEventListener("click", () => pickZone(b.dataset.zone)));
  document.querySelectorAll("[data-diff]").forEach((b) => b.addEventListener("click", () => { L.diff = Number(b.dataset.diff); renderTab(); }));
  document.querySelectorAll("[data-strat]").forEach((b) => b.addEventListener("click", () => showStrat(Number(b.dataset.strat))));
  document.querySelectorAll("[data-ana]").forEach((b) => b.addEventListener("click", () => showAnalyse(Number(b.dataset.ana))));
  document.querySelectorAll("#logsCat").forEach((b) => b.addEventListener("change", () => {
    setZone(currentZone().exp.zones.find((z) => zoneCat(z) === b.value));
    renderTab();
  }));
}

/* ---------- Détail d'un objet ---------- */
function showItem(i, coll = state.coll) {
  if (!i) return;
  $modalBody.dataset.ana = "";
  const sources = (i.sources || []).map((s) => `<li><b>${esc(s.type)}</b> : ${esc(s.text)}</li>`).join("");
  $modalBody.innerHTML = `
    <div class="detail-head">
      <img src="${esc(i.icon || i.image)}" alt="">
      <div>
        <h3>${esc(i.name)}</h3>${coll === "relics" ? `<div id="relLv"></div>` : ""}
        <span class="tag ${i._owned ? "ok" : "no"}">${i._owned ? "Obtenu" : "Pas encore obtenu"}</span>
        ${i.owned ? `<span class="tag">${esc(i.owned)} des joueurs l'ont</span>` : ""}
        ${i.patch ? `<span class="tag">Patch ${esc(i.patch)}</span>` : ""}
        ${i.points ? `<span class="tag">${esc(i.points)} points</span>` : ""}
      </div>
    </div>
    ${a3BoxHtml(coll)}${lookHtml(i, coll)}
    ${i.category?.name ? `<p class="muted">${esc(i.category.name)}${i.type?.name ? " · " + esc(i.type.name) : ""}</p>` : ""}
    <p>${esc(i.enhanced_description || i.description || "")}</p>
    ${i.tooltip ? `<p class="muted"><i>${esc(i.tooltip)}</i></p>` : ""}
    ${i.trick ? `<p><b>Technique :</b> ${esc(i.trick)}</p>` : ""}
    ${i.tempered_release ? `<p><b>Libération :</b> ${esc(i.tempered_release)}</p>` : ""}
    <div id="howBox">${sources ? `<h2>Comment l'obtenir</h2><ul class="sources">${sources}</ul>` : ""}</div>
    ${coll === "cards" ? `<p class="muted small">Plus de détails (PNJ, règles, taux) : <a href="https://arrtripletriad.com/fr/obtention" target="_blank" rel="noopener">ARR: Triple Triad ↗</a></p>` : ""}
    ${i.tradeable ? `<p><span class="tag">Échangeable</span></p>` : ""}
    ${(i.sources || []).some((s) => FARM_TYPES.has(s.type)) && !i._owned ? farmBoxHtml(i, coll) : ""}
    <p class="detail-actions"><button class="ghost" id="wishBtn">${inWish(coll, i.id) ? "★ Retirer de mes souhaits" : "☆ Ajouter à mes souhaits"}</button>
      ${EXTRA_COLLS[coll] ? "" : i._owned && !i._manual ? "" : `<button class="ghost" id="manualBtn">${i._manual ? "✋ Retirer mon cochage" : "✋ Je l'ai (cocher à la main)"}</button>`}</p>
    ${i._manual ? `<p class="muted small">Coché à la main : ça disparaît tout seul quand FFXIV Collect le voit (après une mise à jour du Lodestone ou du plugin).</p>` : ""}
    ${coll === "achievements" && !i._owned ? counterBoxHtml(i) : ""}
    <h2>📝 Ma note</h2>
    <textarea id="itemNote" class="item-note" rows="3" placeholder="Un rappel, une astuce, avec qui le faire… (gardé sur cet appareil)">${esc(getNote(coll, i.id))}</textarea>
    <div class="muted small" id="noteSaved"></div>`;
  $modal.classList.remove("hidden");
  if (coll === "relics") lvFill(document.getElementById("relLv"), i.id);
  bindFarmBox(i, coll);
  fillLook(i, coll);
  a3Fill(i, coll);
  fillHowto(i, coll);
  const $note = document.getElementById("itemNote");
  let noteT;
  $note.addEventListener("input", () => {
    clearTimeout(noteT);
    noteT = setTimeout(() => {
      setNote(coll, i.id, $note.value);
      const had = i._note; i._note = !!$note.value.trim();
      const it = state.lists[coll]?.items?.find((x) => x.id === i.id); if (it) it._note = i._note;
      document.getElementById("noteSaved").textContent = "Enregistré ✓";
      if (had !== i._note && state.tab === "collections") renderTab();
    }, 400);
  });
  document.getElementById("manualBtn")?.addEventListener("click", () => {
    setManual(coll, i.id, !i._manual);
    const on = !i._manual;
    showItem({ ...i, _manual: on, _owned: on }, coll);
    if (["collections", "overview"].includes(state.tab)) renderTab();
  });
  bindCounterBox(i);
  document.getElementById("wishBtn").addEventListener("click", (e) => {
    toggleWish(coll, i.id);
    e.target.textContent = inWish(coll, i.id) ? "★ Retirer de mes souhaits" : "☆ Ajouter à mes souhaits";
    if (state.tab === "overview") renderTab();
  });
}
/* ---------- Compteurs perso sur les hauts faits (« 3 742 / 10 000 ») ---------- */
function counterBoxHtml(i) {
  const c = getCounters()[i.id];
  return `<div class="counter-box">
    <h2>📌 Mon compteur</h2>
    ${c ? `<div class="counter-row"><button class="ghost small" data-cnt="-1">−1</button>
        <input id="cntCur" type="number" min="0" value="${c.cur}"> / <input id="cntTarget" type="number" min="1" value="${c.target}">
        <button class="ghost small" data-cnt="1">+1</button><button class="ghost small" data-cnt="10">+10</button></div>
      <div class="bar"><span style="width:${pct(c.cur, c.target)}%"></span></div>
      <p class="muted small">${pct(c.cur, c.target)} % · affiché sur l'Aperçu. <button class="linkish" id="cntDel">Retirer le compteur</button></p>`
    : `<p class="muted small">Pour les hauts faits longs (« vaincre 10 000 ennemis »…) : note où tu en es, il s'affiche sur l'Aperçu.</p>
      <div class="counter-row"><input id="cntCur" type="number" min="0" placeholder="où j'en suis"> / <input id="cntTarget" type="number" min="1" placeholder="objectif">
        <button class="ghost small" id="cntAdd">📌 Créer</button></div>`}
  </div>`;
}
function bindCounterBox(i) {
  const $cur = document.getElementById("cntCur"), $t = document.getElementById("cntTarget");
  if (!$cur) return;
  const save = (cur, target) => {
    const all = getCounters();
    all[i.id] = { cur: Math.max(0, Math.round(cur) || 0), target: Math.max(1, Math.round(target) || 1), name: i.name, icon: i.icon };
    saveCounters(all); showItem(i, "achievements"); if (state.tab === "overview") renderTab();
  };
  document.getElementById("cntAdd")?.addEventListener("click", () => { if (+$t.value > 0) save(+$cur.value, +$t.value); else $t.focus(); });
  document.querySelectorAll("[data-cnt]").forEach((b) => b.addEventListener("click", () => save(+$cur.value + +b.dataset.cnt, +$t.value)));
  [$cur, $t].forEach((el) => el.addEventListener("change", () => { if (getCounters()[i.id]) save(+$cur.value, +$t.value); }));
  document.getElementById("cntDel")?.addEventListener("click", () => {
    const all = getCounters(); delete all[i.id]; saveCounters(all); showItem(i, "achievements"); if (state.tab === "overview") renderTab();
  });
}
function countersHtml() {
  const list = Object.entries(getCounters());
  if (!list.length) return "";
  return `<div class="panel counters"><h3>📌 Mes compteurs</h3>
    ${list.map(([id, c]) => `<div class="counter-line">
      <img src="${esc(c.icon || "")}" alt="" loading="lazy">
      <div class="counter-main"><div class="counter-top"><b data-mini="achievements:${id}" class="linkish">${esc(c.name || "Haut fait")}</b>
        <span class="muted small">${num(c.cur)} / ${num(c.target)}</span></div>
        <div class="bar"><span style="width:${pct(c.cur, c.target)}%"></span></div></div>
      <button class="ghost small" data-cnt-plus="${id}" title="+1">+1</button>
    </div>`).join("")}
  </div>`;
}
$modal.addEventListener("click", (e) => { if (e.target === $modal || e.target.closest(".modal__close")) { $modal.classList.add("hidden"); document.querySelector(".modal__card").classList.remove("wide"); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { $modal.classList.add("hidden"); document.querySelector(".modal__card").classList.remove("wide"); } });

// On garde le personnage actuel tant qu'un autre n'est pas choisi (pour pouvoir revenir en arrière)
$switch.addEventListener("click", () => renderSearch());

if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});


/* ---------- Équipement porté (Lodestone) ---------- */
const gearState = { for: null, data: null, error: null, loading: false };
async function loadGear() {
  const id = state.charId;
  Object.assign(gearState, { for: id, loading: true, data: null, error: null });
  try { gearState.data = await getJson(`/api/gear/${id}`); } catch (e) { gearState.error = e.message; }
  gearState.loading = false;
  if (state.charId === id && state.tab === "jobs") renderTab();
}
// iLvl moyen comme en jeu : 12 emplacements, l'arme compte double s'il n'y a rien en main gauche
function avgIlvl(items) {
  const by = Object.fromEntries(items.map((i) => [i.slot, i.ilvl || 0]));
  const slots = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12];
  const sum = slots.reduce((s, k) => s + (k === 1 && by[1] === undefined ? by[0] || 0 : by[k] || 0), 0);
  return Math.floor(sum / 12);
}
function gearHtml() {
  if (gearState.for !== state.charId) loadGear();
  const g = gearState;
  const head = `<div class="gear-head"><h2>Équipement porté</h2>
    <a class="ghost small" href="https://ffxiv.eorzeacollection.com/" target="_blank" rel="noopener" title="Idées de tenues (glamours) partagées par les joueurs">👗 Eorzea Collection ↗</a></div>`;
  if (g.loading || !g.data && !g.error) return `<div class="panel gear-panel">${head}<p class="loading">Lecture du Lodestone…</p></div>`;
  if (g.error) return `<div class="panel gear-panel">${head}<p class="error">${esc(g.error)}</p></div>`;
  const items = g.data.items.filter((i) => i.slot !== 13);
  if (!items.length) return `<div class="panel gear-panel">${head}<p class="muted">Aucun équipement visible sur le Lodestone.</p></div>`;
  const avg = avgIlvl(items);
  const weak = items.filter((i) => i.ilvl && i.ilvl < avg - 4).sort((a, b) => a.ilvl - b.ilvl);
  const weapon = items.find((i) => i.slot === 0);
  // Le job vient du cristal de l'âme ; sans cristal, c'est la classe de l'arme
  const crystal = g.data.items.find((i) => i.slot === 13);
  const jobName = crystal?.name?.replace(/^Cristal (de |d')?/i, "") || weapon?.category?.replace(/^Arme (de |d')?/i, "") || "–";
  const jobCap = jobName.charAt(0).toUpperCase() + jobName.slice(1);
  return `<div class="panel gear-panel">${head}
    <div class="kpis">
      <div class="kpi"><b>${avg}</b><span>niveau d'objet moyen</span></div>
      <div class="kpi"><b>${esc(jobName.charAt(0).toUpperCase() + jobName.slice(1))}</b><span>${esc(g.data.job || "")}</span></div>
      <div class="kpi"><b>${weak.length}</b><span>pièce${weak.length > 1 ? "s" : ""} en retard</span></div>
    </div>
    ${weak.length ? `<p class="small"><b>À changer en priorité :</b> ${weak.map((i) => `${esc(i.slotName)} (${i.ilvl})`).join(", ")}
      <span class="muted">— ces pièces sont au moins 5 niveaux sous ta moyenne.</span></p>` : `<p class="small muted">Ton équipement est homogène : aucune pièce très en dessous de ta moyenne.</p>`}
    <div class="gear">${g.data.items.map((i) => `
      <div class="gear-item ${weak.includes(i) ? "weak" : ""}">
        <img src="${esc(i.icon)}" alt="" loading="lazy">
        <div><div class="muted small">${esc(i.slotName)}</div><b>${esc(i.name || "?")}</b>${i.name ? ` <button class="linkish tc-link" data-tc-item="${esc(i.name)}" title="Voir sur Teamcraft (recette, où l'obtenir…)">🔨</button>` : ""}
          ${i.glamour ? `<div class="muted small">Mirage : ${esc(i.glamour)}</div>` : ""}</div>
        <div class="gear-ilvl">${i.ilvl ? `<small>ilvl</small> ${i.ilvl}` : ""}${i.level ? `<small class="gear-lv">Niveau ${i.level}</small>` : ""}</div>
      </div>`).join("")}</div>
    <p class="muted small">${bisHas(jobCap) ? `<button class="ghost small-btn" data-bis="${esc(jobCap)}">Meilleur équipement : ${esc(jobCap)}</button> ` : ""}
      Le Lodestone se met à jour quand tu te déconnectes.</p>
  </div>`;
}

/* ---------- Hebdo / quotidien : checklist qui se remet à zéro toute seule ---------- */
// Reset quotidien 15 h UTC (Grande Compagnie : 20 h UTC), hebdomadaire le mardi 8 h UTC
function lastReset(period) {
  const d = new Date();
  if (period === "daily" || period === "gc") {
    d.setUTCHours(period === "gc" ? 20 : 15, 0, 0, 0);
    if (d > Date.now()) d.setUTCDate(d.getUTCDate() - 1);
  } else {
    d.setUTCHours(8, 0, 0, 0);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 7 - 2) % 7));
    if (d > Date.now()) d.setUTCDate(d.getUTCDate() - 7);
  }
  return d.getTime();
}
const chorePeriod = (id, p) => (id === "d-gc" ? "gc" : p);
const nextReset = (p) => lastReset(p) + (p !== "weekly" ? 86400000 : 7 * 86400000);
const untilTxt = (ms) => { const h = Math.floor(ms / 3600000); return h >= 24 ? `${Math.floor(h / 24)} j ${h % 24} h` : `${h} h ${Math.floor(ms / 60000) % 60} min`; };
const CHORES = [
  ["w-raid", "weekly", "Raid sadique / normal de la semaine (butin)"],
  ["w-tomes", "weekly", "Plafond hebdo de mémoquartz"],
  ["w-khloe", "weekly", "Carnet de Khloé (Wondrous Tails)"],
  ["w-deliv", "weekly", "Livraisons spéciales"],
  ["w-elite", "weekly", "Contrats de chasse Élite"],
  ["w-fashion", "weekly", "Concours de mode (Fashion Report)"],
  ["w-jumbo", "weekly", "Jumbo Cactpot"],
  ["d-roul", "daily", "Roulette expert / haut niveau"],
  ["d-lvl", "daily", "Roulette de niveau"],
  ["d-cact", "daily", "Mini Cactpot ×3"],
  ["d-tribe", "daily", "Quêtes de tribus"],
  ["d-hunt", "daily", "Contrats de chasse quotidiens"],
  ["d-gc", "daily", "Livraisons de la Grande Compagnie"],
];
const chkKey = () => `chk:${state.charId}`;
const getChk = () => JSON.parse(localStorage.getItem(chkKey()) || "{}");
const customKey = () => `chores:${state.charId}`;
const getCustom = () => JSON.parse(localStorage.getItem(customKey()) || "[]"); // [[id, period, label]]
function weeklyHtml() {
  const chk = getChk();
  const all = [...CHORES, ...getCustom()];
  const group = (p, title) => {
    const list = all.filter((c) => c[1] === p);
    const done = list.filter((c) => (chk[c[0]] || 0) >= lastReset(chorePeriod(c[0], p))).length;
    return `<h3>${title} <span class="muted small">${done}/${list.length} · reset dans ${untilTxt(nextReset(p) - Date.now())}</span></h3>
      <ul class="chores">${list.map(([id, , label]) => `<li>
        <label><input type="checkbox" data-chk="${esc(id)}" ${(chk[id] || 0) >= lastReset(chorePeriod(id, p)) ? "checked" : ""}> <span>${esc(label)}</span></label>
        ${id.startsWith("c-") ? `<button class="remove" data-chore-del="${esc(id)}" title="Retirer">×</button>` : ""}</li>`).join("")}</ul>`;
  };
  return `<div class="panel"><div class="gear-head"><h2>Ma semaine</h2><button class="ghost small" id="wondrousBtn" title="Carnet de Khloé : tes chances de lignes">🎲 Khloé</button><button class="ghost small" id="fauxBtn" title="Touché-tourné (Faux Hollows) : où cliquer">🦊 Touché-tourné</button>${alBtn()}</div>
    ${group("daily", "Chaque jour")}${group("weekly", "Chaque semaine")}
    ${resetsHtml()}
    <form class="inline-form chore-add" id="choreForm">
      <input name="label" placeholder="Ajouter une tâche…" required maxlength="80" autocomplete="off">
      <select name="period"><option value="daily">Quotidien</option><option value="weekly">Hebdo</option></select>
      <button class="ghost">Ajouter</button>
    </form></div>`;
}
function bindWeekly($root) {
  bindResets($root);
  $root.querySelectorAll("[data-chk]").forEach((cb) => cb.addEventListener("change", () => {
    const chk = getChk();
    if (cb.checked) chk[cb.dataset.chk] = Date.now(); else delete chk[cb.dataset.chk];
    localStorage.setItem(chkKey(), JSON.stringify(chk));
    renderTab();
  }));
  $root.querySelectorAll("[data-chore-del]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem(customKey(), JSON.stringify(getCustom().filter((c) => c[0] !== b.dataset.choreDel)));
    renderTab();
  }));
  $root.querySelector("#choreForm")?.addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    localStorage.setItem(customKey(), JSON.stringify([...getCustom(), ["c-" + Date.now().toString(36), f.period.value, f.label.value.trim()]]));
    renderTab();
  });
}

/* ---------- Nouveautés : objets apparus dans FFXIV Collect depuis ta dernière visite ---------- */
const NEWS_COLLS = ["mounts", "minions", "emotes", "hairstyles"];
const getNews = () => JSON.parse(localStorage.getItem("news") || "[]"); // [{ coll, id }]
const newsState = { checked: false, items: null };
async function checkNews() {
  if (newsState.checked) return;
  newsState.checked = true;
  const news = getNews();
  for (const coll of NEWS_COLLS) {
    try {
      const ids = (await getCatalog(coll)).map((i) => i.id);
      const known = JSON.parse(localStorage.getItem("known:" + coll) || "null");
      if (known) {
        const set = new Set(known);
        ids.filter((id) => !set.has(id)).forEach((id) => news.push({ coll, id }));
      }
      localStorage.setItem("known:" + coll, JSON.stringify(ids)); // 1re visite : on mémorise sans rien signaler
    } catch {}
  }
  localStorage.setItem("news", JSON.stringify(news.slice(-60)));
  newsState.items = null;
  if (state.tab === "overview") renderTab();
}
async function loadNewsItems() {
  newsState.items = { loading: true, for: state.charId };
  const items = [];
  for (const n of getNews()) {
    const cat = await getCatalog(n.coll).catch(() => []);
    const owned = await getOwned(state.charId, n.coll).catch(() => new Set());
    const it = cat.find((i) => i.id === n.id);
    if (it) items.push({ ...it, _coll: n.coll, _owned: owned.has(it.id) });
  }
  newsState.items = { items, for: state.charId };
  if (state.tab === "overview") renderTab();
}
function newsHtml() {
  checkNews();
  if (!getNews().length) return "";
  if (!newsState.items || newsState.items.for !== state.charId) loadNewsItems();
  const n = newsState.items;
  return `<div class="panel news-panel"><h2>🆕 Nouveau dans les collections <button class="ghost small-btn" id="newsSeen">C'est vu</button></h2>
    <p class="muted small">Ajoutés à FFXIV Collect depuis ta dernière visite (souvent après un patch). Clique pour voir où les obtenir.</p>
    ${!n || n.loading ? `<p class="loading">Chargement…</p>` : `<div class="mini-list news-list">${n.items.map(miniItem).join("")}</div>`}</div>`;
}
function bindNews($root) {
  $root.querySelector("#newsSeen")?.addEventListener("click", () => { localStorage.setItem("news", "[]"); newsState.items = null; renderTab(); });
}

/* ---------- Amis : ce qu'il vous manque à plusieurs, à farmer ensemble ---------- */
const farm = { coll: "mounts", key: null, data: null };
async function loadFarm() {
  const group = [{ id: state.charId, name: state.char.name, avatar: state.char.avatar }, ...state.friends];
  const key = farm.coll + "|" + group.map((p) => p.id).join(",");
  if (farm.key === key) return;
  farm.key = key; farm.data = { loading: true };
  const cat = await getCatalog(farm.coll).catch(() => null);
  const owned = await Promise.all(group.map((p) => getOwned(p.id, farm.coll).catch(() => null)));
  if (farm.key !== key) return;
  const ok = group.map((p, k) => ({ ...p, owned: owned[k] })).filter((p) => p.owned);
  const hidden = group.filter((p, k) => !owned[k]).map((p) => people[p.id]?.char?.name || p.name);
  const items = !cat ? [] : cat.filter((i) => (i.sources || []).some((s) => GOAL_SOURCES.has(s.type)))
    .map((i) => ({ ...i, _coll: farm.coll, missing: ok.filter((p) => !p.owned.has(i.id)) }))
    .filter((i) => i.missing.length >= Math.min(2, ok.length) && i.missing.length)
    .sort((a, b) => b.missing.length - a.missing.length || (parseFloat(b.owned) || 0) - (parseFloat(a.owned) || 0));
  farm.data = { items: items.slice(0, 30), total: items.length, count: ok.length, hidden };
  if (state.tab === "friends") { const $b = document.getElementById("farmBody"); if ($b) $b.innerHTML = farmBodyHtml(); bindFarmItems(); }
}
function farmBodyHtml() {
  const d = farm.data;
  if (!d || d.loading) return `<p class="loading">Comparaison des collections…</p>`;
  if (d.count < 2) return `<p class="muted">Il faut au moins un ami avec une collection publique sur FFXIV Collect.</p>`;
  return `${d.hidden.length ? `<p class="muted small">Collection privée ou absente : ${d.hidden.map(esc).join(", ")}.</p>` : ""}
    ${!d.items.length ? `<p class="muted">Rien à farmer ensemble dans cette collection 🎉</p>` : `
    <p class="muted small">${d.total} objet${d.total > 1 ? "s" : ""} qu'il manque à au moins 2 d'entre vous (obtenables à tout moment). Les plus partagés d'abord.</p>
    <div class="mini-list">${d.items.map((i) => `<div class="farm-row">${miniItem(i)}
      <div class="farm-who" title="Il manque à : ${esc(i.missing.map((p) => people[p.id]?.char?.name || p.name).join(", "))}">
        ${i.missing.map((p) => `<img src="${esc(people[p.id]?.char?.avatar || p.avatar)}" alt="">`).join("")}
        <span class="small">${i.missing.length}/${d.count}</span></div></div>`).join("")}</div>`}`;
}
function farmHtml() {
  loadFarm();
  return `<div class="panel" id="farm"><h2>À farmer ensemble</h2>
    <div class="toolbar"><select id="farmColl">${GOAL_COLLS.map((k) =>
      `<option value="${k}" ${k === farm.coll ? "selected" : ""}>${esc(collLabel(k))}</option>`).join("")}</select></div>
    <div id="farmBody">${farmBodyHtml()}</div></div>`;
}
function bindFarmItems() {
  document.querySelectorAll("#farmBody [data-mini]").forEach((el) => el.addEventListener("click", async () => {
    const [coll, id] = el.dataset.mini.split(":");
    const it = (await getCatalog(coll)).find((i) => String(i.id) === id);
    const owned = await getOwned(state.charId, coll).catch(() => new Set());
    if (it) showItem({ ...it, _owned: owned.has(it.id) }, coll);
  }));
}
function bindFarm() {
  document.getElementById("farmColl")?.addEventListener("change", (e) => { farm.coll = e.target.value; renderTab(); });
  bindFarmItems();
}

/* ---------- Planning du groupe : chacun coche ses dispos et partage un code ---------- */
const PLAN_DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const PLAN_HOURS = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0];
const PLAN_N = PLAN_DAYS.length * PLAN_HOURS.length;
const getPlanMe = () => (localStorage.getItem("plan:me") || "").padEnd(PLAN_N, "0").slice(0, PLAN_N);
const getPlanCodes = () => JSON.parse(localStorage.getItem("plan:codes") || "[]"); // [{ n, s }]
const planEncode = (name, bits) => "FF14PLAN:" + btoa(JSON.stringify({ n: name, s: BigInt("0b1" + bits).toString(36) }));
function planDecode(code) {
  const m = String(code).trim().match(/FF14PLAN:([A-Za-z0-9+/=]+)/);
  if (!m) return null;
  try {
    const o = JSON.parse(atob(m[1]));
    let n = 0n;
    for (const ch of String(o.s)) n = n * 36n + BigInt(parseInt(ch, 36));
    const bits = n.toString(2).slice(1);
    return bits.length === PLAN_N && typeof o.n === "string" ? { n: o.n.slice(0, 40), s: bits } : null;
  } catch { return null; }
}
function planHtml() {
  const me = getPlanMe(), codes = getPlanCodes();
  const all = [me, ...codes.map((c) => c.s)];
  const total = all.length;
  const count = (k) => all.reduce((s, b) => s + (b[k] === "1"), 0);
  const cells = PLAN_HOURS.map((h, hi) => `<tr><th>${h}h</th>${PLAN_DAYS.map((d, di) => {
    const k = di * PLAN_HOURS.length + hi, c = count(k);
    return `<td><button class="plan-cell ${me[k] === "1" ? "mine" : ""}" data-plan="${k}" style="--a:${total ? c / total : 0}"
      title="${d} ${h}h : ${c}/${total} dispo">${c || ""}</button></td>`;
  }).join("")}</tr>`).join("");
  // Meilleurs créneaux : heures où le plus de monde est dispo, regroupées en plages
  let best = 0;
  for (let k = 0; k < PLAN_N; k++) best = Math.max(best, count(k));
  const ranges = [];
  if (best >= Math.min(2, total) && best) PLAN_DAYS.forEach((d, di) => {
    let start = null;
    PLAN_HOURS.forEach((h, hi) => {
      const on = count(di * PLAN_HOURS.length + hi) === best;
      if (on && start === null) start = h;
      const last = hi === PLAN_HOURS.length - 1;
      if (start !== null && (!on || last)) { ranges.push(`${d} ${start}h–${(on && last ? h + 1 : h) % 24}h`); start = null; }
    });
  });
  return `<div class="panel" id="plan"><h2>Planning du groupe</h2>
    <p class="muted small">Clique sur les heures où tu peux jouer. Copie ton code et envoie-le au groupe (Discord…), colle le leur ici :
      la case est d'autant plus bleue que beaucoup de monde est dispo.</p>
    <div class="plan-wrap"><table class="plan"><thead><tr><th></th>${PLAN_DAYS.map((d) => `<th>${d}</th>`).join("")}</tr></thead>
      <tbody>${cells}</tbody></table></div>
    ${ranges.length ? `<p><b>Meilleurs créneaux (${best}/${total}) :</b> ${ranges.join(" · ")}</p>` : ""}
    <div class="plan-people">
      <span class="tag">Toi</span>
      ${codes.map((c, k) => `<span class="tag">${esc(c.n)} <button class="remove" data-plan-del="${k}" title="Retirer">×</button></span>`).join("")}
    </div>
    <div class="inline-form">
      <button class="ghost" id="planCopy">📋 Copier mon code</button>
      <input id="planPaste" placeholder="Coller le code d'un ami (FF14PLAN:…)" autocomplete="off">
      <button class="ghost" id="planAdd">Ajouter</button>
    </div>
    <p class="small" id="planMsg"></p></div>`;
}
function bindPlan() {
  const $p = document.getElementById("plan");
  if (!$p) return;
  $p.querySelectorAll("[data-plan]").forEach((b) => b.addEventListener("click", () => {
    const bits = getPlanMe().split(""), k = +b.dataset.plan;
    bits[k] = bits[k] === "1" ? "0" : "1";
    localStorage.setItem("plan:me", bits.join(""));
    renderTab(); document.getElementById("plan")?.scrollIntoView({ block: "nearest" });
  }));
  $p.querySelectorAll("[data-plan-del]").forEach((b) => b.addEventListener("click", () => {
    const codes = getPlanCodes(); codes.splice(+b.dataset.planDel, 1);
    localStorage.setItem("plan:codes", JSON.stringify(codes)); renderTab();
  }));
  const msg = (t) => { $p.querySelector("#planMsg").textContent = t; };
  $p.querySelector("#planCopy").addEventListener("click", async () => {
    const code = planEncode(state.char.name, getPlanMe());
    try { await navigator.clipboard.writeText(code); msg("Code copié ✓ — colle-le dans Discord."); }
    catch { msg(code); }
  });
  $p.querySelector("#planAdd").addEventListener("click", () => {
    const c = planDecode($p.querySelector("#planPaste").value);
    if (!c) return msg("Ce code n'est pas valide.");
    const codes = getPlanCodes().filter((x) => x.n !== c.n); // le même ami remplace son ancien code
    localStorage.setItem("plan:codes", JSON.stringify([...codes, c].slice(0, 23)));
    renderTab();
  });
}

/* ---------- ACT (Advanced Combat Tracker) via OverlayPlugin : DPS en direct ---------- */
const act = {
  url: localStorage.getItem("actUrl") || "ws://127.0.0.1:10501/ws",
  ws: null, status: "off", // off | connecting | on | error
  me: null, combat: null, inCombat: false, lastSaved: "",
  listeners: new Set(), retry: 0,
};
const actHist = () => JSON.parse(localStorage.getItem("actHist") || "[]");
function actConnect() {
  if (act.ws) return;
  act.status = "connecting"; actRefresh();
  let ws;
  try { ws = new WebSocket(act.url); } catch { act.status = "error"; actRefresh(); return; }
  act.ws = ws;
  ws.onopen = () => {
    act.status = "on";
    ws.send(JSON.stringify({ call: "subscribe", events: ["CombatData", "InCombat", "ChangePrimaryPlayer"] }));
    ws.send(JSON.stringify({ call: "getCombatants", rseq: 1 })); // pas grave si ignoré
    actRefresh();
  };
  ws.onmessage = (e) => { try { actHandle(JSON.parse(e.data)); } catch {} };
  ws.onclose = () => {
    const was = act.status;
    act.ws = null; act.status = was === "on" || was === "connecting" ? "error" : "off";
    actRefresh();
    // reconnexion automatique si l'utilisateur l'a demandée (ACT relancé, etc.)
    if (localStorage.getItem("actAuto") === "1") { clearTimeout(act.retry); act.retry = setTimeout(actConnect, 10000); }
  };
}
function actDisconnect() {
  localStorage.setItem("actAuto", "0");
  clearTimeout(act.retry);
  const ws = act.ws; act.ws = null; act.status = "off";
  ws?.close(); actRefresh();
}
const toNum = (v) => parseFloat(String(v ?? "").replace(",", ".")) || 0;
function actHandle(msg) {
  if (msg.type === "ChangePrimaryPlayer") act.me = msg.charName;
  if (msg.type === "InCombat") {
    const now = !!(msg.inGameCombat ?? msg.inACTCombat);
    if (now !== act.inCombat) { act.inCombat = now; act.listeners.forEach((fn) => fn(now)); }
  }
  if (msg.type === "CombatData") {
    const enc = msg.Encounter || {};
    const list = Object.values(msg.Combatant || {}).map((c) => ({
      name: c.name, job: c.Job || "", dps: toNum(c.encdps), deaths: toNum(c.deaths), share: c["damage%"] || "",
      crit: c["crithit%"] || "", dh: c.DirectHitPct || "",
    })).filter((c) => c.name).sort((a, b) => b.dps - a.dps);
    act.combat = { title: enc.title || "Combat", zone: enc.CurrentZoneName || "", dur: toNum(enc.DURATION), durTxt: enc.duration || "",
      dps: toNum(enc.ENCDPS), list, active: String(msg.isActive) === "true" };
    // Fin de combat : on garde un résumé (sur cet appareil)
    const key = act.combat.title + "|" + act.combat.durTxt;
    if (!act.combat.active && act.combat.dur >= 15 && key !== act.lastSaved) {
      act.lastSaved = key;
      const mine = list.find(actIsMe);
      const h = actHist();
      h.unshift({ t: Date.now(), title: act.combat.title, zone: act.combat.zone, dur: act.combat.dur, party: act.combat.dps,
        dps: mine?.dps || 0, job: mine?.job || "", deaths: list.reduce((s, c) => s + c.deaths, 0), n: list.length });
      localStorage.setItem("actHist", JSON.stringify(h.slice(0, 150)));
    }
  }
  actRefresh();
}
const actIsMe = (c) => c.name === "YOU" || c.name === act.me || c.name === state.char?.name;
// Abonnement au début / fin de combat (pour le mode live)
const actOnCombat = (fn) => { act.listeners.add(fn); return () => act.listeners.delete(fn); };
let actRaf = 0;
function actRefresh() {
  if (actRaf) return;
  actRaf = requestAnimationFrame(() => {
    actRaf = 0;
    if (state.tab === "live" && state.screen === "char") { const $b = document.getElementById("actBody"); if ($b) $b.innerHTML = actBodyHtml(); }
    document.querySelectorAll(".act-dot").forEach((d) => { d.dataset.s = act.status; });
    document.querySelectorAll(".act-status").forEach((d) => { d.textContent = ACT_STATUS[act.status]; });
    const $auto = document.getElementById("liveAuto"); if ($auto) $auto.hidden = act.status !== "on";
  });
}
const ACT_STATUS = { off: "Déconnecté", connecting: "Connexion…", on: "Connecté à ACT", error: "ACT introuvable" };
function actBodyHtml() {
  const c = act.combat;
  const hist = actHist();
  const live = act.status !== "on" ? (act.status === "error" ? `<div class="act-help">
      <p><b>Impossible de joindre ACT.</b> Vérifie que :</p>
      <ol><li>ACT est lancé avec le plugin <b>OverlayPlugin</b> (inclus dans le pack FFXIV d'ACT) ;</li>
        <li>dans ACT : <i>Plugins → OverlayPlugin WSServer → Stream/Local Overlay</i>, le serveur est <b>démarré</b> (port 10501 par défaut) ;</li>
        <li>l'adresse ci-dessus correspond (ws://127.0.0.1:10501/ws).</li></ol>
      <p class="muted small">L'appli doit être ouverte sur le PC où tourne ACT (adresse http://localhost:8080).</p></div>` : `<p class="muted">Lance ACT puis clique sur « Se connecter ».</p>`)
    : !c ? `<p class="muted">Connecté. En attente d'un combat…</p>`
    : `<div class="act-head"><b>${esc(c.title)}</b> <span class="muted">${esc(c.zone)} · ${esc(c.durTxt)}</span>
        ${c.active ? `<span class="tag live-tag">● en combat</span>` : `<span class="tag">terminé</span>`}</div>
      <div class="kpis"><div class="kpi"><b>${num(Math.round(c.dps))}</b><span>DPS du groupe</span></div>
        ${(() => { const m = c.list.find(actIsMe); return m ? `<div class="kpi"><b>${num(Math.round(m.dps))}</b><span>ton DPS (${esc(m.job.toUpperCase())})</span></div>` : ""; })()}</div>
      <div class="act-bars">${c.list.map((p) => `<div class="act-row ${actIsMe(p) ? "me" : ""}">
        <span class="act-name">${esc(p.name === "YOU" ? state.char?.name || "Toi" : p.name)} <span class="muted small">${esc(p.job.toUpperCase())}</span></span>
        <span class="act-bar"><span style="width:${c.list[0].dps ? (p.dps / c.list[0].dps) * 100 : 0}%"></span></span>
        <b class="act-dps">${num(Math.round(p.dps))}</b>
        <span class="muted small act-extra">${esc(p.share)}${p.deaths ? ` · 💀${p.deaths}` : ""}</span></div>`).join("")}</div>`;
  return `${live}
    <h3>Historique des combats <span class="muted small">(${hist.length}, gardés sur cet appareil)</span></h3>
    ${!hist.length ? `<p class="muted small">Chaque combat de plus de 15 s est résumé ici à la fin, même sans upload sur FF Logs.</p>` : `
    <div class="compare-wrap"><table class="compare act-hist"><thead><tr><th>Quand</th><th>Combat</th><th>Durée</th><th>Ton DPS</th><th>Groupe</th><th>Morts</th></tr></thead>
      <tbody>${hist.slice(0, 50).map((h) => `<tr><td class="muted small">${new Date(h.t).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
        <td>${esc(h.title)}<div class="muted small">${esc(h.zone)}</div></td><td>${mmss(h.dur * 1000)}</td>
        <td><b>${h.dps ? num(Math.round(h.dps)) : "–"}</b> <span class="muted small">${esc(h.job.toUpperCase())}</span></td>
        <td>${num(Math.round(h.party))}</td><td>${h.deaths || ""}</td></tr>`).join("")}</tbody></table></div>
    <button class="ghost small-btn" id="actClear">Effacer l'historique</button>`}`;
}
function actHtml() {
  return `<div class="panel act-panel">
    <h2><span class="act-dot" data-s="${act.status}"></span> DPS en direct (ACT) <span class="muted small act-status">${ACT_STATUS[act.status]}</span></h2>
    <div class="inline-form">
      <input id="actUrl" value="${esc(act.url)}" aria-label="Adresse OverlayPlugin">
      ${act.ws ? `<button class="ghost" id="actOff">Se déconnecter</button>` : `<button class="primary" id="actOn">Se connecter</button>`}
    </div>
    <p class="muted small">Une fois connecté, l'appli se reconnecte toute seule à chaque ouverture. En mode live d'une strat,
      le chrono démarre au pull et se remet à zéro à la fin du combat.</p>
    <div id="actBody">${actBodyHtml()}</div></div>`;
}
function bindAct($root) {
  $root.querySelector("#actOn")?.addEventListener("click", () => {
    act.url = $root.querySelector("#actUrl").value.trim() || act.url;
    localStorage.setItem("actUrl", act.url); localStorage.setItem("actAuto", "1");
    actConnect(); renderTab();
  });
  $root.querySelector("#actOff")?.addEventListener("click", () => { actDisconnect(); renderTab(); });
  $root.querySelector(".act-panel")?.addEventListener("click", (e) => {
    if (e.target.id === "actClear" && confirm("Effacer tout l'historique des combats ACT ?")) { localStorage.removeItem("actHist"); actRefresh(); }
  });
}
if (localStorage.getItem("actAuto") === "1") actConnect();

/* Analyse des wipes et de la rotation (FF Logs) */
const ABILITY_ICON = (icon) => icon ? `https://assets.rpglogs.com/img/ff/abilities/${icon}` : "";
function deathsHtml(d) {
  if (!d || d.loading) return `<p class="loading">Lecture des morts sur tes derniers wipes…</p>`;
  if (d.error) return `<p class="error">${esc(d.error)}</p>`;
  const x = d.data;
  if (!x.wipes) return `<p class="muted">Aucun wipe dans tes rapports publics récents 🎉</p>`;
  const bars = (rows, total, best) => `<div class="bars">${rows.map((a, k) => `
    <div class="bar-row ${k === 0 && best ? "me" : ""}"><span class="bar-label">${esc(a.name)}${a.t ? ` <span class="muted small">vers ${mmss(a.t)}</span>` : ""}</span>
      <span class="bar-track"><span style="width:${(a.count / rows[0].count) * 100}%; background:${k === 0 && best ? C_BEST : C_SERIES}"></span></span>
      <span class="bar-val">${a.count}${total ? ` <span class="muted small">(${Math.round((a.count / total) * 100)} %)</span>` : ""}</span></div>`).join("")}</div>`;
  const firsts = x.players.filter((p) => p.first);
  return `<p class="small muted">Sur tes ${x.wipes} derniers wipes (${x.deaths} morts au total, enrage compris).</p>
    <h3>Ce qui cause la première mort de l'essai</h3>${bars(x.firstBy, x.wipes, true)}
    <h3>Qui meurt en premier</h3>
    <div class="compare-wrap"><table class="compare"><thead><tr><th>Joueur</th><th>1re mort</th><th>Morts</th></tr></thead><tbody>
      ${firsts.slice(0, 10).map((p) => `<tr><td>${esc(p.name)} <span class="muted small">${esc(p.job || "")}</span></td><td><b>${p.first}</b></td><td>${p.deaths}</td></tr>`).join("")}
    </tbody></table></div>
    <details><summary class="small">Toutes les causes de mort</summary>${bars(x.abilities, x.deaths, false)}</details>`;
}
function openerHtml(o) {
  if (!o) return `<p class="muted">Il faut au moins un kill classé pour comparer ta rotation.</p>`;
  if (o.loading) return `<p class="loading">Comparaison de ta rotation avec le n°1…</p>`;
  if (o.error) return `<p class="error">${esc(o.error)}</p>`;
  const { me, top, spec } = o.data;
  const strip = (p) => `<div class="opener">${p.opener.map((c) => `<span class="op" title="${esc(c.name)} · ${(c.t / 1000).toFixed(1)} s">
    ${c.icon ? `<img src="${esc(ABILITY_ICON(c.icon))}" alt="" loading="lazy">` : ""}<small>${(c.t / 1000).toFixed(0)}s</small></span>`).join("")}</div>`;
  // Utilisations par minute (les deux combats n'ont pas la même durée)
  const perMin = (p, id) => (p.counts[id]?.n || 0) / (p.duration / 60000);
  const ids = Object.keys(top.counts).sort((a, b) => top.counts[b].n - top.counts[a].n).slice(0, 14);
  return `<p class="small">Ton meilleur kill en <b>${esc(specName(spec))}</b> (${num(Math.round(me.amount))} rDPS) face à
      <b>${esc(top.name)}</b>${top.server ? ` (${esc(top.server)})` : ""} (${num(Math.round(top.amount))}).
      <a href="${esc(me.url)}" target="_blank" rel="noopener">ton log ↗</a> · <a href="${esc(top.url)}" target="_blank" rel="noopener">son log ↗</a></p>
    <h3>Ouverture (30 premières secondes)</h3>
    <div class="op-label">Toi</div>${strip(me)}
    <div class="op-label">N°1</div>${strip(top)}
    <h3>Utilisations par minute</h3>
    <div class="compare-wrap"><table class="compare op-table"><thead><tr><th>Action</th><th>Toi</th><th>N°1</th></tr></thead><tbody>
      ${ids.map((id) => { const a = perMin(me, id), b = perMin(top, id), low = a < b * 0.85;
        return `<tr><td>${top.counts[id].icon ? `<img src="${esc(ABILITY_ICON(top.counts[id].icon))}" alt="">` : ""} ${esc(top.counts[id].name)}</td>
          <td class="${low ? "op-low" : ""}">${a.toFixed(2)}${low ? " ↓" : ""}</td><td>${b.toFixed(2)}</td></tr>`; }).join("")}
    </tbody></table></div>
    <p class="muted small">↓ = tu l'utilises au moins 15 % moins souvent que le n°1. Les actions avant le pull ne sont pas comptées.</p>`;
}


/* ---------- Carnet de farm : combien de runs pour un objet ---------- */
// Sources où on refait le contenu pour avoir une chance d'obtenir l'objet
const FARM_TYPES = new Set(["Donjon", "Raid", "Défi", "Raid chaotique", "Chasse aux trésors", "Donjon sans fond", "Donjon à embranchements",
  "ALEA", "Eurêka", "Bozja", "Expéditions", "Chasse", "Aventures imaginaires", "Exploration cosmique", "L'île de Lunule", "Récolte", "Gold Saucer"]);
const runsKey = () => `runs:${state.charId}`;
const getRuns = () => JSON.parse(localStorage.getItem(runsKey()) || "{}"); // { "coll:id": { n, p, name } }
const setRuns = (r) => localStorage.setItem(runsKey(), JSON.stringify(r));
// Chance d'avoir obtenu l'objet au moins une fois après n essais à p % par essai
const chanceAfter = (n, p) => 1 - Math.pow(1 - p / 100, n);
function farmBoxHtml(i, coll) {
  const r = getRuns()[`${coll}:${i.id}`];
  const n = r?.n || 0, p = r?.p ?? 1;
  return `<div class="farm-box" id="farmBox">
    <h2>Carnet de farm</h2>
    <div class="farm-ctrl">
      <button class="ghost" data-run="-1" ${n ? "" : "disabled"}>−1</button>
      <div class="farm-n"><b>${n}</b><span class="muted small">run${n > 1 ? "s" : ""}</span></div>
      <button class="primary" data-run="1">+1 run</button>
      <label class="small muted">Chance par run <input type="number" id="runP" min="0.1" max="100" step="0.1" value="${p}"> %</label>
    </div>
    ${n ? `<p class="small">Avec ${p} % par run, après ${n} runs, ${Math.round(chanceAfter(n, p) * 100)} % des joueurs l'auraient déjà eu.
      ${chanceAfter(n, p) > 0.5 ? "Tu n'as pas de chance… courage !" : ""}</p>` : `<p class="muted small">Compte tes runs : l'appli te dit où tu en es par rapport à la chance.</p>`}
    <p class="muted small">La chance par run n'est pas connue officiellement : mets ta propre estimation (par défaut 1 %).</p>
  </div>`;
}
function bindFarmBox(i, coll) {
  const box = document.getElementById("farmBox");
  if (!box) return;
  const key = `${coll}:${i.id}`;
  const save = (fn) => {
    const all = getRuns();
    const r = all[key] || { n: 0, p: 1, name: i.name };
    fn(r);
    if (r.n <= 0 && r.p === 1) delete all[key]; else all[key] = { ...r, name: i.name, n: Math.max(0, r.n) };
    setRuns(all);
    box.outerHTML = farmBoxHtml(i, coll);
    bindFarmBox(i, coll);
  };
  box.querySelectorAll("[data-run]").forEach((b) => b.addEventListener("click", () => save((r) => { r.n += Number(b.dataset.run); })));
  box.querySelector("#runP").addEventListener("change", (e) => save((r) => { r.p = Math.min(100, Math.max(0.1, Number(e.target.value) || 1)); }));
}
const farmsState = { items: null, for: null };
async function loadFarmsLog() {
  farmsState.for = state.charId; farmsState.items = { loading: true };
  const runs = getRuns(), items = [];
  for (const [key, r] of Object.entries(runs)) {
    const [coll, id] = key.split(":");
    const cat = await getCatalog(coll).catch(() => []);
    const owned = await getOwned(state.charId, coll).catch(() => new Set());
    const it = cat.find((x) => String(x.id) === id);
    items.push({ ...(it || { id: +id, name: r.name }), _coll: coll, _owned: owned.has(+id), _runs: r });
  }
  farmsState.items = { items };
  if (state.tab === "collections" && state.coll === "farms") renderTab();
}
function farmsLogHtml() {
  if (farmsState.for !== state.charId || !farmsState.items) loadFarmsLog();
  const f = farmsState.items;
  if (!f || f.loading) return `<p class="loading">Chargement…</p>`;
  if (!f.items.length) return `<div class="notice">Aucun farm en cours. Ouvre une monture, une mascotte… et clique sur « +1 run » dans son carnet de farm.</div>`;
  return `<div class="mini-list">${f.items.sort((a, b) => a._owned - b._owned || b._runs.n - a._runs.n).map((i) => `
    <div class="farm-log-row">${miniItem(i)}
      <div class="farm-log-n"><b>${i._runs.n}</b> runs<div class="muted small">${Math.round(chanceAfter(i._runs.n, i._runs.p ?? 1) * 100)} % de chance à ${i._runs.p ?? 1} %</div></div>
      <button class="ghost small-btn" data-run-plus="${esc(i._coll)}:${i.id}">+1</button></div>`).join("")}</div>`;
}
function bindFarmsLog($tab) {
  $tab.querySelectorAll("[data-run-plus]").forEach((b) => b.addEventListener("click", (e) => {
    e.stopPropagation();
    const all = getRuns(); all[b.dataset.runPlus].n++; setRuns(all);
    farmsState.items = null; renderTab();
  }));
  bindMiniItems($tab);
}
// Ouvre la fiche d'un objet depuis une mini-carte (data-mini="coll:id")
function bindMiniItems($root) {
  $root.querySelectorAll("[data-mini]").forEach((el) => el.addEventListener("click", async () => {
    const [coll, id] = el.dataset.mini.split(":");
    const it = (await getCatalog(coll)).find((i) => String(i.id) === id);
    const owned = await getOwned(state.charId, coll).catch(() => new Set());
    if (it) showItem({ ...it, _owned: owned.has(it.id) }, coll);
  }));
}

/* ---------- Événements saisonniers : ce qu'il te manque, par événement ---------- */
// Mois habituel (approximatif) des événements récurrents
const EVENT_MONTHS = [
  [/heavensturn|nouvel an/i, 0, "début janvier"], [/valention/i, 1, "février"], [/demoiselles/i, 2, "mars"],
  [/pr(œ|oe)ufs/i, 3, "avril"], [/commémoration/i, 7, "fin août"], [/veillée des saints/i, 9, "octobre"],
  [/fête des étoiles/i, 11, "décembre"],
];
const EVENT_COLLS = ["mounts", "minions", "emotes", "hairstyles", "orchestrions", "fashions", "facewear", "bardings"];
const eventsState = { for: null, data: null };
async function loadEvents() {
  eventsState.for = state.charId; eventsState.data = { loading: true };
  const groups = new Map();
  for (const coll of EVENT_COLLS) {
    const list = await loadPublicList(coll);
    if (!list) continue;
    for (const i of list) for (const s of i.sources || []) {
      if (s.type !== "Événement saisonnier") continue;
      const m = s.text.match(/^(.*?)\s*\((\d{4})\)\s*$/);
      const name = (m ? m[1] : s.text).replace(/^(La |Le |Les |L')/, "").replace(/^./, (c) => c.toUpperCase());
      const g = groups.get(name.toLowerCase()) || { name, years: new Set(), items: [] };
      if (m) g.years.add(+m[2]);
      if (!g.items.some((x) => x.id === i.id && x._coll === i._coll)) g.items.push(i);
      groups.set(name.toLowerCase(), g);
    }
  }
  eventsState.data = { groups: [...groups.values()] };
  if (state.tab === "collections" && state.coll === "events") renderTab();
}
function eventsHtml() {
  if (eventsState.for !== state.charId || !eventsState.data) loadEvents();
  const d = eventsState.data;
  if (!d || d.loading) return `<p class="loading">Lecture des objets d'événements…</p>`;
  const month = new Date().getMonth();
  const info = (g) => EVENT_MONTHS.find(([re]) => re.test(g.name));
  const groups = d.groups.map((g) => {
    const e = info(g);
    const missing = g.items.filter((i) => !i._owned).length;
    // "bientôt" = ce mois-ci ou le mois prochain
    const soon = e && ((e[1] - month + 12) % 12) <= 1;
    return { ...g, e, missing, soon, last: Math.max(0, ...g.years) };
  }).sort((a, b) => b.soon - a.soon || (a.e ? (a.e[1] - month + 12) % 12 : 99) - (b.e ? (b.e[1] - month + 12) % 12 : 99) || b.missing - a.missing);
  return `<p class="muted small">Les objets des événements passés reviennent souvent au « Mog voyageur » (échange contre des jetons de l'Almanach)
      ou à la boutique. Les mois sont ceux où l'événement a lieu d'habitude.</p>
    ${groups.map((g) => `<details class="panel relic-line" ${g.soon ? "open" : ""}>
      <summary><span class="relic-title"><b>${esc(g.name)}</b>
        <span class="muted small">${g.e ? "Habituellement " + g.e[2] : "Date variable"}${g.last ? ` · dernière édition ${g.last}` : ""}</span>
        ${g.soon ? `<span class="tag ok">bientôt / en ce moment</span>` : ""}</span>
        <span class="relic-progress"><b>${g.items.length - g.missing} / ${g.items.length}</b>
          <span class="bar"><span style="width:${pct(g.items.length - g.missing, g.items.length)}%"></span></span></span></summary>
      <div class="mini-list news-list">${g.items.sort((a, b) => a._owned - b._owned).map(miniItem).join("")}</div>
    </details>`).join("")}`;
}

/* ---------- Pêche océanique : horaires des bateaux (calculés, comme sur ffxiv.oceanfishing.boats) ---------- */
// Un départ toutes les 2 h (heures paires UTC), embarquement pendant 15 min.
// La route suit un cycle fixe de 144 départs ; « shift » aligne le cycle sur l'heure UTC.
const OCEAN_SITE = "https://ffxiv.oceanfishing.boats/";
const OCEAN_TIME = { D: ["☀️", "jour"], S: ["🌅", "crépuscule"], N: ["🌙", "nuit"] };
const OCEAN_PLACES = {
  gal: "Baie de Galadion", south: "Détroit sud de Merlthor", north: "Détroit nord de Merlthor", rho: "Mer de Rhotano",
  ciel: "Îles de Cieldalaes", blood: "Mer Pourpre", sound: "Golfe de Rothlyt",
  isle: "Île sans nom", siren: "Mer du Chant des sirènes", kug: "Baie de Kugane", thav: "Thavnair",
  river: "Muni", ruby: "Mer de Rubis",
};
// Objectifs : familles de poissons (hauts faits) et 💙 poissons bleus (spectraux rares)
const OCEAN_ROUTES = {
  indigo: {
    name: "Indigo", from: "Limsa Lominsa", shift: 84,
    pattern: [7,10,1,4,8,11,2,5,12,3,6,7,10,1,4,8,11,2,5,9,3,6,7,10,1,4,8,11,2,5,9,12,6,7,10,1,4,8,11,2,5,9,12,3,7,10,1,4,8,11,2,5,9,12,3,6,10,1,4,8,11,2,5,9,12,3,6,7,1,4,8,11,2,5,9,12,3,6,7,10,4,8,11,2,5,9,12,3,6,7,10,1,8,11,2,5,9,12,3,6,7,10,1,4,11,2,5,9,12,3,6,7,10,1,4,8,2,5,9,12,3,6,7,10,1,4,8,11,5,9,12,3,6,7,10,1,4,8,11,2,9,12,3,6],
    routes: [
      { stops: [["south", "N"], ["gal", "D"], ["north", "S"]], goals: ["Dragons de mer", "💙 Raie corallienne"] },
      { stops: [["south", "D"], ["gal", "S"], ["north", "N"]], goals: ["Pieuvres"] },
      { stops: [["south", "S"], ["gal", "N"], ["north", "D"]], goals: ["💙 Sothis", "💙 Elasmosaurus"] },
      { stops: [["gal", "N"], ["south", "D"], ["rho", "S"]], goals: ["💙 Sothis", "💙 Pierrécailles"] },
      { stops: [["gal", "D"], ["south", "S"], ["rho", "N"]], goals: ["Méduses"] },
      { stops: [["gal", "S"], ["south", "N"], ["rho", "D"]], goals: ["Requins", "💙 Raie corallienne"] },
      { stops: [["ciel", "N"], ["north", "D"], ["blood", "S"]], goals: ["💙 Hafgufa", "💙 Elasmosaurus"] },
      { stops: [["ciel", "D"], ["north", "S"], ["blood", "N"]], goals: ["Raies"] },
      { stops: [["ciel", "S"], ["north", "N"], ["blood", "D"]], goals: ["Crabes", "💙 Crapaud de mer"] },
      { stops: [["ciel", "N"], ["rho", "D"], ["sound", "S"]], goals: ["💙 Hafgufa", "💙 Placodus"] },
      { stops: [["ciel", "D"], ["rho", "S"], ["sound", "N"]], goals: ["Fugus", "💙 Pierrécailles"] },
      { stops: [["ciel", "S"], ["rho", "N"], ["sound", "D"]], goals: ["Fugus", "Raies"] },
    ],
  },
  ruby: {
    name: "Rubis", from: "Kugane", shift: 88,
    pattern: [1,2,1,3,4,5,4,6,7,8,7,9,2,1,3,4,5,4,6,7,8,7,9,1,1,3,4,5,4,6,7,8,7,9,1,2,3,4,5,4,6,7,8,7,9,1,2,1,4,5,4,6,7,8,7,9,1,2,1,3,5,4,6,7,8,7,9,1,2,1,3,4,4,6,7,8,7,9,1,2,1,3,4,5,6,7,8,7,9,1,2,1,3,4,5,4,7,8,7,9,1,2,1,3,4,5,4,6,8,7,9,1,2,1,3,4,5,4,6,7,7,9,1,2,1,3,4,5,4,6,7,8,9,1,2,1,3,4,5,4,6,7,8,7],
    routes: [
      { stops: [["isle", "S"], ["siren", "N"], ["thav", "D"]], goals: ["Créatures antiques", "💙 Akupara"] },
      { stops: [["siren", "S"], ["kug", "N"], ["river", "D"]], goals: ["💙 Ruriryû", "Joyau"] },
      { stops: [["siren", "S"], ["kug", "N"], ["ruby", "D"]], goals: ["Céphalopodes", "💙 Ruriryû"] },
      { stops: [["isle", "N"], ["siren", "D"], ["thav", "S"]], goals: ["Crevettes-mantes", "💙 Taniwha"] },
      { stops: [["siren", "N"], ["kug", "D"], ["river", "S"]], goals: ["Mollusques", "Crevettes"] },
      { stops: [["siren", "N"], ["kug", "D"], ["ruby", "S"]], goals: ["Crevettes", "💙 Pince-des-enfers"] },
      { stops: [["isle", "D"], ["siren", "S"], ["thav", "N"]], goals: ["Crevettes-mantes", "💙 Manasvin"] },
      { stops: [["siren", "D"], ["kug", "S"], ["river", "N"]], goals: ["Mollusques", "💙 Taniwha"] },
      { stops: [["siren", "D"], ["kug", "S"], ["ruby", "N"]], goals: ["Céphalopodes", "💙 Taniwha"] },
    ],
  },
};
const OCEAN_SLOT = 2 * 3600e3, OCEAN_BOARD = 15 * 60e3;
const oceanState = { route: localStorage.getItem("oceanRoute") || "indigo", goal: localStorage.getItem("oceanGoal") || "", fish: {}, open: new Set() };
// Lieu de l'appli → nom du lieu dans les données de poissons ; objectif → famille de poissons
const OCEAN_STOP_DATA = { gal: "Galadion", south: "Southern", north: "Northern", rho: "Rhotano", ciel: "Cieldalaes", blood: "Bloodbrine",
  sound: "Rothlyt", isle: "Unnamed", siren: "Sirensong", kug: "Kugane", thav: "Thavnair", river: "One River", ruby: "Ruby Sea" };
const OCEAN_SPECIES = { "Pieuvres": "Octopus", "Méduses": "Jellyfish", "Requins": "Shark", "Raies": "Manta", "Crabes": "Crab", "Fugus": "Fugu",
  "Dragons de mer": "Seadragon", "Céphalopodes": "Squid", "Crevettes": "Shrimp", "Mollusques": "Shellfish",
  "Créatures antiques": "Prehistoric", "Crevettes-mantes": "Mantis" };
const OCEAN_BITE = { "!": "touche légère", "!!": "touche moyenne", "!!!": "touche forte" };
async function loadOceanFish(key) {
  if (oceanState.fish[key]) return;
  oceanState.fish[key] = { loading: true };
  try { oceanState.fish[key] = await getJson(`/api/ocean/${key}`); }
  catch (e) { oceanState.fish[key] = { error: e.message }; }
  if (state.tab === "activities") renderTab();
}
let oceanTimer = null;

function oceanVoyage(key, k) {
  const r = OCEAN_ROUTES[key];
  const n = r.pattern[(k + r.shift) % r.pattern.length];
  return { k, n, at: new Date(k * OCEAN_SLOT), route: r.routes[n - 1] };
}
// Départs à venir (celui en cours d'embarquement compris)
function oceanUpcoming(key, count, goal) {
  const now = Date.now();
  let k = Math.floor(now / OCEAN_SLOT);
  if (now - k * OCEAN_SLOT > OCEAN_BOARD) k++;
  const out = [];
  for (let i = 0; out.length < count && i < 144; i++) {
    const v = oceanVoyage(key, k + i);
    if (!goal || v.route.goals.includes(goal)) out.push(v);
  }
  return out;
}
function oceanIn(at) {
  const ms = at - Date.now();
  if (ms <= 0) return `<span class="tag ok">embarquement en cours · ${Math.ceil((ms + OCEAN_BOARD) / 60e3)} min</span>`;
  const m = Math.ceil(ms / 60e3), h = Math.floor(m / 60);
  return h ? `dans ${h} h ${String(m % 60).padStart(2, "0")}` : `dans ${m} min`;
}
const oceanStop = ([p, t]) => `<span class="ocean-stop" title="${OCEAN_TIME[t][1]}">${OCEAN_TIME[t][0]} ${esc(OCEAN_PLACES[p])}</span>`;
const oceanGoals = (g) => g.map((x) => `<span class="tag ${x.startsWith("💙") ? "blue" : ""}">${esc(x)}</span>`).join(" ");
const oceanWhen = (d) => d.toLocaleString("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Appâts d'un départ : pour chaque arrêt, les poissons utiles et leur appât
function oceanBaitsHtml(key, v) {
  const data = oceanState.fish[key];
  if (!data || data.loading) { loadOceanFish(key); return `<p class="loading small">Chargement des appâts…</p>`; }
  if (data.error) return `<p class="error small">${esc(data.error)}</p>`;
  const goals = v.route.goals;
  const species = goals.map((g) => OCEAN_SPECIES[g]).filter(Boolean);
  const blues = goals.filter((g) => g.startsWith("💙")).map((g) => g.slice(3).toLowerCase());
  const isGoal = (f) => species.includes(f.species) || (f.blue && blues.some((b) => f.name.toLowerCase().startsWith(b)));
  const line = (f) => `<li class="${isGoal(f) ? "goal" : ""}">
      <div><b>${f.blue ? "💙 " : ""}${esc(f.name)}</b>${f.speciesFr ? ` <span class="tag">${esc(f.speciesFr)}</span>` : ""}${f.intuition ? ` <span class="tag">intuition</span>` : ""}</div>
      <div class="ocean-bait-line"><span class="bait">🎣 ${esc(f.mooch ? `Mooch : ${f.mooch}` : f.bait)}</span>
        <span class="muted small" title="${esc(OCEAN_BITE[f.bite] || "")} · ${esc(f.hook)}">${esc(f.bite)}</span>
        ${f.mooch && f.bait && f.bait !== f.mooch ? `<span class="muted small">(${esc(f.bait)} si pas de mooch)</span>` : ""}</div>
      ${f.need ? `<div class="muted small">Il faut d'abord : ${esc(f.need)}</div>` : ""}</li>`;
  const sort = (a, b) => b.blue - a.blue || isGoal(b) - isGoal(a) || b.points - a.points;
  const cols = v.route.stops.map(([p, t], i) => {
    const here = data.fish.filter((f) => f.stop === OCEAN_STOP_DATA[p] && (!f.routes.length || f.routes.includes(v.n)));
    const spectral = here.filter((f) => f.spectral && f.times?.[t]).sort(sort);
    const normal = here.filter((f) => !f.spectral && (isGoal(f) || f.intuition)).sort(sort);
    // Appât le plus utile en zone normale : celui des poissons qui rapportent le plus
    const best = Object.entries(here.filter((f) => !f.spectral && !f.mooch && f.bait).reduce((m, f) => (m[f.bait] = (m[f.bait] || 0) + f.points, m), {}))
      .sort((a, b) => b[1] - a[1])[0]?.[0];
    return `<div class="ocean-col">
      <h4>${i + 1}. ${OCEAN_TIME[t][0]} ${esc(OCEAN_PLACES[p])}</h4>
      <div class="muted small">Zone normale${best ? ` · appât conseillé : <b>${esc(best)}</b>` : ""}</div>
      ${normal.length ? `<ul class="ocean-fish">${normal.map(line).join("")}</ul>` : ""}
      <div class="muted small ocean-spec">Courant spectral (${OCEAN_TIME[t][1]})</div>
      <ul class="ocean-fish">${spectral.map(line).join("") || `<li class="muted small">Aucun poisson listé.</li>`}</ul>
    </div>`;
  });
  return `<div class="ocean-baits">${cols.join("")}</div>
    <p class="muted small">Surligné = poisson d'un objectif du trajet. ! / !! / !!! = force de la touche. « Mooch » = relancer avec le poisson indiqué.
      Données : Ocean Fishing Tracker.</p>`;
}
function oceanHtml() {
  const key = OCEAN_ROUTES[oceanState.route] ? oceanState.route : "indigo";
  const r = OCEAN_ROUTES[key];
  const allGoals = [...new Set(r.routes.flatMap((x) => x.goals))].sort((a, b) => a.replace("💙 ", "").localeCompare(b.replace("💙 ", ""), "fr"));
  const goal = allGoals.includes(oceanState.goal) ? oceanState.goal : "";
  const list = oceanUpcoming(key, 12, goal);
  const next = list[0];
  const last = (v) => v.route.stops[2];
  return `<div class="picker-row ocean-bar">
      <div class="seg">${Object.entries(OCEAN_ROUTES).map(([k, x]) =>
        `<button class="${k === key ? "active" : ""}" data-ocean-route="${k}">${x.name} <span class="muted small">(${x.from})</span></button>`).join("")}</div>
      <label class="small muted">Objectif
        <select id="oceanGoal"><option value="">Tous les départs</option>
          ${allGoals.map((g) => `<option ${g === goal ? "selected" : ""}>${esc(g)}</option>`).join("")}</select></label>
      <a class="ocean-link" href="${OCEAN_SITE}" target="_blank" rel="noopener">Ocean Fishing Tracker ↗</a>
    </div>
    ${next ? `<div class="panel ocean-next">
      <div><div class="muted small">Prochain bateau${goal ? ` pour « ${esc(goal)} »` : ""}</div>
        <div class="ocean-big">${oceanWhen(next.at)} <span class="ocean-in" data-ocean-at="${+next.at}">${oceanIn(next.at)}</span></div>
        <div class="ocean-stops">${next.route.stops.map(oceanStop).join('<span class="muted">→</span>')}</div></div>
      <div class="ocean-goals">${oceanGoals(next.route.goals)}</div>
      <details class="ocean-details" data-ocean-k="${next.k}" ${oceanState.open.has("n" + next.k) ? "open" : ""}><summary>🎣 Appâts pour ce trajet</summary>
        ${oceanState.open.has("n" + next.k) ? oceanBaitsHtml(key, next) : ""}</details>
    </div>` : `<p class="muted">Aucun départ trouvé.</p>`}
    <div class="panel"><table class="ocean-table">
      <thead><tr><th>Départ</th><th>Arrêts</th><th>Objectifs</th></tr></thead>
      <tbody>${list.map((v) => `<tr>
        <td><b>${oceanWhen(v.at)}</b><div class="muted small ocean-in" data-ocean-at="${+v.at}">${oceanIn(v.at)}</div></td>
        <td><div class="ocean-stops">${v.route.stops.map(oceanStop).join('<span class="muted">→</span>')}</div>
          <div class="muted small">Arrivée : ${esc(OCEAN_PLACES[last(v)[0]])} de ${OCEAN_TIME[last(v)[1]][1]}</div></td>
        <td>${oceanGoals(v.route.goals)}
          <button class="ghost small ocean-btn" data-ocean-row="${v.k}">🎣 Appâts</button></td></tr>
        ${oceanState.open.has("r" + v.k) ? `<tr class="ocean-row-baits"><td colspan="3">${oceanBaitsHtml(key, v)}</td></tr>` : ""}`).join("")}</tbody></table></div>
    <p class="muted small">Départ de ${esc(r.from)} toutes les 2 heures, embarquement pendant 15 minutes. Heures affichées à l'heure de ton ordinateur.
      💙 = poisson bleu (rare, dans les courants spectraux). Horaires et appâts : Ocean Fishing Tracker
      (leur site a aussi les météos, les points et une check-list).</p>`;
}
/* ---------- Eureka : météo, nuit, NM et minuteurs (données des zones et des NM : ffxiv-eureka.com) ---------- */
const EUREKA_ZONES = [{"id":1,"name":"Anemos","rates":[[29,"Fair Skies"],[59,"Gales"],[89,"Showers"],[99,"Snow"]]},{"id":2,"name":"Pagos","rates":[[9,"Fair Skies"],[27,"Fog"],[45,"Heat Waves"],[63,"Snow"],[81,"Thunder"],[99,"Blizzards"]]},{"id":3,"name":"Pyros","rates":[[9,"Fair Skies"],[27,"Heat Waves"],[45,"Thunder"],[63,"Blizzards"],[81,"Umbral Wind"],[99,"Snow"]]},{"id":4,"name":"Hydatos","rates":[[11,"Fair Skies"],[33,"Showers"],[55,"Gloom"],[77,"Thunderstorms"],[99,"Snow"]]}];
// [id, zone, niveau, élément, nom, monstre qui le fait apparaître, conditions] — w = météo pour le NM, n = nuit ; fw / fn = pareil pour le monstre d'apparition
const EUREKA_NMS = [
  [1,1,1,"wind","Pampa corrido","Pampa à fleurs"],
  [2,1,2,"water","Seigneur d'Anemos","Évêque de mer"],
  [3,1,3,"wind","Teles","Harpie Anemos"],
  [4,1,4,"wind","Empereur d'Anemos","Calopteryx"],
  [5,1,5,"earth","Callisto","Ours de la Val"],
  [6,1,6,"lightning","Number","Flagelleur pneumatique"],
  [7,1,7,"wind","Jahannam","Élémentaire de typhon",{"fw":"Gales"}],
  [8,1,8,"fire","Amemet","Abraxas"],
  [9,1,9,"ice","Caym","Ziz traqueur"],
  [10,1,10,"earth","Bombadeel","Gourmand bourlingueur",{"fn":1}],
  [11,1,11,"earth","Serket","Griffe de khor"],
  [12,1,12,"ice","Julika","Jusquiame noire"],
  [13,1,13,"lightning","Cavalier blanc","Dullahan nocturne",{"fn":1}],
  [14,1,14,"ice","Polyphemus","N’a-qu’un-œil"],
  [15,1,15,"wind","Trotteur de Simurgh","Zu du vieux continent"],
  [16,1,16,"fire","Hazmat roi","Anala Anemos"],
  [17,1,17,"fire","Fafnir","Dragon fossile",{"fn":1}],
  [18,1,18,"ice","Amarok","Vidécailles"],
  [19,1,19,"wind","Lamashtu","Spector de la Val",{"fn":1}],
  [20,1,20,"wind","Pazuzu","Spectre des ombres",{"w":"Gales","fn":1}],
  [21,2,20,"ice","Reine des neiges","Yukinko"],
  [22,2,21,"earth","Taxim","Démon de l'incunable",{"fn":1}],
  [23,2,22,"fire","Dragon cendré","Démon de sang"],
  [24,2,23,"earth","Graboïde","Ver de la Val"],
  [25,2,24,"water","Anapos","Élémentaire de neige fondue",{"fw":"Fog"}],
  [26,2,25,"fire","Hakutaku","Onctueux oculaire"],
  [27,2,26,"ice","Roi Igloo","Huwasi"],
  [28,2,27,"lightning","Asag","Opken errant"],
  [29,2,28,"earth","Surabhi","Bouquetin Pagos"],
  [30,2,29,"water","Roi Arthro","Cisailleur de la Val",{"w":"Fog"}],
  [31,2,30,"earth","Ancestrotaure/Spiritaure","Minotaure du laboratoire"],
  [32,2,31,"water","Vache sacrée d'Eurêka","Buffle ancien"],
  [33,2,32,"lightning","Hadhayosh","Dragon inférieur du néant",{"w":"Thunder"}],
  [34,2,33,"fire","Horus","Vouivre du néant",{"w":"Heat Waves"}],
  [35,2,34,"wind","Archi Angra Mainyu","Ahuri"],
  [36,2,35,"ice","Cassie la copieuse","Ameretât",{"w":"Blizzards"}],
  [37,2,35,"ice","Louhi","Cadavre de la Val",{"fn":1}],
  [38,3,35,"water","Leucosie","Bhut Pyros",{"fn":1}],
  [39,3,36,"lightning","Flauros","Élémentaire des tempêtes de foudre",{"fw":"Thunder"}],
  [40,3,37,"wind","Le Sophiste","Apanda Pyros"],
  [41,3,38,"ice","Graffiacane","Viking de la Val"],
  [42,3,39,"wind","Ascalaphe","Tome de la Grande bibliothèque",{"w":"Umbral Wind"}],
  [43,3,40,"earth","Bathim le Grand Duc","Troubadour sombre",{"fn":1}],
  [44,3,41,"lightning","Aetolos","Einhänder de la Val"],
  [45,3,42,"fire","Lesath","Dévoreur d'oiseaux"],
  [46,3,43,"fire","Eldthurs","Crabe Pyros"],
  [47,3,44,"water","Iris","Hirondelle du Nord"],
  [48,3,45,"earth","Lamebrix le Mercenaire","Échappé de la Main indigo"],
  [49,3,46,"lightning","Dux de la foudre","Matanga égaré",{"w":"Thunder"}],
  [50,3,47,"earth","Saule pleureur/Bûcheron","Tréant Pyros"],
  [51,3,48,"fire","Glaukôpis","Skate'ne de la Val"],
  [52,3,49,"water","Yin-Yang","Hectoculus Pyros"],
  [53,3,50,"ice","Sköll","Shuck Pyros",{"w":"Blizzards"}],
  [54,3,50,"fire","Penthésilée","Lunigère sanguine de la Val",{"w":"Heat Waves"}],
  [55,4,50,"water","Khalamar","Xzomit"],
  [56,4,51,"earth","Stegodon","Primelephas d'Hydatos"],
  [57,4,52,"ice","Molech","Nullchu de la Val"],
  [58,4,53,"wind","Piasa","Gastornis pétulant"],
  [59,4,54,"fire","Crinière-de-givre","Tigre du Nord"],
  [60,4,55,"water","Daphné","Moine sombre du néant"],
  [61,4,56,"lightning","Roi Goldemar","Spectre d'Hydatos",{"fn":1}],
  [62,4,57,"earth","Leuke","Faucon-tigre"],
  [63,4,58,"fire","Barong","Lion de laboratoire"],
  [64,4,59,"water","Ceto","Delphyné d'Hydatos"],
  [65,4,60,"fire","Gardien de Provenance","Griffe de cristal"]
];
const EUREKA_WEATHER_FR = {"Blizzards":"Blizzard","Clear Skies":"Dégagé","Clouds":"Couvert","Rain":"Pluie","Atmospheric Phantasms":"Fantasmes","Illusory Disturbances":"Illusions","Fair Skies":"Clair","Fog":"Brouillard","Gales":"Vents violents","Gloom":"Nébuleux","Heat Waves":"Torride","Showers":"Pluie","Snow":"Neige","Thunder":"Orage","Thunderstorms":"Orages violents","Umbral Wind":"Vent ombral"};

const EUREKA_SITE = "https://ffxiv-eureka.com/";
const ET_HOUR = 175e3, WEATHER_SLOT = 8 * ET_HOUR, NM_RESPAWN = 120 * 60e3;
const WEATHER_ICON = { "Fair Skies": "☀️", Fog: "🌫️", Gales: "💨", Showers: "🌧️", Thunder: "⚡", Thunderstorms: "⛈️",
  "Heat Waves": "🔥", Snow: "🌨️", Blizzards: "❄️", Gloom: "🌑", "Umbral Wind": "🌀",
  "Clear Skies": "🌞", Clouds: "☁️", Rain: "🌧️", "Atmospheric Phantasms": "👻", "Illusory Disturbances": "🎭" };
const ELEMENT_ICON = { wind: "🌪️", fire: "🔥", ice: "❄️", earth: "⛰️", water: "💧", lightning: "⚡" };
const euShown = () => toolOpen("eureka") && eurekaState.view === "nm"; // pas de rafraîchissement automatique ailleurs que sur les minuteurs
const eurekaState = { view: ["logos", "quests"].includes(localStorage.getItem("eurekaView")) ? localStorage.getItem("eurekaView") : "nm", zone: +localStorage.getItem("eurekaZone") || 1, follow: localStorage.getItem("eurekaFollow") || "",
  inst: null, instErr: "", lastFetch: 0, dc: +localStorage.getItem("eurekaDc") || 0, list: null };
// Centres de données, avec leur numéro sur ffxiv-eureka.com
const EU_DCS = { Elemental: 1, Gaia: 2, Mana: 3, Aether: 4, Primal: 5, Chaos: 6, Crystal: 10, Light: 11, Materia: 12, Dynamis: 13, Meteor: 14 };
const euDefaultDc = () => eurekaState.dc || EU_DCS[(state.char?.world || "").match(/\[(\w+)\]/)?.[1]] || 6;
// Un ID ou un lien de tracker (https://ffxiv-eureka.com/abcd-ef) → l'ID
const euParseId = (v) => (v || "").trim().replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop().toLowerCase();
// Mot de passe d'un tracker : gardé sur cet appareil, comme le fait le site lui-même
const euPw = () => eurekaState.follow ? localStorage.getItem("eurekaPw:" + eurekaState.follow) || "" : "";
async function euPost(kind, body) {
  const res = await fetch(`/api/eureka/instance/${encodeURIComponent(eurekaState.follow)}/${kind}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Erreur " + res.status), { status: res.status });
  return data;
}
async function euFetchInstance() {
  const id = eurekaState.follow;
  if (!id) return;
  eurekaState.lastFetch = Date.now();
  try {
    const inst = await getJson(`/api/eureka/instance/${encodeURIComponent(id)}`);
    const changed = JSON.stringify(inst.pops) !== JSON.stringify(eurekaState.inst?.pops) || inst.zone !== eurekaState.inst?.zone || inst.removed !== eurekaState.inst?.removed;
    eurekaState.inst = inst; eurekaState.instErr = "";
    if (inst.zone) eurekaState.zone = inst.zone;
    const typing = document.activeElement?.matches?.("#euPw, #euId") && document.activeElement.value;
    if (changed && !typing && euShown()) renderTab();
  } catch (e) {
    const had = eurekaState.instErr;
    eurekaState.instErr = e.message;
    if (!had && euShown()) renderTab();
  }
}
async function euFetchList() {
  const dc = euDefaultDc();
  eurekaState.list = { dc, loading: true };
  try { eurekaState.list = { dc, ...(await getJson(`/api/eureka/list/${dc}`)) }; }
  catch (e) { eurekaState.list = { dc, error: e.message }; }
  if (euShown()) renderTab();
}
const agoText = (ms) => { const s = Math.round((Date.now() - ms) / 1000); return s < 60 ? `il y a ${s} s` : `il y a ${Math.round(s / 60)} min`; };
function euSyncHtml() {
  const zoneName = (id) => EUREKA_ZONES.find((z) => z.id === id)?.name || "?";
  if (eurekaState.follow) {
    const i = eurekaState.inst, err = eurekaState.instErr;
    const status = i?.removed ? `<span class="tag">tracker fermé sur le site</span>`
      : err ? `<span class="tag">⚠️ ${esc(err)}</span>`
      : i ? `<span class="tag ok">🟢 en direct</span> <span class="muted small">vérifié toutes les 10 s</span>`
      : `<span class="muted small">Connexion…</span>`;
    return `<div class="panel eu-sync">
      <div><b>🔗 Tracker partagé ${esc(eurekaState.follow)}</b>${i?.zone ? ` · ${zoneName(i.zone)}` : ""} ${status}
        ${euPw() ? `<div class="small"><span class="tag ok">🔓 modification activée</span> Les « Pop ! » et ✕ de la liste sont envoyés au tracker pour tout le groupe.
            <button class="ghost small" data-eu-lock>Verrouiller</button></div>`
          : `<div class="eu-sync-form"><span class="muted small">Pour ajouter des pops depuis l'appli :</span>
            <input id="euPw" type="password" placeholder="mot de passe du tracker" autocomplete="off">
            <button class="ghost small" id="euUnlock">🔓 Débloquer</button></div>`}
        ${eurekaState.writeMsg ? `<div class="small ${eurekaState.writeErr ? "error" : "ok-text"}">${esc(eurekaState.writeMsg)}</div>` : ""}</div>
      <div class="eu-sync-btns"><a class="ocean-link" href="${EUREKA_SITE}${encodeURIComponent(eurekaState.follow)}" target="_blank" rel="noopener">Ouvrir sur le site ↗</a>
        <button class="ghost small" data-eu-unfollow>Arrêter le suivi</button></div>
    </div>`;
  }
  const dc = euDefaultDc(), L = eurekaState.list;
  if (!L || L.dc !== dc) euFetchList();
  const rows = !L || L.loading ? `<p class="loading small">Recherche des trackers…</p>`
    : L.error ? `<p class="error small">${esc(L.error)}</p>`
    : !L.instances.length ? `<p class="muted small">Aucun tracker public sur ce centre de données pour le moment.</p>`
    : `<div class="eu-list">${L.instances.map((x) => `<button class="ghost eu-inst" data-eu-follow="${esc(x.id)}">
        <b>${zoneName(x.zone)}</b> <span class="muted small">${esc(x.id)} · ${Object.keys(x.pops).length} NM pop${x.updatedAt ? ` · màj ${agoText(Date.parse(x.updatedAt))}` : ""}</span></button>`).join("")}</div>`;
  return `<div class="panel eu-sync">
    <div class="eu-sync-form"><b>🔗 Suivre un tracker du site</b>
      <input id="euId" placeholder="ID ou lien du tracker (ex. abcd-ef)" autocomplete="off">
      <button class="ghost small" id="euGo">Suivre</button></div>
    <div class="eu-sync-form"><span class="muted small">Trackers publics sur</span>
      <select id="euDc">${Object.entries(EU_DCS).map(([n, v]) => `<option value="${v}" ${v === dc ? "selected" : ""}>${n}</option>`).join("")}</select>
      <button class="ghost small" id="euRefresh" title="Actualiser">↻</button></div>
    ${rows}
  </div>`;
}
let eurekaTimer = null, eurekaTicks = 0;

// Heure d'Eorzéa : 1 heure = 175 secondes réelles. La nuit va de 18 h à 6 h.
const etHour = (ms) => Math.floor(ms / ET_HOUR) % 24;
const etClock = (ms) => { const m = Math.floor(ms / (ET_HOUR / 60)) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
const isNight = (ms) => { const h = etHour(ms); return h >= 18 || h < 6; };
// Formule de la météo du jeu (connue de tous les outils) : un tirage 0–99 par tranche de 8 heures d'Eorzéa
function weatherRoll(ms) {
  const unix = Math.floor(ms / 1000), bell = Math.floor(unix / 175);
  const inc = (bell + 8 - (bell % 8)) % 24, days = Math.floor(unix / 4200);
  const base = days * 100 + inc;
  const s1 = ((base << 11) ^ base) >>> 0, s2 = ((s1 >>> 8) ^ s1) >>> 0;
  return s2 % 100;
}
const slotStart = (ms) => Math.floor(ms / WEATHER_SLOT) * WEATHER_SLOT;
function weatherAt(zone, ms) {
  const roll = weatherRoll(slotStart(ms));
  return zone.rates.find(([to]) => roll <= to)[1];
}
const wName = (w) => `${WEATHER_ICON[w] || ""} ${EUREKA_WEATHER_FR[w] || w}`;
function dur(ms) {
  const m = Math.max(0, Math.round(ms / 60e3)), h = Math.floor(m / 60);
  return h ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m} min`;
}
// Conditions d'un NM (météo et/ou nuit, pour lui ou pour son monstre d'apparition) remplies à l'instant ms ?
function nmCondOk(c, zone, ms) {
  if (!c) return true;
  const w = weatherAt(zone, ms);
  if ((c.w && w !== c.w) || (c.fw && w !== c.fw)) return false;
  if ((c.n || c.fn) && !isNight(ms)) return false;
  return true;
}
// Prochaine fenêtre : on avance heure d'Eorzéa par heure d'Eorzéa (3 jours réels au plus)
function nmNextWindow(c, zone, from) {
  if (!c) return null;
  let t = Math.floor(from / ET_HOUR) * ET_HOUR;
  if (nmCondOk(c, zone, from)) {
    let end = t + ET_HOUR;
    while (nmCondOk(c, zone, end) && end - from < 3 * 864e5) end += ET_HOUR;
    return { open: true, end };
  }
  for (let i = 0; i < 1500; i++) {
    t += ET_HOUR;
    if (nmCondOk(c, zone, t)) {
      let end = t + ET_HOUR;
      while (nmCondOk(c, zone, end)) end += ET_HOUR;
      return { open: false, start: t, end };
    }
  }
  return null;
}
function nextWeather(zone, w, from) {
  let t = slotStart(from);
  if (weatherAt(zone, t) === w) {
    let end = t + WEATHER_SLOT;
    while (weatherAt(zone, end) === w) end += WEATHER_SLOT;
    return { open: true, end };
  }
  for (let i = 0; i < 400; i++) { t += WEATHER_SLOT; if (weatherAt(zone, t) === w) return { open: false, start: t }; }
  return null;
}
const getPops = () => JSON.parse(localStorage.getItem("eurekaPops") || "{}");
const setPops = (p) => localStorage.setItem("eurekaPops", JSON.stringify(p));
const condText = (c) => {
  if (!c) return "";
  const parts = [];
  if (c.w) parts.push(`${wName(c.w)}`);
  if (c.n) parts.push("🌙 nuit");
  if (c.fw) parts.push(`apparition : ${wName(c.fw)}`);
  if (c.fn) parts.push("apparition : 🌙 nuit");
  return parts.join(" · ");
};

function eurekaHtml() {
  if (eurekaState.view === "quests") return `<div class="bz-page">${euQuestsHtml()}</div>`;
  if (eurekaState.view === "logos") return `<div class="bz-page">${logosHtml()}</div>`;
  const zone = EUREKA_ZONES.find((z) => z.id === eurekaState.zone) || EUREKA_ZONES[0];
  const now = Date.now();
  const night = isNight(now);
  // Prochain changement jour/nuit
  let flip = Math.floor(now / ET_HOUR) * ET_HOUR;
  while (isNight(flip + ET_HOUR) === night) flip += ET_HOUR;
  flip += ET_HOUR;
  const cur = weatherAt(zone, now), curEnd = slotStart(now) + WEATHER_SLOT;
  const forecast = Array.from({ length: 8 }, (_, i) => { const t = curEnd + i * WEATHER_SLOT; return { t, w: weatherAt(zone, t) }; });
  // Météos qui comptent pour un NM de la zone (pour lui ou son monstre d'apparition)
  const special = [...new Set(EUREKA_NMS.filter((n) => n[1] === zone.id && n[6]).flatMap((n) => [n[6].w, n[6].fw]).filter(Boolean))];
  const synced = !!eurekaState.follow && !!eurekaState.inst;
  const pops = synced ? eurekaState.inst.pops : getPops();
  const nms = EUREKA_NMS.filter((n) => n[1] === zone.id).map(([id, , lvl, el, name, fodder, c]) => {
    const pop = pops[id], left = pop ? pop + NM_RESPAWN - now : 0;
    const win = nmNextWindow(c, zone, now);
    return { id, lvl, el, name, fodder, c, pop, left, win };
  });
  const row = (n) => {
    let status = "";
    if (n.left > 0) status = `<span class="tag">réapparition dans ${dur(n.left)}</span>`;
    else if (!n.c) status = `<span class="tag ok">disponible</span>`;
    else if (n.win?.open) status = `<span class="tag ok">fenêtre ouverte · encore ${dur(n.win.end - now)}</span>`;
    else if (n.win) status = `<span class="tag">fenêtre dans ${dur(n.win.start - now)}</span>`;
    return `<tr class="${n.left > 0 ? "eu-dead" : n.c && n.win?.open ? "eu-open" : ""}">
      <td class="muted">${n.lvl}</td>
      <td><b>${ELEMENT_ICON[n.el] || ""} ${esc(n.name)}</b>
        <div class="muted small">Apparaît en tuant : ${esc(n.fodder || "—")}</div>
        ${n.c ? `<div class="small eu-cond">${condText(n.c)}</div>` : ""}</td>
      <td>${status}${n.pop ? `<div class="muted small">Pop à ${new Date(n.pop).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>` : ""}</td>
      <td class="eu-actions">${synced ? (!euPw() ? "" : n.pop
        ? `<button class="ghost small" data-eu-sreset="${n.id}" title="Effacer ce pop sur le tracker partagé">✕</button>`
        : `<button class="ghost small" data-eu-spop="${n.id}" title="Il vient d'apparaître : enregistre le pop sur le tracker partagé">Pop !</button>`) : n.pop
        ? `<button class="ghost small" data-eu-reset="${n.id}" title="Effacer">✕</button>`
        : `<button class="ghost small" data-eu-pop="${n.id}" title="Il vient d'apparaître : lance le minuteur de 2 h">Pop !</button>`}</td>
    </tr>`;
  };
  return `<div class="bz-page">${siteLink(EUREKA_SITE, "Eureka Tracker")}
    ${picCards(EUREKA_ZONES.map((z) => [z.id, z.name, PIC_EUREKA[z.id]]), "eu-zone", zone.id, { label: "Zones", off: synced ? "Zone du tracker suivi" : "" })}
    ${euSyncHtml()}
    <div class="eu-top">
      <div class="panel eu-card"><div class="muted small">Heure d'Eorzéa</div>
        <div class="ocean-big"><span data-eu-clock>${etClock(now)}</span> ${night ? "🌙" : "☀️"}</div>
        <div class="muted small">${night ? "Nuit" : "Jour"} encore ${dur(flip - now)}</div></div>
      <div class="panel eu-card"><div class="muted small">Météo à ${zone.name}</div>
        <div class="ocean-big">${wName(cur)}</div>
        <div class="muted small">change dans ${dur(curEnd - now)}</div></div>
      ${special.length ? `<div class="panel eu-card eu-special"><div class="muted small">Météos qui font apparaître des NM</div>
        ${special.map((w) => { const n = nextWeather(zone, w, now);
          return `<div>${wName(w)} : ${n ? (n.open ? `<b class="ok-text">maintenant</b> (encore ${dur(n.end - now)})` : `dans ${dur(n.start - now)}`) : "—"}</div>`; }).join("")}</div>` : ""}
    </div>
    <div class="panel"><div class="muted small">Prévisions</div>
      <div class="eu-forecast">${forecast.map((f) => `<div><div class="muted small">${new Date(f.t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>
        <div class="eu-w">${WEATHER_ICON[f.w] || ""}</div><div class="small">${esc(EUREKA_WEATHER_FR[f.w] || f.w)}</div></div>`).join("")}</div></div>
    <div class="panel"><table class="ocean-table eu-table">
      <thead><tr><th>Niv</th><th>NM</th><th>État</th><th></th></tr></thead>
      <tbody>${nms.map(row).join("")}</tbody></table></div>
    <p class="muted small">${synced ? "Minuteurs du tracker partagé : un NM peut revenir 2 h après son apparition. Le mot de passe est gardé sur cet appareil (comme sur le site) et envoyé seulement à ffxiv-eureka.com."
      : "« Pop ! » lance un minuteur de 2 h (le NM peut revenir 2 h après son apparition), enregistré sur cet appareil."}
      Heures réelles à l'heure de ton ordinateur. Données et trackers partagés : ffxiv-eureka.com.</p></div>`;
}
function bindEureka($tab) {
  if (eurekaState.view === "logos") return bindLogos($tab);
  if (eurekaState.view === "quests") return bindPoints($tab);
  $tab.querySelectorAll("[data-eu-zone]").forEach((b) => b.addEventListener("click", () => {
    eurekaState.zone = +b.dataset.euZone; localStorage.setItem("eurekaZone", b.dataset.euZone); renderTab();
  }));
  $tab.querySelectorAll("[data-eu-pop]").forEach((b) => b.addEventListener("click", () => {
    const p = getPops(); p[b.dataset.euPop] = Date.now(); setPops(p); renderTab();
  }));
  $tab.querySelectorAll("[data-eu-reset]").forEach((b) => b.addEventListener("click", () => {
    const p = getPops(); delete p[b.dataset.euReset]; setPops(p); renderTab();
  }));
  const follow = (v) => {
    const id = euParseId(v);
    if (!/^[a-z0-9-]{3,20}$/.test(id)) { alert("ID de tracker invalide. Colle l'ID (ex. abcd-ef) ou le lien du tracker."); return; }
    eurekaState.follow = id; eurekaState.inst = null; eurekaState.instErr = ""; eurekaState.draft = ""; eurekaState.draftFocus = false; eurekaState.writeMsg = "";
    localStorage.setItem("eurekaFollow", id); renderTab(); euFetchInstance();
  };
  document.getElementById("euGo")?.addEventListener("click", () => follow(document.getElementById("euId").value));
  const $id = document.getElementById("euId");
  if ($id) { // garde ce qui est tapé quand la page se rafraîchit toute seule
    $id.value = eurekaState.draft || "";
    if (eurekaState.draftFocus) { $id.focus(); $id.setSelectionRange($id.value.length, $id.value.length); }
    $id.addEventListener("input", () => { eurekaState.draft = $id.value; });
    $id.addEventListener("focus", () => { eurekaState.draftFocus = true; });
    $id.addEventListener("blur", () => { eurekaState.draftFocus = false; });
    $id.addEventListener("keydown", (e) => { if (e.key === "Enter") follow(e.target.value); });
  }
  $tab.querySelectorAll("[data-eu-follow]").forEach((b) => b.addEventListener("click", () => follow(b.dataset.euFollow)));
  // Écriture sur le tracker partagé
  const say = (msg, err) => { eurekaState.writeMsg = msg; eurekaState.writeErr = !!err; renderTab(); };
  const unlock = async () => {
    const pw = document.getElementById("euPw").value.trim();
    if (!pw) return;
    const b = document.getElementById("euUnlock"); b.disabled = true; b.textContent = "Vérification…";
    try { await euPost("unlock", { password: pw }); localStorage.setItem("eurekaPw:" + eurekaState.follow, pw); say("Mot de passe accepté par le site."); }
    catch (e) { say(e.message, true); }
  };
  document.getElementById("euUnlock")?.addEventListener("click", unlock);
  document.getElementById("euPw")?.addEventListener("keydown", (e) => { if (e.key === "Enter") unlock(); });
  $tab.querySelector("[data-eu-lock]")?.addEventListener("click", () => { localStorage.removeItem("eurekaPw:" + eurekaState.follow); say(""); });
  const write = async (b, kind, nm) => {
    const name = EUREKA_NMS.find((n) => n[0] === +nm)?.[4] || "ce NM";
    if (kind === "reset" && !confirm(`Effacer le pop de ${name} sur le tracker partagé, pour tout le groupe ?`)) return;
    b.disabled = true; b.textContent = "…";
    try {
      await euPost(kind, { password: euPw(), nm: +nm });
      eurekaState.writeMsg = kind === "pop" ? `Pop de ${name} envoyé au tracker.` : `Pop de ${name} effacé du tracker.`; eurekaState.writeErr = false;
      await euFetchInstance(); renderTab();
    } catch (e) {
      if (e.status === 403) localStorage.removeItem("eurekaPw:" + eurekaState.follow); // mot de passe changé sur le site
      say(e.message, true);
    }
  };
  $tab.querySelectorAll("[data-eu-spop]").forEach((b) => b.addEventListener("click", () => write(b, "pop", b.dataset.euSpop)));
  $tab.querySelectorAll("[data-eu-sreset]").forEach((b) => b.addEventListener("click", () => write(b, "reset", b.dataset.euSreset)));
  $tab.querySelector("[data-eu-unfollow]")?.addEventListener("click", () => {
    eurekaState.follow = ""; eurekaState.inst = null; eurekaState.instErr = ""; eurekaState.writeMsg = ""; localStorage.removeItem("eurekaFollow");
    eurekaState.zone = +localStorage.getItem("eurekaZone") || 1; renderTab();
  });
  document.getElementById("euDc")?.addEventListener("change", (e) => { eurekaState.dc = +e.target.value; localStorage.setItem("eurekaDc", e.target.value); euFetchList(); });
  document.getElementById("euRefresh")?.addEventListener("click", euFetchList);
  if (eurekaState.follow && !eurekaState.inst && Date.now() - eurekaState.lastFetch > 5e3) euFetchInstance();
  // Nettoyage des minuteurs finis depuis longtemps, puis rafraîchissement régulier
  const p = getPops(), now = Date.now();
  for (const k in p) if (now - p[k] > NM_RESPAWN + 6 * 3600e3) delete p[k];
  setPops(p);
  clearInterval(eurekaTimer);
  eurekaTimer = setInterval(() => {
    const $c = document.querySelector("[data-eu-clock]");
    if (!$c) return clearInterval(eurekaTimer);
    $c.textContent = etClock(Date.now());
    if (eurekaState.follow && Date.now() - eurekaState.lastFetch >= 10e3) euFetchInstance(); // tracker suivi : toutes les 10 s
    const typing = document.activeElement?.matches?.("#euPw, #euId") && document.activeElement.value;
    if (++eurekaTicks % 12 === 0 && !typing) renderTab(); // toutes les minutes : météo, fenêtres et minuteurs
  }, 5e3);
}

/* ---------- Lunule (Croissant occulte) : météo, rencontres critiques, pots et tour, minuteurs gardés sur cet appareil ---------- */
// Noms français et météo : données du jeu (XIVAPI). Positions, faiblesses et délais : ffxiv.consolegameswiki.com.
const OCCULT_TRACKER = "https://tracker.xivstats.com/", XIV_SHINIES = "https://xiv-shinies.com/occult/find";
const LUNULE_RATES = [[9, "Clear Skies"], [54, "Fair Skies"], [69, "Clouds"], [79, "Rain"], [94, "Atmospheric Phantasms"], [99, "Illusory Disturbances"]];
const LUNULE_ZONES = { sud: { name: "Lunule méridionale", rates: LUNULE_RATES }, nord: { name: "Lunule septentrionale", rates: LUNULE_RATES } };
// Monstres qui ne sortent que par une météo
const LUNULE_WEATHER_MOBS = [["Atmospheric Phantasms", "mimics"], ["Illusory Disturbances", "fous"], ["Clear Skies", "bombos"], ["Clouds", "dhruvas"], ["Rain", "mousses"]];
// [id, zone, nom, boss, faiblesse, x, y, monstre qui la déclenche ("" = elle vient toute seule)]
const LUNULE_CES = [
  [33,"sud","Défi : l'encéphalophage","Ensorceleur","fire",27.4,35.9,"moine de Lunule"],
  [34,"sud","Plumes d'encre","Étoile noire","lightning",30.5,28.6,""],
  [35,"sud","Défi : le rageux","Berserker de Lunule","fire",33.9,37.5,""],
  [36,"sud","Défi : face de griffes","Griffe de mort","ice",35.1,32.2,""],
  [37,"sud","Défi : Cloître à perpétuité","Démon du Cloître","ice",14.5,37.5,"tache d'encre de Lunule"],
  [38,"sud","Défi : écailles de cristal","Dragon cristallin","wind",13,22.8,""],
  [39,"sud","Défi : idole surprise","Idole mythique","lightning",5.5,26.4,"byblos de Lunule"],
  [40,"sud","L'armée des argileux","Mégalochevalier","",35,16.1,""],
  [41,"sud","Défi : homo selachus","Petalodus de Nym","lightning",19.1,4.5,"petalodus inférieur de Lunule"],
  [42,"sud","Défi : à rugir debout","Lion rampant","lightning",34,20,"ventilateur de Lunule"],
  [43,"sud","Cordon de sécurité","Urne de commande","lightning",14.5,9.2,""],
  [44,"sud","Défi : mammouth fâché","Néo-garula","fire",30.5,14.1,"garula de Lunule"],
  [45,"sud","Défi : être aux pièces","Tortue à pièces","ice",22.9,10.5,""],
  [46,"sud","Défi : comme un lion nouveau","Lion réparé","lightning",38.8,24.9,""],
  [47,"sud","Défi : les ailes de pierre","Follet folâtre","wind",10.1,18.2,""],
  [49,"nord","Défi : appétit vorace","Pélekus","fire",4.1,10.3,"wamoura de Lunule"],
  [50,"nord","Défi : les dérives du clonage","Clone de Calofisteri","wind",17.2,20.2,"garde noir de Lunule"],
  [51,"nord","Défi : l'homme à albâtre","Lame d'albâtre","lightning",12,8,""],
  [52,"nord","Défi : magie taboue","Arbatel","fire",34.7,34.5,""],
  [53,"nord","Défi : dragon en décomposition","Dragon rubrum","fire",7.7,24.5,"encorné de Lunule"],
  [54,"nord","Défi : Algol l'insatiable","Algol","fire",36.7,21.4,""],
  [55,"nord","Défi : cruelles chasseresses","Arachné de Lunule","ice",24.9,18.8,"limier de Lunule"],
  [56,"nord","Défi : le familier se rebelle","Carbuncle atlas","ice",26.1,28.6,""],
  [57,"nord","Défi : croisade pour un cadavre","Nécromancien magi","wind",25.9,4.3,""],
  [58,"nord","Défi : la voie de l'orme","Gigas d'orme","lightning",13.5,35.8,""],
  [59,"nord","Défi : vert de rancœur","Palimagia","fire",38.2,9.8,""],
  [60,"nord","Défi : petits mais costauds","Petit mage","lightning",24.3,35.6,""],
  [61,"nord","Défi : alerte enlèvement","Ravisseur","lightning",18.4,4.3,""],
  [62,"nord","Défi : têtes à claques","Hydre magi","ice",19.8,31.1,""],
  [63,"nord","Défi : attention aux contrefaçons","Métamorphe","wind",31.4,15.2,""]
];
// Aléas : [id, zone, nom, boss, faiblesse(s), x, y]
const LUNULE_FATES = [
  [1968,"sud","Défi : humidité zéro","Déshumidificateur","ice",14.1,34.5],
  [1970,"sud","Défi : un œil sur l'île","Insulobservateur","wind",20.1,32.7],
  [1966,"sud","Défi : pierre de tonnerre","Sisyphos","fire",17,22.3],
  [1967,"sud","Défi : le poison de l'évolution","Eibis évolué","ice",20.6,15.1],
  [1971,"sud","Défi : la belle mort","Bourrelle","wind",22.9,27],
  [1964,"sud","Défi : la bête sadique","Ropross","fire",17,26.5],
  [1962,"sud","Défi : pas de vagues","Nammu","lightning",24.6,34.8],
  [1972,"sud","Défi : collecte mortelle","Collecteur de vies","fire",29.6,21],
  [1969,"sud","Défi : rester de boue","Boue démente","ice",9.5,27.9],
  [1963,"sud","Défi : tombe vingt-quatre carats","Pierre tombale dorée","lightning",28.8,31.2],
  [1965,"sud","Défi : je fus zu","Oiseau géant","wind",10.4,9.7],
  [2081,"nord","Défi : pas de patience pour la pourriture","Kuribu patiente","wind lightning",12.5,5.4],
  [2078,"nord","Défi : je t'aime... moi non plus","Sandy la sulfureuse","fire",13.4,16.3],
  [2075,"nord","Défi : voyant malveillant","Voyant maléfique","fire",31.7,20.8],
  [2082,"nord","Défi : autant en emporte la tempête","Déchaîneur de tempêtes","fire",4.2,31],
  [2079,"nord","Défi : la diva destructrice","Iambé","fire",18,11.7],
  [2074,"nord","Défi : quand le dopage fait des ravages","Makhiataure","fire",35.8,25.7],
  [2083,"nord","Défi : rideau sur la méduse","Demi-méduse","ice",8.2,20.1],
  [2076,"nord","Défi : chasse gardée","Chimère souveraine","wind",23.3,30.8],
  [2080,"nord","Défi : un froid de loup","Limier de la désolation","fire",19.6,38.7],
  [2084,"nord","Défi : la reine des coeurls brisés","Regina coeurl du Croissant","fire",24.2,7.3],
  [2077,"nord","Défi : une vie de combats","Arch-kelpie","lightning",28,16.4]
];
// Aléas des pots, avec leur numéro : [celui du nord de la carte, celui du sud], ils apparaissent en alternance toutes les 30 min
const LUNULE_POTS = {
  sud: { n: ["Pas de pot pour les pots", 25.6, 17.1, 1976], s: ["Mauvais œil pour les pots", 11.9, 32, 1977] },
  nord: { n: ["Cache-cache avec le pot", 26.2, 11.6, 2072], s: ["Se prendre un vent, c'est pas de pot", 11, 25.8, 2073] }
};
const LUNULE_TOWER = {
  sud: ["Tour fourchue de la Force", "Il faut au moins 24 joueurs de niveau de connaissance 20 ou plus dans l'instance."],
  nord: ["Tour fourchue de la Magie", "Il faut au moins un joueur de niveau de connaissance 40 ayant débloqué la tour."]
};
const LUNULE_AUTO = 120 * 60e3, LUNULE_MOB = 60 * 60e3, LUNULE_POT = 30 * 60e3, LUNULE_STAY = 180 * 60e3;
const ELEMENT_FR = { wind: "vent", fire: "feu", ice: "glace", earth: "terre", water: "eau", lightning: "foudre" };
const lunuleState = { view: ["jobs", "points"].includes(localStorage.getItem("lunuleView")) ? localStorage.getItem("lunuleView") : "ce", zone: localStorage.getItem("lunuleZone") === "nord" ? "nord" : "sud", fates: false,
  follow: localStorage.getItem("lunuleFollow") || "", inst: null, instErr: "", lastFetch: 0, dc: +localStorage.getItem("lunuleDc") || 0, list: null };
const LUNULE_TOWER_ID = { sud: 48, nord: 64 };
// Centres de données, avec leur numéro sur Occult Tracker (différent de celui d'Eureka Tracker)
const LU_DCS = { Elemental: 1, Gaia: 2, Mana: 3, Meteor: 10, Aether: 4, Primal: 5, Crystal: 8, Dynamis: 11, Chaos: 6, Light: 7, Materia: 9 };
const luDefaultDc = () => lunuleState.dc || LU_DCS[(state.char?.world || "").match(/\[(\w+)\]/)?.[1]] || 7;
const luParseId = (v) => (v || "").trim().replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop();
const luPw = () => lunuleState.follow ? localStorage.getItem("lunulePw:" + lunuleState.follow) || "" : "";
const luShown = () => toolOpen("lunule") && lunuleState.view === "ce"; // pas de rafraîchissement automatique ailleurs que sur les minuteurs
const luTyping = () => document.activeElement?.matches?.("#luPw, #luId") && document.activeElement.value;
async function luPost(kind, body) {
  const res = await fetch(`/api/occult/instance/${encodeURIComponent(lunuleState.follow)}/${kind}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || "Erreur " + res.status), { status: res.status });
}
async function luFetchInstance() {
  const id = lunuleState.follow;
  if (!id) return;
  lunuleState.lastFetch = Date.now();
  let inst = null, err = "";
  try { inst = await getJson(`/api/occult/instance/${encodeURIComponent(id)}`); } catch (e) { err = e.message; }
  if (lunuleState.follow !== id) return; // suivi changé pendant l'attente
  const changed = err !== lunuleState.instErr || (inst && inst.updated !== lunuleState.inst?.updated);
  if (inst) { lunuleState.inst = inst; lunuleState.zone = inst.zone; }
  lunuleState.instErr = err;
  if (changed && !luTyping() && luShown()) renderTab();
}
async function luFetchList() {
  const dc = luDefaultDc();
  lunuleState.list = { dc, loading: true };
  let list;
  try { list = { dc, ...(await getJson(`/api/occult/list/${dc}`)) }; } catch (e) { list = { dc, error: e.message }; }
  if (lunuleState.list?.dc !== dc) return;
  lunuleState.list = list;
  if (luShown() && !luTyping()) renderTab();
}
// Le site laisse lire les mots de passe de ses trackers : on prévient partout où on en tape un
const luWarnHtml = () => `<div class="lu-warn"><b>⚠️ Attention aux mots de passe d'Occult Tracker</b><br>
  Ce site ne les protège pas : n'importe qui peut trouver le mot de passe d'un tracker et le modifier.
  Invente un mot de passe qui sert <b>seulement à ce tracker</b>, jamais celui de ton compte FF14, de ton mail ou d'un autre site.</div>`;
function luSyncHtml() {
  if (lunuleState.follow) {
    const i = lunuleState.inst, err = lunuleState.instErr, old = i && Date.now() - i.updated > 10 * 60e3;
    const status = err ? `<span class="tag">⚠️ ${esc(err)}</span>`
      : !i ? `<span class="muted small">Connexion…</span>`
      : old ? `<span class="tag">pas mis à jour depuis ${dur(Date.now() - i.updated)}</span>`
      : `<span class="tag ok">🟢 en direct</span> <span class="muted small">vérifié toutes les 10 s</span>`;
    return `<div class="panel eu-sync">
      <div><b>🔗 Tracker partagé ${esc(lunuleState.follow)}</b>${i ? ` · ${LUNULE_ZONES[i.zone].name}` : ""} ${status}
        ${!i ? "" : i.auto ? `<div class="muted small">🤖 Rempli tout seul par l'extension d'un joueur de l'instance : il se regarde, il ne se modifie pas.</div>`
          : luPw() ? `<div class="small"><span class="tag ok">🔓 modification activée</span> « Apparue » et « Finie » sont envoyés au tracker pour tout le groupe.
            <button class="ghost small" data-lu-lock>Verrouiller</button></div>`
          : `<div class="eu-sync-form"><span class="muted small">Pour le modifier depuis l'appli :</span>
            <input id="luPw" type="password" placeholder="mot de passe du tracker" autocomplete="off">
            <button class="ghost small" id="luUnlock">🔓 Débloquer</button></div>${luWarnHtml()}`}
        ${lunuleState.writeMsg ? `<div class="small ${lunuleState.writeErr ? "error" : "ok-text"}">${esc(lunuleState.writeMsg)}</div>` : ""}</div>
      <div class="eu-sync-btns"><a class="ocean-link" href="${OCCULT_TRACKER}${encodeURIComponent(lunuleState.follow)}" target="_blank" rel="noopener">Ouvrir sur le site ↗</a>
        <button class="ghost small" data-lu-unfollow>Arrêter le suivi</button></div>
    </div>`;
  }
  const dc = luDefaultDc(), L = lunuleState.list;
  if (!L || L.dc !== dc) luFetchList();
  const ceName = (id) => LUNULE_CES.find((c) => c[0] === id)?.[2] || Object.entries(LUNULE_TOWER_ID).filter(([, t]) => t === id).map(([z]) => LUNULE_TOWER[z][0])[0];
  const rows = !L || L.loading ? `<p class="loading small">Recherche des trackers…</p>`
    : L.error ? `<p class="error small">${esc(L.error)}</p>`
    : !L.instances.length ? `<p class="muted small">Aucun tracker actif sur ce centre de données pour le moment.</p>`
    : `<div class="eu-list">${L.instances.map((x) => `<button class="ghost eu-inst" data-lu-follow="${esc(x.id)}">
        <b>${LUNULE_ZONES[x.zone].name}</b> <span class="muted small">${esc(x.id)} · ${x.auto ? "🤖 auto" : "✍️ à la main"} · màj ${agoText(x.updated)}${x.active && ceName(x.active) ? ` · en cours : ${esc(ceName(x.active))}` : ""}</span></button>`).join("")}</div>`;
  return `<div class="panel eu-sync">
    <div class="eu-sync-form"><b>🔗 Suivre un tracker du site</b>
      <input id="luId" placeholder="ID ou lien du tracker" autocomplete="off">
      <button class="ghost small" id="luGo">Suivre</button>
      <a class="ghost small" href="${OCCULT_TRACKER}new" target="_blank" rel="noopener">Créer un tracker ↗</a></div>
    <div class="eu-sync-form"><span class="muted small">Trackers actifs sur</span>
      <select id="luDc">${Object.entries(LU_DCS).map(([n, v]) => `<option value="${v}" ${v === dc ? "selected" : ""}>${n}</option>`).join("")}</select>
      <button class="ghost small" id="luRefresh" title="Actualiser">↻</button></div>
    ${rows}
    ${luWarnHtml()}
  </div>`;
}
let lunuleTimer = null, lunuleTicks = 0;
const lunuleData = () => JSON.parse(localStorage.getItem("lunule:" + lunuleState.zone) || "{}");
const lunuleSave = (d) => localStorage.setItem("lunule:" + lunuleState.zone, JSON.stringify(d));
const lunulePos = (x, y) => `X ${String(x).replace(".", ",")} · Y ${String(y).replace(".", ",")}`;
const lunuleWeak = (w) => w ? `Faible : ${w.split(" ").map((e) => `${ELEMENT_ICON[e]} ${ELEMENT_FR[e]}`).join(", ")}` : "";
// Prochains pots, à partir du dernier vu : toutes les 30 min, en changeant de côté à chaque fois
function lunulePots(pot, now) {
  const n = Math.max(0, Math.floor((now - pot.t) / LUNULE_POT));
  const at = (k) => ({ t: pot.t + k * LUNULE_POT, side: k % 2 ? (pot.side === "n" ? "s" : "n") : pot.side });
  return { last: at(n), next: at(n + 1), after: at(n + 2) };
}
// Tour : 5 min après l'ouverture de l'instance, sinon 60 min après la fin de la tour, moins 5 min par rencontre critique et 1 min par aléa
function lunuleTower(d) {
  if (d.sync) {
    const T = d.sync.ces[LUNULE_TOWER_ID[d.sync.zone]], end = T && Math.max(T.death, T.seen);
    if (T?.alive) return { open: true, why: `ouverte depuis ${hhmm(T.spawn)}` };
    if (!end) return null;
    const ces = Math.max(T.ces, Object.entries(d.sync.ces).filter(([id, e]) => +id !== LUNULE_TOWER_ID[d.sync.zone] && !e.alive && e.death >= end).length);
    return { t: end + (60 - 5 * ces - T.fates) * 60e3, why: `finie à ${hhmm(end)} · ${ces} rencontre${ces > 1 ? "s" : ""} (−${5 * ces} min), ${T.fates} aléa${T.fates > 1 ? "s" : ""} (−${T.fates} min)` };
  }
  if (d.towerEnd) {
    const ces = Object.values(d.pops || {}).filter((t) => t >= d.towerEnd).length, fates = d.fates || 0;
    return { t: d.towerEnd + (60 - 5 * ces - fates) * 60e3, why: `tour finie à ${hhmm(d.towerEnd)} · ${ces} rencontre${ces > 1 ? "s" : ""} (−${5 * ces} min), ${fates} aléa${fates > 1 ? "s" : ""} (−${fates} min)` };
  }
  return d.open ? { t: d.open + 5 * 60e3, why: `5 min après l'ouverture (${hhmm(d.open)})` } : null;
}
function lunuleHtml() {
  if (lunuleState.view === "points") return `<div class="bz-page">${luPointsHtml()}</div>`;
  if (lunuleState.view === "jobs") return `<div class="bz-page">${fantomeHtml()}</div>`;
  const sync = lunuleState.follow ? lunuleState.inst : null, canEdit = sync && !sync.auto && !!luPw();
  const key = lunuleState.zone, zone = LUNULE_ZONES[key], d = lunuleData(), now = Date.now();
  if (sync) { // tracker suivi : ses heures remplacent celles de l'appareil
    d.sync = sync; d.pops = {};
    for (const [id, e] of Object.entries(sync.ces)) if (e.death) d.pops[id] = e.death;
    const seen = ["n", "s"].map((side) => ({ side, t: sync.pots[LUNULE_POTS[key][side][3]]?.spawn || 0 })).sort((a, b) => b.t - a.t)[0];
    d.pot = seen.t ? seen : null;
  }
  const pops = d.pops || {};
  const cur = weatherAt(zone, now), curEnd = slotStart(now) + WEATHER_SLOT;
  const forecast = Array.from({ length: 8 }, (_, i) => { const t = curEnd + i * WEATHER_SLOT; return { t, w: weatherAt(zone, t) }; });
  // La « nuit » des monstres de Lunule est plus courte qu'ailleurs : de 22 h à 4 h
  const dark = (ms) => { const h = etHour(ms); return h >= 22 || h < 4; }, night = dark(now);
  let flip = (Math.floor(now / ET_HOUR) + 1) * ET_HOUR;
  while (dark(flip) === night) flip += ET_HOUR;
  const pots = LUNULE_POTS[key], P = d.pot && lunulePots(d.pot, now);
  const potLine = (p) => `<b>${p.side === "n" ? "Nord" : "Sud"}</b> · ${esc(pots[p.side][0])} <span class="muted small">(${lunulePos(pots[p.side][1], pots[p.side][2])})</span>`;
  const tower = lunuleTower(d), [towerName, towerNeed] = LUNULE_TOWER[key];
  const left = d.enter ? d.enter + LUNULE_STAY - now : 0;
  const row = ([id, , name, boss, weak, x, y, mob]) => {
    const on = sync?.ces[id]?.alive ? sync.ces[id].spawn : 0;
    const pop = on ? 0 : pops[id], wait = pop ? pop + (mob ? LUNULE_MOB : LUNULE_AUTO) - now : 0;
    return `<tr class="${wait > 0 ? "eu-dead" : on ? "eu-open" : ""}">
      <td><b>${esc(name)}</b>
        <div class="muted small">${esc(boss)} · ${lunulePos(x, y)}${weak ? ` · ${lunuleWeak(weak)}` : ""}</div>
        <div class="small ${mob ? "eu-cond" : "muted"}">${mob ? `Apparaît en tuant : ${esc(mob)}` : "Apparaît toute seule"}</div></td>
      <td>${on ? `<span class="tag ok">🔥 en cours</span><div class="muted small">depuis ${hhmm(on)}</div>` : wait > 0 ? `<span class="tag">revient dans ~${dur(wait)}</span>` : `<span class="tag ok">peut apparaître</span>`}
        ${pop ? `<div class="muted small">faite à ${hhmm(pop)}</div>` : ""}</td>
      <td class="eu-actions">${sync ? (!canEdit ? "" : on ? `<button class="ghost small" data-lu-send="dead:${id}" title="Elle vient de finir : prévient tout le groupe">Finie</button>`
        : `<button class="ghost small" data-lu-send="spawned:${id}" title="Elle vient d'apparaître : prévient tout le groupe">Apparue</button>`) : pop ? `<button class="ghost small" data-lu-reset="${id}" title="Effacer">✕</button>`
        : `<button class="ghost small" data-lu-pop="${id}" title="Elle vient d'être faite : lance le minuteur (${mob ? "1 h" : "2 h"})">Fait !</button>`}</td></tr>`;
  };
  return `<div class="bz-page"><p class="lu-links"><a class="ghost small" href="${OCCULT_TRACKER}" target="_blank" rel="noopener">Site Occult Tracker ↗</a>
      <a class="ghost small" href="${XIV_SHINIES}" target="_blank" rel="noopener">Site XIV Shinies ↗</a></p>
    ${picCards(Object.entries(LUNULE_ZONES).map(([k, z]) => [k, z.name, PIC_LUNULE[k]]), "lu-zone", key, { label: "Zones", off: sync ? "Zone du tracker suivi" : "" })}
    <div class="picker-row ocean-bar">
      ${lunuleState.follow ? "" : `<button class="ghost small" id="luClear" title="Tout remettre à zéro pour cette île">🔄 Nouvelle instance</button>`}
    </div>
    ${luSyncHtml()}
    <div class="eu-top">
      <div class="panel eu-card"><div class="muted small">Heure d'Eorzéa</div>
        <div class="ocean-big"><span data-lu-clock>${etClock(now)}</span> ${night ? "🌙" : "☀️"}</div>
        <div class="muted small">Monstres de nuit (22 h à 4 h) : ${night ? `encore ${dur(flip - now)}` : `dans ${dur(flip - now)}`}</div></div>
      <div class="panel eu-card"><div class="muted small">Météo</div>
        <div class="ocean-big">${wName(cur)}</div>
        <div class="muted small">change dans ${dur(curEnd - now)}</div></div>
      <div class="panel eu-card eu-special"><div class="muted small">Monstres qui dépendent de la météo</div>
        ${LUNULE_WEATHER_MOBS.map(([w, mob]) => { const n = nextWeather(zone, w, now);
          return `<div>${wName(w)} (${mob}) : ${n ? (n.open ? `<b class="ok-text">maintenant</b> (encore ${dur(n.end - now)})` : `dans ${dur(n.start - now)}`) : "—"}</div>`; }).join("")}</div>
    </div>
    <div class="panel"><div class="muted small">Prévisions</div>
      <div class="eu-forecast">${forecast.map((f) => `<div><div class="muted small">${hhmm(f.t)}</div>
        <div class="eu-w">${WEATHER_ICON[f.w] || ""}</div><div class="small">${esc(EUREKA_WEATHER_FR[f.w] || f.w)}</div></div>`).join("")}</div></div>
    <div class="eu-top lu-top">
      <div class="panel eu-card"><div class="muted small">🏺 Pots (aléas)</div>
        ${P ? `<div class="ocean-big">dans ${dur(P.next.t - now)}</div><div>${hhmm(P.next.t)} : ${potLine(P.next)}</div>
            <div class="muted small">puis ${hhmm(P.after.t)} côté ${P.after.side === "n" ? "nord" : "sud"} · dernier : ${hhmm(P.last.t)} côté ${P.last.side === "n" ? "nord" : "sud"}</div>`
          : `<div class="muted small">${sync ? "Pas encore de pot noté sur ce tracker." : "Quand un pot apparaît, indique son côté : l'appli calcule les suivants."}</div>`}
        ${sync && !canEdit ? "" : `<div class="bz-open"><span class="muted small">Vient d'apparaître :</span>
          ${["n", "s"].map((x) => `<button class="ghost small" ${sync ? `data-lu-send="spawned:${pots[x][3]}"` : `data-lu-pot="${x}"`}>${x === "n" ? "Nord" : "Sud"}</button>`).join("")}</div>`}</div>
      <div class="panel eu-card"><div class="muted small">🗼 ${esc(towerName)}</div>
        ${!tower ? `<div class="muted small">${sync ? "Pas encore de tour notée sur ce tracker." : "Indique l'ouverture de l'instance ou la fin de la dernière tour."}</div>`
          : tower.open ? `<div class="ocean-big ok-text">en cours</div><div class="muted small">${tower.why}</div>` : `${tower.t > now ? `<div class="ocean-big">dans ~${dur(tower.t - now)}</div><div class="muted small">vers ${hhmm(tower.t)} · ${tower.why}</div>`
            : `<div class="ocean-big ok-text">peut s'ouvrir maintenant</div><div class="muted small">${tower.why}</div>`}`}
        <div class="muted small">Elle s'ouvre avec la météo ✨ Mirages. ${towerNeed}</div>
        ${sync ? (!canEdit ? "" : `<div class="bz-open"><button class="ghost small" data-lu-send="${tower?.open ? "dead" : "spawned"}:${LUNULE_TOWER_ID[key]}">${tower?.open ? "La tour vient de finir" : "La tour vient de s'ouvrir"}</button></div>`)
        : `<div class="bz-open"><button class="ghost small" data-lu-set="open">L'instance vient d'ouvrir</button>
          <button class="ghost small" data-lu-set="towerEnd">La tour vient de finir</button>
          ${d.towerEnd ? `<button class="ghost small" id="luFate" title="Chaque aléa réussi avance la tour de 1 min">+1 aléa fait</button>` : ""}</div>`}</div>
      <div class="panel eu-card"><div class="muted small">⏳ Ton temps dans l'instance</div>
        ${d.enter ? (left > 0 ? `<div class="ocean-big">encore ${dur(left)}</div><div class="muted small">entrée à ${hhmm(d.enter)}, sortie vers ${hhmm(d.enter + LUNULE_STAY)}</div>`
            : `<div class="ocean-big">terminé</div><div class="muted small">entrée à ${hhmm(d.enter)}</div>`)
          : `<div class="muted small">Tu peux rester 3 h (sans compter les prolongations).</div>`}
        <div class="bz-open"><button class="ghost small" data-lu-set="enter">J'entre maintenant</button></div></div>
    </div>
    <div class="panel"><table class="ocean-table eu-table">
      <thead><tr><th>Rencontre critique</th><th>État</th><th></th></tr></thead>
      <tbody>${LUNULE_CES.filter((c) => c[1] === key).map(row).join("")}</tbody></table></div>
    ${sync ? LUNULE_FATES.filter((f) => sync.fates[f[0]]?.alive).map((f) => `<div class="panel">⚔️ Aléa en cours : <b>${esc(f[2])}</b> <span class="muted small">${lunulePos(f[5], f[6])} · depuis ${hhmm(sync.fates[f[0]].spawn)}</span></div>`).join("") : ""}
    <details class="panel" id="luFates" ${lunuleState.fates ? "open" : ""}><summary><b>Les autres aléas de l'île</b> <span class="muted small">boss, faiblesse et position</span></summary>
      <table class="ocean-table"><tbody>${LUNULE_FATES.filter((f) => f[1] === key).map(([, , name, boss, weak, x, y]) =>
        `<tr><td><b>${esc(name)}</b><div class="muted small">${esc(boss)} · ${lunuleWeak(weak)}</div></td><td class="muted small">${lunulePos(x, y)}</td></tr>`).join("")}</tbody></table></details>
    <p class="muted small">${sync ? "Une rencontre finie peut revenir après : environ 2 h" : "« Fait ! » lance le minuteur : environ 2 h"} pour une rencontre qui vient toute seule, 1 h pour celles qu'on déclenche en tuant des monstres.
      Ces temps sont des minimums, ils viennent du wiki Console Games. ${sync ? "Heures du tracker partagé (tracker.xivstats.com). Le mot de passe est gardé sur cet appareil et envoyé seulement au serveur de ce site." : "Les minuteurs sont gardés sur cet appareil : pour partager avec ton groupe, suis un tracker du site."}
      Les faiblesses comptent seulement pour les actions des jobs fantômes. Pendant les Mirages, la météo prévue est remplacée.</p></div>`;
}
function bindLunule($tab) {
  if (lunuleState.view === "jobs") return bindFantome($tab);
  if (lunuleState.view === "points") return bindPoints($tab);
  const upd = (fn) => { const d = lunuleData(); fn(d); lunuleSave(d); renderTab(); };
  const on = (sel, fn) => $tab.querySelectorAll(sel).forEach((b) => b.addEventListener("click", () => fn(b)));
  on("[data-lu-zone]", (b) => { lunuleState.zone = b.dataset.luZone; localStorage.setItem("lunuleZone", lunuleState.zone); renderTab(); });
  on("[data-lu-pop]", (b) => upd((d) => { (d.pops ||= {})[b.dataset.luPop] = Date.now(); }));
  on("[data-lu-reset]", (b) => upd((d) => { delete (d.pops || {})[b.dataset.luReset]; }));
  on("[data-lu-pot]", (b) => upd((d) => { d.pot = { t: Date.now(), side: b.dataset.luPot }; }));
  on("[data-lu-set]", (b) => upd((d) => {
    const k = b.dataset.luSet;
    d[k] = Date.now();
    if (k === "towerEnd") d.fates = 0;
    if (k === "open") { delete d.towerEnd; delete d.fates; }
  }));
  on("#luFate", () => upd((d) => { d.fates = (d.fates || 0) + 1; }));
  on("#luClear", () => {
    if (confirm(`Remettre à zéro ${LUNULE_ZONES[lunuleState.zone].name} (tous les minuteurs) ?`)) { localStorage.removeItem("lunule:" + lunuleState.zone); renderTab(); }
  });
  // Suivi d'un tracker du site
  const follow = (v) => {
    const id = luParseId(v);
    if (!/^[A-Za-z0-9_-]{4,32}$/.test(id) || /^(new|list)$/.test(id)) { alert("ID de tracker invalide. Colle l'ID ou le lien du tracker."); return; }
    Object.assign(lunuleState, { follow: id, inst: null, instErr: "", lastFetch: 0, draft: "", draftFocus: false, writeMsg: "" });
    localStorage.setItem("lunuleFollow", id); renderTab();
  };
  on("#luGo", () => follow(document.getElementById("luId").value));
  on("[data-lu-follow]", (b) => follow(b.dataset.luFollow));
  on("#luRefresh", luFetchList);
  document.getElementById("luDc")?.addEventListener("change", (e) => { lunuleState.dc = +e.target.value; localStorage.setItem("lunuleDc", e.target.value); luFetchList(); renderTab(); });
  const $id = document.getElementById("luId");
  if ($id) { // garde ce qui est tapé quand la page se rafraîchit toute seule
    $id.value = lunuleState.draft || "";
    if (lunuleState.draftFocus) { $id.focus(); $id.setSelectionRange($id.value.length, $id.value.length); }
    $id.addEventListener("input", () => { lunuleState.draft = $id.value; });
    $id.addEventListener("focus", () => { lunuleState.draftFocus = true; });
    $id.addEventListener("blur", () => { lunuleState.draftFocus = false; });
    $id.addEventListener("keydown", (e) => { if (e.key === "Enter") follow(e.target.value); });
  }
  on("[data-lu-unfollow]", () => {
    Object.assign(lunuleState, { follow: "", inst: null, instErr: "", writeMsg: "", list: null, zone: localStorage.getItem("lunuleZone") === "nord" ? "nord" : "sud" });
    localStorage.removeItem("lunuleFollow"); renderTab();
  });
  const say = (msg, err) => { lunuleState.writeMsg = msg; lunuleState.writeErr = !!err; renderTab(); };
  const unlock = async () => {
    const pw = document.getElementById("luPw").value.trim(), id = lunuleState.follow, b = document.getElementById("luUnlock");
    if (!pw || b.disabled) return;
    b.disabled = true; b.textContent = "Vérification…";
    try { await luPost("unlock", { password: pw }); localStorage.setItem("lunulePw:" + id, pw); say("Mot de passe accepté par le site."); }
    catch (e) { say(e.message, true); }
  };
  on("#luUnlock", unlock);
  document.getElementById("luPw")?.addEventListener("keydown", (e) => { if (e.key === "Enter") unlock(); });
  on("[data-lu-lock]", () => { localStorage.removeItem("lunulePw:" + lunuleState.follow); say(""); });
  on("[data-lu-send]", async (b) => {
    const [kind, fate] = b.dataset.luSend.split(":");
    b.disabled = true; b.textContent = "…";
    try { await luPost(kind, { password: luPw(), fate: +fate }); await luFetchInstance(); say("Envoyé au tracker."); }
    catch (e) {
      if (e.status === 403) localStorage.removeItem("lunulePw:" + lunuleState.follow); // mot de passe changé sur le site
      say(e.message, true);
    }
  });
  if (lunuleState.follow && !lunuleState.inst && Date.now() - lunuleState.lastFetch > 5e3) luFetchInstance();
  document.getElementById("luFates")?.addEventListener("toggle", (e) => { lunuleState.fates = e.target.open; });
  clearInterval(lunuleTimer);
  lunuleTimer = setInterval(() => {
    const $c = document.querySelector("[data-lu-clock]");
    if (!$c) return clearInterval(lunuleTimer);
    $c.textContent = etClock(Date.now());
    if (lunuleState.follow && Date.now() - lunuleState.lastFetch >= 10e3) luFetchInstance(); // tracker suivi : toutes les 10 s
    if (++lunuleTicks % 12 === 0 && !luTyping()) renderTab(); // toutes les minutes : météo et minuteurs
  }, 5e3);
}

/* ---------- Bozja : tracker local des CE (aucun site de suivi n'existe pour Bozja) ---------- */
// [id, zone (sud = Front sud, zad = Zadnor), type (2 = duel, 4 = grand assaut), nom, description, ennemis, joueurs max] — données du jeu via XIVAPI
const BOZJA_CES = [
  [1,"sud",1,"Grandeur et pestilence","L'infâme Clarricie a libéré un monstre fait de putréfaction végétale sur le champ de bataille. Abattez cette horreur de Peeriefool avant que sa pestilence ne mette toutes vos troupes hors d'état de combattre.","Bêtes de guerre",48],
  [2,"sud",1,"Le chien des enfers","Les mages impériaux sèment le chaos sur le front et ont invoqué le féroce Canis Dirus, chien tricéphale enragé. Empêchez-le de faire des ravages parmi les rangs de la résistance.","Incantateurs",48],
  [3,"sud",1,"Vigile de feu","Une version améliorée du scorpion magitek piloté par Dabog sème la terreur sur le champ de bataille. Détruisez Vigile.","Infanterie mécanisée",48],
  [4,"sud",2,"Force divine","Dabog joue sa carte maîtresse en utilisant l'armure volante magitek Gabriel. Détruisez cette menace aérienne avant qu'elle ne décime les troupes.","Combat singulier",1],
  [5,"sud",1,"Les ailes noires de la mort","Les dresseurs impériaux ont décidément plus d'une créature cauchemardesque dans leur poche. Akbaba, l'oiseau de mauvais augure, sème la panique sur le champ de bataille. Il vous faut l'arrêter à tout prix.","Bêtes de guerre",48],
  [6,"sud",1,"Menace spectrale","Alors que Llofii est parvenue à s'échapper avec son monocéros, les Impériaux ont lancé un terrible ennemi à sa poursuite : Spartoi, le spectre enragé. Abattez-le pour aider l'invocatrice à fuir.","Morts-vivants",48],
  [7,"sud",1,"Une ruée en rouge","Une horde de chocobos rouges a fait irruption sur le front sud ! Empêchez la meute de faire trop de dégâts en abattant son chef, Comète rouge !","Bêtes de guerre",48],
  [8,"sud",2,"Le Roi bestial","Lyon, le commandant de la cohorte bestiale vous défie en combat singulier ! Remportez la victoire contre ce redoutable ennemi pour apporter un avantage décisif à la résistance bozjienne.","Combat singulier",1],
  [9,"sud",3,"Brasier de guerre","Les pyromanciens de la centurie des tisons ont déployé des pyrobolos qui réduisent le champ de bataille en cendres. À vous de les arrêter !","Incantateurs",24],
  [10,"sud",1,"Les fusils du patriote","Les Impériaux ont fait appel à une de leurs plus infâmes créations technologiques pour défendre leur position. Détruisez la machine magitek Patriote afin de repousser les Garlemaldais !","Infanterie mécanisée",48],
  [11,"sud",1,"L'œil du malin","La cohorte des incantateurs a invoqué Éale, un monstre au regard démoniaque, sur le champ de bataille. Abattez cette créature avant qu'elle ne fasse des ravages !","Incantateurs",24],
  [12,"sud",2,"L'envol du phénix","Le plus terrible des pyromanciens de la 4e légion sévit sur le champ de bataille. Affrontrez Sartauvoir le fer rouge pour enfin mettre un terme à ses exactions !","Combat singulier",1],
  [13,"sud",1,"Le guerrier de métal","Sicinius, l'ingénieur magitek, a déployé une de ses nouvelles créations sur le front : Dáinsleif. Mettez ce monstre de métal en pièces !","Infanterie mécanisée",48],
  [14,"sud",1,"Le soulèvement des machines","Sicinius continue de vous mettre des bâtons dans les roues avec ses créations mécaniques. Sa dernière trouvaille a été de restaurer une arme antique. Elle sème maintenant la panique sur le champ de bataille. À vous d'arrêter ce colosse de métal !","Infanterie mécanisée",48],
  [15,"sud",1,"Le mastodonte enragé","La cohorte bestiale est parvenue à l'aide de potions extraordinaires à faire revenir le terrible mastodonte Chlevnik d'entre les morts. Empêchez-le de décimer vos rangs avec ses puissantes cornes !","Morts-vivants",48],
  [16,"sud",4,"Assaut sur Castrum Lacus Litore","L'heure est enfin venue de capturer Castrum Lacus Litore, base militaire des Impériaux et point névralgique du Front sud de Bozja. Avec vos camarades résistants à vos côtés, rien ne pourra vous arrêter !","Groupe hétéroclite",48],
  [17,"zad",3,"Zirnitrop","La centurie des invocateurs tente une poussée à grand renfort de familiers. Éliminez-les, eux et ces zirnitra qu'ils semblent adorer tant.","Incantateurs",48],
  [18,"zad",1,"On arrête le progrès","L'Escarre semble être le successeur des plongeurs infernaux. Faites-en un amas de tôles froissées, histoire que la 4e légion abandonne pour de bon le développement de ces machines de mort.","Infanterie mécanisée",48],
  [19,"zad",2,"Dabog l'hyper-renforcé","La cohorte d'infanterie mécanisée emploie des soldats entre homme et machine, mais Dabog ne semble plus rentrer dans l'une ou l'autre catégorie. Abattez le monstre qu'il est devenu.","Combat singulier",1],
  [20,"zad",1,"Le Sycophante","Un prêtre magitek de la 4e légion a utilisé une auralithe sacrée et s'est sacrifié pour invoquer une créature mythique. Envoyez Shemhazai dans l'au-delà puisqu'il tient tant à contrôler les âmes outre-tombe.","Prêtres magitek",48],
  [21,"zad",1,"C'est dans ma nature","Les dresseurs de la 4e légion ont à leur disposition une véritable ménagerie. Preuve en est, ce scorpion mythique qu'ils ont capturé dans L'Escarre, un arachnide aussi inaccueillant que son lieu d'origine.","Bêtes de guerre",48],
  [22,"zad",3,"Un cavalier qui surgit hors de la nuit","Les renforts de la 4e légion sont arrivés, et avec eux, des armures magitek autonomes. Mais peut-être devrait-on donc parler d'armes, ou même d'autre chose en ce qui concerne leur commandant. Désarçonnez tous ces cavaliers.","Cavalerie magitek",48],
  [23,"zad",2,"Mener par l'exemple","Le commandant du détachement chargé de prendre Bozja, Menenius en personne, vous a jeté le gant. Relevez-le, et montrez-lui que la résistance ne s'avouera jamais vaincue.","Combat singulier",1],
  [24,"zad",1,"Le Roi des cendres","Un invocateur assoiffé de sang a appelé Hanbi. Ne lui en offrez pas une goutte et offrez à ce soi-disant roi ses propres cendres.","Incantateurs",48],
  [25,"zad",1,"Et n'y Hród'viens plus !","Les mages de la 4e légion ont et continuent encore de payer un cher tribut d'éther pour invoquer ce loup de glace. Malheureusement pour eux, un brasier assez chaud pour le faire fondre brûle en vous. Abattez Hródvitnir.","Incantateurs",48],
  [26,"zad",1,"Le Titan","Un prêtre magitek de la 4e légion a utilisé une auralithe sacrée et s'est sacrifié pour invoquer une créature mythique. Bélias a déjà fait son temps au Phare de Ridorana. Vainquez-le.","Prêtres magitek",48],
  [27,"zad",3,"Réusinage de code","Sicinius, l'ingénieur en chef de la 4e légion, teste de nouvelles armes magitek sur le champ de bataille. Envoyez-les toutes à la casse, et montrez à leur créateur ce que la simple huile de coude peut accomplir.","Infanterie mécanisée",48],
  [28,"zad",1,"Oiseau d'enfer","Les dresseurs ornithologues de la cohorte bestiale ont sorti le grand jeu avec cet alkonost. Volez-lui dans les plumes.","Bêtes de guerre",48],
  [29,"zad",1,"Le Grand Ordonnateur","Un prêtre magitek de la 4e légion a utilisé une auralithe sacrée et s'est sacrifié pour invoquer une créature mythique. Heureusement, Hashmal ne vous impressionne plus avec ses petites tours. Vainquez-le.","Prêtres magitek",48],
  [30,"zad",1,"Écaillage en règle","Les invocateurs de la 4e légion ont cette fois fait appel à Ayida, le serpent arc-en-ciel aussi magnifique que mortel. La plupart tremblent devant lui, mais à vos yeux ce n'est qu'un Léviathan modèle réduit à abattre.","Incantateurs",48],
  [31,"zad",2,"La revanche de Lyon","Lyon n'a pas bien digéré sa défaite à Castrum Lacus Litore et a bien l'intention de réaffirmer sa supériorité. Quelqu'un aura-t-il assez de courage et de pugnacité pour dompter le Roi bestial ?","Combat singulier",1],
  [32,"zad",4,"Assaut sur le Dalriada","Les moteurs du Dalriada ont calé, le rendant à la merci d'un assaut au sol. Rejoignez vos camarades de la résistance et menez un ultime assaut contre les forces de la 4e légion pour les bouter hors de Bozja !","Groupe hétéroclite",48]
];
// Réapparition d'un CE : environ 1 h (approximatif, d'après les guides).
// Grand assaut : 1 h après l'ouverture de l'instance, puis toutes les 90 min après le début du précédent.
const BOZJA_RESPAWN = 60 * 60e3, BOZJA_BIG_FIRST = 60 * 60e3, BOZJA_BIG_EVERY = 90 * 60e3;
const BOZJA_ZONES = { sud: "Front sud de Bozja", zad: "Zadnor" };
const bozjaState = { zone: localStorage.getItem("bozjaZone") || "sud", view: localStorage.getItem("bozjaView") === "actions" ? "actions" : "ce" };
const KMIWL = "https://ffxiv.kmiwl.de/bozja/";
const KMIWL_FR = KMIWL + "?a=1LNgh9gSCrLvePRyNhZ"; // état de départ, site en français
let bozjaTimer = null;
const bozjaData = () => JSON.parse(localStorage.getItem("bozja:" + bozjaState.zone) || "{}");
const bozjaSave = (d) => localStorage.setItem("bozja:" + bozjaState.zone, JSON.stringify(d));
const hhmm = (t) => new Date(t).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

function bozjaHtml() {
  if (bozjaState.view === "actions") return `<div class="bz-page">${lostHtml()}</div>`;
  return bozjaCeHtml();
}
function bozjaCeHtml() {
  const zone = BOZJA_ZONES[bozjaState.zone] ? bozjaState.zone : "sud";
  const d = bozjaData(), pops = d.pops || {}, now = Date.now();
  const ces = BOZJA_CES.filter((c) => c[1] === zone);
  const big = ces.find((c) => c[2] === 4), normal = ces.filter((c) => c[2] !== 4).sort((a, b) => ceChain(a[0]).order - ceChain(b[0]).order);
  // Prochain grand assaut
  let bigText = `<span class="muted small">Indique quand l'instance a ouvert pour avoir le minuteur.</span>`;
  const nextBig = d.lastBig ? d.lastBig + BOZJA_BIG_EVERY : d.open ? d.open + BOZJA_BIG_FIRST : null;
  if (nextBig) bigText = nextBig > now
    ? `<div class="ocean-big">dans ${dur(nextBig - now)}</div><div class="muted small">vers ${hhmm(nextBig)} · ${d.lastBig ? `90 min après le dernier (${hhmm(d.lastBig)})` : `1 h après l'ouverture (${hhmm(d.open)})`}</div>`
    : `<div class="ocean-big ok-text">peut apparaître maintenant</div><div class="muted small">depuis ${hhmm(nextBig)} (il faut aussi assez de joueurs dans l'instance)</div>`;
  const row = (c) => {
    const [id, , type, name, desc, enemies, max] = c;
    const pop = pops[id], left = pop ? pop + BOZJA_RESPAWN - now : 0;
    const status = left > 0 ? `<span class="tag">revient dans ~${dur(left)}</span>` : `<span class="tag ok">peut apparaître</span>`;
    return `<tr class="${left > 0 ? "eu-dead" : ""}">
      <td><b>${esc(name)}</b> ${type === 2 ? `<span class="tag">⚔️ duel</span>` : ""}
        <div class="muted small">${esc(enemies)}${type !== 2 ? ` · ${max} joueurs max` : " · 1 joueur"}</div>${ceChainHtml(id)}
        <details class="bz-desc"><summary class="muted small">Description</summary><div class="small">${esc(desc)}</div></details></td>
      <td>${status}${pop ? `<div class="muted small">fait à ${hhmm(pop)}</div>` : ""}</td>
      <td class="eu-actions">${pop ? `<button class="ghost small" data-bz-reset="${id}" title="Effacer">✕</button>`
        : `<button class="ghost small" data-bz-pop="${id}" title="Il vient d'apparaître ou d'être fait : lance le minuteur d'environ 1 h">Fait !</button>`}</td>
    </tr>`;
  };
  return `<div class="bz-page">${picCards(Object.entries(BOZJA_ZONES).map(([k, n]) => [k, n, PIC_BOZJA[k]]), "bz-zone", zone, { label: "Zones" })}
    <div class="picker-row ocean-bar">
      <button class="ghost small" id="bzClear" title="Nouvelle instance : tout remettre à zéro">🔄 Nouvelle instance</button>
    </div>
    <div class="eu-top bz-top">
      <div class="panel eu-card"><div class="muted small">Instance</div>
        ${d.open ? `<div class="ocean-big">ouverte à ${hhmm(d.open)}</div><div class="muted small">il y a ${dur(now - d.open)}</div>`
          : `<div class="muted small">Pas encore indiquée.</div>`}
        <div class="bz-open"><button class="ghost small" data-bz-open="0">Elle vient d'ouvrir</button>
          <span class="muted small">ou il y a</span><input id="bzAgo" type="number" min="0" max="600" placeholder="min"><button class="ghost small" id="bzAgoGo">OK</button></div></div>
      <div class="panel eu-card"><div class="muted small">🏰 ${esc(big ? big[3] : "Grand assaut")}</div>${bigText}
        <div class="bz-open"><button class="ghost small" id="bzBig">Il vient de commencer</button>
          ${d.lastBig ? `<button class="linkish small" id="bzBigUndo">annuler</button>` : ""}</div></div>
    </div>
    <div class="panel"><table class="ocean-table eu-table">
      <thead><tr><th>Engagement critique</th><th>État</th><th></th></tr></thead>
      <tbody>${normal.map(row).join("")}</tbody></table></div>
    <p class="muted small">Tracker gardé sur cet appareil (il n'existe pas de site partagé pour Bozja). Les durées sont approximatives :
      un CE revient en général environ 1 h après ; le grand assaut 1 h après l'ouverture de l'instance puis toutes les 90 min,
      s'il y a assez de joueurs. Noms et descriptions : données du jeu ; enchaînements 🧭 : tracker de xivcat.</p></div>`;
}
function bindBozja($tab) {
  if (bozjaState.view === "actions") return bindLost($tab);
  const upd = (fn) => { const d = bozjaData(); fn(d); bozjaSave(d); renderTab(); };
  $tab.querySelectorAll("[data-bz-zone]").forEach((b) => b.addEventListener("click", () => {
    bozjaState.zone = b.dataset.bzZone; localStorage.setItem("bozjaZone", bozjaState.zone); renderTab();
  }));
  $tab.querySelectorAll("[data-bz-pop]").forEach((b) => b.addEventListener("click", () => upd((d) => { (d.pops ||= {})[b.dataset.bzPop] = Date.now(); })));
  $tab.querySelectorAll("[data-bz-reset]").forEach((b) => b.addEventListener("click", () => upd((d) => { delete (d.pops || {})[b.dataset.bzReset]; })));
  $tab.querySelector("[data-bz-open]")?.addEventListener("click", () => upd((d) => { d.open = Date.now(); delete d.lastBig; }));
  const ago = () => { const m = +document.getElementById("bzAgo").value; if (m >= 0 && m <= 600 && document.getElementById("bzAgo").value !== "") upd((d) => { d.open = Date.now() - m * 60e3; delete d.lastBig; }); };
  document.getElementById("bzAgoGo")?.addEventListener("click", ago);
  document.getElementById("bzAgo")?.addEventListener("keydown", (e) => { if (e.key === "Enter") ago(); });
  document.getElementById("bzBig")?.addEventListener("click", () => upd((d) => { d.prevBig = d.lastBig || null; d.lastBig = Date.now(); }));
  document.getElementById("bzBigUndo")?.addEventListener("click", () => upd((d) => { d.prevBig ? (d.lastBig = d.prevBig) : delete d.lastBig; delete d.prevBig; }));
  document.getElementById("bzClear")?.addEventListener("click", () => {
    if (confirm(`Remettre à zéro ${BOZJA_ZONES[bozjaState.zone]} (heure d'ouverture et tous les minuteurs) ?`)) { localStorage.removeItem("bozja:" + bozjaState.zone); renderTab(); }
  });
  clearInterval(bozjaTimer);
  bozjaTimer = setInterval(() => {
    if (!document.querySelector("[data-bz-zone]")) return clearInterval(bozjaTimer);
    if (!document.activeElement?.matches?.("#bzAgo")) renderTab(); // minuteurs à jour chaque minute
  }, 60e3);
}

/* ---------- lynn.pet (cartes, actions, farm) : sous Eureka, Bozja et Lunule ----------
   Rendu hors de #tab pour que les rafraîchissements des minuteurs ne rechargent pas le site affiché. */
const LYNN = "https://lynn.pet";
const LYNN_TOOLS = {
  eureka: [["/eureka/loadout", "Loadouts Eureka"], ["/eureka/logos", "Actions Logos"], ["/map/hydatos", "Carte des portails BA"], ["/ba", "Loadouts BA"], ["/weather-finder", "Chercheur de météo"]],
  bozja: [["/map/bsf", "Carte du Front sud"], ["/bozja/lostaction", "Infos actions perdues"], ["/forecast/fragments", "Horaires de farm des fragments"], ["/drs/holster", "Holsters DRS"]],
  lunule: [["/map/northhorn", "Carte de Lunule"], ["/occult/phantomjob", "Jobs fantômes"], ["/occult/guide", "Guide Lunule"]],
};
let lynnKey = "";
function renderLynn() {
  const $x = document.getElementById("tabExtra");
  if (!$x) return;
  const zone = curTool(), tools = LYNN_TOOLS[zone];
  const saved = tools && localStorage.getItem("lynn:" + zone), open = tools?.some(([p]) => p === saved) ? saved : null;
  const key = tools ? zone + "|" + (open || "") : "";
  if (key === lynnKey && (!key || $x.childElementCount)) return; // rien n'a changé : on ne touche pas au site affiché
  lynnKey = key;
  if (!tools) { $x.innerHTML = ""; return; }
  $x.innerHTML = `<div class="panel lynn-box">
    <h3>🧭 Outils lynn.pet <span class="muted small">(en anglais, site de Lynn Kaneko)</span></h3>
    <div class="lynn-btns">${tools.map(([p, l]) => `<button class="ghost small ${open === p ? "active" : ""}" data-lynn="${p}">${l}</button>`).join("")}
      ${open ? `<button class="ghost small" data-lynn="">✕ Fermer</button>` : ""}
      <a class="ghost small" href="${LYNN}${open || ""}" target="_blank" rel="noopener">Ouvrir dans un onglet ↗</a></div>
    ${open ? `<iframe class="lunule-frame" src="${LYNN}${open}" referrerpolicy="no-referrer" title="lynn.pet"></iframe>` : ""}
  </div>`;
  $x.querySelectorAll("[data-lynn]").forEach((b) => b.addEventListener("click", () => {
    b.dataset.lynn ? localStorage.setItem("lynn:" + zone, b.dataset.lynn) : localStorage.removeItem("lynn:" + zone);
    renderLynn();
    if (b.dataset.lynn) $x.querySelector("iframe")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }));
}

/* ---------- Sous-marins de compagnie : pages de subs.js, avec un lien vers le site de girin ---------- */
const SUBS = "https://submarine.girin.dev";
const subsHtml = () => siteLink(SUBS + "/fr/", "de girin") + subsAppHtml();
const bindSubs = ($tab) => bindSubsApp($tab);

/* ---------- Logement : terrains libres sur le monde du personnage (PaissaDB, API publique) ---------- */
const PAISSA = "https://paissadb.zhu.codes";
const HOUSING_FR = { "Mist": "Brumée", "The Lavender Beds": "Lavandière", "The Goblet": "La Coupe", "Shirogane": "Shirogane", "Empyreum": "Empyrée" };
const PLOT_SIZE = ["S", "M", "L"];
const housing = { world: null, data: null, err: null, loading: false, at: 0, size: "all", who: "all" };
async function loadHousing() {
  const name = (state.char?.world || "").split(/\s|\[/)[0];
  housing.loading = true; housing.err = null;
  try {
    const worlds = await getJson(`${PAISSA}/worlds`);
    const w = worlds.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!w) throw new Error(`Monde « ${name} » introuvable sur PaissaDB.`);
    housing.world = w;
    housing.data = await getJson(`${PAISSA}/worlds/${w.id}`);
    housing.at = Date.now();
  } catch (e) { housing.err = e.message; }
  housing.loading = false;
  if (state.tab === "activities" && state.activity === "housing") renderTab();
}
function housingHtml() {
  if (!housing.data && !housing.loading && !housing.err) loadHousing();
  if (housing.loading && !housing.data) return `<p class="loading">Lecture de PaissaDB…</p>`;
  if (housing.err) return `<p class="error">${esc(housing.err)}</p><p><button class="ghost small" id="hsReload">Réessayer</button></p>`;
  const d = housing.data;
  // Système d'achat : 1 = loterie, 2 = compagnies libres, 4 = particuliers. Phase : 1 = inscriptions, 2 = résultats, 3 = indisponible.
  const okWho = (p) => housing.who === "all" || (housing.who === "fc" ? p.purchase_system & 2 : p.purchase_system & 4);
  const okSize = (p) => housing.size === "all" || String(p.size) === housing.size;
  // Une phase dont la date de fin est passée n'est plus fiable (comme sur PaissaDB : « Missing Placard Data »)
  const fresh = (p) => p.lotto_phase != null && p.lotto_phase_until * 1000 > Date.now();
  const plots = d.districts.flatMap((x) => x.open_plots.map((p) => ({ ...p, district: HOUSING_FR[x.name] || x.name, _fresh: fresh(p) }))).filter((p) => okWho(p) && okSize(p));
  const bySize = (list, s) => list.filter((p) => p.size === s).length;
  const phase = (p) => !p._fresh ? `<span class="tag">pas à jour</span>` : p.lotto_phase === 1 ? `<span class="tag ok">inscriptions jusqu'au ${new Date(p.lotto_phase_until * 1000).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>`
    : p.lotto_phase === 2 ? `<span class="tag">résultats</span>` : `<span class="tag no">indisponible</span>`;
  const who = (p) => [p.purchase_system & 2 ? "CL" : "", p.purchase_system & 4 ? "particulier" : ""].filter(Boolean).join(" ou ");
  const rank = (p) => !p._fresh ? 3 : p.lotto_phase === 1 ? 0 : p.lotto_phase === 2 ? 1 : 2; // inscriptions, résultats, indisponible, pas à jour
  const rows = [...plots].sort((a, b) => rank(a) - rank(b) || (a.lotto_entries ?? 999) - (b.lotto_entries ?? 999) || a.price - b.price).slice(0, 60);
  return `<div class="picker-row ocean-bar">
      <div class="muted small">🌍 ${esc(d.name)} · mis à jour à ${new Date(housing.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</div>
      <div class="lynn-btns"><button class="ghost small" id="hsReload">↻ Actualiser</button>
        <a class="ghost small" href="https://zhu.codes/paissa?world=${housing.world.id}" target="_blank" rel="noopener">Site PaissaDB ↗</a></div>
    </div>
    <div class="kpis">
      <div class="kpi"><b>${num(d.num_open_plots)}</b><span>terrains en vente</span></div>
      <div class="kpi"><b>${d.districts.flatMap((x) => x.open_plots).filter((p) => fresh(p) && p.lotto_phase === 1).length}</b><span>inscriptions ouvertes (sûr)</span></div>
      ${PLOT_SIZE.map((l, i) => `<div class="kpi"><b>${bySize(d.districts.flatMap((x) => x.open_plots), i)}</b><span>taille ${l}</span></div>`).join("")}
    </div>
    <div class="panel"><table class="hs-table">
      <thead><tr><th>Quartier</th><th>S</th><th>M</th><th>L</th><th>Total</th></tr></thead>
      <tbody>${d.districts.map((x) => `<tr><td><b>${esc(HOUSING_FR[x.name] || x.name)}</b></td>${[0, 1, 2].map((s) => `<td>${bySize(x.open_plots, s)}</td>`).join("")}<td>${x.num_open_plots}</td></tr>`).join("")}</tbody>
    </table></div>
    <div class="toolbar">
      <select id="hsSize"><option value="all">Toutes tailles</option>${PLOT_SIZE.map((l, i) => `<option value="${i}" ${housing.size === String(i) ? "selected" : ""}>Taille ${l}</option>`).join("")}</select>
      <select id="hsWho"><option value="all">Tout le monde</option><option value="me" ${housing.who === "me" ? "selected" : ""}>Particuliers</option><option value="fc" ${housing.who === "fc" ? "selected" : ""}>Compagnies libres</option></select>
    </div>
    <p class="muted small">${num(plots.length)} terrain(s) · d'abord ceux où on peut s'inscrire (le moins d'inscrits en premier), puis résultats, indisponibles et pas à jour${plots.length > 60 ? " (60 premiers)" : ""}.</p>
    <div class="panel hs-list">${rows.map((p) => `<div class="hs-plot">
        <b>${esc(p.district)}</b> · secteur ${p.ward_number + 1}, parcelle ${p.plot_number + 1} · <span class="tag">${PLOT_SIZE[p.size]}</span>
        <span class="muted small">${num(p.price)} gils · ${who(p)}</span>
        <div>${phase(p)} ${p._fresh && p.lotto_entries != null ? `<span class="muted small">${p.lotto_entries} inscrit(s)</span>` : ""}</div>
      </div>`).join("") || `<p class="muted">Aucun terrain pour ces filtres.</p>`}</div>
    <p class="muted small">Données PaissaDB, remontées par les joueurs qui ont le plugin PaissaHouse : certains terrains peuvent être « pas à jour ».</p>`;
}
function bindHousing($tab) {
  document.getElementById("hsReload")?.addEventListener("click", () => { housing.data = null; housing.err = null; loadHousing(); renderTab(); });
  document.getElementById("hsSize")?.addEventListener("change", (e) => { housing.size = e.target.value; renderTab(); });
  document.getElementById("hsWho")?.addEventListener("change", (e) => { housing.who = e.target.value; renderTab(); });
}

/* ---------- Pêche : océanique (natif) ou gros poissons (tools.js), avec un lien vers Carbuncle Plushy ---------- */
const FISH_TRACKER = "https://ff14fish.carbuncleplushy.com/";
function fishingHtml() {
  const v = localStorage.getItem("fishView") || "ocean";
  const seg = `<div class="picker-row"><div class="seg">
      <button class="${v === "ocean" ? "active" : ""}" data-fish-view="ocean">Pêche océanique</button>
      <button class="${v === "big" ? "active" : ""}" data-fish-view="big">Gros poissons</button></div></div>`;
  if (v !== "big") return seg + oceanHtml();
  return seg + bigFishHtml();
}
function bindFishing($tab) {
  $tab.querySelectorAll("[data-fish-view]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("fishView", b.dataset.fishView); renderTab(); }));
}

/* ---------- Teamcraft : liens vers le site (le simulateur de craft est dans craftui.js) ---------- */
const TEAMCRAFT = "https://ffxivteamcraft.com";
// Recherche Teamcraft dans un nouvel onglet
function openTeamcraft(query, type = "Item") {
  window.open(`${TEAMCRAFT}/search?type=${encodeURIComponent(type)}&query=${encodeURIComponent(query)}`, "_blank", "noopener");
}
// Boutons 🔨 sur l'équipement porté
document.addEventListener("click", (e) => { const b = e.target.closest("[data-tc-item]"); if (b) openTeamcraft(b.dataset.tcItem); });
/* ---------- Onglet Outils : les à-côtés du jeu, rangés par thème ---------- */
// Dans l'appli Android : pas de jeu installé à côté, donc ni modèles 3D ni lecture d'ACT
const PHONE = !!window.AppliAndroid;
const ACT_GROUPS = [
  ["objets", "🔎 Tous les objets", [["objets", "🔎 Tous les objets"]]],
  ["explo", "⚔️ Exploration", [["tresor", "💎 Cartes au trésor"], ["hunt", "🎯 Chasse"], ["pano", "🏞️ Panoramas"], ["quetes", "❗ Quêtes"]]],
  ["craft", "🎣 Récolte et artisanat", [["ocean", "🐟 Pêche"], ["clock", "⏰ Récolte"], ["sim", "🔨 Simulateur de craft"], ["artisanat", "🧰 Artisanat"], ["level", "📈 Leveling"]]],
  ["gils", "💰 Commerce et maison", [["market", "⚖️ Marché"], ["devises", "🪙 Devises"], ["retainer", "🛎️ Servants"], ["housing", "🏠 Logement"], ["subs", "🚢 Sous-marins"], ["chocobo", "🐤 Chocobo"]]],
  ["jeux", "🎲 Mini-jeux", [["khloe", "📔 Carnet de Khloé"], ["faux", "🦊 Touché-tourné"], ["cactpot", "🌵 Mini Cactpot"]]],
  ["modeles", "🧊 Modèles 3D", [["modeles", "🧊 Modèles 3D"]]],
  ["sites", "🔗 Sites utiles", [["sites", "🔗 Sites utiles"]]],
].filter(([k]) => !PHONE || k !== "modeles");
const ACTIVITIES = ACT_GROUPS.flatMap(([, , pages]) => pages);
// Sites pas refaits dans l'appli : simples liens. Les sites des outils refaits ont leur lien à côté de l'outil
const ACT_LINKS = [
  ["https://eorzeaworld.com/fr/homev", "Eorzea World", "Site communautaire FF14 en français."],
  ["https://www.akhmorning.com/allagan-studies/", "AkhMorning · Allagan Studies", "Données et mécaniques du jeu expliquées, en anglais."],
];
const actLinksHtml = () => `<div class="panel act-links">${ACT_LINKS.map(([u, l, t]) =>
  `<div><a class="ghost small" href="${u}" target="_blank" rel="noopener">${l} ↗</a><span class="muted small">${esc(t)}</span></div>`).join("")}</div>`;
function activitiesHtml() {
  if (navHub) return navHubHtml("activities");
  const cur = ACTIVITIES.some(([k]) => k === state.activity) ? state.activity : ACTIVITIES[0][0];
  state.activity = cur;
  return `${navBarHtml(toolGuideHtml(cur) + favBtn(cur) + alBtn())}${cur === "pano" ? panoHtml() : cur === "objets" ? objetsHtml() : cur === "modeles" ? modelesHtml() : cur === "quetes" ? qtHtml() : cur === "sites" ? actLinksHtml() : cur === "ocean" ? fishingHtml() : cur === "sim" ? craftHtml() : cur === "level" ? levelHtml() : cur === "devises" ? devisesHtml() : cur === "artisanat" ? artisanatHtml() : cur === "retainer" ? retainerHtml() : cur === "tresor" ? tresorHtml() : cur === "hunt" ? huntHtml() : cur === "subs" ? subsHtml() : cur === "market" ? marketHtml() : cur === "clock" ? recolteHtml() : cur === "chocobo" ? chocoboHtml() : cur === "cactpot" ? `<div class="panel">${cactpotHtml()}</div>` : cur === "khloe" ? `<div class="panel">${khloeHtml()}</div>` : cur === "faux" ? `<div class="panel"><p class="muted small">« Faux Hollows » en anglais.</p>${fauxHtml()}</div>` : cur === "housing" ? housingHtml() : ""}`;
}
function bindActivities($tab) {
  if (navHub) return;
  bindFav($tab); bindAlBtn($tab);
  if (state.activity === "pano") bindPano($tab);
  if (state.activity === "objets") bindObjets($tab);
  if (state.activity === "modeles") bindModeles($tab);
  if (state.activity === "quetes") bindQt($tab);
  if (state.activity === "ocean") { bindOcean($tab); bindFishing($tab); bindBigFish($tab); }
  if (state.activity === "sim") bindCraft($tab);
  if (state.activity === "level") bindLevel($tab);
  if (state.activity === "devises") bindDevises($tab);
  if (state.activity === "artisanat") bindArtisanat($tab);
  if (state.activity === "retainer") bindRetainer($tab);
  if (state.activity === "tresor") bindTresor($tab);
  if (state.activity === "hunt") bindHunt($tab);
  if (state.activity === "subs") bindSubs($tab);
  if (state.activity === "housing") bindHousing($tab);
  if (state.activity === "market") bindMarket($tab);
  if (state.activity === "clock") bindRecolte($tab);
  if (state.activity === "chocobo") bindChocobo($tab);
  if (state.activity === "khloe") bindKhloe($tab, renderTab);
  if (state.activity === "cactpot") bindCactpot($tab, renderTab);
  if (state.activity === "faux") bindFaux($tab, renderTab);
}
function bindOcean($tab) {
  $tab.querySelectorAll("[data-ocean-route]").forEach((b) => b.addEventListener("click", () => {
    oceanState.route = b.dataset.oceanRoute; oceanState.goal = "";
    localStorage.setItem("oceanRoute", oceanState.route); localStorage.removeItem("oceanGoal"); renderTab();
  }));
  document.getElementById("oceanGoal")?.addEventListener("change", (e) => {
    oceanState.goal = e.target.value;
    e.target.value ? localStorage.setItem("oceanGoal", e.target.value) : localStorage.removeItem("oceanGoal");
    renderTab();
  });
  $tab.querySelectorAll(".ocean-details").forEach((d) => d.addEventListener("toggle", () => {
    const id = "n" + d.dataset.oceanK;
    if (d.open === oceanState.open.has(id)) return;
    d.open ? oceanState.open.add(id) : oceanState.open.delete(id);
    renderTab();
  }));
  $tab.querySelectorAll("[data-ocean-row]").forEach((b) => b.addEventListener("click", () => {
    const id = "r" + b.dataset.oceanRow;
    oceanState.open.has(id) ? oceanState.open.delete(id) : oceanState.open.add(id);
    renderTab();
  }));
  // Compte à rebours : mis à jour chaque minute ; on recalcule la liste quand un embarquement se termine
  clearInterval(oceanTimer);
  oceanTimer = setInterval(() => {
    const els = document.querySelectorAll("[data-ocean-at]");
    if (!els.length) return clearInterval(oceanTimer);
    if (els[0] && Date.now() - els[0].dataset.oceanAt > OCEAN_BOARD) return renderTab();
    els.forEach((el) => { el.innerHTML = oceanIn(new Date(+el.dataset.oceanAt)); });
  }, 30e3);
}

/* ---------- Reliques : la chaîne d'étapes par extension ---------- */
function relicChainHtml(inCat) {
  const byExp = new Map();
  for (const i of inCat) {
    const e = i.type.expansion ?? 0;
    if (!byExp.has(e)) byExp.set(e, new Map());
    const m = byExp.get(e);
    if (!m.has(i.type.name)) m.set(i.type.name, { type: i.type, items: [] });
    m.get(i.type.name).items.push(i);
  }
  // Nom d'une étape : les mots communs à toutes ses armes (« zénith », « des Manderville »…)
  const stageName = (items, fallback) => {
    const words = items.map((i) => i.name.split(" "));
    let suf = 0;
    while (words.every((w) => w.length > suf && w[w.length - 1 - suf] === words[0][words[0].length - 1 - suf])) suf++;
    const t = suf ? words[0].slice(-suf).join(" ").replace(/^(des|de|du|d')\s*/i, "") : "";
    return t ? t.charAt(0).toUpperCase() + t.slice(1) : fallback;
  };
  const rows = [...byExp.entries()].sort((a, b) => b[0] - a[0]).map(([exp, m]) => {
    // Un type FFXIV Collect peut contenir plusieurs étapes, rangées étape par étape (un bloc = une arme par job)
    const stages = [];
    for (const s of [...m.values()].sort((a, b) => (a.type.order ?? 0) - (b.type.order ?? 0))) {
      const items = [...s.items].sort((a, b) => (a.order ?? a.id) - (b.order ?? b.id));
      const size = s.type.jobs || items.length;
      const n = Math.round(items.length / size) || 1;
      for (let k = 0; k < n; k++) {
        const chunk = items.slice(k * size, k === n - 1 ? items.length : (k + 1) * size);
        stages.push({ type: { ...s.type, name: n === 1 ? s.type.name : stageName(chunk, k === 0 ? "Base" : `Étape ${k + 1}`) }, items: chunk });
      }
    }
    // Nom vague ou en double : on montre l'arme du premier job de l'étape (ex. « Curtana zénith »)
    const seen = {};
    stages.forEach((s) => { seen[s.type.name] = (seen[s.type.name] || 0) + 1; });
    stages.forEach((s) => { if (seen[s.type.name] > 1 || /^Étape /.test(s.type.name)) s.type.name = s.items[0].name; });
    if (stages.length < 2) return "";
    // Étape en cours : la première pas complète, après une étape où tu as au moins une arme
    const done = stages.map((s) => s.items.filter((i) => i._owned).length);
    const started = done.some(Boolean);
    let cur = stages.findIndex((s, k) => done[k] < s.items.length && (k === 0 || done[k - 1] > 0));
    if (!started) cur = -1;
    return `<div class="chain"><div class="chain-exp">${esc(EXPANSIONS[exp] || "Autres")}</div>
      <div class="chain-steps">${stages.map((s, k) => `<span class="chain-step ${done[k] ? "has" : ""} ${k === cur ? "cur" : ""}"
        title="${esc(s.type.name)} : ${done[k]} / ${s.items.length}">${k + 1}. ${esc(s.type.name)} <b>${done[k]}/${s.items.length}</b></span>`).join("<span class=\"chain-arrow\">→</span>")}</div></div>`;
  }).join("");
  return rows ? `<div class="panel chain-panel"><h3 style="margin-top:0">Progression par extension</h3>
    <p class="muted small">Chaque étape améliore l'arme de la précédente. En doré : l'étape à faire ensuite (pour au moins un job).</p>${rows}</div>` : "";
}


/* ---------- Classement entre amis, avec l'évolution depuis la semaine dernière ---------- */
const LB_METRICS = [
  ["mounts", "Montures", (p) => p.collect?.mounts?.count],
  ["minions", "Mascottes", (p) => p.collect?.minions?.count],
  ["ach", "Points de hauts faits", (p) => p.collect?.achievements?.points],
  ["maxed", `Jobs niveau ${LEVEL_CAP}`, (p) => p.char && jobStats(p.char).maxed],
];
const lbState = { metric: "mounts" };
// Une photo des rangs par semaine (sur cet appareil), pour afficher ↑ ↓
function lbSnapshot(group) {
  const all = JSON.parse(localStorage.getItem("lbHist") || "{}");
  const w = String(weekNumber());
  const snap = all[w] || {};
  for (const [k, , get] of LB_METRICS) for (const p of group) { const v = get(p); if (v != null) (snap[k] ||= {})[p.id] = v; }
  all[w] = snap;
  const weeks = Object.keys(all).sort((a, b) => b - a).slice(0, 8);
  localStorage.setItem("lbHist", JSON.stringify(Object.fromEntries(weeks.map((k) => [k, all[k]]))));
  return all[String(weekNumber() - 1)] || null;
}
function leaderboardHtml() {
  const group = [{ id: state.charId, char: state.char, collect: state.collect, me: true },
    ...state.friends.map((f) => ({ ...f, ...(people[f.id] || {}) }))];
  if (group.some((p) => p.loading)) return "";
  const prev = lbSnapshot(group);
  const [key, label, get] = LB_METRICS.find((m) => m[0] === lbState.metric);
  const rank = (vals) => Object.fromEntries(Object.entries(vals).sort((a, b) => b[1] - a[1]).map(([id], k) => [id, k + 1]));
  const rows = group.map((p) => ({ p, v: get(p) })).filter((r) => r.v != null).sort((a, b) => b.v - a.v);
  const prevVals = prev?.[key] || {};
  const prevRank = rank(prevVals);
  return `<div class="panel" id="leaderboard"><h2>Classement</h2>
    <div class="seg lb-seg">${LB_METRICS.map(([k, l]) => `<button class="${k === key ? "active" : ""}" data-lb="${k}">${esc(l)}</button>`).join("")}</div>
    <ol class="lb">${rows.map(({ p, v }, k) => {
      const was = prevRank[p.id], diff = was ? was - (k + 1) : 0, gain = prevVals[p.id] != null ? v - prevVals[p.id] : null;
      return `<li class="${p.me ? "me" : ""}"><span class="lb-rank">${k + 1}</span>
        <img src="${esc(p.char?.avatar || p.avatar)}" alt=""><span class="lb-name">${esc(p.char?.name || p.name)}${p.me ? " (toi)" : ""}</span>
        <span class="lb-move ${diff > 0 ? "up" : diff < 0 ? "down" : ""}">${diff > 0 ? "↑" + diff : diff < 0 ? "↓" + -diff : ""}</span>
        <span class="lb-gain muted small">${gain ? (gain > 0 ? "+" : "") + num(gain) + " cette sem." : ""}</span>
        <b class="lb-val">${num(v)}</b></li>`;
    }).join("")}</ol>
    <p class="muted small">${prev ? "↑ ↓ : évolution du rang depuis la semaine dernière." : "Les flèches ↑ ↓ apparaîtront la semaine prochaine (l'appli garde une photo par semaine)."}
      ${group.length - rows.length ? ` Collection privée pour ${group.length - rows.length} personne(s).` : ""}</p></div>`;
}
function bindLeaderboard() {
  document.querySelectorAll("[data-lb]").forEach((b) => b.addEventListener("click", () => { lbState.metric = b.dataset.lb; renderTab(); }));
}

/* ---------- Ta compagnie libre ---------- */
const fcState = { for: null, data: null, stats: {}, statsBusy: false };
async function loadFc() {
  const id = state.char.freeCompany?.id;
  fcState.for = id; fcState.data = { loading: true }; fcState.stats = {};
  try { fcState.data = await getJson(`/api/fc/${id}`); } catch (e) { fcState.data = { error: e.message }; }
  if (state.tab === "friends") renderTab();
}
// Compteurs FFXIV Collect de chaque membre, 4 à la fois
async function loadFcStats() {
  if (fcState.statsBusy) return;
  fcState.statsBusy = true;
  const queue = fcState.data.members.filter((m) => !(m.id in fcState.stats));
  const work = async () => {
    for (let m; (m = queue.shift());) {
      fcState.stats[m.id] = await getJson(`${COLLECT}/characters/${m.id}`).catch(() => null);
      const $r = document.querySelector(`[data-fc-row="${m.id}"]`);
      if ($r) $r.outerHTML = fcRowHtml(m);
    }
  };
  await Promise.all([work(), work(), work(), work()]);
  fcState.statsBusy = false;
  if (state.tab === "friends") renderTab();
}
function fcRowHtml(m) {
  const s = fcState.stats[m.id];
  const isFriend = state.friends.some((f) => f.id === m.id) || m.id === state.charId;
  const cell = (v, t) => v == null ? `<td class="muted">${m.id in fcState.stats ? "–" : ""}</td>` : `<td>${num(v)}${t ? `<span class="muted small"> / ${num(t)}</span>` : ""}</td>`;
  return `<tr data-fc-row="${m.id}"><td><div class="who-inline"><img src="${esc(m.avatar)}" alt=""><span>${esc(m.name)}${m.id === state.charId ? " (toi)" : ""}
      <span class="muted small">${esc(m.rank || "")}</span></span></div></td>
    ${cell(s?.mounts?.count)}${cell(s?.minions?.count)}${cell(s?.achievements?.points)}
    <td>${isFriend ? `<span class="muted small">✓</span>` : `<button class="ghost small-btn" data-fc-add="${m.id}">+ Ami</button>`}</td></tr>`;
}
function fcHtml() {
  const fc = state.char.freeCompany;
  if (!fc) return "";
  if (fcState.for !== fc.id) loadFc();
  const d = fcState.data;
  const body = !d || d.loading ? `<p class="loading">Lecture du Lodestone…</p>` : d.error ? `<p class="error">${esc(d.error)}</p>` : `
    <p class="muted small">${d.members.length} membres. ${Object.keys(fcState.stats).length ? "" : `<button class="ghost small-btn" id="fcStats">Charger leurs collections</button>`}
      « + Ami » l'ajoute à tes comparaisons.</p>
    <div class="compare-wrap fc-wrap"><table class="compare fc-table"><thead><tr><th>Membre</th><th>Montures</th><th>Mascottes</th><th>Hauts faits</th><th></th></tr></thead>
      <tbody>${[...d.members].sort((a, b) => (fcState.stats[b.id]?.mounts?.count ?? -1) - (fcState.stats[a.id]?.mounts?.count ?? -1)).map(fcRowHtml).join("")}</tbody></table></div>`;
  return `<div class="panel" id="fc"><h2>Ma compagnie libre : ${esc(d?.name || fc.name)}</h2>${body}</div>`;
}
function bindFc() {
  const $fc = document.getElementById("fc");
  if (!$fc) return;
  $fc.querySelector("#fcStats")?.addEventListener("click", (e) => { e.target.disabled = true; e.target.textContent = "Chargement…"; loadFcStats(); });
  $fc.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fc-add]");
    if (!b) return;
    const m = fcState.data.members.find((x) => x.id === b.dataset.fcAdd);
    if (m && !state.friends.some((f) => f.id === m.id)) { state.friends.push({ id: m.id, name: m.name, world: m.world, avatar: m.avatar }); saveFriends(); renderTab(); }
  });
}

/* ---------- Recherche globale (barre en haut) ---------- */
const SEARCH_COLLS = ["mounts", "minions", "emotes", "hairstyles", "orchestrions", "facewear", "fashions", "bardings", "achievements", "spells"];
const norm = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
let searchReady = null;
function searchPrepare() {
  searchReady ||= Promise.all(SEARCH_COLLS.map((k) => getCatalog(k).then((l) => l.map((i) => ({ k, i, n: norm(i.name) }))).catch(() => []))).then((a) => a.flat());
  return searchReady;
}
async function globalSearch(q) {
  const nq = norm(q.trim());
  if (nq.length < 2) return [];
  const items = (await searchPrepare()).filter((x) => x.n.includes(nq))
    .sort((a, b) => (b.n.startsWith(nq) - a.n.startsWith(nq)) || a.n.length - b.n.length).slice(0, 12)
    .map((x) => ({ kind: "item", label: x.i.name, sub: collLabel(x.k), icon: x.i.icon || x.i.image, coll: x.k, id: x.i.id }));
  // Combats connus de FF Logs (si l'onglet Contenu a été chargé)
  const encs = (state.logs.zones || []).flatMap((x) => (x.zones || []).flatMap((z) => (z.encounters || []).map((e) => ({ e, z, x }))))
    .filter(({ e }) => norm(e.name).includes(nq)).slice(0, 6)
    .map(({ e, z, x }) => ({ kind: "enc", label: e.name, sub: `${z.name} · ${x.name}`, id: e.id, zone: z.id, exp: x.id }));
  return [...searchPages(nq), ...await searchGuides(nq), ...encs, ...items, ...await searchQuetes(q), ...await searchObjets(q)];
}
function setupGlobalSearch() {
  const header = document.querySelector("header") || document.querySelector(".topbar") || document.body.firstElementChild;
  if (!header || document.getElementById("gsearch")) return;
  const wrap = document.createElement("div");
  wrap.className = "gsearch";
  wrap.innerHTML = `<input id="gsearch" type="search" placeholder="🔍 Rechercher…" title="Page, objet, monture, combat, guide…" autocomplete="off" aria-label="Recherche globale">
    <div class="gsearch-res hidden" id="gsearchRes" role="listbox"></div>`;
  header.insertBefore(wrap, $switch);
  const $in = wrap.querySelector("input"), $res = wrap.querySelector("#gsearchRes");
  let results = [], seq = 0;
  const close = () => $res.classList.add("hidden");
  $in.addEventListener("focus", () => {
    if (!state.char) return;
    searchPrepare();
    if (!state.logs.zones && !state.logs.busy) loadLogs().catch(() => {}); // pour trouver aussi les combats
  });
  $in.addEventListener("input", async () => {
    const my = ++seq;
    if (!state.char) return;
    $res.classList.remove("hidden");
    $res.innerHTML = `<p class="loading small">Recherche…</p>`;
    results = await globalSearch($in.value);
    if (my !== seq) return;
    $res.innerHTML = results.length ? results.map((r, k) => `<button class="gs-item" data-gs="${k}">
        ${r.emoji ? `<span class="gs-ph">${r.emoji}</span>` : r.icon ? `<img src="${esc(r.icon)}" alt="">` : `<span class="gs-ph">${r.kind === "enc" ? "⚔" : "🎵"}</span>`}
        <span><b>${esc(r.label)}</b><br><span class="muted small">${esc(r.sub)}</span></span></button>`).join("")
      : `<p class="muted small" style="padding:8px">${$in.value.trim().length < 2 ? "Tape au moins 2 lettres." : "Aucun résultat."}</p>`;
  });
  $res.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-gs]");
    if (!b) return;
    const r = results[+b.dataset.gs];
    close(); $in.value = "";
    if (r.kind === "page") guideGo(r.go);
    else if (r.kind === "guide") openGuide(r.id);
    else if (r.kind === "objet") openObjet(r.id);
    else if (r.kind === "quete") openQuete(r.id);
    else if (r.kind === "item") {
      const it = (await getCatalog(r.coll)).find((i) => i.id === r.id);
      const owned = await getOwned(state.charId, r.coll).catch(() => new Set());
      showItem({ ...it, _owned: owned.has(it.id) }, r.coll);
    } else {
      // Ouvre la strat du combat dans l'onglet Contenu
      state.tab = "logs";
      localStorage.setItem("logsView", "fights");
      state.logs.expId = r.exp; state.logs.zoneId = r.zone;
      setZone(currentZone().zone); // bonne catégorie et bonne difficulté pour ce contenu
      render();
      setTimeout(() => showStrat(r.id), 300);
    }
  });
  document.addEventListener("click", (e) => { if (!wrap.contains(e.target)) close(); });
  $in.addEventListener("keydown", (e) => { if (e.key === "Escape") { close(); $in.blur(); } if (e.key === "Enter") $res.querySelector("[data-gs]")?.click(); });
}

/* ---------- Sauvegarde / restauration des données de l'appli ---------- */
// Tout ce que l'appli garde dans ce navigateur (pas les caches)
const BACKUP_SKIP = /^(known:|news$|socialTok:)/;
function exportBackup() {
  const data = {};
  for (let k = 0; k < localStorage.length; k++) {
    const key = localStorage.key(k);
    if (!BACKUP_SKIP.test(key)) data[key] = localStorage.getItem(key);
  }
  const text = JSON.stringify({ app: "ff14-stats", v: 1, date: new Date().toISOString(), data }, null, 1), name = `xivstatisfy-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
  if (PHONE) return window.AppliAndroid.enregistrer(name, text);
  const blob = new Blob([text], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importBackup(file) {
  const r = new FileReader();
  r.onload = () => {
    try {
      const j = JSON.parse(r.result);
      if (j.app !== "ff14-stats" || typeof j.data !== "object") throw new Error();
      const n = Object.keys(j.data).length;
      if (!confirm(`Restaurer ${n} éléments sauvegardés le ${new Date(j.date).toLocaleString("fr-FR")} ? Tes données actuelles sur cet appareil seront remplacées.`)) return;
      for (const [k, v] of Object.entries(j.data)) if (typeof v === "string") localStorage.setItem(k, v);
      location.reload();
    } catch { alert("Ce fichier n'est pas une sauvegarde XIVStatisfy."); }
  };
  r.readAsText(file);
}
function backupHtml() {
  return `<footer class="backup">
    <span class="muted small">Tes notes, souhaits, checklist, farms et historique sont gardés dans ce navigateur.</span>
    <button class="ghost small-btn" id="backupOut">💾 Sauvegarder</button>
    <label class="ghost small-btn backup-in">📂 Restaurer<input type="file" id="backupIn" accept="application/json,.json" hidden></label>
  </footer>`;
}
function bindBackup() {
  document.getElementById("backupOut")?.addEventListener("click", exportBackup);
  document.getElementById("backupIn")?.addEventListener("change", (e) => { if (e.target.files[0]) importBackup(e.target.files[0]); e.target.value = ""; });
}
