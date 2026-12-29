// Sur téléphone : prévient quand une version plus récente est publiée sur GitHub. Sur PC, c'est le lanceur qui s'en occupe.
const MAJ_URL = "https://api.github.com/repos/KESKILL/xivstatisfy/releases/latest", MAJ_DL = "https://github.com/KESKILL/xivstatisfy/releases/download/";
const majNum = (s) => { const m = /(\d+)\.(\d+)\.(\d+)/.exec(s || ""); return m ? m[1] * 1e6 + m[2] * 1e3 + +m[3] : 0; };
async function majCheck() {
  const ici = majNum(window.AppliAndroid?.version?.()); if (!ici) return;
  let r; try { const q = await fetch(MAJ_URL); if (!q.ok) return; r = await q.json(); } catch { return; }
  const f = (r.assets || []).find((a) => a.name.endsWith(".apk") && a.browser_download_url.startsWith(MAJ_DL));
  if (!f || majNum(r.tag_name) <= ici || localStorage.getItem("majPlusTard") === r.tag_name + new Date().toDateString()) return;
  const d = document.createElement("div"); d.className = "maj"; d.setAttribute("role", "status");
  d.innerHTML = `<p><b>Une nouvelle version est prête.</b><br><span class="muted small">Télécharge-la, puis ouvre le fichier : tes réglages sont gardés.</span></p>
    <div><a class="ghost" href="${esc(f.browser_download_url)}">Télécharger</a><button class="ghost">Plus tard</button></div>`;
  d.querySelector("button").onclick = () => { localStorage.setItem("majPlusTard", r.tag_name + new Date().toDateString()); d.remove(); };
  document.getElementById("app").before(d);
}
majCheck();
