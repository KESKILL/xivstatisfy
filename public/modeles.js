/* ---------- Page « Modèles 3D » : montures, mascottes, armes et tenues du jeu, à tourner, photographier et exporter ----------
   Le moteur est dans modele3d.js. Marche seulement sur le PC où le jeu est installé ; rien n'est publié ni envoyé. */
const M3_CATS = [["mounts", "Montures"], ["minions", "Mascottes"], ["armes", "Armes"], ["tenues", "Tenues"], ["files", "Mes fichiers"]];
const M3_BGS = { sombre: ["Sombre", [0.075, 0.09, 0.14]], clair: ["Clair", [0.93, 0.93, 0.92]], dore: ["Doré", [0.42, 0.33, 0.18]], vert: ["Fond vert", [0, 0.69, 0.25]], vide: ["Transparent", null] };
const m3S = { cat: "mounts", q: "", cur: null, bg: localStorage.getItem("m3Bg") || "sombre", sexe: localStorage.getItem("m3Sexe") || "", spin: true, V: null, load: 0, list: null, items: null, data: null, state: null, files: null };
const m3Sexe = () => m3S.sexe || (typeof lookMine === "function" && lookMine() >= 0 && lookMine() % 2 === 0 ? "h" : "f");
const M3_SLOT = { 3: "met", 4: "top", 15: "top", 16: "top", 19: "top", 20: "top", 21: "top", 22: "top", 23: "top", 5: "glv", 7: "dwn", 18: "dwn", 8: "sho", 9: "ear", 10: "nek", 11: "wrs", 12: "rir" };
const M3_EQUIP = ["met", "top", "glv", "dwn", "sho"], M3_ACC = ["ear", "nek", "wrs", "rir", "ril"];
// Emplacements déjà recouverts par une pièce d'un seul tenant
const M3_COVER = { 15: ["met"], 16: ["glv", "dwn", "sho"], 18: ["sho"], 19: ["met", "glv", "dwn", "sho"], 20: ["glv", "dwn"], 21: ["dwn", "sho"], 22: ["glv"], 23: ["glv", "sho"] };

const m3Low = (v, k) => Math.floor(v / 2 ** (16 * k)) % 65536;
function m3Creature([, , , type, model, base, variant]) {
  const m = m3Id(model), b = m3Id(base);
  if (type === 3) return [{ mdl: [`chara/monster/m${m}/obj/body/b${b}/model/m${m}b${b}.mdl`], imc: `chara/monster/m${m}/obj/body/b${b}/b${b}.imc`, variant }];
  return M3_EQUIP.map((s, part) => ({ mdl: [`chara/demihuman/d${m}/obj/equipment/e${b}/model/d${m}e${b}_${s}.mdl`], imc: `chara/demihuman/d${m}/obj/equipment/e${b}/e${b}.imc`, variant, part }));
}
// La seconde arme d'une paire (numéro + 50) reprend les réglages de la première ; les poings « 88xx » sont des gants
const m3Weapon = (v) => { const n = m3Low(v, 0); if (n >= 8800) return m3Piece(n, m3Low(v, 1), "glv"); const w = m3Id(n), b = m3Id(m3Low(v, 1)); return { mdl: [`chara/weapon/w${w}/obj/body/b${b}/model/w${w}b${b}.mdl`], imc: `chara/weapon/w${w}/obj/body/b${b}/b${b}.imc`, imc2: n % 100 > 50 ? `chara/weapon/w${m3Id(n - 50)}/obj/body/b${b}/b${b}.imc` : null, variant: m3Low(v, 2) }; };
function m3Piece(id, variant, s) {
  const acc = M3_ACC.includes(s), k = acc ? "a" : "e", dir = acc ? "accessory" : "equipment", n = m3Id(id), races = m3Sexe() === "f" ? ["0201", "0101"] : ["0101", "0201"];
  return { mdl: races.map((r) => `chara/${dir}/${k}${n}/model/c${r}${k}${n}_${s}.mdl`), imc: `chara/${dir}/${k}${n}/${k}${n}.imc`, variant, part: (acc ? M3_ACC : M3_EQUIP).indexOf(s) };
}
// Pièces portées -> modèles, avec un mannequin dessous (corps du jeu, tout gris)
function m3Outfit(items, manne) {
  const by = {}, hide = new Set();
  for (const it of items) { const s = M3_SLOT[it.slot]; if (!s) continue; by[s] = m3Piece(m3Low(it.main, 0), m3Low(it.main, 1), s); (M3_COVER[it.slot] || []).forEach((x) => hide.add(x)); if (s === "rir") by.ril = m3Piece(m3Low(it.main, 0), m3Low(it.main, 1), "ril"); }
  if (manne) {
    for (const s of M3_EQUIP.slice(1)) if (!by[s] && !hide.has(s)) by[s] = m3Piece(0, 1, s);
    const r = m3Sexe() === "f" ? "0201" : "0101";
    by.face = { face: true, mdl: [`chara/human/c${r}/obj/face/f0001/model/c${r}f0001_fac.mdl`] };
  }
  return Object.values(by);
}

