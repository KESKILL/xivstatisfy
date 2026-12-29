/* ---------- Toutes les quêtes du jeu : où on en est, ce qu'il reste, comment les débloquer ----------
   /data/quetes-jeu.json : q = [id, nom, genre, niveau, extension, image, drapeaux, quêtes d'avant, une seule suffit, PNJ, lieu, carte, x, y,
   gils, récompenses, au choix, débloque, classes, groupe, ville de départ, missions à finir, autres conditions, récompense selon le job].
   Le Lodestone ne dit pas quelles quêtes sont faites. On les retrouve par les journaux d'ACT, les hauts faits, les objets obtenus,
   les jobs et ce qui est coché à la main ; une quête faite prouve toutes celles qu'elle demandait. */
const QT_BLUE = 1, QT_REP = 2, QT_FEST = 4, QT_HID = 8;
const QT_WHY = { moi: "Ticked by you", bleue: "Ticked by you", act: "Seen in your ACT logs", ach: "Proven by an achievement", col: "Proven by an item you have", job: "Proven by one of your jobs", zone: "Proven by your progress", gc: "Proven by your Grand Company", suite: "Done, since a later quest is" };
const QT_SHOW = [["todo", "To do"], ["now", "Available"], ["done", "Done"], ["all", "All"]];
const qt = { D: null, wait: null, err: "", char: "", proof: null, done: new Map(), grp: new Set(), open: new Map(), act: "", tab: localStorage.getItem("qtTab") || "suivi", sec: 0, cat: -1, show: "todo", blue: false, q: "", n: 60, pick: "" };
const qtKey = (s) => norm(s).replace(/œ/g, "oe").replace(/[^a-z0-9]/g, "");
const qtRow = (id) => qt.by.get(+id);
const qtMine = () => ({ me: {}, act: {}, open: {}, ...perso("quests") });
const qtOn = () => state.tab === "activities" && state.activity === "quetes" && !navHub;
function qtLoad() {
  return qt.wait ||= getJson("/en/data/quetes-jeu.json").then((D) => {
    qt.by = new Map(); qt.next = new Map(); qt.names = new Map(); qt.group = new Map(); qt.genQ = D.g.map(() => []); qt.memo = new Map();
    for (const r of D.q) {
      qt.by.set(r[0], r); r.k = obNorm(r[1]);
      for (const p of r[7]) (qt.next.get(p) || qt.next.set(p, []).get(p)).push(r[0]);
      if (r[6] & QT_HID) continue;
      qt.genQ[r[2]].push(r); const k = qtKey(r[1]); (qt.names.get(k) || qt.names.set(k, []).get(k)).push(r);
      if (r[19]) (qt.group.get(r[19]) || qt.group.set(r[19], []).get(r[19])).push(r);
    }
    qt.D = D;
  }).catch((e) => { qt.wait = null; qt.err = e.message; throw e; });
}
const qtInfo = (re) => (state.char?.infos || []).find(([k]) => re.test(k))?.[1] || "";
const qtCity = () => { const c = qtInfo(/city/i); return /Gridania/.test(c) ? 1 : /Limsa/.test(c) ? 2 : /Ul/.test(c) ? 3 : 0; };
// Ville d'une quête : 1 à 3 = seulement celle-là, négatif = toutes sauf celle-là
const qtInCity = (r, c) => !r[20] || !c || (r[20] > 0 ? r[20] === c : -r[20] !== c);
const qtCie = () => { const c = qtInfo(/grand company/i); return /Adder/.test(c) ? "Twin Adder" : /Maelstrom/.test(c) ? "Maelstrom" : /Flames/.test(c) ? "Immortal Flames" : ""; };

