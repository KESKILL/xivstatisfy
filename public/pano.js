/* ---------- Carnet d'observation (panoramas) et quêtes bleues ----------
   Données du jeu (XIVAPI) ; météo des panoramas d'A Realm Reborn, besoin de voler et rôle des quêtes : Console Games Wiki. */
const panoUi = { ex: +localStorage.getItem("panoEx") || 0, show: "todo", q: "", n: 24 };
const panoDone = () => perso("pano");
const panoWin = {}; // prochain créneau, gardé tant qu'il est valable
// v = [n°, extension, n° dans l'extension, nom, lieu, x, y, image, émote, commande, heures, météos, zone météo, 1 = vol 2 = sous l'eau, texte]
function panoNext(v, now = Date.now()) {
  if (!v[10] && !v[11]) return { open: true, always: true };
  const c = panoWin[v[0]];
  if (c && now < c.end && (c.start <= now || c.from <= now)) return { ...c, open: c.start <= now };
  const D = toolData.panoramas.d, zone = v[12] && { rates: D.rates[v[12]] }, [a, b] = v[10] ? v[10].map((t) => Math.floor(t / 100)) : [0, 23];
  const ok = (t) => { const h = etHour(t); return (a <= b ? h >= a && h <= b : h >= a || h <= b) && (!v[11] || v[11].includes(weatherAt(zone, t))); };
  let t = Math.floor(now / ET_HOUR) * ET_HOUR;
  for (let i = 0; i < 6000; i++, t += ET_HOUR) if (ok(t)) {
    let end = t + ET_HOUR; while (ok(end) && end - t < 864e5) end += ET_HOUR;
    panoWin[v[0]] = { from: now, start: t, end };
    return { start: t, end, open: t <= now };
  }
  return { never: true };
}
const panoHours = ([a, b]) => `${String(Math.floor(a / 100)).padStart(2, "0")} h à ${String((Math.floor(b / 100) + 1) % 24).padStart(2, "0")} h`;
const panoWeather = (l) => l.map((w) => { const x = toolData.panoramas.d.w[w]; return `<span class="pn-w">${picImg(x[1])}${esc(x[0])}</span>`; }).join(" ou ");
function panoWhen(v) {
  const n = panoNext(v);
  if (n.always) return `<span class="tag ok">À tout moment</span>`;
  if (n.never) return `<span class="tag">Pas de créneau trouvé</span>`;
  return n.open ? `<span class="tag ok">Maintenant, encore ${dur(n.end - Date.now())}</span>` : `<span class="tag">Dans ${inTxt(n.start - Date.now())}</span>`;
}
const panoCond = (v) => [v[10] ? `🕒 ${panoHours(v[10])}` : "", v[11] ? panoWeather(v[11]) : ""].filter(Boolean).join(" · ");
const panoFly = (v) => v[13] === 1 ? "🪽 Monture volante conseillée" : v[13] === 2 ? "🌊 Sous l'eau" : "";
const panoReady = (v) => !panoDone()[v[0]] && panoNext(v).open;

