/* ---------- Amis : profil et niveau, photos, groupes et événements ----------
   Le profil et le niveau marchent sans compte. Le reste passe par le serveur commun (social.js), avec un compte par personnage. */
const SO_VIEWS = [["profil", "My profile"], ["photos", "Photos"], ["groupes", "Groups and events"], ["amis", "Friends"], ["comparer", "Compare"]];
const soUi = { view: "", who: "", edit: false, draft: null, pick: { coll: "mounts", q: "" }, group: "", past: null };
const so = { for: "", st: null, me: null, err: "", feed: null, more: false, players: {}, claim: null, busy: false, msg: "", found: null };
const soView = () => soUi.view || (soTok() ? "photos" : "profil");
const soBase = () => localStorage.getItem("socialUrl") || "";
const soKey = () => `socialTok:${soBase()}|${state.charId}`;
const soTok = () => localStorage.getItem(soKey());
const soLocal = () => !soBase() && ["localhost", "127.0.0.1"].includes(location.hostname);
async function soCall(k, body, q = "") {
  let r; const t = soTok();
  try { r = await fetch(`${soBase()}/api/social/${k}${q}`, { method: body ? "POST" : "GET", headers: { ...(t ? { Authorization: "Bearer " + t } : {}), ...(body ? { "Content-Type": "application/json" } : {}) }, body: body && JSON.stringify(body) }); }
  catch { throw new Error("The shared server is not responding."); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && j.code === "login" && t && t === soTok()) { localStorage.removeItem(soKey()); so.me = null; }
  if (!r.ok) throw Object.assign(new Error(j.error || "Error " + r.status), { status: r.status, code: j.code });
  return j;
}
const soDraw = () => { if (state.screen !== "char") return; navTabsHtml(); if ((state.tab === "friends" && soView() !== "comparer") || state.tab === "settings") renderTab(); };
async function soLoad() {
  const id = state.charId;
  if (so.for !== soKey()) { Object.assign(so, { for: soKey(), me: null, feed: null, players: {}, claim: null, msg: "", err: "", found: null }); }
  try { so.st = await soCall("status"); } catch (e) { so.st = { on: false, why: e.message }; }
  if (so.st.on && soTok()) try { const m = await soCall("me"); if (id !== state.charId) return; so.me = m; so.err = ""; } catch (e) { so.err = e.message; }
  if (id === state.charId) soDraw();
}
// Ce qui attend une réponse : demandes d'amis et événements à venir sans réponse
const soTodo = () => so.me && so.for === soKey() ? so.me.got.length + so.me.events.filter((e) => !e.mine).length : 0;
// Message d'erreur au bon endroit, sans perdre ce qui est affiché
async function soDo(btn, k, body, then) {
  if (btn) btn.disabled = true;
  try { const r = await soCall(k, body); await then?.(r); return r; }
  catch (e) { toolAlertQuiet(e.message); }
  finally { if (btn) btn.disabled = false; }
}
function toolAlertQuiet(text) {
  let box = document.getElementById("toolToasts"); if (!box) { box = document.createElement("div"); box.id = "toolToasts"; document.body.appendChild(box); }
  const t = document.createElement("div"); t.className = "tool-toast"; t.setAttribute("role", "status"); t.textContent = text; box.appendChild(t); t.addEventListener("click", () => t.remove()); setTimeout(() => t.remove(), 8e3);
}
const soDate = (t) => new Date(t).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
const soHour = (t) => new Date(t).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
const soAgo = (t) => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" }); };
const soFace = (p, cls = "") => `<img class="sx-face ${cls}" src="${esc(p.avatar)}" alt="" loading="lazy">`;

/* ---------- Niveau ---------- */
const lvS = {}; // par personnage : { d, err }
function lvGet(id, fresh) {
  if (lvS[id] && !fresh) return lvS[id];
  const s = lvS[id] ||= {};
  getJson(`/api/niveau/${id}${fresh ? "?fresh" : ""}`).then((d) => { s.d = d; s.err = ""; if (d.logs === "partial") setTimeout(() => { if (id === state.charId) lvGet(id, true); }, 65e3); }, (e) => { s.err = e.message; })
    .then(() => { if (id !== state.charId) return; lvHero(); if (state.tab === "friends" && !soUi.edit) soDraw(); });
  return s;
}
const lvPct = (d) => Math.round((d.xp - d.from) / (d.to - d.from) * 100);
const lvRing = (d) => `<span class="lv-ring" style="--p:${lvPct(d)}" role="img" aria-label="Level ${d.level}"><b>${d.level}</b></span>`;
function lvHero() {
  const $h = document.getElementById("heroLv"), d = lvS[state.charId]?.d; if (!$h) return;
  $h.innerHTML = d ? `<button class="lv-chip" data-lv-go title="See my profile">${lvRing(d)}<span><b>${esc(d.title)}</b><small>${num(d.to - d.xp)} XP to level ${d.level + 1}</small></span></button>` : "";
  $h.querySelector("[data-lv-go]")?.addEventListener("click", () => { Object.assign(soUi, { view: "profil", who: "", edit: false }); state.tab = "friends"; render(); scrollTo(0, 0); });
}
const TIER = ["", "bronze", "silver", "gold"];
const badgeHtml = (b) => `<div class="bd t${b.tier}"><i aria-hidden="true">${b.tier ? "★".repeat(b.tier) : "☆"}</i><b>${esc(b.label)}</b><small>${num(b.v)} ${esc(b.unit)}${b.next ? `, ${TIER[b.tier + 1]} at ${num(b.next)}` : b.tier === 3 ? ", gold tier" : ""}</small></div>`;
function lvPartsHtml(d, mine) {
  const max = Math.max(1, ...d.parts.map((p) => p.xp));
  return `<div class="lv-parts">${d.parts.map((p) => `<details><summary><span>${esc(p.label)}</span><i><u style="width:${p.xp / max * 100}%"></u></i><b>${num(p.xp)} XP</b></summary>${p.rows.length ? `<ul>${p.rows.map(([l, x]) => `<li>${esc(l)}<b>${num(x)}</b></li>`).join("")}</ul>` : `<p class="muted small">${p.hidden ? "Private on the Lodestone, so not counted." : ["fights", "scores"].includes(p.k) && d.logs !== "ok" ? "" : "Nothing yet."}</p>`}</details>`).join("")}</div>
    ${d.logs === "partial" || d.logs === "error" ? `<p class="muted small">${d.left ? `Reading fights on FF Logs, ${d.left} of ${d.of} zones left. ` : "FF Logs is not responding right now. "}The level will go up on its own.</p>` : d.logs === "none" ? `<p class="muted small">No fights on FF Logs for this character.</p>` : ""}
    ${mine ? `<p class="muted small">Based on what is public: Lodestone, FFXIV Collect and FF Logs. What you tick by hand in the app is not counted.</p>` : ""}`;
}

