/* ---------- La 3D dans les fiches : montures, mascottes, coiffures, lunettes, accessoires, bardes, reliques, objets et tenue du perso ----------
   Même moteur que la page « Modèles 3D ». Sans le jeu sur ce PC (ou depuis un autre appareil), les fiches gardent simplement leurs images. */
// Numéro d'image de looks.js (peuple et sexe) -> squelette du jeu
const A3_RACE = ["0101", "0201", "0301", "0401", "0501", "0601", "1101", "1201", "0701", "0801", "0901", "1001", "1301", "1401", "1501", "1601", "1701", "1801"];
const A3_COLLS = ["mounts", "minions", "hairstyles", "facewear", "fashions", "bardings", "relics"];
let a3Ok = null, a3Data = null;
const a3Ready = () => a3Ok ||= fetch("/api/3d/status").then((r) => r.ok, () => false);
const a3Load = () => a3Data ||= getJson("/data/apercus3d.json").catch((e) => { a3Data = null; throw e; });
const a3Pref = () => localStorage.getItem("a3Mode") !== "img";
const a3Face = (r) => ({ face: true, mdl: ["0001", "0101"].map((f) => `chara/human/c${r}/obj/face/f${f}/model/c${r}f${f}_fac.mdl`) });
// Objet du jeu avec un modèle -> de quoi l'afficher
const a3Item = (id, name, f) => { const x = { id, name, main: f?.ModelMain, sub: f?.ModelSub, slot: f?.["EquipSlotCategory@as(raw)"] }; return x.main && (M3_SLOT[x.slot] || [1, 2, 13].includes(x.slot)) ? m3ItemCur(x) : null; };

/* Un lecteur : <div> à remplir, puis show(modèle). Il se ferme tout seul quand il quitte la page. */
function a3Stage(cls = "") {
  const $e = document.createElement("div"); $e.className = "a3 " + cls;
  const spin = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  $e.innerHTML = `<div class="m3-stage a3-stage"><canvas tabindex="0" aria-label="Modèle 3D : flèches pour tourner, plus et moins pour zoomer"></canvas><div class="m3-msg" role="status">Chargement du modèle…</div></div>
    <div class="a3-bar"><button class="ghost small" data-a3="spin" aria-pressed="${spin}">Rotation</button><button class="ghost small" data-a3="home">Recentrer</button><button class="ghost small" data-a3="full">Plein écran</button><button class="ghost small" data-a3="page">Photo et vidéo</button><span class="m3-extra"></span></div>`;
  const $c = $e.querySelector("canvas"), $s = $e.querySelector(".m3-stage"), $m = $e.querySelector(".m3-msg"); let V = null, n = 0, cur = null;
  $c.dataset.mini = "1"; // la molette ne zoome qu'après un clic, pour ne pas bloquer le défilement de la page
  const msg = (t, err) => { $m.textContent = t || ""; $m.classList.toggle("err", !!err); };
  $e.addEventListener("click", (e) => {
    const k = e.target.closest("[data-a3]")?.dataset.a3; if (!k || !V) return;
    if (k === "spin") { V.spin = !V.spin; e.target.setAttribute("aria-pressed", V.spin); }
    if (k === "home") V.home();
    if (k === "full") document.fullscreenElement ? document.exitFullscreen() : $s.requestFullscreen?.();
    if (k === "page" && cur) { m3S.cur = cur; if (cur.cat) { m3S.cat = cur.cat; m3S.q = cur.cat === "files" ? "" : cur.name; } if (!$modal.classList.contains("hidden")) $modal.querySelector(".modal__close")?.click(); guideGo("tool:modeles"); }
  });
  return { el: $e, msg, get V() { return V; }, hold(h) { if (V) { V.hold = h; if (!h) V.touch(); } }, async show(c) {
    const k = ++n; cur = c; msg("Chargement du modèle…");
    try {
      if (!V) { V = m3View($c); V.spin = spin; }
      const r = await m3Load(V, c.parts()); if (k !== n) return true;
      if (!r?.meshes.length) throw new Error("Ce modèle n'est pas dans les fichiers du jeu.");
      if (c.pair) m3Pair(r); V.clear();
      await Promise.all(r.build.map(async ([i, p]) => { r.mats[i] = await m3Material(V, p); })); if (k !== n) return true;
      const fx = await m3Lights(V, r); if (k !== n) { fx.forEach((f) => f.end()); return true; }
      V.set(r.meshes, r.mats, false, r.rig, fx); m3Extras($e.querySelector(".m3-extra"), V); msg(c.note || ""); return true;
    } catch (e) { if (k === n) { V?.clear(); msg(e.message, true); } return false; }
  } };
}

