/* ---------- Guides de job, écrits pour l'appli ----------
   Textes à nous (public/data/jobs.json) ; noms, icônes, niveaux et descriptions viennent des données du jeu.
   L'ordre des ouvertures et les priorités ont été vérifiés avec les guides de The Balance, liés depuis chaque page. */
// Nom du job (ou de sa classe de départ) sur le Lodestone français -> [code, adresse sur The Balance]
const BALANCE = {
  Paladin: ["PLD", "tanks/paladin"], "Gladiator": ["PLD", "tanks/paladin"], "Warrior": ["WAR", "tanks/warrior"], "Marauder": ["WAR", "tanks/warrior"],
  "Dark Knight": ["DRK", "tanks/dark-knight"], "Gunbreaker": ["GNB", "tanks/gunbreaker"],
  "White Mage": ["WHM", "healers/white-mage"], "Conjurer": ["WHM", "healers/white-mage"], "Scholar": ["SCH", "healers/scholar"],
  "Astrologian": ["AST", "healers/astrologian"], Sage: ["SGE", "healers/sage"],
  "Monk": ["MNK", "melee/monk"], "Pugilist": ["MNK", "melee/monk"], "Dragoon": ["DRG", "melee/dragoon"], "Lancer": ["DRG", "melee/dragoon"],
  Ninja: ["NIN", "melee/ninja"], "Rogue": ["NIN", "melee/ninja"], "Samurai": ["SAM", "melee/samurai"], "Reaper": ["RPR", "melee/reaper"], "Viper": ["VPR", "melee/viper"],
  "Bard": ["BRD", "ranged/bard"], "Archer": ["BRD", "ranged/bard"], "Machinist": ["MCH", "ranged/machinist"], "Dancer": ["DNC", "ranged/dancer"],
  "Black Mage": ["BLM", "casters/black-mage"], "Thaumaturge": ["BLM", "casters/black-mage"], "Summoner": ["SMN", "casters/summoner"], "Arcanist": ["SMN", "casters/summoner"],
  "Red Mage": ["RDM", "casters/red-mage"], "Pictomancer": ["PCT", "casters/pictomancer"],
};
// [clé, titre, icône, page correspondante sur The Balance]
const JOB_TABS = [["base", "Essentials", "📘", "basic-guide"], ["burst", "Opener and burst", "⚡", "openers"], ["groupe", "AoE and survival", "🛡️", "basic-guide"],
  ["skills", "Actions", "📜", "skills-overview"], ["stats", "Gear", "💎", "best-in-slot"]];
const jobGuideUrl = (name, page) => `https://www.thebalanceffxiv.com/jobs/${BALANCE[name][1]}/${page}/`;

let jobData = null, jobDesc = null;
const jobAct = (id) => { const a = jobData.acts[id]; return a && { fr: a[0], en: a[1], ic: a[2], lvl: a[3], kind: a[4], cd: a[5], ch: a[6], role: a[7] }; };
const jobIcon = (a, cls) => `<img class="${cls}" src="${ICON6(String(a.ic).padStart(6, "0"))}" alt="" loading="lazy">`;
// Dans les textes, [1234] est une action du jeu : on l'affiche avec son icône et son nom français
const jobTxt = (t) => esc(t).replace(/\[(\d+)\]/g, (m, id) => {
  const a = jobAct(id);
  return a ? `<span class="jg-act" title="${esc(a.en)} · level ${a.lvl}">${jobIcon(a, "")}${esc(a.fr)}</span>` : m;
});
const jobList = (title, items, tag = "ul") => items?.length ? `<h4>${title}</h4><${tag} class="jg-list">${items.map((x) => `<li>${jobTxt(x)}</li>`).join("")}</${tag}>` : "";
const jobPairs = (title, items) => items?.length ? `<h4>${title}</h4><dl class="jg-pairs">${items.map(([k, v]) =>
  `<div><dt>${jobTxt(k)}</dt><dd>${jobTxt(v).replace(/ &gt; /g, ' <span class="jg-next">›</span> ')}</dd></div>`).join("")}</dl>` : "";