/* Ce qui est certain : toutes les quêtes demandées, et le tronc commun quand une seule au choix suffisait */
function qtBefore(id) {
  if (qt.memo.has(id)) return qt.memo.get(id);
  const out = new Set(), todo = [id];
  qt.memo.set(id, out);
  while (todo.length) {
    const r = qtRow(todo.pop()), P = r?.[7] || [];
    if (r?.[8] && P.length > 1) {
      const sets = P.map((p) => new Set([p, ...qtBefore(p)])), g = qtRow(P[0])[19];
      for (const x of sets[0]) if (sets.every((s) => s.has(x))) out.add(x);
      if (g && P.every((p) => qtRow(p)[19] === g)) out.add("g" + g); // l'une des versions, sans savoir laquelle
    } else for (const p of P) if (!out.has(p)) { out.add(p); todo.push(p); }
  }
  return out;
}
/* Preuves venues d'ailleurs : une fois par personnage, puis « Relire » */
async function qtProofs(force) {
  const id = state.charId; await qtLoad();
  if (!state.char || qt.char === id && !force) return;
  qt.char = id; qt.act = "wait"; qt.proof = { sure: [], any: [] }; qtCompute();
  const P = qt.D.p, name = state.char?.name || "", sure = [], any = [];
  const jobs = [
    getOwned(id, "achievements").then((s) => { for (const a of s) { const l = P.ach[a]; if (l) l.length === 1 ? sure.push([l[0], "ach"]) : any.push([l, "ach"]); } }).catch(() => {}),
    ...Object.entries(P.col).map(([k, m]) => getOwned(id, k).then((s) => { for (const i of s) if (m[i]) sure.push([m[i], "col"]); }).catch(() => {})),
    fetch(`/api/quetes/act?name=${encodeURIComponent(name)}`).then((r) => r.ok ? r.json() : Promise.reject(r.status)).then((d) => { if (state.charId !== id) return; qtFromAct(d.ev); qt.act = d.files ? "ok" : "none"; }).catch(() => { if (qt.char === id) qt.act = "off"; }),
  ];
  await Promise.all(jobs); if (state.charId !== id || qt.char !== id) return;
  qt.proof = { sure, any }; qtCompute();
}
// Journaux d'ACT : on garde le résultat avec le personnage, pour l'avoir même si les journaux sont effacés
function qtFromAct(ev) {
  const m = qtMine(), open = new Map(); let left = [];
  for (const [k, n, d] of ev) { const key = qtKey(n); if (k === "a") open.set(key, d); else open.delete(key); if (k === "f") left.push([key, d]); }
  for (let turn = 0; turn < 4 && left.length; turn++) {
    left = left.filter(([key, d]) => {
      const l = qt.names.get(key); if (!l) return false;
      // Même nom pour plusieurs quêtes : versions d'une même quête, ou celle dont les quêtes d'avant sont faites
      const same = l.every((r) => r[19] && r[19] === l[0][19]), city = l.filter((r) => qtCity() && r[20] && qtInCity(r, qtCity()));
      const ok = l.length === 1 ? l[0] : same ? city[0] || l[0] : l.filter((r) => r[7].length && r[7].some((p) => m.act[p] || qt.done.has(p))).length === 1 ? l.find((r) => r[7].some((p) => m.act[p] || qt.done.has(p))) : null;
      if (ok) m.act[ok[0]] ||= d; return !ok;
    });
  }
  m.open = {}; for (const [key, d] of open) { const l = qt.names.get(key); if (l && !(l[0][6] & QT_REP)) m.open[l[0][0]] = d; }
  persoSave("quests", m);
}
function qtCompute() {
  const done = qt.done = new Map(), grp = qt.grp = new Set(), m = qtMine(), base = [], cie = qtCie(), F = state.char?.fields || {}, P = qt.D.p;
  const put = (id, why) => { if (qt.by.has(+id)) base.push([+id, why]); };
  Object.keys(m.act).forEach((i) => put(i, "act")); (qt.proof?.sure || []).forEach(([i, w]) => put(i, w));
  const lv = qtLevels(); for (const [j, l] of Object.entries(P.job)) if (lv.get(norm(j)) > 0 && l.length === 1) put(l[0], "job");
  for (const [z, l] of Object.entries(P.zone)) if (F[z]) l.forEach((i) => put(i, "zone"));
  if (cie) put({ "Twin Adder": 66216, Maelstrom: 66217, "Immortal Flames": 66218 }[cie], "gc");
  Object.keys(perso("bleues")).forEach((i) => put(i, "bleue")); Object.keys(m.me).forEach((i) => put(i, "moi"));
  const mark = (x) => typeof x === "string" ? grp.add(+x.slice(1)) : done.has(x) || done.set(x, "suite");
  for (const [i, w] of base) if (!done.has(i)) done.set(i, w);
  for (const [i] of base) qtBefore(i).forEach(mark);
  // Haut fait qui accepte plusieurs quêtes : seul ce qu'elles demandent toutes est certain
  for (const [l] of qt.proof?.any || []) { const s = l.map(qtBefore); if (!l.some((i) => done.has(i))) s[0].forEach((x) => s.every((y) => y.has(x)) && mark(x)); }
  // La ville de départ dit quelle branche du début a été suivie
  // (même chose pour la grande compagnie : une seule version reste possible)
  const c = qtCity(), has = (l) => l.some((x) => done.has(x[0]));
  const can = (x) => qtInCity(x, c) && !x[7].some((p) => { const y = qtRow(p); return y?.[19] && !done.has(p) && has(qt.group.get(y[19])); });
  const only = (l) => { if (has(l)) return false; const k = l.filter(can); if (k.length !== 1) return false; mark(k[0][0]); qtBefore(k[0][0]).forEach(mark); return true; };
  for (let go = true, n = 0; go && n < 20; n++) {
    go = false; for (const g of [...grp]) if (qt.group.has(g) && only(qt.group.get(g))) go = true;
    for (const r of qt.D.q) if (r[8] && r[7].length > 1 && done.has(r[0]) && only(r[7].map(qtRow))) go = true;
  }
  // Classe de départ : on y entre par une seule quête, les autres joueurs par deux. Une fois la suite faite, plus rien à faire là
  for (const r of qt.D.q) if (r[8] && r[7].length === 2 && done.has(r[0])) { const [a, b] = r[7].map(qtRow); if (a[19] && !b[19] && b[7].some((p) => qtRow(p)?.[19] === a[19])) { grp.add(a[19]); mark(b[0]); } }
  for (const i of done.keys()) { const g = qtRow(i)[19]; if (g) grp.add(g); }
  qt.open = new Map(Object.entries(m.open).map(([i, d]) => [+i, d]).filter(([i]) => qtRow(i) && !qtDone(qtRow(i))));
  qt.units = null;
}
const qtDone = (r) => qt.done.has(r[0]) || !!r[19] && qt.grp.has(r[19]);
const qtLevels = () => new Map((state.char?.roles || []).flatMap((r) => r.jobs).map((j) => [norm(j.name), +j.level || 0]));
// Une ligne par quête à faire : les versions d'une même quête (ville, compagnie, choix) n'en font qu'une
function qtUnits(gen) {
  qt.units ||= new Map(); if (qt.units.has(gen)) return qt.units.get(gen);
  const city = qtCity(), cie = qtCie(), seen = new Set(), out = [];
  for (const r of qt.genQ[gen]) {
    if (!qtInCity(r, city || 1)) continue;
    if (r[19]) { if (seen.has(r[19])) continue; seen.add(r[19]); const l = qt.group.get(r[19]).filter((x) => x[2] === gen && qtInCity(x, city || 1)); out.push(l.find((x) => qt.done.has(x[0])) || (cie && l.find((x) => x[1].includes(cie))) || l[0]); } else out.push(r);
  }
  qt.units.set(gen, out); return out;
}
const qtCounts = (r) => !(r[6] & (QT_REP | QT_FEST));
const qtSum = (gens) => { let n = 0, t = 0; for (const g of gens) for (const r of qtUnits(g)) if (qtCounts(r)) { t++; if (qtDone(r)) n++; } return [n, t]; };
const qtGens = (f) => qt.D.g.map((g, i) => [g, i]).filter(([g]) => f(g[1], qt.D.c[g[1]][1])).map(([, i]) => i);
const qtOkParents = (r) => { const ok = (p) => { const x = qtRow(p); return !x || (x[6] & QT_HID ? qtDone(x) || qtOkParents(x) : qtDone(x)); }; return !r[7].length || (r[8] ? r[7].some(ok) : r[7].every(ok)); };
function qtLevel(r) { const l = qtLevels(), n = r[18] > 1 ? qt.D.cj[r[18]]?.[1] : null; if (!l.size) return 999; return Math.max(0, ...(n ? n.map((j) => l.get(norm(j)) || 0) : l.values())); }
const qtState = (r) => qtDone(r) ? "done" : !qtOkParents(r) ? "wait" : qtLevel(r) < r[3] ? "level" : "now";
const QT_ST = { done: ["ok", "Done"], now: ["qt-now", "Available"], level: ["no", "Level too low"], wait: ["", "After another quest"] };
const qtPct = (n, t) => t ? n === t ? 100 : Math.min(99, Math.floor(n / t * 100)) : 0;
const qtBar = (n, t) => `<div class="bar"><span style="width:${t ? n / t * 100 : 0}%"></span></div>`;
const qtIcon = (r) => qt.D.c[qt.D.g[r[2]]?.[1]]?.[1] === 0 ? 71201 : r[6] & QT_BLUE ? 71341 : 71221;
const qtWhere = (r) => [r[9], r[10]].filter(Boolean).map(esc).join(", ");
// Ce qu'il manque avant une quête, dans l'ordre où le faire
function qtPath(r) {
  const out = [], seen = new Set(), stack = [[r, 0]];
  while (stack.length) {
    const top = stack.at(-1), x = top[0]; let P = x[7].map(qtRow).filter(Boolean);
    if (x[8] && P.length > 1) { const c = qtCity() || 1; P = P.some(qtDone) ? [] : [P.find((p) => p[20] && qtInCity(p, c)) || P.find((p) => qtCie() && p[1].includes(qtCie())) || P[0]]; }
    if (top[1] >= P.length) { stack.pop(); if (x !== r && !(x[6] & QT_HID)) out.push(x); continue; }
    const p = P[top[1]++]; if (!seen.has(p[0]) && !qtDone(p)) { seen.add(p[0]); stack.push([p, 0]); }
  }
  return out;
}

