/* ---------- Simulateur de craft : la page (moteur dans craftsim.js, données dans public/data/craft.json) ----------
   Les recettes sont lues en direct dans les données du jeu (xivapi) : celles d'un nouveau patch arrivent toutes seules. */
const CR_JOBS = ["Menuisier", "Forgeron", "Armurier", "Orfèvre", "Tanneur", "Couturier", "Alchimiste", "Cuisinier"];
const CR_GROUPS = [["Progression", ["muscleMemory", "basicSynth", "carefulSynth", "prudentSynth", "groundwork", "intensiveSynth", "rapidSynth", "delicateSynth"]],
  ["Qualité", ["reflect", "basicTouch", "standardTouch", "advancedTouch", "refinedTouch", "prudentTouch", "prepTouch", "preciseTouch", "hastyTouch", "daringTouch", "byregot", "trainedFinesse", "trainedEye"]],
  ["Bonus et réparation", ["veneration", "innovation", "greatStrides", "wasteNot", "wasteNot2", "manipulation", "mastersMend", "immaculateMend", "trainedPerfection", "finalAppraisal"]],
  ["Autres", ["observe", "tricks", "heartSoul", "quickInno", "carefulObs"]]];
const CR_BUFF = { muscleMemory: "Mémoire musculaire", expedience: "Ouvrage audacieux possible" };
const CR_FIELDS = "ItemResult.Name@fr,ItemResult.Icon.id,ItemResult.IsCollectable,ItemResult.AlwaysCollectable,CraftType@as(raw),RecipeLevelTable,DifficultyFactor,QualityFactor,DurabilityFactor,MaterialQualityFactor,RequiredCraftsmanship,RequiredControl,RequiredQuality,CanHq,IsExpert,MaxAdjustableJobLevel@as(raw),AmountResult,Ingredient[].Name@fr,Ingredient[].CanBeHq,Ingredient[].LevelItem@as(raw),AmountIngredient";
const crUi = { q: "", job: "all", busy: false, err: "", list: null, sel: -1, msg: "", chance: null, min: null, imp: false, impMsg: "" };
const crNorm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const crGet = () => ({ st: {}, seq: [], hq: {}, saved: [], recent: [], ...perso("craft") });
const crSet = (patch) => persoSave("craft", { ...crGet(), ...patch });
const crD = () => toolData.craft.d;
const crName = (id) => crD().acts[id].n[0];

/* ----- Recette ----- */
function crRecipe(row) {
  const f = row.fields, it = f.ItemResult, L = f.RecipeLevelTable, ing = (f.Ingredient || []).map((x, i) => ({ id: x.row_id ?? x.value, n: x.fields?.["Name@fr"], hq: !!x.fields?.CanBeHq, l: x.fields?.["LevelItem@as(raw)"] || 0, c: f.AmountIngredient[i] })).filter((x) => x.c > 0 && x.id > 0 && x.n);
  const r = { id: row.row_id, item: it.row_id ?? it.value, n: it.fields["Name@fr"], i: String(it.fields.Icon.id).padStart(6, "0"), job: f["CraftType@as(raw)"], col: !!(it.fields.IsCollectable || it.fields.AlwaysCollectable),
    fac: [f.DifficultyFactor, f.QualityFactor, f.DurabilityFactor], mq: f.MaterialQualityFactor, crReq: f.RequiredCraftsmanship, coReq: f.RequiredControl, reqQ: f.RequiredQuality, canHq: !!f.CanHq, expert: !!f.IsExpert, adj: f["MaxAdjustableJobLevel@as(raw)"] || 0, y: f.AmountResult, ing };
  return crLevel(r, L.row_id ?? L.value, L.fields);
}
const crLevel = (r, rlvl, l) => ({ ...r, rlvl, lvl: l.ClassJobLevel, stars: l.Stars, flags: l.ConditionsFlag, pd: l.ProgressDivider, qd: l.QualityDivider, pm: l.ProgressModifier, qm: l.QualityModifier, sug: l.SuggestedCraftsmanship,
  prog: Math.floor(l.Difficulty * r.fac[0] / 100), qual: Math.floor(l.Quality * r.fac[1] / 100), dur: Math.floor(l.Durability * r.fac[2] / 100) });
