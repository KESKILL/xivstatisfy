/* Niveau de joueur : calculé par le serveur à partir de données publiques (Lodestone, FFXIV Collect, FF Logs).
   Personne ne peut donc gonfler son niveau depuis sa page. Même calcul pour toi et pour tes amis. */
const CAP = 100; // niveau maximum d'un job
const COLL = [["mounts", "Montures", 40], ["minions", "Mascottes", 15], ["hairstyles", "Coiffures", 20], ["emotes", "Émotes", 20], ["orchestrions", "Orchestrions", 5], ["frames", "Cadres de portrait", 10],
  ["spells", "Sorts de Mage bleu", 10], ["beasts", "Bêtes du Dresseur", 20], ["bardings", "Bardes de chocobo", 15], ["fashions", "Accessoires de mode", 20], ["facewear", "Lunettes", 10], ["cards", "Cartes Triple Triad", 5], ["relics", "Reliques", 30]];
// Type de combat : [nom, XP pour la première victoire, XP par victoire (10 comptées au plus), XP par point de score]
const KIND = { ultimate: ["Fatals", 3000, 60, 10], savage: ["Raids sadiques", 700, 20, 4], chaotic: ["Raids chaotiques", 700, 20, 4], field: ["Raids d'exploration", 500, 20, 2], extreme: ["Défis extrêmes", 250, 10, 2] };
const step = (l) => 18 * (l - 1) ** 2; // XP totale pour atteindre le niveau l
const TITLES = [[1, "Nouveau venu"], [10, "Aventurier"], [20, "Aventurier confirmé"], [30, "Baroudeur"], [40, "Vétéran"], [50, "Champion"], [60, "Héros"], [70, "Héros d'Éorzéa"], [80, "Gardien de l'étoile"], [90, "Guerrier de la Lumière"], [100, "Légende vivante"]];
const kindOf = (z) => /Ultimate|Dancing Mad|Futures Rewritten|Omega Protocol|Dragonsong|Weapon's Refrain|Unending Coil/i.test(z.name) ? "ultimate" : /Chaotic/i.test(z.name) ? "chaotic" : /Forked Tower|Delubrum/i.test(z.name) ? "field"
  : /Extreme/i.test(z.name) ? "extreme" : /Savage/i.test(z.name) || (z.difficulties.some((d) => d.id === 101) && !/Deep/i.test(z.name)) ? "savage" : "";