function modelesHtml() {
  const bg = M3_BGS[m3S.bg] ? m3S.bg : "sombre";
  return `<div class="m3">
    <aside class="panel m3-side">
      <div class="seg m3-cats" role="group" aria-label="Que montrer">${M3_CATS.map(([k, l]) => `<button class="${k === m3S.cat ? "active" : ""}" data-m3-cat="${k}">${l}</button>`).join("")}</div>
      <div id="m3Tools"></div><div id="m3List" class="m3-list"></div>
    </aside>
    <section class="panel m3-main">
      <div class="m3-stage" id="m3Stage" data-bg="${bg}"><canvas id="m3Canvas" tabindex="0" aria-label="Modèle 3D : flèches pour tourner, plus et moins pour zoomer"></canvas>
        <div class="m3-title" id="m3Title"></div><div class="m3-msg" id="m3Msg" role="status"></div></div>
      <div class="m3-bar">
        <button class="ghost small" data-m3="spin" aria-pressed="${m3S.spin}">Rotation</button>
        <button class="ghost small" data-m3="home">Recentrer</button>
        <label class="m3-lab">Lumière <input type="range" id="m3Light" min="0.4" max="2" step="0.05" value="1"></label>
        <label class="m3-lab">Fond <select id="m3Bg">${Object.entries(M3_BGS).map(([k, [l]]) => `<option value="${k}"${k === bg ? " selected" : ""}>${l}</option>`).join("")}</select></label>
        <button class="ghost small" data-m3="full">Plein écran</button><span id="m3Extra" class="m3-extra"></span>
      </div>
      <div class="m3-bar m3-out"><button class="ghost small" data-m3="photo">Enregistrer une photo</button><button class="ghost small" data-m3="video">Enregistrer une vidéo</button><button class="ghost small" data-m3="glb">Enregistrer le modèle 3D</button></div>
      <p class="muted small">Glisse pour tourner, molette pour zoomer, clic droit pour déplacer. La photo est en haute définition, la vidéo fait un tour complet en 8 secondes, et le modèle 3D (fichier .glb) s'ouvre dans Blender ou se glisse dans PowerPoint.</p>
      <p class="muted small">Les modèles viennent du jeu installé sur ce PC et appartiennent à Square Enix : garde les fichiers pour toi. L'appli ne les envoie nulle part.</p>
    </section></div>`;
}
const m3$ = (id) => document.getElementById(id);
const m3Msg = (t, err) => { const $m = m3$("m3Msg"); if ($m) { $m.textContent = t || ""; $m.classList.toggle("err", !!err); } };
const m3Row = (attr, icon, name, sub, on) => `<button class="m3-it${on ? " active" : ""}" ${attr}>${icon ? `<img src="${picUrl(icon)}" alt="" loading="lazy">` : `<span class="m3-noic">3D</span>`}<span>${esc(name)}${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>`;

