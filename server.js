// Petit serveur sans dépendance : sert l'appli (dossier public/) et lit le Lodestone.
// Lancer :  node server.js   puis ouvrir http://localhost:8080
const http = require("http");
const fs = require("fs");
const path = require("path");

const jeu3d = require("./jeu3d");
const PORT = process.env.PORT || 8080;
// Une erreur imprévue ne doit pas arrêter toute l'appli : on la note et on continue
for (const ev of ["uncaughtException", "unhandledRejection"]) process.on(ev, (e) => {
  if (e?.syscall === "listen") { console.error(e.message); process.exit(1); }
  const t = `${new Date().toISOString()} ${ev} ${e?.stack || e}\n`; console.error(t);
  try { fs.appendFileSync(path.join(__dirname, "erreurs.log"), t); } catch { /* disque plein ou protégé */ }
});
const PUBLIC = path.join(__dirname, "public");
const langue = require("./serveur-langue");
const lodestone = () => `https://${langue.en() ? "eu" : "fr"}.finalfantasyxiv.com/lodestone`;
const CACHE_MS = 15 * 60 * 1000;
const cache = new Map();

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

async function fetchHtml(url, fresh) {
  const hit = cache.get(url);
  if (!fresh && hit && Date.now() - hit.t < CACHE_MS) return hit.html;
  const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (XIVStatisfy app)" } });
  if (res.status === 404) throw Object.assign(new Error("Introuvable sur le Lodestone"), { status: 404 });
  if (!res.ok) throw Object.assign(new Error("Lodestone indisponible (" + res.status + ")"), { status: 502 });
  const html = await res.text();
  cache.set(url, { t: Date.now(), html });
  return html;
}

const decode = (s) =>
  (s || "")
    .replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").trim();
const pick = (html, re) => { const m = html.match(re); return m ? decode(m[1]) : null; };

