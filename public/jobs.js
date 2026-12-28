/* ---------- Guides de job, écrits pour l'appli ----------
   Textes à nous (public/data/jobs.json) ; noms, icônes, niveaux et descriptions viennent des données du jeu.
   L'ordre des ouvertures et les priorités ont été vérifiés avec les guides de The Balance, liés depuis chaque page. */
// Nom du job (ou de sa classe de départ) sur le Lodestone français -> [code, adresse sur The Balance]
const BALANCE = {
  Paladin: ["PLD", "tanks/paladin"], Gladiateur: ["PLD", "tanks/paladin"], Guerrier: ["WAR", "tanks/warrior"], Maraudeur: ["WAR", "tanks/warrior"],
  "Chevalier noir": ["DRK", "tanks/dark-knight"], Pistosabreur: ["GNB", "tanks/gunbreaker"],
  "Mage blanc": ["WHM", "healers/white-mage"], "Élémentaliste": ["WHM", "healers/white-mage"], "Érudit": ["SCH", "healers/scholar"],
  Astromancien: ["AST", "healers/astrologian"], Sage: ["SGE", "healers/sage"],
  Moine: ["MNK", "melee/monk"], Pugiliste: ["MNK", "melee/monk"], "Chevalier dragon": ["DRG", "melee/dragoon"], "Maître d'hast": ["DRG", "melee/dragoon"],
  Ninja: ["NIN", "melee/ninja"], Surineur: ["NIN", "melee/ninja"], "Samouraï": ["SAM", "melee/samurai"], Faucheur: ["RPR", "melee/reaper"], "Rôdeur vipère": ["VPR", "melee/viper"],
  Barde: ["BRD", "ranged/bard"], Archer: ["BRD", "ranged/bard"], Machiniste: ["MCH", "ranged/machinist"], Danseur: ["DNC", "ranged/dancer"],
  "Mage noir": ["BLM", "casters/black-mage"], Occultiste: ["BLM", "casters/black-mage"], Invocateur: ["SMN", "casters/summoner"], Arcaniste: ["SMN", "casters/summoner"],
  "Mage rouge": ["RDM", "casters/red-mage"], Pictomancien: ["PCT", "casters/pictomancer"],
};
// [clé, titre, icône, page correspondante sur The Balance]
const JOB_TABS = [["base", "L'essentiel", "📘", "basic-guide"], ["burst", "Ouverture et burst", "⚡", "openers"], ["groupe", "Zone et survie", "🛡️", "basic-guide"],
  ["skills", "Actions", "📜", "skills-overview"], ["stats", "Équipement", "💎", "best-in-slot"]];
const jobGuideUrl = (name, page) => `https://www.thebalanceffxiv.com/jobs/${BALANCE[name][1]}/${page}/`;

let jobData = null, jobDesc = null;
const jobAct = (id) => { const a = jobData.acts[id]; return a && { fr: a[0], en: a[1], ic: a[2], lvl: a[3], kind: a[4], cd: a[5], ch: a[6], role: a[7] }; };
const jobIcon = (a, cls) => `<img class="${cls}" src="${ICON6(String(a.ic).padStart(6, "0"))}" alt="" loading="lazy">`;
// Dans les textes, [1234] est une action du jeu : on l'affiche avec son icône et son nom français
const jobTxt = (t) => esc(t).replace(/\[(\d+)\]/g, (m, id) => {
  const a = jobAct(id);
  return a ? `<span class="jg-act" title="${esc(a.en)} · niveau ${a.lvl}">${jobIcon(a, "")}${esc(a.fr)}</span>` : m;
});
const jobList = (title, items, tag = "ul") => items?.length ? `<h4>${title}</h4><${tag} class="jg-list">${items.map((x) => `<li>${jobTxt(x)}</li>`).join("")}</${tag}>` : "";
const jobPairs = (title, items) => items?.length ? `<h4>${title}</h4><dl class="jg-pairs">${items.map(([k, v]) =>
  `<div><dt>${jobTxt(k)}</dt><dd>${jobTxt(v).replace(/ &gt; /g, ' <span class="jg-next">›</span> ')}</dd></div>`).join("")}</dl>` : "";