function m3Tools() {
  const $t = m3$("m3Tools"); if (!$t) return; const c = m3S.cat;
  $t.innerHTML = c === "files"
    ? `<div class="m3-btns"><label class="ghost small m3-file" tabindex="0">Ouvrir un fichier 3D<input type="file" id="m3File" multiple accept=".glb,.gltf,.bin,.png,.jpg"></label><button class="ghost small" data-m3="refresh">Actualiser</button></div>
       <details class="m3-help"><summary>Exporter ton perso avec Meddle</summary><ol><li>En jeu, tape <code>/xlsettings</code>, onglet « Experimental ».</li><li>Dans « Custom Plugin Repositories », colle cette adresse, clique sur + puis enregistre :<br><code class="m3-url">https://raw.githubusercontent.com/PassiveModding/Meddle/main/repo.json</code></li><li>Tape <code>/xlplugins</code>, cherche Meddle et installe-le.</li><li>Tape <code>/meddle</code>, choisis ton perso et exporte-le. Il apparaît ici.</li></ol></details>`
    : `<input type="search" id="m3Q" placeholder="${c === "armes" ? "Nom d'une arme" : c === "tenues" ? "Nom d'une pièce" : "Chercher"}" value="${esc(m3S.q)}" aria-label="Chercher">${c === "tenues" ? `<div class="m3-btns"><button class="ghost small" data-m3="mine">Voir ma tenue</button><select id="m3Sexe" aria-label="Mannequin"><option value="f"${m3Sexe() === "f" ? " selected" : ""}>Mannequin femme</option><option value="h"${m3Sexe() === "h" ? " selected" : ""}>Mannequin homme</option></select></div>` : ""}`;
  m3$("m3Q")?.addEventListener("input", (e) => { m3S.q = e.target.value; clearTimeout(m3S.t); m3S.t = setTimeout(m3List, c === "mounts" || c === "minions" ? 80 : 350); });
  m3$("m3Sexe")?.addEventListener("change", (e) => { m3S.sexe = e.target.value; localStorage.setItem("m3Sexe", m3S.sexe); if (m3S.cur?.outfit) m3Show(m3S.cur); });
  m3$("m3File")?.addEventListener("change", (e) => m3Open([...e.target.files]));
}
async function m3List() {
  const $l = m3$("m3List"); if (!$l) return; const c = m3S.cat, q = m3S.q.trim(), n = m3S.listN = (m3S.listN || 0) + 1;
  const put = (h) => { if (n === m3S.listN && $l.isConnected) $l.innerHTML = h; };
  try {
    if (c === "files") {
      const f = m3S.files = (await getJson("/api/3d/exports")).files;
      return put(f.length ? f.map((x, i) => m3Row(`data-m3-file="${i}"`, 0, x.name, new Date(x.t).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }), m3S.cur?.key === "f" + x.path)).join("") : `<p class="muted small">Aucun export de Meddle pour l'instant. Tu peux aussi glisser un fichier .glb sur la vue 3D.</p>`);
    }
    if (c === "mounts" || c === "minions") {
      m3S.data ||= await getJson("/data/modeles.json"); const k = norm(q), l = m3S.data[c].filter((x) => !k || norm(x[1]).includes(k));
      return put(l.length ? l.map((x) => m3Row(`data-m3-id="${x[0]}"`, x[2], x[1], "", m3S.cur?.key === c + x[0])).join("") : `<p class="muted small">Rien à ce nom.</p>`);
    }
    if (q.length < 3) return put(`<p class="muted small">${c === "armes" ? "Tape au moins 3 lettres du nom d'une arme." : "Tape au moins 3 lettres du nom d'une pièce, ou regarde la tenue que porte ton perso."}</p>`);
    put(`<p class="muted small">Recherche…</p>`);
    const safe = q.replace(/["\\+]/g, " "), cat = c === "armes" ? [1, 13, 2] : Object.keys(M3_SLOT).map(Number);
    const r = await getJson(`${XIV}/search?sheets=Item&query=${encodeURIComponent(`+Name~"${safe}" +(${cat.map((x) => "EquipSlotCategory=" + x).join(" ")}) +ModelMain>0`)}&fields=Name,Icon,LevelItem@as(raw),LevelEquip,ModelMain,ModelSub,EquipSlotCategory@as(raw)&language=fr&limit=100`);
    const l = (r.results || []).map(({ row_id, fields: f }) => ({ id: row_id, name: f.Name, icon: f.Icon.id, ilvl: f["LevelItem@as(raw)"], lv: f.LevelEquip, main: f.ModelMain, sub: f.ModelSub, slot: f["EquipSlotCategory@as(raw)"] }));
    if (n !== m3S.listN) return; m3S.items = l;
    put(l.length ? l.map((x) => m3Row(`data-m3-item="${x.id}"`, x.icon, x.name, `Niv. ${x.lv} · ilvl ${x.ilvl}`, m3S.cur?.key === "i" + x.id)).join("") : `<p class="muted small">Rien à ce nom.</p>`);
  } catch (e) { put(`<p class="muted small">Liste indisponible : ${esc(e.message)}</p>`); }
}

