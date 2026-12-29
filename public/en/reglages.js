/* ---------- Paramètres : apparence, onglets, aperçu ----------
   Gardés sur cet appareil. Chargé en premier, pour que les couleurs soient bonnes dès l'ouverture. */
const RG_THEMES = { nuit: ["Night", "#0f1420", "#171e2e", "#1f2840", "#2a3552"], noir: ["Black", "#08090b", "#121418", "#1b1e24", "#2b2f38"], prune: ["Plum", "#150f1f", "#20182e", "#2c2140", "#3e3057"], foret: ["Forest", "#0c1613", "#14211d", "#1c2f29", "#2a443b"], braise: ["Ember", "#180f0e", "#241816", "#33221f", "#4a322d"] };
const RG_COLORS = { or: ["Gold", "#d9b25f"], azur: ["Blue", "#7fb8f0"], emeraude: ["Emerald", "#6fd39a"], rose: ["Pink", "#f09bb8"], amethyste: ["Amethyst", "#b79af0"], corail: ["Coral", "#f0957a"], argent: ["Silver", "#c3cbdc"] };
const RG_FONTS = { conte: ["Storybook", `"Palatino Linotype", "Book Antiqua", Palatino, Georgia, serif`], simple: ["Simple", `system-ui, "Segoe UI", sans-serif`], ronde: ["Rounded", `"Trebuchet MS", "Segoe UI", sans-serif`] };
const RG_SEC = [["soir", "What to do tonight?"], ["perso", "Your character"], ["semaine", "To do this week"], ["souhaits", "My wishlist"], ["objectifs", "Goals of the week"], ["compteurs", "My counters"], ["coll", "Collections"], ["news", "New in collections"], ["histo", "History"]];
const RG_DEF = { theme: "nuit", color: "or", font: "conte", size: 100, round: 12, anim: true, amb: true, start: "overview", order: [], off: [], secOff: [], bar: "droite" };
// Deux versions de l'appli : / en français, /en/ en anglais (refaite à partir de celle-ci). Le choix est relu au début de chaque page.
const RG_LANGS = [["fr", `Fran${"ç"}ais`], ["en", "English"]], RG_EN = /^\/en(\/|$)/.test(location.pathname);
const rgLang = (l) => { if ((l === "en") === RG_EN) return; localStorage.setItem("langue", l); location.replace(l === "en" ? "/en/" : "/"); };
const rgCfg = () => { let c = {}; try { c = JSON.parse(localStorage.getItem("reglages")) || {}; } catch {} return { ...RG_DEF, ...c }; };
const rgSave = (patch) => { localStorage.setItem("reglages", JSON.stringify({ ...rgCfg(), ...patch })); rgApply(); };
const rgColor = (c) => RG_COLORS[c]?.[1] || (/^#[0-9a-f]{6}$/i.test(c) ? c : RG_COLORS.or[1]);
// Texte sombre ou clair sur la couleur choisie, selon sa luminosité
const rgOn = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b > .2 ? "#1a1408" : "#ffffff"; };
function rgApply() {
  const c = rgCfg(), t = RG_THEMES[c.theme] || RG_THEMES.nuit, s = document.documentElement.style, col = rgColor(c.color);
  ["--bg", "--panel", "--panel-2", "--line"].forEach((k, i) => s.setProperty(k, t[i + 1]));
  s.setProperty("--gold", col); s.setProperty("--on-gold", rgOn(col)); s.setProperty("--title", (RG_FONTS[c.font] || RG_FONTS.conte)[1]); s.setProperty("--radius", c.round + "px"); s.setProperty("--zoom", c.size / 100);
  Object.assign(document.documentElement.dataset, { anim: c.anim ? "on" : "off", bar: c.bar, zoom: c.size === 100 ? "" : "on" });
  document.querySelector('meta[name="theme-color"]').content = t[1];
}
rgApply();
// Onglets dans l'ordre choisi, sans ceux qui sont cachés
const rgTabs = (all) => { const c = rgCfg(), at = (k) => { const i = c.order.indexOf(k); return i < 0 ? 99 : i; }; return all.map((x, i) => [x, i]).sort((a, b) => at(a[0][0]) - at(b[0][0]) || a[1] - b[1]).map(([x]) => x); };
// Une partie de l'aperçu : cachée, elle reste dans la page pour que ses réglages marchent toujours
const rgSec = (k, html) => rgCfg().secOff.includes(k) ? `<div hidden>${html}</div>` : html;

