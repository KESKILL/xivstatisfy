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
  const c = alCfg(), lead = c.lead * 60e3, inMin = (t) => t <= now ? "now" : `in ${Math.max(1, Math.round((t - now) / 60e3))} min`;
  const chk = getChk(), left = (p) => [...CHORES, ...getCustom()].filter((x) => x[1] === p && (chk[x[0]] || 0) < lastReset(chorePeriod(x[0], p))).length;
  if (c.daily) { const t = nextReset("daily"), n = left("daily"); if (t - now <= 36e5 && n) alOnce("daily:" + t, t, `Daily reset ${inMin(t)}, you have ${n} task${n > 1 ? "s" : ""} left`, "tab:overview"); }
  if (c.weekly) { const t = nextReset("weekly"), n = left("weekly"); if (t - now <= 864e5 && n) alOnce("weekly:" + t, t, `The week ends in less than a day, you have ${n} task${n > 1 ? "s" : ""} left`, "tab:overview"); }
  if (c.ocean) { const v = oceanUpcoming(oceanState.route, 1)[0]; if (v && +v.at - now <= lead) alOnce(`ocean:${oceanState.route}:${+v.at}`, +v.at + OCEAN_BOARD, `Ocean fishing, boarding ${inMin(+v.at)}`, "tool:ocean"); }
  for (const id of c.nms) {
    const nm = EUREKA_NMS.find((x) => x[0] === id), z = nm && EUREKA_ZONES.find((x) => x.id === nm[1]), w = nm?.[6] && nmNextWindow(nm[6], z, now); if (!w) continue;
    const s = w.open ? now : w.start; if (s - now <= lead) alOnce(`nm:${id}:${w.end}`, w.end, `Eureka ${z.name}, conditions for ${nm[4]} ${inMin(s)}`, "tool:eureka");
  }
  if (c.panos.length) {
    const g = loadToolData("panoramas"), done = perso("pano");
    if (g.d) for (const id of c.panos) {
      const v = !done[id] && g.d.v.find((x) => x[0] === id); if (!v) continue;
      const w = panoNext(v, now); if (!w.start) continue;
      if (w.start - now <= lead) alOnce(`pano:${id}:${w.start}`, w.end, `Sightseeing ${v[3]}, ${inMin(w.start)}, at ${v[4]}`, "tool:pano");
    }
  }
}
setInterval(alCheck, 15e3);
// Clic sur la notification (service worker) : on va à la bonne page
navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.go && state.char) guideGo(e.data.go); });

const alBtn = () => `<button class="ghost small" data-al-open>🔔 Alerts</button>`;
const bindAlBtn = ($root) => $root.querySelectorAll("[data-al-open]").forEach((b) => b.addEventListener("click", showAlertes));
function showAlertes() {
  $modalBody.dataset.ana = "";
  const c = alCfg(), p = alPerm(), nms = EUREKA_NMS.filter((x) => x[6]);
  const box = (k, l, sub) => `<label class="al-row"><input type="checkbox" data-al="${k}" ${c[k] ? "checked" : ""}><span><b>${l}</b><br><span class="muted small">${sub}</span></span></label>`;
  $modalBody.innerHTML = `<h3>🔔 My alerts</h3>
    <p class="muted small">They work as long as the app is open, even behind the game. Close it and the alerts stop.</p>
    <div class="al-win">${p === "granted" ? `<label class="al-row"><input type="checkbox" data-al="win" ${c.win ? "checked" : ""}><span><b>Windows notifications</b><br><span class="muted small">On top of the message and the voice in the app.</span></span></label>`
      : p === "denied" ? `<p>Notifications are blocked for this page. To turn them back on, click the icon to the left of the address, then allow “Notifications”.</p>`
      : p === "absent" ? `<p>This browser can't send Windows notifications. You will still get the message and the voice in the app.</p>`
      : `<p>To get alerts in Windows too, your permission is needed.</p><button class="primary" id="alAsk">Allow Windows notifications</button>`}
      <button class="ghost small" id="alTest">Try an alert</button> <span class="muted small" id="alMsg" role="status"></span></div>
    <h2>Alert me for</h2>
    ${box("weekly", "The end of the week", "One day before Tuesday's reset, if you still have unchecked tasks.")}
    ${box("daily", "The end of the day", "One hour before the reset, if you still have unchecked tasks.")}
    ${box("ocean", "Ocean fishing", `Before every boarding, every 2 hours (route chosen on the Fishing page).`)}
    <p><label>Alert me <select id="alLead" aria-label="How long before">${[0, 5, 10, 15, 30].map((m) => `<option value="${m}" ${c.lead === m ? "selected" : ""}>${m ? m + " minutes before" : "at the last moment"}</option>`).join("")}</select></label></p>
    <details ${c.nms.length ? "open" : ""}><summary><b>Eureka monsters</b> <span class="muted small">${c.nms.length} selected${c.nms.length > 1 ? "s" : ""}</span></summary>
      <p class="muted small">Only the ones that need a certain weather or night time.</p>
      <div class="al-nms">${nms.map((x) => `<label class="small"><input type="checkbox" data-al-nm="${x[0]}" ${c.nms.includes(x[0]) ? "checked" : ""}> ${esc(x[4])} <span class="muted">${esc(EUREKA_ZONES.find((z) => z.id === x[1]).name)}, lv. ${x[2]}</span></label>`).join("")}</div></details>
    <p class="muted small">Already on without any setup: your submarines coming back and your favorite gathering nodes. For a sightseeing spot, click “Alert me” in Tools, Sightseeing${c.panos.length ? ` (${c.panos.length} chosen)` : ""}.</p>`;
  $modal.classList.remove("hidden");
  $modalBody.querySelectorAll("[data-al]").forEach((b) => b.addEventListener("change", () => alSave({ [b.dataset.al]: b.checked })));
  $modalBody.querySelectorAll("[data-al-nm]").forEach((b) => b.addEventListener("change", () => { alToggle("nms", +b.dataset.alNm); const n = alCfg().nms.length; $modalBody.querySelector("summary .muted").textContent = `${n} chosen`; }));
  document.getElementById("alLead").addEventListener("change", (e) => alSave({ lead: +e.target.value }));
  document.getElementById("alAsk")?.addEventListener("click", async () => { await Notification.requestPermission().catch(() => {}); showAlertes(); });
  document.getElementById("alTest").addEventListener("click", async () => {
    toolAlert("attempt:" + Date.now(), "This is a test", "", true);
    document.getElementById("alMsg").textContent = await winNotify("This is a test", "test") ? "Sent to Windows." : "Shown in the app only.";
  });
}
