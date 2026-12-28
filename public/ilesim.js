/* ---------- Félicité insulaire : calcul des ventes de la fabrique ----------
   Écrit pour l'appli. Règles recoupées avec FFXIV Teamcraft (licence MIT) et les travaux d'Overseas Casuals. */
const IL_START = 1661241600000, IL_DAY = 864e5; // première saison : 23 août 2022, 8 h UTC
const ilWeek = (now) => Math.floor((now - IL_START) / (7 * IL_DAY)) + 1;
const ilCycle = (now) => Math.floor((now - IL_START) / IL_DAY) % 7; // 0 = cycle 1 (mardi)
const ilRow = (week) => week < 59 ? week : (week - 59) % 100 + 59; // les ventes se répètent toutes les 100 saisons
// Stock de départ de chaque cycle selon le pic (cycle du pic + S fort ou W faible), avant ce que tu produis
const IL_STOCK = {
  "2W": [-4, -8, 2, 2, 2, 2, 2], "2S": [-8, -15, 0, 0, 0, 0, 0], "3W": [0, -4, -8, 2, 2, 2, 2], "3S": [0, -8, -15, 0, 0, 0, 0],
  "4W": [0, 0, -4, -8, 2, 2, 2], "4S": [0, 0, -8, -15, 0, 0, 0], "5W": [0, 0, 0, -4, -8, 2, 2], "5S": [0, 0, 0, -8, -15, 0, 0],
  "6W": [0, -1, 4, 0, -4, -8, 2], "6S": [0, -1, 7, 0, -8, -15, 0], "7W": [0, -1, 7, 4, 0, -4, -8], "7S": [0, -1, 7, 7, 0, -8, -15],
};
const IL_SUPPLY = [["Introuvable", 160], ["Insuffisante", 130], ["Suffisante", 100], ["En surplus", 80], ["Excédentaire", 60]];
const ilSupply = (n) => n < -8 ? 0 : n < 0 ? 1 : n < 8 ? 2 : n < 16 ? 3 : 4;
const IL_POP = [["", 0], ["Très élevée", 140], ["Élevée", 120], ["Moyenne", 100], ["Faible", 80]];
const IL_RANKS = [100, 110, 120, 130, 140], IL_GROOVE = [10, 15, 20, 25, 35, 45];
const ilLinked = (a, b) => a.id !== b.id && a.t.some((t) => b.t.includes(t));
const ilPrice = (c, w, stock, groove, eff) => {
  const f = Math.fround, base = Math.floor(f(f(f(c.v * f(w.rank / 100)) * (100 + groove)) / 100));
  return Math.floor(f(f(base * f(c.pop / 100)) * f(IL_SUPPLY[ilSupply(stock)][1] / 100))) * (eff ? 2 : 1);
};
/* Un cycle : groups = [[recettes, nombre de fabriques]]. made = production des cycles précédents par recette. */
function ilDay(day, groups, groove, made, w) {
  const now = {}, st = groups.map(([l]) => ({ l, k: 0, h: l[0]?.h || 99 })); let value = 0;
  for (let hour = 4; hour <= 24; hour += 2) {
    const add = []; let up = 0;
    groups.forEach(([, n], g) => {
      const s = st[g]; if (s.h !== hour || !s.l[s.k]) return;
      const c = s.l[s.k], eff = s.k > 0 && ilLinked(c, s.l[s.k - 1]);
      value += n * ilPrice(c, w, c.stock[day] + (made[c.id] || 0) + (now[c.id] || 0), groove, eff);
      add.push([c.id, n * (eff ? 2 : 1)]); s.k++;
      const nx = s.l[s.k]; s.h = nx ? hour + nx.h : 99; if (nx && ilLinked(nx, c)) up += n;
    });
    groove = Math.min(w.max, groove + up); for (const [i, n] of add) now[i] = (now[i] || 0) + n;
  }
  return { value, groove, now };
}
// La semaine entière : plan[cycle] = groupes, ou null (repos)
function ilWeekValue(plan, w, groove = 0) {
  const made = {}, days = []; let total = 0;
  plan.forEach((g, d) => {
    if (!g) return days.push(null);
    const r = ilDay(d, g, groove, made, w); days.push({ value: r.value, from: groove, to: r.groove }); total += r.value; groove = r.groove;
    for (const i in r.now) made[i] = (made[i] || 0) + r.now[i];
  });
  return { total, days, made };
}
// Meilleures suites de 24 h pour un cycle, en connaissant le reste du plan
function ilChains(day, plan, w, items, n, keep, width) {
  const made = {}; let left = 0;
  plan.forEach((g, d) => { if (!g || d === day) return; if (d > day) left++; const r = ilDay(d, g, 0, {}, w); if (d < day) for (const i in r.now) made[i] = (made[i] || 0) + r.now[i]; });
  const other = plan[day] && n < w.shops ? ilDay(day, plan[day].filter((x) => x[1] !== n), 0, {}, w).now : {};
  const at = Array.from({ length: 13 }, () => []), lvl = Math.min(w.max, day * 8), bonus = left * n * 9;
  at[0].push({ l: [], v: 0, u: {} });
  const next = new Map(items.map((c) => [c.id, items.filter((x) => ilLinked(x, c))]));
  for (let h = 0; h < 12; h++) {
    const list = h ? at[h].sort((a, b) => b.v - a.v).slice(0, width) : at[h];
    for (const s of list) {
      const last = s.l[s.l.length - 1];
      for (const c of last ? next.get(last.id) : items) {
        const e = h + c.h / 2; if (e > 12 || e === 11) continue; // 22 h : rien ne tient dans les 2 h qui restent
        const used = s.u[c.id] || 0, p = ilPrice(c, w, c.stock[day] + (made[c.id] || 0) + (other[c.id] || 0) + used, lvl, !!last) * n;
        at[e].push({ l: [...s.l, c], v: s.v + p + (last ? bonus : 0), u: { ...s.u, [c.id]: used + n * (last ? 2 : 1) } });
      }
    }
  }
  const end = at[12].length ? at[12] : at.slice().reverse().find((x) => x.length && x[0].l.length) || [];
  return end.sort((a, b) => b.v - a.v).slice(0, keep).map((x) => x.l);
}
/* Améliore un planning cycle par cycle jusqu'à ce que rien ne bouge. parts = tailles des groupes de fabriques */
function ilClimb(items, w, plan, order, groove, parts, width, keep) {
  let best = plan.some(Boolean) ? ilWeekValue(plan, w, groove).total : 0;
  for (let pass = 0; pass < 5; pass++) {
    let up = false;
    for (const d of order) parts.forEach((n, g) => {
      const old = plan[d]; let ch = null;
      for (const l of ilChains(d, plan, w, items, n, keep, width)) {
        plan[d] = parts.map((m, k) => k === g ? [l, m] : old ? old[k] : [l, m]);
        const v = ilWeekValue(plan, w, groove).total; if (v > best) { best = v; ch = plan[d]; }
      }
      plan[d] = ch || old; if (ch) up = true;
    });
    if (!up) break;
  }
  return best;
}
// Cycles travaillés possibles : deux repos par saison, les cycles déjà passés comptent comme des repos
function ilRests(first) {
  if (first >= 2) return [[0, 1, 2, 3, 4, 5, 6].filter((d) => d >= first)];
  return [1, 2, 3, 4, 5, 6].map((r) => [1, 2, 3, 4, 5, 6].filter((d) => d !== r));
}
/* Recherche complète, par petits morceaux pour ne pas figer la page. step(part faite) renvoie false pour arrêter. */
async function ilSearch(items, w, first, groove, step) {
  const pause = () => new Promise((r) => setTimeout(r)), found = [], parts = w.shops >= 4 ? [w.shops - 1, 1] : [w.shops];
  // 1. toutes les fabriques pareilles, pour chaque choix de repos et trois ordres de départ
  const jobs = ilRests(first).flatMap((work) => [[...work].reverse(), [...work.slice(2), ...work.slice(0, 2)], work].map((order) => ({ work, order })));
  for (const [k, j] of jobs.entries()) {
    const plan = Array(7).fill(null), total = ilClimb(items, w, plan, j.order, groove, [w.shops], 40, 30);
    found.push({ ...j, plan, total }); if (step(k / jobs.length * 0.4) === false) return null; await pause();
  }
  // 2. sur le meilleur départ de chaque choix de repos : dernière fabrique à part, puis on vide deux cycles et on les refait
  found.sort((a, b) => b.total - a.total);
  const tops = found.filter((x, i) => found.findIndex((y) => y.work === x.work) === i); let best = null;
  for (const [k, t] of tops.entries()) {
    let cur = { plan: t.plan.map((g) => g && parts.map((n) => [g[0][0], n])) };
    cur.total = ilClimb(items, w, cur.plan, t.work, groove, parts, 50, 40);
    const pairs = t.work.flatMap((a) => t.work.filter((b) => b > a).map((b) => (a + b) % 2 ? [a, b] : [b, a]));
    for (const [q, p] of pairs.entries()) {
      const plan = cur.plan.map((g, d) => p.includes(d) ? null : g);
      const total = ilClimb(items, w, plan, [...p, ...t.work.filter((d) => !p.includes(d))], groove, parts, 40, 25);
      if (total > cur.total) cur = { plan, total };
      if (step(0.4 + (k + q / pairs.length) / tops.length * 0.6) === false) return null; await pause();
    }
    if (!best || cur.total > best.total) best = cur;
  }
  return best && { plan: best.plan, ...ilWeekValue(best.plan, w, groove) };
}