/* ----- Montrer quelque chose ----- */
async function m3Show(cur) {
  const V = m3S.V; if (!V) return; const n = ++m3S.load, same = m3S.cur?.key === cur.key; m3S.cur = cur;
  document.querySelectorAll(".m3-it").forEach((b) => b.classList.toggle("active", cur.key === (b.dataset.m3Id ? m3S.cat + b.dataset.m3Id : b.dataset.m3Item ? "i" + b.dataset.m3Item : "f" + m3S.files?.[b.dataset.m3File]?.path)));
  m3$("m3Title").innerHTML = `${esc(cur.name)}<div id="m3Lv"></div>`; if (/^i\d+$/.test(cur.key)) lvFill(m3$("m3Lv"), cur.key.slice(1)); m3Msg("Chargement…"); m3Extras(m3$("m3Extra"), null);
  try {
    const r = cur.gltf ? await cur.gltf(V) : await m3Load(V, cur.parts());
    if (n !== m3S.load || !m3$("m3Canvas")) return;
    if (!r || !r.meshes.length) throw new Error("Ce modèle n'est pas dans les fichiers du jeu.");
    if (cur.pair) m3Pair(r);
    if (r.build) {
      // On prépare les nouvelles textures, puis on retire l'ancien modèle
      V.clear(); await Promise.all(r.build.map(async ([i, p]) => { r.mats[i] = await m3Material(V, p); }));
      if (n !== m3S.load) return;
    }
    const fx = r.build ? await m3Lights(V, r) : []; if (n !== m3S.load) return fx.forEach((f) => f.end());
    V.set(r.meshes, r.mats, same, r.rig, fx); m3Extras(m3$("m3Extra"), V); m3Msg(cur.note || "");
  } catch (e) { if (n === m3S.load) { V.clear(); V.draw(); m3Msg(e.message, true); } }
}
// Arme en deux parties : on pose la seconde à côté de la première
function m3Pair({ meshes, lights }) {
  // Poings en gants : la lueur se place sur chaque main
  const gl = meshes.filter((m) => m.from === 1 && m.glove); if (gl.length) {
    const h = [1, -1].map((s) => { const c = [0, 0, 0]; let n = 0; for (const m of gl) for (let i = 0; i < m.pos.length; i += 3) if (m.pos[i] * s > 0) { n++; for (let j = 0; j < 3; j++) c[j] += m.pos[i + j]; } return c.map((v) => v / (n || 1)); });
    for (const m of meshes) if (m.from === 0) m.at = h[0]; if (lights?.[0]) { lights[0][3] = h[0]; lights.push([...lights[0].slice(0, 3), h[1]]); } return;
  }
  const box = (k) => { let a = 1e9, b = -1e9; for (const m of meshes) if (m.from === k) for (let i = 0; i < m.pos.length; i += 3) { a = Math.min(a, m.pos[i]); b = Math.max(b, m.pos[i]); } return [a, b]; };
  const A = box(0), B = box(1); if (B[0] > B[1] || A[0] > A[1]) return; const dx = A[1] - B[0] + Math.max(0.08, (A[1] - A[0]) * 0.25);
  for (const m of meshes) if (m.from === 1) m.at = [dx, 0, 0];
}
const m3ShowItem = (x) => m3Show(m3ItemCur(x));
const m3ItemCur = (x) => M3_SLOT[x.slot]
  ? ({ key: "i" + x.id, name: x.name, outfit: true, parts: () => m3Outfit([x], !M3_ACC.includes(M3_SLOT[x.slot])) })
  : ({ key: "i" + x.id, name: x.name, pair: !!x.sub, parts: () => [m3Weapon(x.main), ...(x.sub ? [m3Weapon(x.sub)] : [])] });
