// Lecture des modèles 3D dans les fichiers du jeu installé sur ce PC. Lecture seule : rien n'est jamais écrit dans le dossier du jeu.
// Format SqPack : un index (empreinte du chemin -> position) et des fichiers .dat découpés en blocs compressés.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), os = require("os");
const fsp = fs.promises;

const CRC = new Uint32Array(256);
for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xEDB88320 : c >>> 1; CRC[i] = c >>> 0; }
const crc = (s) => { let c = 0xFFFFFFFF; for (let i = 0; i < s.length; i++) c = CRC[(c ^ s.charCodeAt(i)) & 255] ^ (c >>> 8); return c >>> 0; };

// Où est le jeu : FFXIV_PATH, sinon le réglage de XIVLauncher, sinon les emplacements habituels
function gameDir() {
  const list = [process.env.FFXIV_PATH];
  try { list.push(fs.readFileSync(path.join(__dirname, "jeu.txt"), "utf8").replace(/^\uFEFF/, "").trim()); } catch { /* choisi à l'installation, sinon on cherche */ }
  try { list.push(JSON.parse(fs.readFileSync(path.join(os.homedir(), "AppData/Roaming/XIVLauncher/launcherConfigV3.json"), "utf8").replace(/^\uFEFF/, "")).GamePath); } catch { /* pas de XIVLauncher */ }
  const pf = "C:/Program Files (x86)/";
  list.push(pf + "SquareEnix/FINAL FANTASY XIV - A Realm Reborn", pf + "Steam/steamapps/common/FINAL FANTASY XIV Online", pf + "Steam/steamapps/common/FINAL FANTASY XIV - A Realm Reborn");
  // Les autres bibliothèques Steam
  try { for (const m of fs.readFileSync(pf + "Steam/steamapps/libraryfolders.vdf", "utf8").matchAll(/"path"\s+"([^"]+)"/g)) for (const n of ["FINAL FANTASY XIV Online", "FINAL FANTASY XIV - A Realm Reborn"]) list.push(path.join(m[1].replace(/\\\\/g, "\\"), "steamapps/common", n)); } catch { /* pas de Steam */ }
  for (const d of list) if (d) { const p = path.join(d, "game/sqpack/ffxiv"); if (fs.existsSync(path.join(p, "040000.win32.index"))) return p; }
  return null;
}
let ix = null; // { dir, stamp, map }
async function index() {
  const dir = ix?.dir || gameDir();
  if (!dir) throw Object.assign(new Error("Le jeu n'a pas été trouvé sur ce PC."), { status: 404 });
  const f = path.join(dir, "040000.win32.index"), stamp = (await fsp.stat(f)).mtimeMs;
  if (ix && ix.stamp === stamp) return ix;
  const b = await fsp.readFile(f), h = b.readUInt32LE(0x0c), off = b.readUInt32LE(h + 8), size = b.readUInt32LE(h + 12), map = new Map();
  for (let p = off; p < off + size; p += 16) map.set(b.readBigUInt64LE(p), b.readUInt32LE(p + 8));
  return (ix = { dir, stamp, map });
}
const keyOf = (p) => { const i = p.lastIndexOf("/"); return (BigInt(crc(p.slice(0, i))) << 32n) | BigInt(crc(p.slice(i + 1))); };

// Un bloc : 16 octets d'en-tête puis des données compressées (ou brutes si la taille vaut 32000)
function block(b, at) {
  const h = b.readUInt32LE(at), c = b.readUInt32LE(at + 8), u = b.readUInt32LE(at + 12);
  return c === 32000 ? b.subarray(at + h, at + h + u) : zlib.inflateRawSync(b.subarray(at + h, at + h + c));
}
async function readFile(p) {
  p = p.toLowerCase();
  const I = await index(), d = I.map.get(keyOf(p));
  if (d === undefined) return null;
  const fd = await fsp.open(path.join(I.dir, `040000.win32.dat${(d & 0xe) >>> 1}`), "r");
  try {
    const at = ((d & ~0xf) >>> 0) * 8, rd = async (o, n) => { const b = Buffer.alloc(n); const r = await fd.read(b, 0, n, o); return b.subarray(0, r.bytesRead); };
    let H = await rd(at, 128);
    const hs = H.readUInt32LE(0), type = H.readUInt32LE(4), raw = H.readUInt32LE(8);
    if (raw > 200e6 || hs > 4e6) throw new Error("Fichier illisible.");
    H = await rd(at, hs);
    if (type === 2) {
      const n = H.readUInt32LE(0x14), L = [];
      for (let i = 0; i < n; i++) L.push([H.readUInt32LE(0x18 + i * 8), H.readUInt16LE(0x1c + i * 8)]);
      const end = Math.max(0, ...L.map(([o, s]) => o + s)), B = await rd(at + hs, end);
      return Buffer.concat(L.map(([o]) => block(B, o)));
    }
    if (type === 4) {
      const n = H.readUInt32LE(0x14), lods = [];
      for (let i = 0; i < n; i++) { const q = 0x18 + i * 20; lods.push({ off: H.readUInt32LE(q), size: H.readUInt32LE(q + 4), first: H.readUInt32LE(q + 12), count: H.readUInt32LE(q + 16) }); }
      const last = lods[n - 1], B = await rd(at + hs, last.off + last.size), out = [B.subarray(0, lods[0].off)];
      let q = 0x18 + n * 20;
      for (const l of lods) { let o = l.off; for (let i = 0; i < l.count; i++, q += 2) { out.push(block(B, o)); o += H.readUInt16LE(q); } }
      return Buffer.concat(out);
    }
    if (type === 3) {
      // 11 morceaux : pile, données, puis pour chaque niveau de détail : sommets, arêtes, index
      const u32 = (o) => H.readUInt32LE(o), u16 = (o) => H.readUInt16LE(o);
      const offs = [], first = [], num = [], comp = [];
      for (let i = 0; i < 11; i++) { comp.push(u32(0x44 + i * 4)); offs.push(u32(0x70 + i * 4)); first.push(u16(0x9c + i * 2)); num.push(u16(0xb2 + i * 2)); }
      const sizesAt = 0xd0, end = Math.max(...offs.map((o, i) => o + comp[i])), B = await rd(at + hs, end), part = [];
      for (let i = 0; i < 11; i++) { let o = offs[i]; const L = []; for (let k = 0; k < num[i]; k++) { L.push(block(B, o)); o += u16(sizesAt + (first[i] + k) * 2); } part.push(Buffer.concat(L)); }
      const h = Buffer.alloc(0x44); h.writeUInt32LE(u32(0x14), 0); h.writeUInt32LE(part[0].length, 4); h.writeUInt32LE(part[1].length, 8);
      h.writeUInt16LE(u16(0xc8), 12); h.writeUInt16LE(u16(0xca), 14); h[64] = H[0xcc];
      const order = [part[0], part[1]]; let pos = 0x44 + part[0].length + part[1].length;
      for (let l = 0; l < 3; l++) {
        const v = part[2 + l], e = part[5 + l], x = part[8 + l];
        if (v.length) h.writeUInt32LE(pos, 16 + l * 4); h.writeUInt32LE(v.length, 40 + l * 4); order.push(v); pos += v.length;
        order.push(e); pos += e.length;
        if (x.length) h.writeUInt32LE(pos, 28 + l * 4); h.writeUInt32LE(x.length, 52 + l * 4); order.push(x); pos += x.length;
      }
      return Buffer.concat([h, ...order]);
    }
    return null;
  } finally { await fd.close(); }
}
const OK_PATH = /^chara\/[a-z0-9_\/-]+\.(mdl|mtrl|tex|imc|sklb|pap|avfx|atex)$/;
module.exports = { readFile, OK_PATH, status: async () => { await index(); return true; }, exists: async (p) => (await index()).map.has(keyOf(p)) };