function jobOpenerHtml(J) {
  return `<h4>Opener, in order</h4>
    <p class="muted small">Big icons: your attacks. Small icons: the actions to slip in right after, before the next attack.</p>
    <ol class="jg-open">${J.ouv.map(([when, ...ids]) => `<li>${when ? `<em>${esc(when)}</em>` : ""}${ids.map((id) => {
      const a = id && jobAct(id);
      return !a ? `<span class="jg-o"><i class="jg-pot">🧪</i><small>Potion</small></span>`
        : `<span class="${a.kind === "o" ? "jg-o" : "jg-g"}" title="${esc(a.en)}">${jobIcon(a, "")}<small>${esc(a.fr)}</small></span>`;
    }).join("")}</li>`).join("")}</ol>
    ${J.ouvn ? `<p class="small">${jobTxt(J.ouvn)}</p>` : ""}
    <p class="muted small">Planned for level 100. A time like “-2 s” is read on the countdown. The potion is optional.</p>`;
}
function jobSkillsHtml(J, level) {
  const row = (id) => {
    const a = jobAct(id), late = level && a.lvl > level;
    return `<details class="jg-skill ${late ? "late" : ""}" data-act="${id}"><summary>${jobIcon(a, "")}<span><b>${esc(a.fr)}</b><small class="muted">${esc(a.en)}</small></span>
      <span class="jg-meta">${a.cd > 2.6 ? `${num(a.cd)} s${a.ch > 1 ? ` · ${a.ch} charges` : ""}` : ""}</span><span class="jg-lvl">lv. ${a.lvl}</span></summary><p></p></details>`;
  };
  const own = J.a.filter((id) => !jobAct(id).role), next = level && own.map(jobAct).find((a) => a.lvl > level);
  const group = (t, ids) => ids.length ? `<h4>${t}</h4><div class="jg-skills">${ids.map(row).join("")}</div>` : "";
  return `${level && level < LEVEL_CAP ? `<p>You are level <b>${level}</b>${next ? `: next action, <b>${esc(next.fr)}</b> at level ${next.lvl}` : ""}. Greyed actions are not unlocked yet.</p>` : ""}
    <p class="muted small">Tap an action to read its in-game description. The recast time is the base one: some traits shorten it. An upgraded version replaces the old one.</p>
    ${group("Attacks and spells", own.filter((id) => jobAct(id).kind !== "o"))}
    ${group("Instant actions (between two attacks)", own.filter((id) => jobAct(id).kind === "o"))}
    ${group("Role actions", J.a.filter((id) => jobAct(id).role))}`;
}
function jobBody(J, tab, level, name) {
  if (tab === "burst") return `${jobOpenerHtml(J)}${jobList("During the burst", J.burst)}`;
  if (tab === "groupe") return `${jobList("Against several enemies", J.zone)}${jobList("Healing the party", J.soin)}${jobList(J.soin.length ? "To keep in mind" : "Surviving and helping the party", J.vie)}`;
  if (tab === "skills") return jobSkillsHtml(J, level);
  if (tab === "stats") return `<h4>Stat priority</h4><p>${jobTxt(J.stat)}</p>
    <ul class="jg-list"><li>Item level almost always comes first: take the highest piece, then compare stats.</li>
    <li>While levelling, don't worry about materia: just change pieces regularly.</li>
    </ul><h4>The best gear (BiS)</h4><div data-bis-body="${esc(name)}"></div>`;
  return `<p class="jg-goal"><b>The goal:</b> ${jobTxt(J.but)}</p>${jobPairs("What to watch", J.jauge)}${jobPairs("The combos", J.combo)}
    ${jobList("What to do as the fight goes on", J.prio)}${jobList("Common mistakes", J.err)}`;
}