async function m3Mine() {
  m3Msg("Lecture de ta tenue sur le Lodestone…"); try { m3Show(await m3MineCur()); } catch (e) { m3Msg(e.message, true); }
}
async function m3MineCur() {
  const id = state.char?.id; if (!id) throw new Error("Choisis d'abord un personnage.");
  const g = await getJson(`/api/gear/${id}`), names = g.items.filter((x) => x.slot >= 2 && x.slot <= 12).map((x) => x.glamour || x.name).filter(Boolean).map((x) => x.replace(/[\uE000-\uF8FF]/g, "").trim());
  if (!names.length) throw new Error("Le Lodestone ne montre pas de tenue pour ce personnage.");
  // Les noms du Lodestone et du jeu n'ont pas toujours les mêmes espaces : on compare sans en tenir compte
  await obLoad(); const want = new Set(names.map(obNorm)), ids = obS.D.i.filter((x) => want.has(x.k)).map((x) => x[0]), done = new Set();
  const rows = ids.length ? (await getJson(`${XIV}/sheet/Item?rows=${ids.join(",")}&fields=Name,ModelMain,EquipSlotCategory@as(raw)&language=fr`)).rows : [];
  const found = rows.filter(({ fields: f }) => f.ModelMain && !done.has(f.Name) && done.add(f.Name)).map(({ fields: f }) => ({ main: f.ModelMain, slot: f["EquipSlotCategory@as(raw)"] }));
  if (!found.length) throw new Error("Les pièces de ta tenue n'ont pas été reconnues.");
  return { key: "mine", name: `Tenue de ${state.char.name}`, outfit: true, note: "Tenue sur un mannequin, sans tes teintures.", parts: () => m3Outfit(found, true) };
}
function m3Open(files) {
  const f = files.find((x) => /\.(glb|gltf)$/i.test(x.name)); if (!f) return m3Msg("Choisis un fichier .glb ou .gltf.", true);
  m3Show({ key: "o" + f.name + f.lastModified, name: f.name.replace(/\.\w+$/, ""), gltf: async (V) => { const b = await f.arrayBuffer(); V.clear(); return m3Gltf(V, b, async (u) => files.find((x) => x.name === u.split("/").pop())?.arrayBuffer()); } });
}
function m3OpenExport(x) {
  const get = async (p) => { const r = await fetch("/api/3d/export?p=" + encodeURIComponent(p)); return r.ok ? r.arrayBuffer() : null; };
  m3Show({ key: "f" + x.path, name: x.name, gltf: async (V) => { const b = await get(x.path); if (!b) throw new Error("Ce fichier n'existe plus."); V.clear(); return m3Gltf(V, b, (u) => get(x.path.replace(/[^/]*$/, "") + u)); } });
}

/* ----- Photo, vidéo, modèle ----- */
const m3Name = (ext) => `${(m3S.cur?.name || "modele").normalize("NFD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-").toLowerCase() || "modele"}.${ext}`;
function m3Save(blob, ext) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = m3Name(ext); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
async function m3Photo(V, w = 2560, h = 1440) {
  const c = V.gl.canvas; V.hold = true;
  try { c.width = w; c.height = h; V.draw(); return await new Promise((r) => c.toBlob(r, "image/png")); } finally { V.hold = false; V.size(); V.touch(); }
}
async function m3Video(V, ms = 8000) {
  const type = ["video/mp4;codecs=avc1.640028", "video/webm;codecs=vp9", "video/webm"].find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) throw new Error("Ce navigateur ne sait pas enregistrer de vidéo.");
  const c = V.gl.canvas, y0 = V.yaw, out = []; V.hold = true;
  try {
    c.width = 1920; c.height = 1080; const bg = V.bg || M3_BGS.sombre[1]; V.draw(bg);
    const st = c.captureStream(60), rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: 16e6 }); rec.ondataavailable = (e) => e.data.size && out.push(e.data);
    const end = new Promise((r) => { rec.onstop = r; }); rec.start(500); const t0 = performance.now();
    await new Promise((ok) => { const step = () => { const t = Math.min(1, (performance.now() - t0) / ms); V.yaw = y0 + t * Math.PI * 2; V.draw(bg); m3Msg(`Enregistrement… ${Math.round(t * 100)} %`); t < 1 && c.isConnected ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); });
    rec.stop(); await end; st.getTracks().forEach((t) => t.stop()); return { blob: new Blob(out, { type: type.split(";")[0] }), ext: type.includes("mp4") ? "mp4" : "webm" };
  } finally { V.yaw = y0; V.hold = false; V.size(); V.touch(); }
}

