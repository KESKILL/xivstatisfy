/* ---------- « Comment l'obtenir » : un mode d'emploi pas à pas pour chaque objet des collections.
   Les faits viennent de /data/howto.json (quêtes, missions, vendeurs, recettes…), les phrases sont composées ici. ---------- */
let howData = null, howWait = null;
const loadHow = () => howWait ||= getJson("/en/data/howto.json").then((d) => { howData = d; }, (e) => { howWait = null; throw e; });
const hwNum = (n) => String(n);
const hwPos = (x, y) => x ? ` (X: ${hwNum(x)} Y: ${hwNum(y)})` : "";
const hwLow = (s) => String(s || "").toLowerCase().replace(/\u00ad/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const hwQ = (s) => `“${s}”`;
const hwDe = (s) => "of " + s;
const hwAmount = (n) => Number(n).toLocaleString("en-GB");
const hwPlural = (name, n) => n < 2 || /s$|\b(gil|MG[PCF])$/i.test(name) || / (of|to) /.test(name) ? name.replace(/^(Allagan )?(tomestone) of/i, n < 2 ? "$1$2 of" : "$1$2s of") : name + "s", hwPluralFr = (name, n) => n < 2 || /[sxz]$/.test(name.split(" ")[0]) ? name : name.replace(/^(\S+?)(al|eau|\S)(?= |$)/, (m, a, b) => b === "eau" ? a + "eaux" : b === "al" ? a + "aux" : m + "s").replace(/^(assignats) (mauve|blanc|orange|pourpre|jaune)(?= )/, (m, a, b) => b === "orange" ? m : `${m}s`);
const hwCost = (c) => c.map(([n, q]) => [/^[A-ZÉ]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1), q]).map(([n, q]) => `${hwAmount(q)} ${n === "gils" ? "gils" : hwPlural(n, q)}`).join(" + ");