async function showGuide(jobName, tab = localStorage.getItem("jobGuideTab") || "base") {
  if (!BALANCE[jobName]) return;
  if (!JOB_TABS.some(([k]) => k === tab)) tab = "base";
  const $card = document.querySelector(".modal__card");
  $modalBody.dataset.ana = "";
  $card.classList.add("wide"); $modal.classList.remove("hidden");
  if (!jobData) {
    $modalBody.innerHTML = `<p class="loading">Loading the guide…</p>`;
    try { jobData = await getJson("/en/data/jobs.json"); }
    catch (e) { $modalBody.innerHTML = `<p class="error">Guide can't be read: ${esc(e.message)}</p>`; return; }
  }
  const J = jobData.jobs[BALANCE[jobName][0]], page = JOB_TABS.find(([k]) => k === tab)[3];
  const level = state.char?.roles.flatMap((r) => r.jobs).find((j) => j.name === jobName)?.level || 0;
  $modalBody.innerHTML = `<div class="jg">
    <h3>${esc(J.n)} <span class="muted small">${["", "easy to pick up", "medium difficulty", "exigeant"][J.d]}</span></h3>
    <p>${jobTxt(J.intro)}</p>
    <div class="seg jg-tabs">${JOB_TABS.map(([k, l]) => `<button class="${k === tab ? "active" : ""}" data-jtab="${k}">${l}</button>`).join("")}</div>
    <div class="jg-body">${jobBody(J, tab, level, jobName)}</div>
    <p class="muted small jg-credit">Guide written for the app, compared with the one from <a href="${jobGuideUrl(jobName, page)}" target="_blank" rel="noopener">The Balance ↗</a> (patch ${esc(J.patch)}), which goes much further. Actions: game data, patch ${esc(jobData.patch)}.</p></div>`;
  $modalBody.querySelectorAll("[data-jtab]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("jobGuideTab", b.dataset.jtab);
    showGuide(jobName, b.dataset.jtab);
  }));
  $modalBody.querySelectorAll("[data-bis-body]").forEach(bisFill);
  $modalBody.querySelectorAll("[data-act]").forEach((d) => d.addEventListener("toggle", async () => {
    if (!d.open) return;
    try { jobDesc ||= await getJson("/en/data/jobdesc.json"); d.querySelector("p").textContent = jobDesc[d.dataset.act] || "No description."; }
    catch { d.querySelector("p").textContent = "Description not available at the moment."; }
  }));
}

// Panneau de l'onglet Jobs : un job au choix, un bouton par partie du guide, et le site à côté
function guideJobs() {
  return state.char.roles.flatMap((r) => r.jobs.filter((j) => BALANCE[j.name]).map((j) => ({ ...j, role: r.role })));
}
function defaultGuideJob() {
  const jobs = guideJobs();
  const saved = localStorage.getItem("guideJob:" + state.charId);
  if (jobs.some((j) => j.name === saved)) return saved;
  // Le job actuel (cristal de l'âme), sinon le plus haut niveau
  const cur = gearState.data?.items?.find((i) => i.slot === 13)?.name?.replace(/^Soul of (the )?/i, "");
  const curCap = cur ? cur.charAt(0).toUpperCase() + cur.slice(1) : "";
  if (jobs.some((j) => j.name === curCap)) return curCap;
  return jobs.reduce((m, j) => (j.level > (m?.level || 0) ? j : m), null)?.name || jobs[0]?.name;
}
function guidesPanelHtml() {
  const jobs = guideJobs();
  if (!jobs.length) return "";
  const sel = defaultGuideJob();
  const roles = [...new Set(jobs.map((j) => j.role))];
  return `<div class="panel guides-panel"><h2>Job guides</h2>
    <div class="guides-row">
      <select id="guideJob" aria-label="Job">${roles.map((r) => `<optgroup label="${esc(r)}">${jobs.filter((j) => j.role === r).map((j) =>
        `<option value="${esc(j.name)}" ${j.name === sel ? "selected" : ""}>${esc(j.name)}${j.level ? " · lv. " + j.level : ""}</option>`).join("")}</optgroup>`).join("")}</select>
      <div class="guides-btns">${JOB_TABS.map(([k, l, i]) => `<button class="ghost" data-gopen="${k}">${i} ${l}</button>`).join("")}
        <a class="ghost" id="guideSite" href="${jobGuideUrl(sel, "basic-guide")}" target="_blank" rel="noopener">The Balance ↗</a></div>
    </div></div>`;
}
function bindGuides($root) {
  const $sel = $root.querySelector("#guideJob");
  $sel?.addEventListener("change", () => {
    localStorage.setItem("guideJob:" + state.charId, $sel.value);
    $root.querySelector("#guideSite").href = jobGuideUrl($sel.value, "basic-guide");
  });
  $root.querySelectorAll("[data-gopen]").forEach((b) => b.addEventListener("click", () => showGuide($sel.value, b.dataset.gopen)));
  $root.querySelectorAll("[data-guide]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); showGuide(b.dataset.guide); }));
}
