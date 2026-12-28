/* ---------- Modèles 3D du jeu : lecture des formats (mdl, mtrl, tex, imc) et affichage WebGL ----------
   Les fichiers viennent du jeu installé sur ce PC (voir jeu3d.js, lecture seule). Aucune bibliothèque externe. */
const m3Files = new Map();
function m3File(p) {
  if (!m3Files.has(p)) {
    m3Files.set(p, fetch("/api/3d/f?p=" + encodeURIComponent(p)).then(async (r) => {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || "Fichier du jeu illisible");
      return r.arrayBuffer();
    }).catch((e) => { m3Files.delete(p); throw e; }));
    if (m3Files.size > 240) m3Files.delete(m3Files.keys().next().value);
  }
  return m3Files.get(p);
}
const m3Half = (h) => { const s = h >> 15 ? -1 : 1, e = (h >> 10) & 31, f = h & 1023; return s * (e ? (e === 31 ? 65504 : 2 ** (e - 15) * (1 + f / 1024)) : 2 ** -14 * f / 1024); };
const m3Str = (d, o) => { let s = ""; for (let c; o < d.byteLength && (c = d.getUint8(o)); o++) s += String.fromCharCode(c); return s; };
const m3Id = (n) => String(n).padStart(4, "0");

/* ----- Modèle (.mdl) : le niveau de détail le plus fin, sans les parties cachées par la variante ----- */
function m3Mdl(buf, mask) {
  const d = new DataView(buf), stack = d.getUint32(4, true), vOff = d.getUint32(16, true), iOff = d.getUint32(28, true);
  let p = 0x44 + stack;
  const ssize = d.getUint32(p + 4, true), S = p + 8;
  p = S + ssize;
  const u16 = (o) => d.getUint16(p + o, true), nMesh = u16(4), nAttr = u16(6), nSub = u16(8), nMat = u16(10), nElem = u16(24), nTerr = d.getUint8(p + 26), extra = d.getUint8(p + 27) & 0x10, H0 = p, u16h = (o) => d.getUint16(H0 + o, true);
  const elems = Array.from({ length: nElem }, (_, i) => { const q = p + 56 + i * 32; return { id: d.getUint32(q, true), bone: m3Str(d, S + d.getUint32(q + 4, true)), at: [8, 12, 16].map((o) => d.getFloat32(q + o, true)) }; }); // points d'accroche des effets
  p += 56 + nElem * 32;
  const first = d.getUint16(p, true), count = d.getUint16(p + 2, true);
  p += 180 + (extra ? 120 : 0);
  const meshAt = p; p += nMesh * 36;
  const attrs = Array.from({ length: nAttr }, (_, i) => m3Str(d, S + d.getUint32(p + i * 4, true))); p += nAttr * 4 + nTerr * 20;
  const subAt = p; p += nSub * 16;
  const terrSub = d.getUint16(S + ssize + 38, true); p += terrSub * 12;
  const mats = Array.from({ length: nMat }, (_, i) => m3Str(d, S + d.getUint32(p + i * 4, true)));
  p += nMat * 4; const nBone = u16h(12), nTab = u16h(14), bones = Array.from({ length: nBone }, (_, i) => m3Str(d, S + d.getUint32(p + i * 4, true))); p += nBone * 4;
  // Listes d'os par morceau : taille fixe avant Dawntrail, variable depuis
  const v6 = d.getUint32(0, true) >= 0x1000006, tabs = Array.from({ length: nTab }, (_, i) => { const q = p + i * (v6 ? 4 : 132), n = v6 ? d.getUint16(q + 2, true) : d.getUint8(q + 128), o = v6 ? q + d.getUint16(q, true) * 4 : q; return Array.from({ length: n }, (_, j) => d.getUint16(o + j * 2, true)); });
  const hidden = attrs.reduce((m, a, i) => { const v = /^atr_[a-z]v_([a-j])$/.exec(a); return v && mask !== undefined && !(mask >> (v[1].charCodeAt(0) - 97) & 1) ? m | (1 << i) : m; }, 0) >>> 0;
  const meshes = [];
  for (let m = first; m < first + count; m++) {
    const q = meshAt + m * 36, nv = d.getUint16(q, true), ni = d.getUint32(q + 4, true), si = d.getUint16(q + 10, true), sc = d.getUint16(q + 12, true), start = d.getUint32(q + 16, true);
    if (!nv || !ni) continue;
    const off = [0, 1, 2].map((i) => vOff + d.getUint32(q + 20 + i * 4, true)), str = [0, 1, 2].map((i) => d.getUint8(q + 32 + i));
    const M = { mat: d.getUint16(q + 8, true), pos: new Float32Array(nv * 3), nrm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2) };
    for (let e = 0; e < 17; e++) {
      const o = 0x44 + m * 136 + e * 8, st = d.getUint8(o); if (st === 255) break;
      const at = off[st] + d.getUint8(o + 1), t = d.getUint8(o + 2), use = d.getUint8(o + 3), ui = d.getUint8(o + 4);
      if (use === 1 || use === 2) {
        const n = t === 17 ? 8 : 4, key = use === 1 ? "wt" : "ji", a = M[key] = new Uint8Array(nv * 8); if (t !== 17 && t !== 5 && t !== 8) continue;
        for (let v = 0; v < nv; v++) for (let i = 0; i < n; i++) a[v * 8 + i] = d.getUint8(at + v * str[st] + (n === 8 ? (i % 4) * 2 + (i >> 2) : i)); continue;
      }
      const [out, n] = use === 0 ? [M.pos, 3] : use === 3 ? [M.nrm, 3] : use === 4 && !ui ? [M.uv, 2] : [];
      if (!out) continue;
      const rd = t <= 3 ? (a, i) => d.getFloat32(a + i * 4, true) : t === 13 || t === 14 ? (a, i) => m3Half(d.getUint16(a + i * 2, true)) : t === 8 ? (a, i) => d.getUint8(a + i) / 127.5 - 1 : null;
      if (rd) for (let v = 0; v < nv; v++) for (let i = 0; i < n; i++) out[v * n + i] = rd(at + v * str[st], i);
    }
    if (M.ji && M.wt) M.tab = tabs[d.getUint16(q + 14, true)] || [];
    const parts = [];
    if (sc) for (let s = si; s < si + sc; s++) { const o = subAt + s * 16; if (!(d.getUint32(o + 8, true) & hidden)) parts.push([d.getUint32(o, true), d.getUint32(o + 4, true)]); }
    else parts.push([start, ni]);
    const idx = new Uint16Array(parts.reduce((n, x) => n + x[1], 0)); let w = 0;
    for (const [o, n] of parts) for (let i = 0; i < n; i++) idx[w++] = d.getUint16(iOff + (o + i) * 2, true);
    if (idx.length) meshes.push(Object.assign(M, { idx }));
  }
  return { meshes, mats, bones, elems };
}

