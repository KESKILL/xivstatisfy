/* ---------- Effets de lumière des armes (.avfx) : lecture et affichage ----------
   Un effet = une ligne de temps qui lance des émetteurs, qui créent des particules (coques lumineuses, éclats, anneaux).
   Sens des champs : VFXEditor (0ceal0t, licence MIT). Écrit pour l'appli ; les particules rares (lignes, rubans) sont ignorées. */
const FX_LEAF = new Set(["Keys", "VDrw", "VIdx", "VEmt", "VNum", "Tex", "TLst", "Clip", "Cols", "Frms", "MdNo"]);
function fxTree(buf) {
  const d = new DataView(buf), tag = (p) => { let s = ""; for (let i = 3; i >= 0; i--) { const c = d.getUint8(p + i); if (c) s += String.fromCharCode(c); } return s; };
  const ok = (a, e) => { let q = a; while (q + 8 <= e) { const s = d.getUint32(q + 4, true); if (!/^[A-Za-z][A-Za-z0-9_]{0,3}$/.test(tag(q)) || q + 8 + s > e) return false; q += 8 + ((s + 3) & ~3); } return q > a && q >= e - 3; };
  const walk = (p, e) => {
    const o = []; o.get = (k) => { for (const x of o) if (x[0] === k) return x[1]; }; o.all = (k) => o.filter((x) => x[0] === k).map((x) => x[1]);
    o.i = (k, v = 0) => { const x = o.get(k); return x instanceof DataView ? (x.byteLength >= 4 ? x.getInt32(0, true) : x.byteLength ? x.getInt8(0) : v) : v; };
    o.f = (k, v = 0) => { const x = o.get(k); return x instanceof DataView && x.byteLength >= 4 ? x.getFloat32(0, true) : v; };
    for (; p + 8 <= e;) { const t = tag(p), s = d.getUint32(p + 4, true), a = p + 8; o.push([t, s >= 8 && !FX_LEAF.has(t) && ok(a, a + s) ? walk(a, a + s) : s || FX_LEAF.has(t) ? new DataView(buf, a, s) : walk(a, a)]); p = a + ((s + 3) & ~3); }
    return o;
  };
  return walk(0, buf.byteLength).get("AVFX");
}
// Courbe : clés [image, type, X, Y, Z] ; type 0 = courbe douce, 1 = droite, 2 = marche
function fxCurve(n) {
  const K = n?.get?.("Keys"); if (!K?.byteLength) return null; const k = [];
  for (let q = 0; q + 16 <= K.byteLength; q += 16) k.push([K.getInt16(q, true), K.getInt16(q + 2, true), K.getFloat32(q + 4, true), K.getFloat32(q + 8, true), K.getFloat32(q + 12, true)]);
  return { k, pre: n.i("BvPr"), post: n.i("BvPo"), ran: n.i("RanT") };
}
function fxAt(c, f, def) {
  if (!c) return def; const k = c.k, n = k.length; if (n === 1) return k[0][4];
  const a = k[0], z = k[n - 1], len = z[0] - a[0]; let add = 0;
  if (f < a[0] || f > z[0]) { const m = f < a[0] ? c.pre : c.post; if (m < 1 || len <= 0) return f < a[0] ? a[4] : z[4]; const l = Math.floor((f - a[0]) / len); f -= l * len; if (m === 2) add = (z[4] - a[4]) * l; }
  let i = 0; while (i < n - 2 && k[i + 1][0] < f) i++;
  const p = k[i], q = k[i + 1], w = q[0] - p[0], t = w > 0 ? (f - p[0]) / w : 1; if (q[1] === 1) return add + p[4] + (q[4] - p[4]) * t; if (q[1] === 2) return add + (f >= q[0] ? q[4] : p[4]);
  let u = p[2] * (q[4] - p[4]), v = q[3] * (q[4] - p[4]);
  if (i) { const o = k[i - 1]; u = (p[3] * (p[4] - o[4]) + u) * w / (q[0] - o[0] || 1); } if (i + 2 < n) { const o = k[i + 2]; v = (v + q[2] * (o[4] - q[4])) * w / (o[0] - p[0] || 1); }
  const t2 = t * t, t3 = t2 * t; return add + (2 * t3 - 3 * t2 + 1) * p[4] + (t3 - 2 * t2 + t) * u + (3 * t2 - 2 * t3) * q[4] + (t3 - t2) * v;
}
function fxRgb(c, f) {
  if (!c) return [1, 1, 1]; const k = c.k, n = k.length; if (n === 1) return k[0].slice(2);
  const a = k[0], z = k[n - 1], len = z[0] - a[0]; if (len > 0 && c.post === 1 && f > z[0]) f = a[0] + (f - a[0]) % len; if (f <= a[0]) return a.slice(2); if (f >= z[0]) return z.slice(2);
  let i = 0; while (i < n - 2 && k[i + 1][0] < f) i++; const p = k[i], q = k[i + 1], t = q[1] === 2 ? 0 : (f - p[0]) / (q[0] - p[0] || 1); return [2, 3, 4].map((j) => p[j] + (q[j] - p[j]) * t);
}
// Hasard propre à une particule : toujours le même pour un même champ
const fxRnd = (seed, k) => { const x = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const fxSpread = (c, seed, k, f) => { if (!c) return 0; const v = fxAt(c, f, 0), r = fxRnd(seed, k); return v * (c.ran % 3 === 1 ? r : c.ran % 3 === 2 ? -r : r * 2 - 1); };
const FX_LINK = { 1: [[1, 0], [2, 0]], 2: [[1, 0]], 3: [[2, 0]], 4: [[0, 1], [2, 1]], 5: [[0, 1]], 6: [[2, 1]], 7: [[0, 2], [1, 2]], 8: [[0, 2]], 9: [[1, 2]] };
function fxVec(n) {
  const c = "XYZ".split("").map((k) => fxCurve(n?.get?.(k))), r = "XYZ".split("").map((k) => fxCurve(n?.get?.(k + "R"))), L = FX_LINK[n?.i?.("ACT")] || [];
  return (f, seed, def, id) => { const v = c.map((x, i) => fxAt(x, f, def) + fxSpread(r[i], seed, id + i, f)); for (const [a, b] of L) v[a] = v[b]; return v; };
}
function fxCol(n) {
  const g = (k) => fxCurve(n?.get?.(k)), C = { rgb: g("RGB"), a: g("A"), s: ["SclR", "SclG", "SclB", "SclA"].map(g), r: ["RanR", "RanG", "RanB", "RanA"].map(g), b: g("Bri"), rb: g("RBri") };
  return (f, seed) => { const v = [...fxRgb(C.rgb, f), fxAt(C.a, f, 1)].map((x, i) => Math.max(0, x * fxAt(C.s[i], f, 1) + fxSpread(C.r[i], seed, 40 + i, f))), b = Math.max(0, fxAt(C.b, f, 1) + fxSpread(C.rb, seed, 45, f)); return [v[0] * b, v[1] * b, v[2] * b, v[3]]; };
}
const FX_ORDER = ["XYZ", "YZX", "ZXY", "XZY", "YXZ", "ZYX"];
const fxI = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function fxRot(a, x) { const c = Math.cos(x), s = Math.sin(x); return a === "X" ? [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1] : a === "Y" ? [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1] : [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
const fxMul = (a, b) => maMul(a, b, []);
function fxMat(t, r, s, ord) { let m = fxI(); for (const k of FX_ORDER[ord] || "ZXY") { const x = r["XYZ".indexOf(k)]; if (x) m = fxMul(fxRot(k, x), m); } for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) m[c * 4 + i] *= s[c]; m[12] = t[0]; m[13] = t[1]; m[14] = t[2]; return m; }
const fxLen = (m, c) => Math.hypot(m[c * 4], m[c * 4 + 1], m[c * 4 + 2]);
// Ce que l'enfant garde du parent : taille, rotation, position
function fxKeep(m, s, r, p) { m = m.slice(); for (let c = 0; c < 3; c++) { const l = fxLen(m, c) || 1; for (let i = 0; i < 3; i++) m[c * 4 + i] = r ? (s ? m[c * 4 + i] : m[c * 4 + i] / l) : +(i === c) * (s ? l : 1); } if (!p) m[12] = m[13] = m[14] = 0; return m; }

const FX_VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec4 aU; layout(location=3) in vec4 aW; layout(location=4) in vec3 aN;
uniform mat4 uV,uM; uniform vec4 uDisc; uniform vec3 uHi; uniform float uPush; uniform vec4 uS[5]; uniform vec4 uO[5]; uniform vec4 uCell; uniform bool uRing;
out vec4 vC; out vec2 vT[5]; out vec3 vN; out vec3 vP; out vec2 vQ;
vec2 st(int k){ return k==0?aU.xy:k==1?aU.zw:k==2?aW.xy:aW.zw; }
void main(){ vec3 p=aP; if(uRing){ float a=aP.x*uDisc.x,r=uDisc.y+aP.y*uDisc.z; p=vec3(sin(a)*r,mix(uHi.x,uHi.y,aP.y),cos(a)*r); }
  vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=mat3(uM)*aN; vC=aC; vQ=aU.xy;
  for(int i=0;i<5;i++){ vec2 u=(st(int(uO[i].z))-.5)*uS[i].xy; u=vec2(u.x*uS[i].z-u.y*uS[i].w,u.x*uS[i].w+u.y*uS[i].z)+.5+uO[i].xy; vT[i]=uCell.z>0.?uCell.xy+u*uCell.zw:u; }
  gl_Position=uV*w; gl_Position.z-=uPush*gl_Position.w*.02; }`;
const FX_FS = `#version 300 es
precision highp float; in vec4 vC; in vec2 vT[5]; in vec3 vN; in vec3 vP; in vec2 vQ; uniform bool uSoft; out vec4 o;
uniform sampler2D uT0,uT1,uT2,uT3,uTD; uniform ivec4 uOn,uA,uB,uC2; uniform vec4 uCol,uCb,uCe,uDis; uniform float uDp; uniform bool uTd; uniform float uFr; uniform int uMode; uniform vec3 uEye; uniform float uNear;
vec4 g(sampler2D s,vec2 u,int c){ vec4 t=texture(s,u); if(c==1) t.a*=max(t.r,max(t.g,t.b)); return t; }
vec4 mixc(vec4 c,vec4 t,int a,int b){ vec3 r=a==1?c.rgb+t.rgb:a==2?c.rgb-t.rgb:a==3?max(c.rgb,t.rgb):a==4?min(c.rgb,t.rgb):c.rgb*t.rgb; float l=b==1?max(c.a,t.a):b==2?min(c.a,t.a):b==3?c.a:c.a*t.a; return vec4(max(r,0.),l); }
void main(){ vec2 d=vec2(0.); if(uTd) d=(texture(uTD,vT[4]).rg*2.-1.)*uDp;
  vec4 c=vec4(1.); if(uOn.x==1) c=g(uT0,vT[0]+d*uDis.x,uC2.x); if(uOn.y==1) c=mixc(c,g(uT1,vT[1]+d*uDis.y,uC2.y),uA.y,uB.y); if(uOn.z==1) c=mixc(c,g(uT2,vT[2]+d*uDis.z,uC2.z),uA.z,uB.z); if(uOn.w==1) c=mixc(c,g(uT3,vT[3]+d*uDis.w,uC2.w),uA.w,uB.w);
  c*=vC*uCol; if(uFr>=0.){ float n=abs(dot(normalize(vN+1e-6),normalize(uEye-vP))); c*=mix(uCb,uCe,pow(clamp(FRES,0.,1.),max(uFr,.01))); }
  float a=clamp(c.a,0.,1.)*smoothstep(uNear*.35,uNear*.8,distance(uEye,vP)); if(uSoft){ vec2 q=min(vQ,1.-vQ); a*=smoothstep(0.,.14,min(q.x,q.y)); } vec3 r=max(c.rgb,0.);
  if(uMode==1||uMode==9){ o=vec4(mix(vec3(1.),min(r,1.),a),1.); return; }
  r=r/(1.+max(r.r,max(r.g,r.b))*.7); r*=a; if(uMode==0) o=vec4(min(r,1.),a); else o=vec4(r,min(1.,max(r.r,max(r.g,r.b)))); if(max(o.a,max(o.r,max(o.g,o.b)))<.003) discard; }`;

/* ----- Préparer un effet pour la carte graphique ----- */
function fxGpu(V) {
  if (V.fxGpu) return V.fxGpu; const gl = V.gl, sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, FX_VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FX_FS.replace("FRES", "n"))); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}, G = V.fxGpu = { p, u: (k) => (k in U ? U[k] : (U[k] = gl.getUniformLocation(p, k))) };
  // Sommets : position, couleur, 4 coordonnées de texture, normale (18 nombres)
  G.vao = (v, idx) => { const a = gl.createVertexArray(), b = gl.createBuffer(), e = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); let o = 0; [3, 4, 4, 4, 3].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 72, o); o += n * 4; }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: idx.length, free: () => { gl.deleteVertexArray(a); gl.deleteBuffer(b); gl.deleteBuffer(e); } }; };
  const pt = (x, y, z, u, v) => [x, y, z, 1, 1, 1, 1, u, v, u, v, u, v, u, v, 0, 0, 1];
  G.quad = G.vao([...pt(-.5, -.5, 0, 0, 1), ...pt(.5, -.5, 0, 1, 1), ...pt(.5, .5, 0, 1, 0), ...pt(-.5, .5, 0, 0, 0)], new Uint16Array([0, 1, 2, 0, 2, 3]));
  const r = [], ri = []; for (let i = 0; i <= 72; i++) { r.push(...pt(i / 72, 0, 0, i / 72, 1), ...pt(i / 72, 1, 0, i / 72, 0)); if (i < 72) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } G.ring = G.vao(r, new Uint16Array(ri));
  return G;
}
async function fxLoad(V, path, at, elems = []) {
  // Où l'effet s'accroche sur l'arme : un point du modèle, relié à un os
  const dir = path.match(/^chara\/weapon\/\w+/)?.[0], rig = dir && await maRig(dir).catch(() => null), spot = (id) => { const e = elems.find((x) => x.id === id); if (!e) return fxI(); const b = rig ? rig.names.indexOf(e.bone) : -1; return fxMul(b >= 0 ? maInv(rig.inv[b]) : fxI(), fxMat(e.at, [0, 0, 0], [1, 1, 1], 2)); };
  const b = await m3File(path); if (!b) return null; const A = fxTree(b), G = fxGpu(V), free = [], tex = await Promise.all(A.all("Tex").map(async (x) => { let p = ""; for (let i = 0; i < x.byteLength; i++) { const c = x.getUint8(i); if (c) p += String.fromCharCode(c); } const f = await m3File(p).catch(() => null); return f ? V.tex(f).t : null; }));
  const models = A.all("Modl").map((m) => {
    const D = m.get("VDrw"), I = m.get("VIdx"); if (!D?.byteLength || !I?.byteLength) return null; const n = Math.floor(D.byteLength / 36), v = [], pts = [];
    for (let i = 0; i < n; i++) { const q = i * 36, h = (o) => m3Half(D.getUint16(q + o, true)), N = [8, 9, 10].map((o) => (D.getUint8(q + o) - 128) / 127); v.push(h(0), h(2), h(4), ...[16, 17, 18, 19].map((o) => D.getUint8(q + o) / 255), ...[20, 22, 24, 26, 28, 30, 32, 34].map((o) => h(o) + 0.5), ...N); pts.push([h(0), h(2), h(4), ...N]); }
    const g = G.vao(v, new Uint16Array(I.buffer.slice(I.byteOffset, I.byteOffset + (I.byteLength & ~1)))); free.push(g.free); return { ...g, pts };
  });
  const P = A.all("Ptcl").map((n) => fxParticle(n, tex)), E = A.all("Emit").map(fxEmitter), T = A.all("TmLn"), S = A.get("Schd")?.all("Item").pop(), t0 = T[S ? fxItems(S, "bEna")[0]?.TlNo ?? 0 : 0], B = A.all("Bind").map((x) => { const p = x.get("PrpS"); return p?.i ? fxMul(spot(p.i("BPID")), fxMat(fxVec(p.get("Pos"))(0, 1, 0, 0), [0, 0, 0], [1, 1, 1], 2)) : fxI(); }), F = { V, G, B, P, E, models, at: at || [0, 0, 0], items: fxItems(t0?.all("Item").pop(), "bEna").filter((x) => x.bEna !== 0 && x.EmNo >= 0), loop: [t0?.i("LpSt") || 0, t0?.i("LpEd") || 0], t: 0, acc: 0, em: [], pt: [], seed: 1 };
  F.end = () => { free.forEach((f) => f()); }; for (let i = 0; i < 75; i++) fxStep(F); return F; // l'effet est déjà lancé quand on l'ouvre
}
// Suite de champs à plat, un nouvel élément à chaque « début »
function fxItems(n, start) { const o = []; let c = null; for (const [k, v] of n || []) { if (k === start) o.push((c = {})); if (c && v instanceof DataView) c[k] = v.byteLength >= 4 ? v.getInt32(0, true) : v.byteLength ? v.getInt8(0) : 0; } return o; }
function fxParticle(n, tex) {
  const g = (k) => fxCurve(n.get(k)), D = n.get("Data"), dc = (k) => fxCurve(D?.get?.(k)), S = n.i("bSCt") ? n.get("Smpl") : null;
  const TC = ["TC1", "TC2", "TC3", "TC4"].map((k) => { const x = n.get(k); if (!x?.i || !x.i("bEna")) return null; const L = x.get("TLst"), i = L?.byteLength ? L.getInt8(0) : x.i("TxNo", -1), num = fxCurve(x.get("TxN")); return tex[i] ? { t: tex[i], num, list: L?.byteLength > 1 && num ? Array.from({ length: L.byteLength }, (_, j) => tex[L.getInt8(j)]) : null, set: x.i("UvSN"), a: x.i("TCCT"), b: x.i("TCAT"), c: x.i("bC2A") ? 1 : 0, wu: x.i("TBUT"), wv: x.i("TBVT") } : null; });
  const X = n.get("TD"), td = X?.i && X.i("bEna") && tex[X.i("TxNo", -1)] ? { t: tex[X.i("TxNo")], set: X.i("UvSN"), wu: X.i("TBUT"), wv: X.i("TBVT"), pow: fxCurve(X.get("DPow")), on: [1, 2, 3, 4].map((k) => +!!X.i("bT" + k)) } : null;
  const UV = n.all("UvSt").map((u) => ({ s: fxVec(u.get("Scl")), o: fxVec(u.get("Scr")), r: fxCurve(u.get("Rot")), rr: fxCurve(u.get("RotR")) }));
  const M = D?.get?.("MdNo"), mdl = n.i("PrVT") === 13 ? D?.i("MNO") : M?.byteLength ? M.getInt8(0) : 0;
  return {
    type: n.i("PrVT"), base: n.i("RBDT"), ord: n.i("RoOT", 2), mode: n.i("RMT"), pri: n.i("DwPr"), push: n.f("DpOf"), depth: n.i("DsDt", 1), life: n.get("Life")?.f?.("Val", -1) ?? -1, lifeR: n.get("Life")?.f?.("ValR") || 0, loop: [n.i("LpSt"), n.i("LpEd")],
    scl: fxVec(n.get("Scl")), rot: fxVec(n.get("Rot")), pos: fxVec(n.get("Pos")), col: fxCol(n.get("Col")), vr: ["VRX", "VRY", "VRZ"].map((k) => [g(k), g(k + "R")]), gra: g("Gra"), air: g("ARs"), TC, td, UV, mdl,
    fr: n.i("PrVT") === 5 && D?.i("FrsT") === 1 ? { e: dc("FrC"), a: fxCol(D.get("ColB")), b: fxCol(D.get("ColE")) } : null,
    disc: n.i("PrVT") === 12 ? ["Ang", "RB", "RE", "WB", "WE", "HBI", "HEI", "HBO", "HEO"].map(dc) : null,
    S: S && { cnt: S.i("CCnt"), area: [S.f("CrAX"), S.f("CrAY"), S.f("CrAZ")], air: [S.f("CAX", 1), S.f("CAY", 1), S.f("CAZ", 1)], gra: [S.f("CGX"), S.f("CGY"), S.f("CGZ")], a: [S.f("SBX"), S.f("SBY")], b: [S.f("SEX"), S.f("SEY")], pow: S.f("SC", 1), rx: [S.f("SRX0", 1), S.f("SRX1", 1)], ry: [S.f("SRY0", 1), S.f("SRY1", 1)], link: S.i("bSRL"), r0: S.f("RIZ"), ra: S.f("RAZ"), rb: S.f("RBZ"), rv: S.f("RVZ"), v: [S.f("VMin"), S.f("VMax")], u: Math.max(1, S.i("UvCU")), w: Math.max(1, S.i("UvCV")), iv: S.i("UvIv"), nr: S.i("UvNR"), mdl: S.i("IJMN", -1), every: Math.max(1, S.i("Scream")), n: Math.max(1, S.i("CrIC")), life: Math.max(1, S.i("CrIL")), lr: S.i("CrLR"), again: S.i("bCrN"), cols: S.get("Cols"), fr: S.get("Frms") },
  };
}
function fxEmitter(n) {
  const g = (k) => fxCurve(n.get(k)), D = n.get("Data"), a = fxItems(n.all("ItPr").pop(), "bEnb"), b = fxItems(n.all("ItEm").pop(), "bEnb").slice(a.length);
  return { type: n.i("EVT"), base: n.i("RBDT"), ord: n.i("ROT", 2), life: n.get("Life")?.f?.("Val", -1) ?? -1, loop: [n.i("LpSt"), n.i("LpEd")], max: n.i("ClCn", 30) || 30, cnt: g("CrC"), cntR: g("CrCR"), every: g("Scream"), everyR: g("CrIR"), pos: fxVec(n.get("Pos")), rot: fxVec(n.get("Rot")), scl: fxVec(n.get("Scl")), col: fxCol(n.get("Col")), rad: fxCurve(D?.get?.("Rads") || D?.get?.("Rad")), len: fxCurve(D?.get?.("Len")), inj: fxCurve(D?.get?.("IjS")), injR: fxCurve(D?.get?.("IjSR")), mdl: D?.i?.("MdNo", -1) ?? -1, items: [...a.map((x) => ({ ...x, em: false })), ...b.map((x) => ({ ...x, em: true }))].filter((x) => x.bEnb !== 0 && x.TgtB !== -1) };
}

/* ----- Une image de l'effet (30 par seconde) ----- */
const fxAge = (x, L) => (L[1] > L[0] && L[1] > 0 && x > L[1] ? L[0] + (x - L[0]) % (L[1] - L[0]) : x);
const fxParent = (x) => { if (x.fix) return x.fix; if (!x.par) return fxI(); return fxKeep(x.par.m, x.it.ICbS, x.it.ICbR, x.it.ICbP); };
function fxNew(F, par, it, list, def, pos, vel) {
  const seed = (F.seed = (F.seed * 16807 + 11) % 2147483647) / 1000, fz = it && [0, 1, 3, 5].includes(it.PICd) && it.CrTm !== 1;
  const x = { d: def, par, it, seed, age: 0, off: pos || [0, 0, 0], vel: vel || [0, 0, 0], life: it?.bOvr && it.OvrV ? it.OvrV + (Math.random() * 2 - 1) * (it.OvrR || 0) : def.life < 0 ? -1 : def.life + (Math.random() * 2 - 1) * (def.lifeR || 0), made: [], next: [], sub: def.S ? [] : null, tick: 0, made0: 0 };
  if (fz && par) x.fix = fxKeep(par.m, it.ICbS, it.ICbR, it.ICbP); list.push(x); return x;
}
function fxStep(F) {
  const T = F.t;
  for (const i of F.items) if (i.StTm === T && F.E[i.EmNo]) { const e = fxNew(F, null, null, F.em, F.E[i.EmNo]); e.stop = i.EdTm; e.fix = F.B[i.BdNo] || fxI(); }
  F.t++; if (F.loop[1] > F.loop[0] && F.t > F.loop[1]) F.t = F.loop[0];
  for (const e of F.em) {
    const D = e.d, f = fxAge(e.age, D.loop); if (e.par?.dead) { e.dead = true; continue; }
    e.m = fxMul(fxParent(e), fxMat(D.pos(f, e.seed, 0, 1).map((v, i) => v + e.off[i]), D.rot(f, e.seed, 0, 4), D.scl(f, e.seed, 1, 7), D.ord)); e.c = D.col(f, e.seed);
    D.items.forEach((it, k) => {
      const wait = (it.GenD || 0) + (it.StFr || 0); e.next[k] ??= wait; if (e.age < e.next[k] || (it.CrTm > 0 && (e.made[k] || 0) >= it.CrTm)) return;
      e.next[k] = e.age + Math.max(1, Math.round(fxAt(D.every, f, 30) + fxSpread(D.everyR, Math.random() * 99, 60, f))); e.made[k] = (e.made[k] || 0) + 1; if (Math.random() * 100 >= (it.CrPr ?? 100)) return;
      const list = it.em ? F.em : F.pt, def = it.em ? F.E[it.TgtB] : F.P[it.TgtB]; if (!def) return; const n = Math.min(40, Math.max(1, Math.round(fxAt(D.cnt, f, 1) + fxSpread(D.cntR, Math.random() * 99, 61, f))) * Math.max(1, it.CrCn || 1));
      for (let j = 0; j < n; j++) { if (list.length > 400 || (it.CrTm !== 1 && list.filter((x) => x.par === e && x.it === it).length >= D.max)) break; const [p, v] = fxBirth(F, D, f, e); fxNew(F, e, it, list, def, p, v); }
    });
    e.age++; if ((e.life >= 0 && e.age > e.life) || (e.stop > 0 && F.t > e.stop)) e.dead = true;
  }
  for (const p of F.pt) {
    p.age++; if (p.life >= 0 && p.age > p.life || p.par?.dead && p.par.stop > 0) p.dead = true;
    const f = p.age, k = fxAt(p.d.air, f, 1), g = fxAt(p.d.gra, f, 0); p.vel[1] -= g; for (let i = 0; i < 3; i++) { p.vel[i] *= k; p.off[i] += p.vel[i]; }
    if (p.sub) fxSimple(F, p);
  }
  F.em = F.em.filter((x) => !x.dead); F.pt = F.pt.filter((x) => !x.dead); if (!F.em.length && !F.pt.length && F.t > 60 && !F.items.some((i) => i.StTm >= F.t)) F.t = 0;
}
// D'où part une particule : un point, une sphère, un cylindre, ou la surface d'un modèle
function fxBirth(F, D, f, e) {
  const sp = fxAt(D.inj, f, 0) + fxSpread(D.injR, Math.random() * 99, 62, f), a = Math.random() * Math.PI * 2; let p = [0, 0, 0], n = [0, 1, 0];
  if (D.type === 5 && F.models[D.mdl]) { const x = F.models[D.mdl].pts, q = x[Math.floor(Math.random() * x.length)]; p = q.slice(0, 3); n = q.slice(3); }
  else if (D.type === 3) { const z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z); n = [Math.cos(a) * r, z, Math.sin(a) * r]; p = n.map((v) => v * fxAt(D.rad, f, 0)); }
  else if (D.type === 4 || D.type === 2) { const r = fxAt(D.rad, f, 0); n = [Math.cos(a), 0, Math.sin(a)]; p = [n[0] * r, Math.random() * fxAt(D.len, f, 0), n[2] * r]; }
  else if (D.type === 1) { const r = Math.random() * .4; n = [Math.cos(a) * r, 1, Math.sin(a) * r]; }
  return [p, n.map((v) => v * sp)];
}
// Particules légères : poussière, braises, éclats
function fxSimple(F, p) {
  const S = p.d.S; for (const s of p.sub) { s.age++; for (let i = 0; i < 3; i++) { s.v[i] = s.v[i] * S.air[i] - S.gra[i]; s.p[i] += s.v[i]; } } p.sub = p.sub.filter((s) => s.age <= s.life);
  if (p.tick++ % S.every) return;
  for (let j = 0; j < S.n && p.sub.length < Math.min(120, S.cnt); j++) {
    if (!S.again && p.made0 >= S.cnt) return; p.made0++; const R = Math.random, z = R() * 2 - 1, a = R() * Math.PI * 2, r = Math.sqrt(1 - z * z); let q = S.area.map((v) => (R() - .5) * v), n = [Math.cos(a) * r, z, Math.sin(a) * r]; const M = S.mdl >= 0 && F.models[S.mdl];
    if (M) { const x = M.pts[Math.floor(R() * M.pts.length)]; q = q.map((v, i) => v + x[i]); n = x.slice(3); } const v = S.v[0] + (S.v[1] - S.v[0]) * R(), kx = R();
    p.sub.push({ age: 0, p: q, v: n.map((x) => x * v), life: S.life + Math.round((R() * 2 - 1) * S.lr), kx: S.rx[0] + (S.rx[1] - S.rx[0]) * kx, ky: S.ry[0] + (S.ry[1] - S.ry[0]) * (S.link ? kx : R()), rz: S.r0 + (R() * 2 - 1) * S.rb, rv: S.ra + (R() * 2 - 1) * S.rv, cell: S.nr ? Math.floor(R() * S.nr) : 0 });
  }
}

/* ----- Dessin ----- */
const FX_WRAP = ["REPEAT", "CLAMP_TO_EDGE", "MIRRORED_REPEAT"];
function fxDraw(F, cam, dt) {
  F.acc += Math.min(.1, dt) * 30; let k = 0; while (F.acc >= 1 && k++ < 4) { F.acc -= 1; fxStep(F); } if (F.acc > 1) F.acc = 0;
  const { V, G } = F, gl = V.gl, u = G.u, sub = F.acc; gl.useProgram(G.p); gl.enable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(false); gl.uniformMatrix4fv(u("uV"), false, cam.m); gl.uniform3fv(u("uEye"), cam.eye); gl.uniform1f(u("uNear"), Math.hypot(...cam.eye.map((v, i) => v - V.center[i]))); // ce qui touche la caméra s'efface
 
  ["uT0", "uT1", "uT2", "uT3", "uTD"].forEach((n, i) => gl.uniform1i(u(n), i)); const root = fxI(); root[12] = F.at[0]; root[13] = F.at[1]; root[14] = F.at[2];
  const bill = (m, rz, ax) => { // face à la caméra ; ax : l'axe vertical du modèle est gardé
    const s = [0, 1, 2].map((c) => fxLen(m, c)), o = [m[12], m[13], m[14]]; let x = cam.x, y = cam.y, z = cam.z;
    if (ax) { y = [m[4], m[5], m[6]].map((v) => v / (s[1] || 1)); const e = cam.eye.map((v, i) => v - o[i]); x = [y[1] * e[2] - y[2] * e[1], y[2] * e[0] - y[0] * e[2], y[0] * e[1] - y[1] * e[0]]; const l = Math.hypot(...x) || 1; x = x.map((v) => v / l); z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; }
    const c = Math.cos(rz), n = Math.sin(rz), X = x.map((v, i) => v * c + y[i] * n), Y = y.map((v, i) => v * c - x[i] * n); return [X[0] * s[0], X[1] * s[0], X[2] * s[0], 0, Y[0] * s[1], Y[1] * s[1], Y[2] * s[1], 0, z[0] * s[2], z[1] * s[2], z[2] * s[2], 0, ...o, 1];
  };
  const tex = (i, t, a, b) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); if (t) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl[FX_WRAP[a] || "REPEAT"]); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl[FX_WRAP[b] || "REPEAT"]); } };
  for (const p of F.pt.slice().sort((a, b) => a.d.pri - b.d.pri)) {
    const D = p.d, f = fxAge(p.age + sub, D.loop), M = [5, 13].includes(D.type) ? F.models[D.mdl] : D.type === 12 ? G.ring : [1, 8, 2].includes(D.type) ? G.quad : null; if (!M || !p.par?.m) continue;
    const c = D.col(f, p.seed); if (p.it?.PICo && p.par.c) p.par.c.forEach((v, i) => { c[i] *= v; }); if (c[3] <= .002 && D.mode !== 1) continue;
    const r = D.rot(f, p.seed, 0, 4); D.vr.forEach(([a, b], i) => { if (a || b) r[i] += (fxAt(a, f, 0) + fxSpread(b, p.seed, 20 + i, f)) * f; });
    const L = D.pos(f, p.seed, 0, 1).map((v, i) => v + p.off[i]), s = D.scl(f, p.seed, 1, 7); let m = fxMul(root, fxMul(fxParent(p), fxMat(L, r, s, D.ord)));
    if (!p.sub) { if ([5, 6, 7].includes(D.base) || D.base === 10 && D.type !== 5) m = bill(m, r[2]); else if ([4, 8, 9].includes(D.base)) m = bill(m, 0, true); else if (D.base < 2 && ![5, 13].includes(D.type)) m = fxMul(m, D.base ? fxRot("X", -Math.PI / 2) : fxRot("Y", Math.PI / 2)); }
    const on = [], A = [], B = [], C = []; D.TC.forEach((t, i) => { on.push(+!!t); A.push(t?.a || 0); B.push(t?.b || 0); C.push(t?.c || 0); tex(i, t && (t.list?.[Math.floor(fxAt(t.num, f, 0))] || t.t), t?.wu, t?.wv); }); tex(4, D.td?.t || null, D.td?.wu, D.td?.wv);
    [...D.TC, D.td].forEach((t, i) => { const v = D.UV[t?.set || 0]; if (!t || !v) { gl.uniform4f(u(`uS[${i}]`), 1, 1, 1, 0); gl.uniform4f(u(`uO[${i}]`), 0, 0, 0, 0); return; } const z = v.s(f, p.seed, 1, 30 + i), o = v.o(f, p.seed, 0, 70 + (t.set || 0) * 3), q = fxAt(v.r, f, 0) + fxSpread(v.rr, p.seed, 90, f); gl.uniform4f(u(`uS[${i}]`), z[0], z[1], Math.cos(q), Math.sin(q)); gl.uniform4f(u(`uO[${i}]`), o[0], o[1], t.set || 0, 0); });
    gl.uniform4iv(u("uOn"), on); gl.uniform4iv(u("uA"), A); gl.uniform4iv(u("uB"), B); gl.uniform4iv(u("uC2"), C); gl.uniform1i(u("uTd"), +!!D.td); if (D.td) { gl.uniform1f(u("uDp"), fxAt(D.td.pow, f, 0)); gl.uniform4fv(u("uDis"), D.td.on); }
    gl.uniform1i(u("uMode"), D.mode); gl.uniform1f(u("uPush"), D.push * .1); gl.uniform1f(u("uFr"), D.fr ? fxAt(D.fr.e, f, 1) : -1); if (D.fr) { gl.uniform4fv(u("uCb"), D.fr.a(f, p.seed)); gl.uniform4fv(u("uCe"), D.fr.b(f, p.seed)); }
    gl.uniform1i(u("uRing"), +(D.type === 12)); gl.uniform1i(u("uSoft"), +(D.type === 8)); // bord fondu : pas de carré visible
    if (D.disc) { const t = p.life > 0 ? Math.min(1, f / p.life) : 0, [an, rb, re, wb, we, hi, hj, ho, hp] = D.disc.map((x, i) => fxAt(x, f, [Math.PI * 2, 1, 1, .5, .5, 0, 0, 0, 0][i])), mx = (a, b) => a + (b - a) * t; gl.uniform4f(u("uDisc"), an, mx(rb, re), mx(wb, we), 0); gl.uniform3f(u("uHi"), mx(hi, hj), mx(ho, hp), 0); }
    const md = D.mode; if (md === 1 || md === 9) gl.blendFuncSeparate(gl.DST_COLOR, gl.ZERO, gl.ZERO, gl.ONE); else if (md === 4 || md === 12) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR); else if (md === 0) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); else gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (md === 3 || md === 11) gl.blendEquationSeparate(gl.FUNC_REVERSE_SUBTRACT, gl.FUNC_ADD); gl.bindVertexArray(M.a);
    const put = (mm, cc, cell) => { gl.uniformMatrix4fv(u("uM"), false, mm); gl.uniform4fv(u("uCol"), cc); gl.uniform4fv(u("uCell"), cell || [0, 0, 0, 0]); gl.drawElements(gl.TRIANGLES, M.n, gl.UNSIGNED_SHORT, 0); };
    if (!p.sub) put(m, c);
    else {
      const S = D.S, kx = fxLen(m, 0), ky = fxLen(m, 1), N = S.u * S.w;
      for (const q of p.sub) {
        const g = Math.min(q.life, q.age + sub), t = Math.pow(Math.min(1, g / q.life), S.pow || 1), w = (S.a[0] + (S.b[0] - S.a[0]) * t) * q.kx * kx, h = (S.a[1] + (S.b[1] - S.a[1]) * t) * q.ky * ky, P = q.p.map((v, i) => v + q.v[i] * sub), O = [0, 1, 2].map((i) => m[i] * P[0] + m[4 + i] * P[1] + m[8 + i] * P[2] + m[12 + i]);
        let j = 0; while (j < 2 && g > S.fr.getInt16((j + 1) * 2, true)) j++; const f0 = S.fr.getInt16(j * 2, true), f1 = S.fr.getInt16(j * 2 + 2, true), x = Math.max(0, Math.min(1, (g - f0) / (f1 - f0 || 1))), cc = [0, 1, 2, 3].map((i) => (S.cols.getUint8(j * 4 + i) * (1 - x) + S.cols.getUint8(j * 4 + 4 + i) * x) / 255 * c[i]);
        const ce = (q.cell + (S.iv ? Math.floor(g / S.iv) : 0)) % N; put(bill([w, 0, 0, 0, 0, h, 0, 0, 0, 0, 1, 0, ...O, 1], q.rz + q.rv * g), cc, [(ce % S.u) / S.u, Math.floor(ce / S.u) / S.w, 1 / S.u, 1 / S.w]);
      }
    }
    gl.blendEquation(gl.FUNC_ADD);
  }
  gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  for (let i = 0; i < 5; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); }
}