function bindModeles($tab) {
  const $c = m3$("m3Canvas"), $s = m3$("m3Stage");
  m3S.V?.end(); m3S.V = null; m3Tools(); m3List();
  const setBg = (k) => { m3S.bg = k; localStorage.setItem("m3Bg", k); $s.dataset.bg = k; if (m3S.V) { m3S.V.bg = M3_BGS[k][1]; m3S.V.touch(); } };
  const start = async () => {
    try {
      const r = await fetch("/api/3d/status"), j = await r.json(); if (!r.ok) throw new Error(j.error);
      if (!$c.isConnected) return; m3S.V = m3View($c); m3S.V.spin = m3S.spin; setBg(M3_BGS[m3S.bg] ? m3S.bg : "sombre");
      if (m3S.cur) return m3Show(m3S.cur);
      m3S.data ||= await getJson("/data/modeles.json"); const x = m3S.data.mounts.find((a) => a[0] === 1); if (!m3S.cur) m3ShowCreature("mounts", x);
    } catch (e) { m3Msg(e.message, true); $tab.querySelectorAll(".m3-bar button, .m3-bar input, .m3-bar select").forEach((b) => { b.disabled = true; }); }
  };
  start();
  m3$("m3Light").addEventListener("input", (e) => { if (m3S.V) { m3S.V.light = +e.target.value; m3S.V.touch(); } });
  m3$("m3Bg").addEventListener("change", (e) => setBg(e.target.value));
  $s.addEventListener("dragover", (e) => { e.preventDefault(); $s.classList.add("drop"); }); $s.addEventListener("dragleave", () => $s.classList.remove("drop"));
  $s.addEventListener("drop", (e) => { e.preventDefault(); $s.classList.remove("drop"); m3Open([...e.dataTransfer.files]); });
  $tab.querySelector(".m3").addEventListener("click", async (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset, V = m3S.V;
    if (d.m3Cat) { m3S.cat = d.m3Cat; m3S.q = ""; $tab.querySelectorAll("[data-m3-cat]").forEach((x) => x.classList.toggle("active", x === b)); m3Tools(); m3$("m3List").innerHTML = ""; m3$("m3List").scrollTop = 0; return m3List(); }
    if (d.m3 === "refresh") return m3List();
    if (!V) return;
    if (d.m3Id) return m3ShowCreature(m3S.cat, m3S.data[m3S.cat].find((x) => x[0] === +d.m3Id));
    if (d.m3Item) return m3ShowItem(m3S.items.find((x) => x.id === +d.m3Item));
    if (d.m3File) return m3OpenExport(m3S.files[d.m3File]);
    if (d.m3 === "mine") return m3Mine();
    if (d.m3 === "home") return V.home();
    if (d.m3 === "spin") { V.spin = m3S.spin = !m3S.spin; return b.setAttribute("aria-pressed", V.spin); }
    if (d.m3 === "full") return document.fullscreenElement ? document.exitFullscreen() : $s.requestFullscreen?.();
    if (!V.meshes.length || V.hold) return;
    b.disabled = true;
    try {
      if (d.m3 === "photo") m3Save(await m3Photo(V), "png");
      if (d.m3 === "video") { const v = await m3Video(V); m3Save(v.blob, v.ext); m3Msg(m3S.cur.note || ""); }
      if (d.m3 === "glb") { m3Msg("Préparation du fichier…"); m3Save(await m3Glb(V), "glb"); m3Msg(m3S.cur.note || ""); }
    } catch (x) { m3Msg(x.message, true); } finally { b.disabled = false; }
  });
}
const m3ShowCreature = (cat, x) => m3Show({ key: cat + x[0], name: x[1], parts: () => m3Creature(x) });
