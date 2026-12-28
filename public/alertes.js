/* ---------- Alertes : message dans l'appli, voix, et notification Windows si tu l'autorises ----------
   Tant que l'appli est ouverte (même derrière le jeu). Réglages gardés sur cet appareil. */
const alCfg = () => { let c = {}; try { c = JSON.parse(localStorage.getItem("alertes")) || {}; } catch {} return { lead: 10, daily: false, weekly: true, ocean: false, nms: [], panos: [], win: true, ...c }; };
const alSave = (patch) => localStorage.setItem("alertes", JSON.stringify({ ...alCfg(), ...patch }));
const alToggle = (k, id) => { const l = alCfg()[k]; alSave({ [k]: l.includes(id) ? l.filter((x) => x !== id) : [...l, id] }); };
const alPerm = () => "Notification" in window ? Notification.permission : "absent";
async function winNotify(text, key, go = "") {
  if (!alCfg().win || alPerm() !== "granted") return false;
  const o = { body: text, tag: key, icon: "/icon.svg", data: { go } };
  try { const r = await navigator.serviceWorker?.getRegistration(); if (r?.active) { await r.showNotification("XIVStatisfy", o); return true; } } catch {}
  try { const n = new Notification("XIVStatisfy", o); n.onclick = () => { window.focus(); if (go) guideGo(go); }; return true; } catch { return false; }
}
// Une alerte par événement, même si on recharge la page
function alOnce(key, until, text, go) {
  let seen = {}; try { seen = JSON.parse(localStorage.getItem("alertesVu")) || {}; } catch {}
  if (seen[key]) return;
  const now = Date.now(); for (const k in seen) if (seen[k] < now) delete seen[k];
  seen[key] = until + 36e5; localStorage.setItem("alertesVu", JSON.stringify(seen));
  toolAlert(key, text, go);
}
function alCheck(now = Date.now()) {
  if (!state.charId || !state.char) return;
  const c = alCfg(), lead = c.lead * 60e3, inMin = (t) => t <= now ? "maintenant" : `dans ${Math.max(1, Math.round((t - now) / 60e3))} min`;
  const chk = getChk(), left = (p) => [...CHORES, ...getCustom()].filter((x) => x[1] === p && (chk[x[0]] || 0) < lastReset(chorePeriod(x[0], p))).length;
  if (c.daily) { const t = nextReset("daily"), n = left("daily"); if (t - now <= 36e5 && n) alOnce("daily:" + t, t, `Remise à zéro du jour ${inMin(t)}, il te reste ${n} tâche${n > 1 ? "s" : ""}`, "tab:overview"); }
  if (c.weekly) { const t = nextReset("weekly"), n = left("weekly"); if (t - now <= 864e5 && n) alOnce("weekly:" + t, t, `La semaine se termine dans moins d'un jour, il te reste ${n} tâche${n > 1 ? "s" : ""}`, "tab:overview"); }
  if (c.ocean) { const v = oceanUpcoming(oceanState.route, 1)[0]; if (v && +v.at - now <= lead) alOnce(`ocean:${oceanState.route}:${+v.at}`, +v.at + OCEAN_BOARD, `Pêche en mer, embarquement ${inMin(+v.at)}`, "tool:ocean"); }
  for (const id of c.nms) {
    const nm = EUREKA_NMS.find((x) => x[0] === id), z = nm && EUREKA_ZONES.find((x) => x.id === nm[1]), w = nm?.[6] && nmNextWindow(nm[6], z, now); if (!w) continue;
    const s = w.open ? now : w.start; if (s - now <= lead) alOnce(`nm:${id}:${w.end}`, w.end, `Eurêka ${z.name}, conditions de ${nm[4]} ${inMin(s)}`, "tool:eureka");
  }
  if (c.panos.length) {
    const g = loadToolData("panoramas"), done = perso("pano");
    if (g.d) for (const id of c.panos) {
      const v = !done[id] && g.d.v.find((x) => x[0] === id); if (!v) continue;
      const w = panoNext(v, now); if (!w.start) continue;
      if (w.start - now <= lead) alOnce(`pano:${id}:${w.start}`, w.end, `Panorama ${v[3]}, ${inMin(w.start)}, à ${v[4]}`, "tool:pano");
    }
  }
}
setInterval(alCheck, 15e3);
// Clic sur la notification (service worker) : on va à la bonne page
navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.go && state.char) guideGo(e.data.go); });

