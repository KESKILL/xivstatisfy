/* ---------- Chasse aux élites : points d'apparition, rangs S, contrats du jour ----------
   Données du jeu. Points d'apparition : ffxiv-huntmaps-maker (Arkhelyi, MIT), recoupés avec HuntHelper (imaginary-png, MIT).
   Positions des cibles du jour : FFXIV Teamcraft (MIT). Conditions et délais relevés sur FFXIVHunt.com, écrits avec nos mots. */
const HU_EX = ["A Realm Reborn", "Heavensward", "Stormblood", "Shadowbringers", "Endwalker", "Dawntrail"];
const HU_VIEWS = [["map", "Points d'apparition"], ["timer", "Minuteur"], ["daily", "Contrats du jour"], ["gain", "Récompenses"], ["unlock", "Débloquer"]];
const HU_PAGE = { map: "hunt_s_dt.php", timer: "hunt_timer.php?tracker=", daily: "hunt_d_route.php", gain: "hunt_s_dt.php", unlock: "unlock.php" };
const HU_RANK = { S: 0, A: 1, B: 2 };
const huUi = { ex: 5, zone: null, mob: null, q: "", rank: "S", world: null, edit: null, pend: {} };
const huD = () => toolData.chasse?.d;
const huView = () => { const v = localStorage.getItem("huntView"); return HU_VIEWS.some(([k]) => k === v) ? v : "map"; };
const huGet = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } };
const huSet = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const huPc = (z, v) => (v - 1) * z.sf / 41;
const huExSel = () => lostSel("huEx", "Extension", HU_EX.map((n, i) => [i, n]).reverse(), huUi.ex);
const huZones = (ex) => Object.entries(huD().z).filter(([, z]) => z.ex === ex).map(([k, z]) => [+k, z]);
const huFace = (i) => i ? `<img src="${ICON6(i)}" alt="" loading="lazy">` : "";

/* ----- Fenêtres calculables : heure d'Eorzéa, météo, lune ----- */
const huWinCache = new Map();
const huMoonDay = (t) => Math.floor(t / DAY_MS) % 32 + 1; // 1 à 4 : nouvelle lune, 17 à 20 : pleine lune
function huWinFind(w, rates, now) {
  if (w.m) { // pluie qui dure, ou temps sec qui dure
    const S = 8 * HOUR_MS, ok = (k) => w.w.includes(slotWeather(rates, k)) !== !!w.dry; let k = Math.floor(now / S), from = null;
    if (ok(k)) while (ok(k - 1)) k--;
    for (let n = 0; n < 4000; n++, k++) { if (ok(k)) { from ??= k * S; continue; } if (from != null) { const a = from + w.m * 60e3, b = k * S; if (a < b && b > now) return { start: a, end: b }; from = null; } }
    return null;
  }
  if (!w.h) { const M = 32 * DAY_MS, off = (w.moon === "full" ? 16 : 0) * DAY_MS; let s = Math.floor((now - off) / M) * M + off; if (s + 4 * DAY_MS <= now) s += M; return { start: s, end: s + 4 * DAY_MS }; }
  const f = { s: w.h[0], e: w.h[1], w: w.w || [], pw: [] }, d0 = w.moon === "full" ? 17 : 1;
  for (let t = now, i = 0; i < 400; i++) {
    const n = fishNext(f, rates, t); if (!n || !w.moon) return n;
    // on garde seulement la partie de la fenêtre qui tombe sur les 4 jours de lune
    const M = 32 * DAY_MS, a = Math.floor((n.end - 1 - (d0 - 1) * DAY_MS) / M) * M + (d0 - 1) * DAY_MS, lim = w.moon === "full" ? a + 4 * DAY_MS + 3 * HOUR_MS : a + 4 * DAY_MS;
    const s = Math.max(n.start, a), e = Math.min(n.end, lim); if (s < e && e > now && (w.moon !== "full" || n.start >= a)) return { start: s, end: e };
    t = n.end + 1;
  }
  return null;
}
function huWin(id, now = Date.now()) {
  const w = huD().s[id]?.[5]; if (!w) return null; const c = huWinCache.get(id); if (c && c.end > now) return c;
  const r = huWinFind(w, huD().r[huD().m[id][2]] || [], now); if (r) huWinCache.set(id, r); return r;
}
const huWhen = (t) => `${new Date(t).toDateString() === new Date().toDateString() ? "" : new Date(t).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }) + " "}${hhmm(t)}`;
function huWinHtml(id) {
  const w = huD().s[id]?.[5]; if (!w) return ""; const n = huWin(id), now = Date.now(); if (!n) return `<div class="small muted">Pas de bon moment trouvé dans les 60 prochains jours.</div>`;
  return n.start <= now ? `<div class="small"><span class="tag ok">Conditions réunies</span> encore ${inTxt(n.end - now)}</div>` : `<div class="small">🕐 Prochain bon moment : <b>${huWhen(n.start)}</b> à ${hhmm(n.end)} (dans ${inTxt(n.start - now)})</div>`;
}

/* ----- Récompenses (relevées sur FFXIV Hunt, noms et images du jeu) ----- */
const HU_IT = { al: ["065024", "Insignes alliés"], ce: ["065034", "Insignes Centurio"], ch: ["065068", "Insignes de chasse"], gil: ["065002", "gils"], po: ["065023", "Mémoquartz poétiques"], ma: ["065122", "Mémoquartz mathématiques"], mn: ["065137", "Mémoquartz mnémoniques"],
  c1: ["020020", "Agrégat inactif"], c2: ["020035", "Agrégat multiple inactif"], c3: ["020036", "Agrégat stellaire inactif"], c4: ["020050", "Agrégat dendriforme inactif"], c5: ["020049", "Agrégat pétaloïde inactif"] };
