/* ---------- Animations des modèles du jeu : squelette (.sklb), mouvements (.pap) ----------
   Les deux contiennent un fichier Havok « binary tagfile » : des types décrits en tête, puis des objets. Lecture maison, aucune bibliothèque. */
function hkRead(u8) {
  const d = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), S = ["string", ""], T = [null], O = [null]; let p = 8;
  const pi = () => { let b = u8[p++], v = (b >> 1) & 63, k = 6; const s = b & 1; while (b & 128) { b = u8[p++]; v += (b & 127) * 2 ** k; k += 7; } return s ? -v : v; };
  const str = () => { const n = pi(); if (n <= 0) return n ? S[-n] : ""; const s = new TextDecoder().decode(u8.subarray(p, p + n)); p += n; S.push(s); return s; };
  const mem = (t) => (t.all ||= [...(t.parent ? mem(t.parent) : []), ...t.m]), by = (n) => T.find((t) => t && t.name === n);
  const bits = (n) => { const o = []; for (let i = 0; i < n; i++) o.push(u8[p + (i >> 3)] >> (i & 7) & 1); p += (n + 7) >> 3; return o; };
  const fl = (n) => { const o = new Float32Array(n); for (let i = 0; i < n; i++, p += 4) o[i] = d.getFloat32(p, true); return o; };
  const obj = (t) => { const M = mem(t), B = bits(M.length), o = { _: t.name }; M.forEach((m, i) => { if (B[i]) o[m.name] = val(m); }); return o; };
  const arr = (b, cls, n) => {
    if (b === 1) { const o = u8.slice(p, p + n); p += n; return o; }
    if (b === 2) { pi(); return Array.from({ length: n }, pi); }
    if (b === 3) return fl(n);
    if (b >= 4 && b <= 7) return Array.from({ length: n }, () => fl((b - 3) * 4));
    if (b === 8) return Array.from({ length: n }, () => ({ ref: pi() }));
    if (b === 10) return Array.from({ length: n }, str);
    if (b !== 9) throw new Error("Animation illisible.");
    // Liste de structures : rangée champ par champ
    const M = mem(by(cls)), B = bits(M.length), o = Array.from({ length: n }, () => ({}));
    M.forEach((m, i) => { if (!B[i]) return; const c = m.t & 0x30 ? Array.from({ length: n }, () => val(m)) : arr(m.t & 15, m.c, n); o.forEach((x, k) => { x[m.name] = c[k]; }); });
    return o;
  };
  const val = (m) => {
    const b = m.t & 15; if (m.t & 16) return arr(b, m.c, pi()); if (m.t & 32) return arr(b, m.c, m.n);
    return b === 1 ? u8[p++] : b === 2 ? pi() : b === 3 ? fl(1)[0] : b < 8 ? fl((b - 3) * 4) : b === 8 ? { ref: pi() } : b === 9 ? obj(by(m.c)) : str();
  };
  for (;;) {
    const k = pi();
    if (k === 1) { if (pi() !== 3) throw new Error("Animation d'un format inconnu."); }
    else if (k === 2) { const t = { name: str(), v: pi(), parent: T[pi()], m: [] }; for (let n = pi(); n--;) { const m = { name: str(), t: pi() }; if (m.t & 32) m.n = pi(); if ((m.t & 15) === 8 || (m.t & 15) === 9) m.c = str(); t.m.push(m); } T.push(t); }
    else if (k === 3 || k === 4) { const t = T[pi()], i = k === 4 ? O.push(null) - 1 : 0, o = obj(t); if (i) O[i] = o; }
    else break;
  }
  return O;
}

