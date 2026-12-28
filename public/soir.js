/* ---------- « Que faire ce soir ? » : 4 idées selon ton temps, seul ou en groupe, et ce qu'il te manque ---------- */
const soirUi = { time: +localStorage.getItem("soirTime") || 60, mode: localStorage.getItem("soirMode") || "solo", seed: Math.floor(Math.random() * 1e6), seen: new Set(), relics: null, relFor: "" };
// Type de source -> [minutes, qui]
const SOIR_SRC = { "Donjon": [30, "both"], "Défi": [30, "group"], "Raid": [60, "group"], "Chasse aux trésors": [60, "group"], "Donjon sans fond": [60, "both"], "ALEA": [30, "both"], "Gold Saucer": [30, "solo"], "Peuples alliés": [20, "solo"],
  "Chasse": [60, "both"], "Donjon à embranchements": [45, "both"], "Quête": [30, "solo"], "Achetable": [10, "solo"], "Récolte": [45, "solo"], "Artisanat": [30, "solo"] };
// Tâche -> [minutes, qui, image, où aller, niveau de combat demandé]
const SOIR_CHORE = { "w-raid": [90, "group", 112568, "tab:logs", 100], "w-tomes": [60, "both", 112057, "guide:routine", 100], "w-khloe": [60, "both", 100545, "tool:khloe", 60], "w-deliv": [15, "solo", 100957, "guide:commandes", 60], "w-elite": [15, "solo", 100463, "tool:hunt", 60],
  "w-fashion": [15, "solo", 100634, "guide:goldsaucer", 15], "w-jumbo": [5, "solo", 100634, "guide:goldsaucer", 15], "d-roul": [30, "both", 112057, "guide:routine", 100], "d-lvl": [30, "both", 112034, "tool:level", 16], "d-cact": [5, "solo", 100790, "tool:cactpot", 15],
  "d-tribe": [20, "solo", 100603, "guide:tribus", 41], "d-hunt": [30, "solo", 100463, "tool:hunt", 50], "d-gc": [10, "solo", 100050, "guide:routine", 20] };