const HU_ROLL = { 397: "Against the Wind", 401: "Lost in the Clouds", 398: "Painted Foothills", 400: "Landlords", 399: "Missing Pages" }; // Heavensward : un rouleau par zone
const huSeal = (ex) => ex === 0 ? "al" : ex < 3 ? "ce" : "ch";
const huPlus = (ex) => ({ 2: ["c1"], 3: ["c2", "c3"], 4: ["c4", "c5"] })[ex] || [];
function huGains(rank, ex) { // [[objet, nombre ou 0 si le nombre n'est pas connu]]
  if (rank === "B") return [[huSeal(ex), 100], ["gil", 5000]];
  if (rank === "SS") return [["ch", 400], ...(ex === 5 ? [["mn", 50], ["ma", 100]] : [["ma", 50]]), ["po", 200], ...huPlus(ex).map((k) => [k, 0])];
  const S = rank === "S";
  return [[huSeal(ex), S ? 100 : 40], ...(ex ? [] : [["ce", S ? 50 : 20]]), ...(ex === 5 ? [["mn", S ? 30 : 10], ["ma", S ? 80 : 20]] : [["ma", S ? 30 : 10]]), ["po", S ? 100 : 30], ...huPlus(ex).map((k) => [k, 0])];
}
const huGainLine = (l, zone) => `<div class="small hu-gain">${l.map(([k, n]) => `<span><img src="${ICON6(HU_IT[k][0])}" alt="" loading="lazy">${n ? `<b>${num(n)}</b> ` : ""}${HU_IT[k][1]}</span>`).join("")}${HU_ROLL[zone] ? `<span><img src="${ICON6("025958")}" alt="" loading="lazy">Rouleau abîmé « ${HU_ROLL[zone]} »</span>` : ""}</div>`;
function huGainHtml() {
  const D = huD(), row = (n, sub, h) => `<tr><td><b>${n}</b>${sub ? `<div class="muted small">${sub}</div>` : ""}</td><td>${h}</td></tr>`;
  return `<p class="small">Ce que tu gagnes à chaque rang. Pour les rangs A, S et SS, c'est le maximum : tu reçois moins si tu participes peu au combat.</p>
    ${HU_EX.map((n, ex) => `<h3>${n}</h3><div class="tbl-wrap"><table class="hs-table dv-table hu-gt"><thead><tr><th>Cible</th><th>Récompenses</th></tr></thead><tbody>${ex > 2 ? row("Rang SS", "", huGainLine(huGains("SS", ex))) : ""}${row("Rang S", "", huGainLine(huGains("S", ex)))}${row("Rang A", "", huGainLine(huGains("A", ex)))}${row("Rang B", "avec le contrat d'élite de la semaine", huGainLine(huGains("B", ex)))}${D.b.filter((b) => b.ex === ex && b.t === 1).map((b) => {
      const t = b.l.map((c) => [c.reduce((s, x) => s + x[2], 0), c.reduce((s, x) => s + x[3], 0)]), r = (i) => { const v = t.map((x) => x[i]), a = Math.min(...v), z = Math.max(...v); return a === z ? num(a) : `${num(a)} à ${num(z)}`; };
      return row(esc(huShort(b)), "les 5 cibles", `<div class="small hu-gain"><span><img src="${ICON6(HU_IT[huSeal(ex)][0])}" alt="" loading="lazy"><b>${r(0)}</b> ${HU_IT[huSeal(ex)][1]}</span><span><img src="${ICON6(HU_IT.gil[0])}" alt="" loading="lazy"><b>${r(1)}</b> gils</span></div>`); }).join("")}</tbody></table></div>${ex === 1 ? `<p class="muted small">Les rangs A et S de Heavensward peuvent aussi donner un rouleau abîmé (musique d'orchestrion), différent selon la zone.</p>` : ""}`).join("")}
    <p class="muted small">Quand il n'y a pas de nombre, l'objet est donné sans que sa quantité soit indiquée. Contrats du jour : montants du jeu. Rangs A, S et SS : relevés sur FFXIV Hunt.</p>`;
}