/* ----- Page ----- */
function qtSource() {
  const by = {}; let n = 0; for (const [i, w] of qt.done) if (!(qtRow(i)[6] & QT_HID)) { by[w] = (by[w] || 0) + 1; n++; }
  const bits = [["act", "in your ACT logs"], ["ach", "through your achievements"], ["col", "through your items"], ["job", "through your jobs"], ["suite", "because a later quest is done"]].filter(([k]) => by[k]).map(([k, l]) => `<b>${num(by[k])}</b> ${l}`), me = (by.moi || 0) + (by.bleue || 0);
  if (me) bits.push(`<b>${num(me)}</b> ticked${me > 1 ? "s" : ""} by you`);
  const st = qt.act === "wait" ? "Reading your ACT logs and achievements…" : qt.act === "none" ? "No ACT log found on this PC." : qt.act === "off" ? "ACT logs can only be read on the PC where you play." : by.act ? "" : `No quest by ${esc(state.char?.name || "this character")} in this PC's ACT logs.`;
  return `<div class="qt-src"><p class="muted small">${n ? `Quests found: ${bits.join(", ")}.` : ""} ${st}</p><button class="ghost small" id="qtAgain" ${qt.act === "wait" ? "disabled" : ""}>Read again</button></div>`;
}
const qtLine = (r) => {
  const s = qtState(r), rep = r[6] & QT_REP, auto = qtDone(r) && !["moi", "bleue"].includes(qt.done.get(r[0]));
  return `<div class="qt-row${s === "done" ? " done" : ""}"><button class="qt-open" data-qt="${r[0]}">${picImg(qtIcon(r), "qt-ic", true)}<span><b>${esc(r[1])}</b><small>lv. ${r[3]}${qtWhere(r) ? " · " + qtWhere(r) : ""}</small>${r[17].length ? `<small class="qt-un">Unlocks: ${esc(r[17].map((u) => u[1]).slice(0, 2).join(", "))}${r[17].length > 2 ? "…" : ""}</small>` : ""}</span></button>
    <span class="tag ${rep ? "" : QT_ST[s][0]}">${rep ? "Repeatable" : s === "level" ? `Level ${r[3]} required` : QT_ST[s][1]}</span>${rep ? "<i></i>" : `<input type="checkbox" data-qt-ck="${r[0]}" ${s === "done" ? "checked" : ""} ${auto ? `disabled title="${esc(QT_WHY[qt.done.get(r[0])] || "Another version of this quest is done")}"` : ""} aria-label="Done: ${esc(r[1])}">`}</div>`;
};
function qtTrack() {
  const epic = qtGens((c, s) => s === 0), [n, t] = qtSum(epic), L = epic.flatMap(qtUnits), cur = L.find((r) => !qtDone(r) && qtOkParents(r)), started = L.some(qtDone);
  const img = cur && (cur[5] || L.slice(0, L.indexOf(cur)).reverse().find((r) => r[5])?.[5] || 100035);
  const open = [...qt.open].sort((a, b) => a[1] < b[1] ? 1 : -1).map(([i]) => qtRow(i));
  const pick = qt.pick.trim().length > 1 ? L.filter((r) => r.k.includes(obNorm(qt.pick))).slice(0, 8) : [];
  return `<section class="panel qt-epic">${cur ? `<div class="strat-img qt-pic" role="button" tabindex="0" title="Click to enlarge">${picImg(img, "", true)}<span class="zoom-hint">⤢</span></div>` : ""}<div>
      <h2 class="gd-h">The main scenario</h2>
      ${cur ? `<p class="muted small">${!started ? "The first quest" : [...qt.done.values()].some((w) => ["act", "ach", "moi"].includes(w)) ? "Your next quest" : "You are at least here"} · ${esc(qt.D.g[cur[2]][0])}</p><h3>${esc(cur[1])}</h3><p>Level ${cur[3]}${qtWhere(cur) ? ` · ${qtWhere(cur)}` : ""}</p>
        <div class="ob-act"><button class="primary" data-qt-ck1="${cur[0]}">I did it</button><button class="ghost" data-qt="${cur[0]}">See details</button>${cur[11] ? `<button class="ghost" data-qt-map="${cur[0]}">On the map</button>` : ""}</div>` : `<h3>You have finished the whole main scenario</h3><p class="muted">Up to game version ${esc(qt.D.maj)}.</p>`}
      ${qtBar(n, t)}<p class="small"><b>${num(n)}</b> quests out of ${num(t)}${t > n ? `, <b>${num(t - n)}</b> left before the end` : ""}.</p></div></section>
    <div class="qt-gens">${epic.map((g) => { const [a, b] = qtSum([g]); return `<button data-qt-gen="${g}" class="${a === b ? "ok" : ""}"><span>${esc(qt.D.g[g][0])}</span><small>${num(a)} / ${num(b)}</small>${qtBar(a, b)}</button>`; }).join("")}</div>
    <div class="panel qt-pick"><label for="qtPick"><b>Not the right quest?</b> Type the last main scenario quest you finished: all the ones before get ticked with it.</label>
      <input id="qtPick" type="search" placeholder="Quest name" value="${esc(qt.pick)}">${pick.length ? `<div>${pick.map((r) => `<button class="ghost small" data-qt-ck1="${r[0]}">${esc(r[1])} <span class="muted">lv. ${r[3]}</span></button>`).join("")}</div>` : qt.pick.trim().length > 1 ? `<p class="muted small">No main scenario quest with this name.</p>` : ""}</div>
    ${open.length ? `<h2 class="gd-h">Accepted and not finished</h2><p class="muted small">According to your ACT logs. If you finished one without ACT, tick it.</p><div class="qt-list">${open.slice(0, 12).map(qtLine).join("")}</div>` : ""}
    <h2 class="gd-h">The rest of the game</h2>
    <div class="qt-secs">${qt.D.s.map((s, i) => i && i < 5 ? (([a, b]) => `<button class="panel" data-qt-sec="${i}">${picImg([0, 112294, 101373, 100603, 100035][i], "", true)}<span><b>${esc(s)}</b><small>${num(a)} / ${num(b)} · ${qtPct(a, b)} %</small>${qtBar(a, b)}</span></button>`)(qtSum(qtGens((c, x) => x === i))) : "").join("")}</div>
    ${qtSource()}`;
}
function qtFilter() {
  const w = obNorm(qt.q).split(" ").filter(Boolean), gens = w.length ? qt.D.g.map((_, i) => i) : qtGens((c, s) => qt.cat >= 0 ? c === qt.cat : s === qt.sec);
  const keep = (r) => (!qt.blue || r[6] & QT_BLUE) && (!w.length || w.every((x) => r.k.includes(x) || obNorm(r[9] + " " + r[10] + " " + r[17].map((u) => u[1]).join(" ")).includes(x)))
    && (qt.show === "all" || (qt.show === "done" ? qtDone(r) : !qtDone(r) && (qt.show === "todo" || qtState(r) === "now")));
  return gens.map((g) => [g, qtUnits(g).filter(keep)]).filter(([, l]) => l.length);
}
function qtAll() {
  const G = qtFilter(), tot = G.reduce((a, [, l]) => a + l.length, 0); let left = qt.n;
  const cats = qt.D.c.map((c, i) => [c, i]).filter(([c]) => c[1] === qt.sec);
  const side = qt.D.s.map((s, i) => { const [a, b] = qtSum(qtGens((c, x) => x === i)); return `<button data-qt-sec="${i}" class="${!qt.q && i === qt.sec && qt.cat < 0 ? "on" : ""}">${esc(s)}<small>${b ? `${num(a)} / ${num(b)}` : ""}</small></button>${i === qt.sec && !qt.q && cats.length > 1 ? `<div class="qt-sub">${cats.map(([c, k]) => { const [x, y] = qtSum(qtGens((z) => z === k)); return `<button data-qt-cat="${k}" class="${k === qt.cat ? "on" : ""}">${esc(c[0])}<small>${y ? `${num(x)} / ${num(y)}` : ""}</small></button>`; }).join("")}</div>` : ""}`; }).join("");
  const title = qt.q ? `Search: ${num(tot)} quest${tot > 1 ? "s" : ""}` : qt.cat >= 0 ? qt.D.c[qt.cat][0] : qt.D.s[qt.sec];
  const list = G.map(([g, l]) => {
    if (left <= 0) return ""; const part = l.slice(0, left); left -= part.length; const [a, b] = qtSum([g]), miss = qtUnits(g).some((r) => qtCounts(r) && !qtDone(r));
    return `<section><div class="qt-h"><h3>${esc(qt.D.g[g][0])}${qt.q || qt.cat < 0 ? "" : ""}</h3><small>${b ? `${num(a)} / ${num(b)}` : ""}</small>${!qt.q && miss ? `<button class="ghost small" data-qt-allgen="${g}">Everything is done</button>` : ""}</div><div class="qt-list">${part.map(qtLine).join("")}</div></section>`;
  }).join("");
  return `<div class="gl qt-gl"><aside class="gl-side"><input id="qtQ" type="search" placeholder="Name, NPC, place, dungeon unlocked…" aria-label="Search for a quest" value="${esc(qt.q)}"><nav class="gl-nav" aria-label="Quest categories">${side}</nav></aside>
    <div class="qt-main"><h2 class="gd-h">${esc(title)}</h2>
      <div class="toolbar"><div class="seg" role="group" aria-label="Show">${QT_SHOW.map(([k, l]) => `<button data-qt-show="${k}" class="${k === qt.show ? "active" : ""}" aria-pressed="${k === qt.show}">${l}</button>`).join("")}</div><label class="small"><input type="checkbox" id="qtBlue" ${qt.blue ? "checked" : ""}> Only those that unlock something</label></div>
      ${!qt.q && qt.sec === 5 && qt.cat < 0 ? `<p class="muted small">Event quests don't count in the totals: they are only available during their event, and most don't come back.</p>` : ""}
      ${list || `<p class="muted">${qt.show === "todo" && !qt.q && !qt.blue ? "Everything is done here." : "No quest with these filters."}</p>`}
      ${tot > qt.n ? `<p class="qt-more"><button class="ghost" id="qtMore">Show more (${num(tot - qt.n)})</button></p>` : ""}</div></div>`;
}
function qtHtml() {
  const tabs = `<div class="seg qt-tabs" role="group" aria-label="Quest pages">${[["suivi", "My progress"], ["liste", "All quests"], ["bleues", "What they unlock"]].map(([k, l]) => `<button data-qt-tab="${k}" class="${k === qt.tab ? "active" : ""}" aria-pressed="${k === qt.tab}">${l}</button>`).join("")}</div>`;
  if (!qt.D || qt.char !== state.charId) { if (!qt.err) qtProofs().then(() => qtOn() && renderTab(), () => qtOn() && renderTab()); if (!qt.D) return tabs + (qt.err ? `<p class="error">List unavailable: ${esc(qt.err)}</p>` : `<p class="loading">Reading the game's quests…</p>`); }
  qtCompute();
  return tabs + (qt.tab === "bleues" ? quetesHtml() : qt.tab === "liste" ? qtAll() : qtTrack());
}
/* Cocher : la quête et toutes celles d'avant. Décocher : la quête et ce qui la prouvait */
function qtTick(id, on) {
  id = +id; const m = qtMine(), b = perso("bleues"), r = qtRow(id), ids = r[19] ? qt.group.get(r[19]).map((x) => x[0]) : [id];
  if (on) { m.me[id] = 1; delete m.open[id]; }
  else {
    const own = m.me[id] || b[id]; // cochée elle-même : on annule tout ce qu'elle entraînait
    for (const o of [m.me, b]) for (const k of Object.keys(o)) { const q = +k; if (qtRow(q) && (ids.includes(q) || ids.some((i) => qtBefore(q).has(i)) || r[19] && qtBefore(q).has("g" + r[19]))) delete o[k]; }
    if (!own) for (const p of r[7]) if (qtDone(qtRow(p)) && !r[8]) m.me[p] = 1;
    persoSave("bleues", b);
  }
  persoSave("quests", m); qtCompute();
}
function qtOpen(id) {
  const r = qtRow(id); if (!r) return;
  const s = qtState(r), path = s === "wait" ? qtPath(r) : [], g = qt.D.g[r[2]], link = (x) => `<button class="qt-lk" data-qt="${x[0]}">${qtDone(x) ? "✓ " : ""}${esc(x[1])} <span class="muted">lv. ${x[3]}</span></button>`;
  const prev = r[7].map(qtRow).filter((x) => x && !(x[6] & QT_HID)), next = (qt.next.get(r[0]) || []).map(qtRow).filter((x) => x && !(x[6] & QT_HID)), vers = r[19] ? qt.group.get(r[19]).filter((x) => x !== r) : [];
  const auto = qtDone(r) && !["moi", "bleue"].includes(qt.done.get(r[0])), rep = r[6] & QT_REP, items = (l) => `<div class="ob-ing">${l.map(([i, n]) => { const x = obS.D && obRow(i); return x ? `<button class="ob-lk" data-qt-item="${i}"><img src="${obIc(x)}" alt="">${esc(x[1])}${n > 1 ? ` × ${num(n)}` : ""}</button>` : ""; }).join("") || `<span class="muted">Loading…</span>`}</div>`;
  const sec = (t, h) => `<h4>${t}</h4>${h}`, short = (l, n) => `<div class="qt-lks">${l.slice(0, n).map(link).join("")}${l.length > n ? `<span class="muted small">and ${num(l.length - n)} others</span>` : ""}</div>`;
  $modalBody.dataset.ana = ""; delete $modalBody.dataset.duty; $modalBody.dataset.qt = id;
  $modalBody.innerHTML = `<div class="qt-card">${r[5] ? `<div class="strat-img qt-pic" role="button" tabindex="0" title="Click to enlarge">${picImg(r[5], "", true)}<span class="zoom-hint">⤢</span></div>` : ""}
    <h3>${esc(r[1])}</h3><p class="muted small">${esc([qt.D.c[g[1]][0], g[0]].filter((x, i, a) => a.indexOf(x) === i).join(" · "))}</p>
    <p><span class="tag ${rep ? "" : QT_ST[s][0]}">${rep ? "Repeatable" : QT_ST[s][1]}</span> ${qtDone(r) && !rep ? `<span class="muted small">${esc(QT_WHY[qt.done.get(r[0])] || "Another version of this quest is done")}${qtMine().act[id] ? ` on ${new Date(qtMine().act[id]).toLocaleDateString("en-GB")}` : ""}</span>` : ""}</p>
    <dl class="ob-st"><div><dt>Level</dt><dd>${r[3]}</dd></div>${r[18] > 1 ? `<div><dt>For</dt><dd>${esc(qt.D.cj[r[18]]?.[0] || "")}</dd></div>` : ""}${r[14] ? `<div><dt>Gil</dt><dd>${num(r[14])}</dd></div>` : ""}</dl>
    ${sec("Where to take it", `<p>${qtWhere(r) || "Unknown place"}${r[12] ? ` (X ${num(r[12])} Y ${num(r[13])})` : ""}</p>`)}
    <div class="ob-act">${rep ? "" : auto ? "" : `<button class="${s === "done" ? "ghost" : "primary"}" data-qt-ck1="${id}">${s === "done" ? "Untick" : "I did it"}</button>`}${r[11] ? `<button class="ghost" data-qt-map="${id}">On the map</button>` : ""}</div>
    ${!rep && s !== "done" && prev.length ? `<p class="muted small">Ticking a quest also ticks all the ones before it.</p>` : ""}
    ${r[17].length ? sec("Unlocks", `<ul>${r[17].map(([t, n]) => `<li>${esc(n)}${t ? ` <span class="muted">${esc(t)}</span>` : ""}</li>`).join("")}</ul>`) : ""}
    ${path.length ? sec(`What you still have to do before: ${num(path.length)} quest${path.length > 1 ? "s" : ""}`, short(path, 10)) : ""}
    ${r[21].length || r[22].length ? sec("You also need", `<ul>${r[21].map((x) => `<li>To have finished: ${esc(x)}</li>`).join("")}${r[22].map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`) : ""}
    ${r[15].length ? sec("Rewards", items(r[15])) : ""}${r[16].length ? sec("One of your choice", items(r[16])) : ""}${r[23] ? sec("Rewards", `<p>Gear that depends on your job.</p>`) : ""}
    ${prev.length && !path.length ? sec(r[8] && prev.length > 1 ? "Just before (a single one is enough)" : "Just before", short(prev, 6)) : ""}${next.length ? sec("Just after", short(next, 8)) : ""}${vers.length ? sec("Other versions (only one is done)", short(vers, 8)) : ""}</div>`;
  $modal.classList.remove("hidden"); $modal.querySelector(".modal__card")?.scrollTo(0, 0); bindQtLinks($modalBody);
  if (!obS.D && (r[15].length || r[16].length)) obLoad().then(() => $modalBody.dataset.qt === String(id) && $modalBody.querySelector(".qt-card") && !$modal.classList.contains("hidden") && qtOpen(id)).catch(() => {});
}
async function qtMap(id) { const r = qtRow(id), m = qt.D.m[r[11]]; await obLoad().catch(() => {}); if (obS.P?.m[r[11]]) return obMap(r[11], r[12], r[13]); if (m) { const P = obS.P; if (P) { P.m[r[11]] = [m[0], m[1], m[2], []]; obMap(r[11], r[12], r[13]); } } }
function bindQtLinks($r) {
  $r.querySelectorAll("[data-qt]").forEach((b) => b.addEventListener("click", () => qtOpen(+b.dataset.qt)));
  $r.querySelectorAll("[data-qt-map]").forEach((b) => b.addEventListener("click", () => qtMap(b.dataset.qtMap)));
  $r.querySelectorAll("[data-qt-item]").forEach((b) => b.addEventListener("click", () => { $modal.classList.add("hidden"); openObjet(b.dataset.qtItem); }));
  $r.querySelectorAll("[data-qt-ck1]").forEach((b) => b.addEventListener("click", () => { const i = +b.dataset.qtCk1; qtTick(i, !qtDone(qtRow(i))); qt.pick = ""; if ($r === $modalBody) qtOpen(i); if (qtOn()) renderTab(); }));
}
function bindQt($tab) {
  $tab.querySelectorAll("[data-qt-tab]").forEach((b) => b.addEventListener("click", () => { qt.tab = b.dataset.qtTab; localStorage.setItem("qtTab", qt.tab); renderTab(); }));
  if (qt.tab === "bleues") return bindQuetes($tab);
  if (!qt.D) return;
  bindQtLinks($tab);
  const list = (o) => { Object.assign(qt, { tab: "liste", n: 60, q: "" }, o); localStorage.setItem("qtTab", "liste"); renderTab(); };
  $tab.querySelectorAll("[data-qt-sec]").forEach((b) => b.addEventListener("click", () => { const from = qt.tab; list({ sec: +b.dataset.qtSec, cat: -1 }); if (from === "suivi") scrollTo(0, 0); }));
  $tab.querySelectorAll("[data-qt-cat]").forEach((b) => b.addEventListener("click", () => list({ cat: +b.dataset.qtCat })));
  $tab.querySelectorAll("[data-qt-gen]").forEach((b) => b.addEventListener("click", () => { list({ sec: 0, cat: qt.D.g[+b.dataset.qtGen][1], show: "all" }); scrollTo(0, 0); }));
  $tab.querySelectorAll("[data-qt-show]").forEach((b) => b.addEventListener("click", () => { qt.show = b.dataset.qtShow; qt.n = 60; renderTab(); }));
  $tab.querySelectorAll("[data-qt-ck]").forEach((b) => b.addEventListener("change", () => { qtTick(b.dataset.qtCk, b.checked); renderTab(); }));
  $tab.querySelectorAll("[data-qt-allgen]").forEach((b) => b.addEventListener("click", () => { const l = qtUnits(+b.dataset.qtAllgen).filter((r) => qtCounts(r) && !qtDone(r)); if (!confirm(`Tick the ${l.length} quests left in “${qt.D.g[+b.dataset.qtAllgen][0]}”, and those they require?`)) return; const m = qtMine(); l.forEach((r) => { m.me[r[0]] = 1; }); persoSave("quests", m); renderTab(); }));
  document.getElementById("qtBlue")?.addEventListener("change", (e) => { qt.blue = e.target.checked; qt.n = 60; renderTab(); });
  document.getElementById("qtMore")?.addEventListener("click", () => { qt.n += 120; renderTab(); });
  document.getElementById("qtAgain")?.addEventListener("click", () => { qtProofs(true).then(() => qtOn() && renderTab()); setTimeout(() => qtOn() && qt.act === "wait" && renderTab()); });
  bindQuick("qtQ", (v) => { qt.q = v; qt.n = 60; }); bindQuick("qtPick", (v) => { qt.pick = v; });
}
// Pour « Ce qu'elles débloquent » et « Que faire ce soir » : fait d'après une preuve, pas d'après une case cochée ici
function qtProved(ids) {
  if (!qt.D || qt.char !== state.charId) { if (!qt.err && state.char) qtProofs().then(() => ["overview", "activities"].includes(state.tab) && !navHub && (state.tab === "overview" || qtOn()) && renderTab(), () => {}); if (!qt.D || qt.char !== state.charId) return false; }
  return ids.some((i) => { const r = qtRow(i); return r && qtDone(r) && qt.done.get(i) !== "bleue"; });
}
async function openQuete(id) { state.tab = "activities"; state.activity = "quetes"; render(); scrollTo(0, 0); await qtProofs(); if (qtOn()) renderTab(); qtOpen(id); }
async function searchQuetes(q) { const k = obNorm(q); if (k.length < 3) return []; await qtLoad().catch(() => {}); if (!qt.D) return []; const w = k.split(" "); return qt.D.q.filter((r) => !(r[6] & QT_HID) && w.every((x) => r.k.includes(x))).sort((a, b) => b.k.startsWith(k) - a.k.startsWith(k) || a.k.length - b.k.length).slice(0, 5).map((r) => ({ kind: "quete", label: r[1], sub: `Quest · lv. ${r[3]} · ${qt.D.g[r[2]][0]}`, icon: picUrl(qtIcon(r), true), id: r[0] })); }