/* ----- Fiches des collections ----- */
const a3BoxHtml = (coll) => A3_COLLS.includes(coll) ? `<div id="a3Box" class="hidden"></div>` : "";
async function a3Cur(i, coll, look) {
  if (coll === "mounts" || coll === "minions") { m3S.data ||= await getJson("/data/modeles.json"); const x = m3S.data[coll].find((a) => a[0] === +i.id); return x && { key: coll + x[0], cat: coll, name: x[1], parts: () => m3Creature(x) }; }
  if (coll === "relics") { const r = await getJson(`${XIV}/sheet/Item/${i.id}?language=fr&fields=ModelMain,ModelSub,EquipSlotCategory@as(raw)`), c = a3Item(i.id, i.name, r.fields); return c && { ...c, cat: c.outfit ? "tenues" : "armes" }; }
  const D = await a3Load(), files = (c) => ({ cat: "files", name: i.name, key: coll + i.id + (look?.[0] || ""), ...c });
  if (coll === "fashions") { const f = D.fash[i.id]; return f && files({ parts: () => m3Creature([0, 0, 0, ...f]) }); }
  if (coll === "bardings") {
    const b = D.bard[i.id]; if (!b) return null; // les parties sans barde montrent le chocobo nu
    return files({ parts: () => [["met", b[0], 0], ["top", b[1], 1], ["sho", b[2], 4]].map(([s, v, part]) => { const e = m3Id(v % 65536 || 1); return { mdl: [`chara/demihuman/d0001/obj/equipment/e${e}/model/d0001e${e}_${s}.mdl`], imc: `chara/demihuman/d0001/obj/equipment/e${e}/e${e}.imc`, variant: Math.floor(v / 65536) || 1, part }; }) });
  }
  if (coll === "facewear") { const v = D.wear[look?.[0]]; return v ? files({ parts: () => [m3Piece(v % 65536, Math.floor(v / 65536) || 1, "met"), a3Face(m3Sexe() === "f" ? "0201" : "0101")] }) : null; }
  if (coll === "hairstyles") {
    const h = D.hair[look?.[0]], r = A3_RACE[look?.[2]]; if (h == null || !r) return null; const n = m3Id(h);
    return files({ note: "Couleur d'exemple, sur un visage de mannequin.", parts: () => [{ hair: true, mdl: [`chara/human/c${r}/obj/hair/h${n}/model/c${r}h${n}_hir.mdl`] }, a3Face(r)] });
  }
  return null;
}
async function a3Fill(i, coll) {
  const $b = document.getElementById("a3Box"); if (!$b || !await a3Ready() || !$b.isConnected) return;
  const $l = document.getElementById("lookBox"), late = coll === "hairstyles" || coll === "facewear"; // là, le modèle suit l'image choisie
  let look = $l?._look, c = late && !look ? null : await a3Cur(i, coll, look).catch(() => null);
  if (late && !c && !look) { await new Promise((r) => { $l?.addEventListener("look", r, { once: true }); setTimeout(r, 6000); }); look = $l?._look; c = look && await a3Cur(i, coll, look).catch(() => null); }
  if (!c || !$b.isConnected) return;
  $b.innerHTML = `<div class="seg a3-seg" role="group" aria-label="Aperçu"><button data-a3-mode="3d">3D</button><button data-a3-mode="img">Image</button></div>`; $b.classList.remove("hidden");
  const S = a3Stage(); $b.append(S.el); let shown = false;
  const mode = async (m3) => {
    $b.querySelectorAll("[data-a3-mode]").forEach((b) => { const on = (b.dataset.a3Mode === "3d") === m3; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on); });
    S.el.classList.toggle("hidden", !m3); $l?.classList.toggle("a3-on", m3); S.hold(!m3);
    if (m3 && !shown) { shown = true; if (!await S.show(c)) { $b.classList.add("hidden"); $l?.classList.remove("a3-on"); } }
  };
  $b.querySelectorAll("[data-a3-mode]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("a3Mode", b.dataset.a3Mode); mode(b.dataset.a3Mode === "3d"); }));
  if (late) $l?.addEventListener("look", async () => {
    const x = await a3Cur(i, coll, $l._look).catch(() => null); if (!$b.isConnected) return;
    if (!x) { S.msg("Pas de modèle pour ce choix.", true); return; } c = x; shown = false; if ($l.classList.contains("a3-on")) mode(true);
  });
  mode(a3Pref());
}