/* ----- Points d'apparition, zone par zone ----- */
function huMapHtml() {
  const D = huD(), q = crNorm(huUi.q), zs = huZones(huUi.ex); if (!zs.some(([k]) => k === huUi.zone)) { huUi.zone = zs[0][0]; huUi.mob = null; }
  const z = D.z[huUi.zone], ids = [...z.m].sort((a, b) => HU_RANK[D.m[a][1]] - HU_RANK[D.m[b][1]]); if (!ids.includes(huUi.mob) && huUi.mob !== "ss") huUi.mob = ids[0]; if (huUi.mob === "ss" && !z.ss) huUi.mob = ids[0];
  const hits = q.length > 1 ? Object.entries(D.m).filter(([, m]) => m[2] && crNorm(m[0]).includes(q)).slice(0, 15) : [];
  const ss = huUi.mob === "ss", m = ss ? null : D.m[huUi.mob], pts = ss ? z.ss : m[3];
  const pin = ([x, y], c = "") => `<span class="ga-pin ${c}" style="left:${huPc(z, x)}%;top:${huPc(z, y)}%;width:3.2%;height:3.2%"></span>`;
  return `<div class="toolbar">${huExSel()}${lostSel("huZone", "Zone", zs.map(([k, v]) => [k, esc(v.n)]), huUi.zone)}<input id="huQ" placeholder="Chercher un monstre…" aria-label="Chercher un monstre" value="${esc(huUi.q)}" autocomplete="off"></div>
    ${hits.length ? `<div class="cr-hits">${hits.map(([i, x]) => `<button class="cr-hit" data-hu-hit="${i}">${huFace(x[4])}<span><b>${esc(x[0])}</b><span class="muted small">Rang ${x[1]} · ${esc(D.z[x[2]].n)}</span></span></button>`).join("")}</div>` : q.length > 1 ? `<p class="muted">Aucune élite avec ce nom.</p>` : ""}
    <div class="hu-zone"><div><div class="strat-img ga-map" title="Cliquer pour agrandir"><img src="${XIV}/asset/map/${z.u}" alt="Carte : ${esc(z.n)}">${z.ae.map((a) => `<span class="ga-ae" title="${esc(a[0])}" style="left:${huPc(z, a[1])}%;top:${huPc(z, a[2])}%"></span>`).join("")}${pts.map((p) => pin(p)).join("")}${ss ? pin(z.sb[1], "hu-boss") : ""}<span class="zoom-hint">⤢</span></div>
      <div class="muted small">🔴 ${ss ? "les 4 petits · 🟣 le rang SS" : `${pts.length} points possibles pour ${esc(m[0])}`} · 🔵 éthérite</div></div>
    <div class="hu-mobs">${ids.map((i) => { const x = D.m[i], on = i === huUi.mob; return `<div class="hs-plot ${on ? "hu-on" : ""}"><button class="as-page" data-hu-mob="${i}" aria-pressed="${on}"><span class="gather-item">${huFace(x[4])}<b>${esc(x[0])}</b></span><span class="tag hu-${x[1]}">Rang ${x[1]}</span></button>${on ? huMobHtml(i) : ""}</div>`; }).join("")}
      ${z.ss ? `<div class="hs-plot ${ss ? "hu-on" : ""}"><button class="as-page" data-hu-mob="ss" aria-pressed="${ss}"><b>${esc(D.m[z.sb[0]][0])}</b><span class="tag hu-SS">Rang SS</span></button>${ss ? `<p class="small">Quand un rang S de la zone meurt, il y a une chance que 4 petits monstres apparaissent, toujours aux mêmes endroits. Un message dans le chat l'annonce. Tuez-les tous les 4 et le rang SS arrive. Si un seul est abandonné et repart à zéro, c'est raté.</p>${huGainLine(huGains("SS", z.ex))}` : ""}</div>` : ""}</div></div>`;
}
function huMobHtml(i) {
  const D = huD(), m = D.m[i], s = D.s[i], ex = D.z[m[2]].ex, gain = `<div class="small"><b>Récompenses</b></div>${huGainLine(huGains(m[1], ex), m[1] === "B" ? 0 : m[2])}`;
  if (m[1] === "S") return `<p class="small">${esc(s[0])}</p>${huWinHtml(i)}<div class="muted small">Revient ${s[1] === s[2] ? `à partir de ${s[1]} h` : `${s[1]} à ${s[2]} h`} après sa mort (${s[3] === s[4] ? s[3] : `${s[3]} à ${s[4]}`} h après une maintenance).</div>${gain}`;
  if (m[1] === "A") return `<div class="muted small">Apparaît tout seul, 4 à 6 h environ après sa mort. Il se chasse en groupe.</div>${gain}`;
  return `<div class="muted small">Revient quelques secondes après sa mort, à un autre point. C'est la cible des contrats d'élite de la semaine : c'est le contrat qui donne la récompense.</div>${gain}`;
}