// Une quête : où la prendre, et la série à faire avant
function hwQuest(id, verb = "Take the quest") {
  const Q = howData.quest, q = Q[id];
  if (!q) return [];
  const lv = (x) => x.l > 1 ? `level ${x.l}` : "no minimum level", at = (x) => x.w ? `: talk to ${x.w}${x.p ? `, ${x.p}${hwPos(x.x, x.y)}` : ""}` : x.p ? `: ${x.p}${hwPos(x.x, x.y)}` : "";
  const who = `${lv(q)}${q.j ? `, ${q.j}` : ""}`;
  if (q.m) return [`It is a main scenario quest, ${hwQ(q.n)} (${who})${at(q)}. You will do it anyway as you go through the main story.`];
  const chain = [], seen = new Set([+id]); let msq = null, cur = q;
  while (cur?.r && chain.length < 80) { const n = cur.r.find((r) => !seen.has(r) && Q[r]); if (!n) break; seen.add(n); if (Q[n].m) { msq = Q[n]; break; } chain.unshift(Q[n]); cur = Q[n]; }
  const out = [];
  if (msq) out.push(`Go through the main scenario until you have finished ${hwQ(msq.n)} (level ${msq.l}).`);
  if (chain.length) {
    out.push(`Start the series with ${hwQ(chain[0].n)} (level ${chain[0].l})${at(chain[0])}.`);
    const mid = chain.slice(1);
    if (mid.length) out.push(mid.length <= 6 ? `Follow up with ${mid.map((x) => hwQ(x.n)).join(", then ")}.` : `Follow the next ${mid.length} quests, up to ${hwQ(mid[mid.length - 1].n)}. The journal leads you from one to the next.`);
  }
  out.push(`${verb} ${hwQ(q.n)} (${who})${at(q)}.`);
  return out;
}
// Une mission : la débloquer, y entrer, la finir vite
const HW_KIND = { 2: "the dungeon", 4: "the trial", 5: "the raid", 9: "the treasure dungeon", 21: "the deep dungeon", 28: "the ultimate raid", 29: "the raid", 30: "the dungeon", 37: "the chaotic raid" };
function hwOpen(id) {
  const m = howData.inst[id], out = [];
  if (!m) return out;
  if (m.q && !m.b) { const q = howData.quest[m.q]; out.push(...(q?.m ? [`Unlock it by following the main scenario: it opens with ${hwQ(q.n)} (level ${q.l}).`] : hwQuest(m.q, "Unlock the duty with the quest"))); }
  else if (m.b || /\((Extreme|Ultimate|Unreal)\)|Minstrel's Ballad/.test(m.n) || m.t === 28) {
    const q = howData.quest[m.q];
    out.push(q ? `First finish ${q.m ? "the main scenario up to" : "the quest"} ${hwQ(q.n)} (level ${q.l}${q.m || !q.w ? "" : `, ${q.w}, ${q.p}${hwPos(q.x, q.y)}`}).` : m.t === 28 ? "First beat the last Savage fight required, from the same expansion." : "First finish the normal version of the fight and its expansion's main scenario.");
    out.push(`Then talk to the Wandering Minstrel${m.b && m.b !== "?" ? ` (${m.b})` : " of the expansion"}: he is the one who opens this fight.`);
  } else if (/^Another |Criterion/i.test(m.n)) out.push("First finish all the bosses of the variant version, then talk to Osmon, in Old Sharlayan.");
  return out;
}
function hwEnter(id) {
  const m = howData.inst[id];
  if (!m) return "";
  const old = m.u && m.l < 100;
  const req = [`level ${m.l}`, m.i ? `item level ${m.i}` : "", m.s ? `${m.s} players` : ""].filter(Boolean).join(", ");
  return `Queue for ${hwQ(m.n)} in the Duty Finder (${req}).` + (m.t === 28 ? " You need a full party already formed." :
    old ? ` To go fast, form a party with the ${hwQ("Unrestricted Party")} option: your level is no longer synced${m.l <= 60 && m.t !== 28 ? ", and a well-geared level 100 character often finishes it alone" : m.l <= 80 && m.t !== 28 ? ", and a few well-geared level 100 characters are enough" : ""}.`
      : /Extreme|Minstrel's Ballad|Savage|Chaotic/.test(m.n) ? " Use the Party Finder: ask for a farm party once you know the fight." : "");
}
const hwLoot = (w, m) => !w ? "" : w.b ? `It can drop from ${w.b.join(" or ")}${w.c ? ", or from a chest along the way" : ""}.` : `It is in ${w.c.length > 1 ? `one of the ${w.c.length} chests along the way:` : "the chest along the way"}${w.c.slice(0, 4).map(([x, y]) => hwPos(x, y)).join(" ;")}. Open them all: a missed chest can't be recovered.`;
const hwRoll = (m) => m?.s === 24 ? "With 24 players, each piece of loot is rolled for in your alliance." : "Loot is rolled for between everyone who wants it. Alone or with friends, it is yours.";

// Monnaies : comment les gagner, et le bouton utile
const HW_CUR = [
  [/^gil$/i, "Gil is earned with roulettes, market sales, retainers and treasure maps.", "guide:gils"],
  [/\bMGF\b/i, "These points are earned in Gold Saucer activities.", "guide:goldsaucer"],
  [/\bMGC\b/i, "This currency is earned in Gold Saucer activities.", "guide:goldsaucer"],
  [/\bMGP\b/i, "MGP is earned at the Gold Saucer: Mini Cactpot every day, Jumbo Cactpot every week, GATEs every 20 minutes and weekly challenges.", "guide:goldsaucer"],
  [/gemstone vouchers?/i, "These vouchers are bought with bicolor gemstones, earned in FATEs from Shadowbringers on. They are also sold on the market: compare.", "tool:devises"],
  [/bicolor gemstones?/i, "Bicolor gemstones are earned by finishing FATEs with gold in the zones of Shadowbringers, Endwalker and Dawntrail. You can carry 1,500 at most.", "tool:devises"],
  [/trophy crystal/i, "Trophy crystals are rewards from the current PvP series: every PvP mode raises your series level, even when you lose. Then claim them in your PvP profile.", "guide:jcj"],
  [/wolf marks?/i, "Wolf Marks are earned in every PvP mode, even when you lose.", "guide:jcj"],
  [/skybuilders' scrips?/i, "Skybuilders' scrips are earned in the Firmament (Ishgard) by turning in items crafted or gathered in the Diadem, from level 20.", "guide:artisan"],
  [/cowries?/i, "Seafarer's cowries are earned on your Island Sanctuary: workshops, crops and animals.", "tool:isle"],
  [/(gatherers|crafters)' scrips?/i, "Scrips are earned by turning in collectables to the Collectable Appraiser, in every main city.", "guide:commandes"],
  [/(mount|horn) tokens?/i, "Folklore and master book tokens are bought with orange scrips, earned by turning in level 100 collectables.", "guide:commandes"],
  [/achievement certificates?/i, "You receive an achievement certificate for every 50 achievement points.", "guide:hautsfaits"],
  [/allied seals?/i, "Allied Seals are earned with the A Realm Reborn hunt: daily bills at your Grand Company, and elite marks.", "tool:hunt"],
  [/centurio seals?/i, "Centurio Seals are earned with the Heavensward and Stormblood hunt: daily bills and elite marks.", "tool:hunt"],
  [/sacks? of nuts/i, "Sacks of Nuts are earned with the hunt from Shadowbringers on: daily bills and elite marks. Joining a hunt train is the fastest way.", "tool:hunt"],
  [/clan mark logs?/i, "These logs come from the weekly elite mark bills, one per finished bill.", "tool:hunt"],
  [/tomestones? of mathematics/i, "These tomestones are earned in level 100 duties and roulettes.", "guide:routine"],
  [/(irregular|orthos) tomestones?/i, /orthos/i, ""],
  [/allagan tomestones?/i, "Tomestones of poetics are earned in every duty of level 50 and above, especially the daily roulettes. You can carry 2,000 at most.", "guide:routine"],
  [/(company|storm|serpent|flame) seals?/i, "Seals are earned in FATEs, by giving gear to your Grand Company (expert delivery) and with levequests. Some purchases need a certain rank.", "guide:gils"],
  [/tattered .*movement score/i, "These scores drop in the three Vana'diel alliance raids, one per week and per raid.", "guide:donjons"],
  [/cosmocredits?/i, "Cosmocredits are earned with Cosmic Exploration missions, as a crafter or gatherer.", "guide:cosmique"],
  [/token booklets?/i, "These credits are earned with this planet's missions in Cosmic Exploration.", "guide:cosmique"],
  [/faux lea(f|ves)/i, "Faux Leaves are earned with Faux Hollows, once a week: beat the current unreal trial, then play the board.", "tool:khloe"],
  [/certificates? of commendation/i, "These certificates come from the Wondrous Tails journal, every week, from Khloe Aliapoh, in Idyllshire (X: 5.8 Y: 6.1): the more lines of seals you make, the better the certificate offered.", "tool:khloe"],
  [/helm fragments?/i, "These fragments come from Bozja's large-scale battles.", ""],
  [/sanguinite|arcane amulets?/i, "This currency drops in the Forked Tower of the Occult Crescent.", "tool:lunule"],
  [/enlightenment (silver|gold) (piece|obol)s?/i, "These pieces drop from enemies, in FATEs and in critical encounters in the Occult Crescent.", "tool:lunule"],
  [/bozjan (cluster|coin|silver|gold|platinum|mythril)/i, "This currency is earned in the skirmishes and critical engagements of Bozja and Zadnor, and in their raids.", "tool:bozja"],
  [/empyrean potsherds?/i, "These potsherds come from Heaven-on-High: you earn one each time you finish floor 30.", "guide:ddpilier"],
  [/gelmorran potsherds?/i, "These potsherds come from the Palace of the Dead: in bronze chests, and at the end of floors 50 and 100.", "guide:ddpalais"],
  [/orthos/i, "This item comes from Eureka Orthos: fragments drop at the end of floor 30, tomestones at the end of floor 100.", "guide:ddorthos"],
  [/luminous oil|first light relics?|illumed (aetherpool|invocations)/i, "This item comes from Pilgrim's Traverse: stones 30, 50, 70 and 100, weekly challenges and Sacks of First Light.", "guide:ddpelerins"],
  ...[["corvosi", "vcamelot"], ["aloalo", "valoalo"], ["rokkon|shishu", "vrokkon"], ["sil'dihn", "vsildih"]].map(([r, g]) => [new RegExp(r, "i"), "Relics are earned in the normal version of the dungeon, alone or with up to four players. Coins and writings come from its hard versions.", `guide:${g}`]),
  [/voyage spoils?/i, "Spoils come from your free company's airship and submersible voyages.", "tool:subs"],
  [/remnants? of resilience/i, "Remnants of Resilience are earned with the beastmaster, by defeating beasts and in the Crucible of the Unbroken.", "guide:dresseur"],
    [/f[eê]te tokens?/i, "These vouchers are earned during the Firmament's fêtes, in Ishgard.", ""],
  [/amber-encased vilekin/i, "Amber-encased Vilekin is an old Heavensward item: check the market first.", ""],
  [/clouddark demimateria/i, "This demimateria drops in the Cloud of Darkness (Chaotic), with 24 players.", "raid:car"],
  [/elixir/i, "The elixir can be found on the market, or from an alchemist.", "tool:market"],
  [/whalaqee totems?/i, "", "guide:magebleu"],
  [/burning horns?|resplendent feathers?|exciting tonic|twilight gemstones?/i, "This item drops in the last chests of treasure dungeons.", "tool:tresor"],
  [/moonfire|archon egg|pumpkin|valentione|seneschal|collaboration|saint's disciple|starlight|irregular|sassho-seki|biscuit|^(yellow|blue|red|green) stones?/i, "This currency only existed during the event: it can't be earned at the moment.", "coll:events"],
];
function hwEarn(name) {
  const duties = howData.cur[name] || howData.cur[Object.keys(howData.cur).find((k) => hwLow(name).includes(hwLow(k)) || hwLow(hwPlural(k, 9)) === hwLow(name))];
  const tm = duties?.map((i) => HW_MAPS[i]).filter(Boolean).pop();
  if (tm) return [hwMapGet(hwMapName(tm[0]), tm[1]).concat(`${name[0].toUpperCase() + name.slice(1)}: it drops deep in the dungeon that sometimes opens behind the chest.`), "tool:tresor"];
  if (duties) {
    const d = duties.map((i) => howData.inst[i]).filter(Boolean);
    if (d.length) return [[`${name[0].toUpperCase() + name.slice(1)}: it drops in ${d.map((m) => hwQ(m.n)).join(", ")}, with every win.`, ...(d.length === 1 ? hwOpen(duties[0]) : []), hwEnter(duties[0])], ""];
  }
  const h = HW_CUR.find(([r]) => r.test(name));
  return h && typeof h[1] === "string" ? [h[1] ? [h[1]] : [], h[2]] : null;
}
const HW_LINK = { "guide:gils": "Guide: earning gil", "guide:goldsaucer": "Guide: the Gold Saucer", "guide:jcj": "Guide: PvP", "guide:artisan": "Guide: crafting", "guide:commandes": "Guide: collectables", "guide:hautsfaits": "Guide: achievements",
  "guide:routine": "Guide: the weekly routine", "guide:donjons": "Guide: dungeons and roles", "guide:cosmique": "Guide: Cosmic Exploration", "guide:sansfond": "Guide: deep dungeons", "guide:ddpalais": "Guide: the Palace of the Dead", "guide:ddpilier": "Guide: Heaven-on-High", "guide:ddorthos": "Guide: Eureka Orthos", "guide:ddpelerins": "Guide: Pilgrim's Traverse", "guide:vsildih": "Guide: the Sil'dihn Subterrane", "guide:vrokkon": "Guide: Mount Rokkon", "guide:valoalo": "Guide: Aloalo Island", "guide:vcamelot": "Guide: the Merchant's Tale", "guide:variant": "Guide: variant dungeons", "guide:dresseur": "Guide: the beastmaster",
  "guide:magebleu": "Guide: the blue mage", "guide:sortsbleus": "Guide: completing the spellbook", "guide:tribus": "Guide: allied societies", "guide:triade": "Guide: Triple Triad", "guide:peche": "Guide: fishing", "guide:recolte": "Guide: gathering", "guide:extreme": "Guide: moving on to extreme", "guide:logement": "Guide: housing",
  "guide:course": "Guide: the chocobo", "guide:compagnie": "Guide: free companies", "guide:evenements": "Guide: events", "guide:niveaux": "Guide: levelling your jobs", "guide:chasse": "Guide: the hunt", "guide:materia": "Guide: materia", "guide:bestiaire": "Guide: the bestiary", "guide:eureka": "Guide: Eureka", "guide:bozja": "Guide: Bozja", "guide:lunule": "Guide: Occult Crescent", "guide:vol": "Guide: flying", "guide:cartes": "Guide: treasure maps", "guide:ile": "Guide: Island Sanctuary", "guide:servants": "Guide: retainers", "guide:debut": "Guide: getting started", "guide:mascottes": "Guide: minions", "guide:montures": "Guide: mounts", "guide:orchestrions": "Guide: orchestrion rolls", "guide:farmer": "Guide: farming a rare item",
  "tool:devises": "Currencies tool", "tool:isle": "Island Sanctuary", "tool:hunt": "Hunt tool", "tool:khloe": "Khloe's journal and Faux Hollows", "tool:lunule": "Occult Crescent tracker", "tool:bozja": "Bozja tracker", "tool:eureka": "Eureka tracker", "tool:subs": "Submersibles tool", "tool:tresor": "Treasure maps tool", "tool:market": "Market price", "tool:sim": "Crafting simulator", "tool:artisanat": "Crafting tool", "tool:clock": "Gathering tool", "tool:ocean": "Fishing tool", "tool:retainer": "Retainers tool", "tool:level": "Leveling tool", "tool:chocobo": "Chocobo tool",
  "coll:events": "See the events", "raid:car": "Raid guide", "raid:ft": "Forked Tower guide", "raid:ba": "Arsenal guide", "tab:logs": "See the strategies", "coll:cards": "See my cards" };

// Un vendeur écrit « PNJ - Lieu - prix (Rang N) » dans la source
function hwVendorOf(item, name) {
  const v = (item?.v || []).map((k) => howData.shop[k]);
  return name ? v.find((x) => x[2] && hwLow(name).includes(hwLow(x[0]))) : v.find((x) => x[2]) || v[0];
}
function hwPay(cost) { // "350 gemmes bicolores" -> étapes pour gagner la monnaie
  const s = [], g = new Set();
  for (const part of cost.split(/\s*(?:, | and | \+ )\s*(?=\d)/)) {
    const name = part.replace(/^[\d,\s]+/, "").trim(); if (!name) continue;
    const e = hwEarn(name); if (!e && /^1 [A-ZÉ]/.test(part.trim())) s.push(`First get this piece: ${name}. It has its own page, search for it by name.`); if (e) { s.push(...e[0]); if (e[1]) g.add(e[1]); }
  }
  return { s: [...new Set(s)], g: [...g] };
}
const HW_COST = /^\d[\d,\s]*\s*\S/;
const HW_CRAFT = /^(?:Weapon|Armor|Gear|Attire|Head|Body|Legs|Hands|Feet)[^-]* \+ \d|^[^-]+ \+ \d+ \S/; // « Arme de classe + 200 cristaux »
const hwGive = (c) => !c ? "" : /^[\d,\s]+gil$/i.test(c) ? `, and buy it for ${c}` : `, and exchange ${c}`;
function hwBuy(text, item, type) {
  const rank = (text.match(/\((?:Sanctuary )?Rank (\d+)\)/i) || [])[1], paren = (text.match(/\(((?:FATE|Requires|Unlock|Only avail|Obtained|Camp|The Excit|The Shift|Ceno)[^]*)\)\s*$/i) || [])[1];
  const inP = text.match(/^(.*) \((\d[\d,\s]* [^)]+)\)$/); if (inP) text = `${inP[1]} - ${inP[2]}`; // « Coffre (3 000 assignats) »
  let t = text.replace(/\s*\((?:Rank|Sanctuary|FATE|Requires|Unlock|Only avail|Obtained|Camp|The Excit|The Shift|Ceno)[^]*\)\s*$/i, "").replace(/\s*\((?:Sanctuary )?Rank[^)]*\)/i, "").trim();
  const seg = t.split(/ - /).map((x) => x.trim()), ci = seg.findIndex((x) => HW_COST.test(x));
  const cost = ci >= 0 ? seg[ci] : "", who = ci > 0 ? seg[0] : ci < 0 && seg.length > 1 ? seg[0] : "", where = ci > 1 ? seg.slice(1, ci).join(" - ") : "";
  const v = hwVendorOf(item, who), pay = hwPay(cost || (v ? hwCost(v[4]) : "")), s = [...pay.s], g = pay.g;
  if (type === "Allied Society") {
    s.unshift(`Unlock this allied society with its first quest${/sylph|ixal|kobold|amalj|sahagin/i.test(text) ? ", after the A Realm Reborn main scenario" : ""}, then do its daily quests: they give the tribe's reputation and currency.`);
    if (rank) s.push(`Raise your reputation to rank ${rank}. Count on several days: you have 12 allied society quests per day, three per society.`);
    g.push("guide:tribus");
  } else if (rank && type === "FATE") s.push(`Reach rank ${rank} of this region's shared FATEs: it goes up with each FATE finished there. Your rank is shown in the Travel menu.`);
  else if (rank) s.push(`You need sanctuary rank ${rank} on your island.`);
  const place = where || (v ? v[1] : ""), pos = v ? hwPos(v[2], v[3]) : "", name = who || (v ? v[0] : "");
  if (paren && !/^(rank|sanctuary|The Excit|The Shift|Ceno)/i.test(paren)) s.push(/^FATE/.test(paren) ? `The currency comes from ${paren.replace("- ", "in ")}. This special FATE rarely appears: look for a group or an announcement on your data center.` : `Condition: ${paren[0].toLowerCase() + paren.slice(1)}.`);
  s.push(`${name ? `Go see ${name}${place && !name.includes(`(${place}`) && !(where === "" && /\(/.test(name)) ? `, ${place}` : ""}${pos}` : `Go to the exchange counter${place ? `, ${place}` : ""}`}${hwGive(cost || (v ? hwCost(v[4]) : ""))}.`);
  return { s, g, v };
}
const HW_EXPL = { eureka: ["eureka", "Eureka"], bozja: ["bozja", "Bozja"], lunule: ["lunule", "the Occult Crescent"] };
const HW_MAPS = { 179: ["dragon", 60], 268: ["gazelle", 70], 276: ["gazelle", 70], 586: ["gazelle", 70], 688: ["glaucus", 80], 745: ["glaucus", 80], 819: ["kumbhira", 90], 909: ["ophiotauros", 90], 993: ["br'aax", 100], 1060: ["gargantua", 100] };
const hwMapName = (c) => `Timeworn ${{ dragon: "Dragon", gazelle: "Gazelle", glaucus: "Zonure", kumbhira: "Kumbhira", ophiotauros: "Ophiotauro", "br'aax": "Br'aax", gargantua: "Gargantua" }[c] || c}skin Map`;
const hwMapGet = (name, l) => [`Get a ${hwQ(name)}: you can gather one every 18 hours, as a miner, botanist or fisher${l ? ` of level ${l}` : ""}, or buy it on the market.`, "Decipher it, go to the place shown, then use “Dig” to make the coffer appear.", `Beat the guardians and open the coffer.${l >= 60 ? " Come as eight: everyone brings their map and everyone benefits from the portals." : ""}`];

// Un moyen d'obtenir l'objet -> { t: titre, s: étapes, n: remarques, g: boutons }
function hwSource(src, i, coll, item) {
  const T = src.type, x = String(src.text || "").replace(/\s+/g, " ").trim(), rid = +src.related_id || 0, rt = src.related_type;
  const o = { t: `${T}: ${x}`, s: [], n: [], g: [] }, buy = (ty = T) => { const b = hwBuy(x, item, ty); o.s = b.s; o.g = b.g; return o; };
  const has = (r) => r.test(x), dungeonBoss = x.match(/^(.+?) - (.+)$/);
  if (rt === "Quest" && howData.quest[rid]) { o.t = `Quest: ${x}`; o.s = [...hwQuest(rid), "Finish it: the item is one of the rewards. If you get a choice, be sure to take this one."]; return o; }
  if (T === "Achievement") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const a = howData.ach[rid] || Object.values(howData.ach).find((y) => y[0] === x); o.t = `Achievement: ${x}`;
    if (a) { o.s = hwAchieve({ id: rid || +Object.keys(howData.ach).find((k) => howData.ach[k] === a), name: a[0], description: a[1] }).s; } else if (/^Kornago/.test(x)) o.s = ["It is a reward from the Crucible of the Unbroken, with the beastmaster: beat its last boards.", "Then collect it from the Kornago Merchant, at Bentbranch Meadows."]; else o.s = [`Unlock the achievement ${hwQ(x)}. Search for it in the Collections tab, Achievements page, to see what it asks for.`];
    if (!/^Kornago/.test(x)) o.s.push("Claim your reward from Jonathas, in Old Gridania (X: 10.6 Y: 6.3)."); o.g.push("guide:hautsfaits"); return o;
  }
  if (rt === "NPC" && howData.npc[rid]) {
    const p = howData.npc[rid]; o.t = `Duel against ${p.n}`;
    if (p.q && howData.quest[p.q]) o.s.push(...hwQuest(p.q, "To be able to challenge them, finish the quest"));
    else o.s.push("Not unlocked yet? Do the quest “Triple Triad Trial”, at the Gold Saucer (X: 4 Y: 7), from level 15.");
    o.s.push(`Go to ${p.n}, ${p.p}${hwPos(p.x, p.y)}, and challenge them.`);
    if (p.r?.length) o.s.push(`Table rules: ${p.r.join(", ")}. Prepare a suitable deck, and check today's regional rules.`);
    o.s.push("Win: the card drops at random, only on a win. Keep going until you have it.");
    if (p.d) o.n.push(`Difficulty: ${hwNum(p.d)} out of 5.`);
    o.g.push("guide:triade"); return o;
  }
  if (rid && HW_MAPS[rid] && howData.inst[rid]) {
    const [c, l] = HW_MAPS[rid]; o.t = `Treasure hunt: ${x}`;
    const map = hwMapName(c);
    o.s = [...hwMapGet(map, l), `A portal to ${hwQ(howData.inst[rid].n)} sometimes opens in its place, about one time in two${rid === 276 ? " for the common dungeon, more rarely for this one" : ""}. Enter all together.`, "Move from room to room. The further you go, the better your chances: the item is rolled for in the party."];
    o.g.push("tool:tresor", "guide:cartes"); return o;
  }
  if (rt === "Instance" && howData.inst[rid] && T !== "Crafting") {
    const m = howData.inst[rid], w = item?.l?.[rid] || howData.card[i.id]?.[coll === "cards" ? rid : -1];
    const boss = dungeonBoss && hwLow(x) !== hwLow(m.n) && hwLow(m.n).includes(hwLow(dungeonBoss[2])) ? dungeonBoss[1] : "";
    o.t = `${T}: ${m.n}`; o.s = [...hwOpen(rid), hwEnter(rid)];
    if (coll === "spells") { o.s.push(`${boss ? `Go to ${boss} and l` : "L"}et the creature cast this spell at least once, stay alive, then kill it: you learn it at the end of the fight.`); o.n.push("With your level synced, learning is guaranteed. With “Unrestricted Party”, it is faster but random: about 50% for a one-star spell, 5% for five stars (players' estimates)."); o.g.push("guide:sortsbleus"); return o; }
    if (/^(The Sil'dihn Subterrane|Mount Rokkon|Aloalo Island|The Merchant's Tale)$/.test(m.n) ) { o.s.push("Take the different paths: each branch hides a different boss or ending, and some items only drop on one of them."); o.g.push("guide:" + ddGuideOf(m.n)); }
    if (coll === "beasts") return o;
    o.s.push(boss ? `It can drop from ${boss}.` : hwLoot(w, m) || (m.t === 2 ? "Open every chest and finish the last boss: the item can be in any of them." : "Beat the boss and open the chest: the item may be in it."));
    o.s.push(hwRoll(m) + " Repeat until you get it: the exact chance isn't published.");
    const tot = (item?.v || []).map((k) => howData.shop[k]).find((v) => /totem|scale|horn|wing|gear|feather/i.test(v[4][0]?.[0] || ""));
    if (tot && /Extreme|Minstrel's Ballad|Rathalos|Arkveld|Windward|Hells' Kier/.test(m.n)) o.n.push(`No luck? Exchange ${hwCost(tot[4])} for it${tot[0] ? ` from ${tot[0]}, ${tot[1]}${hwPos(tot[2], tot[3])}` : ""}. Each win gives some.`);
    if (/Extreme|Minstrel's Ballad|Savage|Ultimate|Chaotic/.test(m.n)) o.g.push("tab:logs", "guide:extreme");
    return o;
  }
  if (T === "Dungeon" || T === "Raid" || T === "Trial" || T === "Chaotic Raid" || T === "V&C Dungeon") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const d = Object.entries(howData.inst).find(([, m]) => hwLow(m.n) === hwLow(dungeonBoss ? dungeonBoss[2] : x) || hwLow(m.n) === hwLow(x));
    if (d) return hwSource({ ...src, related_type: "Instance", related_id: d[0] }, i, coll, item);
    if (T === "V&C Dungeon") { o.s = ["Unlock these dungeons with the quest “An Odd Job” from Osmon, in Old Sharlayan (X: 11.9 Y: 13.3).", "Enter alone or with up to four players: the difficulty adapts, and companions can help you.", "Do several paths: the item can drop from the final boss or hide behind a specific ending."]; o.g.push("guide:" + ddGuideOf(x)); return o; }
    o.s = [`Unlock the duty ${hwQ(dungeonBoss ? dungeonBoss[2] : x)}, then queue in the Duty Finder.`, dungeonBoss ? `Beat ${dungeonBoss[1]}: that is who gives it.` : "Beat the boss and open the chests.", "Repeat until you get it: the chance isn't published."]; return o;
  }
  if (T === "Deep Dungeon") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const gr = (x.match(/(Bronze|Iron|Silver|Gold|Platinum)(?:\/Platinum)? Sack/) || [])[1], k = (/Palace/.test(x) ? { Bronze: 0, Iron: 1, Silver: 2, Gold: 3 } : /Orthos/.test(x) ? { Bronze: 0, Silver: 1, Gold: 2 } : { Silver: 0, Gold: 1, Platinum: 2 })[gr];
    const after = "You must have finished floor 50 of the Palace of the Dead";
    const D = /Heaven/.test(x) ? ["Heaven-on-High", ["1 to 30", "31 to 70", "71 to 100"], `${after} and the Stormblood main scenario. The quest is called “Heaven-on-High”.`, "to the expert at the Crick, in the Ruby Sea"]
      : /Orthos/.test(x) ? ["Eureka Orthos", ["1 to 30", "31 to 70", "71 to 100"], `${after} and the Endwalker main scenario. The quest is called “Delve into Myth”.`, "to Valeroine, in Mor Dhona (X: 35 Y: 19.1)"]
        : /Pilgrim/i.test(x) ? ["Pilgrim's Traverse", ["1 to 30", "31 to 70", "71 to 100"], `${after} and the Endwalker main scenario. The quest is called “Pilgrimage of Light”.`, "to Tyr Marn, in Il Mheg (X: 29.9 Y: 5.9)"]
          : ["Palace of the Dead", ["1 to 50", "51 to 100", "101 to 150", "151 to 200"], "Unlock it with the quest “The House That Death Built”, from level 17. The entrance is at Quarrymill, in the South Shroud (X: 25.2 Y: 20.6).", "to the expert at Quarrymill (X: 25.1 Y: 20.6)"];
    o.t = `Deep dungeon: ${D[0]}${gr ? `, grade ${gr} treasure` : ""}`; o.s = [D[2]];
    o.s.push(k != null && D[1][k] ? `Go to floors ${D[1][k]}: that is where sacks of this grade are found.` : `Sacks get better with depth: floors ${D[1].join(", then ")}.`,
      "Use the pomander that shows hidden treasure: an icon on the map marks the floor's treasure. Go there, and the chest appears. The effect stays active until you find one.",
      "Finish the set of ten floors: if you leave or the party falls, the set's treasures are lost.",
      `On the way out, take the sack ${D[3]} to have it appraised. The item inside is random.`);
    o.g.push("guide:" + ddGuideOf(D[0])); return o;
  }
  if (T === "Treasure Hunt") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    o.s = [...hwMapGet(x, 0), "The item can come out of the chest itself: it is rolled for if you are in a party."]; o.g.push("tool:tresor", "guide:cartes"); return o;
  }
  if (T === "Bozja" || T === "Eureka" || T === "Occult Crescent") {
    const [k, nom] = T === "Bozja" ? HW_EXPL.bozja : T === "Eureka" ? HW_EXPL.eureka : HW_EXPL.lunule;
    const acc = k === "bozja" ? "Open Bozja: a level 80 job and the quest “Where Eagles Nest”, from Marsak, in Gangos (X: 6.4 Y: 5.7)." : k === "eureka" ? "Open Eureka: level 70, Stormblood main scenario finished, then the quest “And We Shall Call It Eureka” from Galiena, at Rhalgr's Reach (X: 9.8 Y: 12.5)." : "Open the Occult Crescent: a level 100 combat job and the quest “One Last Hurrah”, after the “Dawntrail” main scenario.";
    if (HW_COST.test(x.split(" - ").pop()) || /\(\d[^)]*\)$/.test(x)) { buy(); o.s.unshift(acc); o.g.push("tool:" + k); return o; }
    if (HW_CRAFT.test(x.split(" - ").pop())) { const sg = x.split(" - "); o.s = [acc, `Gather: ${sg.pop()}. The materials drop in the zone's encounters.`, `Take it all to ${sg.join(", ")}.`]; o.g.push("tool:" + k, "guide:" + k); return o; }
    o.s = [acc];
    if (/bunny|\bpot\b/i.test(x)) { if (k === "eureka" || !/\bpot\b/i.test(x)) o.s.push(...(k === "eureka" ? ["Finish the zone's happy bunny FATE with a good rating: a bunny starts following you.", "Use the lucky carrot: it tells you the direction and distance of the treasure.", "Once very close, use it again: a bronze, silver or gold coffer appears. Avoid fights, the bunny can die."] : ["Open the zone's chests: they sometimes give a carrot.", "Use it on a nibbled carrot found on the ground: a happy bunny appears.", "Follow it: it leads you to a gold coffer, with random contents."]));
      else o.s.push("Finish one of the two Persistent Pot FATEs: they appear every 30 minutes, taking turns.", "A pot then guides you to a hidden coffer in the zone: follow its directions.", "Open the coffer: the contents are random."); }
    else if (/(?<!warped )lockbox/i.test(x)) o.s.push(`Kill enemies and finish encounters ${k === "eureka" ? "in the zone" : "there"}: they leave lockboxes.`, k === "eureka" ? "Have them opened by the expedition's attendant, at the zone's camp." : "Have them opened by the locksmith: in Gangos (X: 5.5 Y: 5.2) or at the zone's camp.", "The contents are random. These lockboxes can't be sold on the market.");
    else if (/coffer|chest/i.test(x) && k === "lunule") o.s.push(`Explore the zone ${/North/.test(x) ? "north" : "south"} and open every chest you come across: bronze and silver ones appear at fixed places.`, "Go from one spot to the next on your mount: they come back after a while.", "The contents are random. The Phantom Thief helps spot them.");
    else if (/warped/i.test(x)) o.s.push("Beat the notorious monsters and open the chests that appear in the zone.", "Have them opened by the expedition's attendant, at the zone's camp. The contents are random.");
    else if (/FATE/.test(x)) o.s.push(`Wait for ${hwQ((x.match(/"([^"]+)"/) || [0, x])[1])}: it appears when enough enemies of the right kind have been killed${/Anemos|Pagos|Pyros|Hydatos/.test(x) ? `, in ${x.split(" - ").pop()}` : ""}.`, "Join the zone's group, take part until the end and aim for gold: the item can drop from the boss.");
    else if (/Arsenal/.test(x)) { o.s.push("Reach elemental level 60 and prepare your logos actions.", "Enter the Arsenal through the Hydatos portals, with an organized group.", "Finish the raid and open the chests: everything is rolled for."); o.g.push("raid:ba"); }
    else if (/Forked Tower|Tour fourchue/i.test(x)) { o.s.push(`Raise your knowledge level (${/sang|blood/i.test(x) ? "20 for the Forked Tower: Blood" : "40 for the Forked Tower: Magic"}) and your phantom jobs.`, "Enter the Forked Tower from the zone. For the hard versions, come with an organized group.", "Beat the bosses and open the chests: everything is rolled for."); o.g.push("raid:ft"); }
    else if (/Castrum|Delubrum|Dalriada/.test(x)) { const r = (x.match(/Castrum Lacus Litore|Delubrum Reginae(?: \(Savage\))?|Dalriada/i) || [x])[0]; o.s.push(`Raise your resistance rank (${/Castrum/.test(r) ? "10" : /Delubrum/.test(r) ? "15" : "25"}) by doing the engagements.`, `Join ${hwQ(r)}${/Castrum|Dalriada/.test(r) ? ", a large-scale battle that opens on its own in the zone once enough engagements have been done" : ", from Gangos"}.`, "Finish it and open the chests: everything is rolled for."); }
    else o.s.push(`Look for it here: ${x}.`, "Loot is random: come back at every opportunity.");
    o.n.push(`Before leaving, check the app's tracker: it says what will appear soon in ${nom}.`); o.g.push("tool:" + k, "guide:" + k); return o;
  }
  if (T === "Event") {
    const y = (x.match(/\((\d{4})\)/) || [])[1], now = String(new Date().getFullYear()), coll2 = /Collaboration|Promotion/.test(x); o.t = `Event: ${x}`;
    o.s = y === now ? [`Check on the Lodestone whether ${hwQ(x)} is running. If so, talk to the event NPC, in a main city, from level 15.`, "Do its quest: it is short, and gives the reward or the currency to exchange for it.", "Is the event over? The item usually reaches the online store the following year."]
      : coll2 ? ["This collaboration comes back from time to time: watch the Lodestone announcements.", "When it is on, talk to the event NPC and do what they ask, often FATEs.", "Get everything at once: nobody knows when it will be back."]
        : ["This event is over: the item can no longer be earned in game.", item?.p || /mounts|minions|emotes|hairstyles|bardings|fashions/.test(coll) ? "Check the official online store: most old event items are sold there, a year later." : "If it is sold on the market, that is your only chance. Otherwise, wait for a possible return.", "Don't miss the next edition: each year has its own items."];
    o.g.push("coll:events", "guide:evenements"); return o;
  }
  if (T === "Premium") {
    if (/^(Boutique en ligne|Online Store)/i.test(x)) { o.t = `Online store${/ - /.test(x) ? ": " + x.split(/ - (.+)/)[1] : ""}`; o.s = ["Open the official FINAL FANTASY XIV online store and log in with your Square Enix account.", `Search for ${hwQ(/ - /.test(x) ? x.split(/ - (.+)/)[1] : i.name)}. It is a real-money purchase, with no other way to get it in game.`, "Check whether it is for a single character or the whole account: it is written on the page.", "After the purchase, the item arrives through the Delivery Moogle, in a main city."]; o.n.push("There are sales during the year: no rush."); }
    else if (/Code/i.test(x)) o.s = ["It is a bonus sold with a physical product: " + x.replace(/^Item code included with /i, "") + ".", "Buy the product new, with its code unused. Beware of codes sold on their own.", "Enter the code on the Mog Station, then collect the item from the Delivery Moogle."];
    else if (/collector|pre-order/i.test(x)) o.s = [/^bonus/i.test(x) ? `It is a ${x[0].toLowerCase()}${x.slice(1)}.` : `It is a bonus from ${x}.`, "The digital collector's edition is sometimes still sold: the upgrade from the Mog Station also gives the bonuses.", "A pre-order bonus, however, can no longer be obtained once the expansion is out."];
    else if (/recruit a friend/i.test(x)) { o.s = ["Invite a friend who has never had a full account, with the Mog Station's recruitment code.", "They must enter the code at the right time, then pay for several months of subscription.", "The rewards come in stages, as items or feathers to exchange."]; }
    else o.s = [`It comes from a special offer: ${x}.`, "These offers are limited in time. Check the Lodestone to see whether this one still exists, or is coming back."];
    return o;
  }
  if (T === "PvP") {
    const se = x.match(/PvP Series (\d+) - Level (\d+)/);
    if (se) { o.s = [`It is a reward from series ${se[1]}, at level ${se[2]}.`, "Each series lasts as long as a major patch. You gain levels by playing any PvP mode, even when you lose.", "Claim the reward in your PvP profile: you have until the end of the next series.", "Is the series over? Check whether the item is sold for trophy crystals at the Wolves' Den Pier (X: 4.4 Y: 6.1)."]; o.g.push("guide:jcj"); return o; }
    if (/Feast|\bS\d+|Season/i.test(x)) { o.s = ["It was a ranking reward from a past season: it can no longer be earned.", "The current Crystalline Conflict seasons have their own rewards."]; o.g.push("guide:jcj"); return o; }
    buy(); o.s[o.s.length - 1] = o.s[o.s.length - 1].replace("Go to the exchange counter", "Go to the Wolves' Den Pier, to the quartermasters (X: 4.4 Y: 6.1)"); o.g.push("guide:jcj"); return o;
  }
  if (T === "Gold Saucer") {
    if (/Triad Card/.test(x)) { o.t = `Triple Triad pack: ${x.replace(/ Triad Card$/, "")}`; o.s = ["Earn MGP at the Gold Saucer: Mini Cactpot, GATEs, weekly challenges, or duels.", `Buy a ${hwQ(x)} at the Triple Triad counter, at the Gold Saucer.`, "Open it: you get a random card. Repeat until you get the right one, and sell doubles for MGP."]; o.g.push("guide:triade", "guide:goldsaucer"); return o; }
    if (HW_COST.test(x)) { buy(); if (!item?.v) o.s[o.s.length - 1] = `Go to the Gold Saucer prize counter, and exchange ${x.replace(/\(.*/, "").trim()}.`; if (/only available during/i.test(x)) o.n.push("Only during the Gold Saucer's own event."); return o; }
    o.s = [`At the Gold Saucer: ${x}.`, "Play this activity and open what it gives: the contents are random."]; o.g.push("guide:goldsaucer"); return o;
  }
  if (T === "Cosmic Exploration") {
    o.s = ["Open Cosmic Exploration: a level 10 crafter or gatherer and the quest “A Cosmic Homecoming” from Namingway, in Old Sharlayan (X: 12.6 Y: 13.6)."];
    const pl = (x.match(/Sinus Ardo\S+|Phaenna|Oizys|Auxesia/) || [])[0]?.replace("Ardonum", "Ardorum");
    if (/Cosmic Fortune/.test(x)) o.s.push(`Do missions on ${pl || "the planet"}: they give that planet's own credits.`, `Exchange them for a spin of the wheel with Orbitingway, on site${pl === "Sinus Ardorum" ? " (X: 21.8 Y: 21.1)" : ""}.`, "You are offered two wheels with different prizes: choose the one showing the item.");
    else if (/Ancient Record/.test(x)) o.s.push(`Do class A missions on ${/Auxesia/.test(x) ? "Auxesia" : "Oizys"} and chain gold results: they give drone fragments.`, `With 200 fragments, ask Kaede for a drone module${/Auxesia/.test(x) ? " (X: 27.5 Y: 29.4)" : " (X: 17.3 Y: 24.1)"}.`, `Use the module: it shows on the map where to dig up the relics. You need a ${x[0].toLowerCase() + x.slice(1).split(" - ")[0]}.`, "The contents are random: repeat until you get it.");
    else if (/Pilot/.test(x)) o.s.push(`Buy a pilot application for 1,000 of the planet's credits, on ${pl || "place"}.`, "A mech op takes place every 20 minutes, like GATEs: sign up as soon as it is announced. Pilots are chosen among those who signed up.", "Pilot the mech to the end: you get a ticket for a special wheel, or the reward.");
    else if (HW_COST.test(x)) { const b = hwBuy(x, item, T); o.s.push(...b.s); }
    else o.s.push(`It is earned like this: ${x}.`, "Keep doing the planet's missions, aiming for gold.");
    o.g.push("guide:cosmique"); return o;
  }
  if (T === "Skybuilders") {
    if (/Kupo/.test(x)) o.s = ["Open the Firmament with the quest “Towards the Firmament”, in Ishgard, and a crafter or gatherer of level 20 or higher.", "Deliver crafted items to Potkin (X: 12.3 Y: 14.6): five stamps give a Kupo of Fortune card. You can keep ten at most.", "Play the card with Lizbeth, right next to them. Look at the prize list first: it changes every time.", "Open only one of the four chests. The three on the right can give the first prize, but also the last."];
    else if (/F[eê]te/.test(x) && !HW_COST.test(x)) o.s = ["Open the Firmament with the quest “Towards the Firmament”, in Ishgard, and a crafter or gatherer of level 20 or higher.", "Watch for the fêtes: one every two hours for 24 hours, then a break of a day or two. The time left is shown on site.", "Take part in the small challenges: each success gives tokens or a gift box.", "Open the boxes: the contents are random."];
    else { buy(); o.s.unshift("Open the Firmament with the quest “Towards the Firmament”, in Ishgard, and a crafter or gatherer of level 20 or higher."); }
    if (/emote/.test(x)) o.n.push("You must already have the “Read” emote."); return o;
  }
  if (T === "Crafting") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const c = item?.c, job = (x.match(/Crafted by (\S+)/) || [])[1], from = x.split(" - ").slice(1).join(" - "); o.t = `Crafting: ${job || x}`;
    if (c) { o.s.push(`Raise ${job || "the required crafter"} to level ${c.l}${c.s ? ` (recipe ${"★".repeat(c.s)}, difficult)` : ""}.`); if (c.b) o.s.push(`Learn the recipe with ${hwQ(c.b)}.`); o.s.push(`Gather the ingredients: ${c.g.map(([n, q]) => `${q} × ${n}`).join(", ")}.`); }
    if (from) { const rare = /^(.*?)(?: \+ (.*))?$/.exec(from); o.s.push(`The rare ingredient comes from ${rare[1]}${rare[2] ? ` and from ${rare[2]}` : ""}. It can also be found on the market.`); }
    o.s.push("Craft it, or ask a crafter in your company, giving them the ingredients."); o.g.push("tool:sim"); return o;
  }
  if (T === "Gathering") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const f = item?.f;
    if (/Desynthesize/.test(x)) { o.s = [`Catch or buy ${hwQ(x.replace(/^Desynthesize (an? )?/, ""))}.`, "Recycle it with a level 30 or higher culinarian. The quest “Gone to Pieces” unlocks this command.", "The item comes out at random: plan for several of them."]; return o; }
    if (/Fisher/.test(x)) { o.s = [f ? `Go fishing at ${f.p}${hwPos(f.x, f.y)}, as a fisher.` : "Level your fisher: this catch needs a precise spot and time."]; if (f?.b?.length) o.s.push(`Bait: ${f.b.join(", then ")}. When there are several, small catches are used as live bait.`); if (f?.sp?.length) o.s.push(`It bites ${f.du >= 60 ? `for ${Math.round(f.du / 60)} Eorzean hours ` : ""}from ${f.sp.map((h) => h + " h").join(" and ")} (Eorzea time).`); o.s.push("Check the weather and time in the app's tool before leaving."); o.g.push("tool:clock", "guide:peche"); return o; }
    o.s = [f ? `Gather at ${f.p}${hwPos(f.x, f.y)}.` : `Level ${(x.match(/by (\S+)/) || [0, "a gatherer"])[1]}: the item comes out at random at certain points.`, "Repeat: this kind of find is rare."]; o.g.push("tool:clock", "guide:recolte"); return o;
  }
  if (T === "FATE") {
    if (/ - \d/.test(x) || HW_COST.test(x)) return buy();
    const a = item?.a?.[0]; o.s = [`Watch for ${a ? `${hwQ(a.n)} (level ${a.l}), ${a.p}${hwPos(a.x, a.y)}` : x.replace(/^FATEs? /, "the FATE ")}.`, "If it isn't there, wait on site or visit another world of your data center.", "Finish it with a gold medal: the reward is random or direct depending on the FATE. Come early to contribute enough."]; return o;
  }
  if (T === "Island Sanctuary") {
    o.s = ["Open your Island Sanctuary: “Endwalker” main scenario finished, then the quest “Seeking Sanctuary”, in Old Sharlayan (X: 11.9 Y: 11)."];
    if (/Container/.test(x)) o.s.push("Raise your island to rank 19: the weekly requests unlock.", "Craft the requested items in your workshops: each filled request gives tokens.", "Exchange the tokens for materiel containers, and open them: the contents are random.");
    else o.s.push(...hwBuy(x, item, T).s.map((l) => l.replace("Go to the exchange counter", "Go see the island's merchant")));
    o.g.push("tool:isle", "guide:ile"); return o;
  }
  if (T === "Voyages") {
    if (HW_COST.test(x.split(" - ")[1] || "")) return buy();
    o.s = ["Join a free company that has a house and a workshop with a submersible or airship.", `Send it to this sector: ${item?.s ? item.s.join(", ") : x.replace(/^[^-]+ - /, "")}.`, "You must have unlocked the sector by exploring the ones before it, with a vessel of a high enough rank.", "The loot is random: send the same voyage again. You can also buy it on the market."]; o.g.push("tool:subs", "guide:compagnie"); return o;
  }
  if (T === "Venture") { o.t = `Servant: ${x}`; const job = /Highland/.test(x) ? "miner" : /Woodland/.test(x) ? "botanist" : /Waterside/.test(x) ? "fisher" : "combat"; o.s = [`Take a ${job} retainer, and level them up to the venture's level.`, `Send them on ${hwQ(x)}. It is an exploration: it lasts 18 hours and costs 2 ventures.`, "Equip them as well as you can: good stats give more rewards.", "The item is random: send them again every day, and check the market too."]; o.g.push("tool:retainer", "guide:servants"); return o; }
  if (T === "Blue Mage") {
    const st = x.match(/Carnivale #(\d+)(?: (?:and|&) #(\d+))?/), pos = x.match(/^(.+?) - (.+?) \(([\d.,]+), ?([\d.,]+)\)$/), tot = /Whalaqee Totem/.test(x);
    o.t = `Blue Mage: ${x}`; o.g.push("guide:sortsbleus", "guide:magebleu");
    if (tot) { o.s = [`Meet the condition: ${x.replace(/ - Whalaqee Totem/, "").toLowerCase()}.`, "Go see Wayward Gaheel Ja, in Ul'dah - Steps of Thal (X: 12.5 Y: 12.9): he gives you the totem.", "Use the totem from your inventory: the spell is learned right away, with no luck involved."]; return o; }
    if (st) { o.s = ["Open the Masked Carnivale, in Ul'dah, with the quest “The Real Folk Blues”, at blue mage level 50.", `Advance to stage ${st[1]}${st[2] ? ` (or stage ${st[2]})` : ""}.`, coll === "spells" ? `${/ - /.test(x) ? `Let ${x.split(" - ")[0]} cast the spell` : "Let the enemy cast the spell"}, survive, then win: you learn it at the end.` : "Win: the reward comes with the first victory."]; return o; }
    if (pos) { o.s = [`Go to ${pos[2]}${hwPos(pos[3], pos[4])} and find: ${pos[1]}.`, "Attack it and wait until it casts the spell. Don't kill it too fast: it must finish the cast.", "Survive, then kill it: the spell is learned at random. Try again on the next one if it fails."]; return o; }
    o.s = [`To do with the blue mage: ${x}.`]; return o;
  }
  if (T === "Beastmaster") { if (HW_COST.test(x)) return buy(); o.s = [`To do with the beastmaster: ${/Crucible/.test(x) ? "the Crucible of the Unbroken, with the best rank" : x}.`]; o.g.push("guide:dresseur"); return o; }
  if (T === "Other") {
    if (/Gardening/.test(x)) { const g = item?.g; o.s = ["You need a garden: a house garden, or a pot in a chamber or an apartment."]; if (g?.s) o.s.push(`Plant ${hwQ(g.s)}.`); if (g?.x?.length) o.s.push(`To get these seeds, cross side by side: ${g.x.map((c) => c.join(" + ")).join(", or ")}.`); if (g?.h) o.s.push(`Water at least once a day. Growing takes ${Math.round(g.h / 24)} days.`); o.s.push("Harvest: the item comes out of the plant."); o.g.push("guide:logement"); return o; }
    if (/chocobo/i.test(x)) { o.s = ["Raise your companion chocobo's rank by letting it fight at your side.", `Spend its points in the tree up to: ${x.replace(/^Chocobo Ability - /, "")}.`, "The last skill of a tree unlocks the barding."]; o.g.push("tool:chocobo", "guide:course"); return o; }
    if (/Enlist/.test(x)) { o.s = ["Go through the main scenario until you choose your Grand Company, around level 20.", `${x}. You can change company later, for gil.`]; return o; }
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    if (/Companion/.test(x)) { o.s = ["Install the free FFXIV Companion app on your phone.", "Log in with your account and choose your character.", "The item arrives through the Delivery Moogle."]; return o; }
    o.s = [`It comes from: ${x}.`, "It was a special campaign: check the Lodestone to see whether it is coming back."]; return o;
  }
  if (T === "Hunts") { if (/B Rank/.test(x)) { o.s = [`Find ${x}.`]; o.g.push("tool:hunt"); return o; } return buy(); }
  if (HW_COST.test(x.split(" - ").pop()) || HW_COST.test(x)) return buy();
  if (/^Purchase/.test(T)) return buy();
  if (T === "Quest") { const id = Object.keys(howData.quest).find((k) => howData.quest[k].n === x); o.s = id ? hwQuest(id) : [`Do the quest ${hwQ(x)}. It is often a class or job quest: talk to your guildmaster.`]; o.s.push("It gives the item as a reward."); return o; }
  o.s = [`${T}: ${x}.`]; return o;
}

