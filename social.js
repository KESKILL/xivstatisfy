/* Partie commune : comptes, amis, photos, groupes et événements.
   - Pas de mot de passe ni d'adresse mail : un joueur prouve que son personnage est à lui en mettant un code dans sa présentation du Lodestone.
   - Tout est rangé dans un dossier à part (DATA_DIR, sinon « data » à côté du serveur), jamais servi directement.
   - Chaque lecture vérifie que la personne a le droit de voir (ami, membre du groupe). */
const { tr, trNiveau } = require("./serveur-langue");
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const fail = (status, message, code) => Object.assign(new Error(message), { status, code });
const rid = (n = 12) => crypto.randomBytes(n).toString("base64url");
const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // sans lettres qui se confondent
const code = (n) => Array.from({ length: n }, () => ABC[crypto.randomInt(ABC.length)]).join("");
const text = (v, max) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, max);
const int = (v, a, b, d = a) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
const isId = (v) => /^\d{1,12}$/.test(String(v ?? ""));
const MAX = { posts: 200, photo: 4e6, groups: 20, members: 520, events: 60, friends: 300, sessions: 10 };
const ROLES = ["tank", "heal", "dps"], SAY = ["oui", "peut", "non"];

module.exports = ({ dir, off, character, freshCharacter, level }) => {
  const FILE = dir && path.join(dir, "social.json"), PHOTOS = dir && path.join(dir, "photos");
  let db = { users: {}, sessions: {}, asks: [], posts: [], groups: {}, events: {} }, why = off || "";
  if (!why) try {
    fs.mkdirSync(PHOTOS, { recursive: true });
    if (fs.existsSync(FILE)) db = { ...db, ...JSON.parse(fs.readFileSync(FILE, "utf8")) };
  } catch (e) { why = "Les données communes sont illisibles. Le serveur n'y touche pas : il faut vérifier le fichier."; console.error("social.json :", e.message); }
  // Écriture groupée et sans fichier à moitié écrit
  let timer = null;
  const flush = () => { clearTimeout(timer); timer = null; fs.writeFileSync(FILE + ".tmp", JSON.stringify(db)); fs.renameSync(FILE + ".tmp", FILE); };
  const save = () => { timer ||= setTimeout(() => { try { flush(); } catch (e) { console.error("Écriture impossible :", e.message); } }, 150); };
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { if (timer) try { flush(); } catch {} process.exit(0); });

  /* ----- Limites ----- */
  const hits = new Map();
  const limit = (key, n, ms) => {
    const now = Date.now(), l = (hits.get(key) || []).filter((t) => now - t < ms);
    if (l.length >= n) throw fail(429, "Trop d'actions d'un coup, attends un peu.");
    l.push(now); hits.set(key, l); if (hits.size > 5000) hits.clear();
  };
  const body = (req, max = 20000) => new Promise((ok, ko) => {
    const parts = []; let n = 0, over = false;
    req.on("data", (d) => { n += d.length; if (n > max) { if (!over) { over = true; parts.length = 0; ko(fail(413, "C'est trop lourd.")); } return; } parts.push(d); });
    req.on("end", () => { if (over) return; try { const j = JSON.parse(Buffer.concat(parts).toString("utf8") || "{}"); j && typeof j === "object" && !Array.isArray(j) ? ok(j) : ko(fail(400, "Demande illisible")); } catch { ko(fail(400, "Demande illisible")); } });
    req.on("error", ko);
  });

  /* ----- Qui parle, et ce qu'il a le droit de voir ----- */
  const user = (id) => Object.hasOwn(db.users, id) ? db.users[id] : null;
  const token = (req) => (req.headers.authorization || "").match(/^Bearer ([\w-]{20,80})$/)?.[1];
  function who(req) {
    const t = token(req), s = t && db.sessions[hash(t)], u = s && user(s.u);
    if (!u) throw fail(401, "Connecte-toi d'abord.", "login");
    if (Date.now() - s.at > 864e5) { s.at = Date.now(); save(); }
    return u;
  }
  const isFriend = (a, b) => a.friends.includes(b.id) && b.friends.includes(a.id);
  const blocked = (a, b) => a.blocked.includes(b.id) || b.blocked.includes(a.id);
  const card = (u) => ({ id: u.id, name: u.name, world: u.world, avatar: u.avatar });
  const group = (id, u) => { const g = Object.hasOwn(db.groups, id) ? db.groups[id] : null; if (!g || !g.members[u.id]) throw fail(404, "Groupe introuvable."); return g; };
  const staff = (g, u) => ["chef", "officier"].includes(g.members[u.id]?.role);
  const event = (id, u) => { const e = Object.hasOwn(db.events, id) ? db.events[id] : null; if (!e) throw fail(404, "Événement introuvable."); return [e, group(e.g, u)]; };
  const fill = (u, c) => Object.assign(u, { name: c.name, world: c.world, avatar: c.avatar, fc: c.freeCompany || null, seen: Date.now() });
  async function refresh(u) { if (Date.now() - (u.seen || 0) > 864e5) try { fill(u, await character(u.id)); save(); } catch { u.seen = Date.now() - 82e6; } }

  /* ----- Connexion par le Lodestone ----- */
  const claims = new Map(); // gardé en mémoire : { char, code, t, last }
  function claimStart(b) {
    if (!isId(b.char)) throw fail(400, "Personnage inconnu.");
    limit("start", 120, 6e5); limit("start:" + b.char, 6, 6e5);
    for (const [k, c] of claims) if (Date.now() - c.t > 18e5) claims.delete(k);
    const id = rid(24), c = { char: String(b.char), code: "FF14S-" + code(8), t: Date.now(), last: 0 };
    claims.set(id, c); return { claim: id, code: c.code, until: c.t + 18e5 };
  }
  async function claimCheck(b) {
    const c = claims.get(String(b.claim));
    if (!c || Date.now() - c.t > 18e5) { claims.delete(String(b.claim)); throw fail(410, "Ce code a expiré, demande-en un autre.", "expired"); }
    if (Date.now() - c.last < 4000) throw fail(429, "Attends quelques secondes avant de revérifier.");
    c.last = Date.now(); limit("verify", 120, 6e5);
    const p = await freshCharacter(c.char);
    if (!(p.bio || "").toUpperCase().includes(c.code)) throw fail(409, "Le code n'est pas encore dans ta présentation. Le Lodestone met parfois une minute à l'afficher.", "nocode");
    claims.delete(String(b.claim));
    const u = db.users[c.char] ||= { id: c.char, since: Date.now(), friends: [], blocked: [], profile: {} };
    fill(u, p);
    const t = rid(32), mine = Object.entries(db.sessions).filter(([, s]) => s.u === u.id).sort((a, b2) => a[1].at - b2[1].at);
    while (mine.length >= MAX.sessions) delete db.sessions[mine.shift()[0]];
    db.sessions[hash(t)] = { u: u.id, at: Date.now() }; save();
    return { token: t, me: card(u) };
  }

  /* ----- Profil ----- */
  const COLL = /^(mounts|minions|achievements|orchestrions|emotes|hairstyles|facewear|fashions|bardings|frames|spells|relics|beasts|cards)$/;
  const cleanProfile = (p) => ({
    motto: text(p.motto, 80), about: text(p.about, 500), job: text(p.job, 30), when: text(p.when, 120), banner: int(p.banner, 0, 999999, 0), color: /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "",
    tags: (Array.isArray(p.tags) ? p.tags : []).slice(0, 8).map((x) => text(x, 24)).filter(Boolean),
    items: (Array.isArray(p.items) ? p.items : []).filter((x) => COLL.test(x?.[0]) && Number.isInteger(x[1])).slice(0, 6).map((x) => [x[0], x[1]]),
    fights: (Array.isArray(p.fights) ? p.fights : []).slice(0, 3).map((x) => text(x, 60)).filter(Boolean),
    badges: (Array.isArray(p.badges) ? p.badges : []).slice(0, 3).map((x) => text(x, 20)).filter(Boolean),
    hide: (Array.isArray(p.hide) ? p.hide : []).filter((x) => ["level", "fights", "badges", "photos"].includes(x)), vis: p.vis === "tous" ? "tous" : "amis",
  });
  const canSee = (me, u) => me.id === u.id || (!blocked(me, u) && (isFriend(me, u) || u.profile.vis === "tous"));
  const relation = (me, u) => me.id === u.id ? "moi" : isFriend(me, u) ? "ami" : db.asks.some((a) => a.from === me.id && a.to === u.id) ? "envoyee" : db.asks.some((a) => a.from === u.id && a.to === me.id) ? "recue" : "";
  async function player(me, id) {
    const u = user(id); if (!u || u.blocked.includes(me.id)) throw fail(404, "Ce joueur n'a pas encore de compte dans l'appli.", "noaccount");
    await refresh(u);
    const base = { ...card(u), rel: relation(me, u), since: u.since, blocked: me.blocked.includes(u.id) };
    if (!canSee(me, u)) return { ...base, closed: true };
    const p = { ...cleanProfile(u.profile), fc: u.fc?.name || "" }, mine = me.id === u.id, hide = (k) => !mine && p.hide.includes(k);
    let lv = null; if (!hide("level")) try { lv = trNiveau(await level(u.id)); } catch {}
    if (lv && hide("fights")) lv = { ...lv, fights: [], parts: lv.parts.filter((x) => !["fights", "scores"].includes(x.k)), badges: lv.badges.filter((x) => !["ultimate", "savage", "extreme", "score"].includes(x.k)) };
    if (lv && hide("badges")) lv = { ...lv, badges: [] };
    return { ...base, profile: p, level: lv, photos: !hide("photos") && (mine || isFriend(me, u)) ? db.posts.filter((x) => x.u === u.id).slice(-9).reverse().map((x) => post(me, x)) : [] };
  }

  /* ----- Photos ----- */
  const post = (me, p) => ({ id: p.id, by: card(user(p.u)), at: p.at, text: p.text, photo: p.file, w: p.w, h: p.h, likes: p.likes.length, liked: p.likes.includes(me.id), who: p.likes.map(user).filter((x) => x && !blocked(me, x) && (x.id === me.id || isFriend(me, x) || p.u === me.id)).map((x) => x.name).slice(0, 30), mine: p.u === me.id });
  const seePost = (me, p) => { const u = user(p.u); return u && (p.u === me.id || (isFriend(me, u) && !blocked(me, u))); };
  const kind = (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? "jpg" : b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" ? "webp" : "";
  const dropPost = (p) => { db.posts = db.posts.filter((x) => x !== p); fs.rm(path.join(PHOTOS, p.file), { force: true }, () => {}); };

  /* ----- Groupes et événements ----- */
  const groupOut = (g, u) => ({ id: g.id, name: g.name, kind: g.kind, info: g.info, role: g.members[u.id].role, open: g.open, n: Object.keys(g.members).length, code: staff(g, u) || g.open ? g.code : "",
    members: Object.entries(g.members).map(([id, m]) => user(id) && { ...card(user(id)), role: m.role }).filter(Boolean) });
  function eventOut(e, u) {
    // Dans l'ordre des inscriptions : au-delà des places prévues pour un rôle, on est en réserve
    const n = { tank: 0, heal: 0, dps: 0 };
    const list = Object.entries(e.going).sort((a, b) => a[1].at - b[1].at).map(([id, x]) => {
      if (!user(id)) return null;
      let bench = false; if (x.s === "oui" && x.role) { n[x.role]++; bench = !!e.slots && n[x.role] > e.slots[x.role]; }
      return { ...card(user(id)), s: x.s, job: x.job, role: x.role, note: x.note, bench };
    }).filter(Boolean);
    const g = db.groups[e.g];
    return { id: e.id, g: e.g, group: g.name, title: e.title, kind: e.kind, info: e.info, at: e.at, min: e.min, slots: e.slots, by: user(e.by)?.name || "", off: !!e.off, list, mine: e.going[u.id] || null, edit: e.by === u.id || staff(g, u) };
  }
  const myGroups = (u) => Object.values(db.groups).filter((g) => g.members[u.id]);
  function eventIn(b) {
    const title = text(b.title, 80), at = Number(b.at); if (!title) throw fail(400, "Il faut un titre.");
    if (!Number.isFinite(at) || at < Date.now() - 36e5 || at > Date.now() + 366 * 864e5) throw fail(400, "Choisis une date à venir, dans l'année.");
    return { title, kind: text(b.kind, 30), info: text(b.info, 1000), at, min: int(b.min, 15, 1440, 120), slots: b.slots ? Object.fromEntries(ROLES.map((r) => [r, int(b.slots[r], 0, 48, 0)])) : null };
  }
  function leaveGroup(g, id) {
    delete g.members[id];
    const left = Object.entries(g.members);
    for (const e of Object.values(db.events)) if (e.g === g.id) delete e.going[id];
    if (!left.length) { delete db.groups[g.id]; for (const e of Object.values(db.events)) if (e.g === g.id) delete db.events[e.id]; }
    else if (!left.some(([, m]) => m.role === "chef")) (left.find(([, m]) => m.role === "officier") || left[0])[1].role = "chef"; // un groupe a toujours un chef
  }
  const unlink = (a, b) => { a.friends = a.friends.filter((x) => x !== b.id); b.friends = b.friends.filter((x) => x !== a.id); db.asks = db.asks.filter((x) => !((x.from === a.id && x.to === b.id) || (x.from === b.id && x.to === a.id))); };

  /* ----- Adresses ----- */
  const GET = {
    async me(u) {
      await refresh(u);
      const soon = Object.values(db.events).filter((e) => !e.off && e.at + e.min * 6e4 > Date.now() && db.groups[e.g]?.members[u.id]).sort((a, b) => a.at - b.at);
      return { me: { ...card(u), fc: u.fc }, profile: cleanProfile(u.profile), friends: u.friends.map(user).filter((x) => x && isFriend(u, x)).map(card), blocked: u.blocked.map(user).filter(Boolean).map(card),
        got: db.asks.filter((a) => a.to === u.id).map((a) => user(a.from)).filter(Boolean).map(card), sent: db.asks.filter((a) => a.from === u.id).map((a) => user(a.to)).filter(Boolean).map(card),
        events: soon.slice(0, 40).map((e) => eventOut(e, u)), groups: myGroups(u).map((g) => groupOut(g, u)), lastPost: db.posts.filter((p) => p.u !== u.id && seePost(u, p)).pop()?.at || 0 };
    },
    feed(u, q) {
      const before = Number(q.get("before")) || Infinity, l = db.posts.filter((p) => p.at < before && seePost(u, p)).sort((a, b) => b.at - a.at);
      return { posts: l.slice(0, 12).map((p) => post(u, p)), more: l.length > 12 };
    },
    player: (u, q) => player(u, String(q.get("id"))),
    past: (u, q) => { const g = group(q.get("g"), u); return { events: Object.values(db.events).filter((e) => e.g === g.id && (e.off || e.at + e.min * 6e4 <= Date.now())).sort((a, b) => b.at - a.at).slice(0, 30).map((e) => eventOut(e, u)) }; },
  };
  const POST = {
    logout(u, b, req) { delete db.sessions[hash(token(req))]; },
    logoutAll(u) { for (const k in db.sessions) if (db.sessions[k].u === u.id) delete db.sessions[k]; },
    deleteAccount(u, b) {
      if (b.name !== u.name) throw fail(400, "Écris le nom exact du personnage pour confirmer.");
      db.posts.filter((p) => p.u === u.id).forEach(dropPost); db.posts.forEach((p) => { p.likes = p.likes.filter((x) => x !== u.id); });
      myGroups(u).forEach((g) => leaveGroup(g, u.id)); db.asks = db.asks.filter((a) => a.from !== u.id && a.to !== u.id);
      for (const x of Object.values(db.users)) { x.friends = x.friends.filter((i) => i !== u.id); x.blocked = x.blocked.filter((i) => i !== u.id); }
      POST.logoutAll(u); delete db.users[u.id];
    },
    profile(u, b) { u.profile = cleanProfile(b); return cleanProfile(u.profile); },
    friend(u, b) {
      const o = isId(b.id) && user(String(b.id)); if (!o || o === u) throw fail(404, "Ce joueur n'a pas encore de compte dans l'appli.", "noaccount");
      if (b.act === "block") { unlink(u, o); if (!u.blocked.includes(o.id)) u.blocked.push(o.id); return; }
      if (b.act === "unblock") { u.blocked = u.blocked.filter((x) => x !== o.id); return; }
      if (["remove", "cancel", "refuse"].includes(b.act)) return unlink(u, o);
      if (o.blocked.includes(u.id)) throw fail(404, "Ce joueur n'a pas encore de compte dans l'appli.", "noaccount");
      if (u.blocked.includes(o.id)) throw fail(409, "Tu as bloqué ce joueur. Débloque-le d'abord.");
      if (isFriend(u, o)) return;
      if (u.friends.length >= MAX.friends || o.friends.length >= MAX.friends) throw fail(409, "La liste d'amis est pleine.");
      const got = db.asks.some((a) => a.from === o.id && a.to === u.id);
      if (b.act === "accept" && !got) throw fail(409, "Cette demande n'existe plus.");
      if (!["ask", "accept"].includes(b.act)) throw fail(400, "Action inconnue.");
      if (got) { unlink(u, o); u.friends.push(o.id); o.friends.push(u.id); } // demande dans les deux sens : c'est accepté
      else if (!db.asks.some((a) => a.from === u.id && a.to === o.id)) { limit("ask:" + u.id, 30, 36e5); db.asks.push({ from: u.id, to: o.id, at: Date.now() }); }
    },
    async post(u, b) {
      limit("post:" + u.id, 20, 36e5);
      const m = String(b.photo || "").match(/^data:image\/(?:jpeg|webp);base64,([A-Za-z0-9+/=]+)$/), buf = m && Buffer.from(m[1], "base64"), k = buf && kind(buf);
      if (!k) throw fail(400, "Cette image n'est pas lisible."); if (buf.length > MAX.photo) throw fail(413, "Cette photo est trop lourde.");
      if (db.posts.filter((p) => p.u === u.id).length >= MAX.posts) throw fail(409, `Tu as déjà ${MAX.posts} photos. Supprimes-en une pour en ajouter.`);
      const file = rid(18) + "." + k; await fs.promises.writeFile(path.join(PHOTOS, file), buf);
      const p = { id: rid(), u: u.id, at: Date.now(), text: text(b.text, 500), file, w: int(b.w, 1, 8000), h: int(b.h, 1, 8000), likes: [] };
      db.posts.push(p); return post(u, p);
    },
    like(u, b) {
      const p = db.posts.find((x) => x.id === b.id); if (!p || !seePost(u, p)) throw fail(404, "Photo introuvable.");
      p.likes = p.likes.filter((x) => x !== u.id); if (b.on) p.likes.push(u.id); return post(u, p);
    },
    unpost(u, b) { const p = db.posts.find((x) => x.id === b.id && x.u === u.id); if (!p) throw fail(404, "Photo introuvable."); dropPost(p); },
    group(u, b) {
      if (myGroups(u).length >= MAX.groups) throw fail(409, `${MAX.groups} groupes au plus.`);
      const k = ["cl", "ls", "cwls", "autre"].includes(b.kind) ? b.kind : "autre";
      if (k === "cl") {
        if (!u.fc) throw fail(409, "Ton personnage n'a pas de compagnie libre sur le Lodestone.");
        if (Object.values(db.groups).some((g) => g.fc === u.fc.id)) throw fail(409, "Ta compagnie libre a déjà un groupe : rejoins-le.", "exists");
      }
      const name = k === "cl" ? u.fc.name : text(b.name, 40); if (!name) throw fail(400, "Il faut un nom.");
      const g = { id: rid(), name, kind: k, fc: k === "cl" ? u.fc.id : "", info: text(b.info, 300), code: code(10), open: b.open !== false, members: { [u.id]: { role: "chef", at: Date.now() } } };
      db.groups[g.id] = g; return groupOut(g, u);
    },
    async join(u, b) {
      limit("join:" + u.id, 15, 6e5);
      let g;
      if (b.fc) { fill(u, await freshCharacter(u.id)); g = u.fc && Object.values(db.groups).find((x) => x.fc === u.fc.id); if (!g) throw fail(404, "Ta compagnie libre n'a pas encore de groupe.", "nogroup"); }
      else { const c = text(b.code, 20).toUpperCase().replace(/[^A-Z0-9]/g, ""); g = c.length === 10 && Object.values(db.groups).find((x) => x.code === c); if (!g) throw fail(404, "Aucun groupe avec ce code."); }
      if (g.banned?.includes(u.id)) throw fail(403, "Tu as été retiré de ce groupe. Vois avec ses chefs.");
      if (Object.keys(g.members).length >= MAX.members || myGroups(u).length >= MAX.groups) throw fail(409, "Il n'y a plus de place.");
      g.members[u.id] ||= { role: "membre", at: Date.now() }; return groupOut(g, u);
    },
    groupSet(u, b) {
      const g = group(b.g, u), me = g.members[u.id].role, o = b.id != null ? g.members[b.id] : null;
      if (b.act === "leave") return leaveGroup(g, u.id);
      if (!staff(g, u)) throw fail(403, "Seuls les chefs et officiers peuvent faire ça.");
      if (b.act === "edit") { if (g.kind !== "cl") g.name = text(b.name, 40) || g.name; g.info = text(b.info, 300); g.open = !!b.open; }
      else if (b.act === "code") g.code = code(10);
      else if (b.act === "kick") { if (!o || o.role === "chef" || (o.role === "officier" && me !== "chef")) throw fail(403, "Tu ne peux pas retirer cette personne."); (g.banned ||= []).push(String(b.id)); leaveGroup(g, String(b.id)); }
      else if (b.act === "role") {
        if (me !== "chef" || !o || String(b.id) === u.id || !["chef", "officier", "membre"].includes(b.role)) throw fail(403, "Seul le chef peut changer les rôles.");
        if (o.role === "chef") throw fail(403, "Cette personne est aussi chef."); o.role = b.role;
      } else throw fail(400, "Action inconnue.");
      return db.groups[g.id] ? groupOut(g, u) : null;
    },
    event(u, b) {
      if (b.id) { const [e, g] = event(b.id, u); if (e.by !== u.id && !staff(g, u)) throw fail(403, "Seuls son auteur et les officiers peuvent le modifier."); Object.assign(e, eventIn(b)); return eventOut(e, u); }
      const g = group(b.g, u); if (!g.open && !staff(g, u)) throw fail(403, "Dans ce groupe, seuls les chefs et officiers créent des événements.");
      limit("event:" + u.id, 30, 36e5);
      if (Object.values(db.events).filter((e) => e.g === g.id && !e.off && e.at > Date.now()).length >= MAX.events) throw fail(409, "Il y a déjà beaucoup d'événements prévus dans ce groupe.");
      const e = { id: rid(), g: g.id, by: u.id, ...eventIn(b), going: {} }; db.events[e.id] = e; return eventOut(e, u);
    },
    eventOff(u, b) { const [e, g] = event(b.id, u); if (e.by !== u.id && !staff(g, u)) throw fail(403, "Seuls son auteur et les officiers peuvent l'annuler."); e.off = !!b.off; return eventOut(e, u); },
    going(u, b) {
      const [e] = event(b.id, u); if (e.off) throw fail(409, "Cet événement est annulé."); if (e.at + e.min * 6e4 < Date.now()) throw fail(409, "Cet événement est passé.");
      if (!b.s) { delete e.going[u.id]; return eventOut(e, u); }
      if (!SAY.includes(b.s)) throw fail(400, "Réponse inconnue.");
      const old = e.going[u.id], role = ROLES.includes(b.role) ? b.role : "";
      // Changer de rôle ou revenir après un « non » remet en fin de liste ; changer de job ou de note, non
      e.going[u.id] = { s: b.s, role, job: text(b.job, 30), note: text(b.note, 120), at: old && old.s === b.s && old.role === role ? old.at : Date.now() }; return eventOut(e, u);
    },
  };

  const send = (res, status, data) => { res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": "*", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }); res.end(JSON.stringify(data ?? { ok: true })); };
  return async (req, res, url) => {
    const k = url.pathname.slice("/api/social/".length);
    if (req.method === "OPTIONS") { res.writeHead(204, { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, content-type", "Access-Control-Allow-Methods": "GET, POST", "Access-Control-Max-Age": "86400" }); return res.end(); }
    try {
      if (k === "status") return send(res, 200, { on: !why, why });
      if (why) throw fail(503, why, "off");
      if (req.method === "POST") {
        if (k === "start") return send(res, 200, claimStart(await body(req)));
        if (k === "verify") return send(res, 200, await claimCheck(await body(req)));
        const u = who(req); if (!Object.hasOwn(POST, k)) throw fail(404, "Inconnu"); limit("w:" + u.id, 120, 6e4);
        const b = await body(req, k === "post" ? MAX.photo * 1.4 : 20000), r = await POST[k](u, b, req); save(); return send(res, 200, r);
      }
      if (req.method !== "GET") throw fail(405, "Inconnu");
      const u = who(req), ph = k.match(/^photo\/([\w-]{10,40}\.(jpg|webp))$/);
      if (ph) {
        const p = db.posts.find((x) => x.file === ph[1]); if (!p || !seePost(u, p)) throw fail(404, "Photo introuvable.");
        const buf = await fs.promises.readFile(path.join(PHOTOS, p.file)).catch(() => { throw fail(404, "Photo introuvable."); });
        res.writeHead(200, { "Content-Type": ph[2] === "jpg" ? "image/jpeg" : "image/webp", "Access-Control-Allow-Origin": "*", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" }); return res.end(buf);
      }
      if (!Object.hasOwn(GET, k)) throw fail(404, "Inconnu");
      return send(res, 200, await GET[k](u, url.searchParams));
    } catch (e) { if (!e.status) console.error("social", k, e.message); if (!res.headersSent) send(res, e.status || 500, { error: tr(e.status ? e.message : "Erreur du serveur"), code: e.code }); }
  };
};