/* ----- Fiche d'un objet : le lecteur est gardé quand la fiche se redessine ----- */
const a3Obj = { id: 0, S: null };
async function a3Objet($slot, id, name, f) {
  if (!$slot) return; const lost = a3Obj.S?.V?.gl.isContextLost(); // fermé quand on a quitté la page
  if (a3Obj.id === id && !lost) { if (a3Obj.S) $slot.append(a3Obj.S.el); return; }
  if (!f) return; let c = a3Item(id, name, f); const a = f.ItemAction?.fields, k = a && { 1322: "mounts", 853: "minions", 20086: "fashions" }[a["Action@as(raw)"]];
  a3Obj.id = id; a3Obj.S = null; if (!c && !k || !await a3Ready() || obS.cur !== id) return;
  c = c ? { ...c, cat: c.outfit ? "tenues" : "armes" } : await a3Cur({ id: a.Data[0], name }, k).catch(() => null); if (!c || a3Obj.id !== id) return;
  const S = a3Obj.S = a3Stage("a3-obj"); document.getElementById("ob3d")?.append(S.el);
  if (!await S.show(c)) { S.el.remove(); if (a3Obj.S === S) a3Obj.S = null; }
}

/* ----- Onglet Aperçu : portrait ou tenue en 3D ----- */
const a3Ov = { id: 0, S: null };
const a3OvHtml = () => `<div class="seg a3-seg hidden" id="a3Ov" role="group" aria-label="Aperçu du personnage"><button data-a3-ov="img">Portrait</button><button data-a3-ov="3d">Tenue en 3D</button></div><div id="a3OvBox"></div>`;
async function a3Overview() {
  const $o = document.getElementById("a3Ov"), id = state.char?.id; if (!$o || !await a3Ready() || !$o.isConnected) return; $o.classList.remove("hidden");
  const mode = async (on) => {
    const $p = document.querySelector(".ov-info .portrait"), $x = document.getElementById("a3OvBox"); if (!$x) return;
    $o.querySelectorAll("button").forEach((b) => { const a = (b.dataset.a3Ov === "3d") === on; b.classList.toggle("active", a); b.setAttribute("aria-pressed", a); });
    $p?.classList.toggle("hidden", on); if (!on) return $x.replaceChildren();
    if (a3Ov.id === id && a3Ov.S?.V && !a3Ov.S.V.gl.isContextLost()) return $x.replaceChildren(a3Ov.S.el);
    const S = a3Ov.S = a3Stage("a3-perso"); a3Ov.id = id; $x.replaceChildren(S.el); S.msg("Lecture de ta tenue sur le Lodestone…");
    try { const c = await m3MineCur(); if (a3Ov.S === S) S.show({ ...c, cat: "tenues" }); } catch (e) { S.msg(e.message, true); a3Ov.id = 0; }
  };
  $o.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("a3Ov", b.dataset.a3Ov); mode(b.dataset.a3Ov === "3d"); }));
  mode(localStorage.getItem("a3Ov") === "3d");
}
