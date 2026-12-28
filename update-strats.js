// Récupère les fiches de strats de wtfdig.info (projet open source, licence MIT : github.com/mczub/wtfdig)
// et les convertit en JSON pour l'appli : public/strats/<combat>.json + public/strats/index.json
// Les fichiers sont LUS comme des données (petit analyseur maison) : aucun code téléchargé n'est exécuté.
// Utilisation : node update-strats.js
const fs = require("fs");
const path = require("path");

const REPO = "mczub/wtfdig";
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`;
const OUT = path.join(__dirname, "public", "strats");
const SITE = "https://wtfdig.info/";

// Équivalents des fonctions utilitaires de wtfdig (masque = zone en surbrillance sur le schéma)
const SLOTS = [["Tank", 1, "MT"], ["Tank", 2, "OT"], ["Healer", 1, "H1"], ["Healer", 2, "H2"],
  ["Melee", 1, "M1"], ["Melee", 2, "M2"], ["Ranged", 1, "R1"], ["Ranged", 2, "R2"]];
const helpers = {
  getCircleMaskUrl: (x, y, r) => ({ type: "circle", circles: [[x, y, r]] }),
  getCircleMask: (x, y, r) => ({ type: "circle", circles: [[x, y, r]] }),
  spotlight: (x, y, r) => ({ type: "circle", circles: [[x, y, r]] }),
  getMultiCircleMaskUrl: (...c) => ({ type: "circle", circles: c }),
  getRectMaskUrl: (x1, x2, y1, y2) => ({ type: "rect", x1, x2, y1, y2 }),
  getStringObject(rec, mech, prop, role) {
    const o = {};
    for (const [k, s] of Object.entries(rec || {})) o[k] = (role ? s?.[mech]?.[role]?.[prop] : s?.[mech]?.[prop]) || "";
    return o;
  },
  getStratArray: (rec, mech) => SLOTS.map(([role, party, k]) => ({
    role, party,
    description: helpers.getStringObject(rec, mech, "description", k),
    imageUrl: helpers.getStringObject(rec, mech, "imageUrl", k),
    mask: helpers.getStringObject(rec, mech, "mask", k),
  })),
};

/* ---------- Analyseur de littéraux (objets, tableaux, textes, nombres) ---------- */
function parseFile(src) {
  const decls = {}; // nom -> position de la valeur
  const re = /(?:^|\n)\s*(?:export\s+)?const\s+(\w+)\s*(?::\s*[^=\n]+)?=\s*/g;
  let m;
  while ((m = re.exec(src))) decls[m[1]] = m.index + m[0].length;
  const cache = {};
  const resolving = new Set();
  const lookup = (name) => {
    if (name in cache) return cache[name];
    if (!(name in decls) || resolving.has(name)) return null;
    resolving.add(name);
    try { cache[name] = new P(src, decls[name], lookup).value(); } catch { cache[name] = null; }
    resolving.delete(name);
    return cache[name];
  };
  return { names: Object.keys(decls), get: lookup };
}

class P {
  constructor(s, i, lookup) { this.s = s; this.i = i; this.lookup = lookup; }
  ws() {
    for (;;) {
      const r = /^(\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)/.exec(this.s.slice(this.i, this.i + 2000));
      if (!r) return;
      this.i += r[0].length;
    }
  }
  peek() { this.ws(); return this.s[this.i]; }
  eat(c) { if (this.peek() !== c) throw new Error(`attendu ${c} à ${this.i}`); this.i++; }
  value() {
    let v = this.primary();
    for (;;) { // suffixes : .prop, [i], as Type, satisfies Type
      const c = this.peek();
      if (c === "." && this.s[this.i + 1] !== ".") { this.i++; const id = this.ident(); v = v?.[id] ?? null; continue; }
      const kw = /^(as|satisfies)\s+[\w.<>\[\]|' ]+?(?=[,;\)\]\}\n])/.exec(this.s.slice(this.i));
      if (kw) { this.i += kw[0].length; continue; }
      return v;
    }
  }
  ident() { this.ws(); const r = /^[A-Za-z_$][\w$]*/.exec(this.s.slice(this.i)); if (!r) throw new Error(`nom attendu à ${this.i}`); this.i += r[0].length; return r[0]; }
  primary() {
    const c = this.peek();
    if (c === "{") return this.object();
    if (c === "[") return this.array();
    if (c === "'" || c === '"') return this.string(c);
    if (c === "`") return this.template();
    if (c === "(") { this.i++; const v = this.value(); this.eat(")"); return v; }
    const num = /^-?\d*\.?\d+(e-?\d+)?/i.exec(this.s.slice(this.i));
    if (num) { this.i += num[0].length; return Number(num[0]); }
    const id = this.ident();
    if (id === "true") return true;
    if (id === "false") return false;
    if (id === "null" || id === "undefined") return null;
    if (this.peek() === "(") { // appel : seulement nos équivalents des fonctions wtfdig
      this.i++;
      const args = [];
      while (this.peek() !== ")") { args.push(this.value()); if (this.peek() === ",") this.i++; }
      this.i++;
      return helpers[id] ? helpers[id](...args) : null;
    }
    return this.lookup(id);
  }
  string(q) {
    let out = "";
    this.i++;
    while (this.s[this.i] !== q) {
      if (this.s[this.i] === "\\") {
        const n = this.s[++this.i];
        out += n === "n" ? "\n" : n === "t" ? "\t" : n;
      } else out += this.s[this.i];
      this.i++;
    }
    this.i++;
    return out;
  }
  template() {
    let out = "";
    this.i++;
    while (this.s[this.i] !== "`") {
      if (this.s[this.i] === "\\") { const n = this.s[++this.i]; out += n === "n" ? "\n" : n; this.i++; continue; }
      if (this.s[this.i] === "$" && this.s[this.i + 1] === "{") {
        this.i += 2; const v = this.value(); this.eat("}"); out += v ?? ""; continue;
      }
      out += this.s[this.i++];
    }
    this.i++;
    return out;
  }
  array() {
    this.eat("[");
    const out = [];
    while (this.peek() !== "]") {
      if (this.s.startsWith("...", this.i)) { this.i += 3; const v = this.value(); if (Array.isArray(v)) out.push(...v); }
      else out.push(this.value());
      if (this.peek() === ",") this.i++;
    }
    this.i++;
    return out;
  }
  object() {
    this.eat("{");
    const out = {};
    while (this.peek() !== "}") {
      if (this.s.startsWith("...", this.i)) { this.i += 3; const v = this.value(); if (v && typeof v === "object") Object.assign(out, v); }
      else {
        const c = this.peek();
        const key = c === "'" || c === '"' ? this.string(c) : /\d/.test(c) ? String(this.primary()) : this.ident();
        if (this.peek() === ":") { this.i++; out[key] = this.value(); }
        else out[key] = this.lookup(key); // raccourci { toxic }
      }
      if (this.peek() === ",") this.i++;
    }
    this.i++;
    return out;
  }
}