/* ---------- Profil ---------- */
const PF_BANNERS = [112614, 112586, 112593, 112662, 112661, 112546, 112505, 112466, 112431, 112400, 112375, 112334, 112418, 112275, 112294];
const PF_TAGS = ["Savage raid", "Ultimates", "Extreme trials", "Dungeons", "Story", "Collections", "Relics", "Crafting", "Gathering", "Fishing", "Housing", "Fashion and glamour", "Photos", "PvP", "Beginners welcome", "I play casually"];
const PF_COLL = [["mounts", "Mounts"], ["minions", "Minions"], ["fashions", "Fashion accessories"], ["bardings", "Chocobo barding"], ["hairstyles", "Hairstyles"], ["facewear", "Facewear"], ["emotes", "Emotes"], ["orchestrions", "Orchestrion rolls"], ["frames", "Portrait frames"], ["cards", "Triple Triad Cards"], ["spells", "Blue Mage spells"], ["beasts", "Beastmaster beasts"], ["relics", "Relics"]];
const pfGet = () => ({ motto: "", about: "", job: "", when: "", banner: 0, color: "", tags: [], items: [], fights: [], badges: [], hide: [], vis: "amis", ...perso("profil") });
const pfCat = {}; // catalogue prêt à lire
const pfNeed = (k) => { if (!pfCat[k]) { pfCat[k] = []; getCatalog(k).then((l) => { pfCat[k] = l; if (state.tab === "friends") renderTab(); }, () => { delete pfCat[k]; }); } return pfCat[k]; };
const pfItem = ([k, id], x = "") => { const i = pfNeed(k).find((v) => v.id === id); return `<div class="pf-item">${i ? `<img src="${esc(["mounts", "minions", "fashions", "bardings", "frames"].includes(k) ? i.image || i.icon : i.icon || i.image)}" alt="" loading="lazy">` : ""}<b>${i ? esc(i.name) : "…"}</b><small>${esc(PF_COLL.find(([c]) => c === k)?.[1] || "")}</small>${x}</div>`; };
const pfFight = (f) => `<div class="pf-fight">${picEnc({ id: f.enc })}<span><b>${esc(f.name)}</b><small>${num(f.kills)} win${f.kills > 1 ? "s" : ""}${f.spec ? `, ${esc(specName(f.spec))}` : ""}</small></span><em title="Best FF Logs score">${parseCell(f.pct)}</em></div>`;
function profileHtml(w, p, d, { mine = false, photos = [], actions = "" } = {}) {
  const fights = d ? (p.fights.length ? p.fights.map((n) => d.fights.find((f) => f.name === n)).filter(Boolean) : d.fights.slice(0, 3)) : [];
  const badges = d ? (p.badges.length ? [...p.badges.map((k) => d.badges.find((b) => b.k === k)).filter(Boolean), ...d.badges.filter((b) => !p.badges.includes(b.k))] : [...d.badges].sort((a, b) => b.tier - a.tier)) : [];
  const about = [p.about && `<p class="pf-about">${esc(p.about)}</p>`, p.tags.length && `<div class="pf-tags">${p.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>`, p.when && `<p class="small"><b>I mostly play</b><br>${esc(p.when)}</p>`].filter(Boolean).join("");
  return `<div class="pf"${p.color ? ` style="--gold:${p.color};--on-gold:${rgOn(p.color)}"` : ""}>
    <header class="pf-head">${picImg(p.banner || PF_BANNERS[0], "pf-ban", true)}<div class="pf-id">${soFace(w, "big")}<div><h1>${esc(w.name)}${starHtml(w.id)}</h1><p>${esc(w.world || "")}${p.fc ? `, ${esc(p.fc)}` : ""}${p.job ? `, ${esc(p.job)}` : ""}</p>${p.motto ? `<q>${esc(p.motto)}</q>` : ""}</div>
      ${d ? `<div class="pf-lv">${lvRing(d)}<span><b>${esc(d.title)}</b><small>${num(d.xp)} XP</small></span></div>` : ""}</div></header>
    ${actions ? `<div class="pf-act">${actions}</div>` : ""}
    <div class="pf-cols"><div>
      ${about ? `<section class="panel">${about}</section>` : ""}
      ${d ? `<section class="panel"><h2>Level ${d.level}</h2><div class="lv-bar"><u style="width:${lvPct(d)}%"></u></div><p class="muted small">${num(d.to - d.xp)} XP to level ${d.level + 1}.</p>${lvPartsHtml(d, mine)}</section>` : ""}
    </div><div>
      ${p.items.length ? `<section class="panel"><h2>Featured</h2><div class="pf-items">${p.items.map((x) => pfItem(x)).join("")}</div></section>` : mine ? `<section class="panel"><h2>Featured</h2><p class="muted">Pick up to six mounts, minions or other items you are proud of.</p><button class="ghost" data-pf-edit>Choose</button></section>` : ""}
      ${fights.length ? `<section class="panel"><h2>Fights</h2>${fights.map(pfFight).join("")}</section>` : ""}
      ${badges.length ? `<section class="panel"><h2>Badges</h2><div class="bds">${badges.map(badgeHtml).join("")}</div></section>` : ""}
      ${photos.length ? `<section class="panel"><h2>Photos</h2><div class="pf-photos">${photos.map((x) => `<button data-so-zoom="${esc(x.photo)}" aria-label="Enlarge the photo"><img data-so-ph="${esc(x.photo)}" alt="${esc(x.text)}"></button>`).join("")}</div></section>` : ""}
    </div></div></div>`;
}
function myProfileHtml() {
  const s = lvGet(state.charId), p = pfGet(), c = state.char;
  if (soUi.edit) return editHtml();
  return `${s.err ? `<p class="error">Level unavailable: ${esc(s.err)}</p>` : !s.d ? `<p class="loading">Working out your level…</p>` : ""}
    ${profileHtml(c, { ...p, fc: c.freeCompany?.name }, s.d, { mine: true, photos: so.players[c.id]?.photos || [], actions: `<button class="primary" data-pf-edit>Edit my profile</button><button class="ghost" id="lvFresh">Refresh the level</button><span class="muted small">${soTok() ? `Visible to ${p.vis === "tous" ? "every player on the app" : "your friends"}.` : "On this device only until you have an account."}</span>` })}`;
}
function editHtml() {
  const p = soUi.draft ||= pfGet(), d = lvS[state.charId]?.d, k = soUi.pick, jobs = state.char.roles.flatMap((r) => r.jobs).filter((j) => j.level > 0).sort((a, b) => b.level - a.level);
  if (!state.lists[k.coll]) loadList(k.coll).then(() => { if (soUi.edit && state.tab === "friends") pfDrawPick(); });
  const chk = (f, v, l, max) => `<label><input type="checkbox" data-pf-in="${f}" value="${esc(v)}" ${p[f].includes(v) ? "checked" : ""} ${max && p[f].length >= max && !p[f].includes(v) ? "disabled" : ""}> ${esc(l)}</label>`;
  return `<div class="st-page" id="pfEdit"><h1 class="gd-h">My profile</h1>
    <section class="panel"><h2>About</h2>
      <label class="fld">My motto<input data-pf="motto" maxlength="80" value="${esc(p.motto)}" placeholder="Always up for a raid"></label>
      <label class="fld">About me<textarea data-pf="about" maxlength="500" rows="4">${esc(p.about)}</textarea></label>
      <label class="fld">When I play<input data-pf="when" maxlength="120" value="${esc(p.when)}" placeholder="Weeknights, 9 pm to midnight"></label>
      <label class="fld">Favorite job<select data-pf="job"><option value="">None</option>${jobs.map((j) => `<option ${p.job === j.name ? "selected" : ""}>${esc(j.name)}</option>`).join("")}</select></label>
      <fieldset><legend>What I like doing</legend><div class="st-checks">${PF_TAGS.map((t) => chk("tags", t, t, 8)).join("")}</div></fieldset></section>
    <section class="panel"><h2>Banner</h2><div class="pf-bans">${PF_BANNERS.map((b, i) => `<button data-pf-ban="${b}" aria-pressed="${(p.banner || PF_BANNERS[0]) === b}" aria-label="Image ${i + 1}">${picImg(b)}</button>`).join("")}</div>
      <div class="st-sws">${[["", "Same as the app", "var(--gold)"], ...Object.values(RG_COLORS).map(([l, h]) => [h, l, h])].map(([v, l, bg]) => `<button class="rg-sw" data-pf-color="${v}" aria-pressed="${p.color === v}"><i style="background:${bg}"></i>${l}</button>`).join("")}</div></section>
    <section class="panel"><h2>Featured <span class="muted small">${p.items.length} of 6</span></h2>
      ${p.items.length ? `<div class="pf-items">${p.items.map((x, i) => pfItem(x, `<button class="remove" data-pf-del="${i}" aria-label="Remove">×</button>`)).join("")}</div>` : ""}
      <div class="picker-row"><select id="pfColl" aria-label="Collection">${PF_COLL.map(([c, l]) => `<option value="${c}" ${c === k.coll ? "selected" : ""}>${l}</option>`).join("")}</select><input id="pfQ" type="search" value="${esc(k.q)}" placeholder="Search" aria-label="Search for an item"></div><div id="pfPick"></div></section>
    ${d?.fights.length ? `<section class="panel"><h2>Fights to show</h2><p class="muted small">Three at most. If you pick none, the app shows the hardest ones.</p><div class="st-checks">${d.fights.slice(0, 40).map((f) => chk("fights", f.name, `${f.name} (${f.pct})`, 3)).join("")}</div></section>` : ""}
    ${d ? `<section class="panel"><h2>Badges shown first</h2><div class="st-checks">${d.badges.map((b) => chk("badges", b.k, b.label, 3)).join("")}</div></section>` : ""}
    <section class="panel"><h2>Who can see my profile</h2><div class="st-checks one"><label><input type="radio" name="pfVis" value="amis" ${p.vis !== "tous" ? "checked" : ""}> My friends</label><label><input type="radio" name="pfVis" value="tous" ${p.vis === "tous" ? "checked" : ""}> Every player who has an account</label></div>
      <fieldset><legend>Hide from others</legend><div class="st-checks">${[["level", "My level and everything with it"], ["fights", "My fights and scores"], ["badges", "My badges"], ["photos", "My photos in the profile"]].map(([v, l]) => chk("hide", v, l)).join("")}</div></fieldset>
      <p class="muted small">Only your friends can see your photos, even if your profile is open to everyone.</p></section>
    <div class="pf-act"><button class="primary" id="pfSave">Save</button><button class="ghost" id="pfCancel">Cancel</button></div></div>`;
}
function pfDrawPick() {
  const $p = document.getElementById("pfPick"); if (!$p) return;
  const k = soUi.pick, p = soUi.draft, nq = norm(k.q), l = state.lists[k.coll], items = l?.items || (l?.error ? pfNeed(k.coll) : []); // absent de FFXIV Collect : le catalogue suffit pour choisir
  if (!items.length) { $p.innerHTML = `<p class="loading">Loading…</p>`; return; }
  const has = items.some((i) => i._owned), list = items.filter((i) => (!nq || norm(i.name).includes(nq)) && !p.items.some(([c, id]) => c === k.coll && id === i.id)).sort((a, b) => !!b._owned - !!a._owned).slice(0, 24);
  $p.innerHTML = `<p class="muted small">${has ? "What you own comes first." : "The app can't see what you own in this collection: pick freely."}</p><div class="pf-pick">${list.map((i) => `<button data-pf-add="${i.id}" ${p.items.length >= 6 ? "disabled" : ""}><img src="${esc(i.icon || i.image)}" alt="" loading="lazy"><span>${esc(i.name)}</span></button>`).join("") || `<p class="muted">Nothing with that name.</p>`}</div>`;
}
function bindEdit($t) {
  const p = soUi.draft, $e = $t.querySelector("#pfEdit"); if (!$e) return; pfDrawPick();
  $e.addEventListener("input", (e) => { const t = e.target; if (t.dataset.pf) p[t.dataset.pf] = t.value; else if (t.id === "pfQ") { soUi.pick.q = t.value; pfDrawPick(); } });
  $e.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.pfIn) { const f = t.dataset.pfIn; p[f] = t.checked ? [...p[f], t.value] : p[f].filter((x) => x !== t.value); if (["fights", "badges", "tags"].includes(f)) renderTab(); }
    else if (t.name === "pfVis") p.vis = t.value; else if (t.id === "pfColl") { soUi.pick = { coll: t.value, q: "" }; renderTab(); }
  });
  $e.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.pfBan) { p.banner = +d.pfBan; renderTab(); } else if ("pfColor" in d) { p.color = d.pfColor; renderTab(); }
    else if (d.pfDel) { p.items.splice(+d.pfDel, 1); renderTab(); } else if (d.pfAdd) { p.items = [...p.items, [soUi.pick.coll, +d.pfAdd]]; renderTab(); }
    else if (b.id === "pfCancel" || b.id === "pfSave") {
      if (b.id === "pfSave") { persoSave("profil", p); if (soTok()) await soDo(b, "profile", p, () => { delete so.players[state.charId]; }); }
      soUi.edit = false; soUi.draft = null; renderTab(); scrollTo(0, 0);
    }
  });
}