const fs = require("fs");
module.exports = ({ character, collect, gql, logsCharacter, logsZones, file }) => {
  const cache = new Map(), TTL = 6 * 3600e3, DAY = 864e5;
  /* ----- Combats : FF Logs limite les lectures par heure, et la page Combats s'en sert aussi. On lit donc une zone à la fois, sans se presser,
     et on garde le résultat : un jour pour les combats du moment, un mois pour les anciens. ----- */
  let store = {}; if (file) try { store = JSON.parse(fs.readFileSync(file, "utf8")); } catch {}
  const queue = [], GAP = 12e3, PER_HOUR = 30; let busy = null, pauseUntil = 0, spent = [];
  const keep = () => { if (file) try { fs.mkdirSync(require("path").dirname(file), { recursive: true }); fs.writeFileSync(file + ".tmp", JSON.stringify(store)); fs.renameSync(file + ".tmp", file); } catch (e) { console.error("Combats non enregistrés :", e.message); } };
  const rank = { ultimate: 0, savage: 1, chaotic: 2, field: 3, extreme: 4 };
  async function zones() { return (await logsZones()).flatMap((e) => e.zones.map((z) => ({ ...z, exp: e.id, kind: kindOf(z) }))).filter((z) => z.kind).sort((a, b) => b.exp - a.exp || rank[a.kind] - rank[b.kind]); }
  async function work() {
    busy = null; spent = spent.filter((t) => Date.now() - t < 3600e3);
    if (!queue.length) return;
    if (Date.now() < pauseUntil || spent.length >= PER_HOUR) { busy = setTimeout(work, 60e3); busy.unref?.(); return; }
    const { id, z } = queue.shift(), s = store[id];
    try {
      spent.push(Date.now());
      const r = (await gql(`query($id: Int!) { characterData { character(id: $id) { z: zoneRankings(zoneID: ${z.id}, difficulty: ${z.difficulties.some((d) => d.id === 101) ? 101 : 100}, metric: rdps) } } }`, { id: s.ff }, 0)).characterData.character;
      s.z[z.id] = { t: Date.now(), l: (r?.z?.rankings || []).filter((x) => x.totalKills).map((x) => ({ enc: x.encounter.id, name: x.encounter.name, zone: z.name, kind: z.kind, kills: x.totalKills, pct: typeof x.rankPercent === "number" ? Math.floor(x.rankPercent) : 0, spec: x.bestSpec || x.spec || "" })) };
      keep();
    } catch (e) { queue.unshift({ id, z }); pauseUntil = Date.now() + (/limite|429/.test(e.message) ? 65 : 5) * 60e3; }
    busy = setTimeout(work, GAP); busy.unref?.();
  }
  async function fights(id) {
    const zs = await zones();
    if (!store[id]) { const c = await logsCharacter(id); store[id] = { ff: c.id, z: {} }; keep(); }
    const s = store[id], todo = zs.filter((z) => Date.now() - (s.z[z.id]?.t || 0) > (z.frozen ? 30 : 1) * DAY);
    if (queue.length < 400) for (const z of todo) if (!queue.some((q) => q.id === id && q.z.id === z.id)) queue.push({ id, z });
    if (!busy && queue.length) { busy = setTimeout(work, 500); busy.unref?.(); }
    // Un même fatal existe dans plusieurs extensions sur FF Logs : une seule ligne, avec le meilleur score
    const best = new Map();
    for (const f of Object.values(s.z).flatMap((x) => x.l)) { const k = f.kind + ":" + f.name, o = best.get(k); best.set(k, o ? { ...(f.pct > o.pct ? f : o), kills: Math.max(f.kills, o.kills) } : f); }
    return { list: [...best.values()], left: zs.filter((z) => !s.z[z.id]).length, of: zs.length };
  }
  async function compute(id) {
    let logs = "ok", left = 0, of = 0;
    const [char, coll, fl] = await Promise.all([character(id), collect(id).then((c) => c || null, () => null),
      fights(id).then((f) => { left = f.left; of = f.of; if (left) logs = "partial"; return f.list; }).catch((e) => { logs = e.code === "no_logs" ? "none" : e.code === "not_configured" ? "off" : "error"; return []; })]);
    const jobs = char.roles.flatMap((r) => r.jobs), parts = [];
    const levels = jobs.reduce((s, j) => s + j.level, 0), maxed = jobs.filter((j) => j.level >= CAP).length;
    parts.push({ k: "jobs", label: "Jobs", xp: levels * 10 + maxed * 250, rows: [[`${levels} niveaux gagnés`, levels * 10], [`${maxed} job${maxed > 1 ? "s" : ""} au niveau ${CAP}`, maxed * 250]] });
    const cr = COLL.map(([k, l, w]) => [k, l, coll?.[k]?.count || 0, w]).filter((x) => x[2]);
    parts.push({ k: "coll", label: "Collections", xp: cr.reduce((s, x) => s + x[2] * x[3], 0), rows: cr.map((x) => [`${x[2]} ${x[1].toLowerCase()}`, x[2] * x[3]]) });
    const ach = coll?.achievements?.points || 0;
    parts.push({ k: "ach", label: "Hauts faits", xp: ach, rows: ach ? [[`${ach} points`, ach]] : [], hidden: !!coll && coll.achievements?.public === false });
    const fr = Object.entries(KIND).map(([k, [l, first, kill]]) => { const x = fl.filter((f) => f.kind === k); return x.length ? [`${l} : ${x.length} combat${x.length > 1 ? "s" : ""} vaincu${x.length > 1 ? "s" : ""}`, x.reduce((s, f) => s + first + Math.min(10, f.kills) * kill, 0)] : null; }).filter(Boolean);
    parts.push({ k: "fights", label: "Combats", xp: fr.reduce((s, x) => s + x[1], 0), rows: fr });
    const sc = fl.reduce((s, f) => s + f.pct * KIND[f.kind][3], 0), top = Math.max(0, ...fl.map((f) => f.pct));
    parts.push({ k: "scores", label: "Scores FF Logs", xp: sc, rows: sc ? [[`Meilleur score ${top}`, sc]] : [] });
    const zr = [["eureka", "Eurêka", 20], ["bozja", "Bozja", 40], ["lunule", "Lunule", 40]].map(([k, l, w]) => [l, char.fields?.[k]?.level || 0, w]).filter((x) => x[1]);
    parts.push({ k: "zones", label: "Exploration", xp: zr.reduce((s, x) => s + x[1] * x[2], 0), rows: zr.map((x) => [`${x[0]} niveau ${x[1]}`, x[1] * x[2]]) });
    const xp = parts.reduce((s, p) => s + p.xp, 0), level = Math.floor(Math.sqrt(xp / 18)) + 1;
    const n = (k) => fl.filter((f) => f.kind === k).length, craft = char.roles.filter((r) => /artisan|main|récolt|terre/i.test(r.role)).flatMap((r) => r.jobs), fight = jobs.filter((j) => !craft.includes(j));
    // Distinctions : [clé, nom, où on en est, paliers bronze / argent / or, ce qui est compté]
    const badges = [["ultimate", "Tueur de fatals", n("ultimate"), [1, 3, 6], "fatals vaincus"], ["savage", "Raideur", n("savage"), [4, 12, 30], "combats sadiques vaincus"], ["extreme", "Chasseur de primordiaux", n("extreme"), [3, 10, 25], "défis extrêmes vaincus"],
      ["score", "Fine lame", top, [50, 75, 95], "de meilleur score"], ["jobs", "Touche-à-tout", fight.filter((j) => j.level >= CAP).length, [3, 10, 21], "jobs de combat au maximum"], ["craft", "Mains d'or", craft.filter((j) => j.level >= CAP).length, [3, 8, 11], "métiers au maximum"],
      ["mounts", "Écuyer", coll?.mounts?.count || 0, [25, 100, 200], "montures"], ["minions", "Ami des bêtes", coll?.minions?.count || 0, [50, 200, 400], "mascottes"], ["ach", "Chasseur de hauts faits", ach, [5000, 15000, 25000], "points"]]
      .map(([k, label, v, t, unit]) => ({ k, label, v, unit, tier: t.filter((x) => v >= x).length, next: t.find((x) => v < x) || null }));
    return { id: String(id), level, title: TITLES.filter(([l]) => level >= l).pop()[1], xp, from: step(level), to: step(level + 1), parts, badges, fights: fl.sort((a, b) => KIND[b.kind][1] - KIND[a.kind][1] || b.pct - a.pct), logs, left, of, collect: !!coll, at: Date.now() };
  }
  return async (id, fresh) => {
    const h = cache.get(id);
    if (h && Date.now() - h.t < (fresh ? 60e3 : h.bad ? 60e3 : TTL)) return h.p;
    const e = { t: Date.now(), p: compute(id) }; cache.set(id, e);
    if (cache.size > 500) cache.delete(cache.keys().next().value);
    e.p.then((r) => { e.bad = ["error", "partial"].includes(r.logs); }, () => cache.delete(id));
    return e.p;
  };
};
