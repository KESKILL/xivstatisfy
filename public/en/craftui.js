/* ---------- Simulateur de craft : la page (moteur dans craftsim.js, données dans public/data/craft.json) ----------
   Les recettes sont lues en direct dans les données du jeu (xivapi) : celles d'un nouveau patch arrivent toutes seules. */
const CR_JOBS = ["Carpenter", "Blacksmith", "Armorer", "Goldsmith", "Leatherworker", "Weaver", "Alchemist", "Culinarian"];
const CR_GROUPS = [["Progress", ["muscleMemory", "basicSynth", "carefulSynth", "prudentSynth", "groundwork", "intensiveSynth", "rapidSynth", "delicateSynth"]],
  ["Quality", ["reflect", "basicTouch", "standardTouch", "advancedTouch", "refinedTouch", "prudentTouch", "prepTouch", "preciseTouch", "hastyTouch", "daringTouch", "byregot", "trainedFinesse", "trainedEye"]],
  ["Buffs and repair", ["veneration", "innovation", "greatStrides", "wasteNot", "wasteNot2", "manipulation", "mastersMend", "immaculateMend", "trainedPerfection", "finalAppraisal"]],
  ["Other", ["observe", "tricks", "heartSoul", "quickInno", "carefulObs"]]];
const CR_BUFF = { muscleMemory: "Muscle Memory", expedience: "Daring Touch possible" };
const CR_FIELDS = "ItemResult.Name@en,ItemResult.Icon.id,ItemResult.IsCollectable,ItemResult.AlwaysCollectable,CraftType@as(raw),RecipeLevelTable,DifficultyFactor,QualityFactor,DurabilityFactor,MaterialQualityFactor,RequiredCraftsmanship,RequiredControl,RequiredQuality,CanHq,IsExpert,MaxAdjustableJobLevel@as(raw),AmountResult,Ingredient[].Name@en,Ingredient[].CanBeHq,Ingredient[].LevelItem@as(raw),AmountIngredient";
const crUi = { q: "", job: "all", busy: false, err: "", list: null, sel: -1, msg: "", chance: null, min: null, imp: false, impMsg: "" };
const crNorm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const crGet = () => ({ st: {}, seq: [], hq: {}, saved: [], recent: [], ...perso("craft") });
const crSet = (patch) => persoSave("craft", { ...crGet(), ...patch });
const crD = () => toolData.craft.d;
const crName = (id) => crD().acts[id].n[0];

/* ----- Recette ----- */
function crRecipe(row) {
  const f = row.fields, it = f.ItemResult, L = f.RecipeLevelTable, ing = (f.Ingredient || []).map((x, i) => ({ id: x.row_id ?? x.value, n: x.fields?.["Name@en"], hq: !!x.fields?.CanBeHq, l: x.fields?.["LevelItem@as(raw)"] || 0, c: f.AmountIngredient[i] })).filter((x) => x.c > 0 && x.id > 0 && x.n);
  const r = { id: row.row_id, item: it.row_id ?? it.value, n: it.fields["Name@en"], i: String(it.fields.Icon.id).padStart(6, "0"), job: f["CraftType@as(raw)"], col: !!(it.fields.IsCollectable || it.fields.AlwaysCollectable),
    fac: [f.DifficultyFactor, f.QualityFactor, f.DurabilityFactor], mq: f.MaterialQualityFactor, crReq: f.RequiredCraftsmanship, coReq: f.RequiredControl, reqQ: f.RequiredQuality, canHq: !!f.CanHq, expert: !!f.IsExpert, adj: f["MaxAdjustableJobLevel@as(raw)"] || 0, y: f.AmountResult, ing };
  return crLevel(r, L.row_id ?? L.value, L.fields);
}
const crLevel = (r, rlvl, l) => ({ ...r, rlvl, lvl: l.ClassJobLevel, stars: l.Stars, flags: l.ConditionsFlag, pd: l.ProgressDivider, qd: l.QualityDivider, pm: l.ProgressModifier, qm: l.QualityModifier, sug: l.SuggestedCraftsmanship,
  prog: Math.floor(l.Difficulty * r.fac[0] / 100), qual: Math.floor(l.Quality * r.fac[1] / 100), dur: Math.floor(l.Durability * r.fac[2] / 100) });