/* ----- Variante (.imc) : quel matériau et quelles parties montrer ----- */
function m3Imc(buf, variant, part = 0) {
  if (!buf) return { mat: 1, mask: undefined };
  const d = new DataView(buf), n = d.getUint16(0, true), parts = d.getUint16(2, true) === 0x1f ? 5 : 1;
  const o = 4 + (Math.min(variant, n) * parts + (parts > 1 ? part : 0)) * 6;
  return o + 6 > buf.byteLength ? { mat: 1, mask: undefined } : { mat: d.getUint8(o) || 1, mask: d.getUint16(o + 2, true) & 0x3ff, vfx: d.getUint8(o + 4) };
}

/* ----- Matériau (.mtrl) : textures et table de couleurs ----- */
const M3_SAMP = { 0x0C5EC1F1: "norm", 0x8A4E82B6: "mask", 0x565F8FD8: "id", 0x115306BE: "diff", 0x1E6FEF9C: "diff", 0x2B99E025: "mask", 0xAAB4D9E9: "norm" };
function m3Mtrl(buf) {
  const d = new DataView(buf), ds = d.getUint16(6, true), ss = d.getUint16(8, true), so = d.getUint16(10, true), nt = d.getUint8(12);
  const S = 16 + (nt + d.getUint8(13) + d.getUint8(14)) * 4, tex = Array.from({ length: nt }, (_, i) => m3Str(d, S + d.getUint16(16 + i * 4, true)));
  const T = S + ss + d.getUint8(15), H = T + ds, shader = m3Str(d, S + so), out = { shader, tex: {}, table: null, flags: d.getUint32(H + 8, true) };
  let q = H + 12 + d.getUint16(H + 2, true) * 8 + d.getUint16(H + 4, true) * 8;
  for (let i = d.getUint16(H + 6, true); i--; q += 12) { const k = M3_SAMP[d.getUint32(q, true)], t = tex[d.getUint8(q + 8)]; if (k && t && !out.tex[k]) out.tex[k] = t; }
  if (!Object.keys(out.tex).length) for (const t of tex) { const k = /_(n|norm)\.tex$/.test(t) ? "norm" : /_(m|s|mask)\.tex$/.test(t) ? "mask" : /_id\.tex$/.test(t) ? "id" : /_(d|base)\.tex$/.test(t) ? "diff" : ""; if (k) out.tex[k] = t; }
  if (ds >= 512) {
    const big = ds >= 2048, h = (r, i) => m3Half(d.getUint16(T + r * (big ? 64 : 32) + i * 2, true));
    out.table = m3Table((r) => { const x = big ? r : r >> 1; return big ? [h(x, 0), h(x, 1), h(x, 2), h(x, 4), h(x, 5), h(x, 6), h(x, 8), h(x, 9), h(x, 10), h(x, 16), h(x, 18)] : [h(x, 0), h(x, 1), h(x, 2), h(x, 4), h(x, 5), h(x, 6), h(x, 8), h(x, 9), h(x, 10), 0.5, 0]; });
  }
  return out;
}
// 32 lignes × 3 pixels : diffus | spéculaire + rugosité | lumière + métal
function m3Table(row) {
  const t = new Float32Array(32 * 12);
  for (let r = 0; r < 32; r++) { const v = row(r).map((x) => (Number.isFinite(x) ? x : 0)); t.set([v[0], v[1], v[2], 1, v[3], v[4], v[5], v[9], v[6], v[7], v[8], v[10]], r * 12); }
  return t;
}

/* ----- Affichage ----- */
const M3_VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in uvec4 aJ; layout(location=4) in uvec4 aK; layout(location=5) in vec4 aW; layout(location=6) in vec4 aX;
uniform bool uSkin; uniform highp sampler2D uBones; mat4 bo(uint i){ int j=int(i); return mat4(texelFetch(uBones,ivec2(0,j),0),texelFetch(uBones,ivec2(1,j),0),texelFetch(uBones,ivec2(2,j),0),texelFetch(uBones,ivec2(3,j),0)); }
uniform mat4 uV; uniform mat4 uM; uniform bool uBake; centroid out vec3 vP; centroid out vec3 vN; centroid out vec2 vU;
void main(){ vU=aU; if(uBake){ vP=vec3(0.); vN=vec3(0.,0.,1.); gl_Position=vec4(aP.xy,0.,1.); return; }
  mat4 K=uM; if(uSkin){ mat4 B=bo(aJ.x)*aW.x+bo(aJ.y)*aW.y+bo(aJ.z)*aW.z+bo(aJ.w)*aW.w; if(aX.x+aX.y+aX.z+aX.w>0.) B+=bo(aK.x)*aX.x+bo(aK.y)*aX.y+bo(aK.z)*aX.z+bo(aK.w)*aX.w; K=uM*B; }
  vec4 w=K*vec4(aP,1.); vP=w.xyz; vN=mat3(K)*aN; gl_Position=uV*w; }`;
const M3_FS = `#version 300 es
precision highp float; centroid in vec3 vP; centroid in vec3 vN; centroid in vec2 vU; out vec4 o;
uniform sampler2D uNorm,uMask,uId,uDiff,uTab; uniform bvec4 uHas; uniform bool uTabOn; uniform int uKind; uniform int uMode; uniform bool uBlend;
uniform vec3 uEye; uniform vec3 uTint; uniform float uLight;
const float PI=3.14159265;
vec3 lin(vec3 c){ return pow(max(c,0.),vec3(2.2)); }
float D(float a,float n){ float a2=a*a,d=n*n*(a2-1.)+1.; return a2/(PI*d*d+1e-5); }
vec3 sp(vec3 N,vec3 V,vec3 L,float r,vec3 F0){ vec3 H=normalize(V+L); float nl=max(dot(N,L),0.),nv=max(dot(N,V),.05),a=r*r,k=(r+1.)*(r+1.)/8.;
  vec3 F=F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.); return F*D(max(a,.02),max(dot(N,H),0.))*nl/(4.*(nv*(1.-k)+k)*(nl*(1.-k)+k)+1e-4); }