/* ----- Mouvement compressé en courbes (hkaSplineCompressedAnimation) ----- */
const HK_Q = [[4, 4], [5, 1], [6, 2], [3, 1], [2, 2], [16, 4]]; // taille et alignement d'une rotation selon sa compression
function hkQuat(d, p, t, o) {
  let v, sh, sg;
  if (t === 5) { for (let i = 0; i < 4; i++) o[i] = d.getFloat32(p + i * 4, true); return o; }
  if (t === 1) { const a = d.getUint32(p, true), b = d.getUint8(p + 4); v = [a & 4095, (a >>> 12) & 4095, (a >>> 24) | ((b & 15) << 8)].map((x) => (x - 2049) * 0.000345436); sh = (b >> 4) & 3; sg = (b >> 6) & 1; }
  else if (t === 2) { const a = d.getUint16(p, true), b = d.getUint16(p + 2, true), c = d.getUint16(p + 4, true); v = [a, b, c].map((x) => ((x & 32767) - 16383) * 0.000043161); sh = ((b >> 14) & 2) | (a >> 15); sg = c >> 15; }
  else if (t === 0) {
    const c = d.getUint32(p, true), R = 1 - ((c >>> 18) & 1023) / 1023 * (((c >>> 18) & 1023) / 1023), pt = c & 0x3FFFF; let phi = Math.floor(Math.sqrt(pt)), th = 0;
    if (phi > 0) { th = (Math.PI / 4) * (pt - phi * phi) / phi; phi *= Math.PI / 2 / 511; }
    const m = Math.sqrt(Math.max(0, 1 - R * R)); o[0] = Math.sin(phi) * Math.cos(th) * m; o[1] = Math.sin(phi) * Math.sin(th) * m; o[2] = Math.cos(phi) * m; o[3] = R;
    for (let i = 0; i < 4; i++) if (c >>> (28 + i) & 1) o[i] = -o[i]; return o;
  } else throw new Error("Rotation d'un format inconnu.");
  const w = Math.sqrt(Math.max(0, 1 - v[0] * v[0] - v[1] * v[1] - v[2] * v[2])); let k = 0;
  for (let i = 0; i < 4; i++) o[i] = i === sh ? (sg ? -w : w) : v[k++]; return o;
}
function hkSpline(A) {
  const u = A.data, d = new DataView(u.buffer, u.byteOffset, u.byteLength), n = A.numberOfTransformTracks, blocks = [];
  for (const B of A.blockOffsets) {
    let p = B + A.maskAndQuantizationSize; const tr = [], al = (k) => { p = B + Math.ceil((p - B) / k) * k; };
    const curve = () => { const c = d.getUint16(p, true) + 1, deg = d.getUint8(p + 2); p += 3; const kn = u.subarray(p, p + c + deg + 1); p += c + deg + 1; return { c, deg, kn }; };
    const vec = (m, q, def) => {
      const out = { v: [def, def, def] };
      if (m >> 4 & 7) {
        Object.assign(out, curve()); al(4); const lim = [];
        for (let i = 0; i < 3; i++) if (m >> (4 + i) & 1) { lim.push([i, d.getFloat32(p, true), d.getFloat32(p + 4, true)]); p += 8; } else if (m >> i & 1) { out.v[i] = d.getFloat32(p, true); p += 4; }
        const pts = out.pts = new Float32Array(out.c * 3); if (q) al(2);
        for (let k = 0; k < out.c; k++) { for (let i = 0; i < 3; i++) pts[k * 3 + i] = out.v[i]; for (const [i, a, b] of lim) { pts[k * 3 + i] = a + (b - a) * (q ? d.getUint16(p, true) / 65535 : u[p] / 255); p += q ? 2 : 1; } }
      } else for (let i = 0; i < 3; i++) if (m >> i & 1) { out.v[i] = d.getFloat32(p, true); p += 4; }
      al(4); return out;
    };
    const rot = (m, q) => {
      const out = { v: [0, 0, 0, 1] }, [sz, a] = HK_Q[q] || [];
      if (m & 0xF0) { Object.assign(out, curve()); al(a); const pts = out.pts = new Float32Array(out.c * 4), t = [0, 0, 0, 0]; for (let k = 0; k < out.c; k++, p += sz) { hkQuat(d, p, q, t); let s = 1; if (k && t[0] * pts[k * 4 - 4] + t[1] * pts[k * 4 - 3] + t[2] * pts[k * 4 - 2] + t[3] * pts[k * 4 - 1] < 0) s = -1; for (let i = 0; i < 4; i++) pts[k * 4 + i] = t[i] * s; } }
      else if (m & 15) { al(a); hkQuat(d, p, q, out.v); p += sz; }
      al(4); return out;
    };
    for (let i = 0; i < n; i++) { const m = u.subarray(B + i * 4, B + i * 4 + 4); tr.push([vec(m[1], m[0] & 3, 0), rot(m[2], m[0] >> 2 & 15), vec(m[3], m[0] >> 6, 1)]); }
    blocks.push(tr);
  }
  return { n, blocks, dur: A.duration, frames: A.numFrames, step: A.maxFramesPerBlock - 1, dt: A.frameDuration || A.duration / Math.max(1, A.numFrames - 1) };
}
// Valeur d'une courbe à l'instant f (en images)
function hkAt(C, f, w, out) {
  if (!C.pts) { for (let i = 0; i < w; i++) out[i] = C.v[i]; return out; }
  const { c, deg, kn, pts } = C; let s = deg; if (f >= kn[c]) s = c - 1; else while (s < c - 1 && f >= kn[s + 1]) s++;
  const D = []; for (let j = 0; j <= deg; j++) { const k = (s - deg + j) * w, x = []; for (let i = 0; i < w; i++) x.push(pts[k + i]); D.push(x); }
  for (let r = 1; r <= deg; r++) for (let j = deg; j >= r; j--) { const a = kn[j + s - deg], b = kn[j + 1 + s - r], t = b > a ? (Math.min(f, kn[c]) - a) / (b - a) : 0; for (let i = 0; i < w; i++) D[j][i] = D[j - 1][i] * (1 - t) + D[j][i] * t; }
  for (let i = 0; i < w; i++) out[i] = D[deg][i]; return out;
}