/* ---------- Connexion : un code dans la présentation du Lodestone ---------- */
function connectHtml(what) {
  const c = so.claim;
  if (!so.st) return `<p class="loading">Connecting to the shared server…</p>`;
  if (!so.st.on) return `<div class="notice"><b>The shared part is not available.</b><br>${esc(so.st.why)}<br><br><button class="ghost" data-so="retry">Try again</button></div>`;
  if (soTok() && !so.me) return so.err ? `<div class="notice">${esc(so.err)}<br><br><button class="ghost" data-so="retry">Try again</button></div>` : `<p class="loading">Loading…</p>`;
  return `<section class="panel sx-join"><h2>${what}</h2>
    ${c ? `<ol><li>Copy this code: <code>${esc(c.code)}</code> <button class="ghost small" data-so="copy">Copy</button></li>
        <li><span>Open <a href="https://eu.finalfantasyxiv.com/lodestone/my/setting/profile/" target="_blank" rel="noopener">your Lodestone character profile</a>, paste the code into it and save.</span></li>
        <li>Come back here and verify. You can delete the code right after.</li></ol>
        <button class="primary" data-so="verify">I added the code, verify</button> <button class="ghost" data-so="nocode">Cancel</button>`
      : `<p>Create an account for ${esc(state.char.name)}. No password and no email address: you prove the character is yours by putting a code on your Lodestone page.</p>
        <button class="primary" data-so="start">Create my account or sign in</button>`}
    <p class="error" role="status">${esc(so.msg)}</p>
    ${soLocal() ? `<p class="muted small">For now, the app only runs on your PC. Your friends can join you once it is online.</p>` : ""}</section>`;
}
async function soConnect(act, b) {
  so.msg = "";
  try {
    if (act === "retry") { so.st = null; so.err = ""; renderTab(); return soLoad(); }
    if (act === "nocode") so.claim = null;
    if (act === "copy") { await navigator.clipboard.writeText(so.claim.code); b.textContent = "Copied"; return; }
    if (act === "start") { b.disabled = true; so.claim = { ...await soCall("start", { char: String(state.charId) }), for: state.charId }; }
    if (act === "verify") {
      b.disabled = true; b.textContent = "Verifying…"; const r = await soCall("verify", { claim: so.claim.claim });
      localStorage.setItem(soKey(), r.token); so.claim = null; await soCall("profile", pfGet()).catch(() => {}); so.for = ""; await soLoad(); return renderTab();
    }
  } catch (e) { so.msg = e.message; if (e.code === "expired") so.claim = null; }
  renderTab();
}