// Derrière la page : l'image du lieu affiché, floue, qui se fond dans la couleur du fond
let ambUrl = "";
function ambSet() {
  let $a = document.getElementById("amb"); if (!$a) { $a = document.createElement("div"); $a.id = "amb"; $a.setAttribute("aria-hidden", "true"); document.body.prepend($a); }
  const i = rgCfg().amb && document.querySelector("#app .hero-bg, #tab .gp-head > img, #tab .coll-heading img, #tab .pf-ban, #tab .nv-hero img, #tab .gd-pic, #tab .panel-ban"), url = i ? i.currentSrc || i.src : "";
  if (url === ambUrl) return; ambUrl = url;
  const old = [...$a.children]; old.forEach((x) => { x.style.opacity = 0; setTimeout(() => x.remove(), 900); });
  if (!url) return; const im = new Image(); im.alt = ""; im.onload = () => { if (ambUrl === url) requestAnimationFrame(() => { im.style.opacity = 1; }); }; im.src = url; $a.appendChild(im);
}

// Le personnage qui a créé l'appli : une étoile à côté de son nom, pour tout le monde
const AUTEUR = { id: "62931311", name: "Cheeki Breeki", world: "Lich" };
const starHtml = (id) => String(id) === AUTEUR.id ? `<span class="au-star" role="img" tabindex="0" aria-label="Creator of the app" title="Creator of the app"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z"/></svg></span>` : "";
const VERSION = "beta 1.2";
const creditsHtml = () => `<section class="panel au-cred"><h2>Credits</h2>
  <p>XIVStatisfy ${VERSION}, created by <a href="https://eu.finalfantasyxiv.com/lodestone/character/${AUTEUR.id}/" target="_blank" rel="noopener"><b>${AUTEUR.name} [${AUTEUR.world}]</b></a> ${starHtml(AUTEUR.id)}</p>
  <p class="muted small">With data from Teamcraft, wtfdig, ffxiv-huntmaps-maker and HuntHelper (MIT licence), the Lodestone, FFXIV Collect, FF Logs, XIVAPI and Universalis. Other sites are credited on the pages that use them.</p>
  <p class="muted small">Free, unofficial fan app. FINAL FANTASY XIV © SQUARE ENIX.</p></section>`;