// Résout les chemins d'images relatifs vers le site wtfdig
function fixUrls(v, dir) {
  if (typeof v === "string") return /^\.\/|^\/(?!\/)/.test(v) && /\.(webp|png|jpe?g|gif|svg)$/i.test(v)
    ? SITE + (v.startsWith("/") ? v.slice(1) : `${dir.split("/")[0]}/${v.slice(2)}`) : v; // relatif au dossier parent de la page
  if (Array.isArray(v)) return v.map((x) => fixUrls(x, dir));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fixUrls(x, dir)]));
  return v;
}

async function main() {
  const tree = await (await fetch(`https://api.github.com/repos/${REPO}/git/trees/main?recursive=1`)).json();
  const files = tree.tree.map((t) => t.path).filter((p) => /^src\/routes\/(\d+|ultimates)\/[^/]+\/data\.ts$/.test(p));
  fs.mkdirSync(OUT, { recursive: true });
  const index = [];
  for (const f of files) {
    const dir = f.replace(/^src\/routes\//, "").replace(/\/data\.ts$/, ""); // ex. 74/m9s
    try {
      const file = parseFile(await (await fetch(RAW + f)).text());
      const cfgName = file.names.find((n) => /FightConfig$/.test(n));
      const config = cfgName && file.get(cfgName);
      if (!config) throw new Error("pas de FightConfig");
      const listName = file.names.find((n) => /Strats$/.test(n) && Array.isArray(file.get(n)));
      const strats = (listName ? file.get(listName) : []).filter(Boolean);
      const key = config.fightKey || dir.split("/").pop();
      const data = fixUrls({
        key, dir, url: SITE + dir,
        title: config.title, abbr: config.abbreviatedTitle, subtitle: config.subtitle,
        stratLabels: Object.fromEntries(Object.entries(config.strats || {}).map(([k, v]) => [k, v?.label || k])),
        defaultStrat: config.defaultStratName,
        timeline: (config.timeline || []).filter(Boolean).map((t) => ({ name: t.mechName, type: t.mechType, ms: t.startTimeMs })),
        strats: strats.map((s) => ({ name: s.stratName, links: s.stratUrl, description: s.description, notes: s.notes, phases: s.strats || [] })),
      }, dir);
      fs.writeFileSync(path.join(OUT, `${key}.json`), JSON.stringify(data));
      index.push({ key, dir, title: config.title, abbr: config.abbreviatedTitle, subtitle: config.subtitle });
      console.log("ok   ", dir, "-", config.title, `(${data.timeline.length} étapes, ${data.strats.length} strat(s), ${data.strats.reduce((n, s) => n + s.phases.length, 0)} phases)`);
    } catch (e) {
      console.log("raté ", dir, "-", e.message.split("\n")[0]);
    }
  }
  fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify({ updated: new Date().toISOString(), fights: index }, null, 1));
  console.log(`\n${index.length} combat(s) enregistrés dans public/strats`);
}
main();