function jobOpenerHtml(J) {
  return `<h4>Ouverture, dans l'ordre</h4>
    <p class="muted small">Grandes icônes : tes attaques. Petites icônes : les actions à glisser juste après, avant l'attaque suivante.</p>
    <ol class="jg-open">${J.ouv.map(([when, ...ids]) => `<li>${when ? `<em>${esc(when)}</em>` : ""}${ids.map((id) => {
      const a = id && jobAct(id);
      return !a ? `<span class="jg-o"><i class="jg-pot">🧪</i><small>Potion</small></span>`
        : `<span class="${a.kind === "o" ? "jg-o" : "jg-g"}" title="${esc(a.en)}">${jobIcon(a, "")}<small>${esc(a.fr)}</small></span>`;
    }).join("")}</li>`).join("")}</ol>
    ${J.ouvn ? `<p class="small">${jobTxt(J.ouvn)}</p>` : ""}
    <p class="muted small">Prévue pour le niveau 100. Un temps comme « -2 s » se lit sur le compte à rebours. La potion est facultative.</p>`;
}
function jobSkillsHtml(J, level) {
  const row = (id) => {
    const a = jobAct(id), late = level && a.lvl > level;
    return `<details class="jg-skill ${late ? "late" : ""}" data-act="${id}"><summary>${jobIcon(a, "")}<span><b>${esc(a.fr)}</b><small class="muted">${esc(a.en)}</small></span>
      <span class="jg-meta">${a.cd > 2.6 ? `${num(a.cd)} s${a.ch > 1 ? ` · ${a.ch} charges` : ""}` : ""}</span><span class="jg-lvl">niv. ${a.lvl}</span></summary><p></p></details>`;
  };
  const own = J.a.filter((id) => !jobAct(id).role), next = level && own.map(jobAct).find((a) => a.lvl > level);
  const group = (t, ids) => ids.length ? `<h4>${t}</h4><div class="jg-skills">${ids.map(row).join("")}</div>` : "";
  return `${level && level < LEVEL_CAP ? `<p>Tu es niveau <b>${level}</b>${next ? ` : prochaine action, <b>${esc(next.fr)}</b> au niveau ${next.lvl}` : ""}. Les actions grisées ne sont pas encore débloquées.</p>` : ""}
    <p class="muted small">Touche une action pour lire sa description dans le jeu. Le temps de recharge est celui de base : certains traits le raccourcissent. Une version améliorée remplace l'ancienne.</p>
    ${group("Attaques et sorts", own.filter((id) => jobAct(id).kind !== "o"))}
    ${group("Actions instantanées (entre deux attaques)", own.filter((id) => jobAct(id).kind === "o"))}
    ${group("Actions de rôle", J.a.filter((id) => jobAct(id).role))}`;
}
function jobBody(J, tab, level, name) {
  if (tab === "burst") return `${jobOpenerHtml(J)}${jobList("Pendant le burst", J.burst)}`;
  if (tab === "groupe") return `${jobList("Contre plusieurs ennemis", J.zone)}${jobList("Soigner le groupe", J.soin)}${jobList(J.soin.length ? "À garder en tête" : "Survivre et aider le groupe", J.vie)}`;
  if (tab === "skills") return jobSkillsHtml(J, level);
  if (tab === "stats") return `<h4>Priorité des statistiques</h4><p>${jobTxt(J.stat)}</p>
    <ul class="jg-list"><li>Le niveau d'objet passe presque toujours avant : prends la pièce la plus haute, puis compare les statistiques.</li>
    <li>Pendant la montée en niveau, ne t'occupe pas des matérias : change simplement de pièces régulièrement.</li>
    </ul><h4>Le meilleur équipement (BiS)</h4><div data-bis-body="${esc(name)}"></div>`;
  return `<p class="jg-goal"><b>Le but :</b> ${jobTxt(J.but)}</p>${jobPairs("Ce que tu surveilles", J.jauge)}${jobPairs("Les enchaînements", J.combo)}
    ${jobList("Quoi faire, au fil du combat", J.prio)}${jobList("Erreurs fréquentes", J.err)}`;
}