/* ---------- Photos ---------- */
const soPics = new Map(); // photo -> adresse locale ; elles demandent le compte, une simple balise image ne suffit pas
async function soPic(f) {
  if (!soPics.has(f)) soPics.set(f, fetch(`${soBase()}/api/social/photo/${f}`, { headers: { Authorization: "Bearer " + soTok() } }).then((r) => { if (!r.ok) throw 0; return r.blob(); }).then((b) => URL.createObjectURL(b)).catch((e) => { soPics.delete(f); throw e; }));
  return soPics.get(f);
}
function soFillPics($r) {
  const go = (i) => soPic(i.dataset.soPh).then((u) => { i.src = u; }, () => { i.alt = "Photo unavailable"; });
  const io = new IntersectionObserver((l) => l.forEach((x) => { if (x.isIntersecting) { io.unobserve(x.target); go(x.target); } }), { rootMargin: "600px" });
  $r.querySelectorAll("[data-so-ph]").forEach((i) => io.observe(i));
}
async function soFeed(more) {
  if (so.busy) return; so.busy = true;
  try { const r = await soCall("feed", null, more ? `?before=${so.feed.at(-1).at}` : ""); so.feed = more ? [...so.feed, ...r.posts] : r.posts; so.more = r.more; localStorage.setItem("soSeen:" + state.charId, String(Date.now())); }
  catch (e) { so.feed ||= []; toolAlertQuiet(e.message); }
  so.busy = false; soDraw();
}
const heart = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.4 3.5 9.3A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8.5 2.5c0 6.1-8.5 11.2-8.5 11.2Z"/></svg>`;
const likeHtml = (p) => `<button class="sx-like" data-so-like="${p.id}" aria-pressed="${p.liked}" title="${esc(p.who.join(", ") || "Like")}">${heart}<span>${p.likes || ""}</span><span class="sx-sr">Like</span></button>`;
const postHtml = (p) => `<article class="sx-post"><header><button class="sx-who" data-so-player="${p.by.id}">${soFace(p.by)}<span><b>${esc(p.by.name)}</b><small>${soAgo(p.at)}</small></span></button>${p.mine ? `<button class="ghost small" data-so-unpost="${p.id}">Delete</button>` : ""}</header>
  <button class="sx-img" data-so-zoom="${esc(p.photo)}" style="aspect-ratio:${p.w} / ${p.h}" aria-label="Enlarge the photo"><img data-so-ph="${esc(p.photo)}" alt="${esc(p.text)}"></button>
  <footer>${likeHtml(p)}${p.text ? `<p>${esc(p.text)}</p>` : ""}</footer></article>`;
function photosHtml() {
  if (!so.feed) { soFeed(); return `<p class="loading">Loading photos…</p>`; }
  return `<div class="sx-bar"><label class="primary sx-file">Post a photo<input type="file" id="soFile" accept="image/png,image/jpeg,image/webp"></label><span class="muted small">Only your friends can see your photos.</span></div>
    ${so.feed.length ? `<div class="sx-feed">${so.feed.map(postHtml).join("")}</div>${so.more ? `<p style="text-align:center"><button class="ghost" id="soMore">Show more</button></p>` : ""}` : `<section class="panel"><h2>No photos yet</h2><p>Post your first screenshot, or add friends to see theirs.</p></section>`}`;
}
// La photo est redessinée avant l'envoi : plus légère, et sans les informations cachées du fichier (lieu, appareil)
async function soShrink(file) {
  const im = await createImageBitmap(file).catch(() => { throw new Error("This image can't be read."); }), k = Math.min(1, 1920 / Math.max(im.width, im.height)), c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); const x = c.getContext("2d"); x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return { photo: c.toDataURL("image/jpeg", .86), w: c.width, h: c.height };
}
async function soCompose(file) {
  let p; try { p = await soShrink(file); } catch (e) { return toolAlertQuiet(e.message); }
  modalWide(`<h3>Post a photo</h3><img class="sx-prev" src="${p.photo}" alt="Preview"><label class="fld">Caption (optional)<textarea id="soText" maxlength="500" rows="3"></textarea></label><p class="muted small">Your friends will see it. Watch out for names and chat visible on screen.</p><button class="primary" id="soSend">Post</button>`);
  document.getElementById("soSend").addEventListener("click", (e) => soDo(e.target, "post", { ...p, text: document.getElementById("soText").value }, (r) => { so.feed = [r, ...(so.feed || [])]; delete so.players[state.charId]; soClose(); soDraw(); }));
}
const soClose = () => $modal.querySelector(".modal__close").click();