/* ----- Minuteur : ce que tu notes, monde par monde ----- */
const huWorld = () => huUi.world || (huUi.world = localStorage.getItem("huntWorld") || charHome().world);
function huState(id, world, now = Date.now()) {
  const site = huSite(id, world).filter((x) => x.min).sort((a, b) => a.min - b.min)[0];
  if (site) { const min = site.min > huSync.read ? site.min : Math.min(huSync.read, site.max - 2 * 36e5); return { st: now < min ? "wait" : now < site.max ? "open" : "max", min, max: site.max, base: 0, site: true }; }
  const D = huD(), S = D.m[id][1] === "S", s = D.s[id], k = huGet("huntKills")[world]?.[id] || 0, mt = S ? huGet("huntMaint")[world] || 0 : 0, base = Math.max(k, mt); if (!base) return { st: "none" };
  const [a, b] = S ? (mt > k ? [s[3], s[4]] : [s[1], s[2]]) : [4, 6], min = base + a * 36e5, max = base + b * 36e5;
  return { st: now < min ? "wait" : now < max ? "open" : "max", min, max, base, mt: mt > k };
}
/* Minuteur partagé de ffxivhunt.com : lecture avec l'identifiant, morts notées avec le mot de passe */
const huLink = () => { const l = huGet("huntLink"); return l.id ? l : null; };
const huPw = () => localStorage.getItem("huntPw:" + huLink()?.id) || "";
const huSync = { id: null, at: 0, list: [], err: "", busy: false, msg: "" };
async function huApi(id, kind, body) {
  const r = await fetch(`/api/hunt/${id}${kind ? "/" + kind : ""}`, kind ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}), d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || "Le site ne répond pas"), { status: r.status }); return d;
}
const huRedraw = () => { if (state.tab === "activities" && state.activity === "hunt" && huView() === "timer" && !document.activeElement?.closest?.(".ga-page input")) renderTab(); };
async function huPoll(force) {
  const l = huLink(); if (!l) return; if (huSync.id !== l.id) Object.assign(huSync, { id: l.id, at: 0, list: [], err: "", busy: false });
  if (huSync.busy || (!force && Date.now() - huSync.at < 60e3)) return; huSync.busy = true; huSync.at = Date.now();
  try { const d = await huApi(l.id); if (huSync.id === l.id) Object.assign(huSync, { list: d.list, read: d.at, err: "" }); } catch (e) { if (huSync.id === l.id) huSync.err = e.message; }
  if (huSync.id === l.id) { huSync.busy = false; huRedraw(); }
}
const huSrv = (world) => { const l = huLink(); if (!l) return null; const k = Object.keys(l.worlds || {}).find((s) => l.worlds[s] === world); if (k || l.worlds) return k || null; const s = [...new Set(huSync.list.map((x) => x.srv))]; return s.length === 1 && l.w === world ? s[0] : null; };
function huSite(id, world) { // ce que le site affiche pour ce monstre, une ligne par instance
  const l = huLink(), srv = l && huSync.id === l.id ? huSrv(world) : null; if (!srv) return []; const D = huD();
  return huSync.list.filter((x) => x.srv === srv && String(D.h[x.rk + x.h]) === String(id)).map((x) => { const m = x.txt.match(/^(\d+):(\d\d) ~ (\d+):(\d\d)$/), at = (a, b) => huSync.read + (+a * 60 + +b) * 60e3; return { ...x, min: m && at(m[1], m[2]), max: m && at(m[3], m[4]) }; });
}
const huSiteTxt = (x) => { const d = x.txt.match(/^(\d+)\+ days?$/); return x.min && x.min <= Date.now() ? (x.max > Date.now() ? `peut apparaître, au plus tard dans ${inTxt(x.max - Date.now())}` : "délai dépassé") : x.min ? `revient dans ${inTxt(Math.max(0, x.min - Date.now()))} à ${inTxt(Math.max(0, x.max - Date.now()))}` : d ? `encore ${d[1]} jours environ` : esc(x.txt); };
function huSyncHtml(w) {
  const l = huLink(), pw = huPw(), msg = huSync.msg ? `<p class="small" role="status">${esc(huSync.msg)}</p>` : "", site = siteLink("https://ffxivhunt.com/hunt_timer.php?tracker=" + (l ? l.id : ""), "FFXIV Hunt"); huPoll();
  if (!l || huUi.link) return `<details class="panel" id="huSyncBox" ${huUi.link || huUi.open || huSync.msg ? "open" : ""}><summary><b>🌐 Relier à un minuteur de FFXIV Hunt</b></summary>
    <p class="small">Crée un minuteur sur le site, ou demande celui de ton groupe, puis colle son identifiant ici. ${site}</p>
    <form id="huLinkForm" class="toolbar"><input id="huId" placeholder="Identifiant (Timer-ID)" aria-label="Identifiant du minuteur" value="${esc(l?.id || "")}" autocomplete="off" maxlength="20"><input id="huPass" type="password" placeholder="Mot de passe du minuteur" aria-label="Mot de passe du minuteur" autocomplete="off"><button class="primary">Relier</button>${l ? `<button type="button" class="ghost small" id="huLinkNo">Annuler</button>` : ""}</form>
    <p class="muted small">Sans mot de passe, tu peux seulement lire. Mets uniquement celui que le site a donné pour ce minuteur, jamais celui de ton compte FF14 ou de ton mail. Il est gardé sur cet appareil et envoyé seulement à ffxivhunt.com.</p>${msg}</details>`;
  const known = huSrv(w), many = new Set(huSync.list.map((x) => x.srv)).size > 1;
  return `<div class="panel"><div class="gear-head"><b>🌐 Relié au minuteur ${esc(l.id)}</b><span class="muted small">${pw ? "lecture et écriture" : "lecture seule"}</span></div>
    <div class="small">${huSync.err ? `⚠️ ${esc(huSync.err)}` : huSync.read ? `Lu à ${hhmm(huSync.read)}${huSync.list.length ? "" : " : aucune mort notée. Si ce n'est pas normal, vérifie l'identifiant."}` : "Lecture…"}</div>
    ${l.worlds && !known ? `<div class="small">${esc(w)} n'est pas dans ce minuteur. Il suit : ${esc(Object.values(l.worlds).join(", "))}.</div>` : !l.worlds && many ? `<div class="small">Ce minuteur suit plusieurs mondes. Mets le mot de passe pour que l'appli sache lequel est lequel.</div>` : !l.worlds ? `<div class="muted small">Sans mot de passe, le site ne dit pas le monde : l'appli suppose que c'est ${esc(l.w)}.</div>` : ""}${msg}
    <div class="cr-btns"><button class="ghost small" id="huRead">Relire</button><button class="linkish small" id="huLinkEdit">${pw ? "Changer" : "Mettre le mot de passe"}</button><button class="linkish small" id="huUnlink">Ne plus suivre</button>${site}</div></div>`;
}
async function huLinkSave(e) {
  e.preventDefault(); const id = document.getElementById("huId").value.trim().replace(/^.*tracker=/, ""), pw = document.getElementById("huPass").value.trim(), old = huLink();
  if (!/^[A-Za-z0-9]{4,20}$/.test(id)) { huSync.msg = "Cet identifiant n'a pas la bonne forme (exemple : abcd1234)."; return huRedrawNow(); }
  huSync.msg = "Vérification…"; huRedrawNow();
  try {
    const worlds = pw ? (await huApi(id, "unlock", { password: pw })).worlds : null; if (old && old.id !== id) localStorage.removeItem("huntPw:" + old.id);
    pw ? localStorage.setItem("huntPw:" + id, pw) : localStorage.removeItem("huntPw:" + id); huSet("huntLink", { id, w: huWorld(), ...(worlds && { worlds }) }); huUi.link = false; huSync.msg = pw ? "Mot de passe accepté par le site." : ""; huSync.id = null; huPoll(true);
  } catch (err) { huSync.msg = err.message; huUi.open = true; }
  huRedrawNow();
}
const huRedrawNow = () => { if (state.tab === "activities" && state.activity === "hunt") renderTab(); };
async function huSend(i, w) {
  const l = huLink(), D = huD(), srv = huSrv(w), h = Object.keys(D.h).find((k) => String(D.h[k]) === String(i)); if (!l || !srv || !h) return;
  huSync.msg = `Envoi de la mort de ${D.m[i][0]}…`;
  try { await huApi(l.id, "kill", { password: huPw(), h: +h.slice(1), srv, rank: D.m[i][1] }); huSync.msg = `Mort de ${D.m[i][0]} notée sur le site.`; }
  catch (e) { if (e.status === 403) localStorage.removeItem("huntPw:" + l.id); huSync.msg = `Mort gardée ici, mais pas envoyée au site : ${e.message}`; }
  huRedrawNow(); huPoll(true);
}
const huCanSend = (w) => !!(huPw() && huSrv(w));