async function showGuide(jobName, tab = localStorage.getItem("jobGuideTab") || "base") {
  if (!BALANCE[jobName]) return;
  if (!JOB_TABS.some(([k]) => k === tab)) tab = "base";
  const $card = document.querySelector(".modal__card");
  $modalBody.dataset.ana = "";
  $card.classList.add("wide"); $modal.classList.remove("hidden");
  if (!jobData) {
    $modalBody.innerHTML = `<p class="loading">Chargement du guide…</p>`;
    try { jobData = await getJson("/data/jobs.json"); }
    catch (e) { $modalBody.innerHTML = `<p class="error">Guide illisible : ${esc(e.message)}</p>`; return; }
  }
  const J = jobData.jobs[BALANCE[jobName][0]], page = JOB_TABS.find(([k]) => k === tab)[3];
  const level = state.char?.roles.flatMap((r) => r.jobs).find((j) => j.name === jobName)?.level || 0;
  $modalBody.innerHTML = `<div class="jg">
    <h3>${esc(J.n)} <span class="muted small">${["", "facile à prendre en main", "difficulté moyenne", "exigeant"][J.d]}</span></h3>
    <p>${jobTxt(J.intro)}</p>
    <div class="seg jg-tabs">${JOB_TABS.map(([k, l]) => `<button class="${k === tab ? "active" : ""}" data-jtab="${k}">${l}</button>`).join("")}</div>
    <div class="jg-body">${jobBody(J, tab, level, jobName)}</div>
    <p class="muted small jg-credit">Guide écrit pour l'appli, comparé à celui de <a href="${jobGuideUrl(jobName, page)}" target="_blank" rel="noopener">The Balance ↗</a>
      (en anglais, patch ${esc(J.patch)}), qui va beaucoup plus loin. Actions : données du jeu, patch ${esc(jobData.patch)}.</p></div>`;
  $modalBody.querySelectorAll("[data-jtab]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("jobGuideTab", b.dataset.jtab);
    showGuide(jobName, b.dataset.jtab);
  }));
  $modalBody.querySelectorAll("[data-bis-body]").forEach(bisFill);
  $modalBody.querySelectorAll("[data-act]").forEach((d) => d.addEventListener("toggle", async () => {
    if (!d.open) return;
    try { jobDesc ||= await getJson("/data/jobdesc.json"); d.querySelector("p").textContent = jobDesc[d.dataset.act] || "Pas de description."; }
    catch { d.querySelector("p").textContent = "Description indisponible pour le moment."; }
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
  const cur = gearState.data?.items?.find((i) => i.slot === 13)?.name?.replace(/^Cristal (de |d')?/i, "");
  const curCap = cur ? cur.charAt(0).toUpperCase() + cur.slice(1) : "";
  if (jobs.some((j) => j.name === curCap)) return curCap;
  return jobs.reduce((m, j) => (j.level > (m?.level || 0) ? j : m), null)?.name || jobs[0]?.name;
}
function guidesPanelHtml() {
  const jobs = guideJobs();
  if (!jobs.length) return "";
  const sel = defaultGuideJob();
  const roles = [...new Set(jobs.map((j) => j.role))];
  return `<div class="panel guides-panel"><h2>Guides des jobs</h2>
    <div class="guides-row">
      <select id="guideJob" aria-label="Job">${roles.map((r) => `<optgroup label="${esc(r)}">${jobs.filter((j) => j.role === r).map((j) =>
        `<option value="${esc(j.name)}" ${j.name === sel ? "selected" : ""}>${esc(j.name)}${j.level ? " · niv. " + j.level : ""}</option>`).join("")}</optgroup>`).join("")}</select>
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