/* ---------- Groupes et événements ---------- */
const GR_KIND = { cl: "Free company", ls: "Linkshell", cwls: "Cross-world linkshell", autre: "Group" }, GR_ROLE = { chef: "Leader", officier: "Officer", membre: "Member" };
const EV_KIND = ["Raid", "Extreme trial", "Ultimate", "Dungeon", "Treasure map", "Farm", "Exploration", "Hunts", "Photo", "Hangout", "Other"], EV_ROLE = { tank: "Tank", heal: "Healer", dps: "DPS" }, EV_SAY = [["oui", "I'm in"], ["peut", "Maybe"], ["non", "No"]];
const soJobs = () => state.char.roles.flatMap((r) => r.jobs.filter((j) => j.level > 0).map((j) => [j.name, /tank/i.test(r.role) ? "tank" : /healer/i.test(r.role) ? "heal" : /dps/i.test(r.role) ? "dps" : "", j.level]));
function evHtml(e) {
  const d = new Date(e.at), n = (s) => e.list.filter((x) => x.s === s), yes = n("oui"), past = e.at + e.min * 6e4 < Date.now();
  const seats = e.slots ? Object.keys(EV_ROLE).filter((r) => e.slots[r]).map((r) => `${EV_ROLE[r]} ${yes.filter((x) => x.role === r && !x.bench).length}/${e.slots[r]}`).join(", ") : "";
  return `<article class="ev${e.off ? " off" : ""}"><time datetime="${d.toISOString()}"><b>${d.getDate()}</b>${d.toLocaleDateString("en-GB", { month: "short" })}</time>
    <div class="ev-main"><button class="ev-t" data-ev-open="${e.id}">${esc(e.title)}</button><p class="muted small">${soDate(e.at)} to ${soHour(e.at)}, ${esc(e.group)}${e.kind ? `, ${esc(e.kind)}` : ""}</p>
      <p class="ev-n">${yes.length ? `<b>${yes.length}</b> ${yes.length > 1 ? "coming" : "coming"}` : past ? "Nobody came" : "Nobody signed up"}${n("peut").length ? `, ${n("peut").length} maybe` : ""}${seats ? ` <span class="muted">(${seats})</span>` : ""}</p>
      <div class="ev-faces">${yes.slice(0, 10).map((x) => `<span title="${esc(x.name)}${x.job ? `, ${esc(x.job)}` : ""}">${soFace(x)}</span>`).join("")}</div></div>
    ${e.off ? `<span class="tag no">Cancelled</span>` : past ? "" : `<div class="ev-say">${EV_SAY.map(([k, l]) => `<button class="ghost" data-ev-say="${k}" data-ev="${e.id}" aria-pressed="${e.mine?.s === k}">${l}</button>`).join("")}</div>`}</article>`;
}
function groupesHtml() {
  const m = so.me, g = m.groups.find((x) => x.id === soUi.group), ev = m.events.filter((e) => !g || e.g === g.id), can = m.groups.filter((x) => x.open || x.role !== "membre");
  const fc = m.me.fc, inFc = m.groups.some((x) => x.kind === "cl" && x.name === fc?.name);
  return `<div class="sx-cols"><div><div class="sx-bar"><h2 class="gd-h">${g ? `${esc(g.name)} events` : "Upcoming events"}</h2>${(g ? can.includes(g) : can.length) ? `<button class="primary" data-ev-new>Create an event</button>` : ""}</div>
      ${ev.length ? ev.map(evHtml).join("") : `<section class="panel"><p>${m.groups.length ? "Nothing planned yet." : "Join or create a group to see its events here."}</p></section>`}
      ${g ? soUi.past?.g === g.id ? `<h2 class="gd-h">Past</h2>${soUi.past.l.map(evHtml).join("") || `<p class="muted">None.</p>`}` : `<button class="ghost" data-gr-past>See past events</button>` : ""}</div>
    <aside><section class="panel"><h2>My groups</h2>${m.groups.map((x) => `<button class="sx-gr" data-gr="${x.id}" aria-pressed="${x.id === soUi.group}"><b>${esc(x.name)}</b><small>${GR_KIND[x.kind]}, ${x.n} member${x.n > 1 ? "s" : ""}</small></button>`).join("") || `<p class="muted">No group.</p>`}
      ${fc && !inFc ? `<button class="ghost wide" data-gr-fc>Join ${esc(fc.name)}</button>` : ""}
      <form id="grJoin" class="sx-code"><input name="code" placeholder="Invite code" aria-label="Invite code" required maxlength="20" autocomplete="off"><button class="ghost">Join</button></form><button class="ghost wide" data-gr-new>Create a group</button></section>
      ${g ? `<section class="panel"><h2>${esc(g.name)}</h2>${g.info ? `<p>${esc(g.info)}</p>` : ""}${g.code ? `<p class="small">Invite code <code>${g.code}</code> <button class="ghost small" data-gr-copy="${g.code}">Copy</button></p>` : ""}
        <ul class="sx-mem">${g.members.map((x) => `<li><button class="sx-who" data-so-player="${x.id}">${soFace(x)}<span><b>${esc(x.name)}</b><small>${GR_ROLE[x.role]}</small></span></button>${x.id !== m.me.id && g.role !== "membre" && x.role !== "chef" ? `<details class="sx-menu"><summary aria-label="Manage ${esc(x.name)}">⋯</summary><div>${g.role === "chef" ? `<button data-gr-act="role" data-role="${x.role === "officier" ? "membre" : "officier"}" data-id="${x.id}">${x.role === "officier" ? "Back to member" : "Make officer"}</button><button data-gr-act="role" data-role="chef" data-id="${x.id}">Make leader</button>` : ""}${g.role === "chef" || x.role === "membre" ? `<button data-gr-act="kick" data-id="${x.id}">Remove from the group</button>` : ""}</div></details>` : ""}</li>`).join("")}</ul>
        <p>${g.role !== "membre" ? `<button class="ghost small" data-gr-edit>Group settings</button> ` : ""}<button class="ghost small" data-gr-act="leave">Leave</button></p></section>` : ""}</aside></div>`;
}
const soUp = (e) => { const i = so.me.events.findIndex((x) => x.id === e.id); if (i >= 0) so.me.events[i] = e; else so.me.events.push(e); so.me.events = so.me.events.filter((x) => !x.off).sort((a, b) => a.at - b.at); };
function evShow(id) {
  const e = [...so.me.events, ...(soUi.past?.l || [])].find((x) => x.id === id); if (!e) return;
  const past = e.at + e.min * 6e4 < Date.now(), row = (x) => `<li><button class="sx-who" data-so-player="${x.id}">${soFace(x)}<span><b>${esc(x.name)}</b><small>${esc([x.job, x.role && !x.job ? EV_ROLE[x.role] : "", x.note].filter(Boolean).join(", "))}</small></span></button></li>`;
  const sec = (t, l) => l.length ? `<h4>${t} <span class="muted">${l.length}</span></h4><ul class="sx-mem">${l.map(row).join("")}</ul>` : "", yes = e.list.filter((x) => x.s === "oui"), m = e.mine;
  modalWide(`<h3>${esc(e.title)}</h3><p class="muted">${soDate(e.at)}, ${soHour(e.at)} to ${soHour(e.at + e.min * 6e4)}<br>${esc(e.group)}, organized by ${esc(e.by)}</p>${e.off ? `<p><span class="tag no">Cancelled</span></p>` : ""}${e.info ? `<p class="ev-info">${esc(e.info)}</p>` : ""}
    ${past || e.off ? "" : `<form id="evForm" class="ev-form"><div class="ev-say">${EV_SAY.map(([k, l]) => `<label><input type="radio" name="s" value="${k}" ${(m?.s || "oui") === k ? "checked" : ""}> ${l}</label>`).join("")}</div>
      <label class="fld">My job<select name="job"><option value="">Not chosen yet</option>${soJobs().map(([j, , l]) => `<option value="${esc(j)}" ${m?.job === j ? "selected" : ""}>${esc(j)}, level ${l}</option>`).join("")}</select></label><label class="fld">Note<input name="note" maxlength="120" value="${esc(m?.note || "")}" placeholder="I'll be there around 9:15 pm"></label>
      <button class="primary">${m ? "Change my answer" : "Answer"}</button></form>`}
    ${e.slots ? Object.entries(EV_ROLE).filter(([r]) => e.slots[r]).map(([r, l]) => sec(`${l}, ${e.slots[r]} place${e.slots[r] > 1 ? "s" : ""}`, yes.filter((x) => x.role === r && !x.bench))).join("") + sec("On standby", yes.filter((x) => x.bench)) + sec("Other", yes.filter((x) => !x.role || (!e.slots[x.role] && !x.bench))) : sec("Coming", yes)}
    ${sec("Maybe", e.list.filter((x) => x.s === "peut"))}${sec("Not coming", e.list.filter((x) => x.s === "non"))}
    ${e.edit && !past ? `<p>${e.off ? "" : `<button class="ghost small" id="evEdit">Edit</button> `}<button class="ghost small" id="evOff">${e.off ? "Restore" : "Cancel the event"}</button></p>` : ""}`);
  document.getElementById("evForm")?.addEventListener("submit", (x) => { x.preventDefault(); const f = x.target, job = f.job.value; soDo(f.querySelector("button"), "going", { id, s: f.s.value, job, role: soJobs().find(([j]) => j === job)?.[1] || "", note: f.note.value }, (r) => { soUp(r); soDraw(); evShow(id); }); });
  document.getElementById("evEdit")?.addEventListener("click", () => evForm(e));
  document.getElementById("evOff")?.addEventListener("click", (x) => { if (e.off || confirm(`Cancel “${e.title}”? People who signed up will see it in the group's past events.`)) soDo(x.target, "eventOff", { id, off: !e.off }, () => { soUi.past = null; soClose(); soLoad(); }); });
  bindPlayers($modalBody);
}
function evForm(e) {
  const can = so.me.groups.filter((x) => x.open || x.role !== "membre"), pad = (n) => String(n).padStart(2, "0"), d = e ? new Date(e.at) : new Date(new Date().setHours(21, 0, 0, 0) + (new Date().getHours() >= 20 ? 864e5 : 0));
  const s = e?.slots, seat = (r) => `<label class="fld">${EV_ROLE[r]}<input name="${r}" type="number" min="0" max="48" value="${s ? s[r] : ""}" placeholder="free"></label>`;
  modalWide(`<h3>${e ? "Edit the event" : "Create an event"}</h3><form id="evNew" class="ev-form">
    ${e ? "" : `<label class="fld">Group<select name="g">${can.map((g) => `<option value="${g.id}" ${g.id === soUi.group ? "selected" : ""}>${esc(g.name)}</option>`).join("")}</select></label>`}
    <label class="fld">Title<input name="title" required maxlength="80" value="${esc(e?.title || "")}" placeholder="Treasure map night"></label>
    <label class="fld">Type<select name="kind">${EV_KIND.map((k) => `<option ${e?.kind === k ? "selected" : ""}>${k}</option>`).join("")}</select></label>
    <div class="fld3"><label class="fld">Day<input name="day" type="date" required value="${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}"></label><label class="fld">Time<input name="hour" type="time" required value="${pad(d.getHours())}:${pad(d.getMinutes())}"></label>
      <label class="fld">Length<select name="min">${[30, 60, 90, 120, 180, 240, 300].map((m) => `<option value="${m}" ${(e?.min || 120) === m ? "selected" : ""}>${m < 60 ? m + " min" : `${Math.floor(m / 60)} h${m % 60 ? " " + m % 60 : ""}`}</option>`).join("")}</select></label></div>
    <fieldset><legend>Slots per role (optional)</legend><p class="muted small">When a role is full, the next people go on standby.</p><div class="fld3">${Object.keys(EV_ROLE).map(seat).join("")}</div><p>${[["4", 1, 1, 2], ["8", 2, 2, 4], ["24", 3, 6, 15]].map(([l, ...x]) => `<button type="button" class="ghost small" data-seats="${x}">${l} players</button>`).join(" ")}</p></fieldset>
    <label class="fld">Details<textarea name="info" maxlength="1000" rows="4" placeholder="Meeting point, strat, required gear">${esc(e?.info || "")}</textarea></label><button class="primary">${e ? "Save" : "Create"}</button></form>`);
  const f = document.getElementById("evNew"); f.querySelectorAll("[data-seats]").forEach((b) => b.addEventListener("click", () => b.dataset.seats.split(",").forEach((n, i) => { f[Object.keys(EV_ROLE)[i]].value = n; })));
  f.addEventListener("submit", (x) => { x.preventDefault(); const seats = Object.keys(EV_ROLE).map((r) => [r, +f[r].value || 0]);
    soDo(f.querySelector(".primary"), "event", { id: e?.id, g: f.g?.value, title: f.title.value, kind: f.kind.value, info: f.info.value, at: new Date(`${f.day.value}T${f.hour.value}`).getTime(), min: +f.min.value, slots: seats.some(([, n]) => n) ? Object.fromEntries(seats) : null }, (r) => { soUp(r); soDraw(); evShow(r.id); }); });
}
function grForm(g) {
  const fc = so.me.me.fc;
  modalWide(`<h3>${g ? "Group settings" : "Create a group"}</h3><form id="grNew" class="ev-form">
    ${g ? "" : `<label class="fld">Type<select name="kind"><option value="ls">Linkshell</option><option value="cwls">Cross-world linkshell</option>${fc ? `<option value="cl">My free company, ${esc(fc.name)}</option>` : ""}<option value="autre">Other group</option></select></label>`}
    ${g?.kind === "cl" ? "" : `<label class="fld" id="grName">Name<input name="name" required maxlength="40" value="${esc(g?.name || "")}"></label>`}
    <label class="fld">Description<textarea name="info" maxlength="300" rows="3">${esc(g?.info || "")}</textarea></label>
    <label class="al-row"><input type="checkbox" name="open" ${!g || g.open ? "checked" : ""}><span>Every member can create events and invite people</span></label>
    <button class="primary">${g ? "Save" : "Create"}</button> ${g ? `<button type="button" class="ghost" id="grCode">Change the invite code</button>` : ""}</form>`);
  const f = document.getElementById("grNew"), $n = document.getElementById("grName");
  f.kind?.addEventListener("change", () => { const cl = f.kind.value === "cl"; $n.hidden = cl; f.name.required = !cl; });
  const nameEl = f.elements.namedItem("name");
  f.addEventListener("submit", (e) => { e.preventDefault(); const b = { info: f.info.value, open: f.open.checked, name: nameEl?.value || "" }; soDo(f.querySelector(".primary"), g ? "groupSet" : "group", g ? { ...b, g: g.id, act: "edit" } : { ...b, kind: f.kind.value }, (r) => { soUi.group = r.id; soClose(); soLoad(); }); });
  document.getElementById("grCode")?.addEventListener("click", (e) => soDo(e.target, "groupSet", { g: g.id, act: "code" }, () => { soClose(); soLoad(); }));
}