async function crSearch() {
  const q = crUi.q.replace(/["\\]/g, "").trim(); if (q.length < 2) return;
  Object.assign(crUi, { busy: true, err: "", list: null }); crDraw("crFind");
  try {
    const query = `+ItemResult.Name@fr~"${q}"${crUi.job === "all" ? "" : ` +CraftType=${+crUi.job}`}`;
    const d = await getJson(`${XIV}/search?${new URLSearchParams({ sheets: "Recipe", query, fields: CR_FIELDS, limit: 40 })}`);
    crUi.list = d.results.filter((x) => x.fields.ItemResult?.fields?.["Name@fr"] && x.fields.RecipeLevelTable?.fields).map(crRecipe).sort((a, b) => a.n.length - b.n.length || a.n.localeCompare(b.n) || a.job - b.job);
  } catch { crUi.err = "Les données du jeu ne répondent pas. Réessaie dans un instant."; }
  crUi.busy = false; crDraw("crFind");
}
// Recettes qui s'adaptent au niveau de l'artisan (exploration cosmique) : on relit la ligne de niveau qui correspond
async function crAdjust(r, lv) {
  if (!r?.adj) return r;
  const row = crD().adj[Math.max(1, Math.min(lv, r.adj))]; if (!row || row === r.rlvl) return r;
  const d = await getJson(`${XIV}/sheet/RecipeLevelTable/${row}`).catch(() => null);
  return d ? crLevel(r, row, d.fields) : r;
}
async function crPick(r) {
  const c = crGet(), same = c.r?.id === r.id;
  r = await crAdjust(r, crStatsOf(r.job, r).lv);
  crSet({ r, hq: same ? c.hq : {}, recent: [r, ...c.recent.filter((x) => x.id !== r.id)].slice(0, 6) });
  Object.assign(crUi, { list: null, q: "", sel: -1, msg: "" }); crStale(); renderTab();
}

/* ----- Stats ----- */
const crJobLevel = (job) => state.char?.roles?.flatMap((x) => x.jobs).find((j) => j.name === CR_JOBS[job])?.level || 0;
// Sans stats saisies : des valeurs d'exemple au niveau de la recette
function crStatsOf(job, r) {
  const s = crGet().st[job]; if (s) return s;
  const mine = crJobLevel(job), lv = r?.adj ? mine || 100 : Math.max(mine, r?.lvl || 100);
  return { lv, cr: r?.sug || lv * 40, co: r?.sug || lv * 40, cp: 180 + Math.round(lv * 3.8), spec: false, relic: false, ex: true };
}
const crMeal = (list, v) => { const [id, hq] = (v || "").split(":"), m = list.find((x) => x.id === +id); return m && [m, hq === "1"]; };
function crTotal(c) {
  const s = { ...crStatsOf(c.r.job, c.r) }, base = { ...s };
  for (const m of [crMeal(crD().meals, c.food), crMeal(crD().pots, c.pot)]) if (m) for (const [k, p, max, ph, mh] of m[0].b) {
    const [pc, cap] = m[1] ? [ph, mh] : [p, max]; s[k] += pc ? Math.min(Math.floor(base[k] * pc / 100), cap) : cap;
  }
  return s;
}
const crQ0 = (c) => {
  const l = c.r.ing.filter((x) => x.hq), tot = l.reduce((a, x) => a + x.l * x.c, 0);
  return tot ? Math.floor(c.r.qual * c.r.mq / 100 * l.reduce((a, x) => a + x.l * Math.min(c.hq[x.id] || 0, x.c), 0) / tot) : 0;
};
const crNow = () => { const c = crGet(), st = crTotal(c), q0 = crQ0(c); return { c, st, q0, run: crRun(c.r, st, q0, c.seq) }; };
const crStale = () => { crUi.chance = crUi.min = null; };

/* ----- Affichage ----- */
function craftHtml() {
  const g = loadToolData("craft"); if (!g.d) return dataWait(g);
  const c = crGet();
  return `<div class="cr-page"><div class="panel" id="crFind">${crFindHtml()}</div>
    ${c.r ? `<div class="cr-two"><div class="panel">${crRecipeHtml(c)}</div><div class="panel">${crStatsHtml(c)}</div></div>
      <div class="panel cr-res" id="crRes"></div><div class="panel" id="crRot"></div><div class="panel" id="crPal"></div><div class="panel" id="crMore"></div>` : `<p class="muted">Cherche un objet à fabriquer pour commencer.</p>`}
    <p class="muted small">Recettes et actions : données du jeu. Calculs recoupés avec le simulateur de <a href="${TEAMCRAFT}/simulator" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (licence MIT).</p></div>`;
}
const crStars = (r) => `niv. ${r.lvl}${r.stars ? " " + "★".repeat(r.stars) : ""}${r.expert ? " · experte" : ""}`;
function crFindHtml() {
  const c = crGet(), row = (r) => `<button class="cr-hit" data-cr-pick="${r.id}"><img src="${ICON6(r.i)}" alt="" loading="lazy"><span><b>${esc(r.n)}</b><span class="muted small">${CR_JOBS[r.job]} · ${crStars(r)}</span></span></button>`;
  const rec = c.recent.filter((r) => r.id !== c.r?.id);
  return `<form id="crForm" class="toolbar"><input id="crQ" placeholder="Objet à fabriquer…" aria-label="Objet à fabriquer" value="${esc(crUi.q)}">
      ${lostSel("crJob", "Métier", [["all", "Tous les métiers"], ...CR_JOBS.map((n, i) => [i, n])], crUi.job)}<button class="primary">🔎 Chercher</button></form>
    ${crUi.busy ? `<p class="loading">Recherche…</p>` : crUi.err ? `<p class="error">${esc(crUi.err)}</p>` : crUi.list ? (crUi.list.length ? `<div class="cr-hits">${crUi.list.map(row).join("")}</div>` : `<p class="muted">Aucune recette trouvée. Écris le nom français de l'objet.</p>`)
      : rec.length ? `<details class="small"><summary>Dernières recettes</summary><div class="cr-hits">${rec.map(row).join("")}</div></details>` : ""}`;
}
function crRecipeHtml(c) {
  const r = c.r, hq = r.ing.filter((x) => x.hq);
  return `<div class="gather-item"><img src="${ICON6(r.i)}" alt=""><b>${esc(r.n)}</b></div>
    <p class="muted small">${CR_JOBS[r.job]} · ${crStars(r)}${r.y > 1 ? ` · donne ${r.y}` : ""}<br>Progression ${num(r.prog)} · Qualité ${num(r.qual)} · Solidité ${r.dur}
      ${r.crReq || r.coReq ? `<br>Demande ${[r.crReq && `${num(r.crReq)} d'habileté`, r.coReq && `${num(r.coReq)} de contrôle`].filter(Boolean).join(" et ")}` : ""}${r.reqQ ? `<br>Qualité obligatoire : ${num(r.reqQ)}` : ""}${r.adj ? "<br>S'adapte à ton niveau" : ""}</p>
    ${hq.length && r.mq && r.qual ? `<b class="small">Ingrédients HQ utilisés</b><div class="cr-ing">${hq.map((x) => `<label class="small"><span>${esc(x.n)}</span><input type="number" min="0" max="${x.c}" value="${Math.min(c.hq[x.id] || 0, x.c)}" data-cr-hq="${x.id}"><span class="muted">/ ${x.c}</span></label>`).join("")}</div>
      <button class="ghost small" id="crAllHq">${crAllHq(c) ? "Aucun HQ" : "Tout en HQ"}</button>` : ""}`;
}
const crAllHq = (c) => c.r.ing.filter((x) => x.hq).every((x) => (c.hq[x.id] || 0) >= x.c);
function crStatsHtml(c) {
  const s = crStatsOf(c.r.job, c.r), D = crD(), N = { cr: "habileté", co: "contrôle", cp: "PS" };
  const inp = (k, l, max) => `<label class="small"><span>${l}</span><input type="number" min="1" max="${max}" value="${s[k]}" data-cr-st="${k}"></label>`;
  const opts = (list, v) => `<option value="">Rien</option>${list.flatMap((m) => (m.hq ? [1, 0] : [0]).map((h) => `<option value="${m.id}:${h}" ${v === `${m.id}:${h}` ? "selected" : ""}>${esc(m.n)}${h ? " HQ" : ""} (${m.b.map(([k, , x, , y]) => `+${h ? y : x} ${N[k]} max`).join(", ")})</option>`)).join("")}`;
  return `<b>Mes stats de ${CR_JOBS[c.r.job].toLowerCase()}</b>
    ${s.ex ? `<p class="small cr-ex">⚠️ Valeurs d'exemple : mets celles de ta fiche de personnage en jeu, sans repas ni potion.</p>` : ""}
    <div class="cr-stats">${inp("lv", "Niveau", 100)}${inp("cr", "Habileté", 9999)}${inp("co", "Contrôle", 9999)}${inp("cp", "PS", 999)}</div>
    <div class="cr-sel"><label class="small">Repas<select id="crFood">${opts(D.meals, c.food)}</select></label><label class="small">Potion<select id="crPot">${opts(D.pots, c.pot)}</select></label></div>
    <div class="cr-chk"><label class="small"><input type="checkbox" data-cr-flag="spec" ${s.spec ? "checked" : ""}> Spécialiste</label>
      <label class="small"><input type="checkbox" data-cr-flag="relic" ${s.relic ? "checked" : ""}> Outil relique (état Bon : qualité ×1,75)</label></div>
    <p class="muted small" id="crTot"></p>`;
}
const crBar = (l, v, max, cls) => `<div class="cr-bar"><span>${l}</span><span class="cr-track"><span class="${cls}" style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0))}%"></span></span><b>${num(v)} / ${num(max)}</b></div>`;
function crResHtml({ c, run, q0, st }) {
  const s = run.s, bad = run.steps.filter((x) => x.why).length, r = c.r;
  const head = !c.seq.length ? `<b>Ajoute des actions pour commencer</b>` : run.ok ? `<b class="cr-good">✓ Synthèse réussie</b>`
    : s.done === false ? `<b class="cr-bad">✗ Échec : plus de solidité</b>` : s.done ? `<b class="cr-bad">✗ Qualité obligatoire pas atteinte</b>` : `<b>Synthèse pas terminée</b>`;
  const q = Math.min(s.qual, r.qual);
  return `<div class="cr-head">${head}<b class="cr-hq">${r.col ? `Valeur de collection ${num(Math.floor(q / 10))}` : r.canHq ? `${run.hq} % de chance HQ` : r.qual ? `Qualité ${Math.floor(q / r.qual * 100)} %` : ""}</b></div>
    ${crBar("Progression", s.prog, r.prog, "p")}${crBar("Qualité", s.qual, r.qual, "q")}${crBar("Solidité", Math.max(0, s.dur), r.dur, "d")}${crBar("PS", s.cp, st.cp, "c")}
    <div class="muted small">${c.seq.length} action${c.seq.length > 1 ? "s" : ""}${bad ? ` · <span class="cr-bad">${bad} impossible${bad > 1 ? "s" : ""}, sautée${bad > 1 ? "s" : ""}</span>` : ""}${q0 ? ` · qualité de départ ${num(q0)}` : ""}</div>`;
}
const crSign = (v, l) => v ? `${v > 0 ? "+" : "−"}${num(Math.abs(v))} ${l}` : "";
function crRotHtml({ c, run }) {
  const sel = c.seq[crUi.sel] ? crUi.sel : (crUi.sel = -1), x = run.steps[sel], cn = (k) => CR_COND.find((q) => q[0] === k);
  const last = x || run.steps[run.steps.length - 1];
  const buffs = last ? [last.iq ? `Calme intérieur ×${last.iq}` : "", ...Object.entries(last.b).map(([k, n]) => `${CR_BUFF[k] || crName(k)}${Number.isFinite(n) ? ` (${n})` : ""}`)].filter(Boolean) : [];
  return `<div class="cr-head"><b>Rotation</b><span class="cr-btns"><button class="ghost small" id="crUndo" ${c.seq.length ? "" : "disabled"}>↩ Enlever la dernière</button><button class="ghost small" id="crClear" ${c.seq.length ? "" : "disabled"}>Tout effacer</button></span></div>
    <div class="cr-steps">${c.seq.map((q, i) => { const p = run.steps[i], t = `${i + 1}. ${crName(q.id)}${p.why ? ` : ${p.why}` : ""}`; return `<button class="cr-step ${i === sel ? "on" : ""} ${p.why ? "ko" : ""} ${p.fail ? "miss" : ""} c-${p.cond}" data-cr-step="${i}" title="${esc(t)}" aria-label="${esc(t)}" aria-pressed="${i === sel}"><img src="${ICON6(crD().acts[q.id].i)}" alt=""><span>${i + 1}</span></button>`; }).join("") || `<span class="muted small">Vide pour l'instant.</span>`}</div>
    ${x ? `<div class="cr-detail"><b>${sel + 1}. ${esc(crName(x.id))}</b>
        <div class="small ${x.why ? "cr-bad" : "muted"}">${x.why ? esc(x.why) : [x.fail && "ratée", crSign(x.dp, "progression"), crSign(x.dq, "qualité"), crSign(x.dd, "solidité"), crSign(x.dcp, "PS")].filter(Boolean).join(" · ") || "Aucun changement direct"}</div>
        <div class="cr-btns">${lostSel("crCond", "État pendant cette action", crConds(c.r).map((k) => [k, `État : ${cn(k)[1]}${cn(k)[2] ? ` (${cn(k)[2]})` : ""}`]), x.cond)}
          ${CR_ACT[x.id].rate ? `<label class="small"><input type="checkbox" id="crFail" ${c.seq[sel].fail ? "checked" : ""}> ratée (${CR_ACT[x.id].rate} % de réussite)</label>` : ""}
          <button class="ghost small" data-cr-move="-1" aria-label="Avancer l'action" ${sel ? "" : "disabled"}>◀</button><button class="ghost small" data-cr-move="1" aria-label="Reculer l'action" ${sel < c.seq.length - 1 ? "" : "disabled"}>▶</button>
          <button class="ghost small" id="crDel">Enlever</button><button class="ghost small" id="crUnsel">Fermer</button></div>
        <div class="muted small">Une nouvelle action se placera juste après celle-ci.</div></div>` : c.seq.length ? `<p class="muted small">Clique sur une action pour voir son effet, la déplacer, l'enlever ou changer l'état.</p>` : ""}
    ${buffs.length ? `<div class="small">Bonus actifs ${x ? "après cette action" : "à la fin"} : ${esc(buffs.join(", "))}</div>` : ""}`;
}
// État juste avant l'endroit où la prochaine action sera placée
const crAt = ({ c, st, q0 }) => { const s = crRun(c.r, st, q0, crUi.sel >= 0 ? c.seq.slice(0, crUi.sel + 1) : c.seq).s; s.cond = "normal"; return s; };
function crPalHtml(n) {
  const s = crAt(n);
  return `<b>Actions</b><div class="small cr-bad" id="crMsg" role="status">${esc(crUi.msg)}</div>${CR_GROUPS.map(([g, ids]) => `<div class="cr-grp"><span class="muted small">${g}</span><div class="cr-pal">${ids.filter((id) => CR_ACT[id].lv <= n.st.lv && (!CR_ACT[id].spec || n.st.spec)).map((id) => {
    // Une action qui demande l'état Bon se place quand même : l'état se choisit ensuite
    const why = crWhy({ ...s, cond: CR_ACT[id].good ? "good" : "normal" }, id), cp = crCp(s, id);
    return `<button class="cr-act ${why ? "off" : ""}" data-cr-add="${id}" title="${esc(`${crName(id)}${cp ? ` (${cp} PS)` : ""}\n${crD().acts[id].d}`)}" aria-disabled="${!!why}"><img src="${ICON6(crD().acts[id].i)}" alt="" loading="lazy"><span>${esc(crName(id))}</span><small>${cp ? `${cp} PS` : "0 PS"}</small></button>`; }).join("")}</div></div>`).join("")}`;
}
/* ----- Macro ----- */
function crMacros(seq) {
  const L = seq.map((x) => `/ac "${crName(x.id)}" <wait.${CR_ACT[x.id].t === "b" || x.id === "manipulation" ? 2 : 3}>`);
  if (L.length <= 15) return L.length ? [L.join("\n")] : [];
  const o = []; for (let i = 0; i < L.length; i += 14) o.push(L.slice(i, i + 14)); // la 15e ligne prévient que la macro est finie
  return o.map((l, i) => [...l, `/echo Macro ${i + 1}/${o.length} finie <se.${i + 1}>`].join("\n"));
}
function crParse(text) {
  const by = {}; for (const [id, a] of Object.entries(crD().acts)) a.n.forEach((n) => { by[crNorm(n)] = id; });
  const seq = [], bad = [];
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim(); if (!l || /^\/(echo|e|mlock|macrolock|verrmacro|p|party)\b/i.test(l)) continue;
    const n = crNorm(l.replace(/^\/\S+\s+/, "").replace(/<[^>]*>/g, "").replace(/["«»“”]/g, ""));
    by[n] ? seq.push({ id: by[n] }) : bad.push(l);
  }
  return { seq, bad };
}
function crMoreHtml({ c, run }) {
  const m = crMacros(c.seq.filter((_, i) => !run.steps[i].why)), ch = crUi.chance, mi = crUi.min;
  return `<div class="cr-btns"><button class="ghost small" id="crChance" ${c.seq.length ? "" : "disabled"}>🎲 Tester avec le hasard</button><button class="ghost small" id="crMin" ${run.ok ? "" : "disabled"}>📉 Stats minimum</button>
      <button class="ghost small" id="crSave" ${c.seq.length ? "" : "disabled"}>💾 Enregistrer la rotation</button><button class="ghost small" id="crImp">📋 Coller une macro</button></div>
    ${ch ? `<p class="small">Sur 500 synthèses avec états et ratés au hasard : <b>${ch.ok.toFixed(ch.ok % 1 ? 1 : 0).replace(".", ",")} %</b> réussies${c.r.canHq && !c.r.col ? `, HQ dans <b>${Math.round(ch.hq)} %</b> des cas en moyenne` : ""}. <span class="muted">La rotation est jouée telle quelle, comme une macro. Une action qui demande l'état Bon est sautée s'il n'est pas là.</span></p>` : ""}
    ${mi ? `<p class="small">Pour garder ce résultat, tu peux descendre jusqu'à <b>${num(mi.cr)}</b> d'habileté, ou <b>${num(mi.co)}</b> de contrôle, ou <b>${num(mi.cp)}</b> PS. <span class="muted">Une seule à la fois, repas et potion compris.</span></p>` : ""}
    ${crUi.imp ? `<div class="cr-imp"><textarea id="crText" rows="6" aria-label="Macro à importer" placeholder='/ac "Véritable valeur" &lt;wait.3&gt;'></textarea><div class="cr-btns"><button class="primary" id="crImpGo">Remplacer ma rotation</button><button class="ghost small" id="crImpNo">Annuler</button></div>
      <p class="muted small">Une macro du jeu, de Teamcraft ou de Raphael, en français, anglais, allemand ou japonais. Pas de rotation ? <a href="https://www.raphael-xiv.com/" target="_blank" rel="noopener">Raphael ↗</a> en calcule une pour toi : copie sa macro et colle-la ici.</p></div>` : ""}
    <div class="small" id="crImpMsg" role="status">${esc(crUi.impMsg)}</div>
    ${c.saved.length ? `<div class="cr-grp"><b class="small">Mes rotations</b>${c.saved.map((x, i) => `<div class="cr-saved"><button class="linkish" data-cr-load="${i}">${esc(x.n)}</button><span class="muted small">${x.seq.length} actions</span><button class="ghost small" data-cr-drop="${i}" aria-label="Supprimer ${esc(x.n)}">🗑️</button></div>`).join("")}</div>` : ""}
    ${m.length ? `<div class="cr-grp"><b class="small">Macro${m.length > 1 ? "s" : ""} pour le jeu</b>${m.map((t, i) => `<details class="small"><summary>Macro ${i + 1} (${t.split("\n").length} lignes) <button class="ghost small" data-cr-copy="${i}">Copier</button></summary><pre class="cr-macro">${esc(t)}</pre></details>`).join("")}</div>` : ""}`;
}
// Redessine les parties qui changent, sans toucher aux champs en cours de saisie
function crDraw(...only) {
  if (state.tab !== "activities" || state.activity !== "sim") return;
  const put = (id, h) => { const e = document.getElementById(id); if (e && (!only.length || only.includes(id))) e.innerHTML = h(); };
  put("crFind", crFindHtml);
  if (!crGet().r || !document.getElementById("crRes")) return;
  const n = crNow(), b = crStatsOf(n.c.r.job, n.c.r);
  put("crRes", () => crResHtml(n)); put("crRot", () => crRotHtml(n)); put("crPal", () => crPalHtml(n)); put("crMore", () => crMoreHtml(n));
  const $t = document.getElementById("crTot"); if ($t) $t.textContent = n.st.cr !== b.cr || n.st.co !== b.co || n.st.cp !== b.cp ? `Avec repas et potion : ${num(n.st.cr)} d'habileté, ${num(n.st.co)} de contrôle, ${n.st.cp} PS.` : "";
}
const crEdit = (seq, sel = crUi.sel) => { crUi.sel = sel; crUi.msg = crUi.impMsg = ""; crStale(); crSet({ seq }); crDraw("crRes", "crRot", "crPal", "crMore"); };
function bindCraft($tab) {
  if (!toolData.craft?.d) return;
  crDraw("crRes", "crRot", "crPal", "crMore");
  const $p = $tab.querySelector(".cr-page"); if (!$p) return;
  $p.addEventListener("submit", (e) => { e.preventDefault(); crUi.q = document.getElementById("crQ").value; crUi.job = document.getElementById("crJob").value; crSearch(); });
  $p.addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    const c = crGet(), d = b.dataset, i = crUi.sel;
    if (d.crPick) { const r = [...(crUi.list || []), ...c.recent].find((x) => x.id === +d.crPick); if (r) crPick(r); }
    else if (d.crStep) { crUi.sel = i === +d.crStep ? -1 : +d.crStep; crUi.msg = ""; crDraw("crRot", "crPal"); }
    else if (d.crAdd) {
      const a = CR_ACT[d.crAdd], why = crWhy({ ...crAt(crNow()), cond: a.good ? "good" : "normal" }, d.crAdd);
      if (why) { crUi.msg = `${crName(d.crAdd)} : ${why}.`; return crDraw("crPal"); }
      const at = i >= 0 ? i + 1 : c.seq.length, x = { id: d.crAdd };
      if (a.good && !crAt(crNow()).b.heartSoul) x.cond = "good";
      c.seq.splice(at, 0, x); crEdit(c.seq, i >= 0 ? at : -1);
    }
    else if (d.crMove) { const j = i + +d.crMove; [c.seq[i], c.seq[j]] = [c.seq[j], c.seq[i]]; crEdit(c.seq, j); }
    else if (d.crLoad) { const x = c.saved[+d.crLoad]; crSet({ r: x.r, hq: x.hq || {}, seq: x.seq }); crUi.sel = -1; crStale(); renderTab(); }
    else if (d.crDrop) { if (confirm(`Supprimer la rotation « ${c.saved[+d.crDrop].n} » ?`)) { c.saved.splice(+d.crDrop, 1); crSet({ saved: c.saved }); crDraw("crMore"); } }
    else if (d.crCopy) { e.preventDefault(); const n = crNow(), t = crMacros(c.seq.filter((_, k) => !n.run.steps[k].why))[+d.crCopy]; await navigator.clipboard.writeText(t).then(() => { b.textContent = "Copié ✓"; }, () => { b.closest("details").open = true; b.textContent = "Copie à la main"; }); }
    else if (b.id === "crUndo") crEdit(c.seq.slice(0, -1), -1);
    else if (b.id === "crClear") { if (confirm("Effacer toute la rotation ?")) crEdit([], -1); }
    else if (b.id === "crDel") { c.seq.splice(i, 1); crEdit(c.seq, -1); }
    else if (b.id === "crUnsel") { crUi.sel = -1; crDraw("crRot", "crPal"); }
    else if (b.id === "crAllHq") { const all = crAllHq(c); crSet({ hq: Object.fromEntries(c.r.ing.filter((x) => x.hq).map((x) => [x.id, all ? 0 : x.c])) }); crStale(); renderTab(); }
    else if (b.id === "crChance") { const n = crNow(); crUi.chance = crChance(c.r, n.st, n.q0, c.seq); crDraw("crMore"); }
    else if (b.id === "crMin") { const n = crNow(); crUi.min = crMinStats(c.r, n.st, n.q0, c.seq); crDraw("crMore"); }
    else if (b.id === "crSave") { const n = prompt("Nom de la rotation :", c.r.n)?.trim(); if (n) { crSet({ saved: [{ n: n.slice(0, 60), r: c.r, hq: c.hq, seq: c.seq }, ...c.saved.filter((x) => x.n !== n)] }); crDraw("crMore"); } }
    else if (b.id === "crImp") { crUi.imp = true; crUi.impMsg = ""; crDraw("crMore"); document.getElementById("crText")?.focus(); }
    else if (b.id === "crImpNo") { crUi.imp = false; crDraw("crMore"); }
    else if (b.id === "crImpGo") {
      const { seq, bad } = crParse(document.getElementById("crText").value);
      if (!seq.length) { document.getElementById("crImpMsg").textContent = "Aucune action de craft reconnue dans ce texte."; return; }
      crUi.imp = false; crEdit(seq, -1);
      crUi.impMsg = `${seq.length} actions reprises.${bad.length ? ` Pas reconnu : ${bad.slice(0, 3).join(" / ")}${bad.length > 3 ? "…" : ""}` : ""}`; crDraw("crMore");
    }
  });
  $p.addEventListener("change", async (e) => {
    const t = e.target, d = t.dataset, c = crGet();
    if (t.id === "crJob") { crUi.job = t.value; return; }
    if (t.id === "crCond") { c.seq[crUi.sel].cond = t.value; return crEdit(c.seq); }
    if (t.id === "crFail") { c.seq[crUi.sel].fail = t.checked; return crEdit(c.seq); }
    if (d.crHq) { const x = c.r.ing.find((q) => q.id === +d.crHq); t.value = c.hq[d.crHq] = Math.max(0, Math.min(x.c, Math.floor(+t.value) || 0)); crSet({ hq: c.hq }); const $a = document.getElementById("crAllHq"); if ($a) $a.textContent = crAllHq(c) ? "Aucun HQ" : "Tout en HQ"; }
    else if (d.crSt || d.crFlag) {
      const { ex, ...s } = crStatsOf(c.r.job, c.r);
      if (d.crFlag) { s[d.crFlag] = t.checked; if (ex) s.ex = true; } else { t.value = s[d.crSt] = Math.max(1, Math.min(+t.max, Math.floor(+t.value) || 1)); $p.querySelector(".cr-ex")?.remove(); }
      c.st[c.r.job] = s; crSet({ st: c.st });
      if (d.crSt === "lv" && c.r.adj) { crSet({ r: await crAdjust(c.r, s.lv) }); crStale(); return renderTab(); }
    }
    else if (t.id === "crFood") crSet({ food: t.value }); else if (t.id === "crPot") crSet({ pot: t.value }); else return;
    crStale(); crDraw("crRes", "crRot", "crPal", "crMore");
  });
}
