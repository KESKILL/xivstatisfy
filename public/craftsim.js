/* ---------- Simulateur de craft : le moteur ----------
   Écrit pour l'appli. Règles recoupées avec le simulateur de FFXIV Teamcraft (© Flavien Normand, licence MIT) et vérifiées sur ses cas de test. */
// Niveau de recette équivalent d'un artisan (en dessous de 51 : son niveau)
const CR_LV = [120, 125, 130, 133, 136, 139, 142, 145, 148, 150, 260, 265, 270, 273, 276, 279, 282, 285, 288, 290, 390, 395, 400, 403, 406, 409, 412, 415, 418, 420,
  517, 520, 525, 530, 535, 540, 545, 550, 555, 560, 650, 653, 656, 660, 665, 670, 675, 680, 685, 690];
const crLv = (l) => l > 50 ? CR_LV[l - 51] ?? CR_LV[CR_LV.length - 1] : l;
// Chance de HQ selon le pourcentage de qualité (0 à 100)
const CR_HQ = [1, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 9, 9, 9, 10, 10, 10, 11, 11, 11, 12, 12, 12, 13, 13, 13, 14, 14, 14, 15, 15, 15, 16, 16, 17, 17, 17, 18, 18, 18,
  19, 19, 20, 20, 21, 22, 23, 24, 26, 28, 31, 34, 38, 42, 47, 52, 58, 64, 68, 71, 74, 76, 78, 80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 94, 96, 98, 100];
const crHq = (q, max) => { const p = max ? Math.min(q / max, 1) * 100 : 0; return p >= 100 ? 100 : CR_HQ[Math.floor(p)]; };
// États : [clé, nom, effet, chance d'apparaître]. L'ordre suit les bits de ConditionsFlag.
const CR_COND = [["normal", "Normal", "", 0], ["good", "Bon", "qualité ×1,5", 0.12], ["excellent", "Excellent", "qualité ×4", 0.04], ["poor", "Mauvais", "qualité ×0,5", 0], ["centered", "Stable", "réussite +25 %", 0.15],
  ["sturdy", "Robuste", "solidité perdue ÷2", 0.15], ["pliant", "Modulable", "PS ÷2", 0.12], ["malleable", "Malléable", "progression ×1,5", 0.12], ["primed", "Apprêté", "bonus +2 tours", 0.12],
  ["goodOmen", "Bon présage", "le tour suivant sera Bon", 0.1], ["robust", "Résistant", "solidité perdue ÷2, puis Robuste", 0.1]];
const crConds = (r) => CR_COND.filter((_, i) => r.flags >> i & 1).map((c) => c[0]);
const crIsGood = (c) => c === "good" || c === "excellent";
/* Actions. t : type (p progression, q qualité, d les deux, b bonus, r réparation, o autre). lv, cp, dur, pot (puissance), rate (réussite)
   buff : [bonus, durée] ; free : ne fait pas avancer les tours ; iq : degrés de Calme intérieur en plus */