vec3 env(vec3 d,float r){ float t=d.y*.5+.5; vec3 c=mix(vec3(.10,.10,.13),vec3(.62,.68,.80),smoothstep(.1,.95,t));
  c+=vec3(1.5,1.4,1.25)*smoothstep(mix(.86,.2,r),1.,dot(d,normalize(vec3(-.5,.7,.6))))*(1.-.6*r); c+=vec3(.6,.7,1.)*smoothstep(mix(.86,.3,r),1.,dot(d,normalize(vec3(.8,.3,-.7))))*(1.-.6*r); return c; }
void main(){
  vec4 n=uHas.x?texture(uNorm,vU):vec4(.5,.5,1.,1.); vec4 mk=uHas.y?texture(uMask,vU):vec4(1.,.5,1.,1.);
  vec4 df=uHas.w?texture(uDiff,vU):vec4(1.); vec3 base=df.rgb; float al=uKind==3?df.a:n.b, rough=.6, metal=0., ao=1.; vec3 em=vec3(0.), sc=vec3(1.);
  if(uTabOn){ vec4 id=uHas.z?texture(uId,vU):vec4(0.,1.,0.,1.); int r=int(id.r*15.+.5)*2; float g=id.g;
    vec4 a=mix(texelFetch(uTab,ivec2(0,r+1),0),texelFetch(uTab,ivec2(0,r),0),g), b=mix(texelFetch(uTab,ivec2(1,r+1),0),texelFetch(uTab,ivec2(1,r),0),g), c=mix(texelFetch(uTab,ivec2(2,r+1),0),texelFetch(uTab,ivec2(2,r),0),g);
    base*=a.rgb; em=c.rgb; sc=b.rgb;
    if(uKind==1){ rough=.62; } else { rough=clamp(b.a*mk.g*2.,.08,1.); metal=clamp(c.a,0.,1.); ao=mk.b; } }
  else if(uKind==2){ base*=uTint; rough=.55; } else if(uKind==4){ base=uTint*(.55+.45*mk.r); rough=.5; }
  if(uKind==3) { rough=clamp(mk.g,.1,1.); metal=uHas.y?mk.b:0.; ao=1.; }
  if(uMode==1){ o=vec4(clamp(base*mix(1.,ao,.6),0.,1.),al); return; }
  if(uMode==2){ o=vec4(ao,rough,metal,1.); return; }
  if(uMode==3){ vec2 t=n.rg*2.-1.; o=vec4(n.rg,sqrt(max(0.,1.-dot(t,t)))*.5+.5,1.); return; }
  if(uBlend){ if(al<.02) discard; } else if(al<.45) discard;
  vec3 N=normalize(vN); vec3 V=normalize(uEye-vP); if(dot(N,V)<-.2&&!gl_FrontFacing) N=-N;
  if(uHas.x){ vec3 dp1=dFdx(vP),dp2=dFdy(vP); vec2 d1=dFdx(vU),d2=dFdy(vU); float det=d1.x*d2.y-d1.y*d2.x;
    if(abs(det)>1e-12){ vec3 T=(dp1*d2.y-dp2*d1.y)*sign(det),B=(dp2*d1.x-dp1*d2.x)*sign(det); T=T-N*dot(N,T); B=B-N*dot(N,B); float s=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));
      vec2 t=n.rg*2.-1.; t*=.9; N=normalize(T*s*t.x-B*s*t.y+N*sqrt(max(.05,1.-dot(t,t)))); } }
  vec3 A=lin(base), F0=mix(vec3(.04)*min(sc,vec3(1.5)),A,metal), c=vec3(0.); vec3 kd=A*(1.-metal);
  vec3 L1=normalize(vec3(-.5,.75,.65)),L2=normalize(vec3(.8,.2,.5)),L3=normalize(vec3(.6,.5,-.9));
  c+=(kd/PI*max(dot(N,L1),0.)+sp(N,V,L1,rough,F0))*vec3(3.1,2.95,2.75)+(kd/PI*max(dot(N,L2),0.)+sp(N,V,L2,rough,F0))*vec3(.75,.85,1.05)+(kd/PI*max(dot(N,L3),0.)+min(sp(N,V,L3,rough,F0),vec3(.25)))*vec3(1.1,1.25,1.6);
  vec3 F=F0+(max(vec3(1.-rough),F0)-F0)*.35*pow(1.-max(dot(N,V),0.),5.);
  c+=(kd*env(N,1.)*.62+F*env(reflect(-V,N),rough)*.8)*ao; c*=uLight*1.7; c+=lin(min(em,vec3(4.)))*.8;
  c=c*(1.+c*.12)/(1.+c*.55); o=vec4(pow(c,vec3(1./2.2)),uBlend?al:1.); if(uBlend) o.rgb*=o.a; }`;
const m3Mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const M3_ID = () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

function m3View(canvas) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) throw new Error("La 3D n'est pas disponible dans ce navigateur.");
  const s3 = gl.getExtension("WEBGL_compressed_texture_s3tc"), rg = gl.getExtension("EXT_texture_compression_rgtc"), bp = gl.getExtension("EXT_texture_compression_bptc"), an = gl.getExtension("EXT_texture_filter_anisotropic");
  if (!s3 || !rg || !bp) throw new Error("Cette carte graphique ne lit pas les textures du jeu. Ouvre cette page sur ton PC.");
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, M3_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, M3_FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  const U = new Proxy({}, { get: (o, k) => (o[k] ??= gl.getUniformLocation(pr, k)) });
  const V = { gl, yaw: 0.45, pitch: 0.12, dist: 1, pan: [0, 0], fit: 1, center: [0, 0, 0], bg: null, light: 1, spin: false, meshes: [], mats: [], stats: null, fx: [], rig: null, still: matchMedia("(prefers-reduced-motion: reduce)").matches, glow: localStorage.getItem("m3Glow") !== "non" };
  let trash = [], dirty = true, raf = 0, last = 0, dead = false, clock = 0;
  const FMT = { 0x3420: [s3.COMPRESSED_RGBA_S3TC_DXT1_EXT, 8], 0x3430: [s3.COMPRESSED_RGBA_S3TC_DXT3_EXT, 16], 0x3431: [s3.COMPRESSED_RGBA_S3TC_DXT5_EXT, 16], 0x6120: [rg.COMPRESSED_RED_RGTC1_EXT, 8], 0x6230: [rg.COMPRESSED_RED_GREEN_RGTC2_EXT, 16], 0x6432: [bp.COMPRESSED_RGBA_BPTC_UNORM_EXT, 16] };
  const params = (mips) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  // Texture du jeu : envoyée telle quelle à la carte graphique quand elle est compressée
  V.tex = (buf, nearest) => {
    const d = new DataView(buf), f = d.getUint32(4, true), W = d.getUint16(8, true), H = d.getUint16(10, true), n = Math.max(1, d.getUint8(14) & 15), t = gl.createTexture();
    trash.push(() => gl.deleteTexture(t)); gl.bindTexture(gl.TEXTURE_2D, t);
    const c = FMT[f]; let o = d.getUint32(28, true) || 80, l = 0;
    for (; l < n; l++) {
      const w = Math.max(1, W >> l), h = Math.max(1, H >> l), size = c ? Math.max(1, (w + 3) >> 2) * Math.max(1, (h + 3) >> 2) * c[1] : w * h * ({ 0x1130: 1, 0x1131: 1, 0x1440: 2, 0x1441: 2 }[f] || 4);
      if (o + size > buf.byteLength) break;
      const src = new Uint8Array(buf, o, size); o += size;
      if (c) gl.compressedTexImage2D(gl.TEXTURE_2D, l, c[0], w, h, 0, src);
      else if (f === 0x1450 || f === 0x1451) { const x = new Uint8Array(size); for (let i = 0; i < size; i += 4) { x[i] = src[i + 2]; x[i + 1] = src[i + 1]; x[i + 2] = src[i]; x[i + 3] = f === 0x1451 ? 255 : src[i + 3]; } gl.texImage2D(gl.TEXTURE_2D, l, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, x); }
      else if (f === 0x1130 || f === 0x1131) { const x = new Uint8Array(w * h * 4); for (let i = 0; i < size; i++) x.fill(src[i], i * 4, i * 4 + 4); gl.texImage2D(gl.TEXTURE_2D, l, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, x); }
      else { console.warn("Format de texture inconnu", f.toString(16)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); l = 1; break; }
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, Math.max(0, l - 1)); params(l > 1);
    if (nearest) { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); }
    return { t, W, H };
  };
  V.imgTex = (img, nearest) => { const t = gl.createTexture(); trash.push(() => gl.deleteTexture(t)); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); gl.generateMipmap(gl.TEXTURE_2D); params(true); if (nearest) for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return { t, W: img.width, H: img.height }; };
  V.tabTex = (a) => { const t = gl.createTexture(); trash.push(() => gl.deleteTexture(t)); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 3, 32, 0, gl.RGBA, gl.FLOAT, a); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return t; };
  const vao = (m) => {
    const a = gl.createVertexArray(), bs = []; gl.bindVertexArray(a);
    [[m.pos, 3], [m.nrm, 3], [m.uv, 2]].forEach(([x, n], i) => { const b = gl.createBuffer(); bs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, x, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 0, 0); });
    if (m.jt) { [[m.jt, 1], [m.wt, 0]].forEach(([x, int], j) => { const b = gl.createBuffer(); bs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, x, gl.STATIC_DRAW); for (let k = 0; k < 2; k++) { const l = 3 + j * 2 + k; gl.enableVertexAttribArray(l); int ? gl.vertexAttribIPointer(l, 4, gl.UNSIGNED_SHORT, 16, k * 8) : gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, k * 16); } }); }
    const e = gl.createBuffer(); bs.push(e); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW); gl.bindVertexArray(null);
    trash.push(() => { gl.deleteVertexArray(a); bs.forEach((b) => gl.deleteBuffer(b)); });
    return { a, n: m.idx.length, t: m.idx instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
  };
  // meshes : { pos, nrm, uv, idx, mat, at: [x,y,z] } ; mats : { kind, tex: {norm,mask,id,diff}, table, blend, tint }
  V.clear = () => { trash.forEach((f) => f()); trash = []; V.meshes = []; V.mats = []; V.fx.forEach((f) => f.end()); V.fx = []; V.rig = null; };
  // Mouvement : le squelette est recalculé à chaque image, la carte graphique plie le modèle
  V.play = (i, first) => {
    const R = V.rig; if (!R?.clips.length) return; const c = R.clips[i] || R.clips[0]; if (first) R.from = null; else if (R.P) { R.from = R.P; R.mix = 0; }
    const keep = R.P, box = c.box ||= maBox(R, c, V.meshes); if (keep) R.P = keep; R.cur = R.clips.indexOf(c); R.t = 0; V.frame(...box); dirty = true;
  };
  V.frame = (lo, hi) => { V.center = lo.map((x, i) => (x + hi[i]) / 2); V.fit = Math.max(0.02, Math.hypot(...lo.map((x, i) => hi[i] - x)) / 2); V.box = [lo, hi]; };
  const pose = (dt) => {
    const R = V.rig; if (!R) return; if (!V.still) { R.t += dt; if (R.from) { R.mix += dt / 0.3; if (R.mix >= 1) R.from = null; } }
    maPose(R, R.clips[R.cur], R.t, R.from ? R.mix : 1);
    if (!R.tex) { R.tex = gl.createTexture(); trash.push(() => gl.deleteTexture(R.tex)); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, R.tex); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); }
    gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, R.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 4, R.n + 1, 0, gl.RGBA, gl.FLOAT, R.mats);
  };
  V.live = () => !V.still && (!!V.rig?.clips.length || V.glow && V.fx.length > 0);
  V.set = (meshes, mats, keep, rig, fx) => {
    V.rig = rig || null; V.fx = fx || [];
    V.mats = mats; V.meshes = meshes.map((m) => { const M = M3_ID(); if (m.at) { M[12] = m.at[0]; M[13] = m.at[1]; M[14] = m.at[2]; } return Object.assign(m, { gl: vao(m), M }); });
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; let tri = 0;
    for (const m of V.meshes) { tri += m.idx.length / 3; for (let i = 0; i < m.pos.length; i++) { const x = m.pos[i] + m.M[12 + i % 3]; if (x < lo[i % 3]) lo[i % 3] = x; if (x > hi[i % 3]) hi[i % 3] = x; } }
    if (!V.meshes.length) return;
    V.center = lo.map((x, i) => (x + hi[i]) / 2); V.fit = Math.max(0.02, Math.hypot(...lo.map((x, i) => hi[i] - x)) / 2); V.box = [lo, hi]; V.stats = { tri: Math.round(tri), haut: hi[1] - lo[1] };
    if (V.rig) V.play(0, true); if (!keep) V.home(); V.draw();
  };
  V.home = () => { V.yaw = 0.45; V.pitch = 0.12; V.pan = [0, 0]; V.dist = 1; dirty = true; };
  const camera = (asp) => {
    const f = 1 / Math.tan(0.3), b = V.box, H = (b[1][1] - b[0][1]) / 2, R = Math.hypot(b[1][0] - b[0][0], b[1][2] - b[0][2]) / 2, r = (Math.max(H, R * 0.92 / asp) * 1.1 * f + R * 0.5) * V.dist, near = Math.max(r - V.fit * 2.2, r * 0.02), far = r + V.fit * 3;
    const cy = Math.cos(V.yaw), sy = Math.sin(V.yaw), cp = Math.cos(V.pitch), sp = Math.sin(V.pitch), z = [sy * cp, sp, cy * cp], x = [cy, 0, -sy], y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const c = V.center.map((v, i) => v - x[i] * V.pan[0] * V.fit - y[i] * V.pan[1] * V.fit), eye = c.map((v, i) => v + z[i] * r), dot = (a) => -(a[0] * eye[0] + a[1] * eye[1] + a[2] * eye[2]);
    const view = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, dot(x), dot(y), dot(z), 1]);
    return { eye, x, y, z, m: m3Mul(new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]), view) };
  };
  const useMat = (m) => {
    const T = m.tex || {}; ["norm", "mask", "id", "diff"].forEach((k, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, T[k]?.t || null); });
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, m.table || null);
    gl.uniform4i(U.uHas, +!!T.norm, +!!T.mask, +!!T.id, +!!T.diff); gl.uniform1i(U.uTabOn, +!!m.table); gl.uniform1i(U.uKind, m.kind || 0); gl.uniform1i(U.uBlend, +!!m.blend); gl.uniform3fv(U.uTint, m.tint || [1, 1, 1]);
  };
  const begin = () => { gl.useProgram(pr); gl.vertexAttribI4ui(3, 0, 0, 0, 0); gl.vertexAttribI4ui(4, 0, 0, 0, 0); [U.uNorm, U.uMask, U.uId, U.uDiff, U.uTab].forEach((u, i) => gl.uniform1i(u, i)); gl.uniform1i(U.uBones, 6); gl.uniform1i(U.uSkin, 0); };
  V.draw = (bg = V.bg) => {
    const w = canvas.width, h = canvas.height; gl.viewport(0, 0, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.disable(gl.BLEND); gl.depthMask(true); bg ? gl.clearColor(bg[0], bg[1], bg[2], 1) : gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (!V.meshes.length) return; const now = performance.now(), dt = clock ? Math.min(0.1, (now - clock) / 1000) : 0; clock = now; pose(dt);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); begin();
    const c = camera(w / h); gl.uniformMatrix4fv(U.uV, false, c.m); gl.uniform3fv(U.uEye, c.eye); gl.uniform1i(U.uBake, 0); gl.uniform1i(U.uMode, 0); gl.uniform1f(U.uLight, V.light);
    for (const pass of [0, 1]) {
      if (pass) { gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
      for (const m of V.meshes) { const M = V.mats[m.mat] || {}; if (+!!M.blend !== pass) continue; useMat(M); gl.uniform1i(U.uSkin, +!!(V.rig && m.jt)); gl.uniformMatrix4fv(U.uM, false, m.M); gl.bindVertexArray(m.gl.a); gl.drawElements(gl.TRIANGLES, m.gl.n, m.gl.t, 0); }
    }
    gl.depthMask(true); gl.bindVertexArray(null); dirty = false; if (V.glow) for (const f of V.fx) fxDraw(f, c, V.still ? 0 : dt);
  };
  // Couleurs finales d'un matériau, à plat, pour l'export dans un fichier 3D standard
  V.bake = (m, mode) => {
    const W = Math.min(2048, Math.max(64, ...Object.values(m.tex || {}).map((t) => t.W))), H = Math.min(2048, Math.max(64, ...Object.values(m.tex || {}).map((t) => t.H)));
    const t = gl.createTexture(), fb = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    const keep = trash; trash = []; const q = vao({ pos: new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), nrm: new Float32Array(12), uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), idx: new Uint16Array([0, 1, 2, 0, 2, 3]) });
    begin(); useMat(m); gl.uniform1i(U.uBake, 1); gl.uniform1i(U.uMode, mode); gl.bindVertexArray(q.a); gl.drawElements(gl.TRIANGLES, 6, q.t, 0);
    const px = new Uint8ClampedArray(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
    trash.forEach((f) => f()); trash = keep; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(t); dirty = true;
    return new ImageData(px, W, H);
  };
  V.size = () => { const r = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * r), h = Math.round(canvas.clientHeight * r); if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; dirty = true; } };
  V.touch = () => { dirty = true; };
  V.hold = false; // pendant une vidéo ou une photo, la taille et la rotation sont pilotées ailleurs
  const loop = (t) => {
    if (dead) return; if (!canvas.isConnected) return V.end();
    raf = requestAnimationFrame(loop); if (V.hold) return;
    if (V.spin && V.meshes.length) { V.yaw += Math.min(50, t - last) * 0.0006; dirty = true; } last = t;
    V.size(); if (dirty || V.live()) V.draw();
  };
  V.end = () => { if (dead) return; dead = true; cancelAnimationFrame(raf); V.clear(); gl.getExtension("WEBGL_lose_context")?.loseContext(); };
  raf = requestAnimationFrame(loop);
  // Souris et doigts : tourner, zoomer (molette ou pincement), déplacer (clic droit, Maj ou deux doigts)
  const P = new Map();
  canvas.addEventListener("pointerdown", (e) => { canvas.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); });
  const up = (e) => P.delete(e.pointerId); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("pointermove", (e) => {
    const a = P.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1], k = 2.4 / canvas.clientHeight * V.dist;
    if (P.size > 1) { const b = [...P].find(([i]) => i !== e.pointerId)[1], d0 = Math.hypot(a[0] - b[0], a[1] - b[1]), d1 = Math.hypot(e.clientX - b[0], e.clientY - b[1]); V.dist = Math.min(4, Math.max(0.08, V.dist * d0 / Math.max(1, d1))); V.pan[0] += dx * k / 2; V.pan[1] -= dy * k / 2; }
    else if (e.shiftKey || e.buttons & 2) { V.pan[0] += dx * k; V.pan[1] -= dy * k; }
    else { V.yaw -= dx * 0.009; V.pitch = Math.min(1.5, Math.max(-1.5, V.pitch + dy * 0.007)); }
    P.set(e.pointerId, [e.clientX, e.clientY]); dirty = true;
  });
  canvas.addEventListener("wheel", (e) => { if (canvas.dataset.mini && document.activeElement !== canvas && !document.fullscreenElement) return; e.preventDefault(); V.dist = Math.min(4, Math.max(0.08, V.dist * Math.exp(e.deltaY * 0.0012))); dirty = true; }, { passive: false });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("keydown", (e) => { const k = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (k) { V.yaw += k[0]; V.pitch = Math.min(1.5, Math.max(-1.5, V.pitch + k[1])); } else if (e.key === "+" || e.key === "-") V.dist = Math.min(4, Math.max(0.08, V.dist * (e.key === "+" ? 0.88 : 1.14))); else return; e.preventDefault(); dirty = true; });
  return V;
}

/* ----- Assembler un modèle du jeu ----- */
// Un matériau du modèle -> son fichier dans le jeu
function m3MatPath(name, v) {
  if (!name.startsWith("/")) return name;
  let m;
  if ((m = /^\/mt_c(\d{4})b(\d{4})_/.exec(name))) return `chara/human/c${m[1]}/obj/body/b${m[2]}/material/v0001${name}`;
  if ((m = /^\/mt_c(\d{4})([fhtz])(\d{4})_/.exec(name))) { const k = { f: "face", h: "hair", t: "tail", z: "zear" }[m[2]]; return `chara/human/c${m[1]}/obj/${k}/${m[2]}${m[3]}/material/${m[2] === "f" || m[2] === "z" ? "" : "v0001/"}${name.slice(1)}`; }
  if ((m = /^\/mt_c\d{4}([ea])(\d{4})_/.exec(name))) return `chara/${m[1] === "e" ? "equipment" : "accessory"}/${m[1]}${m[2]}/material/v${m3Id(v)}${name}`;
  if ((m = /^\/mt_([wm])(\d{4})b(\d{4})_/.exec(name))) return `chara/${m[1] === "w" ? "weapon" : "monster"}/${m[1]}${m[2]}/obj/body/b${m[3]}/material/v${m3Id(v)}${name}`;
  if ((m = /^\/mt_d(\d{4})e(\d{4})_/.exec(name))) return `chara/demihuman/d${m[1]}/obj/equipment/e${m[2]}/material/v${m3Id(v)}${name}`;
  return "";
}
// Mannequin de vitrine : tout ce qui est corps humain est gris et uni, seuls les vêtements gardent leurs couleurs
const M3_BODY = /^\/mt_c\d{4}([bfhtz]\d{4}|e0000)_/, M3_DUMMY = [0.6, 0.62, 0.67];
const M3_SKIN = [0.93, 0.76, 0.66];
async function m3Material(V, path) {
  if (path === "mannequin") return { kind: 2, tint: M3_DUMMY };
  const b = path && await m3File(path); if (!b) return { kind: 0, tint: [1, 1, 1] };
  const x = m3Mtrl(b), out = { kind: 0, tex: {}, blend: !!(x.flags & 0x10), path };
  await Promise.all(Object.entries(x.tex).map(async ([k, p]) => { const t = /dummy|\/common\/texture\/(white|transparent)/.test(p) ? null : await m3File(p); if (t) out.tex[k] = V.tex(t, k === "id"); }));
  if (x.table) { out.table = V.tabTex(x.table); if (/legacy/.test(x.shader)) out.kind = 1; }
  else if (/skin/.test(x.shader)) { out.kind = 2; out.tint = M3_SKIN; } else if (/hair/.test(x.shader)) { out.kind = 4; out.tint = [0.45, 0.32, 0.24]; }
  return out;
}
// Les effets de lumière, à la place de leur arme. Un effet illisible n'empêche pas de voir l'arme
const m3Lights = async (V, r) => (await Promise.all((r.lights || []).map(([p, from, el, at]) => fxLoad(V, p, at || r.meshes.find((m) => m.from === from)?.at, el).catch((e) => { console.warn("Effet :", p, e.message); return null; })))).filter(Boolean);
// Boutons d'un modèle : ses mouvements et sa lumière, seulement s'il en a
function m3Extras($x, V) {
  if (!$x) return; const c = V?.rig?.clips || []; $x.innerHTML = `${c.length ? `<label class="m3-lab">Animation <select data-m3-clip aria-label="Animation">${c.map((k, i) => `<option value="${i}">${k.label}</option>`).join("")}</select></label><button class="ghost small" data-m3-still aria-pressed="${V.still}">${V.still ? "Lecture" : "Pause"}</button>` : ""}${V?.fx.length ? `<button class="ghost small" data-m3-glow aria-pressed="${V.glow}">Effet de lumière</button>` : ""}`;
  $x.querySelector("[data-m3-clip]")?.addEventListener("change", (e) => V.play(+e.target.value));
  $x.querySelector("[data-m3-still]")?.addEventListener("click", (e) => { V.still = !V.still; e.target.textContent = V.still ? "Lecture" : "Pause"; e.target.setAttribute("aria-pressed", V.still); V.touch(); });
  $x.querySelector("[data-m3-glow]")?.addEventListener("click", (e) => { V.glow = !V.glow; localStorage.setItem("m3Glow", V.glow ? "oui" : "non"); e.target.setAttribute("aria-pressed", V.glow); V.touch(); });
}
// parts : { mdl: [chemins possibles], imc, variant, part, at }
async function m3Load(V, parts) {
  const meshes = [], mats = [], seen = new Map(), lights = [];
  const got = await Promise.all(parts.map(async (p) => {
    let b = null; for (const f of p.mdl) if ((b = await m3File(f))) break;
    return b && { p, b, imc: m3Imc(p.imc && (await m3File(p.imc) || p.imc2 && await m3File(p.imc2)), p.variant || 1, p.part) };
  }));
  const found = got.filter(Boolean); if (!found.length) return null;
  const build = [], dir = /^chara\/(?:monster|demihuman)\/\w+/.exec(found[0].p.mdl[0])?.[0], rig = dir ? await maRig(dir).catch((e) => { console.warn("Animation :", e.message); return null; }) : null, bone = new Map((rig?.names || []).map((n, i) => [n, i]));
  for (const { p, b, imc } of found) {
    const x = m3Mdl(b, imc.mask);
    if (imc.vfx && p.mdl[0].startsWith("chara/weapon/")) lights.push([p.mdl[0].replace(/model\/.*/, `vfx/eff/vw${m3Id(imc.vfx)}.avfx`), parts.indexOf(p), x.elems]);
    for (const m of x.meshes) {
      m.glove = /_glv\.mdl$/.test(p.mdl[0]); if (rig && m.tab) { const n = m.ji.length, map = m.tab.map((b) => bone.get(x.bones[b]) ?? rig.n); m.jt = new Uint16Array(n); const w = new Float32Array(n); for (let v = 0; v < n; v += 8) { let s = 0; for (let j = 0; j < 8; j++) s += m.wt[v + j]; for (let j = 0; j < 8; j++) { m.jt[v + j] = map[m.ji[v + j]] ?? rig.n; w[v + j] = s ? m.wt[v + j] / s : +!j; } } m.wt = w; }
      const body = !p.hair && M3_BODY.test(x.mats[m.mat] || ""), path = body ? "mannequin" : m3MatPath(x.mats[m.mat] || "", imc.mat);
      if (p.face && !/_fac_a\.mtrl$/.test(x.mats[m.mat] || "")) continue; // ni cils, ni yeux, ni sourcils
      if (!seen.has(path)) { seen.set(path, mats.length); const i = mats.push(null) - 1; build.push([i, path]); }
      meshes.push(Object.assign(m, { mat: seen.get(path), at: p.at, from: parts.indexOf(p) }));
    }
  }
  return { meshes, mats, build, rig: rig?.clips.length ? rig : null, lights, missing: parts.length - found.length };
}

/* ----- Fichier 3D standard (.glb) : écriture ----- */
async function m3Glb(V) {
  const J = { asset: { version: "2.0", generator: "XIVStatisfy" }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: "Modele" }], meshes: [{ primitives: [] }], materials: [], textures: [], images: [], samplers: [{ magFilter: 9729, minFilter: 9987 }], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
  const bin = []; let len = 0;
  const view = (u8, target) => { const pad = (4 - u8.byteLength % 4) % 4; J.bufferViews.push({ buffer: 0, byteOffset: len, byteLength: u8.byteLength, ...(target ? { target } : {}) }); bin.push(u8); if (pad) bin.push(new Uint8Array(pad)); len += u8.byteLength + pad; return J.bufferViews.length - 1; };
  const bytes = (a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const png = async (im, opaque) => {
    if (opaque) for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255;
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").putImageData(im, 0, 0);
    const b = await new Promise((r) => c.toBlob(r, "image/png")); J.images.push({ bufferView: view(new Uint8Array(await b.arrayBuffer())), mimeType: "image/png" }); J.textures.push({ source: J.images.length - 1, sampler: 0 }); return { index: J.textures.length - 1 };
  };
  const used = new Map();
  for (const m of V.meshes) if (!used.has(m.mat)) {
    const M = V.mats[m.mat] || {}, base = V.bake(M, 1); let holes = false; for (let i = 3; i < base.data.length && !holes; i += 4) holes = base.data[i] < 110;
    const mat = { doubleSided: true, alphaMode: M.blend ? "BLEND" : holes ? "MASK" : "OPAQUE", ...(holes && !M.blend ? { alphaCutoff: 0.45 } : {}), pbrMetallicRoughness: { baseColorTexture: await png(base, !holes && !M.blend), metallicRoughnessTexture: await png(V.bake(M, 2), true) } };
    if (M.tex?.norm) mat.normalTexture = await png(V.bake(M, 3), true);
    used.set(m.mat, J.materials.push(mat) - 1);
  }
  for (const m of V.meshes) {
    const nv = m.pos.length / 3, pos = new Float32Array(m.pos.length), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], nrm = new Float32Array(m.nrm.length);
    for (let i = 0; i < pos.length; i++) { const x = pos[i] = m.pos[i] + m.M[12 + i % 3]; lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
    for (let i = 0; i < nrm.length; i += 3) { const l = Math.hypot(m.nrm[i], m.nrm[i + 1], m.nrm[i + 2]); if (l > 1e-6) for (let k = 0; k < 3; k++) nrm[i + k] = m.nrm[i + k] / l; else nrm[i + 1] = 1; }
    const acc = (a, type, componentType, count, target, more) => J.accessors.push({ bufferView: view(bytes(a), target), componentType, count, type, ...more }) - 1;
    J.meshes[0].primitives.push({ attributes: { POSITION: acc(pos, "VEC3", 5126, nv, 34962, { min: lo, max: hi }), NORMAL: acc(nrm, "VEC3", 5126, nv, 34962), TEXCOORD_0: acc(m.uv, "VEC2", 5126, nv, 34962) }, indices: acc(m.idx, "SCALAR", m.idx instanceof Uint32Array ? 5125 : 5123, m.idx.length, 34963), material: used.get(m.mat) });
  }
  J.buffers[0].byteLength = len;
  let js = new TextEncoder().encode(JSON.stringify(J)); js = new Uint8Array([...js, ...Array((4 - js.length % 4) % 4).fill(32)]);
  const h = new DataView(new ArrayBuffer(20)), h2 = new DataView(new ArrayBuffer(8));
  [0x46546C67, 2, 28 + js.length + len, js.length, 0x4E4F534A].forEach((x, i) => h.setUint32(i * 4, x, true)); h2.setUint32(0, len, true); h2.setUint32(4, 0x004E4942, true);
  return new Blob([h.buffer, js, h2.buffer, ...bin], { type: "model/gltf-binary" });
}

/* ----- Fichier 3D standard (.glb ou .gltf) : lecture, avec les couleurs du jeu pour les exports de Meddle ----- */
async function m3Gltf(V, buf, side) {
  let J, bin = null; const d = new DataView(buf);
  if (d.getUint32(0, true) === 0x46546C67) { let o = 12; while (o < buf.byteLength) { const n = d.getUint32(o, true), t = d.getUint32(o + 4, true); if (t === 0x4E4F534A) J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, o + 8, n))); else if (t === 0x004E4942) bin = buf.slice(o + 8, o + 8 + n); o += 8 + n; } }
  else J = JSON.parse(new TextDecoder().decode(buf));
  const open = async (uri) => { if (uri.startsWith("data:")) return (await fetch(uri)).arrayBuffer(); const r = side && await side(decodeURIComponent(uri)); if (!r) throw new Error(`Il manque le fichier « ${uri} ». Choisis tous les fichiers de l'export ensemble.`); return r; };
  const bufs = await Promise.all((J.buffers || []).map((b, i) => (b.uri ? open(b.uri) : i === 0 ? bin : null)));
  const acc = (i) => {
    const a = J.accessors[i], n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type], out = new Float32Array(a.count * n); if (a.bufferView === undefined) return out;
    const v = J.bufferViews[a.bufferView], D = new DataView(bufs[v.buffer]), [sz, get] = { 5120: [1, "getInt8"], 5121: [1, "getUint8"], 5122: [2, "getInt16"], 5123: [2, "getUint16"], 5125: [4, "getUint32"], 5126: [4, "getFloat32"] }[a.componentType];
    const st = v.byteStride || sz * n, at = (v.byteOffset || 0) + (a.byteOffset || 0), k = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1 : 1;
    for (let e = 0; e < a.count; e++) for (let c = 0; c < n; c++) out[e * n + c] = D[get](at + e * st + c * sz, true) / k; return out;
  };
  const local = (n) => { if (n.matrix) return new Float32Array(n.matrix); const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0]; return new Float32Array([(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0, 2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0, 2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, t[0], t[1], t[2], 1]); };
  const W = [], walk = (i, p) => { W[i] = m3Mul(p, local(J.nodes[i])); (J.nodes[i].children || []).forEach((c) => walk(c, W[i])); };
  (J.scenes?.[J.scene || 0]?.nodes || []).forEach((i) => walk(i, M3_ID()));
  const meshes = [];
  J.nodes.forEach((n, i) => {
    if (n.mesh === undefined || !W[i]) return; let joints = null;
    if (n.skin !== undefined) { const s = J.skins[n.skin], ib = s.inverseBindMatrices !== undefined ? acc(s.inverseBindMatrices) : null; joints = s.joints.map((j, k) => (ib ? m3Mul(W[j] || M3_ID(), ib.subarray(k * 16, k * 16 + 16)) : W[j] || M3_ID())); }
    for (const p of J.meshes[n.mesh].primitives) {
      if ((p.mode ?? 4) !== 4) continue; const A = p.attributes, src = acc(A.POSITION), nv = src.length / 3, sn = A.NORMAL !== undefined ? acc(A.NORMAL) : new Float32Array(nv * 3).fill(0.57), pos = new Float32Array(nv * 3), nrm = new Float32Array(nv * 3);
      const jw = joints ? ["", "1"].map((k) => k || 0).filter((k) => A["JOINTS_" + k] !== undefined).map((k) => [acc(A["JOINTS_" + k]), acc(A["WEIGHTS_" + k])]) : [];
      const M = new Float32Array(16);
      for (let v = 0; v < nv; v++) {
        if (jw.length) { M.fill(0); for (const [j, w] of jw) for (let c = 0; c < 4; c++) { const x = w[v * 4 + c]; if (x) { const B = joints[j[v * 4 + c]]; for (let e = 0; e < 16; e++) M[e] += B[e] * x; } } } else M.set(W[i]);
        const [x, y, z] = src.subarray(v * 3, v * 3 + 3), [a, b, c] = sn.subarray(v * 3, v * 3 + 3);
        for (let r = 0; r < 3; r++) { pos[v * 3 + r] = M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r]; nrm[v * 3 + r] = M[r] * a + M[4 + r] * b + M[8 + r] * c; }
      }
      const idx = p.indices !== undefined ? Uint32Array.from(acc(p.indices)) : Uint32Array.from({ length: nv }, (_, k) => k);
      meshes.push({ pos, nrm, uv: A.TEXCOORD_0 !== undefined ? acc(A.TEXCOORD_0) : new Float32Array(nv * 2), idx, mat: p.material ?? (J.materials || []).length });
    }
  });
  const image = async (t) => { const im = J.images[J.textures[t.index].source], b = im.bufferView !== undefined ? new Uint8Array(bufs[J.bufferViews[im.bufferView].buffer], J.bufferViews[im.bufferView].byteOffset || 0, J.bufferViews[im.bufferView].byteLength) : await open(im.uri); return V.imgTex(await createImageBitmap(new Blob([b]), { premultiplyAlpha: "none", colorSpaceConversion: "none" })); };
  const mats = await Promise.all((J.materials || []).map(async (m) => {
    const pb = m.pbrMetallicRoughness || {}, X = m.extras || {}, out = { kind: 3, tex: {}, blend: m.alphaMode === "BLEND", tint: [1, 1, 1] };
    if (X.ShaderPackage) return m3Meddle(V, X, out, side);
    if (pb.baseColorTexture) out.tex.diff = await image(pb.baseColorTexture); if (pb.metallicRoughnessTexture) out.tex.mask = await image(pb.metallicRoughnessTexture); if (m.normalTexture) out.tex.norm = await image(m.normalTexture);
    if (!pb.baseColorTexture) { out.kind = 2; out.tint = (pb.baseColorFactor || [0.8, 0.8, 0.8]).slice(0, 3).map((x) => x ** (1 / 2.2)); }
    return out;
  }));
  mats.push({ kind: 2, tint: [0.75, 0.75, 0.75] });
  return { meshes, mats };
}
// Export de Meddle : ses textures sont dans le dossier « cache » à côté du modèle ; à défaut, on les reprend dans le jeu
async function m3Meddle(V, X, out, side) {
  const find = { norm: ["g_SamplerNormal", "g_SamplerNormalMap0"], mask: ["g_SamplerMask", "g_SamplerSpecular"], id: ["g_SamplerIndex"], diff: ["g_SamplerDiffuse", "g_SamplerColorMap0"] };
  await Promise.all(Object.entries(find).map(async ([k, L]) => { const key = L.find((x) => typeof X[x] === "string"), p = X[key]; if (!p || /dummy|\/common\/texture\/(white|transparent)/.test(p)) return;
    const png = X[key + "_PngCachePath"], f = png && side ? await Promise.resolve(side("cache/" + png.replace(/\\/g, "/"))).catch(() => null) : null;
    if (f) { out.tex[k] = V.imgTex(await createImageBitmap(new Blob([f]), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), k === "id"); return; }
    const b = await m3File(p).catch(() => null); if (b) out.tex[k] = V.tex(b, k === "id"); }));
  const R = (X.ColorTable || X.LegacyColorTable)?.ColorTable?.Rows, v3 = (o) => [o?.X ?? o?.[0] ?? 1, o?.Y ?? o?.[1] ?? 1, o?.Z ?? o?.[2] ?? 1];
  if (R?.length) { const step = R.length >= 32 ? 0 : 1; out.table = V.tabTex(m3Table((r) => { const x = R[r >> step] || R[0]; return [...v3(x.Diffuse), ...v3(x.Specular), ...v3(x.Emissive || { X: 0, Y: 0, Z: 0 }), x.Roughness ?? 0.5, x.Metalness ?? 0]; })); }
  const g = (c, f) => (Array.isArray(c) ? c.slice(0, 3).map((x) => Math.max(0, x) ** (1 / 2)) : f), S = X.ShaderPackage;
  out.kind = R?.length ? (/legacy/.test(S) ? 1 : 0) : /hair/.test(S) ? 4 : 2; out.tint = /hair/.test(S) ? g(X.MainColor, [0.45, 0.32, 0.24]) : /skin/.test(S) ? g(X.SkinColor, M3_SKIN) : /iris/.test(S) ? g(X.LeftIrisColor, [0.5, 0.6, 0.7]) : [1, 1, 1];
  return out;
}