/* ----- Squelette et choix des mouvements ----- */
const MA_CLIPS = [[/^cbnm_id0$/, "Au repos"], [/^cbnm_idact1$/, "Petit geste"], [/^cbnm_idact2$/, "Petit geste 2"], [/^cbnm_idact3$/, "Petit geste 3"], [/^cbnm_mt_event_2lp$|^cbnm_sp_a_2lp$/, "Action spéciale"], [/^cbnm_sp_b_2lp$/, "Action spéciale 2"], [/^cbnm_01f_lp0$/, "Marche"], [/^cbnm_02f_lp0$/, "Course"], [/^cbnm_fmt_id0$/, "En vol, sur place"], [/^cbnm_fmt_02f_lp0$/, "En vol"], [/^cbnm_fmt_glide_lp$/, "Vol plané"], [/^cbnm_swu_02f_lp0$/, "Nage"]];
const maTrs = (t, r, s) => { const [x, y, z, w] = r; return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]; };
// a × b, pour des matrices sans perspective
function maMul(a, b, o, k = 0) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[k + c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; }
function maInv(m) {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = m, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, t = 1 / (a * A + b * B + c * C || 1e-9);
  const o = [A * t, (c * h - b * i) * t, (b * f - c * e) * t, 0, B * t, (a * i - c * g) * t, (c * d - a * f) * t, 0, C * t, (b * g - a * h) * t, (a * e - b * d) * t, 0, 0, 0, 0, 1];
  for (let r = 0; r < 3; r++) o[12 + r] = -(o[r] * x + o[4 + r] * y + o[8 + r] * z); return o;
}
const maHavok = (b) => { const u = new Uint8Array(b); for (let i = 0; i < Math.min(u.length - 8, 65536); i++) if (u[i] === 0x1E && u[i + 1] === 0x0D && u[i + 2] === 0xB0 && u[i + 3] === 0xCA) return hkRead(u.slice(i)); throw new Error("Animation illisible."); };
async function maRig(dir) {
  const k = dir.split("/").pop(), b = await m3File(`${dir}/skeleton/base/b0001/skl_${k}b0001.sklb`); if (!b) return null;
  const s = maHavok(b).find((o) => o?._ === "hkaSkeleton"), ref = s.referencePose, n = ref.length, G = [];
  for (let i = 0; i < n; i++) { const r = ref[i], L = maTrs(r, r.subarray(4, 8), r.subarray(8, 11)), p = s.parentIndices[i]; G.push(p >= 0 ? maMul(G[p], L, []) : L); }
  const rig = { n, names: s.bones.map((x) => x.name), par: s.parentIndices, ref, inv: G.map(maInv), clips: [], mats: new Float32Array((n + 1) * 16), G: new Float32Array(n * 16) };
  rig.mats.set(M3_ID(), n * 16);
  // Les mouvements : ceux de la monture d'abord, puis ceux de la créature
  const seen = new Set();
  for (const f of ["mount", "idle", "monster"]) {
    const x = await m3File(`${dir}/animation/a0001/bt_common/resident/${f}.pap`); if (!x) continue;
    const d = new DataView(x), at = d.getUint32(14, true); let O = null;
    for (let i = 0; i < d.getUint16(8, true); i++) {
      const name = m3Str(d, at + i * 40), h = d.getInt16(at + i * 40 + 34, true), lab = MA_CLIPS.find(([r]) => r.test(name))?.[1]; if (!lab || seen.has(lab) || h < 0) continue;
      O ||= maHavok(x); const C = O.find((o) => o?._ === "hkaAnimationContainer"), B = O[C.bindings[h]?.ref], A = B && O[B.animation?.ref]; if (!A?.data || B.blendHint) continue;
      seen.add(lab); rig.clips.push({ label: lab, src: A, map: B.transformTrackToBoneIndices || Array.from({ length: A.numberOfTransformTracks }, (_, j) => j) });
    }
  }
  rig.clips.sort((a, b2) => MA_CLIPS.findIndex((c) => c[1] === a.label) - MA_CLIPS.findIndex((c) => c[1] === b2.label));
  return rig;
}
// Pose du squelette à l'instant t ; mix : mélange avec la pose précédente (0 à 1) pour passer d'un mouvement à l'autre
function maPose(rig, clip, t, mix = 1) {
  const n = rig.n, P = new Float32Array(n * 10), q = [0, 0, 0, 1], v = [0, 0, 0];
  for (let i = 0; i < n; i++) { const r = rig.ref[i]; P.set([r[0], r[1], r[2], r[4], r[5], r[6], r[7], r[8], r[9], r[10]], i * 10); }
  if (clip) {
    const A = clip.a ||= hkSpline(clip.src), f = Math.min(A.frames - 1, (A.dur ? t % A.dur : 0) / A.dt), b = Math.min(A.blocks.length - 1, Math.floor(f / A.step)), g = f - b * A.step, tr = A.blocks[b];
    for (let i = 0; i < A.n; i++) { const k = clip.map[i] * 10; if (!(k >= 0 && k < P.length)) continue; const [T, R, S] = tr[i]; P.set(hkAt(T, g, 3, v), k); hkAt(R, g, 4, q); const l = Math.hypot(...q) || 1; P[k + 3] = q[0] / l; P[k + 4] = q[1] / l; P[k + 5] = q[2] / l; P[k + 6] = q[3] / l; P.set(hkAt(S, g, 3, v), k + 7); }
  }
  if (mix < 1 && rig.from) for (let i = 0; i < n; i++) {
    const k = i * 10, F = rig.from, s = F[k + 3] * P[k + 3] + F[k + 4] * P[k + 4] + F[k + 5] * P[k + 5] + F[k + 6] * P[k + 6] < 0 ? -1 : 1;
    for (let j = 0; j < 10; j++) P[k + j] = F[k + j] * (1 - mix) * (j > 2 && j < 7 ? s : 1) + P[k + j] * mix;
    const l = Math.hypot(P[k + 3], P[k + 4], P[k + 5], P[k + 6]) || 1; for (let j = 3; j < 7; j++) P[k + j] /= l;
  }
  rig.P = P; const G = rig.G;
  for (let i = 0; i < n; i++) {
    const k = i * 10, L = maTrs(P.subarray(k, k + 3), P.subarray(k + 3, k + 7), P.subarray(k + 7, k + 10)), p = rig.par[i];
    if (p >= 0) maMul(G.subarray(p * 16, p * 16 + 16), L, G, i * 16); else G.set(L, i * 16);
    maMul(G.subarray(i * 16, i * 16 + 16), rig.inv[i], rig.mats, i * 16);
  }
}
// Place occupée pendant le mouvement, pour cadrer sans couper une aile
function maBox(rig, clip, meshes) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], A = clip && (clip.a ||= hkSpline(clip.src)), k = A?.dur ? 6 : 1;
  for (let s = 0; s < k; s++) {
    maPose(rig, clip, A ? A.dur * s / k : 0); const M = rig.mats;
    for (const m of meshes) { const st = Math.max(1, Math.floor(m.pos.length / 3 / 260)); for (let v = 0; v < m.pos.length / 3; v += st) for (let r = 0; r < 3; r++) { let x = m.jt ? 0 : m.pos[v * 3 + r]; if (m.jt) for (let j = 0; j < 8; j++) { const w = m.wt[v * 8 + j]; if (w) { const o = m.jt[v * 8 + j] * 16; x += w * (M[o + r] * m.pos[v * 3] + M[o + 4 + r] * m.pos[v * 3 + 1] + M[o + 8 + r] * m.pos[v * 3 + 2] + M[o + 12 + r]); } } if (x < lo[r]) lo[r] = x; if (x > hi[r]) hi[r] = x; } }
  }
  return [lo, hi];
}