const alBtn = () => `<button class="ghost small" data-al-open>🔔 Alertes</button>`;
const bindAlBtn = ($root) => $root.querySelectorAll("[data-al-open]").forEach((b) => b.addEventListener("click", showAlertes));
function showAlertes() {
  $modalBody.dataset.ana = "";
  const c = alCfg(), p = alPerm(), nms = EUREKA_NMS.filter((x) => x[6]);
  const box = (k, l, sub) => `<label class="al-row"><input type="checkbox" data-al="${k}" ${c[k] ? "checked" : ""}><span><b>${l}</b><br><span class="muted small">${sub}</span></span></label>`;
  $modalBody.innerHTML = `<h3>🔔 Mes alertes</h3>
    <p class="muted small">Elles marchent tant que l'appli est ouverte, même derrière le jeu. Si tu la fermes, plus d'alerte.</p>
    <div class="al-win">${p === "granted" ? `<label class="al-row"><input type="checkbox" data-al="win" ${c.win ? "checked" : ""}><span><b>Notifications Windows</b><br><span class="muted small">En plus du message et de la voix dans l'appli.</span></span></label>`
      : p === "denied" ? `<p>Les notifications sont bloquées pour cette page. Pour les remettre : clique sur l'icône à gauche de l'adresse, puis autorise « Notifications ».</p>`
      : p === "absent" ? `<p>Ce navigateur ne sait pas envoyer de notifications Windows. Tu auras quand même le message et la voix dans l'appli.</p>`
      : `<p>Pour recevoir aussi les alertes dans Windows, il faut ton autorisation.</p><button class="primary" id="alAsk">Autoriser les notifications Windows</button>`}
      <button class="ghost small" id="alTest">Essayer une alerte</button> <span class="muted small" id="alMsg" role="status"></span></div>
    <h2>Me prévenir pour</h2>
    ${box("weekly", "La fin de la semaine", "Un jour avant la remise à zéro du mardi, s'il te reste des tâches non cochées.")}
    ${box("daily", "La fin de la journée", "Une heure avant la remise à zéro, s'il te reste des tâches non cochées.")}
    ${box("ocean", "La pêche en mer", `Avant chaque embarquement, toutes les 2 heures (route choisie dans la page Pêche).`)}
    <p><label>Prévenir <select id="alLead" aria-label="Combien de temps avant">${[0, 5, 10, 15, 30].map((m) => `<option value="${m}" ${c.lead === m ? "selected" : ""}>${m ? m + " minutes avant" : "au dernier moment"}</option>`).join("")}</select></label></p>
    <details ${c.nms.length ? "open" : ""}><summary><b>Monstres d'Eurêka</b> <span class="muted small">${c.nms.length} choisi${c.nms.length > 1 ? "s" : ""}</span></summary>
      <p class="muted small">Seulement ceux qui demandent une météo ou la nuit.</p>
      <div class="al-nms">${nms.map((x) => `<label class="small"><input type="checkbox" data-al-nm="${x[0]}" ${c.nms.includes(x[0]) ? "checked" : ""}> ${esc(x[4])} <span class="muted">${esc(EUREKA_ZONES.find((z) => z.id === x[1]).name)}, niv. ${x[2]}</span></label>`).join("")}</div></details>
    <p class="muted small">Déjà actifs sans rien régler : le retour de tes sous-marins et tes points de récolte en favori. Pour un panorama, clique sur « Me prévenir » dans Outils, Panoramas${c.panos.length ? ` (${c.panos.length} choisi${c.panos.length > 1 ? "s" : ""})` : ""}.</p>`;
  $modal.classList.remove("hidden");
  $modalBody.querySelectorAll("[data-al]").forEach((b) => b.addEventListener("change", () => alSave({ [b.dataset.al]: b.checked })));
  $modalBody.querySelectorAll("[data-al-nm]").forEach((b) => b.addEventListener("change", () => { alToggle("nms", +b.dataset.alNm); const n = alCfg().nms.length; $modalBody.querySelector("summary .muted").textContent = `${n} choisi${n > 1 ? "s" : ""}`; }));
  document.getElementById("alLead").addEventListener("change", (e) => alSave({ lead: +e.target.value }));
  document.getElementById("alAsk")?.addEventListener("click", async () => { await Notification.requestPermission().catch(() => {}); showAlertes(); });
  document.getElementById("alTest").addEventListener("click", async () => {
    toolAlert("essai:" + Date.now(), "Ceci est un essai", "", true);
    document.getElementById("alMsg").textContent = await winNotify("Ceci est un essai", "essai") ? "Envoyée à Windows." : "Affichée dans l'appli seulement.";
  });
}