async function soirLoad() {
  const id = soirUi.relFor = state.charId; soirUi.relics = { loading: true };
  const [cat, own] = await Promise.all([getCatalog("relics"), getOwned(id, "relics")]).catch(() => [[], new Set()]);
  if (id !== state.charId) return;
  soirUi.relics = { items: cat.filter((i) => i.type?.category === "weapons").map((i) => ({ ...i, _owned: own.has(i.id) })) };
  if (state.tab === "overview") renderTab();
}
function soirIdeas() {
  const out = [], now = Date.now(), chk = getChk(), [fight] = bqLevels(), jobs = state.char.roles.flatMap((r) => r.jobs.map((j) => ({ ...j, craft: CRAFT_ROLES.test(r.role) })));
  const add = (key, kind, title, why, min, who, img, go, score, x = {}) => out.push({ key, kind, title, why, min, who, img, go, score, ...x });
  // Tâches de la semaine et du jour pas encore cochées
  for (const [id, p, label] of CHORES) {
    const m = SOIR_CHORE[id]; if (!m || fight < m[4] || (chk[id] || 0) >= lastReset(chorePeriod(id, p))) continue;
    if (id === "w-fashion" && now < lastReset("weekly") + 3 * 864e5) continue; // jugement à partir du vendredi
    const left = nextReset(chorePeriod(id, p)) - now;
    add(id, "tache", label, p === "weekly" ? `Pas encore coché cette semaine, il reste ${untilTxt(left)}.` : `Pas encore coché aujourd'hui, il reste ${untilTxt(left)}.`, m[0], m[1], m[2], m[3], p === "weekly" ? (left < 2 * 864e5 ? 9 : 6) : 4, { chk: id });
  }
  // Souhaits, farms en cours, objectifs de la semaine
  const item = (i, why, score) => {
    const s = (i.sources || []).find((x) => SOIR_SRC[x.type]); if (!s || i._owned) return;
    add(`${i._coll}:${i.id}`, "objet", i.name, `${why} ${s.type} : ${s.text}`, ...SOIR_SRC[s.type], i.image || i.icon, `item:${i._coll}:${i.id}`, score, { fit: true });
  };
  for (const i of extras.wish?.items || []) item(i, "Dans tes souhaits.", 9);
  for (const i of farmsState.for === state.charId && farmsState.items?.items || []) item(i, `Farm en cours, ${i._runs.n} essai${i._runs.n > 1 ? "s" : ""}.`, 8);
  for (const i of extras.goals?.items || []) item(i, "Il te manque, et il est plutôt facile.", 5);
  // Relique : la lignée la plus récente commencée, sinon celle du moment
  const R = soirUi.relics?.items || [], lines = [...new Set(R.map((i) => i.type.name))].map((n) => { const l = R.filter((i) => i.type.name === n); return { n, ex: l[0].type.expansion, own: l.filter((i) => i._owned).length, all: l.length, g: RELIC_LINE_GUIDE[n] }; }).filter((l) => /^r|^relique/.test(l.g || ""));
  const cur = lines.filter((l) => l.own && l.own < l.all).sort((a, b) => b.ex - a.ex)[0];
  if (cur) add("relique", "relique", "Avancer ta relique", `${cur.n} : tu en as ${cur.own} sur ${cur.all}. Le guide détaille chaque étape.`, 60, "both", PIC_GUIDE[cur.g], "guide:" + cur.g, 7);
  else if (fight >= LEVEL_CAP) add("relique", "relique", "Commencer une arme relique", "Tu as un job au niveau 100 et l'appli ne te voit pas encore d'arme relique.", 60, "both", PIC_GUIDE.relique, "guide:relique", 5);
  // Jobs à monter : le combat et le métier les plus avancés sous le maximum
  const up = jobs.filter((j) => j.level > 0 && j.level < LEVEL_CAP && !LIMITED_JOBS.test(j.name)).sort((a, b) => b.level - a.level), jf = up.find((j) => !j.craft), jc = up.find((j) => j.craft);
  if (jf) add("job", "job", `Monter ${jf.name}`, `Niveau ${jf.level}, encore ${LEVEL_CAP - jf.level}. ${(LEVEL_TIPS.find(([a, b]) => jf.level >= a && jf.level <= b) || [])[2] || ""}.`, 30, "both", 112034, "tool:level", 6);
  if (jc) add("metier", "job", `Monter ${jc.name}`, `Niveau ${jc.level}, encore ${LEVEL_CAP - jc.level}. ${CRAFT_TIP}.`, 30, "solo", 100050, "tool:level", 5);
  // Eurêka, Bozja, Lunule
  const F = state.char.fields || {};
  if (F.eureka && F.eureka.level < 60) add("eureka", "explo", "Un tour à Eurêka", `Tu es niveau ${F.eureka.level} sur 60.`, 60, "both", 112275, "tool:eureka", 5);
  if (F.lunule && fight >= LEVEL_CAP) add("lunule", "explo", "Un tour sur l'Île de Lunule", `Niveau de savoir ${F.lunule.level}, avec des jobs fantômes à monter.`, 60, "both", 112593, "tool:lunule", 4);
  // Pêche en mer, si un bateau part bientôt
  const fisher = jobs.find((j) => /p[êe]cheur/i.test(j.name)), v = fisher?.level > 0 && oceanUpcoming(oceanState.route, 1)[0];
  if (v && +v.at - now < 40 * 60e3) add("ocean", "peche", "Pêche en mer", +v.at <= now ? "L'embarquement est ouvert maintenant." : `Embarquement dans ${dur(+v.at - now)}. Beaucoup d'EXP pour ton Pêcheur niveau ${fisher.level}.`, 30, "both", 112383, "tool:ocean", 7);
  // Quête bleue et panorama
  if (loadToolData("quetes").d) { const l = bqList().filter((b) => b.ok && !b.done && ["fonction", "donjon", "raid", "explo", "defi"].includes(b.cat)); for (const b of soirPick(l, 3)) add("bq" + b.id, "bleue", `Débloquer : ${b.unl}`, `Quête « ${b.q[0][2]} », ${b.q[0][6]}. Si c'est déjà fait, coche-la.`, 30, "solo", b.img || 112001, "bleue:" + b.cat, 4, { fit: b.img && b.img < 100000 }); }
  if (loadToolData("panoramas").d) { const l = toolData.panoramas.d.v.filter((x) => (x[1] === 0 ? fight >= 20 && x[2] <= 20 : fight >= 40 + x[1] * 10) && panoReady(x)); const x = soirPick(l, 1)[0]; if (x) add("pano" + x[0], "pano", `Panorama : ${x[3]}`, `${x[4]}, faisable maintenant.`, 10, "solo", x[7], `pano:${x[0]}`, 3); }
  return out;
}
const soirRnd = (s) => { let h = soirUi.seed; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return ((h >>> 0) % 1000) / 1000; };
const soirPick = (l, n) => [...l].sort((a, b) => soirRnd(a.id ?? a[0]) - soirRnd(b.id ?? b[0])).slice(0, n);
function soirChoice() {
  const all = soirIdeas().filter((i) => i.min <= soirUi.time && (i.who === "both" || i.who === soirUi.mode));
  const val = (i) => i.score + soirRnd(i.key) * 5 - (soirUi.seen.has(i.key) ? 20 : 0);
  const pick = [], kinds = {};
  for (const lim of [1, 2, 9]) for (const i of [...all].sort((a, b) => val(b) - val(a))) if (pick.length < 4 && !pick.includes(i) && (kinds[i.kind] || 0) < lim) { pick.push(i); kinds[i.kind] = (kinds[i.kind] || 0) + 1; }
  return { pick, more: all.length > pick.length };
}
function soirHtml() {
  const open = localStorage.getItem("soirOpen") === "1"; // petit par défaut, on le déroule au besoin
  const head = `<h2><button class="soir-t" data-soir-open aria-expanded="${open}"><span class="soir-ar" aria-hidden="true">▸</span>Que faire ce soir ?${open ? "" : `<span class="muted small">4 idées selon ton temps</span>`}</button></h2>`;
  if (!open) return `<section class="panel soir closed">${head}</section>`;
  if (soirUi.relFor !== state.charId || !soirUi.relics) soirLoad();
  if (Object.keys(getRuns()).length && (farmsState.for !== state.charId || !farmsState.items)) loadFarmsLog().then(() => { if (state.tab === "overview") renderTab(); });
  const wait = soirUi.relics?.loading || !extras.goals || extras.goals.loading, { pick, more } = wait ? { pick: [] } : soirChoice();
  soirUi.cur = pick;
  const seg = (attr, cur, l) => `<div class="seg" role="group">${l.map(([k, t]) => `<button class="${String(cur) === String(k) ? "active" : ""}" data-soir-${attr}="${k}" aria-pressed="${String(cur) === String(k)}">${t}</button>`).join("")}</div>`;
  return `<section class="panel soir"><div class="gear-head">${head}<div class="soir-ctl">${seg("time", soirUi.time, [[30, "30 min"], [60, "1 h"], [180, "2 h et plus"]])}${seg("mode", soirUi.mode, [["solo", "Seul"], ["group", "En groupe"]])}</div></div>
    ${wait ? `<p class="loading">Je regarde ce qu'il te manque…</p>` : pick.length ? `<div class="soir-grid">${pick.map((i, n) => `<article class="so">
      <button class="so-img ${i.fit ? "fit" : ""}" data-soir-go="${n}" tabindex="-1" aria-hidden="true">${typeof i.img === "string" ? `<img src="${esc(i.img)}" alt="">` : picImg(i.img, "", true)}</button>
      <div class="so-b"><b>${esc(i.title)}</b><p class="small">${esc(i.why)}</p><p class="muted small">⏱ environ ${i.min} min</p>
        <div class="so-act"><button class="ghost small" data-soir-go="${n}">Y aller →</button>${i.chk ? `<button class="ghost small" data-soir-chk="${i.chk}">✓ Déjà fait</button>` : ""}</div></div></article>`).join("")}</div>
      ${more ? `<p class="soir-more"><button class="ghost" data-soir-next>🔄 D'autres idées</button></p>` : ""}`
      : `<p class="muted">Rien trouvé avec ces choix. Essaie plus de temps, ou l'autre mode.</p>`}</section>`;
}
function bindSoir($tab) {
  $tab.querySelector("[data-soir-open]")?.addEventListener("click", (e) => { localStorage.setItem("soirOpen", e.currentTarget.getAttribute("aria-expanded") === "true" ? "0" : "1"); renderTab(); document.querySelector("[data-soir-open]")?.focus({ preventScroll: true }); });
  $tab.querySelectorAll("[data-soir-time]").forEach((b) => b.addEventListener("click", () => { soirUi.time = +b.dataset.soirTime; soirUi.seen.clear(); localStorage.setItem("soirTime", soirUi.time); renderTab(); }));
  $tab.querySelectorAll("[data-soir-mode]").forEach((b) => b.addEventListener("click", () => { soirUi.mode = b.dataset.soirMode; soirUi.seen.clear(); localStorage.setItem("soirMode", soirUi.mode); renderTab(); }));
  $tab.querySelector("[data-soir-next]")?.addEventListener("click", () => {
    const n = soirIdeas().filter((i) => i.min <= soirUi.time && (i.who === "both" || i.who === soirUi.mode) && !soirUi.seen.has(i.key)).length;
    if (n <= soirUi.cur.length + 1) soirUi.seen.clear(); // tour complet : on recommence
    soirUi.cur.forEach((i) => soirUi.seen.add(i.key)); renderTab();
  });
  $tab.querySelectorAll("[data-soir-chk]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem(chkKey(), JSON.stringify({ ...getChk(), [b.dataset.soirChk]: Date.now() })); renderTab(); }));
  $tab.querySelectorAll("[data-soir-go]").forEach((b) => b.addEventListener("click", async () => {
    const [type, a, id] = soirUi.cur[+b.dataset.soirGo].go.split(":");
    if (type === "guide") openGuide(a);
    else if (type === "bleue") { bqUi.cat = a; bqUi.q = ""; qt.tab = "bleues"; guideGo("tool:quetes"); }
    else if (type === "pano") { const v = toolData.panoramas.d.v.find((x) => x[0] === +a); panoUi.ex = v[1]; guideGo("tool:pano"); panoOpen(+a); }
    else if (type === "item") { const it = (await getCatalog(a)).find((i) => String(i.id) === id); if (it) showItem({ ...it, _owned: false }, a); }
    else guideGo(`${type}:${a}`);
  }));
}

/* ----- Bandeaux d'images en haut des panneaux (Aperçu, Jobs, Amis) ----- */
const PIC_PANEL = [[/^Ma semaine/, 100545], [/^Ma liste de souhaits/, 112084], [/^Objectifs/, 112034], [/^📌|compteur/i, 112585], [/^Collections/, 100790], [/^🆕/, 112614], [/^Ta progression/, 112294],
  [/guides?\b.*job|^Guides/i, 101373], [/^Tank/, 112057], [/^Soigneur/, 100166], [/^DPS de mêlée/, 112294], [/^DPS physique à/, 112001], [/^DPS magique/, 112056], [/de la main/, 100050], [/de la terre/, 100056],
  [/^Eurêka$/, 112275], [/^Bozja$/, 112432], [/^Île de Lunule$/, 112593], [/^Ton meilleur job/, 112567], [/^Jobs à monter/, 112057], [/^Ajouter un ami/, 101373], [/^Classement/, 112567], [/^Duel/, 112471], [/^À farmer/, 112568], [/^Planning/, 112585], [/^Ma compagnie/, 100603]];
function picPanels($tab) {
  if (!["overview", "jobs", "friends"].includes(state.tab)) return;
  $tab.querySelectorAll(".panel").forEach((p) => {
    const h = p.querySelector(":scope > h2, :scope > .gear-head h2"), id = h && PIC_PANEL.find(([re]) => re.test(h.textContent.trim()))?.[1];
    if (id) p.insertAdjacentHTML("afterbegin", picImg(id, "panel-ban", true));
  });
}