async function crSearch() {
  const q = crUi.q.replace(/["\\]/g, "").trim(); if (q.length < 2) return;
  Object.assign(crUi, { busy: true, err: "", list: null }); crDraw("crFind");
  try {
    const query = `+ItemResult.Name@en~"${q}"${crUi.job === "all" ? "" : ` +CraftType=${+crUi.job}`}`;
    const d = await getJson(`${XIV}/search?${new URLSearchParams({ sheets: "Recipe", query, fields: CR_FIELDS, limit: 40 })}`);
    crUi.list = d.results.filter((x) => x.fields.ItemResult?.fields?.["Name@en"] && x.fields.RecipeLevelTable?.fields).map(crRecipe).sort((a, b) => a.n.length - b.n.length || a.n.localeCompare(b.n) || a.job - b.job);
  } catch { crUi.err = "The game data is not responding. Try again in a moment."; }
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
      <div class="panel cr-res" id="crRes"></div><div class="panel" id="crRot"></div><div class="panel" id="crPal"></div><div class="panel" id="crMore"></div>` : `<p class="muted">Search for an item to craft to begin.</p>`}
    <p class="muted small">Recipes and actions: game data. Calculations cross-checked with the <a href="${TEAMCRAFT}/simulator" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> simulator (MIT licence).</p></div>`;
}
const crStars = (r) => `lv. ${r.lvl}${r.stars ? " " + "★".repeat(r.stars) : ""}${r.expert ? " · expert" : ""}`;
function crFindHtml() {
  const c = crGet(), row = (r) => `<button class="cr-hit" data-cr-pick="${r.id}"><img src="${ICON6(r.i)}" alt="" loading="lazy"><span><b>${esc(r.n)}</b><span class="muted small">${CR_JOBS[r.job]} · ${crStars(r)}</span></span></button>`;
  const rec = c.recent.filter((r) => r.id !== c.r?.id);
  return `<form id="crForm" class="toolbar"><input id="crQ" placeholder="Item to craft…" aria-label="Item to craft" value="${esc(crUi.q)}">
      ${lostSel("crJob", "Class", [["all", "All classes"], ...CR_JOBS.map((n, i) => [i, n])], crUi.job)}<button class="primary">🔎 Search</button></form>
    ${crUi.busy ? `<p class="loading">Searching…</p>` : crUi.err ? `<p class="error">${esc(crUi.err)}</p>` : crUi.list ? (crUi.list.length ? `<div class="cr-hits">${crUi.list.map(row).join("")}</div>` : `<p class="muted">No recipe found. Type the item's English name.</p>`)
      : rec.length ? `<details class="small"><summary>Latest recipes</summary><div class="cr-hits">${rec.map(row).join("")}</div></details>` : ""}`;
}
function crRecipeHtml(c) {
  const r = c.r, hq = r.ing.filter((x) => x.hq);
  return `<div class="gather-item"><img src="${ICON6(r.i)}" alt=""><b>${esc(r.n)}</b></div>
    <p class="muted small">${CR_JOBS[r.job]} · ${crStars(r)}${r.y > 1 ? ` · gives ${r.y}` : ""}<br>Progress ${num(r.prog)} · Quality ${num(r.qual)} · Durability ${r.dur} ${r.crReq || r.coReq ? `<br>Requires ${[r.crReq && `${num(r.crReq)} craftsmanship`, r.coReq && `${num(r.coReq)} control`].filter(Boolean).join(" and ")}` : ""}${r.reqQ ? `<br>Required quality: ${num(r.reqQ)}` : ""}${r.adj ? "<br>Adjusts to your level" : ""}</p>
    ${hq.length && r.mq && r.qual ? `<b class="small">HQ ingredients used</b><div class="cr-ing">${hq.map((x) => `<label class="small"><span>${esc(x.n)}</span><input type="number" min="0" max="${x.c}" value="${Math.min(c.hq[x.id] || 0, x.c)}" data-cr-hq="${x.id}"><span class="muted">/ ${x.c}</span></label>`).join("")}</div>
      <button class="ghost small" id="crAllHq">${crAllHq(c) ? "No HQ" : "All HQ"}</button>` : ""}`;
}
const crAllHq = (c) => c.r.ing.filter((x) => x.hq).every((x) => (c.hq[x.id] || 0) >= x.c);
function crStatsHtml(c) {
  const s = crStatsOf(c.r.job, c.r), D = crD(), N = { cr: "craftsmanship", co: "control", cp: "PS" };
  const inp = (k, l, max) => `<label class="small"><span>${l}</span><input type="number" min="1" max="${max}" value="${s[k]}" data-cr-st="${k}"></label>`;
  const opts = (list, v) => `<option value="">Nothing</option>${list.flatMap((m) => (m.hq ? [1, 0] : [0]).map((h) => `<option value="${m.id}:${h}" ${v === `${m.id}:${h}` ? "selected" : ""}>${esc(m.n)}${h ? " HQ" : ""} (${m.b.map(([k, , x, , y]) => `+${h ? y : x} ${N[k]} max`).join(", ")})</option>`)).join("")}`;
  return `<b>My ${CR_JOBS[c.r.job].toLowerCase()} stats</b> ${s.ex ? `<p class="small cr-ex">⚠️ Example values: enter the ones from your character window in game, without food or medicine.</p>` : ""}
    <div class="cr-stats">${inp("lv", "Level", 100)}${inp("cr", "Craftsmanship", 9999)}${inp("co", "Control", 9999)}${inp("cp", "PS", 999)}</div>
    <div class="cr-sel"><label class="small">Food<select id="crFood">${opts(D.meals, c.food)}</select></label><label class="small">Potion<select id="crPot">${opts(D.pots, c.pot)}</select></label></div>
    <div class="cr-chk"><label class="small"><input type="checkbox" data-cr-flag="spec" ${s.spec ? "checked" : ""}> Specialist</label>
      <label class="small"><input type="checkbox" data-cr-flag="relic" ${s.relic ? "checked" : ""}> Relic tool (Good condition: quality ×1.75)</label></div>
    <p class="muted small" id="crTot"></p>`;
}
const crBar = (l, v, max, cls) => `<div class="cr-bar"><span>${l}</span><span class="cr-track"><span class="${cls}" style="width:${Math.max(0, Math.min(100, max ? v / max * 100 : 0))}%"></span></span><b>${num(v)} / ${num(max)}</b></div>`;
function crResHtml({ c, run, q0, st }) {
  const s = run.s, bad = run.steps.filter((x) => x.why).length, r = c.r;
  const head = !c.seq.length ? `<b>Add actions to begin</b>` : run.ok ? `<b class="cr-good">✓ Synthesis successful</b>`
    : s.done === false ? `<b class="cr-bad">✗ Failed: no durability left</b>` : s.done ? `<b class="cr-bad">✗ Required quality not reached</b>` : `<b>Synthesis not finished</b>`;
  const q = Math.min(s.qual, r.qual);
  return `<div class="cr-head">${head}<b class="cr-hq">${r.col ? `Collectability ${num(Math.floor(q / 10))}` : r.canHq ? `${run.hq}% HQ chance` : r.qual ? `Quality ${Math.floor(q / r.qual * 100)}%` : ""}</b></div>
    ${crBar("Progress", s.prog, r.prog, "p")}${crBar("Quality", s.qual, r.qual, "q")}${crBar("Durability", Math.max(0, s.dur), r.dur, "d")}${crBar("PS", s.cp, st.cp, "c")}
    <div class="muted small">${c.seq.length} action${c.seq.length > 1 ? "s" : ""}${bad ? ` · <span class="cr-bad">${bad} impossible${bad > 1 ? "s" : ""}, skipped${bad > 1 ? "s" : ""}</span>` : ""}${q0 ? ` · starting quality ${num(q0)}` : ""}</div>`;
}
const crSign = (v, l) => v ? `${v > 0 ? "+" : "−"}${num(Math.abs(v))} ${l}` : "";
function crRotHtml({ c, run }) {
  const sel = c.seq[crUi.sel] ? crUi.sel : (crUi.sel = -1), x = run.steps[sel], cn = (k) => CR_COND.find((q) => q[0] === k);
  const last = x || run.steps[run.steps.length - 1];
  const buffs = last ? [last.iq ? `Inner Quiet ×${last.iq}` : "", ...Object.entries(last.b).map(([k, n]) => `${CR_BUFF[k] || crName(k)}${Number.isFinite(n) ? ` (${n})` : ""}`)].filter(Boolean) : [];
  return `<div class="cr-head"><b>Rotation</b><span class="cr-btns"><button class="ghost small" id="crUndo" ${c.seq.length ? "" : "disabled"}>↩ Remove the last one</button><button class="ghost small" id="crClear" ${c.seq.length ? "" : "disabled"}>Clear everything</button></span></div>
    <div class="cr-steps">${c.seq.map((q, i) => { const p = run.steps[i], t = `${i + 1}. ${crName(q.id)}${p.why ? `: ${p.why}` : ""}`; return `<button class="cr-step ${i === sel ? "on" : ""} ${p.why ? "ko" : ""} ${p.fail ? "miss" : ""} c-${p.cond}" data-cr-step="${i}" title="${esc(t)}" aria-label="${esc(t)}" aria-pressed="${i === sel}"><img src="${ICON6(crD().acts[q.id].i)}" alt=""><span>${i + 1}</span></button>`; }).join("") || `<span class="muted small">Empty for now.</span>`}</div>
    ${x ? `<div class="cr-detail"><b>${sel + 1}. ${esc(crName(x.id))}</b>
        <div class="small ${x.why ? "cr-bad" : "muted"}">${x.why ? esc(x.why) : [x.fail && "failed", crSign(x.dp, "progression"), crSign(x.dq, "quality"), crSign(x.dd, "durability"), crSign(x.dcp, "PS")].filter(Boolean).join(" · ") || "No direct change"}</div>
        <div class="cr-btns">${lostSel("crCond", "Condition during this action", crConds(c.r).map((k) => [k, `Condition: ${cn(k)[1]}${cn(k)[2] ? ` (${cn(k)[2]})` : ""}`]), x.cond)}
          ${CR_ACT[x.id].rate ? `<label class="small"><input type="checkbox" id="crFail" ${c.seq[sel].fail ? "checked" : ""}> failed (${CR_ACT[x.id].rate}% success rate)</label>` : ""}
          <button class="ghost small" data-cr-move="-1" aria-label="Move the action earlier" ${sel ? "" : "disabled"}>◀</button><button class="ghost small" data-cr-move="1" aria-label="Move the action later" ${sel < c.seq.length - 1 ? "" : "disabled"}>▶</button>
          <button class="ghost small" id="crDel">Remove</button><button class="ghost small" id="crUnsel">Close</button></div>
        <div class="muted small">A new action will be placed right after this one.</div></div>` : c.seq.length ? `<p class="muted small">Click an action to see its effect, move it, remove it or change the condition.</p>` : ""}
    ${buffs.length ? `<div class="small">Active bonuses ${x ? "after this action" : "at the end"}: ${esc(buffs.join(", "))}</div>` : ""}`;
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
  return o.map((l, i) => [...l, `/echo Macro ${i + 1}/${o.length} done <se.${i + 1}>`].join("\n"));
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
  return `<div class="cr-btns"><button class="ghost small" id="crChance" ${c.seq.length ? "" : "disabled"}>🎲 Test with randomness</button><button class="ghost small" id="crMin" ${run.ok ? "" : "disabled"}>📉 Minimum stats</button>
      <button class="ghost small" id="crSave" ${c.seq.length ? "" : "disabled"}>💾 Save the rotation</button><button class="ghost small" id="crImp">📋 Paste a macro</button></div>
    ${ch ? `<p class="small">Over 500 syntheses with random conditions and failures: <b>${ch.ok.toFixed(ch.ok % 1 ? 1 : 0)}%</b> successful${c.r.canHq && !c.r.col ? `, HQ in <b>${Math.round(ch.hq)}%</b> of cases on average` : ""}. <span class="muted">The rotation is played as is, like a macro. An action that needs the Good condition is skipped if it isn't there.</span></p>` : ""}
    ${mi ? `<p class="small">To keep this result, you can go down to <b>${num(mi.cr)}</b> craftsmanship, or <b>${num(mi.co)}</b> control, or <b>${num(mi.cp)}</b> CP. <span class="muted">Only one at a time, food and medicine included.</span></p>` : ""}
    ${crUi.imp ? `<div class="cr-imp"><textarea id="crText" rows="6" aria-label="Macro to import" placeholder='/ac "Véritable valeur" &lt;wait.3&gt;'></textarea><div class="cr-btns"><button class="primary" id="crImpGo">Replace my rotation</button><button class="ghost small" id="crImpNo">Cancel</button></div>
      <p class="muted small">A macro from the game, Teamcraft or Raphael, in French, English, German or Japanese. No rotation? <a href="https://www.raphael-xiv.com/" target="_blank" rel="noopener">Raphael ↗</a> works one out for you: copy its macro and paste it here.</p></div>` : ""}
    <div class="small" id="crImpMsg" role="status">${esc(crUi.impMsg)}</div>
    ${c.saved.length ? `<div class="cr-grp"><b class="small">My rotations</b>${c.saved.map((x, i) => `<div class="cr-saved"><button class="linkish" data-cr-load="${i}">${esc(x.n)}</button><span class="muted small">${x.seq.length} actions</span><button class="ghost small" data-cr-drop="${i}" aria-label="Delete ${esc(x.n)}">🗑️</button></div>`).join("")}</div>` : ""}
    ${m.length ? `<div class="cr-grp"><b class="small">Macro${m.length > 1 ? "s" : ""} for the game</b>${m.map((t, i) => `<details class="small"><summary>Macro ${i + 1} (${t.split("\n").length} lines) <button class="ghost small" data-cr-copy="${i}">Copy</button></summary><pre class="cr-macro">${esc(t)}</pre></details>`).join("")}</div>` : ""}`;
}
// Redessine les parties qui changent, sans toucher aux champs en cours de saisie
function crDraw(...only) {
  if (state.tab !== "activities" || state.activity !== "sim") return;
  const put = (id, h) => { const e = document.getElementById(id); if (e && (!only.length || only.includes(id))) e.innerHTML = h(); };
  put("crFind", crFindHtml);
  if (!crGet().r || !document.getElementById("crRes")) return;
  const n = crNow(), b = crStatsOf(n.c.r.job, n.c.r);
  put("crRes", () => crResHtml(n)); put("crRot", () => crRotHtml(n)); put("crPal", () => crPalHtml(n)); put("crMore", () => crMoreHtml(n));
  const $t = document.getElementById("crTot"); if ($t) $t.textContent = n.st.cr !== b.cr || n.st.co !== b.co || n.st.cp !== b.cp ? `With food and medicine: ${num(n.st.cr)} craftsmanship, ${num(n.st.co)} control, ${n.st.cp} CP.` : "";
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
      if (why) { crUi.msg = `${crName(d.crAdd)}: ${why}.`; return crDraw("crPal"); }
      const at = i >= 0 ? i + 1 : c.seq.length, x = { id: d.crAdd };
      if (a.good && !crAt(crNow()).b.heartSoul) x.cond = "good";
      c.seq.splice(at, 0, x); crEdit(c.seq, i >= 0 ? at : -1);
    }
    else if (d.crMove) { const j = i + +d.crMove; [c.seq[i], c.seq[j]] = [c.seq[j], c.seq[i]]; crEdit(c.seq, j); }
    else if (d.crLoad) { const x = c.saved[+d.crLoad]; crSet({ r: x.r, hq: x.hq || {}, seq: x.seq }); crUi.sel = -1; crStale(); renderTab(); }
    else if (d.crDrop) { if (confirm(`Delete the rotation “${c.saved[+d.crDrop].n}”?`)) { c.saved.splice(+d.crDrop, 1); crSet({ saved: c.saved }); crDraw("crMore"); } }
    else if (d.crCopy) { e.preventDefault(); const n = crNow(), t = crMacros(c.seq.filter((_, k) => !n.run.steps[k].why))[+d.crCopy]; await navigator.clipboard.writeText(t).then(() => { b.textContent = "Copied ✓"; }, () => { b.closest("details").open = true; b.textContent = "Copy by hand"; }); }
    else if (b.id === "crUndo") crEdit(c.seq.slice(0, -1), -1);
    else if (b.id === "crClear") { if (confirm("Clear the whole rotation?")) crEdit([], -1); }
    else if (b.id === "crDel") { c.seq.splice(i, 1); crEdit(c.seq, -1); }
    else if (b.id === "crUnsel") { crUi.sel = -1; crDraw("crRot", "crPal"); }
    else if (b.id === "crAllHq") { const all = crAllHq(c); crSet({ hq: Object.fromEntries(c.r.ing.filter((x) => x.hq).map((x) => [x.id, all ? 0 : x.c])) }); crStale(); renderTab(); }
    else if (b.id === "crChance") { const n = crNow(); crUi.chance = crChance(c.r, n.st, n.q0, c.seq); crDraw("crMore"); }
    else if (b.id === "crMin") { const n = crNow(); crUi.min = crMinStats(c.r, n.st, n.q0, c.seq); crDraw("crMore"); }
    else if (b.id === "crSave") { const n = prompt("Rotation name:", c.r.n)?.trim(); if (n) { crSet({ saved: [{ n: n.slice(0, 60), r: c.r, hq: c.hq, seq: c.seq }, ...c.saved.filter((x) => x.n !== n)] }); crDraw("crMore"); } }
    else if (b.id === "crImp") { crUi.imp = true; crUi.impMsg = ""; crDraw("crMore"); document.getElementById("crText")?.focus(); }
    else if (b.id === "crImpNo") { crUi.imp = false; crDraw("crMore"); }
    else if (b.id === "crImpGo") {
      const { seq, bad } = crParse(document.getElementById("crText").value);
      if (!seq.length) { document.getElementById("crImpMsg").textContent = "No crafting action recognized in this text."; return; }
      crUi.imp = false; crEdit(seq, -1);
      crUi.impMsg = `${seq.length} actions reprises.${bad.length ? ` Not recognized: ${bad.slice(0, 3).join(" / ")}${bad.length > 3 ? "…" : ""}` : ""}`; crDraw("crMore");
    }
  });
  $p.addEventListener("change", async (e) => {
    const t = e.target, d = t.dataset, c = crGet();
    if (t.id === "crJob") { crUi.job = t.value; return; }
    if (t.id === "crCond") { c.seq[crUi.sel].cond = t.value; return crEdit(c.seq); }
    if (t.id === "crFail") { c.seq[crUi.sel].fail = t.checked; return crEdit(c.seq); }
    if (d.crHq) { const x = c.r.ing.find((q) => q.id === +d.crHq); t.value = c.hq[d.crHq] = Math.max(0, Math.min(x.c, Math.floor(+t.value) || 0)); crSet({ hq: c.hq }); const $a = document.getElementById("crAllHq"); if ($a) $a.textContent = crAllHq(c) ? "No HQ" : "All HQ"; }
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