function reglagesHtml() {
  const c = rgCfg(), sw = (attr, k, cur, l, bg) => `<button class="rg-sw" ${attr}="${k}" aria-pressed="${cur === k}"><i style="background:${bg}"></i>${l}</button>`;
  const seg = (k, cur, l) => `<div class="seg" role="group">${l.map(([v, n]) => `<button data-rg="${k}" data-v="${v}" class="${String(cur) === String(v) ? "active" : ""}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join("")}</div>`;
  const tabs = rgTabs(NAV_TABS), custom = c.color.startsWith("#");
  return `<div class="st-page"><h1 class="gd-h">Settings</h1><p class="muted">Kept on this device. Everything applies right away.</p>
    <section class="panel"><h2>Language (langue)</h2><div class="st-row"><span>App language</span>${seg("lang", RG_EN ? "en" : "fr", RG_LANGS)}</div></section>
    <section class="panel"><h2>Appearance</h2>
      <div class="st-row"><span>Background</span><div class="st-sws">${Object.entries(RG_THEMES).map(([k, t]) => sw("data-rg-theme", k, c.theme, t[0], `linear-gradient(135deg, ${t[1]} 50%, ${t[3]} 50%)`)).join("")}</div></div>
      <div class="st-row"><span>Color</span><div class="st-sws">${Object.entries(RG_COLORS).map(([k, t]) => sw("data-rg-color", k, c.color, t[0], t[1])).join("")}<label class="rg-sw${custom ? " on" : ""}"><input type="color" id="rgPick" value="${rgColor(c.color)}" aria-label="Choose my color">My own</label></div></div>
      <div class="st-row"><span>Titles</span>${seg("font", c.font, Object.entries(RG_FONTS).map(([k, f]) => [k, f[0]]))}</div>
      <div class="st-row"><span>Text size</span>${seg("size", c.size, [[90, "Small"], [100, "Normal"], [112, "Large"], [125, "Very large"]])}</div>
      <div class="st-row"><span>Frame corners</span>${seg("round", c.round, [[2, "Square"], [12, "Rounded"], [20, "Very round"]])}</div>
      <div class="st-row"><span>Animations</span>${seg("anim", c.anim, [[true, "Yes"], [false, "No"]])}</div>
      <div class="st-row"><span>Picture behind the page</span>${seg("amb", c.amb, [[true, "Yes"], [false, "No"]])}</div>
    </section>
    <section class="panel"><h2>Navigation</h2>
      <div class="st-row"><label for="rgStart">On opening</label><select id="rgStart">${tabs.map(([k, l]) => `<option value="${k}" ${c.start === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>
      <div class="st-row"><span>Back and Top buttons</span>${seg("bar", c.bar, [["droite", "On the right"], ["gauche", "On the left"], ["non", "Hidden"]])}</div>
      <div class="st-row top"><span>Tabs</span><ul class="st-tabs">${tabs.map(([k, l], i) => `<li><label><input type="checkbox" data-rg-tab="${k}" ${c.off.includes(k) ? "" : "checked"}> ${l}</label><button class="ghost small" data-rg-up="${k}" ${i ? "" : "disabled"} aria-label="Move ${l} forward">↑</button><button class="ghost small" data-rg-down="${k}" ${i < tabs.length - 1 ? "" : "disabled"} aria-label="Move ${l} back">↓</button></li>`).join("")}</ul></div>
      <p class="muted small">A hidden tab can still be reached through search.</p>
    </section>
    <section class="panel"><h2>What Overview shows</h2><div class="st-checks">${RG_SEC.map(([k, l]) => `<label><input type="checkbox" data-rg-sec="${k}" ${c.secOff.includes(k) ? "" : "checked"}> ${l}</label>`).join("")}</div></section>
    <section class="panel"><h2>Voice and alerts</h2><p>${alBtn()} ${muteBtn()}</p></section>
    ${soAccountHtml()}
    <p><button class="ghost" id="rgReset">Restore the original look</button></p>
    ${creditsHtml()}</div>`;
}
function bindReglages($t) {
  const again = () => { navTabsHtml(); renderTab(); }, set = (p) => { rgSave(p); again(); };
  bindAlBtn($t); $t.querySelector("[data-tool-mute]").addEventListener("click", () => { localStorage.setItem("toolMute", localStorage.getItem("toolMute") === "1" ? "0" : "1"); renderTab(); });
  $t.querySelector(".st-page").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.rgTheme) set({ theme: d.rgTheme }); else if (d.rgColor) set({ color: d.rgColor });
    else if (d.rg === "lang") rgLang(d.v);
    else if (d.rg) set({ [d.rg]: d.v === "true" ? true : d.v === "false" ? false : isNaN(d.v) ? d.v : +d.v });
    else if (d.rgUp || d.rgDown) { const l = rgTabs(NAV_TABS).map(([k]) => k), i = l.indexOf(d.rgUp || d.rgDown), j = i + (d.rgUp ? -1 : 1); [l[i], l[j]] = [l[j], l[i]]; set({ order: l }); }
    else if (b.id === "rgReset") { localStorage.removeItem("reglages"); rgApply(); again(); }
  });
  $t.querySelector("#rgPick").addEventListener("change", (e) => set({ color: e.target.value }));
  $t.querySelector("#rgStart").addEventListener("change", (e) => set({ start: e.target.value }));
  const flip = (k, v, on) => { const l = rgCfg()[k].filter((x) => x !== v); return { [k]: on ? l : [...l, v] }; };
  $t.querySelectorAll("[data-rg-tab]").forEach((i) => i.addEventListener("change", () => { if (!i.checked && rgCfg().off.length >= NAV_TABS.length - 1) { i.checked = true; return; } set(flip("off", i.dataset.rgTab, i.checked)); }));
  $t.querySelectorAll("[data-rg-sec]").forEach((i) => i.addEventListener("change", () => rgSave(flip("secOff", i.dataset.rgSec, i.checked))));
  soBindAccount($t);
}