/* ---------- Amis ---------- */
function amisHtml() {
  const m = so.me, row = (p, b) => `<li><button class="sx-who" data-so-player="${p.id}">${soFace(p)}<span><b>${esc(p.name)}</b><small>${esc(p.world)}</small></span></button><span class="sx-btns">${b}</span></li>`, act = (p, a, l, c = "ghost") => `<button class="${c} small" data-fr="${a}" data-id="${p.id}" data-name="${esc(p.name)}">${l}</button>`;
  const known = new Set([m.me.id, ...m.friends.map((x) => x.id), ...m.sent.map((x) => x.id)]);
  return `<div class="sx-cols"><div>
    ${m.got.length ? `<section class="panel"><h2>Requests received</h2><ul class="sx-mem">${m.got.map((p) => row(p, act(p, "accept", "Accept", "primary") + act(p, "refuse", "Decline"))).join("")}</ul></section>` : ""}
    <section class="panel"><h2>My friends <span class="muted small">${m.friends.length || ""}</span></h2>${m.friends.length ? `<ul class="sx-mem grid">${m.friends.map((p) => row(p, act(p, "compare", "Compare"))).join("")}</ul>` : `<p class="muted">Search for a player to send them a request.</p>`}</section></div>
    <aside><section class="panel"><h2>Add a friend</h2><form id="soFind" class="sx-find"><input name="name" placeholder="First Last" aria-label="Character name" required minlength="2" autocomplete="off"><input name="world" placeholder="World" aria-label="World" value="${esc((state.char.world || "").split(" ")[0])}"><button class="primary">Search</button></form>
      ${so.found ? so.found.length ? `<ul class="sx-mem">${so.found.map((p) => row(p, known.has(p.id) ? `<span class="muted small">already done</span>` : act(p, "ask", "Ask"))).join("")}</ul>` : `<p class="muted">No character found.</p>` : ""}<p class="muted small">They need an account in the app.</p></section>
      ${m.sent.length ? `<section class="panel"><h2>Requests sent</h2><ul class="sx-mem">${m.sent.map((p) => row(p, act(p, "cancel", "Cancel"))).join("")}</ul></section>` : ""}
      ${m.blocked.length ? `<section class="panel"><h2>Blocked</h2><ul class="sx-mem">${m.blocked.map((p) => row(p, act(p, "unblock", "Unblock"))).join("")}</ul></section>` : ""}</aside></div>`;
}
function playerHtml() {
  const id = soUi.who, s = so.players[id];
  if (!s) { so.players[id] = { loading: true }; soCall("player", null, `?id=${encodeURIComponent(id)}`).then((r) => { so.players[id] = r; }, (e) => { so.players[id] = { err: e.message }; }).then(soDraw); return `<p class="loading">Loading the profile…</p>`; }
  if (s.loading) return `<p class="loading">Loading the profile…</p>`;
  const back = `<p><button class="gp-crumb" data-so-back>← ${SO_VIEWS.find(([k]) => k === soView())[1]}</button></p>`;
  if (s.err) return back + `<div class="notice">${esc(s.err)}</div>`;
  const b = (a, l, c = "ghost") => `<button class="${c}" data-fr="${a}" data-id="${s.id}" data-name="${esc(s.name)}">${l}</button>`;
  const actions = s.rel === "moi" ? "" : (s.blocked ? b("unblock", "Unblock") : (s.rel === "ami" ? b("compare", "Compare") + b("remove", "Remove from my friends") : s.rel === "recue" ? b("accept", "Accept their request", "primary") : s.rel === "envoyee" ? b("cancel", "Cancel my request") : b("ask", "Send a friend request", "primary")) + b("block", "Block"));
  return back + (s.closed ? `<section class="panel sx-closed">${soFace(s, "big")}<h2>${esc(s.name)}${starHtml(s.id)}</h2><p class="muted">${esc(s.world)}. Their profile is for friends only.</p><div class="pf-act">${actions}</div></section>` : profileHtml(s, s.profile, s.level, { photos: s.photos, actions }));
}
const soOpenPlayer = (id) => { if (!$modal.classList.contains("hidden")) soClose(); if (id === String(state.charId)) Object.assign(soUi, { view: "profil", who: "" }); else soUi.who = id; delete so.players[id]; renderTab(); scrollTo(0, 0); };
const bindPlayers = ($r) => $r.querySelectorAll("[data-so-player]").forEach((b) => b.addEventListener("click", () => soOpenPlayer(b.dataset.soPlayer)));
async function soFriend(b) {
  const { fr, id, name } = b.dataset;
  if (fr === "compare") { const p = so.me.friends.find((x) => x.id === id); if (p && !state.friends.some((f) => f.id === id)) { state.friends.push({ id: p.id, name: p.name, world: p.world, avatar: p.avatar }); saveFriends(); } state.duelFriend = id; Object.assign(soUi, { view: "comparer", who: "" }); renderTab(); return scrollTo(0, 0); }
  if (fr === "remove" && !confirm(`Remove ${name} from your friends?`)) return; if (fr === "block" && !confirm(`Block ${name}? You will no longer see each other's profiles or photos.`)) return;
  await soDo(b, "friend", { id, act: fr }, async () => { so.players = {}; so.feed = null; await soLoad(); });
}