function huTimerHtml() {
  const D = huD(), now = Date.now(), w = huWorld(), W = mkt.worlds, on = huGet("huntOn"), O = { max: 0, open: 1, wait: 2, none: 3 };
  if (!W && !huUi.wBusy) { huUi.wBusy = true; mktWorlds().then(() => { if (state.activity === "hunt") renderTab(); }, () => {}); }
  const names = W ? W.ids.map((i) => W.names[i]).sort() : [w]; if (!names.includes(w)) names.unshift(w);
  const list = Object.entries(D.m).filter(([, m]) => m[1] === huUi.rank && D.z[m[2]]?.ex === huUi.ex).map(([i, m]) => ({ i, m, s: huState(i, w, now) })).sort((a, b) => O[a.s.st] - O[b.s.st] || (a.s.min || 0) - (b.s.min || 0));
  const line = (s) => s.st === "none" ? `<span class="muted">Mort pas encore notée</span>` : s.st === "wait" ? `Pas avant <b>${huWhen(s.min)}</b> (dans ${inTxt(s.min - now)})` : s.st === "open" ? `<span class="tag ok">Peut apparaître</span> délai au maximum à ${huWhen(s.max)}` : `<span class="tag ok">Délai dépassé</span> il attend ${huUi.rank === "S" ? "sa condition" : "d'être trouvé"}`;
  const mt = huGet("huntMaint")[w];
  return `<div class="toolbar">${huExSel()}${lostSel("huRank", "Rang", [["S", "Rangs S"], ["A", "Rangs A"]], huUi.rank)}${lostSel("huWorld", "Monde", names.map((n) => [esc(n), esc(n)]), w)}${muteBtn()}</div>
    <p class="muted small">Clique sur « Tué » quand un monstre meurt : l'appli calcule quand il peut revenir. ${huCanSend(w) ? "La mort est aussi notée sur le minuteur partagé." : "Tes clics restent sur ton appareil."}</p>${huSyncHtml(w)}
    ${huUi.rank === "S" ? `<div class="toolbar"><label class="small lv-num">Fin de la dernière maintenance <input type="datetime-local" id="huMaint" value="${mt ? huLocal(mt) : ""}"></label></div>` : ""}
    <div class="hs-list">${list.map(({ i, m, s }) => { const key = `${w}:${i}`; return `<div class="hs-plot ${s.st === "open" || s.st === "max" ? "tool-open" : ""}"><div class="gear-head"><b>${esc(m[0])}</b><button class="linkish" data-hu-bell="${esc(key)}" aria-pressed="${!!on[key]}" aria-label="Alerte pour ${esc(m[0])}" title="${on[key] ? "Ne plus m'alerter" : "M'alerter quand il peut revenir"}">${on[key] ? "🔔" : "🔕"}</button></div>
      <div class="muted small">${esc(D.z[m[2]].n)}</div><div class="small">${line(s)}</div>${huSite(i, w).map((x) => `<div class="small">🌐 Sur le site${x.inst ? ` (instance ${esc(x.inst)})` : ""} : ${huSiteTxt(x)}</div>`).join("")}${s.mt ? `<div class="muted small">compté depuis la maintenance</div>` : ""}
      ${huUi.rank === "S" ? `<div class="muted small">${esc(D.s[i][0])}</div>${huWinHtml(i)}` : ""}
      ${huUi.edit === i ? `<label class="small lv-num">Heure de la mort <input type="datetime-local" id="huWhen" value="${huLocal(s.base && !s.mt ? s.base : now)}"></label><div class="cr-btns"><button class="primary" data-hu-save="${i}">Valider</button><button class="ghost small" data-hu-edit="">Annuler</button></div>`
        : `<div class="cr-btns">${huUi.sure === i ? `<button class="primary" data-hu-sure="${i}">Oui, noter sur le site</button><button class="ghost small" data-hu-edit="">Annuler</button>` : `<button class="ghost small" data-hu-kill="${i}">💀 Tué</button>`}<button class="linkish small" data-hu-edit="${i}">Autre heure</button>${s.base && !s.mt ? `<button class="linkish small" data-hu-del="${i}">Effacer</button>` : ""}<button class="linkish small" data-hu-hit="${i}">Voir la carte</button></div>`}</div>`; }).join("")}</div>
    ${huUi.rank === "S" ? `<p class="muted small">Le délai ne suffit pas : un rang S a besoin en plus de sa condition.</p>` : ""}`;
}
const huLocal = (t) => new Date(t - new Date(t).getTimezoneOffset() * 60e3).toISOString().slice(0, 16);
function huAlerts() {
  const on = huGet("huntOn"), keys = Object.keys(on); if (!keys.length) return; const g = loadToolData("chasse"); if (!g.d) return; const now = Date.now(); huPoll();
  for (const key of keys) {
    const [w, i] = key.split(":"), m = g.d.m[i]; if (!m) continue; const s = huState(i, w, now); if (s.st !== "open" && s.st !== "max") continue;
    if (now - s.min < 10 * 60e3) toolAlert(`hunt:${key}:${s.site ? "s" + Math.round(s.max / 36e5) : s.min}`, `${m[0]} peut revenir sur ${w}`);
    const n = huWin(i, now); if (n && n.start <= now && now - n.start < 10 * 60e3) toolAlert(`huntw:${key}:${Math.round(n.start)}`, `${m[0]} : les conditions sont réunies sur ${w}`);
  }
}
setInterval(huAlerts, 15e3);

