/* ---------- Animations ----------
   Rien ne bouge tout seul : tout part d'un clic ou d'un survol. Si l'appareil demande moins d'animations, tout est coupé. */
const animOff = { get matches() { return rgCfg().anim === false || matchMedia("(prefers-reduced-motion: reduce)").matches; } };
const AN_PAGE = ".tab, [data-nav-go], [data-nav-home], [data-open-guide], [data-guide-go], [data-guide-list], [data-goto], [data-zone-guide]";
const AN_PART = ".pc, .rg-card, .coll-link, .seg button, [data-ba-tab]";
const AN_BLOCKS = ".pc, .rg-card, .gd-card, .kpi, .item, .guide-card, .coll-link, .panel, .notice, .seg, .toolbar, .coll-heading, .gd-theme > h2";
const AN_NAV = ".pc, .rg-card, .coll-link, .coll-heading, .coll-nav *";
const AN_EASE = "cubic-bezier(.2, .8, .25, 1)";
let anWant = null; // clic en attente : { kind, sel, until, played }

// Onde et étincelles à l'endroit du clic
function animBurst(x, y, n, colors = ["#ffdf94", "#d9b25f", "#fff"]) {
  if (animOff.matches) return;
  const box = document.createElement("div");
  box.className = "an-burst"; box.setAttribute("aria-hidden", "true");
  box.style.left = `${x}px`; box.style.top = `${y}px`;
  const ring = box.appendChild(document.createElement("i"));
  ring.className = "an-ring";
  ring.animate([{ transform: "translate(-50%, -50%) scale(.2)", opacity: .8 }, { transform: "translate(-50%, -50%) scale(1)", opacity: 0 }], { duration: 480, easing: "ease-out", fill: "forwards" });
  for (let i = 0; i < n; i++) {
    const s = box.appendChild(document.createElement("i")), a = (i / n) * 2 * Math.PI + Math.random() * .6, d = 26 + Math.random() * (n > 10 ? 70 : 26);
    s.className = "an-spark"; s.style.background = colors[i % colors.length];
    const at = (k, sc, drop = 0) => `translate(${Math.cos(a) * d * k}px, ${Math.sin(a) * d * k + drop}px) rotate(45deg) scale(${sc})`;
    s.animate([{ transform: at(.1, 1), opacity: 1 }, { transform: at(.8, .9), opacity: 1, offset: .5 }, { transform: at(1, 0, 14), opacity: 0 }], { duration: 460 + Math.random() * 260, easing: "ease-out", fill: "forwards" });
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 800);
}
// Les nombres des encadrés montent jusqu'à leur valeur. Si la page change le texte entre-temps, on n'y touche plus
function animCount(b) {
  const t = b.firstChild, m = t?.nodeType === 3 && t.data.match(/^(\d[\d\s]*)(.*)$/s), end = m && Number(m[1].replace(/\s/g, ""));
  if (!end || end < 3) return;
  const full = t.data, tail = m[1].match(/\s*$/)[0] + m[2], t0 = performance.now();
  let last = full;
  const step = (now) => {
    if (!t.isConnected || t.data !== last) return;
    const k = Math.min(1, Math.max(0, (now - t0) / 650));
    last = t.data = k < 1 ? num(Math.round(end * (1 - (1 - k) ** 3))) + tail : full;
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function animIn(root, kind) {
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight; };
  const modal = root.id === "modalBody", all = modal ? [...root.children] : [...root.querySelectorAll(AN_BLOCKS)];
  const list = all.filter((el) => (modal || ((kind === "page" || !el.matches(AN_NAV)) && !el.parentElement.closest(".panel, .kpi, .guide-card"))) && seen(el)).slice(0, 60);
  const gap = Math.min(28, 420 / (list.length || 1));
  list.forEach((el, i) => el.animate([{ opacity: 0, transform: "translateY(14px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 340, delay: i * gap, easing: AN_EASE, fill: "backwards" }));
  root.querySelectorAll(".bar > span").forEach((s) => { if (seen(s.parentElement)) s.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 700, delay: 120, easing: AN_EASE, fill: "backwards" }); });
  root.querySelectorAll(".kpi > b").forEach((b) => { if (seen(b)) animCount(b); });
}
// La page vient d'être redessinée : on anime une seule fois par clic, puis une fois de plus quand le chargement est fini
function animAfter(root) {
  const w = anWant;
  if (!w || performance.now() > w.until) { anWant = null; return; }
  const loading = !!root.querySelector(".loading");
  if (!w.played || !loading) animIn(root, w.played ? "part" : w.kind);
  if (!w.played && w.sel) root.parentElement?.querySelectorAll(w.sel).forEach((el) => el.animate([{ transform: "scale(.94)" }, { transform: "scale(1.035)", offset: .55 }, { transform: "none" }], { duration: 380, easing: "ease-out" }));
  if (loading) { w.played = true; w.until = performance.now() + 6000; } else anWant = null;
}
new MutationObserver((l) => {
  const tab = document.getElementById("tab");
  if (anWant && tab && l.some((m) => m.addedNodes.length && (m.target === tab || m.target.contains(tab)))) animAfter(tab);
}).observe($app, { childList: true, subtree: true });
new MutationObserver((l) => { if (anWant && l.some((m) => m.addedNodes.length)) animAfter($modalBody); }).observe($modalBody, { childList: true });

document.addEventListener("click", (e) => {
  anWant = null;
  if (animOff.matches) return;
  const el = e.target.closest?.("button, a, summary, .item, .guide-card, label, input[type=checkbox]");
  if (!el || el.disabled || el.matches("label:not(:has(input[type=checkbox]))")) return;
  const page = el.matches(AN_PAGE), part = !page && el.matches(AN_PART);
  if (page || part) {
    const d = [...el.attributes].find((a) => a.name.startsWith("data-"));
    anWant = { kind: page ? "page" : "part", sel: d && !el.matches("[data-nav-go], [data-nav-home], [data-open-guide], [data-guide-go], [data-goto]") ? `[${d.name}="${CSS.escape(d.value)}"]` : "", until: performance.now() + 1200 };
  }
  // Cocher une case fait un petit feu d'artifice ; un clic sur l'étiquette déclenche aussi celui de la case, on n'en garde qu'un
  const box = el.matches("label") ? null : el;
  if (!box) return;
  const r = el.getBoundingClientRect(), mouse = e.detail > 0 && (e.clientX || e.clientY), tick = el.matches("input");
  const [x, y] = mouse && !tick ? [e.clientX, e.clientY] : [r.left + r.width / 2, r.top + r.height / 2];
  if (tick) { if (el.checked) animBurst(x, y, 14, ["#6fd39a", "#ffdf94", "#7fc4ff"]); }
  else if (el.id === "manualBtn" && el.textContent.includes("I have it")) animBurst(x, y, 28, ["#6fd39a", "#ffdf94", "#7fc4ff", "#fff"]);
  else animBurst(x, y, page || part ? 8 : 0);
  if (el.matches("summary")) requestAnimationFrame(() => [...el.parentElement.children].forEach((c) => c !== el && el.parentElement.open && c.animate([{ opacity: 0, transform: "translateY(-8px)" }, { opacity: 1, transform: "none" }], { duration: 260, easing: AN_EASE })));
}, true);