/* ---------- Affichage de l'onglet ---------- */
function soHtml() {
  const v = soView(), need = { photos: "Share your photos with your friends", groupes: "Organize events with your free company or linkshell", amis: "Find your friends in the app" }[v], n = (k) => so.me ? k === "amis" ? so.me.got.length : k === "groupes" ? so.me.events.filter((e) => !e.mine).length : k === "photos" ? +(so.me.lastPost > (+localStorage.getItem("soSeen:" + state.charId) || 0)) && "new" : 0 : 0;
  const nav = `<nav class="sx-nav" aria-label="Friends">${SO_VIEWS.map(([k, l]) => `<button data-so-view="${k}" class="${v === k ? "active" : ""}"${v === k ? ` aria-current="page"` : ""}>${l}${n(k) ? ` <i>${n(k)}</i>` : ""}</button>`).join("")}</nav>`;
  if (v === "comparer") return nav + friendsHtml();
  const ready = soTok() && so.me && so.for === soKey();
  if (soUi.who) return nav + (ready ? playerHtml() : connectHtml(need || "Sign in to see this profile"));
  if (v === "profil") return nav + myProfileHtml();
  return nav + (!ready ? connectHtml(need) : v === "photos" ? photosHtml() : v === "groupes" ? groupesHtml() : amisHtml());
}
function bindSo($t) {
  $t.querySelectorAll("[data-so-view]").forEach((b) => b.addEventListener("click", () => { Object.assign(soUi, { view: b.dataset.soView, who: "", edit: false, draft: null }); renderTab(); }));
  if (soView() === "comparer") return bindFriends();
  if (so.for !== soKey()) soLoad();
  if (soTok() && so.me && soView() === "profil" && !so.players[state.charId]) { so.players[state.charId] = { photos: [] }; soCall("player", null, `?id=${state.charId}`).then((r) => { so.players[state.charId] = r; if (r.photos?.length && !soUi.edit) soDraw(); }, () => {}); }
  bindEdit($t); bindPlayers($t); soFillPics($t);
  $t.querySelectorAll("[data-so]").forEach((b) => b.addEventListener("click", () => soConnect(b.dataset.so, b)));
  $t.querySelectorAll("[data-pf-edit]").forEach((b) => b.addEventListener("click", () => { soUi.edit = true; soUi.draft = JSON.parse(JSON.stringify(pfGet())); renderTab(); scrollTo(0, 0); }));
  $t.querySelector("#lvFresh")?.addEventListener("click", (e) => { e.target.disabled = true; e.target.textContent = "Calculating…"; lvGet(state.charId, true); });
  $t.querySelector("[data-so-back]")?.addEventListener("click", () => { soUi.who = ""; renderTab(); });
  $t.querySelectorAll("[data-fr]").forEach((b) => b.addEventListener("click", () => soFriend(b)));
  $t.querySelectorAll("[data-so-zoom]").forEach((b) => b.addEventListener("click", () => { const f = document.createElement("figure"), i = b.querySelector("img"); if (!i.src) return; f.className = "strat-img"; f.appendChild(Object.assign(new Image(), { src: i.src, alt: i.alt })); openLightbox(f); }));
  $t.querySelector("#soFile")?.addEventListener("change", (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) soCompose(f); });
  $t.querySelector("#soMore")?.addEventListener("click", () => soFeed(true));
  $t.querySelectorAll("[data-so-like]").forEach((b) => b.addEventListener("click", (e) => { const on = b.getAttribute("aria-pressed") !== "true"; if (on && e.clientX) animBurst(e.clientX, e.clientY, 8, ["#ff7a94", "#ffc2ce", "#fff"]); soDo(b, "like", { id: b.dataset.soLike, on }, (r) => { so.feed = so.feed.map((p) => p.id === r.id ? r : p); b.setAttribute("aria-pressed", r.liked); b.title = r.who.join(", ") || "Like"; b.children[1].textContent = r.likes || ""; }); }));
  $t.querySelectorAll("[data-so-unpost]").forEach((b) => b.addEventListener("click", () => { if (confirm("Delete this photo for everyone?")) soDo(b, "unpost", { id: b.dataset.soUnpost }, () => { so.feed = so.feed.filter((p) => p.id !== b.dataset.soUnpost); delete so.players[state.charId]; soDraw(); }); }));
  const g = so.me?.groups.find((x) => x.id === soUi.group), on = (s, f) => $t.querySelectorAll(s).forEach((b) => b.addEventListener("click", () => f(b)));
  on("[data-gr]", (b) => { soUi.group = soUi.group === b.dataset.gr ? "" : b.dataset.gr; soUi.past = null; renderTab(); }); on("[data-gr-new]", () => grForm()); on("[data-gr-edit]", () => grForm(g)); on("[data-ev-new]", () => evForm()); on("[data-ev-open]", (b) => evShow(b.dataset.evOpen));
  on("[data-gr-copy]", (b) => navigator.clipboard.writeText(b.dataset.grCopy).then(() => { b.textContent = "Copied"; }, () => {}));
  on("[data-gr-fc]", (b) => soDo(b, "join", { fc: true }, (r) => { soUi.group = r.id; return soLoad(); }).then(() => {}));
  on("[data-gr-past]", (b) => { b.disabled = true; soCall("past", null, `?g=${g.id}`).then((r) => { soUi.past = { g: g.id, l: r.events }; renderTab(); }, (e) => toolAlertQuiet(e.message)); });
  on("[data-gr-act]", (b) => { const a = b.dataset.grAct, n = b.closest("li")?.querySelector("b").textContent; if (a === "leave" && !confirm(`Leave ${g.name}?${g.n === 1 ? " You are the last person: the group and its events will be deleted." : ""}`)) return; if (a === "kick" && !confirm(`Remove ${n} from the group? They won't be able to come back.`)) return; soDo(b, "groupSet", { g: g.id, act: a, id: b.dataset.id, role: b.dataset.role }, () => { if (a === "leave") soUi.group = ""; return soLoad(); }); });
  on("[data-ev-say]", (b) => { const e = so.me.events.find((x) => x.id === b.dataset.ev), same = e.mine?.s === b.dataset.evSay; soDo(b, "going", { id: e.id, s: same ? "" : b.dataset.evSay, job: e.mine?.job, role: e.mine?.role, note: e.mine?.note }, (r) => { soUp(r); soDraw(); if (!same && b.dataset.evSay === "oui" && !r.mine.job) evShow(e.id); }); });
  $t.querySelector("#grJoin")?.addEventListener("submit", (e) => { e.preventDefault(); soDo(e.target.querySelector("button"), "join", { code: e.target.code.value }, (r) => { soUi.group = r.id; return soLoad(); }); });
  $t.querySelector("#soFind")?.addEventListener("submit", async (e) => { e.preventDefault(); const f = e.target, b = f.querySelector("button"); b.disabled = true; try { so.found = (await getJson(`/api/search?name=${encodeURIComponent(f.elements.namedItem("name").value)}&world=${encodeURIComponent(f.world.value)}`)).slice(0, 12); } catch (x) { toolAlertQuiet(x.message); } renderTab(); });
}