/* ----- Contrats du jour : reconnaître le contrat, puis le trajet le plus court ----- */
const huBills = () => ({ pick: {}, done: {}, ...perso("huntBills") });
const huShort = (b) => b.t === 2 ? "Contrat d'élite de la semaine" : (b.n.match(/\(([^)]+)\)/)?.[1] || "Contrat du jour").replace(/^./, (c) => c.toUpperCase());
// Ordre le plus court : on commence à une éthérite, et entre deux cibles on vole ou on se téléporte
function huRoute(z, ts, tp) {
  const D = huD(), P = ts.map((t) => D.t[t][3]), n = ts.length, d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const near = (p) => z.ae.map((a) => [d([a[1], a[2]], p), a]).sort((a, b) => a[0] - b[0])[0] || [0, null];
  const go = (a, b) => { const f = d(a, b), t = near(b); return t[1] && t[0] + tp < f ? [t[0] + tp, t[1]] : [f, null]; };
  const step = (i, k, c, ae) => ({ t: ts[i], p: P[i][k], ae });
  if (n > 9) { const left = ts.map((_, i) => i), out = []; let cur = null; while (left.length) { let b = null; for (const i of left) P[i].forEach((p, k) => { const [c, ae] = cur ? go(cur, p) : near(p); if (!b || c < b.c) b = { c, ae, i, k }; }); out.push(step(b.i, b.k, 0, b.ae)); cur = P[b.i][b.k]; left.splice(left.indexOf(b.i), 1); } return out; }
  const best = new Map(), id = (m, i, k) => (m * 16 + i) * 64 + k; // plus court chemin sur tous les ordres possibles
  ts.forEach((_, i) => P[i].forEach((p, k) => { const [c, ae] = near(p); best.set(id(1 << i, i, k), { c, ae, i, k, from: null }); }));
  for (let m = 1; m < 1 << n; m++) for (let i = 0; i < n; i++) if (m >> i & 1) P[i].forEach((p, k) => { const s = best.get(id(m, i, k)); if (!s) return; for (let j = 0; j < n; j++) if (!(m >> j & 1)) P[j].forEach((r, l) => { const [c, ae] = go(p, r), key = id(m | 1 << j, j, l), o = best.get(key); if (!o || s.c + c < o.c) best.set(key, { c: s.c + c, ae, i: j, k: l, from: s }); }); });
  let e = null; ts.forEach((_, i) => P[i].forEach((__, k) => { const s = best.get(id((1 << n) - 1, i, k)); if (s && (!e || s.c < e.c)) e = s; }));
  const out = []; for (; e; e = e.from) out.unshift(step(e.i, e.k, 0, e.ae)); return out;
}
function huDailyHtml() {
  const D = huD(), st = huBills(), bs = D.b.map((b, i) => [i, b]).filter(([, b]) => b.ex === huUi.ex), kills = {};
  const card = ([bi, b]) => {
    const p = st.pick[bi], l = b.l[p], pend = huUi.pend[bi];
    if (l) { l.forEach(([t, n]) => { kills[t] = (kills[t] || 0) + n; }); return `<div class="hs-plot"><div class="gear-head"><b>${esc(huShort(b))}</b><button class="remove" data-hu-undo="${bi}" aria-label="Retirer ce contrat">×</button></div><div class="small">${l.map(([t, n]) => `${esc(D.t[t][0])} × ${n}`).join("<br>")}</div>${huGainLine([[huSeal(b.ex), l.reduce((s, x) => s + x[2], 0)], ["gil", l.reduce((s, x) => s + x[3], 0)]])}</div>`; }
    const all = [...new Set(b.l.flat().map((x) => x[0]))].sort((a, c) => D.t[a][0].localeCompare(D.t[c][0], "fr")), ms = pend ? b.l.map((x, k) => [x, k]).filter(([x]) => x.some(([t]) => t === pend)) : [];
    return `<div class="hs-plot"><b>${esc(huShort(b))}</b>${lostSel(`huB${bi}`, `Cible du contrat ${esc(huShort(b))}`, [["", "Choisis une de ses cibles"], ...all.map((t) => [t, esc(D.t[t][0])])], pend || "")}
      ${ms.length > 1 ? `<div class="small">Cette cible est dans ${ms.length} contrats. Lequel est le tien ?</div>${ms.map(([x, k]) => `<button class="ghost small hu-bill" data-hu-pick="${bi}:${k}">${x.map(([t]) => esc(D.t[t][0])).join(", ")}</button>`).join("")}` : ""}</div>`;
  };
  const cards = bs.map(card).join(""), left = Object.keys(kills).map(Number), byZ = {}; left.forEach((t) => (byZ[D.t[t][2]] ??= []).push(t));
  const todo = left.filter((t) => !st.done[t]).length, tp = st.one ? 1e9 : 6;
  return `<div class="toolbar">${huExSel()}${Object.keys(st.pick).length ? `<button class="ghost small" id="huClear">Tout effacer</button>` : ""}</div>
    <p class="muted small">Pour chaque contrat que tu as pris, choisis une seule de ses cibles : l'appli retrouve les autres et te trace le trajet.</p>
    <div class="hs-list">${cards}</div>
    ${left.length ? `<div class="cr-chk"><label class="small"><input type="checkbox" id="huOne" ${st.one ? "checked" : ""}> Un seul téléport par zone</label></div><p class="small"><b>${todo ? `${todo} cible${todo > 1 ? "s" : ""} à tuer` : "Tout est fait, bravo !"}</b></p>
      ${Object.entries(byZ).map(([zi, ts]) => huLegHtml(D.z[zi], ts, kills, st, tp)).join("")}
      <p class="muted small">Trajet à vol d'oiseau : l'appli ne tient pas compte du relief ni des grottes. Les positions viennent des monstres vus par les joueurs ; « environ » veut dire que l'appli ne connaît que le nom du lieu.</p>` : ""}`;
}
function huLegHtml(z, ts, kills, st, tp) {
  const D = huD(), go = ts.filter((t) => !st.done[t]), r = go.length ? huRoute(z, go, tp) : [], ok = ts.filter((t) => st.done[t]), pc = ([x, y]) => [huPc(z, x), huPc(z, y)];
  let prev = null; const lines = r.map((s) => { const a = s.ae ? pc([s.ae[1], s.ae[2]]) : prev, b = pc(s.p); prev = b; return a ? `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>` : ""; }).join("");
  const row = (t, i, s) => { const x = D.t[t]; return `${s?.ae ? `<div class="small hu-tp">🔵 ${/à pied/.test(s.ae[0]) ? "Depuis" : "Téléport"} ${esc(s.ae[0])}</div>` : ""}<label class="gather-item"><span class="hu-n">${s ? i + 1 : "✓"}</span>${huFace(x[1])}<span>${esc(x[0])} × ${kills[t]}<span class="muted small dv-sub">${esc(x[5])}${s ? `${x[5] ? ", " : ""}${x[7] ? "environ " : ""}X ${s.p[0]} ; Y ${s.p[1]}` : ""}${x[4] ? ` · pendant l'ALÉA « ${esc(x[4])} »` : ""}${x[6] ? ` · un des ${x[3].length} points de la carte` : ""}</span></span><input type="checkbox" data-hu-done="${t}" ${st.done[t] ? "checked" : ""} aria-label="${esc(x[0])} : fait"></label>`; };
  return `<div class="panel hu-leg"><h3>${esc(z.n)}</h3><div class="hu-zone">${r.length ? `<div class="strat-img ga-map" title="Cliquer pour agrandir"><img src="${XIV}/asset/map/${z.u}" alt="Trajet : ${esc(z.n)}" loading="lazy"><svg class="hu-path" viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg>${z.ae.map((a) => `<span class="ga-ae" style="left:${huPc(z, a[1])}%;top:${huPc(z, a[2])}%"></span>`).join("")}${r.map((s) => D.t[s.t][6] ? D.t[s.t][3].map((p) => `<span class="ga-pin hu-dot" style="left:${pc(p)[0]}%;top:${pc(p)[1]}%;width:2%;height:2%"></span>`).join("") : "").join("")}${r.map((s, i) => `<span class="hu-num" style="left:${pc(s.p)[0]}%;top:${pc(s.p)[1]}%">${i + 1}</span>`).join("")}<span class="zoom-hint">⤢</span></div>` : ""}<div>${r.map((s, i) => row(s.t, i, s)).join("")}${ok.map((t) => row(t)).join("")}</div></div></div>`;
}

/* ----- Débloquer la chasse ----- */
function huUnlockHtml() {
  const D = huD(), row = (q, t) => `<tr><td><b>${esc(q[0])}</b>${t ? `<div class="muted small">${esc(t)}</div>` : ""}</td><td>${q[1]}</td><td>${esc(q[2])}<div class="muted small">${esc(q[3])}, X ${q[4]} ; Y ${q[5]}</div></td></tr>`;
  return `<p class="small">La chasse se débloque dans l'ordre : chaque quête demande d'avoir fini celle d'avant. Pour commencer, il faut être sous-lieutenant ou plus dans ta Grande Compagnie. Tu fais la quête de ta compagnie, une seule des trois.</p>
    ${HU_EX.map((n, ex) => { const l = ex ? D.b.filter((b) => b.ex === ex && b.q).map((b) => row(b.q, b.n)) : D.q0.map((q) => row(q, "Contrats de chasse et contrat d'élite")); return `<h3>${n}</h3><div class="tbl-wrap"><table class="hs-table dv-table"><thead><tr><th>Quête</th><th>Niveau</th><th>Chez qui</th></tr></thead><tbody>${l.join("")}</tbody></table></div>`; }).join("")}
    <p class="muted small">Les contrats du jour changent à ${hhmm(nextReset("daily"))}, les contrats d'élite le mardi à ${hhmm(nextReset("weekly"))}.</p>`;
}

function huntHtml() {
  const v = huView(), seg = `<div class="picker-row"><div class="seg">${HU_VIEWS.map(([k, l]) => `<button class="${v === k ? "active" : ""}" data-hu-view="${k}">${l}</button>`).join("")}</div>${siteLink(`https://ffxivhunt.com/${HU_PAGE[v]}`, "FFXIV Hunt")}</div>`, g = loadToolData("chasse"); if (!g.d) return seg + dataWait(g);
  return `${seg}<div class="ga-page">${{ map: huMapHtml, timer: huTimerHtml, daily: huDailyHtml, gain: huGainHtml, unlock: huUnlockHtml }[v]()}
    <p class="muted small">Données du jeu. Points d'apparition : <a href="https://github.com/RKI027/ffxiv-huntmaps-maker" target="_blank" rel="noopener">ffxiv-huntmaps-maker ↗</a> et <a href="https://github.com/img02/HuntHelper" target="_blank" rel="noopener">HuntHelper ↗</a> (licence MIT). Conditions, délais et récompenses : <a href="https://ffxivhunt.com/" target="_blank" rel="noopener">FFXIV Hunt ↗</a>, trouvés par les joueurs.</p></div>`;
}
function bindHunt($tab) {
  bindMute($tab); liveInput("huQ", (v) => { huUi.q = v; });
  $tab.querySelectorAll("[data-hu-view]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("huntView", b.dataset.huView); renderTab(); }));
  const $p = $tab.querySelector(".ga-page"); if (!$p) return; $p.querySelector("#huLinkForm")?.addEventListener("submit", huLinkSave);
  $p.querySelector("#huSyncBox")?.addEventListener("toggle", (e) => { huUi.open = e.target.open; });
  $p.addEventListener("click", (e) => {
    const fig = e.target.closest(".strat-img"); if (fig) return openLightbox(fig);
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset, D = huD(), w = huUi.world;
    const kill = (i, t) => { const o = huGet("huntKills"); o[w] ??= {}; t ? (o[w][i] = t) : delete o[w][i]; huSet("huntKills", o); huUi.edit = null; };
    const bills = (f) => { const s = huBills(); f(s); persoSave("huntBills", s); };
    if (d.huHit) { const m = D.m[d.huHit]; Object.assign(huUi, { ex: D.z[m[2]].ex, zone: m[2], mob: +d.huHit, q: "" }); localStorage.setItem("huntView", "map"); renderTab(); return void document.querySelector(".hu-zone")?.scrollIntoView({ block: "center" }); }
    if (d.huMob) huUi.mob = d.huMob === "ss" ? "ss" : +d.huMob;
    else if (d.huKill) { if (huCanSend(w)) huUi.sure = d.huKill; else kill(d.huKill, Date.now()); }
    else if (d.huSure) { kill(d.huSure, Date.now()); huUi.sure = null; huSend(d.huSure, w); } else if (d.huDel) kill(d.huDel, 0);
    else if ("huEdit" in d) { huUi.edit = d.huEdit || null; huUi.sure = null; }
    else if (d.huSave) { const t = new Date(document.getElementById("huWhen").value).getTime(); if (!t || t > Date.now() + 60e3) return; kill(d.huSave, t); }
    else if (d.huBell) { const o = huGet("huntOn"); o[d.huBell] ? delete o[d.huBell] : (o[d.huBell] = 1); huSet("huntOn", o); }
    else if (d.huPick) { const [bi, k] = d.huPick.split(":"); bills((s) => { s.pick[bi] = +k; D.b[bi].l[k].forEach(([t]) => delete s.done[t]); }); delete huUi.pend[bi]; }
    else if (d.huUndo) bills((s) => { delete s.pick[d.huUndo]; });
    else if (b.id === "huClear") { persoSave("huntBills", { one: huBills().one }); huUi.pend = {}; }
    else if (b.id === "huRead") { huSync.msg = ""; huPoll(true); } else if (b.id === "huLinkEdit") { huUi.link = true; huSync.msg = ""; } else if (b.id === "huLinkNo") { huUi.link = false; huSync.msg = ""; }
    else if (b.id === "huUnlink") { localStorage.removeItem("huntPw:" + huLink()?.id); localStorage.removeItem("huntLink"); Object.assign(huSync, { id: null, list: [], msg: "", read: 0 }); huUi.open = false; }
    else return; renderTab();
  });
  $p.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset, D = huD(), s = huBills();
    if (t.id === "huEx") { huUi.ex = +t.value; huUi.zone = huUi.mob = huUi.edit = null; } else if (t.id === "huZone") { huUi.zone = +t.value; huUi.mob = null; }
    else if (t.id === "huRank") { huUi.rank = t.value; huUi.edit = null; } else if (t.id === "huWorld") { huUi.world = t.value; localStorage.setItem("huntWorld", t.value); huUi.edit = huUi.sure = null; huSync.msg = ""; }
    else if (t.id === "huMaint") { const o = huGet("huntMaint"), v = new Date(t.value).getTime(); v ? (o[huUi.world] = v) : delete o[huUi.world]; huSet("huntMaint", o); }
    else if (t.id === "huOne") { s.one = t.checked; persoSave("huntBills", s); } else if (d.huDone) { t.checked ? (s.done[d.huDone] = 1) : delete s.done[d.huDone]; persoSave("huntBills", s); }
    else if (/^huB\d+$/.test(t.id)) { const bi = t.id.slice(3), v = +t.value, ms = D.b[bi].l.map((x, k) => [x, k]).filter(([x]) => x.some(([q]) => q === v)); if (ms.length === 1) { s.pick[bi] = ms[0][1]; ms[0][0].forEach(([q]) => delete s.done[q]); persoSave("huntBills", s); delete huUi.pend[bi]; } else huUi.pend[bi] = v || null; }
    else return; renderTab();
  });
}