// Les hauts faits : ce qu'on demande, où le faire, et comment aller vite
const HW_ACH = [
  [/(discover|uncover|explore) (all|every|the entire)|every location (with)?in|reveal .*map/i, ["Open the map of the place: the grey parts are where you have never been.", "In open areas, go around flying or on a mount: the fog clears as you pass.", "In an old dungeon or raid, enter with “Unrestricted Party” and visit every room, even dead ends. Several visits add up."], "guide:vol"],
  [/timeworn|decipher/i, ["Gather the required map at a gathering point of the right level, one every 18 hours, or buy it on the market.", "Decipher it, compare the drawing with the zone map, then use “Dig” on the spot.", "Beat the guardians and open the coffer. A recent map is better done in a group, an old one can be done alone."], "guide:cartes"],
  [/phantom blue mage/i, ["This happens in the Occult Crescent, with the Phantom Blue Mage. Level it in encounters and learn each action from the enemies that use it."], "tool:lunule"],
  [/level \d+ (as|with) (a |the )?blue mage|blue mage level/i, ["The blue mage gains levels in the open world: beat enemies a little above you, with a high-level friend to weaken them.", "It can't join roulettes: enemies and FATEs do all the work."], "guide:magebleu"],
  [/^Complete [\d,]+ (dungeons|duties)\b.* \(/i, ["Choose a job of the required category and keep it: only duties done with it count.", "Do the Leveling and High-level Dungeons roulettes every day, then chain dungeons of level 61 or higher."], "guide:donjons"],
  [/Fashion Report/i, ["Talk to the Fashion Report judge, at the Gold Saucer, between Friday and Tuesday morning.", "Wear pieces that match the week's four hints, and dye them the right color. Players share the solution every Friday."], "guide:goldsaucer"],
  [/Khloe/i, ["Pick up Khloe's journal every week, in Idyllshire, and place nine seals by doing the duties listed.", "Hand it in before the deadline: a journal handed in counts for a reward."], "tool:khloe"],
  [/chocobo whistle/i, ["Reach level 20 and join a Grand Company, through the main scenario.", "Buy the chocobo licence from your company: 200 company seals. The quest that follows gives you your mount."], "guide:debut"],
  [/Masked Carnivale/i, ["This happens at the Masked Carnivale, in Ul'dah, with a blue mage of level 50 or higher."], "guide:magebleu"],
  [/blue mage/i, ["Form a party of blue mages, or join one through the Party Finder. You need the right spells beforehand."], "guide:sortsbleus"],
  [/Crucible of the Unbroken|beastmaster/i, ["This is done with the beastmaster. Keep several well-levelled beasts, of different types."], "guide:dresseur"],
  [/triple triade/i, ["Unlock Triple Triad at the Gold Saucer, then chain duels against easy NPCs. Tournaments count too."], "guide:triade"],
  [/Lord of Verminion|Verminion/i, ["This happens at the Gold Saucer, in the Lord of Verminion corner. Practice against the computer is often enough."], "guide:goldsaucer"],
  [/chocobo rac(e|ing)|race chocobo/i, ["This happens at the Gold Saucer's chocobo square. Do the races through the Duty Finder."], "tool:chocobo"],
  [/GATE\b|Gold Saucer|cactpot|MGP|Any Way the Wind Blows|Cliffhanger|Leap of Faith|Air Force One/i, ["This happens at the Gold Saucer. Drop by when a GATE is announced: one every 20 minutes."], "guide:goldsaucer"],
  [/train .*chocobo/i, ["This happens in the stables of residential districts: open a company's or a neighbour's stable, and train their chocobos.", "Each stable resets after an hour: go around the district."], "tool:chocobo"],
  [/Crystalline Conflict|The Feast|Frontline|Rival Wings|Worqor Chirteh|Fields of Glory|PvP|Wolves' Den|Hidden Gorge|Borderland Ruins|Astragalos|Onsal|Seize|Seal Rock/i, ["This happens in PvP. Join the PvP roulette every day: it also gives experience."], "guide:jcj"],
  [/satisfaction|custom deliver|deliver .*collectables? to/i, ["It is a custom delivery: unlock this client with their quest, then deliver items to them every week.", "You have 12 deliveries per week in all, 6 at most per client. Aim for the best quality."], "guide:commandes"],
  [/reputation|allied societ|beast tribe/i, ["It is an allied society: do its three quests every day, and the rank quest when it appears."], "guide:tribus"],
  [/island sanctuary|sanctuary rank/i, ["This happens on your Island Sanctuary. The counter goes up on its own if you look after it regularly."], "tool:isle"],
  [/occult crescent|(south|north) horn/i, ["This happens in the Occult Crescent, at level 100. Play in a group, critical encounters are the fastest."], "tool:lunule"],
  [/Bozja|Zadnor|Delubrum|Dalriada|Castrum Lacus/i, ["This happens in Bozja or Zadnor, at level 80. Use the Party Finder or an organized group."], "tool:bozja"],
  ...DD_GUIDES.slice(0, 4).map(([r, g]) => [r, ["This happens in this deep dungeon. Its guide explains each boss and how to prepare."], `guide:${g}`]),
  [/Eureka Orthos|deep dungeon|Palace of the Dead|Heaven-on-High|Pilgrim's Traverse|\bfloors?\b/i, ["This happens in deep dungeons. With a fixed party for the last floors, alone only if you are asked to: a single life, prepare your pomanders."], "guide:sansfond"],
  [/Eureka|Anemos|Pagos|Pyros|Hydatos|Baldesion Arsenal|logos action/i, ["This happens in Eureka, at level 70. Follow a group that chains notorious monsters."], "tool:eureka"],
  [/cosmic|cosmo|mastery|Phaenna|Oizys|Auxesia|Sinus/i, ["This happens in Cosmic Exploration, with a crafter or a gatherer. Aim for gold on every mission."], "guide:cosmique"],
  [/Firmament|Kupo of Fortune|restoration|Diadem|Featherfall|skybuilder/i, ["This happens in the Firmament, in Ishgard, and in the Diadem for gathering."], "guide:artisan"],
  [/elite marks?|mark bills?|the hunt|\brank (b|a|s)\b/i, ["It is the hunt: follow a hunt train on your data center, targets come fast."], "tool:hunt"],
  [/Oneiron|Uznair|Aquapolis|Lyhe Ghiah|Excitatron|Gymnasion|Ja Ja Gural|treasure (map|hunt)|timeworn/i, ["This is done with treasure maps. Form a party of eight where everyone brings their map."], "tool:tresor"],
  [/ocean fishing|fishing voyage/i, ["The boat leaves every two hours from Limsa Lominsa. The bonus depends on the route and the fish around at that time."], "tool:ocean"],
  [/\bfish|\bcatch|spearfish/i, ["Level your fisher, and check each catch's times and weather before leaving."], "tool:clock"],
  [/mineral deposit|rocky outcrop|quarry|\bmine\b|mature tree|lush vegetation|harvest|\blogging\b|gather/i, ["The counter goes up with each strike on a point. Choose a point with many attempts, and chain them while listening to something else."], "tool:clock"],
  [/synthes|craft/i, ["Each different recipe only counts once: fill your crafting log page by page, with quick synthesis.", "Buy the annoying ingredients on the market, and skip expensive recipes."], "tool:artisanat"],
  [/leves?\b|levequests?/i, ["Leve allowances come back every twelve hours: three at a time, one hundred at most. For crafters and gatherers, a big leve counts as much as a small one."], "tool:level"],
  [/materia\b|transmut|\bmeld/i, ["Unlock materia extraction and melding with the quests “Forging the Spirit” and “Waking the Spirit”, at the bonfire in Central Thanalan (X: 23.9 Y: 13.7). Meld cheap materia: only the number counts."], "guide:materia"],
  [/desynthe/i, ["Desynthesis opens at level 30 of a crafter, with the quest “Gone to Pieces”. Desynthesise what you pick up in dungeons, or cheap fish."], "guide:artisan"],
  [/orchestrion/i, ["Each different roll counts. Start with those from the market and vendors."], "guide:orchestrions"],
  [/minions?\b/i, ["Look at the Minions page: the easiest to get are those from vendors, quests and the market."], "guide:mascottes"],
  [/mounts?\b/i, ["Look at the app's Mounts page: it says how to get each one."], "guide:montures"],
  [/level \d+ (as|with)|(achieve|attain|reach) level/i, ["Alternate daily roulettes, dungeons of your level and the hunting log. Combat jobs go fast with the Leveling roulette."], "guide:niveaux"],
  [/aether currents?/i, ["Open the aether compass: it shows the zone's currents. Some come from quests marked with a blue plus.", "Once you have all the currents, you can fly in the zone."], "guide:vol"],
  [/sightseeing|vistas?/i, ["Open the sightseeing log. Each place often needs a precise time, weather and emote.", "First do those that ask for nothing, then check the weather for the others."], "tool:clock"],
  [/\brais(e|ing)\b|resurrect|revive/i, ["Play a healer, a summoner or a red mage in the big encounters: field operation zones are the fastest."], ""],
  [/squadron/i, ["It is your Grand Company's squadron: it opens at the rank of second lieutenant."], ""],
  [/FATE/i, ["Chain FATEs in the right zone, with a party found through the Party Finder."], "tool:level"],
  [/obtain (all )?(the )?achievements/i, ["It comes on its own when the whole series is finished. Search for the series name on the Achievements page to see what you are missing."], ""],
  [/skyward points?|skyward score/i, ["These points were earned by taking part in the Firmament's restoration, in Ishgard. Deliver crafted items to Potkin, or materials from the Diadem."], "guide:artisan"],
  [/mastery points?/i, ["This happens in Cosmic Exploration, with a crafter or a gatherer."], "guide:cosmique"],
  [/\bbeasts\b/i, ["This is done with the beastmaster: have several beasts fight in turn to level them up."], "guide:bestiaire"],
  [/phantom jobs?|Forked Tower/i, ["This happens in the Occult Crescent. Phantom jobs level up when you play them in encounters."], "tool:lunule"],
  [/blue magic|blue mage spell/i, ["Learn the spells one by one: the app's Blue magic page says where to find each."], "guide:sortsbleus"],
  [/collectables?/i, ["Craft or gather collectables, and turn them in to the Collectable Appraiser in a main city."], "guide:commandes"],
  [/\bTrust|avatar|alter ego/i, ["Do your main scenario dungeons with the story companions instead of players: they earn experience too.", "Choose the highest dungeon allowed, and change companions when one is at maximum."], "guide:donjons"],
  [/(supply|provisioning) mission/i, ["Every day, deliver crafted or gathered items to your Grand Company's personnel officer. One request per class per day."], "guide:artisan"],
  [/company seals/i, ["The counter goes up with FATEs and above all by giving gear picked up in dungeons to your Grand Company."], "guide:gils"],
  [/guildhest/i, ["These are small four-player fights, from level 10 to level 40, in the Duty Finder. Do them with “Unrestricted Party”, alone: one minute each."], "guide:donjons"],
  [/accursed hoard/i, ["This happens in deep dungeons: use a Pomander of Intuition on each floor."], "guide:sansfond"],
  [/high-level|dungeons? (or|and) trials?|different dungeons|commendation/i, ["Daily roulettes count. With “Unrestricted Party”, old dungeons are finished in a few minutes."], "guide:donjons"],
  ...DD_GUIDES.slice(4).map(([r, g]) => [r, ["It is a variant dungeon: alone or as four, do it again taking a different path. Its guide describes each ending."], `guide:${g}`]),
  [/survey record|variant dungeon/i, ["It is a variant dungeon: alone or as four, do it again taking a different path each time."], "guide:variant"],
  [/resplendent/i, ["It is a legendary tool: the tools guide details each step."], "guide:routils"],
  [/^(Complete|Defeat|Survive|Clear)/i, ["Find the duty in the Duty Finder. If it is old, tick “Unrestricted Party” and come as a few."], "guide:extreme"],
  [/different quests|class quests|\bquests\b/i, ["Follow main scenario, job and side quests: they all count. Those marked with a blue plus open content."], "guide:debut"],
  [/^(Obtain|Speak)/i, ["Collect the required pieces, then equip them if asked. Each piece has its page in the app: search for it by name."], ""],
];
function hwAchieve(a) {
  const d = String(a.description || "").replace(/\u00ad/g, "").replace(/\s+/g, " ").trim(), k = howData.achx[a.id] || {}, o = { t: "How to do it", s: [`What is asked: ${d}`], n: [], g: [] };
  if (!d) o.s = [];
  if (a.type?.name === "Legacy") return { ...o, s: [...o.s, "This achievement dates from the very first version of the game, before 2013: it can no longer be obtained."] };
  if (/Yo-kai|whisper-go|metal cat/i.test(d) && /Seasonal/.test(a.category?.name || "")) return { ...o, s: [...o.s, "It is the Yo-kai Watch collaboration: it comes back from time to time. The Lodestone announces it.", "During the event, summon the right minion and chain FATEs in its region to earn its medals, then exchange them at the Gold Saucer."], g: ["coll:events"] };
  for (const q of k.q || []) o.s.push(...hwQuest(q));
  if (k.i) for (const id of k.i.slice(0, 3)) { o.s.push(...hwOpen(id), hwEnter(id)); if (/Extreme|Minstrel's Ballad|Savage|Ultimate|Chaotic/.test(howData.inst[id]?.n)) o.g.push("tab:logs"); }
  if (k.h) o.s.push(`First do these achievements: ${(d.match(/“[^”]+”/g) || []).join(" ")}. Search for them by name on the Achievements page.`);
  if (!k.q && !k.i?.length || HW_ACH.slice(0, 2).some(([r]) => r.test(d))) {
    const line = RELIC_LINE_GUIDE[a.category?.name] || (/Zodiac Weapons/.test(a.category?.name) ? "rantique" : /Tools/.test(a.category?.name) ? "routils" : /^Items$/.test(a.type?.name) && /Deep Dungeon/.test(a.category?.name) ? "sansfond" : "");
    if (line) { o.s.push("It is a step of a relic: the guide to that line details everything, in order."); o.g.push("guide:" + line); }
    else if (/ranking|place|season/i.test(d) && /PvP/.test(a.type?.name || "")) { o.s.push("It is a season ranking: it is played in ranked matches, and counted at the end of the season.", "A past season doesn't come back: aim for the current one."); o.g.push("guide:jcj"); }
    else { const h = HW_ACH.find(([r]) => r.test(`${d} ${a.category?.name || ""}`)); if (h) { o.s.push(...h[1]); if (h[2]) o.g.push(h[2]); } }
  }
  const n = (d.match(/(\d[\d,]*)\s+(?:[\w'-]+ ){0,2}?(?:times|victories|wins|leves|levequests|enemies|items|marks|matches|duels|battles|coffers|encounters|crops|opponents|dungeons|quests)/) || [])[1];
  if (n && +n.replace(/\D/g, "") >= 20) o.n.push(`Think long term: ${n.trim()}, spread over several weeks. A little every day is enough.`);
  if (/seasonal event/i.test(a.category?.name || "")) o.n.push("This quest's event may be over: in that case, the achievement can no longer be done.");
  o.s.push("Follow your progress in game: Character menu, Achievements. The counter is shown there for most of them.");
  const rw = a.reward?.name; if (rw) o.n.push(`Reward: ${a.reward.type === "Title" ? `the title ${hwQ(typeof rw === "string" ? rw : rw.male || Object.values(rw)[0])}` : rw}.`);
  return o;
}
// Les bêtes du dresseur : les sources sont en anglais, on les traduit
function hwBeast(i) {
  const all = (i.sources || []).map((s) => howData.beast[s.text]).filter(Boolean), wild = all.filter((b) => b.lv).sort((a, b) => (a.k === "hunt") - (b.k === "hunt") || a.lv - b.lv), shop = all.find((b) => b.k === "shop"), out = [];
  const where = (b) => b.k === "duty" ? `in ${hwQ(howData.inst[b.i]?.n || howData.cfcn?.[b.i] || "the duty")}` : `${b.z}${hwPos(b.x, b.y)}`;
  const line = (b) => `${b.n}, level ${b.lv}: ${where(b)}${b.k === "hunt" ? `, rank ${b.e} hunt mark. It isn't always there` : b.k === "fate" ? `, during the FATE ${hwQ(b.e)}` : ""}.`;
  if (wild.length) {
    const g = ["guide:bestiaire"]; if (wild.some((b) => b.k === "hunt")) g.push("tool:hunt");
    out.push({ t: "Capture it", s: [`Raise your beastmaster to about level ${wild[0].lv}.`, `Find the beast. ${line(wild[0])}`, ...(wild[0].k === "duty" && howData.inst[wild[0].i] ? hwOpen(wild[0].i) : []),
      "Lower its HP, use “Capture” when it has little left, then finish it off.", "Do you kill it in one hit? Start with “Capture”: the hit leaves it alive. Use it again, then finish it off.", "Failed? Wait until it reappears and try again."],
      n: wild.length > 1 ? [`It can also be found here: ${wild.slice(1, 7).map(line).join(" ")}`] : [], g });
  }
  if (shop) out.push({ t: "Exchange for it", s: ["Earn Remnants of Resilience with the beastmaster, especially in the Crucible of the Unbroken.", `Go see the Kornago Merchant, at Bentbranch Meadows, and exchange ${shop.c} ${shop.e === "Bright" ? "high" : "low"} Remnants of Resilience.`], n: [], g: ["guide:dresseur"] });
  for (const s of i.sources || []) if (!howData.beast[s.text]) out.push(hwSource(s, i, "beasts"));
  return out;
}
// Ce qu'on fait de l'objet une fois en poche
const HW_USE = { mounts: "Use the item from your inventory: the mount joins your list.", minions: "Use the item from your inventory: the minion joins your list.", orchestrions: "Use the roll from your inventory, then listen to it on the orchestrion of an inn or a house.",
  emotes: "If it is an item, use it from your inventory: the emote is added to your list.", hairstyles: "Use the item, then see the aesthetician, with the bell in your inn room.", bardings: "Use the item, then choose the barding in the Companion window.", facewear: "Use the item, then choose the facewear in the Character window.",
  fashions: "Use the item, then bring out the accessory from the Character menu.", cards: "Use the card from your inventory: it joins your list.", frames: "Use the item, then choose the design in the portrait editor." };

// Cadres : FFXIV Collect ne donne pas de source, on part des vendeurs et du nom
function hwFrame(i, item) {
  const n = i.name || "", s = n.match(/S(\d+)$/), o = { t: "How to get it", s: [], n: [], g: [] };
  if (/Conflict/.test(n)) { o.s = [s ? `It is a reward from Crystalline Conflict season ${s[1]}.` : "It is a Crystalline Conflict reward.", "Play ranked matches during the season and reach the rank or place given by the frame's name.", "Once the season is over, this frame can no longer be earned: aim for those of the current season."]; o.g.push("guide:jcj"); return o; }
  const d = Object.values(howData.inst).find((m) => m.n.length > 5 && hwLow(n).includes(hwLow(m.n).replace(/^the /, "")));
  if (d) { const id = Object.keys(howData.inst).find((k) => howData.inst[k] === d); o.s = [...hwOpen(id), hwEnter(id), "Beat the boss: the frame is given by the fight, an achievement or a chest, depending on the case."]; return o; }
  if (/Frontline|Rival Wings|Wol(f|ves)|PvP/i.test(n)) { o.s = ["It is a PvP frame: it is earned with wins, achievements or PvP series.", "Do the daily PvP roulette, then check the shops at the Wolves' Den Pier."]; o.g.push("guide:jcj"); return o; }
  o.s = [`Look in the portrait editor, in game: point at the frame ${hwQ(n)}, the game says how to unlock it.`, `It arrived with patch ${i.patch}: it is often tied to content from that period${i.item_name ? `, and comes in the form of the item ${hwQ(i.item_name)}` : ""}.`]; return o;
}
// Reliques : la bonne étape de la lignée, lue dans le guide
// Étape d'une relique : l'ordre du répertoire quand la lignée est complète, sinon le nom
const HW_RELIC = {
  "A Relic Reborn": (i) => [Math.ceil(i.order / 10)],
  "Anima Weapons": (i) => [Math.ceil(i.order / 13)],
  "Eureka Weapons": (i) => { const t = Math.ceil(i.order / 15) - 1; return t < 4 ? [1, t] : t < 7 ? [2, t - 4] : t < 10 ? [3, t - 7] : t < 14 ? [4, t - 10] : [5]; },
  "Resistance Weapons": (i) => hwByName(i, [[/Blade's/, 6], [/Augmented Law's Order/, 5], [/Law's Order/, 4], [/Recollection/, 3], [/Augmented/, 2], [/./, 1]]),
  "Manderville Weapons": (i) => hwByName(i, [[/Mandervillous/, 4], [/Majestic/, 3], [/Amazing/, 2], [/./, 1]]),
  "Phantom Weapons": (i) => hwByName(i, [[/Occultum/, 5], [/Eclipticum/, 4], [/Obscurum/, 3], [/Penumbra/, 1], [/Umbra/, 2], [/./, 1]]),
};
const hwByName = (i, list) => [list.find(([r]) => r.test(i.name))[1]];
// Outils : la section de la lignée, et la ligne du tableau à mettre en avant
const HW_TOOL_ROW = {
  "Cosmic Tools": (i) => hwByName(i, [[/of Stars/, 3], [/^Hyper|hyper/, 2], [/Stellar/, 1], [/./, 0]])[0],
  "Splendorous Tools": (i) => Math.ceil(i.order / 11) - 2,
  "Skysteel Tools": (i) => Math.ceil(i.order / 11) - 2,
  "Eureka Job Armor": () => 0, "Eureka Job Armor +1": () => 1, "Eureka Job Armor +2": () => 2, "Eureka Anemos Armor": () => 3,
  "Elemental Armor": () => 0, "Elemental Armor +1": () => 1, "Elemental Armor +2": () => 2,
};
function hwRelic(i) {
  const line = i.type?.name || "", id = RELIC_LINE_GUIDE[line] || RELIC_CAT_GUIDE[i.type?.category] || "reliques", g = guideById(id), o = { t: "How to get it", s: [], n: [], g: ["guide:" + id], body: "" };
  const v = (howData.relic[i.id] || []).map((k) => howData.shop[k]).filter((x) => x[4]?.length), rule = HW_RELIC[line]?.(i);
  const sec = rule ? `Step ${rule[0]}` : hwRelicSec(i), row = rule ? rule[1] : HW_TOOL_ROW[line]?.(i);
  const at = g?.body.findIndex(([k, x]) => k === "h" && (x === sec || /^[\s\u00a0:—]/.test(x.slice(sec.length)) && x.startsWith(sec))) ?? -1;
  if (sec && at >= 0) {
    let end = g.body.findIndex(([k], j) => j > at && k === "h"); if (end < 0) end = g.body.length;
    const steps = g.body.filter(([k, x]) => k === "h" && /^Step \d/.test(x)), n = rule?.[0];
    o.t = g.body[at][1].replace(/^Step (\d+)/, (m) => n ? `${m} out of ${steps.length}` : m);
    o.body = guideBodyHtml(g.body.slice(at + 1, end), row);
    if (n > 1) o.n.push(`You must first have finished step ${n - 1} with the same weapon: “${steps[n - 2][1].replace(/^Step \d+[\s\u00a0]*[—:][\s\u00a0]*/, "")}”.`);
    if (row === -1) o.n.push("This tool is the first of its line: it needs no step from the table.");
    else if (row >= 0) o.n.push("The colored row of the table is this piece's.");
  } else o.s.push("The guide to the line explains everything, step by step.");
  if (v.length) o.n.push(`Exact exchange for this piece: ${v.slice(0, 2).map((x) => `${hwCost(x[4])}${x[0] ? ` from ${x[0]}${x[1] ? `, ${x[1]}${hwPos(x[2], x[3])}` : ""}` : ""}`).join("; or ")}.`);
  return o;
}
function hwRelicSec(i) {
  const l = i.type?.name || "", n = i.name || "", c = i.type?.category;
  if (c === "armor") return /Elemental/i.test(l) ? "Eureka: the Elemental set" : /Eureka/i.test(l) ? "Eureka: the Anemos set" : /Bozjan/.test(l) ? "Bozja: the Bozjan set" : /Law's Order/.test(l) ? "Bozja: the Law's Order set" : /Blade's/.test(l) ? "Bozja: the Blade's set" : /Idealized/i.test(l) ? "Bozja: the Idealized sets" : /Arcanaut/.test(l) ? "Occult Crescent: the Arcanaut's set" : /Phantom Vision/.test(l) ? "Occult Crescent: the Phantom Vision set" : l;
  if (/GARO/.test(l)) return "The GARO sets and weapons";
  if (l === "Deep Dungeon Weapons") return /padja|kinna/i.test(n) ? "The Palace of the Dead weapons" : /Empyrean/i.test(n) ? "The Heaven-on-High weapons" : /Orthos|enaretos/i.test(n) ? "The Eureka Orthos weapons" : "The Pilgrim's Traverse weapons";
  return l;
}
const guideTableHtml = ([head, ...rows], on) => `<div class="gd-table"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, n) => `<tr${n === on ? ' class="on"' : ""}>${r.map((c, k) => `<td data-l="${esc(head[k] || "")}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
// Texte d'un guide : « Nom : explication » met le nom en gras, les coordonnées et les commandes ressortent
const gdTxt = (t) => esc(t).replace(/^([^:.(“]{2,44}): (?=\S)/, "<b>$1</b>: ").replace(/\(X: [\d.]+ Y: [\d.]+\)/g, `<span class="gd-xy">$&</span>`).replace(/(^|\s)(\/[a-z]{2,}(?: atk)?)(?=[\s.,)]|$)/g, "$1<code>$2</code>");
const guideBodyHtml = (body, on) => body.map(([k, x]) => k === "h" ? `<h3>${esc(x)}</h3>` : k === "p" ? `<p>${gdTxt(x)}</p>` : k === "tip" ? `<p class="gd-tip">${gdTxt(x)}</p>` : k === "table" ? guideTableHtml(x, on) : k === "pics" ? ddPicsHtml(x) : k === "arch" ? ddArchHtml(x) : k === "rec" ? `<div data-dd-rec="${x}"><p class="loading">Loading the rewards…</p></div>` : k === "fold" ? `<details class="gd-fold"><summary>${esc(x[0])}</summary>${guideBodyHtml(x[1])}</details>` : `<${k} class="jg-list">${x.map((t) => `<li>${gdTxt(t)}</li>`).join("")}</${k}>`).join("");

// Toute la fiche
function howtoBlocks(i, coll) {
  const item = howData.item[i.item_id], out = [], relic = coll === "relics" || !!i.type?.category;
  if (coll === "achievements") return { out: [hwAchieve(i)], tips: [] };
  if (relic) return { out: [hwRelic(i)], tips: [] };
  if (coll === "beasts") return { out: hwBeast(i), tips: [] };
  const seen = new Set;
  for (const s of i.sources || []) { const b = hwSource(s, i, coll, item); const k = b.t + b.s.join(); if (!seen.has(k)) { seen.add(k); out.push(b); } }
  // Vendeurs connus que la source ne cite pas
  const text = hwLow((i.sources || []).map((s) => s.text).join(" ") + out.map((b) => b.s.concat(b.n).join(" ")).join(" "));
  const left = (item?.v || []).map((k) => howData.shop[k]).filter((v) => v[0] && !text.includes(hwLow(v[0])) && !text.includes(hwLow(hwCost(v[4]))));
  if (left.length && (coll === "frames" || !/Premium|Event/.test((i.sources || []).map((s) => s.type).join()))) {
    const pay = hwPay(hwCost(left[0][4]));
    out.push({ t: "Exchange with a vendor", s: [...pay.s, ...left.slice(0, 3).map((v, k) => `${k ? "Or go" : "Go"} see ${v[0]}${v[1] ? `, ${v[1]}${hwPos(v[2], v[3])}` : ""}, and exchange ${hwCost(v[4])}.`.replace(/and exchange ([\d,\s]+gil)\.$/, "and buy it for $1."))], n: [], g: pay.g });
  }
  if (coll === "frames" && item?.q) for (const q of item.q) out.push({ t: "Through a quest", s: [...hwQuest(q), "The frame is one of the rewards."], n: [], g: [] });
  if (!out.length) out.push(coll === "frames" ? hwFrame(i, item) : { t: "How to get it", s: ["No known source for now: the item may be too recent, or removed from the game.", "Look at its description in game, in your list: it often gives a hint."], n: [], g: [] });
  const tips = [];
  if (item?.m) tips.push(["It is sold on the market: compare its price with the time you would spend looking for it.", "tool:market"]);
  if (item?.d?.length && !(i.sources || []).some((s) => /Recycl/.test(s.text))) tips.push([`It can also come from desynthesising: ${item.d.join(", ")}.`]);
  if (item?.z) tips.push(["Had it and threw it away? The Calamity Salvager, in main cities, can give it back."]);
  if (HW_USE[coll]) tips.push([`Once you have it: ${HW_USE[coll][0].toLowerCase()}${HW_USE[coll].slice(1)}`]);
  return { out, tips };
}
function howtoHtml(i, coll) {
  const { out, tips } = howtoBlocks(i, coll), many = out.length > 1;
  const link = (g) => { const [t, k] = g.split(":"); return `<button class="ghost small" ${t === "guide" ? `data-open-guide="${k}"` : `data-guide-go="${esc(g)}"`}>${esc(HW_LINK[g] || (t === "guide" ? "Full guide: " + (guideById(k)?.title || k) : "Open"))} →</button>`; };
  const li = (a) => a.length ? `<ol class="jg-list">${a.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "";
  const block = (b) => `${li(b.s.filter(Boolean))}${b.body || ""}${b.n.map((x) => `<p class="jg-goal">${esc(x)}</p>`).join("")}${b.g.length ? `<div class="gd-links hw-links">${[...new Set(b.g)].slice(0, 3).map(link).join("")}</div>` : ""}`;
  return `<section class="hw"><h2>How to get it</h2>${many ? `<p class="muted small">${out.length} ways. A single one is enough, unless the item has several forms.</p>` : ""}
    ${out.map((b, k) => many && k > 0 ? `<details><summary>${esc(b.t)}</summary>${block(b)}</details>` : `<h3>${esc(b.t)}</h3>${block(b)}`).join("")}
    ${tips.length ? `<h3>Good to know</h3><ul class="jg-list">${tips.map(([t]) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</section>`;
}
// Remplit la fiche ouverte ; les données ne se chargent qu'une fois
function fillHowto(i, coll) {
  const $b = document.getElementById("howBox");
  if (!$b) return;
  Promise.all([loadHow(), loadGuides()]).then(() => {
    if (!$b.isConnected) return;
    $b.innerHTML = howtoHtml(i, coll);
    bindGuideOpen($b);
    $b.querySelectorAll("[data-open-guide],[data-guide-go]").forEach((x) => x.addEventListener("click", () => $modal.classList.add("hidden")));
  }).catch((e) => { if ($b.isConnected) $b.insertAdjacentHTML("afterbegin", `<p class="error small">Could not read the instructions: ${esc(e.message)}</p>`); });
}