/* ---------- Compte, dans les paramètres ---------- */
function soAccountHtml() {
  const m = so.for === soKey() && so.me;
  return `<section class="panel"><h2>Account and shared server</h2>
    ${m ? `<p>Signed in as <b>${esc(m.me.name)}</b>.</p><p><button class="ghost" data-acc="logout">Sign out here</button> <button class="ghost" data-acc="logoutAll">Sign out everywhere</button> <button class="ghost danger" data-acc="deleteAccount">Delete my account</button></p>` : `<p>${soTok() ? esc(so.err || "Loading…") : `No account for ${esc(state.char.name)}.`}</p>${soTok() ? "" : `<p><button class="ghost" data-acc="join">Create my account or sign in</button></p>`}`}
    <form id="soUrl" class="st-row"><label for="soUrlIn">Shared server address</label><span class="sx-code"><input id="soUrlIn" type="url" value="${esc(soBase())}" placeholder="This app's own"><button class="ghost">Change</button></span></form>
    <p class="muted small">Leave it empty unless someone gives you another address. Everyone must use the same one to see each other.</p></section>`;
}
function soBindAccount($t) {
  if (so.for !== soKey()) soLoad();
  $t.querySelectorAll("[data-acc]").forEach((b) => b.addEventListener("click", () => {
    const a = b.dataset.acc, body = {}; if (a === "join") { soUi.view = "amis"; soUi.who = ""; state.tab = "friends"; return render(); }
    if (a === "deleteAccount") { body.name = prompt(`Your account, photos and answers will be deleted for good. Type “${so.me.me.name}” to confirm.`); if (body.name === null) return; }
    soDo(b, a, body, () => { localStorage.removeItem(soKey()); so.for = ""; soPics.clear(); return soLoad(); });
  }));
  $t.querySelector("#soUrl").addEventListener("submit", (e) => {
    e.preventDefault(); const v = document.getElementById("soUrlIn").value.trim(); let u = "";
    if (v) { try { u = new URL(v); } catch { return toolAlertQuiet("This address is not valid."); } if (u.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(u.hostname)) return toolAlertQuiet("The address must start with https://"); u = u.origin === location.origin ? "" : u.origin; }
    u ? localStorage.setItem("socialUrl", u) : localStorage.removeItem("socialUrl"); so.for = ""; so.st = null; soPics.clear(); soLoad();
  });
}
/* ---------- En arrière-plan : nouveautés et rappels d'événements ---------- */
function soRemind(now = Date.now()) {
  if (!so.me || so.for !== soKey()) return;
  for (const e of so.me.events) if (["oui", "peut"].includes(e.mine?.s) && e.at > now && e.at - now <= Math.max(10, alCfg().lead) * 6e4) alOnce(`evt:${e.id}:${e.at}`, e.at, `${e.title}, in ${Math.max(1, Math.round((e.at - now) / 6e4))} min with ${e.group}`, "tab:friends");
}
setInterval(() => {
  if (!state.char || !soTok()) return; soRemind();
  const busy = !$modal.classList.contains("hidden") || soUi.edit || ["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName);
  if (document.visibilityState === "visible" && !busy) soLoad();
}, 60e3);