function panoHtml() {
  const g = loadToolData("panoramas"); if (!g.d) return dataWait(g);
  const D = g.d, done = panoDone(), al = new Set(alCfg().panos), nq = norm(panoUi.q.trim());
  const inEx = D.v.filter((v) => v[1] === panoUi.ex), cnt = (e) => D.v.filter((v) => v[1] === e && done[v[0]]).length;
  const list = inEx.filter((v) => (panoUi.show === "all" || (panoUi.show === "done") === !!done[v[0]]) && (panoUi.show !== "now" || panoReady(v)) && (!nq || norm(v[3] + " " + v[4]).includes(nq)));
  if (panoUi.show === "now") list.sort((a, b) => (panoNext(a).end || 9e15) - (panoNext(b).end || 9e15));
  return picCards(D.ex.map((e, i) => { const l = D.v.filter((v) => v[1] === i); return [i, e, l[Math.min(4, l.length - 1)][7], `${cnt(i)} / ${l.length}`]; }), "pn-ex", panoUi.ex, { label: "Extension" })
    + `<div class="toolbar"><input id="pnQ" type="search" placeholder="Nom ou lieu…" aria-label="Chercher un panorama" value="${esc(panoUi.q)}">
      <select id="pnShow" aria-label="Afficher">${[["todo", "À faire"], ["now", "Faisables maintenant"], ["done", "Déjà vus"], ["all", "Tous"]].map(([k, l]) => `<option value="${k}" ${k === panoUi.show ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <p class="muted small">Va à l'endroit indiqué puis fais l'émote : le jeu te dit quand tu es bien placé. ${panoUi.ex === 0 ? "Ici, il faut aussi la bonne heure d'Éorzéa et la bonne météo. Les 20 premiers sont à finir avant de débloquer les autres. " : ""}Le jeu ne partage pas ce que tu as déjà vu : coche-les toi-même.</p>
    <div class="pn-grid">${list.slice(0, panoUi.n).map((v) => `<article class="panel pn ${done[v[0]] ? "done" : ""}">
      <button class="pn-img" data-pn-open="${v[0]}" aria-label="Voir ${esc(v[3])} en grand">${picImg(v[7], "", true)}</button>
      <div class="pn-b"><b>${v[2]}. ${esc(v[3])}</b><span class="muted small">${esc(v[4])} · X ${num(v[5])} Y ${num(v[6])}</span>
        <span class="small">Émote : <b>${esc(v[8])}</b> <code>${esc(v[9])}</code></span>
        ${v[10] || v[11] ? `<span class="small">${panoCond(v)}</span>` : ""}${panoFly(v) ? `<span class="muted small">${panoFly(v)}</span>` : ""}
        <span class="pn-act">${done[v[0]] ? `<span class="tag ok">Vu</span>` : panoWhen(v)}
          ${(v[10] || v[11]) && !done[v[0]] ? `<button class="ghost small" data-pn-bell="${v[0]}" aria-pressed="${al.has(v[0])}" title="Me prévenir quand le créneau s'ouvre">${al.has(v[0]) ? "🔔 Prévenu" : "🔕 Me prévenir"}</button>` : ""}
          <label class="small"><input type="checkbox" data-pn-done="${v[0]}" ${done[v[0]] ? "checked" : ""}> Vu</label></span></div></article>`).join("")
      || `<p class="muted">${panoUi.show === "todo" && !nq ? "Tout est vu dans cette extension 🎉" : "Rien ici avec ces filtres."}</p>`}</div>
    ${list.length > panoUi.n ? `<p style="text-align:center"><button class="ghost" id="pnMore">Afficher plus (${list.length - panoUi.n})</button></p>` : ""}`;
}
function panoOpen(id) {
  const v = toolData.panoramas.d.v.find((x) => x[0] === id); if (!v) return;
  $modalBody.dataset.ana = "";
  $modalBody.innerHTML = `<h3>${v[2]}. ${esc(v[3])}</h3><p class="muted small">${esc(toolData.panoramas.d.ex[v[1]])} · ${esc(v[4])} · X ${num(v[5])} Y ${num(v[6])}</p>
    <div class="strat-img pn-big" role="button" tabindex="0" title="Cliquer pour agrandir">${picImg(v[7], "", true)}<span class="zoom-hint">⤢</span></div>
    <p><i>${esc(v[14])}</i></p><p>Émote : <b>${esc(v[8])}</b> <code>${esc(v[9])}</code></p>${v[10] || v[11] ? `<p>${panoCond(v)}<br>${panoWhen(v)}</p>` : ""}${panoFly(v) ? `<p class="muted">${panoFly(v)}</p>` : ""}
    <p class="muted small">Bloqué pour y monter ? Le chemin est décrit sur le <a href="https://ffxiv.consolegameswiki.com/wiki/Sightseeing_Log" target="_blank" rel="noopener">Console Games Wiki ↗</a> (en anglais).</p>`;
  $modal.classList.remove("hidden");
}
function bindPano($tab) {
  $tab.querySelectorAll("[data-pn-ex]").forEach((b) => b.addEventListener("click", () => { panoUi.ex = +b.dataset.pnEx; panoUi.n = 24; localStorage.setItem("panoEx", panoUi.ex); renderTab(); }));
  $tab.querySelectorAll("[data-pn-open]").forEach((b) => b.addEventListener("click", () => panoOpen(+b.dataset.pnOpen)));
  $tab.querySelectorAll("[data-pn-done]").forEach((b) => b.addEventListener("change", () => { const d = panoDone(); b.checked ? d[b.dataset.pnDone] = 1 : delete d[b.dataset.pnDone]; persoSave("pano", d); renderTab(); }));
  $tab.querySelectorAll("[data-pn-bell]").forEach((b) => b.addEventListener("click", () => { alToggle("panos", +b.dataset.pnBell); renderTab(); }));
  document.getElementById("pnShow")?.addEventListener("change", (e) => { panoUi.show = e.target.value; panoUi.n = 24; renderTab(); });
  document.getElementById("pnMore")?.addEventListener("click", () => { panoUi.n += 24; renderTab(); });
  bindQuick("pnQ", (v) => { panoUi.q = v; panoUi.n = 24; });
}
// Champ de recherche : on redessine après une pause, sans perdre le curseur
function bindQuick(id, set) {
  let t; const $i = document.getElementById(id);
  $i?.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { set($i.value); renderTab(); const n = document.getElementById(id); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); }, 200); });
}

/* ----- Quêtes bleues : q = [id, thème, nom, niveau, débloque, PNJ, lieu, x, y, quête d'avant, image, extension, job, compagnie] ----- */
const BQ_CATS = [["fonction", "Fonctions du jeu", 152081], ["donjon", "Donjons en option", 112001], ["raid", "Raids", 112294], ["defi", "Défis", 112056], ["explo", "Exploration et reliques", 112593], ["job", "Jobs", 101373],
  ["metier", "Métiers", 100050], ["tribu", "Peuples alliés", 100603], ["chasse", "Chasse", 100463], ["jcj", "JcJ", 112471], ["emote", "Émotes", 150381]];
const bqUi = { cat: "fonction", show: "todo", q: "" };
const bqCie = () => (state.char?.infos || []).find(([k]) => /compagnie/i.test(k))?.[1] || "";
const bqLevels = () => { const m = [0, 0]; for (const r of state.char?.roles || []) for (const j of r.jobs) if (!LIMITED_JOBS.test(j.name)) { const k = CRAFT_ROLES.test(r.role) ? 1 : 0; m[k] = Math.max(m[k], j.level); } return m; };
// Une carte par chose débloquée : le même déblocage peut se faire dans plusieurs villes
function bqList() {
  const D = toolData.quetes.d, cie = bqCie(), m = new Map();
  for (const q of D.q) {
    if (q[13] && cie && !cie.includes(q[13].replace(/^(Le |Les |L'ordre des )/, ""))) continue;
    const k = q[1] + q[4]; if (!m.has(k)) m.set(k, { id: q[0], cat: q[1], unl: q[4], lv: q[3], img: q[10], job: q[12], q: [] });
    m.get(k).q.push(q);
  }
  const done = perso("bleues"), [fight, craft] = bqLevels(), jobs = Object.fromEntries((state.char?.roles || []).flatMap((r) => r.jobs).map((j) => [norm(j.name), j.level])), F = state.char?.fields || {};
  const auto = (b) => b.job ? jobs[norm(b.job)] > 0 : b.unl === "Eurêka" ? !!F.eureka : /^Bozja/.test(b.unl) ? !!F.bozja : b.unl === "L'Île de Lunule" ? !!F.lunule : b.unl === "Ta monture chocobo" ? state.collect?.mounts?.count > 0 : false;
  return [...m.values()].map((b) => { const a = auto(b) || qtProved(b.q.map((q) => q[0])); return { ...b, auto: a, done: !!done[b.id] || a, ok: b.lv <= (b.cat === "metier" ? craft : fight) }; });
}
function quetesHtml() {
  const g = loadToolData("quetes"); if (!g.d) return dataWait(g);
  const all = bqList(), nq = norm(bqUi.q.trim()), of = (c) => all.filter((b) => b.cat === c);
  const list = all.filter((b) => (nq || b.cat === bqUi.cat) && (bqUi.show === "all" || (bqUi.show === "done") === b.done) && (bqUi.show !== "todo" || b.ok) && (!nq || norm([b.unl, ...b.q.flatMap((q) => [q[2], q[5], q[6]])].join(" ")).includes(nq))).sort((a, b) => a.lv - b.lv);
  const [fight, craft] = bqLevels();
  return picCards(BQ_CATS.map(([k, l, i]) => { const x = of(k); return [k, l, i, `${x.filter((b) => b.done).length} / ${x.length}`]; }), "bq-cat", nq ? "" : bqUi.cat, { label: "Thèmes" })
    + `<div class="toolbar"><input id="bqQ" type="search" placeholder="Mirage, Alexander, Hildibrand…" aria-label="Chercher une quête" value="${esc(bqUi.q)}">
      <select id="bqShow" aria-label="Afficher">${[["todo", "À faire à mon niveau"], ["missing", "Tout ce qui reste"], ["done", "Déjà faites"], ["all", "Toutes"]].map(([k, l]) => `<option value="${k}" ${k === bqUi.show ? "selected" : ""}>${l}</option>`).join("")}</select></div>
    <p class="muted small">Ces quêtes débloquent quelque chose dans le jeu. Celles que l'appli retrouve toute seule sont déjà marquées ; coche les autres. Ton niveau : ${fight} en combat, ${craft} en métier.</p>
    <div class="bq-list">${list.map((b) => `<article class="panel bq ${b.done ? "done" : ""}">
      ${picImg(b.img || BQ_CATS.find(([k]) => k === b.cat)[2], "bq-img" + (b.img && b.img < 100000 || b.img >= 246000 ? " icon" : ""))}
      <div><b>${esc(b.unl)}</b> <span class="tag ${b.ok ? "ok" : "no"}">niv. ${b.lv}</span>
        ${b.q.map((q) => `<div class="small bq-q">« ${esc(q[2])} » · ${q[5] ? esc(q[5]) + ", " : ""}${esc(q[6])}${q[7] ? ` (X ${num(q[7])} Y ${num(q[8])})` : ""}${q[9] ? `<br><span class="muted">Après « ${esc(q[9])} »</span>` : ""}</div>`).join("")}</div>
      <label class="small bq-ck">${b.auto ? `<span class="tag ok" title="Retrouvé tout seul">✓ Fait</span>` : `<input type="checkbox" data-bq="${b.id}" ${b.done ? "checked" : ""}> Fait`}</label></article>`).join("")
      || `<p class="muted">${bqUi.show === "todo" && !nq ? "Plus rien à débloquer ici à ton niveau 🎉" : "Aucune quête avec ces filtres."}</p>`}</div>
    <p class="muted small">« Après » est la quête demandée juste avant ; il peut aussi falloir avancer dans l'épopée. Source : données du jeu et <a href="https://ffxiv.consolegameswiki.com/wiki/Feature_Quests" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
function bindQuetes($tab) {
  $tab.querySelectorAll("[data-bq-cat]").forEach((b) => b.addEventListener("click", () => { bqUi.cat = b.dataset.bqCat; bqUi.q = ""; renderTab(); }));
  $tab.querySelectorAll("[data-bq]").forEach((b) => b.addEventListener("change", () => { const d = perso("bleues"); b.checked ? d[b.dataset.bq] = 1 : delete d[b.dataset.bq]; persoSave("bleues", d); renderTab(); }));
  document.getElementById("bqShow")?.addEventListener("change", (e) => { bqUi.show = e.target.value; renderTab(); });
  bindQuick("bqQ", (v) => { bqUi.q = v; });
}

/* ----- Outils favoris ----- */
const favTools = () => [...ACTIVITIES, ...Object.entries(CONTENT_TOOLS).map(([k, t]) => [k, t[0]])];
const toolFavs = () => { try { return (JSON.parse(localStorage.getItem("toolFavs")) || []).filter((k) => favTools().some(([a]) => a === k)); } catch { return []; } };
const favBtn = (k) => { const on = toolFavs().includes(k); return k === "sites" ? "" : `<button class="ghost small" data-tool-fav="${k}" aria-pressed="${on}">${on ? "★ En favori" : "☆ Favori"}</button>`; };
const bindFav = ($tab) => $tab.querySelector("[data-tool-fav]")?.addEventListener("click", (e) => { const k = e.currentTarget.dataset.toolFav, f = toolFavs(); localStorage.setItem("toolFavs", JSON.stringify(f.includes(k) ? f.filter((x) => x !== k) : [...f, k])); renderTab(); });