async function search(name, world) {
  const url = `${lodestone()}/character/?q=${encodeURIComponent(name)}&worldname=${encodeURIComponent(world || "")}`;
  const html = await fetchHtml(url);
  const results = [];
  const re = /<a href="\/lodestone\/character\/(\d+)\/" class="entry__link">([\s\S]*?)<\/a>/g;
  let m;
  while ((m = re.exec(html))) {
    const block = m[2];
    results.push({
      id: m[1],
      name: pick(block, /entry__name">([^<]+)/),
      world: pick(block, /entry__world">(?:<i[^>]*><\/i>)?([^<]+)/),
      avatar: pick(block, /<img src="([^"]+)"/),
    });
  }
  return results.filter((r) => r.name);
}

async function character(id, fresh) {
  const [main, jobsHtml] = await Promise.all([
    fetchHtml(`${lodestone()}/character/${id}/`, fresh),
    fetchHtml(`${lodestone()}/character/${id}/class_job/`),
  ]);

  const blocks = [];
  const reBlock = /character-block__title">([^<]+)<\/p>\s*<p class="character-block__(?:name|birth)">([\s\S]*?)<\/p>/g;
  let b;
  while ((b = reBlock.exec(main))) blocks.push([decode(b[1]), decode(b[2].replace(/<br\s*\/?>/g, " · "))]);

  const fcMatch = main.match(/character__freecompany__name"><p>[^<]*<\/p><h4><a href="\/lodestone\/freecompany\/(\d+)\/">([^<]+)<\/a>/);

  // Jobs : on découpe la page par rôle (Tank, Soigneur, ...)
  const roles = [];
  const parts = jobsHtml.split(/character__job__icon__title">/).slice(1);
  for (const part of parts) {
    const role = decode(part.slice(0, part.indexOf("<")));
    const jobs = [];
    const reJob = /<li>\s*<i class="character__job__icon"><img src="([^"]+)"[^>]*><\/i>\s*<div class="character__job__level">([^<]+)<\/div>\s*<div class="character__job__name[^"]*"[\s\S]*?>([^<]+)<\/div>\s*<div class="character__job__exp">([^<]+)<\/div>/g;
    let j;
    while ((j = reJob.exec(part))) {
      const lvl = parseInt(j[2], 10);
      jobs.push({ icon: j[1], level: isNaN(lvl) ? 0 : lvl, name: decode(j[3]), exp: decode(j[4]) });
    }
    if (jobs.length) roles.push({ role, jobs });
  }

  // Niveaux propres à Eurêka, Bozja et Lunule. Le Lodestone ne montre une zone que si le personnage l'a commencée.
  const fields = {};
  const reField = /xiv-lds-(elemental|resistance|mikaduki)-level"><\/i><\/div>\s*<div class="character__job__level">([^<]*)<\/div>\s*<div class="character__job__name">[^<]*<\/div>\s*<div class="character__job__exp">([^<]*)</g;
  const FIELD_KEYS = { elemental: "eureka", resistance: "bozja", mikaduki: "lunule" };
  for (const f of jobsHtml.matchAll(reField)) fields[FIELD_KEYS[f[1]]] = { level: parseInt(f[2], 10) || 0, exp: decode(f[3]) };
  const reSupport = /character__support_job__icon"><img src="([^"]+)"[^>]*><\/i>\s*<p class="character__support_job__name">([^<]+)<\/p>\s*<p class="character__support_job__level">\D*(\d+)[^<]*<\/p>\s*<p class="character__support_job__(master|exp)">([^<]*)</g;
  if (fields.lunule) fields.lunule.jobs = [...jobsHtml.matchAll(reSupport)].map((p) =>
    ({ icon: p[1], name: decode(p[2]), level: +p[3], master: p[4] === "master", exp: p[4] === "exp" ? decode(p[5]) : "" }));

  return {
    id,
    name: pick(main, /frame__chara__name">([^<]+)/),
    title: pick(main, /frame__chara__title">([^<]+)/),
    world: pick(main, /frame__chara__world">[\s\S]*?<\/i>([^<]+)/),
    avatar: pick(main, /frame__chara__face">\s*<img src="([^"]+)"/),
    portrait: pick(main, /character__detail__image"><a href="([^"]+)"/),
    currentJob: pick(main, /character__class__data"><p>([^<]+)/),
    bio: pick(main, /character__selfintroduction">([\s\S]*?)<\/div>/),
    infos: blocks,
    freeCompany: fcMatch ? { id: fcMatch[1], name: decode(fcMatch[2]) } : null,
    roles,
    fields,
  };
}

/* ---------- FF Logs (API v2, GraphQL) ---------- */
// La clé est lue dans config.json (jamais envoyée au navigateur) ou dans les variables
// d'environnement FFLOGS_CLIENT_ID / FFLOGS_CLIENT_SECRET.
const CONFIG_FILE = path.join(__dirname, "config.json");
const readConfig = () => { try { return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8")); } catch { return {}; } };
let config = readConfig();
let fflogsAuth = null; // { token, exp }
const logsCache = new Map();

const creds = () => ({
  id: process.env.FFLOGS_CLIENT_ID || config.fflogsClientId,
  secret: process.env.FFLOGS_CLIENT_SECRET || config.fflogsClientSecret,
});
const httpError = (status, message, code) => Object.assign(new Error(message), { status, code });

async function requestToken(id, secret) {
  const res = await fetch("https://www.fflogs.com/oauth/token", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(id + ":" + secret).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw httpError(401, "FF Logs refuse cette clé (" + res.status + "). Vérifie le Client ID et le Client Secret.", "bad_credentials");
  const j = await res.json();
  return { token: j.access_token, exp: Date.now() + (j.expires_in - 300) * 1000 };
}

async function fflogsToken() {
  if (fflogsAuth && Date.now() < fflogsAuth.exp) return fflogsAuth.token;
  const { id, secret } = creds();
  if (!id || !secret) throw httpError(503, "FF Logs n'est pas configuré", "not_configured");
  fflogsAuth = await requestToken(id, secret);
  return fflogsAuth.token;
}

async function gql(query, variables, ttl = CACHE_MS) {
  const key = JSON.stringify([query, variables]);
  const hit = logsCache.get(key);
  if (hit && Date.now() - hit.t < ttl) return hit.data;
  const res = await fetch("https://www.fflogs.com/api/v2/client", {
    method: "POST",
    headers: { Authorization: "Bearer " + (await fflogsToken()), "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const j = await res.json().catch(() => ({}));
  if (res.status === 401) fflogsAuth = null;
  if (!res.ok || j.errors) throw httpError(502, /points remaining|rate limit/i.test(j.errors?.[0]?.message || "") || res.status === 429 ? "FF Logs limite le nombre de lectures par heure, et la limite est atteinte. Réessaie un peu plus tard." : "FF Logs : " + (j.errors?.[0]?.message || "erreur " + res.status));
  logsCache.set(key, { t: Date.now(), data: j.data });
  return j.data;
}

const ZONES_QUERY = `{
  worldData { expansions { id name zones { id name frozen
    difficulties { id name } encounters { id name } } } } }`;

const CHAR_FIELDS = `id name hidden lodestoneID server { name slug }
    zoneRankings(zoneID: $zone, difficulty: $diff, metric: rdps)`;
const CHAR_QUERY = `query($id: Int!, $zone: Int, $diff: Int) {
  characterData { character(lodestoneID: $id) { ${CHAR_FIELDS} } } }`;
const CHAR_BY_NAME_QUERY = `query($name: String!, $server: String!, $region: String!, $zone: Int, $diff: Int) {
  characterData { character(name: $name, serverSlug: $server, serverRegion: $region) { ${CHAR_FIELDS} } } }`;

// Centre de données -> région FF Logs
const DC_REGION = {
  Chaos: "EU", Light: "EU", Shadow: "EU",
  Aether: "NA", Primal: "NA", Crystal: "NA", Dynamis: "NA",
  Elemental: "JP", Gaia: "JP", Mana: "JP", Meteor: "JP",
  Materia: "OC",
};

async function logsZones() {
  const data = await gql(ZONES_QUERY, {}, 24 * 3600 * 1000);
  return data.worldData.expansions.sort((a, b) => b.id - a.id);
}

async function logsCharacter(id, zone, diff) {
  const vars = { id: Number(id) };
  if (zone) vars.zone = Number(zone);
  if (diff) vars.diff = Number(diff);
  let c = (await gql(CHAR_QUERY, vars)).characterData.character;
  if (!c) {
    // FF Logs garde parfois un ancien ID Lodestone : on cherche alors par nom + serveur.
    const profile = await character(id); // nom et "Lich [Light]" depuis le Lodestone (en cache)
    const m = (profile.world || "").match(/^(\S+)\s*\[(\w+)\]/);
    const region = m && DC_REGION[m[2]];
    if (profile.name && region) {
      c = (await gql(CHAR_BY_NAME_QUERY, { ...vars, name: profile.name, server: m[1].toLowerCase(), region })).characterData.character;
      if (c) c.matchedByName = true;
    }
  }
  if (!c) throw httpError(404, "Ce personnage n'a aucun log sur FF Logs.", "no_logs");
  return c;
}

// Suivi de prog : tous les essais (wipes + kills) d'un personnage sur un combat, dans ses rapports publics récents
const PROG_QUERY = `query($id: Int!, $enc: Int!, $diff: Int, $page: Int) {
  characterData { character(id: $id) { recentReports(limit: 50, page: $page) { has_more_pages data {
    code startTime
    fights(encounterID: $enc, difficulty: $diff) { id kill fightPercentage bossPercentage lastPhase startTime endTime }
  } } } } }`;

async function logsProg(ffId, enc, diff) {
  const vars = { id: Number(ffId), enc: Number(enc) };
  if (diff) vars.diff = Number(diff);
  const pulls = [];
  for (let page = 1; page <= 4; page++) {
    const r = (await gql(PROG_QUERY, { ...vars, page }, 10 * 60 * 1000)).characterData.character?.recentReports;
    if (!r) break;
    for (const rep of r.data) for (const f of rep.fights || []) pulls.push({
      t: rep.startTime + f.startTime, kill: !!f.kill, pct: f.kill ? 0 : f.fightPercentage ?? f.bossPercentage ?? null,
      phase: f.lastPhase || 0, dur: f.endTime - f.startTime, url: `https://www.fflogs.com/reports/${rep.code}#fight=${f.id}`,
    });
    if (!r.has_more_pages) break;
  }
  pulls.sort((a, b) => a.t - b.t);
  // Le même essai peut être dans plusieurs rapports (plusieurs joueurs du groupe enregistrent) : on garde le premier
  const unique = pulls.filter((p, i) => i === 0 || p.t - pulls[i - 1].t > 15000);
  return { pulls: unique };
}

// Les meilleurs joueurs d'un job sur un combat (rDPS)
const TOP_SPEC_QUERY = `query($enc: Int!, $diff: Int, $spec: String) {
  worldData { encounter(id: $enc) { characterRankings(difficulty: $diff, specName: $spec, metric: rdps) } } }`;

async function logsTop(enc, diff, spec) {
  const vars = { enc: Number(enc), spec };
  if (diff) vars.diff = Number(diff);
  const r = (await gql(TOP_SPEC_QUERY, vars, 6 * 3600 * 1000)).worldData.encounter?.characterRankings;
  const list = (r?.rankings || []).map((x) => x.amount).filter((n) => typeof n === "number");
  if (!list.length) throw httpError(404, "Pas de classement pour ce job sur ce combat.");
  const avg = (a) => a.reduce((s, n) => s + n, 0) / a.length;
  const best = r.rankings[0];
  return {
    top1: { amount: best.amount, name: best.name, server: best.server?.name, duration: best.duration },
    top10: avg(list.slice(0, 10)), top100: avg(list), count: list.length,
  };
}

// En ligne (HOSTED=1 ou derrière un proxy), la clé ne se règle jamais depuis la page.
const isLocal = (req) => !process.env.HOSTED && !req.headers["x-forwarded-for"]
  && ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress);
const readBody = (req) => new Promise((ok, ko) => {
  let s = "";
  req.on("data", (d) => { s += d; if (s.length > 10000) req.destroy(); });
  req.on("end", () => { try { ok(JSON.parse(s || "{}")); } catch (e) { ko(httpError(400, "JSON invalide")); } });
});

async function saveLogsConfig(req) {
  // Seulement depuis le PC lui-même : si l'appli est un jour en ligne, personne d'autre ne peut changer la clé.
  if (!isLocal(req)) throw httpError(403, "La clé ne peut être réglée que depuis le PC qui fait tourner l'appli.");
  const { clientId, clientSecret } = await readBody(req);
  if (!clientId || !clientSecret) throw httpError(400, "Il faut le Client ID et le Client Secret.");
  fflogsAuth = await requestToken(clientId.trim(), clientSecret.trim()); // vérifie la clé avant d'enregistrer
  config = { ...readConfig(), fflogsClientId: clientId.trim(), fflogsClientSecret: clientSecret.trim() };
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2));
  logsCache.clear();
  return { ok: true };
}

// Timeline d'un combat : les sorts lancés par les ennemis pendant un des kills les plus rapides classés sur FF Logs
const TOP_KILL_QUERY = `query($enc: Int!, $diff: Int) {
  worldData { encounter(id: $enc) { name fightRankings(difficulty: $diff, metric: speed) } } }`;
const FIGHT_QUERY = `query($code: String!, $fight: Int!, $start: Float) {
  reportData { report(code: $code) {
    fights(fightIDs: [$fight]) { startTime endTime }
    masterData { abilities { gameID name } }
    events(fightIDs: [$fight], dataType: Casts, hostilityType: Enemies, startTime: $start, limit: 10000) { data nextPageTimestamp }
  } } }`;

// Noms français des sorts (données du jeu via xivapi). S'ils ne se chargent pas, la timeline reste en anglais.
const actionFr = {};
async function actionNamesFr(ids) {
  const todo = ids.filter((id) => id > 0 && !(id in actionFr));
  try {
    for (let i = 0; i < todo.length; i += 100) {
      const r = await fetch(`https://v2.xivapi.com/api/sheet/Action?rows=${todo.slice(i, i + 100).join(",")}&fields=Name&language=fr`, { signal: AbortSignal.timeout(8000) });
      if (r.ok) for (const x of (await r.json()).rows || []) actionFr[x.row_id] = x.fields?.Name || "";
    }
  } catch {}
  return actionFr;
}

async function logsTimeline(enc, diff) {
  const vars = { enc: Number(enc) };
  if (diff) vars.diff = Number(diff);
  const top = await gql(TOP_KILL_QUERY, vars, 24 * 3600 * 1000);
  const best = top.worldData.encounter?.fightRankings?.rankings?.find((r) => r.report?.code);
  if (!best) throw httpError(404, "Aucun kill classé trouvé pour ce combat.");
  const { code, fightID } = best.report;
  let start = null, events = [], fight, abilities;
  for (let page = 0; page < 5; page++) {
    const d = (await gql(FIGHT_QUERY, { code, fight: fightID, start }, 7 * 24 * 3600 * 1000)).reportData.report;
    fight = fight || d.fights[0];
    abilities = abilities || d.masterData.abilities;
    events = events.concat(d.events.data);
    start = d.events.nextPageTimestamp;
    if (!start) break;
  }
  const names = new Map(abilities.map((a) => [a.gameID, a.name]));
  // Un sort avec incantation apparaît au début (begincast) puis à l'impact (cast) : on garde le début
  const hasBegin = new Set(events.filter((e) => e.type === "begincast").map((e) => e.abilityGameID));
  const items = [];
  for (const e of events) {
    if (e.type !== "begincast" && !(e.type === "cast" && !hasBegin.has(e.abilityGameID))) continue;
    const name = names.get(e.abilityGameID);
    if (!name || /^(attack|unknown_|\d+$)/i.test(name)) continue;
    const t = e.timestamp - fight.startTime;
    const prev = items[items.length - 1];
    // Répétitions rapprochées du même sort (plusieurs ennemis, enchaînements) : un seul point « ×N »
    if (prev && prev.name === name && t - prev.last < 10000) { if (t - prev.last > 1500) prev.count++; prev.last = t; continue; }
    items.push({ name, id: e.abilityGameID, ms: t, last: t, count: 1 });
  }
  const fr = langue.en() ? {} : await actionNamesFr([...new Set(items.map((i) => i.id))]);
  for (const i of items) { if (fr[i.id]) i.fr = fr[i.id]; delete i.last; delete i.id; }
  return {
    source: { url: `https://www.fflogs.com/reports/${code}#fight=${fightID}`, duration: fight.endTime - fight.startTime },
    timeline: items,
  };
}


// Équipement porté : la page du perso donne les emplacements, chaque pièce a son infobulle à part.
const SLOTS = { 0: "Arme", 1: "Bouclier / main gauche", 2: "Tête", 3: "Torse", 4: "Mains", 6: "Jambes", 7: "Pieds",
  8: "Oreilles", 9: "Cou", 10: "Poignets", 11: "Bague", 12: "Bague", 13: "Cristal de l'âme" };
async function gear(id) {
  const main = await fetchHtml(`${lodestone()}/character/${id}/`);
  const re = /data-lazy_load_url="\/lodestone\/character\/\d+\/equipment\/tooltip\/(\d+)"><img src="([^"]+)"/g;
  const slots = [];
  let m;
  while ((m = re.exec(main))) if (!slots.some((x) => x.slot === +m[1])) slots.push({ slot: +m[1], icon: m[2] });
  const items = await Promise.all(slots.map(async ({ slot, icon }) => {
    try {
      const t = await fetchHtml(`${lodestone()}/character/${id}/equipment/tooltip/${slot}`);
      return {
        slot, slotName: langue.tr(SLOTS[slot]) || "?", icon,
        name: pick(t, /db-tooltip__item__name[^>]*>([^<]+)/),
        category: pick(t, /db-tooltip__item__category">([^<]+)/),
        ilvl: parseInt(pick(t, /db-tooltip__item__level[^>]*>[^<\d]*(\d+)/) || "0", 10),
        level: parseInt(pick(t, /db-tooltip__item_equipment__level">[^<\d]*(\d+)/) || "0", 10),
        glamour: pick(t, /db-tooltip__item__mirage[\s\S]*?<p>([^<]+)/),
      };
    } catch { return { slot, slotName: langue.tr(SLOTS[slot]) || "?", icon, name: null, ilvl: 0 }; }
  }));
  const job = pick(main, /character__class__data"><p>([^<]+)/);
  return { job, items: items.sort((a, b) => a.slot - b.slot) };
}

/* ---------- Analyse des wipes : qui meurt, sur quoi ---------- */
const DEATHS_QUERY = `query($code: String!, $fights: [Int]!) { reportData { report(code: $code) {
  events(fightIDs: $fights, dataType: Deaths, hostilityType: Friendlies, limit: 3000) { data }
  masterData { actors(type: "Player") { id name subType } abilities { gameID name } }
  fights(fightIDs: $fights) { id startTime } } } }`;
async function logsDeaths(ffId, enc, diff) {
  const { pulls } = await logsProg(ffId, enc, diff);
  const wipes = pulls.filter((p) => !p.kill).slice(-40); // les 40 derniers wipes
  const byCode = {};
  for (const w of wipes) { const m = w.url.match(/reports\/(\w+)#fight=(\d+)/); if (m) (byCode[m[1]] ||= []).push(+m[2]); }
  const abil = {}, per = {}, firstBy = {};
  let fights = 0, deaths = 0;
  for (const code of Object.keys(byCode).slice(-8)) {
    const r = (await gql(DEATHS_QUERY, { code, fights: byCode[code] }, 24 * 3600 * 1000)).reportData.report;
    if (!r) continue;
    const actors = Object.fromEntries((r.masterData?.actors || []).map((a) => [a.id, a]));
    const names = Object.fromEntries((r.masterData?.abilities || []).map((a) => [a.gameID, a.name]));
    const start = Object.fromEntries((r.fights || []).map((f) => [f.id, f.startTime]));
    fights += (r.fights || []).length;
    const seen = new Set();
    for (const e of (r.events?.data || []).sort((a, b) => a.timestamp - b.timestamp)) {
      const who = actors[e.targetID];
      if (!who || e.type !== "death") continue;
      deaths++;
      const what = names[e.killingAbilityGameID] || "Inconnu";
      (abil[what] ||= { name: what, count: 0, times: [] }).count++;
      abil[what].times.push(e.timestamp - (start[e.fight] || 0));
      const p = (per[who.name] ||= { name: who.name, job: who.subType, deaths: 0, first: 0 });
      p.deaths++;
      if (!seen.has(e.fight)) { seen.add(e.fight); p.first++; firstBy[what] = (firstBy[what] || 0) + 1; } // première mort de l'essai
    }
  }
  const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] || 0; };
  return {
    wipes: fights, deaths,
    abilities: Object.values(abil).sort((a, b) => b.count - a.count).slice(0, 12).map((a) => ({ name: a.name, count: a.count, t: median(a.times) })),
    firstBy: Object.entries(firstBy).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 8),
    players: Object.values(per).sort((a, b) => b.first - a.first || b.deaths - a.deaths),
  };
}

/* ---------- Ta rotation face au n°1 de ton job ---------- */
const MY_RANKS_QUERY = `query($id: Int!, $enc: Int!, $diff: Int) { characterData { character(id: $id) {
  name encounterRankings(encounterID: $enc, difficulty: $diff, metric: rdps) } } }`;
const FIGHT_META_QUERY = `query($code: String!, $fight: Int!) { reportData { report(code: $code) {
  fights(fightIDs: [$fight]) { id startTime endTime }
  masterData { actors(type: "Player") { id name subType } abilities { gameID name icon } } } } }`;
const CASTS_QUERY = `query($code: String!, $fight: Int!, $src: Int!, $s: Float, $e: Float) { reportData { report(code: $code) {
  events(fightIDs: [$fight], sourceID: $src, dataType: Casts, startTime: $s, endTime: $e, limit: 5000) { data } } } }`;
async function playerCasts(code, fight, name) {
  const r = (await gql(FIGHT_META_QUERY, { code, fight }, 7 * 86400000)).reportData.report;
  const f = r?.fights?.[0];
  const actor = r?.masterData?.actors?.find((a) => a.name === name);
  if (!f || !actor) throw httpError(404, "Rapport introuvable ou joueur absent du rapport.");
  const ab = Object.fromEntries(r.masterData.abilities.map((a) => [a.gameID, a]));
  const ev = (await gql(CASTS_QUERY, { code, fight, src: actor.id, s: f.startTime, e: f.endTime }, 7 * 86400000)).reportData.report.events.data;
  const casts = ev.filter((e) => e.type === "cast" && ab[e.abilityGameID] && !/^(attack|attaque|shot|tir)$/i.test(ab[e.abilityGameID].name))
    .map((e) => ({ t: e.timestamp - f.startTime, id: e.abilityGameID, name: ab[e.abilityGameID].name, icon: ab[e.abilityGameID].icon }));
  const counts = {};
  for (const c of casts) (counts[c.id] ||= { name: c.name, icon: c.icon, n: 0 }).n++;
  return { duration: f.endTime - f.startTime, opener: casts.filter((c) => c.t < 30000).slice(0, 30), counts };
}
async function logsOpener(ffId, enc, diff) {
  const vars = { id: Number(ffId), enc: Number(enc) };
  if (diff) vars.diff = Number(diff);
  const c = (await gql(MY_RANKS_QUERY, vars)).characterData.character;
  const ranks = (c?.encounterRankings?.ranks || []).filter((r) => r.report?.code);
  if (!ranks.length) throw httpError(404, "Aucun kill classé sur ce combat.");
  const best = ranks.reduce((m, r) => (r.amount > m.amount ? r : m));
  const tvars = { enc: Number(enc), spec: best.spec };
  if (diff) tvars.diff = Number(diff);
  const top = (await gql(TOP_SPEC_QUERY, tvars, 6 * 3600 * 1000)).worldData.encounter?.characterRankings?.rankings?.[0];
  if (!top?.report) throw httpError(404, "Pas de classement pour ce job.");
  const meName = c.name || (await character(ffId).catch(() => ({}))).name;
  const [mine, theirs] = await Promise.all([
    playerCasts(best.report.code, best.report.fightID, best.name || c.name || meName),
    playerCasts(top.report.code, top.report.fightID, top.name),
  ]);
  return {
    spec: best.spec,
    me: { amount: best.amount, url: `https://www.fflogs.com/reports/${best.report.code}#fight=${best.report.fightID}`, ...mine },
    top: { amount: top.amount, name: top.name, server: top.server?.name, url: `https://www.fflogs.com/reports/${top.report.code}#fight=${top.report.fightID}`, ...theirs },
  };
}

/* ---------- Membres d'une compagnie libre (Lodestone) ---------- */
async function fcMembers(fcId) {
  const members = [];
  let name = null;
  for (let page = 1; page <= 10; page++) {
    const html = await fetchHtml(`${lodestone()}/freecompany/${fcId}/member/?page=${page}`);
    name ||= pick(html, /entry__freecompany__name">([^<]+)/);
    const re = /<li class="entry"><a href="\/lodestone\/character\/(\d+)\/" class="entry__bg">([\s\S]*?)<\/a><\/li>/g;
    let m;
    while ((m = re.exec(html))) members.push({
      id: m[1], name: pick(m[2], /entry__name">([^<]+)/), world: pick(m[2], /entry__world">(?:<i[^>]*><\/i>)?([^<]+)/),
      avatar: pick(m[2], /<img src="([^"]+)"/), rank: pick(m[2], /entry__freecompany__info"><li><img[^>]*><span>([^<]+)/),
    });
    const pager = html.match(/btn__pager__current">[^<]*?(\d+)\s*\/\s*(\d+)/);
    if (!pager || +pager[1] >= +pager[2]) break;
  }
  return { id: fcId, name, members };
}

/* ---------- Pêche océanique : poissons et appâts (données de ffxiv.oceanfishing.boats, en français) ---------- */
const OCEAN_DATA = "https://ffxiv.oceanfishing.boats/fishdata/";
const oceanCache = new Map();
function parseCsv(text) {
  const rows = []; let row = [], f = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(f); f = ""; }
    else if (c === "\n") { row.push(f.replace(/\r$/, "")); rows.push(row); row = []; f = ""; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter((r) => r.length > 3).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ""])));
}
const plain = (s) => decode((s || "").replace(/<img[^>]*alt="([^"]*)"[^>]*>/g, "$1").replace(/<[^>]+>/g, "")).replace(/\s+/g, " ");
async function oceanFish(route) {
  if (!["indigo", "ruby"].includes(route)) throw Object.assign(new Error("Route inconnue"), { status: 404 });
  const hit = oceanCache.get(route);
  if (hit && Date.now() - hit.t < 24 * 3600e3) return hit.data;
  const res = await fetch(`${OCEAN_DATA}${route}-FR.csv`, { headers: { "User-Agent": "Mozilla/5.0 (XIVStatisfy app)" } });
  if (!res.ok) throw Object.assign(new Error("Données de pêche indisponibles (" + res.status + ")"), { status: 502 });
  const yes = (v) => v === "Yes";
  const fish = parseCsv(await res.text()).map((r) => {
    const tag = (r.Fish.match(/^([A-Z])!/) || [])[1] || "";
    const routes = Object.keys(r).filter((k) => /^Route\d+$/.test(k) && yes(r[k])).map((k) => +k.slice(5));
    const spectral = ["TimeFrameDay", "TimeFrameSunset", "TimeFrameNight"].some((k) => r[k]);
    return {
      stop: r.Stop, name: plain(r.FishTranslated).replace(/^[A-Z]!/, ""), en: r.Fish.replace(/^[A-Z]!/, ""),
      blue: tag === "F", intuition: tag === "I", spectral,
      times: spectral ? { D: yes(r.TimeFrameDay), S: yes(r.TimeFrameSunset), N: yes(r.TimeFrameNight) } : null,
      bait: plain(r.BestBaitTranslated), mooch: plain(r.BaitMoochTypeTranslated), special: plain(r.BaitSpecialTypeTranslated),
      need: plain(r.Intuition), bite: r.Bite, hook: plain(r.hooksetName), points: +r.Points || 0, stars: +r.Stars || 0,
      species: r.Species || "", speciesFr: r.SpeciesTranslated || "", routes,
    };
  });
  const data = { route, fish, source: "https://ffxiv.oceanfishing.boats/" };
  oceanCache.set(route, { t: Date.now(), data });
  return data;
}

/* ---------- Eureka : lecture des trackers partagés de ffxiv-eureka.com (canal Phoenix, lecture seule) ---------- */
// Node 19 n'a pas de client WebSocket : petit client maison (texte seulement)
const tls = require("tls"), crypto = require("crypto");
function wsConnect(host, path, onMessage, { port = 443, secure = true } = {}) {
  const key = crypto.randomBytes(16).toString("base64");
  const ready = () => {
    sock.write(`GET ${path} HTTP/1.1\r\nHost: ${host}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ${key}\r\nSec-WebSocket-Version: 13\r\nUser-Agent: XIVStatisfy app\r\n\r\n`);
  };
  const sock = secure ? tls.connect(port, host, { servername: host }, ready) : require("net").connect(port, host, ready);
  let buf = Buffer.alloc(0), open = false;
  const api = {
    send(text) {
      const data = Buffer.from(text), mask = crypto.randomBytes(4);
      let head;
      if (data.length < 126) head = Buffer.from([0x81, 0x80 | data.length]);
      else if (data.length < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 0x80 | 126; head.writeUInt16BE(data.length, 2); }
      else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(data.length), 2); }
      const body = Buffer.from(data.map((b, i) => b ^ mask[i % 4]));
      sock.write(Buffer.concat([head, mask, body]));
    },
    close() { sock.end(); },
    onopen: null, onclose: null,
  };
  sock.on("data", (chunk) => {
    buf = Buffer.concat([buf, chunk]);
    if (!open) {
      const end = buf.indexOf("\r\n\r\n");
      if (end < 0) return;
      const head = buf.slice(0, end).toString();
      if (!/^HTTP\/1\.1 101/.test(head)) { sock.end(); return; }
      open = true; buf = buf.slice(end + 4); api.onopen && api.onopen();
    }
    let parts = [];
    while (buf.length >= 2) {
      const op = buf[0] & 0x0f, fin = buf[0] & 0x80;
      let len = buf[1] & 0x7f, off = 2;
      if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); off = 10; }
      if (buf.length < off + len) break;
      const payload = buf.slice(off, off + len);
      buf = buf.slice(off + len);
      if (op === 1 || op === 0) { parts.push(payload); if (fin) { onMessage(Buffer.concat(parts).toString()); parts = []; } }
      else if (op === 8) sock.end();
    }
  });
  sock.on("close", () => api.onclose && api.onclose());
  sock.on("error", () => {});
  return api;
}

const EU_HOST = "ffxiv-eureka.com", EU_PATH = "/socket/websocket?vsn=2.0.0";
// Pour les tests seulement : EUREKA_WS=ws://127.0.0.1:9999 vise un faux serveur local
const EU_TEST = process.env.EUREKA_WS && new URL(process.env.EUREKA_WS);
const euConnect = (onMessage) => EU_TEST
  ? wsConnect(EU_TEST.hostname, EU_PATH, onMessage, { port: +EU_TEST.port, secure: false })
  : wsConnect(EU_HOST, EU_PATH, onMessage);
const euInstanceAttrs = (d) => ({
  id: d.id, zone: +d.relationships?.zone?.data?.id || null,
  pops: JSON.parse(d.attributes?.["notorious-monsters"] || "{}"),
  updatedAt: d.attributes?.["updated-at"] || null, createdAt: d.attributes?.["created-at"] || null,
});
// Rejoint un canal, attend l'état initial, et garde la connexion tant qu'on en a besoin
function euJoin(topic, { keep = false, onPayload } = {}) {
  return new Promise((resolve, reject) => {
    let ref = 1, done = false, beat = null;
    const ws = euConnect((raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      const [, , t, event, payload] = m;
      if (t !== topic) return;
      if (event === "phx_reply" && payload?.status !== "ok" && !done) { done = true; ws.close(); reject(Object.assign(new Error("Tracker introuvable sur ffxiv-eureka.com"), { status: 404 })); }
      if (event === "initial_payload" && !done) { done = true; resolve({ ws, payload, stop }); if (!keep) stop(); }
      else if (event === "payload" || event === "instance_removed") onPayload?.(event, payload);
    });
    function stop() { clearInterval(beat); ws.onclose = null; ws.close(); }
    ws.onopen = () => {
      ws.send(JSON.stringify([String(ref), String(ref), topic, "phx_join", {}]));
      beat = setInterval(() => ws.send(JSON.stringify([null, String(++ref), "phoenix", "heartbeat", {}])), 30e3);
    };
    ws.onclose = () => { clearInterval(beat); if (!done) { done = true; reject(Object.assign(new Error("ffxiv-eureka.com ne répond pas"), { status: 502 })); } else onPayload?.("closed"); };
    setTimeout(() => { if (!done) { done = true; stop(); reject(Object.assign(new Error("ffxiv-eureka.com ne répond pas"), { status: 504 })); } }, 10e3);
  });
}
// Trackers publics d'un centre de données (cache 30 s)
const euListCache = new Map();
async function euList(dc) {
  const hit = euListCache.get(dc);
  if (hit && Date.now() - hit.t < 30e3) return hit.data;
  const { payload } = await euJoin(`datacenter:${+dc}`);
  const data = { dc: +dc, instances: (payload?.data || []).map(euInstanceAttrs) };
  euListCache.set(dc, { t: Date.now(), data });
  return data;
}
// Trackers suivis : une connexion ouverte par tracker tant que l'appli le demande (fermée après 3 min sans demande)
const euFollow = new Map();
async function euInstance(id) {
  if (!/^[a-z0-9-]{3,20}$/i.test(id)) throw Object.assign(new Error("ID de tracker invalide"), { status: 400 });
  let f = euFollow.get(id);
  if (f && !f.closed) { f.asked = Date.now(); return f.state; }
  f = { asked: Date.now(), closed: false, state: null };
  euFollow.set(id, f);
  try {
    const conn = await euJoin(`instance:${id}`, { keep: true, onPayload: (event, p) => {
      if (event === "closed") { f.closed = true; return; }
      if (event === "instance_removed") { f.state = { ...f.state, removed: true, live: false }; f.conn?.stop(); f.closed = true; return; }
      const d = Array.isArray(p?.data) ? p.data.find((x) => x.type === "instance") : p?.data;
      if (d?.type === "instance") f.state = { ...euInstanceAttrs(d), live: true, receivedAt: Date.now() };
    } });
    f.conn = conn;
    const d = Array.isArray(conn.payload?.data) ? conn.payload.data.find((x) => x.type === "instance") : conn.payload?.data;
    if (!d) throw Object.assign(new Error("Tracker introuvable sur ffxiv-eureka.com"), { status: 404 });
    f.state = { ...euInstanceAttrs(d), live: true, receivedAt: Date.now() };
    return f.state;
  } catch (e) { euFollow.delete(id); throw e; }
}
// Écriture sur un tracker (pop / effacer) : connexion à part, le mot de passe est envoyé au site puis oublié.
// Même déroulé que le site : rejoindre → set_password → attendre password_set → action → attendre la réponse.
function euWrite(id, password, action) {
  if (!/^[a-z0-9-]{3,20}$/i.test(id)) return Promise.reject(Object.assign(new Error("ID de tracker invalide"), { status: 400 }));
  if (!password) return Promise.reject(Object.assign(new Error("Mot de passe manquant"), { status: 400 }));
  const topic = `instance:${id}`;
  return new Promise((resolve, reject) => {
    let ref = 1, step = "join", actionRef = null, finished = false;
    const finish = (err, data) => {
      if (finished) return; finished = true; clearTimeout(timer); ws.onclose = null; ws.close();
      err ? reject(err) : resolve(data);
    };
    const push = (event, payload) => { const r = String(++ref); ws.send(JSON.stringify(["1", r, topic, event, payload])); return r; };
    const ws = euConnect((raw) => {
      let m; try { m = JSON.parse(raw); } catch { return; }
      const [, r, t, event, payload] = m;
      if (t !== topic) return;
      if (step === "join" && event === "phx_reply" && r === "1") {
        if (payload?.status !== "ok") return finish(Object.assign(new Error("Tracker introuvable sur ffxiv-eureka.com"), { status: 404 }));
        step = "password"; push("set_password", { password: String(password).trim() });
      } else if (step === "password" && event === "password_set") {
        if (payload?.success !== true) return finish(Object.assign(new Error("Mot de passe refusé par le site"), { status: 403 }));
        if (!action) return finish(null, { ok: true });
        step = "action"; actionRef = push(action.event, action.payload);
        // Le site renvoie l'état à jour (« payload ») ; s'il ne répond pas du tout, on considère l'envoi fait au bout de 4 s
        setTimeout(() => finish(null, { ok: true, unconfirmed: true }), 4000);
      } else if (step === "action" && ((event === "phx_reply" && r === actionRef) || event === "payload")) {
        if (event === "phx_reply" && payload?.status && payload.status !== "ok") return finish(Object.assign(new Error("Le site a refusé la modification"), { status: 502 }));
        finish(null, { ok: true });
      }
    });
    ws.onopen = () => ws.send(JSON.stringify(["1", "1", topic, "phx_join", {}]));
    ws.onclose = () => finish(Object.assign(new Error("ffxiv-eureka.com ne répond pas"), { status: 502 }));
    const timer = setTimeout(() => finish(Object.assign(new Error("ffxiv-eureka.com ne répond pas"), { status: 504 })), 12e3);
  });
}
async function euWriteRoute(req, id, kind) {
  const { password, nm, time } = await readBody(req);
  const nmId = parseInt(nm, 10);
  if (kind !== "unlock" && !(nmId > 0 && nmId < 1000)) throw Object.assign(new Error("NM inconnu"), { status: 400 });
  const action = kind === "pop" ? { event: "set_kill_time", payload: { id: nmId, time: Number.isFinite(time) ? Math.round(time) : Date.now() } }
    : kind === "reset" ? { event: "reset_kill", payload: { id: nmId } } : null;
  const out = await euWrite(id, password, action);
  euListCache.clear();
  return out;
}
setInterval(() => {
  for (const [id, f] of euFollow) if (f.closed || Date.now() - f.asked > 3 * 60e3) { f.conn?.stop(); euFollow.delete(id); }
}, 60e3).unref();

/* ---------- Lunule : trackers partagés de tracker.xivstats.com (Occult Tracker) ---------- */
// ⚠️ La base du site donne le mot de passe des trackers à qui le demande. Ici on liste toujours les colonnes voulues,
// sans « password » : il n'est jamais lu, ni gardé, ni renvoyé. Celui tapé par l'utilisateur sert seulement de filtre.
// OCCULT_API=http://127.0.0.1:9998/x : pour les tests seulement, vise un faux site local
const OCC_API = process.env.OCCULT_API || "https://infi.ovh/api/OccultTrackerV3";
// Clé publique du site Occult Tracker : elle lui appartient, elle n'est donc pas livrée avec le code (occult.txt, facultatif)
const OCC_KEY = process.env.OCCULT_KEY || (() => { try { return fs.readFileSync(path.join(__dirname, "occult.txt"), "utf8").trim(); } catch { return ""; } })();
const OCC_COLS = "tracker_id,tracker_type,territory,datacenter,last_update,encounter_history,fate_history,pot_history";
const OCC_ZONES = { 1252: "sud", 1346: "nord" };
const occErr = (msg, status) => Object.assign(new Error(msg), { status });
async function occFetch(params, options = {}) {
  if (!OCC_KEY) throw occErr("La synchronisation avec Occult Tracker n'est pas incluse dans cette version : utilise le lien vers le site", 501);
  let res;
  try {
    res = await fetch(`${OCC_API}?${new URLSearchParams(params)}`, { ...options, signal: AbortSignal.timeout(10e3),
      headers: { apikey: OCC_KEY, Authorization: "Bearer " + OCC_KEY, "Content-Type": "application/json", ...options.headers } });
  } catch { throw occErr("Occult Tracker ne répond pas", 502); }
  if (!res.ok) throw occErr("Occult Tracker a refusé la demande (" + res.status + ")", 502);
  const data = await res.json().catch(() => null);
  if (!Array.isArray(data)) throw occErr("Réponse inattendue d'Occult Tracker", 502);
  return data;
}
const occParse = (text) => { try { const a = JSON.parse(text); return Array.isArray(a) ? a : []; } catch { return []; } };
function occTracker(x) {
  const ms = (t) => t > 0 ? t * 1000 : 0;
  const hist = (text) => Object.fromEntries(occParse(text).map((e) => [e.fate_id, {
    spawn: ms(e.spawn_time), death: ms(e.death_time), seen: ms(e.last_seen),
    alive: e.spawn_time > 0 && !(e.death_time > e.spawn_time), ces: e.killed_ces || 0, fates: e.killed_fates || 0 }]));
  return { id: x.tracker_id, auto: x.tracker_type !== 2, zone: OCC_ZONES[x.territory] || null, dc: x.datacenter, updated: ms(x.last_update),
    ces: hist(x.encounter_history), fates: hist(x.fate_history), pots: hist(x.pot_history) };
}
const occListCache = new Map(), occCache = new Map();
// Trackers mis à jour depuis moins de 15 min
async function occList(dc) {
  const hit = occListCache.get(dc);
  if (hit && Date.now() - hit.t < 15e3) return hit.data;
  const rows = await occFetch({ select: OCC_COLS, datacenter: "eq." + (+dc), last_update: "gte." + Math.floor(Date.now() / 1000 - 900), order: "last_update.desc", limit: 40 });
  const data = { dc: +dc, instances: rows.map(occTracker).filter((x) => x.zone).map((x) => ({ id: x.id, auto: x.auto, zone: x.zone, updated: x.updated,
    active: +(Object.entries(x.ces).find(([, e]) => e.alive) || [0])[0] })) };
  occListCache.set(dc, { t: Date.now(), data });
  return data;
}
async function occInstance(id) {
  const hit = occCache.get(id);
  if (hit && Date.now() - hit.t < 4e3) return hit.data;
  const [row] = await occFetch({ select: OCC_COLS, tracker_id: "eq." + id });
  if (!row) throw occErr("Tracker introuvable sur Occult Tracker", 404);
  const data = occTracker(row);
  if (!data.zone) throw occErr("Ce tracker est trop ancien ou d'une zone inconnue", 404);
  if (occCache.size > 200) occCache.clear();
  occCache.set(id, { t: Date.now(), data });
  return data;
}
// kind : unlock (vérifie le mot de passe), spawned (vient d'apparaître), dead (vient de finir) — comme les boutons du site
async function occWriteRoute(req, id, kind) {
  const { password, fate } = await readBody(req);
  const pw = String(password || "").trim();
  if (!pw || pw.length > 200) throw occErr("Mot de passe manquant", 400);
  const mine = { tracker_id: "eq." + id, password: "eq." + pw };
  for (let i = 0; i < 3; i++) {
    const [row] = await occFetch({ select: OCC_COLS, ...mine });
    if (!row) throw occErr("Mot de passe refusé par le site", 403);
    if (row.tracker_type !== 2) throw occErr("Ce tracker se remplit tout seul : on ne peut pas le modifier à la main", 409);
    if (kind === "unlock") return { ok: true };
    const col = ["encounter_history", "pot_history"].find((c) => occParse(row[c]).some((e) => e.fate_id === +fate));
    if (!col) throw occErr("Rencontre inconnue sur ce tracker", 400);
    const list = occParse(row[col]), e = list.find((x) => x.fate_id === +fate), now = Math.floor(Date.now() / 1000);
    if (kind === "spawned") { e.spawn_time = now; e.death_time = -1; } else e.death_time = now;
    e.last_seen = now;
    // « last_update » en plus : si quelqu'un du groupe a modifié le tracker entre-temps, on relit au lieu d'écraser
    const done = await occFetch({ select: "tracker_id", ...mine, last_update: "eq." + row.last_update }, {
      method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ [col]: JSON.stringify(list), last_update: Math.max(now, row.last_update + 1) }) });
    if (done.length) { occCache.delete(id); occListCache.clear(); return { ok: true }; }
  }
  throw occErr("Le tracker change trop vite, réessaie", 409);
}

/* ---------- Chasse : minuteurs partagés de ffxivhunt.com ---------- */
// La lecture demande juste l'identifiant. Pour noter une mort, on se connecte avec le mot de passe tapé par l'utilisateur :
// il est envoyé seulement au site, et gardé en mémoire le temps de la session (jamais écrit sur le disque).
// HUNT_SITE=http://127.0.0.1:9997 : pour les tests seulement, vise un faux site local
const HUNT_SITE = process.env.HUNT_SITE || "https://ffxivhunt.com";
const huntJars = new Map(), huntCache = new Map(); // id → cookies de lecture ; id → dernière lecture
const huntAdmins = new Map(); // id → { jar, pw, worlds, t }
const huntErr = (msg, status) => Object.assign(new Error(msg), { status });
async function huntFetch(jar, path, form) {
  let res;
  try {
    res = await fetch(HUNT_SITE + path, { method: form ? "POST" : "GET", body: form ? new URLSearchParams(form) : undefined, redirect: "manual", signal: AbortSignal.timeout(15e3),
      headers: { "User-Agent": "Mozilla/5.0", Cookie: Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ") } });
  } catch { throw huntErr("ffxivhunt.com ne répond pas", 504); }
  for (const c of (res.headers.getSetCookie?.() || (res.headers.get("set-cookie") || "").split(/,(?=\s*[A-Za-z0-9_]+=)/))) { const m = c.match(/^\s*([^=;]+)=([^;]*)/); if (m) jar[m[1]] = m[2]; }
  if (res.status >= 400) throw huntErr("ffxivhunt.com a un souci (erreur " + res.status + ")", 502);
  return { status: res.status, text: await res.text() };
}
function huntJson(r) { try { return r.status === 200 ? JSON.parse(r.text) : null; } catch { return null; } }
async function huntRead(id) {
  const hit = huntCache.get(id); if (hit && Date.now() - hit.t < 20e3) return hit.data;
  let jar = huntJars.get(id), d = null;
  for (let i = 0; i < 2 && !d; i++) { // le site renvoie ailleurs tant qu'on n'a pas ses cookies
    if (!jar || i) { jar = {}; await huntFetch(jar, "/hunt_timer.php"); }
    d = huntJson(await huntFetch(jar, "/ajax_hunt_timer.php", { action: "load", key: id }));
  }
  if (!d || typeof d !== "object") throw huntErr("ffxivhunt.com a répondu quelque chose d'inattendu", 502);
  if (huntJars.size > 100) huntJars.clear(); if (huntCache.size > 100) huntCache.clear();
  huntJars.set(id, jar);
  const data = { at: Date.now(), list: Object.values(d).map((r) => ({ h: +r[0], rk: String(r[4]), srv: String(r[6]), inst: String(r[5] ?? ""), pct: +r[1] || 0, txt: String(r[2] ?? "").slice(0, 60) })) };
  huntCache.set(id, { t: Date.now(), data }); return data;
}
async function huntLogin(id, pw) {
  const old = huntAdmins.get(id); if (old && old.pw === pw && Date.now() - old.t < 10 * 60e3) return old;
  const jar = {}; await huntFetch(jar, "/hunt_timer.php");
  await huntFetch(jar, "/hunt_timer.php", { timer_id_input: id, password_input: pw });
  const { text } = await huntFetch(jar, "/hunt_timer.php?tracker=" + encodeURIComponent(id));
  if (!text.includes("kill_btn") || !text.includes(id)) throw huntErr("Identifiant ou mot de passe refusé par le site", 403);
  const worlds = {}; // numéro du monde dans ce minuteur → nom du monde
  for (const p of text.split(/id="server-\d+-pane"/).slice(1)) { const n = p.match(/<h2 class="content-heading">\s*([^<]+?)\s*<\/h2>/), s = p.match(/hunt_\d+_[A-Z]+_(\d+)_/); if (n && s) worlds[s[1]] = n[1]; }
  const a = { jar, pw, worlds, t: Date.now() }; if (huntAdmins.size > 50) huntAdmins.clear(); huntAdmins.set(id, a); return a;
}
async function huntWriteRoute(req, id, kind) {
  const b = await readBody(req), pw = String(b.password || "").trim();
  if (!pw || pw.length > 200) throw huntErr("Mot de passe manquant", 400);
  if (kind === "unlock") return { ok: true, worlds: (await huntLogin(id, pw)).worlds };
  const h = +b.h, srv = String(b.srv || ""), rank = b.rank;
  if (!(h > 0 && h < 10000) || !/^\d{1,12}$/.test(srv) || !["A", "S"].includes(rank)) throw huntErr("Monstre inconnu", 400);
  const a = await huntLogin(id, pw); if (!a.worlds[srv]) throw huntErr("Ce monde n'est pas dans ce minuteur", 400);
  const d = huntJson(await huntFetch(a.jar, "/ajax_hunt_timer.php", { action: "kill", key: id, value: `hunt_${h}_${rank}_${srv}_` }));
  huntCache.delete(id);
  if (!Array.isArray(d) || !d.some((r) => +r[0] === h && r[2] === rank)) { huntAdmins.delete(id); throw huntErr("Le site n'a pas confirmé la mort", 502); }
  return { ok: true };
}

/* ---------- Modèles 3D : fichiers du jeu et exports de Meddle, seulement pour le navigateur de ce PC ---------- */
const MEDDLE_DIR = process.env.MEDDLE_DIR || path.join(require("os").homedir(), "Documents", "Meddle");
async function meddleList() {
  const out = [];
  const walk = async (dir, depth) => {
    for (const e of await fs.promises.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { if (depth < 4 && e.name !== "cache") await walk(f, depth + 1); }
      else if (/\.(glb|gltf)$/i.test(e.name)) { const rel = path.relative(MEDDLE_DIR, f).split(path.sep).join("/"); out.push({ path: rel, name: rel.replace(/\.\w+$/, ""), t: (await fs.promises.stat(f)).mtimeMs }); }
    }
  };
  await walk(MEDDLE_DIR, 0);
  return out.sort((a, b) => b.t - a.t).slice(0, 200);
}
async function route3d(req, res, url) {
  if (!isLocal(req) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || "")) throw httpError(403, "Les modèles 3D ne sont visibles que sur le PC où le jeu est installé.");
  const json = (d) => { res.writeHead(200, { "Content-Type": MIME[".json"], "Cache-Control": "no-store" }); res.end(JSON.stringify(d)); };
  const p = url.searchParams.get("p") || "", what = url.pathname.slice(8);
  if (what === "status") return json({ ok: await jeu3d.status() });
  if (what === "exports") return json({ files: await meddleList() });
  let data = null;
  if (what === "f") { if (!jeu3d.OK_PATH.test(p)) throw httpError(400, "Chemin refusé"); data = await jeu3d.readFile(p); }
  else if (what === "export") {
    const f = path.resolve(MEDDLE_DIR, p), root = path.resolve(MEDDLE_DIR) + path.sep;
    if (!f.startsWith(root) || !/\.(glb|gltf|bin|png|jpe?g)$/i.test(f)) throw httpError(400, "Chemin refusé");
    data = await fs.promises.readFile(f).catch(() => null);
  }
  if (!data) throw httpError(404, "Introuvable");
  res.writeHead(200, { "Content-Type": "application/octet-stream", "Content-Length": data.length, "Cache-Control": what === "f" ? "private, max-age=3600" : "no-store" });
  res.end(data);
}

/* ---------- Quêtes accomplies, relues dans les journaux d'ACT ----------
   Lecture seule, sur ce PC. On ne garde que « Vous avez accompli / acceptez / abandonnez la quête », avec le nom du personnage connecté. */
const ACT_DIRS = process.env.ACT_LOGS ? [process.env.ACT_LOGS] : [path.join(process.env.APPDATA || "", "Advanced Combat Tracker", "FFXIVLogs"), path.join(require("os").homedir(), "Documents", "IINACT")];
const ACT_CACHE = path.join(__dirname, ".quetes-act.json");
const ACT_MARKS = [["accompli la quête", "f"], ["acceptez la quête", "a"], ["abandonnez la quête", "x"], ["” complete!", "f"], ["” accepted.", "a"], ["” abandoned.", "x"]].map(([t, k]) => [Buffer.from(t), k]);
const ACT_WHO = Buffer.from("\n02|");
async function actScanFile(file) {
  const out = [], h = await fs.promises.open(file), B = Buffer.alloc(1 << 23);
  let who = "", rest = Buffer.from("\n"), pos = 0;
  try {
    for (;;) {
      const { bytesRead: n } = await h.read(B, 0, B.length, pos); if (!n) break;
      pos += n;
      const b = Buffer.concat([rest, B.subarray(0, n)]), cut = b.lastIndexOf(10), c = b.subarray(0, cut), ev = [];
      rest = Buffer.from(b.subarray(cut)); // commence par le saut de ligne
      for (const [m, k] of [[ACT_WHO, ""], ...ACT_MARKS]) for (let i = 0; (i = c.indexOf(m, i)) >= 0; i += m.length) ev.push([i + (k ? 0 : 1), k]);
      ev.sort((x, y) => x[0] - y[0]);
      for (const [i, k] of ev) {
        const e = c.indexOf(10, i), p = c.toString("utf8", c.lastIndexOf(10, i - 1) + 1, e < 0 ? c.length : e).split("|");
        if (!k) { who = p[3] || who; continue; }
        const m = p[0] === "00" && !p[3] && p[4]?.match(/^Vous (?:avez accompli|acceptez|abandonnez) la quête\s*[“"«]\s*(.+?)\s*[”"»]\s*\.?\s*$|^“(.+?)[,.]?” (?:complete!|accepted\.|abandoned\.)\s*$/);
        if (m && who) out.push([who, k, m[1] || m[2], p[1].slice(0, 10)]);
      }
    }
  } finally { await h.close(); }
  return out;
}
let actScanning = null;
const actScan = () => actScanning ||= (async () => {
  const files = [], old = await fs.promises.readFile(ACT_CACHE, "utf8").then(JSON.parse).catch(() => ({})), now = {};
  const walk = async (dir, depth) => { for (const e of await fs.promises.readdir(dir, { withFileTypes: true }).catch(() => [])) { const f = path.join(dir, e.name); if (e.isDirectory()) { if (depth < 2) await walk(f, depth + 1); } else if (/\.log$/i.test(e.name)) files.push(f); } };
  for (const d of ACT_DIRS) await walk(d, 0);
  const todo = [...files];
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let f; (f = todo.pop());) {
      const s = await fs.promises.stat(f).catch(() => null); if (!s) continue;
      const k = `${s.size}:${Math.round(s.mtimeMs)}`;
      now[f] = old[f]?.k === k ? old[f] : { k, e: await actScanFile(f).catch(() => []) };
    }
  }));
  await fs.promises.writeFile(ACT_CACHE, JSON.stringify(now)).catch(() => {});
  return now;
})().finally(() => { actScanning = null; });
async function actQuests(req, res, url) {
  if (!isLocal(req) || !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || "")) throw httpError(403, "Les journaux d'ACT ne sont lus que sur le PC où tu joues.");
  const name = (url.searchParams.get("name") || "").trim().toLowerCase(), S = await actScan();
  const ev = Object.values(S).flatMap((x) => x.e).filter(([w]) => w.toLowerCase() === name).sort((a, b) => a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : 0).map(([, k, n, d]) => [k, n, d]);
  res.writeHead(200, { "Content-Type": MIME[".json"], "Cache-Control": "no-store" }); res.end(JSON.stringify({ files: Object.keys(S).length, ev }));
}

function sendJson(res, status, data) {
  if (data?.error) data = { ...data, error: langue.tr(data.error) };
  res.writeHead(status, { "Content-Type": MIME[".json"], "Access-Control-Allow-Origin": "*" });
  res.end(JSON.stringify(data));
}

/* ---------- Niveau de joueur et partie commune (amis, photos, événements) ---------- */
const niveau = require("./niveau")({ character, gql, logsCharacter, logsZones, file: process.env.HOSTED && !process.env.DATA_DIR ? "" : path.join(process.env.DATA_DIR || path.join(__dirname, "data"), "combats.json"),
  collect: async (id) => { const r = await fetch(`https://ffxivcollect.com/api/characters/${id}`, { headers: { "User-Agent": "XIVStatisfy app" } }); if (r.status === 404) return null; if (!r.ok) throw new Error("FFXIV Collect " + r.status); return r.json(); } });
const social = require("./social")({ character, freshCharacter: (id) => character(id, true), level: niveau, dir: process.env.DATA_DIR || path.join(__dirname, "data"),
  // En ligne, sans dossier durable, tout serait effacé à chaque redémarrage : on préfère ne pas ouvrir
  off: process.env.HOSTED && !process.env.DATA_DIR ? "La partie commune n'est pas activée sur ce serveur : il lui faut un dossier durable (DATA_DIR)." : "" });

http
  .createServer((req, res) => langue.suivre(req, async () => {
    const url = new URL(req.url, "http://localhost");
    try {
      if (url.pathname === "/api/search") {
        const name = url.searchParams.get("name") || "";
        if (name.trim().length < 2) return sendJson(res, 400, { error: "Nom trop court" });
        return sendJson(res, 200, await search(name, url.searchParams.get("world")));
      }
      const cm = url.pathname.match(/^\/api\/character\/(\d+)$/);
      if (cm) return sendJson(res, 200, await character(cm[1]));
      const gm = url.pathname.match(/^\/api\/gear\/(\d+)$/);
      if (gm) return sendJson(res, 200, await gear(gm[1]));
      if (url.pathname === "/api/logs/status") {
        const { id, secret } = creds();
        return sendJson(res, 200, { configured: !!(id && secret), canConfigure: isLocal(req) });
      }
      if (url.pathname === "/api/logs/config" && req.method === "POST") return sendJson(res, 200, await saveLogsConfig(req));
      if (url.pathname === "/api/logs/zones") return sendJson(res, 200, await logsZones());
      const pm = url.pathname.match(/^\/api\/logs\/prog\/(\d+)$/);
      if (pm) return sendJson(res, 200, await logsProg(pm[1], url.searchParams.get("encounter"), url.searchParams.get("difficulty")));
      const topm = url.pathname.match(/^\/api\/logs\/top\/(\d+)$/);
      if (topm) return sendJson(res, 200, await logsTop(topm[1], url.searchParams.get("difficulty"), url.searchParams.get("spec") || undefined));
      const tm = url.pathname.match(/^\/api\/logs\/timeline\/(\d+)$/);
      if (tm) return sendJson(res, 200, await logsTimeline(tm[1], url.searchParams.get("difficulty")));
      const dm = url.pathname.match(/^\/api\/logs\/deaths\/(\d+)$/);
      if (dm) return sendJson(res, 200, await logsDeaths(dm[1], url.searchParams.get("encounter"), url.searchParams.get("difficulty")));
      const om = url.pathname.match(/^\/api\/logs\/opener\/(\d+)$/);
      if (om) return sendJson(res, 200, await logsOpener(om[1], url.searchParams.get("encounter"), url.searchParams.get("difficulty")));
      const fm = url.pathname.match(/^\/api\/fc\/(\d+)$/);
      if (fm) return sendJson(res, 200, await fcMembers(fm[1]));
      const ocm = url.pathname.match(/^\/api\/ocean\/([a-z]+)$/);
      if (ocm) return sendJson(res, 200, await oceanFish(ocm[1]));
      const eul = url.pathname.match(/^\/api\/eureka\/list\/(\d+)$/);
      if (eul) return sendJson(res, 200, await euList(eul[1]));
      const euw = url.pathname.match(/^\/api\/eureka\/instance\/([A-Za-z0-9-]+)\/(unlock|pop|reset)$/);
      if (euw && req.method === "POST") return sendJson(res, 200, await euWriteRoute(req, euw[1], euw[2]));
      const eui = url.pathname.match(/^\/api\/eureka\/instance\/([A-Za-z0-9-]+)$/);
      if (eui) return sendJson(res, 200, await euInstance(eui[1]));
      const ocl = url.pathname.match(/^\/api\/occult\/list\/(\d+)$/);
      if (ocl) return sendJson(res, 200, await occList(ocl[1]));
      const ocw = url.pathname.match(/^\/api\/occult\/instance\/([A-Za-z0-9_-]{4,32})\/(unlock|spawned|dead)$/);
      if (ocw && req.method === "POST") return sendJson(res, 200, await occWriteRoute(req, ocw[1], ocw[2]));
      const oci = url.pathname.match(/^\/api\/occult\/instance\/([A-Za-z0-9_-]{4,32})$/);
      if (oci) return sendJson(res, 200, await occInstance(oci[1]));
      const huw = url.pathname.match(/^\/api\/hunt\/([A-Za-z0-9]{4,20})\/(unlock|kill)$/);
      if (huw && req.method === "POST") return sendJson(res, 200, await huntWriteRoute(req, huw[1], huw[2]));
      const hur = url.pathname.match(/^\/api\/hunt\/([A-Za-z0-9]{4,20})$/);
      if (hur) return sendJson(res, 200, await huntRead(hur[1]));
      const lm = url.pathname.match(/^\/api\/logs\/character\/(\d+)$/);
      if (lm) return sendJson(res, 200, await logsCharacter(lm[1], url.searchParams.get("zone"), url.searchParams.get("difficulty")));
      if (url.pathname.startsWith("/api/social/")) return await social(req, res, url);
      const nvm = url.pathname.match(/^\/api\/niveau\/(\d{1,12})$/);
      if (nvm) return sendJson(res, 200, langue.trNiveau(await niveau(nvm[1], url.searchParams.has("fresh"))));
      if (url.pathname.startsWith("/api/3d/")) return await route3d(req, res, url);
      if (url.pathname === "/api/quetes/act") return await actQuests(req, res, url);
      if (url.pathname.startsWith("/api/")) return sendJson(res, 404, { error: "Inconnu" });

      // Fichiers statiques
      let file = path.normalize(path.join(PUBLIC, decodeURIComponent(url.pathname)));
      if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
      if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, "index.html");
      if (!fs.existsSync(file)) file = path.join(PUBLIC, "index.html");
      res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
    } catch (e) {
      sendJson(res, e.status || 500, { error: e.message, code: e.code });
    }
  }))
  .listen(PORT, process.env.HOST || undefined, () => console.log(`XIVStatisfy prêt : http://localhost:${PORT}`));