const CR_ACT = {
  basicSynth: { t: "p", lv: 1, cp: 0, dur: 10, pot: (s) => s.st.lv >= 31 ? 120 : 100 },
  carefulSynth: { t: "p", lv: 62, cp: 7, dur: 10, pot: (s) => s.st.lv >= 82 ? 180 : 150 },
  prudentSynth: { t: "p", lv: 88, cp: 18, dur: 5, pot: () => 180, ok: (s) => !crWn(s) || "Impossible sous Parcimonie" },
  groundwork: { t: "p", lv: 72, cp: 18, dur: 20, pot: (s) => { const p = s.st.lv >= 86 ? 360 : 300; return s.b.trainedPerfection || s.dur >= crDur(s, CR_ACT.groundwork) ? p : p / 2; } },
  intensiveSynth: { t: "p", lv: 78, cp: 6, dur: 10, pot: () => 400, good: true },
  rapidSynth: { t: "p", lv: 9, cp: 0, dur: 10, rate: 50, pot: (s) => s.st.lv >= 63 ? 500 : 250 },
  muscleMemory: { t: "p", lv: 54, cp: 6, dur: 10, pot: () => 300, first: true },
  delicateSynth: { t: "d", lv: 76, cp: 32, dur: 10, pot: () => 100 },
  basicTouch: { t: "q", lv: 5, cp: 18, dur: 10, pot: () => 100 },
  standardTouch: { t: "q", lv: 18, cp: 32, dur: 10, pot: () => 125, combo: (s) => s.last?.id === "basicTouch" },
  advancedTouch: { t: "q", lv: 68, cp: 46, dur: 10, pot: () => 150, combo: (s) => s.last?.id === "observe" || (s.last?.id === "standardTouch" && s.last.combo) },
  refinedTouch: { t: "q", lv: 92, cp: 24, dur: 10, pot: () => 100, combo: (s) => s.last?.id === "basicTouch", iq: (combo) => combo ? 1 : 0 },
  prudentTouch: { t: "q", lv: 66, cp: 25, dur: 5, pot: () => 100, ok: (s) => !crWn(s) || "Impossible sous Parcimonie" },
  prepTouch: { t: "q", lv: 71, cp: 40, dur: 20, pot: () => 200, iq: () => 1 },
  preciseTouch: { t: "q", lv: 53, cp: 18, dur: 10, pot: () => 150, iq: () => 1, good: true },
  hastyTouch: { t: "q", lv: 9, cp: 0, dur: 10, rate: 60, pot: () => 100 },
  daringTouch: { t: "q", lv: 96, cp: 0, dur: 10, rate: 60, pot: () => 150, ok: (s) => !!s.b.expedience || "Seulement juste après un Ouvrage hâtif réussi" },
  byregot: { t: "q", lv: 50, cp: 24, dur: 10, pot: (s) => Math.min(100 + s.iq * 20, 300), ok: (s) => s.iq > 0 || "Il faut du Calme intérieur" },
  trainedFinesse: { t: "q", lv: 90, cp: 32, dur: 0, pot: () => 100, ok: (s) => s.iq === 10 || "Il faut 10 degrés de Calme intérieur" },
  reflect: { t: "q", lv: 69, cp: 6, dur: 10, pot: () => 300, iq: () => 1, first: true },
  trainedEye: { t: "o", lv: 80, cp: 250, ok: (s) => s.r.expert ? "Pas sur une recette experte" : s.st.lv - s.r.lvl < 10 ? "Il faut 10 niveaux de plus que la recette" : !s.steps || "Seulement au premier tour", run: (s) => { s.qual = s.r.qual; } },
  veneration: { t: "b", lv: 15, cp: 18, buff: ["veneration", 4] },
  innovation: { t: "b", lv: 26, cp: 18, buff: ["innovation", 4] },
  greatStrides: { t: "b", lv: 21, cp: 32, buff: ["greatStrides", 3] },
  wasteNot: { t: "b", lv: 15, cp: 56, buff: ["wasteNot", 4], over: "wasteNot2" },
  wasteNot2: { t: "b", lv: 47, cp: 98, buff: ["wasteNot2", 8], over: "wasteNot" },
  finalAppraisal: { t: "b", lv: 42, cp: 1, buff: ["finalAppraisal", 5], free: true },
  trainedPerfection: { t: "b", lv: 100, cp: 0, buff: ["trainedPerfection", Infinity], once: true },
  manipulation: { t: "r", lv: 65, cp: 96, buff: ["manipulation", 8] },
  mastersMend: { t: "r", lv: 7, cp: 88, run: (s) => { s.dur = Math.min(s.dur + 30, s.r.dur); } },
  immaculateMend: { t: "r", lv: 98, cp: 112, run: (s) => { s.dur = s.r.dur; } },
  observe: { t: "o", lv: 13, cp: 7 },
  tricks: { t: "o", lv: 13, cp: 0, good: true, run: (s) => { if (crIsGood(s.cond) || s.b.heartSoul) s.cp = Math.min(s.cp + 20, s.st.cp); } },
  heartSoul: { t: "o", lv: 86, cp: 0, buff: ["heartSoul", Infinity], free: true, spec: true, once: true },
  quickInno: { t: "o", lv: 96, cp: 0, buff: ["innovation", 1], free: true, spec: true, once: true },
  carefulObs: { t: "o", lv: 55, cp: 0, free: true, spec: true, max: 3 },
};
const crWn = (s) => !!(s.b.wasteNot || s.b.wasteNot2);
const crDur = (s, a) => Math.ceil((a.dur || 0) / ((crWn(s) ? 2 : 1) * (s.cond === "sturdy" || s.cond === "robust" ? 2 : 1)));
const crCp = (s, id) => { const a = CR_ACT[id], c = a.combo?.(s) && id !== "refinedTouch" ? 18 : a.cp; return s.cond === "pliant" ? Math.ceil(c / 2) : c; };
// Progression et qualité pour 100 de puissance. Le jeu calcule en nombres à virgule simple, d'où Math.fround.
function crBase(st, r) {
  const f = (v, mod) => Math.floor(crLv(st.lv) <= r.rlvl ? Math.fround(v * (mod || 100) * Math.fround(0.01)) : v);
  return { p: f(st.cr * 10 / r.pd + 2, r.pm), q: f(st.co * 10 / r.qd + 35, r.qm) };
}
const crStart = (r, st, q0 = 0) => ({ r, st, base: crBase(st, r), prog: 0, qual: Math.floor(q0), dur: r.dur, cp: st.cp, iq: 0, b: {}, used: {}, last: null, steps: 0, cond: "normal", done: null });
// Pourquoi l'action est impossible maintenant ("" si elle est possible)
function crWhy(s, id) {
  const a = CR_ACT[id];
  if (s.done !== null) return s.done ? "La synthèse est déjà terminée" : "La synthèse a échoué avant";
  if (s.st.lv < a.lv) return `Niveau ${a.lv} nécessaire`;
  if (s.r.crReq && s.st.cr < s.r.crReq) return `Cette recette demande ${s.r.crReq} d'habileté`;
  if (s.r.coReq && s.st.co < s.r.coReq) return `Cette recette demande ${s.r.coReq} de contrôle`;
  if (a.spec && !s.st.spec) return "Réservé aux spécialistes";
  if (a.once && s.used[id]) return "Une seule fois par synthèse";
  if (a.max && (s.used[id] || 0) >= a.max) return `${a.max} fois au maximum par synthèse`;
  if (a.first && s.steps) return "Seulement au premier tour";
  if (a.good && !crIsGood(s.cond) && !s.b.heartSoul) return "Il faut l'état Bon ou Excellent (ou Attention totale)";
  const ok = a.ok ? a.ok(s) : true; if (ok !== true) return ok || "Impossible ici";
  return crCp(s, id) > s.cp ? "Pas assez de PS" : "";
}
/* Joue une action sur s (modifié). fail : l'action rate. Renvoie ce qui a changé. */
function crPlay(s, id, fail = false) {
  const a = CR_ACT[id], before = [s.prog, s.qual, s.dur, s.cp], combo = !!a.combo?.(s), cost = crCp(s, id), loss = crDur(s, a), fresh = {};
  const give = (k, n) => { s.b[k] = n + (s.cond === "primed" ? 2 : 0); fresh[k] = 1; };
  if (!fail) {
    if (a.t === "p" || a.t === "d") {
      const pot = a.t === "d" ? (s.st.lv >= 94 ? 150 : 100) : a.pot(s), m = 1 + (s.b.muscleMemory ? 1 : 0) + (s.b.veneration ? 0.5 : 0);
      delete s.b.muscleMemory;
      s.prog += Math.floor(s.base.p * (s.cond === "malleable" ? 1.5 : 1) * (pot * m) / 100);
      if (s.b.finalAppraisal && s.prog >= s.r.prog) { s.prog = s.r.prog - 1; delete s.b.finalAppraisal; }
      if (id === "muscleMemory") give("muscleMemory", 5);
    }
    if (a.t === "q" || a.t === "d") {
      const m = 1 + (s.b.greatStrides ? 1 : 0) + (s.b.innovation ? 0.5 : 0), c = { excellent: 4, poor: 0.5, good: s.st.relic ? 1.75 : 1.5 }[s.cond] || 1;
      const eff = Math.fround(a.pot(s) * (m * (100 + s.iq * 10) / 100));
      delete s.b.greatStrides;
      s.qual += Math.floor(s.base.q * c * eff / 100);
      if (id === "byregot") s.iq = 0; else if (s.st.lv >= 11) s.iq = Math.min(10, s.iq + 1 + (a.iq?.(combo) || 0));
      if (id === "hastyTouch" && s.st.lv >= 96) { s.b.expedience = 1; fresh.expedience = 1; }
    }
    if (a.buff) { if (a.over) delete s.b[a.over]; give(...a.buff); }
    a.run?.(s);
  }
  if (loss > 0 && s.b.trainedPerfection) delete s.b.trainedPerfection; else s.dur -= loss;
  if (id !== "tricks") s.cp -= cost;
  if (a.good && !crIsGood(s.cond)) delete s.b.heartSoul;
  if (s.prog >= s.r.prog) s.done = true; else if (s.dur <= 0) s.done = false;
  if (s.done === null && !a.free) for (const k of Object.keys(s.b)) if (!fresh[k]) {
    if (k === "manipulation") s.dur = Math.min(s.dur + 5, s.r.dur);
    if (--s.b[k] <= 0) delete s.b[k];
  }
  s.used[id] = (s.used[id] || 0) + 1;
  if (!a.free) s.steps++;
  s.last = { id: fail ? "" : id, combo };
  return { id, fail, combo, cond: s.cond, dp: s.prog - before[0], dq: s.qual - before[1], dd: s.dur - before[2], dcp: s.cp - before[3], prog: s.prog, qual: s.qual, dur: s.dur, cp: s.cp, iq: s.iq, b: { ...s.b } };
}
/* Rotation complète : seq = [{ id, cond?, fail? }]. Une étape impossible est sautée avec la raison. */
function crRun(r, st, q0, seq) {
  const s = crStart(r, st, q0), steps = [];
  for (const x of seq) {
    s.cond = x.cond || "normal";
    const why = crWhy(s, x.id);
    steps.push(why ? { id: x.id, cond: s.cond, why, prog: s.prog, qual: s.qual, dur: s.dur, cp: s.cp, iq: s.iq, b: { ...s.b } } : crPlay(s, x.id, x.fail));
  }
  return { s, steps, ok: s.done === true && s.qual >= (r.reqQ || 0), hq: crHq(s.qual, r.qual) };
}
// État du tour suivant, tiré au sort comme dans le jeu (chances mesurées par les joueurs)
function crNextCond(cond, r, lv, rnd = Math.random) {
  if (cond === "excellent") return "poor"; if (cond === "goodOmen") return "good"; if (cond === "robust") return "sturdy";
  let x = rnd();
  for (const k of crConds(r)) {
    const p = k === "good" && !r.expert ? (lv >= 63 ? 0.25 : 0.2) : k === "excellent" && r.expert ? 0 : CR_COND.find((c) => c[0] === k)[3];
    if ((x -= p) < 0) return k;
  }
  return "normal";
}
// n synthèses avec états et ratés au hasard, en suivant la rotation sans rien adapter
function crChance(r, st, q0, seq, n = 500, rnd = Math.random) {
  let ok = 0, hq = 0, min = 100;
  for (let i = 0; i < n; i++) {
    const s = crStart(r, st, q0);
    for (const x of seq) {
      if (s.done !== null) break;
      if (!crWhy(s, x.id)) { const rate = (CR_ACT[x.id].rate ?? 100) + (s.cond === "centered" ? 25 : 0); crPlay(s, x.id, rnd() * 100 >= rate); }
      if (x.id !== "finalAppraisal") s.cond = crNextCond(s.cond, r, st.lv, rnd);
    }
    const good = s.done === true && s.qual >= (r.reqQ || 0), h = good ? crHq(s.qual, r.qual) : 0;
    ok += good; hq += h; min = Math.min(min, h);
  }
  return { ok: ok / n * 100, hq: hq / n, min };
}
// Plus petites stats qui donnent le même résultat avec cette rotation (chaque stat est cherchée seule, les autres inchangées)
function crMinStats(r, st, q0, seq) {
  const ref = crRun(r, st, q0, seq); if (!ref.ok) return null;
  const need = Math.min(ref.s.qual, r.qual), good = (k, v) => { const x = crRun(r, { ...st, [k]: v }, q0, seq); return x.ok && (r.canHq ? x.hq >= ref.hq : x.s.qual >= need); };
  const low = (k, a) => { let lo = Math.min(a, st[k]), hi = st[k]; if (good(k, lo)) return lo; while (hi - lo > 1) { const m = lo + hi >> 1; good(k, m) ? hi = m : lo = m; } return hi; };
  return { cr: low("cr", r.crReq || 1), co: low("co", r.coReq || 1), cp: low("cp", 1) };
}
